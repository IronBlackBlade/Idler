function startIdlerGame() {
    loadGame();

    if (typeof ensureCodexState === "function") {
        ensureCodexState();
    }

    if (typeof updateCodexMenuVisibility === "function") {
        updateCodexMenuVisibility();
    }

    if (
        typeof initializeMenuCategories ===
        "function"
    ) {
        initializeMenuCategories();
    }

    if (
        typeof checkJournalAchievements ===
        "function"
    ) {
        const initialAchievementResult =
            checkJournalAchievements();

        if (
            initialAchievementResult
                .unlockedCount > 0 &&
            typeof saveGame ===
            "function"
        ) {
            saveGame();
        }
    }

    if (
        typeof startActivityHudUpdates ===
        "function"
    ) {
        startActivityHudUpdates();
    }

    if (typeof restoreMobileSystemLogState === "function") {
        restoreMobileSystemLogState();
    }

    renderLocations();
    renderQuests();
    render();

    const savedScreen =
        localStorage.getItem("idler_current_screen");

    if (typeof restoreLastOpenedScreen === "function") {
        restoreLastOpenedScreen();
    } else {
        showScreen("screen-hunting");
    }


    startAutoSave();

    setInterval(() => {
        regenerateMana(1);
        renderPlayerHud();

        if (
            typeof renderCombat ===
            "function"
        ) {
            renderCombat();
        }

        if (
            typeof refreshLocationCooldownButtons ===
            "function"
        ) {
            refreshLocationCooldownButtons();
        }
    }, 1000);
}

/*
 * Start gry. Czekamy chwilę (max. kilka sekund) na czas serwera, żeby nagrody offline liczyć
 * według niego i oprzeć Date.now na czasie gry; bez serwera startujemy na zegarze systemowym.
 */
(function bootIdlerGame() {
    let started = false;

    const start = () => {
        if (started) {
            return;
        }
        started = true;
        if (typeof activateGameTimeAsSystemClock === "function") {
            activateGameTimeAsSystemClock();
        }
        startIdlerGame();

        if (typeof startGameTimeSync === "function") {
            startGameTimeSync();
        }
    };

    const waiting =
        typeof syncGameTimeBeforeStart === "function"
            ? syncGameTimeBeforeStart()
            : null;

    if (waiting) {
        waiting.then(start, start);
        setTimeout(start, 6000);
    } else {
        start();
    }
})();
