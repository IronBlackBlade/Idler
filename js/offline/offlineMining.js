function processOfflineMiningProgress(
    savedAt,
    currentTime = Date.now()
) {
    ensureMiningState();

    if (!player.mining.isMining) {
        return null;
    }

    const area =
        getMiningArea(
            player.mining.activeAreaId
        );

    if (!area) {
        return null;
    }

    const baseCycleDurationMs =
        Math.max(
            1000,
            Number(area.durationSeconds) *
            1000
        );

    const miningSpeedEffect =
        player.activeEffects
            ?.potionEffects
            ?.mining_speed ||
        null;

    const toolMiningSpeedBonus =
        typeof getProfessionToolBonus ===
            "function"
            ? getProfessionToolBonus(
                "pickaxe",
                "miningSpeedPercent"
            )
            : 0;

    const setMiningSpeedBonus =
        typeof getActiveEquipmentSetActivityBonus ===
            "function"
            ? getActiveEquipmentSetActivityBonus(
                "miningSpeedPercent"
            )
            : 0;
    const skillGatheringSpeedBonus =
        typeof getGatheringSpeedSkillBonus ===
            "function"
            ? Math.max(
                0,
                Number(
                    getGatheringSpeedSkillBonus()
                ) || 0
            )
            : 0;

    const cycleProgress =
        calculateOfflineCycleProgress({
            savedAt: savedAt,
            currentTime: currentTime,

            cycleStartedAt:
                player.mining
                    .cycleStartedAt,

            cycleDurationMs:
                player.mining
                    .cycleDurationMs,

            baseCycleDurationMs:
                baseCycleDurationMs,

            speedEffect:
                miningSpeedEffect,

            persistentSpeedBonus:
                Math.max(
                    0,
                    Number(
                        toolMiningSpeedBonus
                    ) || 0
                ) +
                Math.max(
                    0,
                    Number(
                        setMiningSpeedBonus
                    ) || 0
                ) +
                skillGatheringSpeedBonus +
                (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("mining", "speedPercent") : 0)
        });

    /*
     * Zachowujemy rozpoczętą część
     * następnego cyklu.
     */
    player.mining.cycleStartedAt =
        cycleProgress.cycleStartedAt;

    player.mining.cycleDurationMs =
        cycleProgress.cycleDurationMs;

    if (
        cycleProgress.completedCycles <= 0
    ) {
        return null;
    }

    /* Drzewko górnictwa: natychmiastowe dodatkowe cykle. */
    cycleProgress.completedCycles +=
        getOfflineOccurrenceCount(
            cycleProgress.completedCycles,
            typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("mining", "instantCycleChancePercent") : 0
        );

    const basicDropCount =
        cycleProgress.completedCycles;

    const professionExtraOreCount =
        getOfflineOccurrenceCount(
            cycleProgress.completedCycles,
            typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("mining", "extraOreChancePercent") : 0
        );

    if (typeof recordOfflineCompanionStats === "function") {
        recordOfflineCompanionStats({ cycles: cycleProgress.completedCycles });
    }

    const rareDropCount =
        getOfflineOccurrenceCount(
            cycleProgress.completedCycles,
            (typeof getCompanionGatherRareChance === "function"
                ? getCompanionGatherRareChance(area.rareChance)
                : area.rareChance)
            + (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("mining", "rareChanceBonus") : 0)
            + (typeof getSettlementBonus === "function" ? getSettlementBonus("gatheringRareChanceBonus") : 0)
        );

    /* Niedźwiedź (talent): dodatkowe zwykłe materiały, bez EXP-a (jak dodatkowy surowiec z narzędzia). */
    const companionExtraCount =
        typeof getCompanionBonus === "function"
            ? getOfflineOccurrenceCount(
                cycleProgress.completedCycles,
                getCompanionBonus("gatherExtra")
            )
            : 0;

    const exceptionalDropCount =
        getOfflineOccurrenceCount(
            cycleProgress.completedCycles,
            (area.exceptionalChance || 0) + (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("mining", "exceptionalChanceBonus") : 0)
        );

    const basicRewards =
        distributeOfflineDrops(
            area.basicDrops,
            basicDropCount,
            "basic",
            "miningExp"
        );

    /* Strój górnika: dodatkowe surowce z poprzedniego szybu, bez EXP. */
    const outfitSourceArea = miningAreas[Math.max(0, miningAreas.findIndex(entry => entry.id === area.id) - 1)];
    const outfitExtraCount = getOfflineOccurrenceCount(
        cycleProgress.completedCycles,
        typeof getOutfitBonus === "function" ? getOutfitBonus("mining", "oreBonusChance") : 0
    );

    const rewards = [
        ...basicRewards,

        ...distributeOfflineDrops(
            outfitSourceArea.basicDrops,
            outfitExtraCount,
            "basic",
            "noExperience"
        ),

        ...distributeOfflineDrops(
            area.basicDrops,
            companionExtraCount,
            "basic",
            "noExperience"
        ),

        ...distributeOfflineDrops(
            area.basicDrops,
            professionExtraOreCount,
            "basic",
            "noExperience"
        ),

        ...distributeOfflineDrops(
            area.rareDrops,
            rareDropCount,
            "rare",
            "miningExp"
        ),

        ...distributeOfflineDrops(
            area.exceptionalDrops,
            exceptionalDropCount,
            "exceptional",
            "miningExp"
        )
    ];
    const bountifulHarvestChance =
        typeof getBountifulHarvestChance ===
            "function"
            ? getBountifulHarvestChance()
            : 0;

    rewards.forEach(reward => {
        const baseQuantity = Math.max(
            0,
            Math.floor(
                Number(reward.quantity) || 0
            )
        );

        const bonusQuantity =
            typeof getOfflineOccurrenceCount ===
                "function"
                ? getOfflineOccurrenceCount(
                    baseQuantity,
                    bountifulHarvestChance
                )
                : 0;

        /*
         * Zapamiętujemy podstawową ilość,
         * ponieważ tylko ona daje EXP.
         */
        reward.experienceQuantity =
            baseQuantity;

        const doubleQuantity =
            getOfflineOccurrenceCount(
                baseQuantity,
                typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("mining", "doubleYieldChancePercent") : 0
            );

        const findQuantity =
            reward.rarityGroup !== "basic" && typeof getOutfitBonus === "function"
                ? getOfflineOccurrenceCount(baseQuantity, getOutfitBonus("mining", "rareDoubleChancePercent"))
                : 0;

        reward.quantity =
            baseQuantity +
            bonusQuantity +
            doubleQuantity +
            findQuantity;
    });

    /*
     * Niedźwiedź (Potężne uderzenie): dodatkowe surowce tego samego rodzaju co zdobyte w tych
     * cyklach (proporcjonalnie do ilości) oraz rzadkie materiały z tabeli obszaru. Bez EXP,
     * bez dodatkowego mnożnika obfitych zbiorów, dodawane dopiero przy rzeczywistym rozliczeniu.
     */
    const bearCounts =
        typeof getBearStrikeOfflineCounts === "function"
            ? getBearStrikeOfflineCounts(
                cycleProgress.completedCycles
            )
            : { extraCount: 0, rareCount: 0 };

    const bearRewards = [
        ...distributeOfflineDrops(
            basicRewards.map(reward => ({
                itemId: reward.itemId,
                weight: reward.quantity
            })),
            bearCounts.extraCount,
            "basic",
            "noExperience"
        ),

        ...distributeOfflineDrops(
            area.rareDrops,
            bearCounts.rareCount,
            "rare",
            "noExperience"
        )
    ];

    bearRewards.forEach(reward => {
        // Bonusowe łupy Niedźwiedzia nie przyznają EXP górnictwa.
        reward.experienceQuantity = 0;
        rewards.push(reward);
    });

    let totalItems = 0;
    let totalMiningExp = 0;

    rewards.forEach(reward => {
        addItemToInventory(
            reward.itemId,
            reward.quantity
        );

        totalItems +=
            reward.quantity;

        totalMiningExp +=
            reward.experience *
            (
                reward.experienceQuantity ??
                reward.quantity
            );
    });


    if (
        typeof recordMiningProgress ===
        "function"
    ) {
        recordMiningProgress(
            rewards,
            cycleProgress.completedCycles,
            area.id
        );
    }

    if (
        typeof updateQuestMenuHighlight ===
        "function"
    ) {
        updateQuestMenuHighlight();
    }

    const levelBefore =
        player.mining.level;

    addMiningExp(totalMiningExp);

    const summaryStats = [
        {
            label: "Ukończone cykle",

            value:
                cycleProgress
                    .completedCycles
        },
        {
            label: "EXP kopania",
            value: totalMiningExp,
            prefix: "+"
        },
        {
            label: "Zdobyte surowce",
            value: totalItems,
            prefix: "+"
        }
    ];

    if (bearCounts.extraCount > 0 || bearCounts.rareCount > 0) {
        if (bearCounts.extraCount > 0) {
            summaryStats.push({
                label: "🐻 Potężne uderzenie: dodatkowe surowce",
                value: bearCounts.extraCount,
                prefix: "+"
            });
        }

        if (bearCounts.rareCount > 0 && bearRewards.some(reward => reward.rarityGroup === "rare")) {
            summaryStats.push({
                label: "🐻 Potężne uderzenie: rzadkie materiały",
                value: bearCounts.rareCount,
                prefix: "+"
            });
        }
    }

    if (
        player.mining.level >
        levelBefore
    ) {
        summaryStats.push({
            label: "Nowy poziom kopania",
            value:
                player.mining.level
        });
    }

    if (
        typeof addSystemLog ===
        "function"
    ) {
        addSystemLog(
            "🌙 Kopalnia offline: " +
            cycleProgress.completedCycles +
            " cykli, +" +
            totalItems +
            " surowców i +" +
            totalMiningExp +
            " EXP kopania.",
            "offline"
        );
    }

    return {
        durationMilliseconds:
            Math.max(
                0,
                currentTime -
                (
                    Number(savedAt) ||
                    currentTime
                )
            ),

        sections: [
            {
                icon: "⛏️",

                title:
                    "Kopalnia — " +
                    area.name,

                stats:
                    summaryStats,

                items:
                    rewards.map(
                        reward => {
                            return {
                                itemId:
                                    reward.itemId,

                                quantity:
                                    reward.quantity
                            };
                        }
                    )
            }
        ]
    };
}
