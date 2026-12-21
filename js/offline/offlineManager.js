/*
 * Czysta matematyka offline (wyświetlanie podsumowania, łączny EXP, poziom
 * z EXP) jest w js/core/offlineCore.js. Tu tylko wersje biorące dane z gracza.
 */

// Łączny EXP bohatera od poziomu 1 (suma progów poziomów + bieżący EXP).
function getOfflineTotalExperience() {
    return calculateTotalExperience(
        player.level,
        player.exp,
        typeof getExpToNextLevel === "function" ? getExpToNextLevel : null
    );
}

// Poziom odpowiadający łącznemu EXP (także gdy awans nie został jeszcze przeliczony).
function getOfflineLevelFromTotalExperience(totalExperience) {
    return calculateLevelFromTotalExperience(
        totalExperience,
        typeof getExpToNextLevel === "function" ? getExpToNextLevel : null,
        player.level
    );
}

function buildOfflineOverviewSection(before, durationMilliseconds) {
    const goldDelta = Math.round((Number(player.gold) || 0) - before.gold);
    const expDelta = Math.max(
        0,
        Math.round(getOfflineTotalExperience() - before.totalExperience)
    );
    const levelAfter = getOfflineLevelFromTotalExperience(
        getOfflineTotalExperience()
    );
    const hours = durationMilliseconds / 3600000;
    const stats = [
        {
            label: "Złoto (bilans)",
            value: goldDelta,
            prefix: goldDelta > 0 ? "+" : ""
        },
        {
            label: "EXP łącznie",
            value: expDelta,
            prefix: expDelta > 0 ? "+" : ""
        }
    ];

    // Wartości „na godzinę” mają sens tylko, gdy nieobecność różni się od godziny
    // (przy ok. godzinie powtarzałyby sumy). Czas nieobecności jest w nagłówku okna.
    if (hours >= 1 / 60 && (hours < 0.9 || hours > 1.1)) {
        stats.push(
            {
                label: "Złoto na godzinę",
                value: Math.round(goldDelta / hours),
                prefix: goldDelta > 0 ? "+" : ""
            },
            {
                label: "EXP na godzinę",
                value: Math.round(expDelta / hours),
                prefix: expDelta > 0 ? "+" : ""
            }
        );
    }

    if (levelAfter > before.level) {
        stats.push({
            label: "Poziom bohatera",
            value: before.level + " → " + levelAfter
        });
    }

    return {
        icon: "📊",
        title: "Podsumowanie offline",
        stats
    };
}

