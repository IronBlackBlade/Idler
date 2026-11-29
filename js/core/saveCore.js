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
     * Pierwsza migracja nie zmienia postępu gracza.
     * Dopisuje jedynie brakujące informacje potrzebne
     * nowemu systemowi zapisu.
     */
    function migrateSaveData(saveData) {
        const migrated = saveData && typeof saveData === "object" ? saveData : {};
        const savedVersion = Number.isInteger(migrated.saveVersion) ? migrated.saveVersion : 0;

        if (savedVersion < 1) {
            const legacyActivities = getActivityTypesFromState(migrated.player, migrated.isFighting === true);
            migrated.currentActivity = legacyActivities[0] || null;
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
