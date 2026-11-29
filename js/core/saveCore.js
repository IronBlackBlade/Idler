/*
 * Czysta logika zapisu: wersja, migracje, ustalanie aktywności.
 * Nie dotyka globalnych `player`, `window`, localStorage ani DOM – dostaje dane
 * w argumentach, dzięki czemu da się ją testować samym Node (tests/saveCore.test.js)
 * i jednocześnie działa w przeglądarce jako zwykły skrypt globalny.
 */
(function (root) {
    const SAVE_VERSION = 1;

    const VALID_ACTIVITY_TYPES = ["mining", "herbalism", "fishing", "combat"];

    /*
     * Zwraca wszystkie czynności zapisane jako aktywne.
     * Tablica jest też zabezpieczeniem na wypadek starego
     * lub uszkodzonego zapisu z kilkoma czynnościami naraz.
     */
    function getActivityTypesFromState(playerState, fightingState) {
        if (!playerState || typeof playerState !== "object") {
            return fightingState === true ? ["combat"] : [];
        }

        return [
            playerState.mining?.isMining ? "mining" : null,
            playerState.herbalism?.isGathering ? "herbalism" : null,
            playerState.fishing?.isFishing ? "fishing" : null,
            fightingState === true || playerState.isFighting === true ? "combat" : null
        ].filter(Boolean);
    }

    /*
     * Lista migracji zapisu. Każda podnosi zapis o JEDNĄ wersję (from → to) i
     * powinna być idempotentna (bezpieczna przy ponownym uruchomieniu).
     * Nowa wersja zapisu = zwiększ SAVE_VERSION i dopisz tu wpis {from, to, migrate}.
     * Migracje wykonują się po kolei, więc zapis z dowolnej starej wersji
     * dojdzie do aktualnej.
     */
    const SAVE_MIGRATIONS = [
        {
            // v0 → v1: nie zmienia postępu gracza, dopisuje informację o aktywnej czynności.
            from: 0,
            to: 1,
            migrate(save) {
                const legacyActivities = getActivityTypesFromState(save.player, save.isFighting === true);
                save.currentActivity = legacyActivities[0] || null;
            }
        }
    ];

    /*
     * Zapis z NOWSZEJ wersji gry (np. z drugiego środowiska lub chmury) nie jest
     * migrowany ani "cofany": zostawiamy jego numer wersji, żeby nic nie zgadywać.
     */
    function isSaveFromNewerVersion(saveData) {
        return Number.isInteger(saveData?.saveVersion) && saveData.saveVersion > SAVE_VERSION;
    }

    function migrateSaveData(saveData) {
        const migrated = saveData && typeof saveData === "object" ? saveData : {};
        let version = Number.isInteger(migrated.saveVersion) && migrated.saveVersion > 0 ? migrated.saveVersion : 0;

        if (version > SAVE_VERSION) {
            return migrated;
        }

        for (const step of SAVE_MIGRATIONS) {
            if (step.from === version && step.to <= SAVE_VERSION) {
                step.migrate(migrated);
                version = step.to;
            }
        }

        migrated.saveVersion = SAVE_VERSION;
        return migrated;
    }

    function resolveLoadedActivityType(saveData, warn) {
        const activeActivities = getActivityTypesFromState(saveData.player, saveData.isFighting === true);

        const savedActivity =
            VALID_ACTIVITY_TYPES.includes(saveData.currentActivity) &&
            activeActivities.includes(saveData.currentActivity)
                ? saveData.currentActivity
                : activeActivities[0] || null;

        if (activeActivities.length > 1) {
            (warn || console.warn)("Zapis zawierał kilka aktywnych czynności. Przywrócono tylko:", savedActivity);
        }

        return savedActivity;
    }

    /*
     * Zostawia aktywną tylko jedną czynność w obiekcie gracza
     * (zmienia przekazany obiekt) i zwraca, czy to walka.
     */
    function applyActivityToPlayerState(playerState, activityType) {
        const isMining = activityType === "mining";
        const isGathering = activityType === "herbalism";
        const isFishing = activityType === "fishing";
        const isCombat = activityType === "combat";

        if (playerState.mining) {
            playerState.mining.isMining = isMining;
            if (!isMining) {
                playerState.mining.activeAreaId = null;
                playerState.mining.cycleStartedAt = 0;
                playerState.mining.cycleDurationMs = 0;
            }
        }

        if (playerState.herbalism) {
            playerState.herbalism.isGathering = isGathering;
            if (!isGathering) {
                playerState.herbalism.activeAreaId = null;
                playerState.herbalism.cycleStartedAt = 0;
                playerState.herbalism.cycleDurationMs = 0;
            }
        }

        if (playerState.fishing) {
            playerState.fishing.isFishing = isFishing;
            if (!isFishing) {
                playerState.fishing.activeAreaId = null;
                playerState.fishing.activeBaitId = null;
                playerState.fishing.cycleStartedAt = 0;
                playerState.fishing.cycleDurationMs = 0;
            }
        }

        playerState.isFighting = isCombat;
        return isCombat;
    }

    const api = {
        SAVE_VERSION,
        VALID_ACTIVITY_TYPES,
        getActivityTypesFromState,
        SAVE_MIGRATIONS,
        isSaveFromNewerVersion,
        migrateSaveData,
        resolveLoadedActivityType,
        applyActivityToPlayerState
    };

    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }

    // W przeglądarce funkcje trafiają do zasięgu globalnego (jak dotąd).
    Object.assign(root, api);
})(typeof globalThis !== "undefined" ? globalThis : this);