function simulateOfflineProgress(
    offlineSeconds,
    activityType =
        getCurrentActivityTypeForSave(),
    offlineStartedAt =
        Date.now() -
        offlineSeconds * 1000
) {
    const offlineFinishedAt =
        Date.now();

    /* Towarzysze: zbieramy zabicia i cykle zgłoszone przez moduły offline. */
    if (typeof beginOfflineCompanionStats === "function") {
        beginOfflineCompanionStats(Math.max(0, Number(offlineSeconds) || 0) * 1000);
    }
    // Zapamiętaj aktywność przed rozliczeniem kolejek. Moduły offline mogą
    // zakończyć alchemię/crafting, zanim Sowa otrzyma podsumowanie czasu.
    const owlActivityActiveDuringOffline = typeof isOwlActivityActive === "function"
        ? isOwlActivityActive(activityType)
        : !!activityType;

    const overviewBefore = {
        gold: Number(player.gold) || 0,
        level: Math.max(1, Math.floor(Number(player.level) || 1)),
        totalExperience: getOfflineTotalExperience()
    };

    let activitySummary = null;
    let dungeonSummary = null;
    let dungeonStillActive = false;

    /*
     * Loch trwający w chwili zamknięcia gry liczymy osobno. Po jego końcu
     * wracamy do aktywności sprzed lochu i liczymy ją dla reszty czasu.
     */
    if (
        activityType === "combat" &&
        typeof processOfflineDungeonProgress === "function" &&
        typeof isDungeonRunActive === "function" &&
        isDungeonRunActive()
    ) {
        const dungeonResult = processOfflineDungeonProgress(
            offlineStartedAt,
            offlineFinishedAt
        );

        if (dungeonResult) {
            dungeonSummary = dungeonResult.summary;

            if (dungeonResult.finished) {
                const returnActivity = dungeonResult.returnActivity;

                if (typeof restoreActivityStateForOffline === "function") {
                    restoreActivityStateForOffline(returnActivity);
                }

                window.__offlineResumeActivity = { type: returnActivity };
                activityType = returnActivity;
                offlineStartedAt = dungeonResult.finishedAt;
            } else {
                dungeonStillActive = true;
            }
        } else {
            // Aktywna wyprawa lochowa nadal rezerwuje cały pozostały czas offline,
            // nawet jeśli symulator nie miał obrażeń do rozliczenia.
            dungeonStillActive = true;
        }
    }

    if (
        activityType === "mining" &&
        typeof processOfflineMiningProgress ===
        "function"
    ) {
        activitySummary = processOfflineMiningProgress(
            offlineStartedAt,
            offlineFinishedAt
        );
    }

    if (
        activityType === "herbalism" &&
        typeof processOfflineHerbalismProgress ===
        "function"
    ) {
        activitySummary = processOfflineHerbalismProgress(
            offlineStartedAt,
            offlineFinishedAt
        );
    }

    if (
        activityType === "fishing" &&
        typeof processOfflineFishingProgress ===
        "function"
    ) {
        activitySummary = processOfflineFishingProgress(
            offlineStartedAt,
            offlineFinishedAt
        );
    }


    if (
        activityType === "combat" &&
        !dungeonStillActive &&
        typeof processOfflineCombatProgress ===
        "function"
    ) {
        activitySummary = processOfflineCombatProgress(
            offlineStartedAt,
            offlineFinishedAt
        );
    }

    const alchemySummary =
        typeof processOfflineAlchemyProgress ===
            "function"
            ? processOfflineAlchemyProgress(
                offlineStartedAt,
                offlineFinishedAt
            )
            : null;
    const cookingSummary =
        typeof processOfflineCookingProgress ===
            "function"
            ? processOfflineCookingProgress(
                offlineStartedAt,
                offlineFinishedAt
            )
            : null;
    const craftingSummary =
        typeof processOfflineCraftingProgress ===
            "function"
            ? processOfflineCraftingProgress(
                offlineStartedAt,
                offlineFinishedAt
            )
            : null;

    const gardenSummary =
        typeof processOfflineGardenProgress ===
            "function"
            ? processOfflineGardenProgress(
                offlineStartedAt,
                offlineFinishedAt
            )
            : null;

    const tavernSummary =
        typeof processOfflineTavernProgress ===
            "function"
            ? processOfflineTavernProgress(
                offlineStartedAt,
                offlineFinishedAt
            )
            : null;

    /* Wzrost, EXP i jaja towarzyszy liczymy zawsze – także gdy nie ma innych nagród. */
    const companionProgressStats =
        typeof applyCompanionOfflineProgress === "function"
            ? applyCompanionOfflineProgress(
                Math.max(0, Number(offlineSeconds) || 0) * 1000,
                activityType,
                owlActivityActiveDuringOffline
            )
            : [];

    const summaries = [
        dungeonSummary,
        activitySummary,
        alchemySummary,
        cookingSummary,
        craftingSummary,
        gardenSummary,
        tavernSummary
        
    ].filter(summary => {
        return (
            summary &&
            Array.isArray(summary.sections) &&
            summary.sections.length > 0
        );
    });

    if (summaries.length === 0 && companionProgressStats.length === 0) {
        if (typeof finishCompanionOfflineMood === "function") finishCompanionOfflineMood();
        return null;
    }

    // Liczymy tyle czasu, ile faktycznie zaliczono (limit offline), a nie czas na zegarze.
    const overviewDuration =
        Math.max(
            0,
            ...summaries.map(summary => {
                return Number(summary.durationMilliseconds) || 0;
            })
        ) || Math.max(0, offlineFinishedAt - offlineStartedAt);

    /* Towarzysz (Sowa, Feniks, Wilk): premia offline liczona przed podsumowaniem. */
    const companionSection =
        typeof applyCompanionOfflineBonus === "function"
            ? applyCompanionOfflineBonus(
                overviewBefore,
                activityType,
                overviewDuration,
                companionProgressStats
            )
            : null;

    const overviewSection = buildOfflineOverviewSection(
        overviewBefore,
        overviewDuration
    );

    return {
        durationMilliseconds:
            Math.max(
                0,
                ...summaries.map(
                    summary => {
                        return Number(
                            summary.durationMilliseconds
                        ) || 0;
                    }
                )
            ),
        sections: [overviewSection].concat(
            summaries.flatMap(
                summary => {
                    return summary.sections;
                }
            ),
            companionSection ? [companionSection] : []
        )
    };
}