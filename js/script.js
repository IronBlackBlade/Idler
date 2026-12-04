function startIdlerGame() {
    loadGame();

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
 * Start gry. Po dłuższej nieobecności czekamy chwilę (max. kilka sekund) na czas serwera,
 * żeby nagrody offline liczyć według niego; w pozostałych przypadkach startujemy od razu.
 */
(function bootIdlerGame() {
    let started = false;

    const start = () => {
        if (started) {
            return;
        }
        started = true;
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
