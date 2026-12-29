function processOfflineHerbalismProgress(
    savedAt,
    currentTime = Date.now()
) {
    ensureHerbalismState();

    if (!player.herbalism.isGathering) {
        return null;
    }

    const area = getHerbalismArea(
        player.herbalism.activeAreaId
    );

    if (!area) {
        return null;
    }

    const baseCycleDurationMs = Math.max(
        1000,
        Number(area.durationSeconds) * 1000
    );

    const herbalismSpeedEffect =
        player.activeEffects
            ?.potionEffects
            ?.herbalism_speed || null;

    const toolHerbalismSpeedBonus =
        typeof getProfessionToolBonus ===
            "function"
            ? getProfessionToolBonus(
                "sickle",
                "herbalismSpeedPercent"
            )
            : 0;

    const setHerbalismSpeedBonus =
        typeof getActiveEquipmentSetActivityBonus ===
            "function"
            ? getActiveEquipmentSetActivityBonus(
                "herbalismSpeedPercent"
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
                player.herbalism
                    .cycleStartedAt,

            cycleDurationMs:
                player.herbalism
                    .cycleDurationMs,

            baseCycleDurationMs:
                baseCycleDurationMs,

            speedEffect:
                herbalismSpeedEffect,

            persistentSpeedBonus:
                Math.max(
                    0,
                    Number(
                        toolHerbalismSpeedBonus
                    ) || 0
                ) +
                Math.max(
                    0,
                    Number(
                        setHerbalismSpeedBonus
                    ) || 0
                ) +
                skillGatheringSpeedBonus +
                (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("herbalism", "speedPercent") : 0)
        });

    player.herbalism.cycleStartedAt =
        cycleProgress.cycleStartedAt;

    player.herbalism.cycleDurationMs =
        cycleProgress.cycleDurationMs;

    if (
        cycleProgress.completedCycles <= 0
    ) {
        return null;
    }

    /* Drzewko zielarstwa: natychmiastowe dodatkowe cykle. */
    cycleProgress.completedCycles +=
        getOfflineOccurrenceCount(
            cycleProgress.completedCycles,
            typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("herbalism", "instantCycleChancePercent") : 0
        );

    const basicDropCount =
        cycleProgress.completedCycles;

    const professionExtraHerbCount =
        getOfflineOccurrenceCount(
            cycleProgress.completedCycles,
            typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("herbalism", "extraOreChancePercent") : 0
        );

    if (typeof recordOfflineCompanionStats === "function") {
        recordOfflineCompanionStats({ cycles: cycleProgress.completedCycles });
    }

    const rareDropCount =
        getOfflineOccurrenceCount(
            cycleProgress.completedCycles,
            (typeof getCompanionGatherRareChance === "function"
                ? getCompanionGatherRareChance(area.rareChance)
                : area.rareChance) +
            (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("herbalism", "rareChanceBonus") : 0) +
            (typeof getSettlementBonus === "function" ? getSettlementBonus("gatheringRareChanceBonus") : 0)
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
            (area.exceptionalChance || 0) + (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("herbalism", "exceptionalChanceBonus") : 0)
        );

    /* Strój zielarza: dodatkowe zioła z poprzedniego obszaru, bez EXP. */
    const outfitSourceArea = herbalismAreas[Math.max(0, herbalismAreas.findIndex(entry => entry.id === area.id) - 1)];
    const outfitExtraCount = getOfflineOccurrenceCount(
        cycleProgress.completedCycles,
        typeof getOutfitBonus === "function" ? getOutfitBonus("herbalism", "oreBonusChance") : 0
    );

    const rewards = [
        ...distributeOfflineDrops(
            outfitSourceArea.basicDrops,
            outfitExtraCount,
            "basic",
            "noExperience"
        ),

        ...distributeOfflineDrops(
            area.basicDrops,
            basicDropCount,
            "basic",
            "herbalismExp"
        ),

        ...distributeOfflineDrops(
            area.basicDrops,
            companionExtraCount,
            "basic",
            "noExperience"
        ),

        ...distributeOfflineDrops(
            area.basicDrops,
            professionExtraHerbCount,
            "basic",
            "noExperience"
        ),

        ...distributeOfflineDrops(
            area.rareDrops,
            rareDropCount,
            "rare",
            "herbalismExp"
        ),

        ...distributeOfflineDrops(
            area.exceptionalDrops,
            exceptionalDropCount,
            "exceptional",
            "herbalismExp"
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

        reward.experienceQuantity =
            baseQuantity;

        const doubleQuantity =
            getOfflineOccurrenceCount(
                baseQuantity,
                typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("herbalism", "doubleYieldChancePercent") : 0
            );

        const findQuantity =
            reward.rarityGroup !== "basic" && typeof getOutfitBonus === "function"
                ? getOfflineOccurrenceCount(baseQuantity, getOutfitBonus("herbalism", "rareDoubleChancePercent"))
                : 0;

        reward.quantity =
            baseQuantity +
            bonusQuantity +
            doubleQuantity +
            findQuantity;
    });

    /* Nasiona roślin ogrodowych (jak w completeHerbalismCycle: GARDEN_PLANT_SEED_DROP_CHANCE_PERCENT na cykl). */
    let gardenSeedsFound = 0;

    if (
        typeof GARDEN_PLANT_SEED_DROP_CHANCE_PERCENT !== "undefined" &&
        typeof pickGardenSeedPlantId === "function"
    ) {
        const seedCount = getOfflineOccurrenceCount(
            cycleProgress.completedCycles,
            GARDEN_PLANT_SEED_DROP_CHANCE_PERCENT
        );

        for (let index = 0; index < seedCount; index++) {
            const plantId = pickGardenSeedPlantId();

            if (plantId) {
                addItemToInventory(plantId + "_seed", 1);
                gardenSeedsFound += 1;
            }
        }
    }

    let totalItems = 0;
    let totalHerbalismExp = 0;

    rewards.forEach(reward => {
        addItemToInventory(
            reward.itemId,
            reward.quantity
        );

        totalItems +=
            reward.quantity;

        totalHerbalismExp +=
            reward.experience *
            (
                reward.experienceQuantity ??
                reward.quantity
            );
    });

    if (
        typeof recordHerbalismProgress ===
        "function"
    ) {
        recordHerbalismProgress(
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
        player.herbalism.level;

    addHerbalismExp(
        totalHerbalismExp
    );

    const summaryStats = [
        {
            label: "Ukończone cykle",
            value:
                cycleProgress
                    .completedCycles
        },
        {
            label: "EXP zielarstwa",
            value: totalHerbalismExp,
            prefix: "+"
        },
        {
            label: "Zdobyte składniki",
            value: totalItems,
            prefix: "+"
        }
    ];

    if (gardenSeedsFound > 0) {
        summaryStats.push({
            label: "Nasiona ogrodu",
            value: gardenSeedsFound,
            prefix: "+"
        });
    }

    if (
        player.herbalism.level >
        levelBefore
    ) {
        summaryStats.push({
            label:
                "Nowy poziom zielarstwa",

            value:
                player.herbalism.level
        });
    }

    if (
        typeof addSystemLog ===
        "function"
    ) {
        addSystemLog(
            "🌙 Zielarstwo offline: " +
            cycleProgress.completedCycles +
            " cykli, +" +
            totalItems +
            " składników i +" +
            totalHerbalismExp +
            " EXP zielarstwa.",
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
                icon: "🌿",

                title:
                    "Zielarstwo — " +
                    area.name,

                stats: summaryStats,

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
