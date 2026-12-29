function processOfflineFishingProgress(
    savedAt,
    currentTime = Date.now()
) {
    ensureFishingState();

    if (!player.fishing.isFishing) {
        return null;
    }

    const area = getFishingArea(
        player.fishing.activeAreaId
    );
    if (!area) {
        return null;
    }

    const baseCycleDurationMs = Math.max(
        1000,
        Number(area.durationSeconds) * 1000
    );
    const toolFishingSpeedBonus =
        typeof getProfessionToolBonus ===
            "function"
            ? getProfessionToolBonus(
                "fishingRod",
                "fishingSpeedPercent"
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
                player.fishing.cycleStartedAt,
            cycleDurationMs:
                player.fishing.cycleDurationMs,
            baseCycleDurationMs:
                baseCycleDurationMs,
            speedEffect: null,

            persistentSpeedBonus:
                Math.max(
                    0,
                    Number(
                        toolFishingSpeedBonus
                    ) || 0
                ) +
                skillGatheringSpeedBonus +
                (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("fishing", "speedPercent") : 0)
        });

    player.fishing.cycleStartedAt =
        cycleProgress.cycleStartedAt;
    player.fishing.cycleDurationMs =
        cycleProgress.cycleDurationMs;

    if (
        cycleProgress.completedCycles <= 0
    ) {
        return null;
    }

    /* Drzewko łowienia: natychmiastowe dodatkowe połowy. */
    cycleProgress.completedCycles +=
        getOfflineOccurrenceCount(
            cycleProgress.completedCycles,
            typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("fishing", "instantCycleChancePercent") : 0
        );

    const completedCycles =
        cycleProgress.completedCycles;
    const selectedBait = getFishingBait(
        player.fishing.selectedBaitId ||
        player.fishing.activeBaitId
    );
    const availableBaitQuantity =
        selectedBait
            ? getFishingBaitQuantity(
                selectedBait.itemId
            )
            : 0;
    /* Wydra: część przynęt nie zostaje zużyta, więc starcza ich na więcej cykli. */
    const baitSaveRatio =
        Math.min(
            0.9,
            ((typeof getCompanionBonus === "function"
                ? getCompanionBonus("baitSave")
                : 0) +
            (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("fishing", "baitSaveChancePercent") : 0)) / 100
        );
    const baitedCycles = Math.min(
        completedCycles,
        baitSaveRatio > 0
            ? Math.floor(availableBaitQuantity / (1 - baitSaveRatio))
            : availableBaitQuantity
    );
    const baitConsumed =
        baitSaveRatio > 0
            ? Math.min(
                availableBaitQuantity,
                Math.ceil(baitedCycles * (1 - baitSaveRatio))
            )
            : baitedCycles;
    if (typeof recordOfflineCompanionStats === "function") {
        recordOfflineCompanionStats({ cycles: completedCycles });
    }

    const regularCycles =
        completedCycles - baitedCycles;

    function buildFishingRewards(
        cycleCount,
        bait = null
    ) {
        if (cycleCount <= 0) {
            return [];
        }

        const rareDropCount =
            getOfflineOccurrenceCount(
                cycleCount,
                area.rareChance +
                (bait?.rareChanceBonus || 0) +
                (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("fishing", "rareChanceBonus") : 0) +
                (typeof getSettlementBonus === "function" ? getSettlementBonus("gatheringRareChanceBonus") : 0)
            );
        const treasureDropCount =
            getOfflineOccurrenceCount(
                cycleCount,
                typeof getCompanionFishTreasureChance === "function"
                    ? getCompanionFishTreasureChance(
                        area.treasureChance +
                        (bait?.treasureChanceBonus || 0) +
                        (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("fishing", "treasureChanceBonus") : 0)
                    )
                    : area.treasureChance +
                    (bait?.treasureChanceBonus || 0) +
                    (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("fishing", "treasureChanceBonus") : 0)
            );
        const sizeMultiplier =
            1 +
            (bait?.sizeBonus || 0) /
            100;
        /* Strój rybaka: dodatkowe ryby z poprzedniego łowiska, bez EXP. */
        const outfitSourceArea = fishingAreas[Math.max(0, fishingAreas.findIndex(entry => entry.id === area.id) - 1)];
        const groupRewards = [
            ...distributeOfflineDrops(
                outfitSourceArea.basicDrops,
                getOfflineOccurrenceCount(
                    cycleCount,
                    typeof getOutfitBonus === "function" ? getOutfitBonus("fishing", "oreBonusChance") : 0
                ),
                "basic",
                "noExperience"
            ),
            ...distributeOfflineDrops(
                area.basicDrops,
                cycleCount,
                "basic",
                "fishingExp"
            ),
            ...distributeOfflineDrops(
                area.basicDrops,
                getOfflineOccurrenceCount(
                    cycleCount,
                    typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("fishing", "extraOreChancePercent") : 0
                ),
                "basic",
                "noExperience"
            ),
            ...distributeOfflineDrops(
                area.rareDrops,
                rareDropCount,
                "rare",
                "fishingExp"
            ),
            ...distributeOfflineDrops(
                area.treasureDrops,
                treasureDropCount,
                "treasure",
                "fishingExp"
            )
        ];

        groupRewards.forEach(reward => {
            if (
                reward.rarityGroup ===
                "treasure"
            ) {
                return;
            }

            const dropDefinition =
                getFishingDropDefinition(
                    reward.itemId,
                    area
                );

            if (dropDefinition) {
                reward.recordSizeCm =
                    Math.round(
                        rollFishingSize(
                            dropDefinition,
                            reward.quantity
                        ) *
                        sizeMultiplier *
                        10
                    ) / 10;
            }
        });

        return groupRewards;
    }

    const rewards = [
        ...buildFishingRewards(
            baitedCycles,
            selectedBait
        ),
        ...buildFishingRewards(
            regularCycles,
            null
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

        /*
         * Skarby nie są podwajane.
         */
        const bonusQuantity =
            reward.rarityGroup ===
                "treasure"
                ? 0
                : (
                    typeof getOfflineOccurrenceCount ===
                        "function"
                        ? getOfflineOccurrenceCount(
                            baseQuantity,
                            bountifulHarvestChance
                        )
                        : 0
                );

        reward.experienceQuantity =
            baseQuantity;

        const doubleQuantity =
            reward.rarityGroup === "treasure"
                ? 0
                : getOfflineOccurrenceCount(
                    baseQuantity,
                    typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("fishing", "doubleYieldChancePercent") : 0
                );

        const findQuantity =
            reward.rarityGroup === "rare" && typeof getOutfitBonus === "function"
                ? getOfflineOccurrenceCount(baseQuantity, getOutfitBonus("fishing", "rareDoubleChancePercent"))
                : 0;

        reward.quantity =
            baseQuantity +
            bonusQuantity +
            doubleQuantity +
            findQuantity;
    });

    if (
        selectedBait &&
        baitedCycles > 0
    ) {
        if (
            typeof removeItemFromInventory ===
            "function"
        ) {
            removeItemFromInventory(
                selectedBait.itemId,
                baitConsumed
            );
        } else {
            for (
                let index = 0;
                index < baitConsumed;
                index++
            ) {
                consumeFishingBait(
                    selectedBait.itemId
                );
            }
        }
    }

    /*
     * Wydra (Szczęśliwy połów): dodatkowe ryby tego samego gatunku co złowione w tych cyklach
     * (proporcjonalnie do ilości) oraz przedmioty z tabeli skarbów tego łowiska. Bez EXP-a i bez
     * mnożnika obfitych zbiorów; dodawane tylko przy rzeczywistym rozliczeniu.
     */
    const otterCounts =
        typeof getOtterLuckOfflineCounts === "function"
            ? getOtterLuckOfflineCounts(
                completedCycles
            )
            : { fishCount: 0, itemCount: 0 };

    const otterRewards = [
        ...distributeOfflineDrops(
            rewards
                .filter(reward => reward.rarityGroup === "basic")
                .map(reward => ({
                    itemId: reward.itemId,
                    weight: reward.experienceQuantity
                })),
            otterCounts.fishCount,
            "basic",
            "noExperience"
        ),

        ...distributeOfflineDrops(
            area.treasureDrops,
            otterCounts.itemCount,
            "treasure",
            "noExperience"
        )
    ];

    otterRewards.forEach(reward => {
        // Bonusowe łupy Wydry nie przyznają EXP wędkarstwa.
        reward.experienceQuantity = 0;
        rewards.push(reward);
    });

    player.fishing.activeBaitId =
        getUsableSelectedFishingBait()
            ?.itemId || null;

    let totalItems = 0;
    let totalFishingExp = 0;

    rewards.forEach(reward => {
        addItemToInventory(
            reward.itemId,
            reward.quantity
        );
        totalItems += reward.quantity;
        totalFishingExp +=
            reward.experience *
            (
                reward.experienceQuantity ??
                reward.quantity
            );
    });

    recordFishingProgress(
        rewards,
        completedCycles,
        area.id
    );

    const newRecords = rewards.filter(
        reward => {
            return (
                reward.isNewRecord === true
            );
        }
    );

    const levelBefore =
        player.fishing.level;
    addFishingExp(totalFishingExp);

    const summaryStats = [
        {
            label: "Zakończone połowy",
            value: completedCycles
        },
        {
            label: "EXP łowienia",
            value: totalFishingExp,
            prefix: "+"
        },
        {
            label: "Zdobyte przedmioty",
            value: totalItems,
            prefix: "+"
        }
    ];

    if (otterCounts.fishCount > 0) {
        summaryStats.push({
            label: "🦦 Szczęśliwy połów: dodatkowe ryby",
            value: otterCounts.fishCount,
            prefix: "+"
        });
    }

    if (otterCounts.itemCount > 0 && otterRewards.some(reward => reward.rarityGroup === "treasure")) {
        summaryStats.push({
            label: "🦦 Szczęśliwy połów: dodatkowe przedmioty",
            value: otterCounts.itemCount,
            prefix: "+"
        });
    }

    if (newRecords.length > 0) {
        summaryStats.push({
            label: "Nowe rekordy",
            value: newRecords.length,
            prefix: "+"
        });
    }

    if (
        selectedBait &&
        baitedCycles > 0
    ) {
        summaryStats.push({
            label:
                "Zużyte przynęty — " +
                (
                    items[
                        selectedBait.itemId
                    ]?.name ||
                    selectedBait.itemId
                ),
            value: baitConsumed
        });
    }

    if (
        player.fishing.level >
        levelBefore
    ) {
        summaryStats.push({
            label:
                "Nowy poziom łowienia",
            value: player.fishing.level
        });
    }

    if (typeof addSystemLog === "function") {
        addSystemLog(
            "🌙 Łowienie offline: " +
            completedCycles +
            " połowów, +" +
            totalItems +
            " przedmiotów i +" +
            totalFishingExp +
            " EXP łowienia.",
            "offline"
        );
    }

    const summaryItemsById = {};
    rewards.forEach(reward => {
        summaryItemsById[reward.itemId] =
            (summaryItemsById[
                reward.itemId
            ] || 0) +
            reward.quantity;
    });

    return {
        durationMilliseconds:
            Math.max(
                0,
                currentTime -
                (Number(savedAt) ||
                    currentTime)
            ),
        sections: [
            {
                icon: "🎣",
                title:
                    "Łowienie — " +
                    area.name,
                stats: summaryStats,
                items: Object.entries(
                    summaryItemsById
                ).map(
                    ([itemId, quantity]) => {
                        return {
                            itemId: itemId,
                            quantity: quantity
                        };
                    }
                )
            }
        ]
    };
}
