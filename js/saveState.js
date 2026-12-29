/*
 * Czysta logika zapisu (SAVE_VERSION, migrateSaveData,
 * resolveLoadedActivityType, getActivityTypesFromState,
 * applyActivityToPlayerState) mieszka w js/core/saveCore.js.
 * Tutaj zostaje tylko część zależna od stanu gry.
 */

function getCurrentActivityTypeForSave() {
    const activeActivities =
        getActivityTypesFromState(
            player,
            typeof isFighting !== "undefined" &&
            isFighting === true
        );

    return activeActivities[0] || null;
}

/*
 * Po wczytaniu pozostawiamy aktywną tylko jedną czynność.
 * Dzięki temu stary zapis nie uruchomi kilku timerów naraz.
 * (Logika w js/core/saveCore.js.)
 */
function normalizeLoadedActivityState(
    activityType
) {
    isFighting =
        applyActivityToPlayerState(
            player,
            activityType
        );
}

function resumeLoadedActivity(
    activityType
) {
    if (
        typeof resumeAlchemyCrafting ===
        "function"
    ) {
        resumeAlchemyCrafting();
    }

    if (
        activityType === "mining" &&
        typeof resumeMining ===
            "function"
    ) {
        resumeMining();
        return;
    }

    if (
        activityType === "herbalism" &&
        typeof resumeHerbalism ===
            "function"
    ) {
        resumeHerbalism();
        return;
    }

    if (
        activityType === "fishing" &&
        typeof resumeFishing ===
            "function"
    ) {
        resumeFishing();
        return;
    }

    if (
        activityType === "combat" &&
        typeof startFight ===
            "function"
    ) {
        /* Wczytanie gry nie przebiera bohatera: zostaje to, w czym był. */
        activityLoadoutSuppressed = true;
        try {
            startFight();
        } finally {
            activityLoadoutSuppressed = false;
        }
    }
}

/*
 * Pierwsze wyświetlenie - tylko gdy nie ma
 * jeszcze zapisu gry. Jeśli zapis istnieje,
 * loadGame() sam wywoła render() z prawdziwym
 * stanem gracza, więc renderowanie tutaj
 * pokazywałoby tylko na moment domyślną,
 * świeżą postać.
 */
let hasStoredPlayerSave = false;
try {
    hasStoredPlayerSave = Boolean(localStorage.getItem("idler_save"));
} catch (error) {
    // loadGame() pokaże właściwy komunikat o braku dostępu do pamięci.
}

if (!hasStoredPlayerSave) {
    render();
}
