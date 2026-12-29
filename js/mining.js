var miningIntervalId = null;

function getDefaultMiningStatistics() {
    return {
        totalCycles: 0,
        totalResources: 0,
        rareResources: 0,
        exceptionalResources: 0,
        resourcesByItem: {},
        cyclesByArea: {}
    };
}

function getDefaultMiningState() {
    return {
        level: 1,
        exp: 0,
        expToNextLevel:
            getMiningExpToNextLevel(1),

        isMining: false,

        selectedAreaId: "upper_shaft",
        activeAreaId: null,

        cycleStartedAt: 0,
        cycleDurationMs: 0,

        statistics:
            getDefaultMiningStatistics(),

        lastResult: null
    };
}

function ensureMiningState() {
    if (!player.mining || typeof player.mining !== "object") {
        player.mining = getDefaultMiningState();
    }

    if (!Number.isFinite(player.mining.level) || player.mining.level < 1) {
        player.mining.level = 1;
    }

    if (!Number.isFinite(player.mining.exp) || player.mining.exp < 0) {
        player.mining.exp = 0;
    }

    player.mining.expToNextLevel =
        getMiningExpToNextLevel(
            player.mining.level
        );

    while (
        player.mining.exp >=
        player.mining.expToNextLevel
    ) {
        player.mining.exp -=
            player.mining.expToNextLevel;
        player.mining.level++;
        player.mining.expToNextLevel =
            getMiningExpToNextLevel(
                player.mining.level
            );
    }

    if (!getMiningArea(player.mining.selectedAreaId)) {
        player.mining.selectedAreaId = "upper_shaft";
    }

    if (
        player.mining.activeAreaId !== null &&
        !getMiningArea(player.mining.activeAreaId)
    ) {
        player.mining.activeAreaId = null;
    }

    if (
        player.mining.isMining &&
        !player.mining.activeAreaId
    ) {
        player.mining.activeAreaId =
            player.mining.selectedAreaId;
    }

    if (typeof player.mining.isMining !== "boolean") {
        player.mining.isMining = false;
    }

    if (!Number.isFinite(player.mining.cycleStartedAt)) {
        player.mining.cycleStartedAt = 0;
    }

    if (!Number.isFinite(player.mining.cycleDurationMs)) {
        player.mining.cycleDurationMs = 0;
    }
    if (
        !player.mining.statistics ||
        typeof player.mining.statistics !==
        "object"
    ) {
        player.mining.statistics =
            getDefaultMiningStatistics();
    }

    const statistics =
        player.mining.statistics;

    statistics.totalCycles =
        Math.max(
            0,
            Math.floor(
                Number(
                    statistics.totalCycles
                ) || 0
            )
        );

    statistics.totalResources =
        Math.max(
            0,
            Math.floor(
                Number(
                    statistics.totalResources
                ) || 0
            )
        );

    statistics.rareResources =
        Math.max(
            0,
            Math.floor(
                Number(
                    statistics.rareResources
                ) || 0
            )
        );

    statistics.exceptionalResources =
        Math.max(
            0,
            Math.floor(
                Number(
                    statistics
                        .exceptionalResources
                ) || 0
            )
        );

    if (
        !statistics.resourcesByItem ||
        typeof statistics.resourcesByItem !==
        "object" ||
        Array.isArray(
            statistics.resourcesByItem
        )
    ) {
        statistics.resourcesByItem = {};
    }

    if (
        !statistics.cyclesByArea ||
        typeof statistics.cyclesByArea !==
        "object" ||
        Array.isArray(
            statistics.cyclesByArea
        )
    ) {
        statistics.cyclesByArea = {};
    }

    Object.keys(
        statistics.resourcesByItem
    ).forEach(itemId => {
        statistics.resourcesByItem[itemId] =
            Math.max(
                0,
                Math.floor(
                    Number(
                        statistics
                            .resourcesByItem[
                        itemId
                        ]
                    ) || 0
                )
            );
    });
}


function recordMiningProgress(
    resources,
    completedCycles = 0,
    areaId = null
) {
    ensureMiningState();

    const statistics =
        player.mining.statistics;

    const safeCompletedCycles =
        Math.max(
            0,
            Math.floor(
                Number(
                    completedCycles
                ) || 0
            )
        );

    statistics.totalCycles +=
        safeCompletedCycles;

    if (
        areaId &&
        safeCompletedCycles > 0
    ) {
        const previousAreaCycles =
            Math.max(
                0,
                Math.floor(
                    Number(
                        statistics.cyclesByArea[
                        areaId
                        ]
                    ) || 0
                )
            );

        statistics.cyclesByArea[
            areaId
        ] =
            previousAreaCycles +
            safeCompletedCycles;
    }

    if (!Array.isArray(resources)) {
        return;
    }

    resources.forEach(resource => {
        if (!resource) {
            return;
        }

        const itemId =
            resource.itemId;

        const quantity =
            Math.max(
                0,
                Math.floor(
                    Number(
                        resource.quantity ??
                        1
                    ) || 0
                )
            );

        if (
            !itemId ||
            quantity <= 0
        ) {
            return;
        }

        statistics.totalResources +=
            quantity;

        if (typeof recordGatheringMastery === "function") {
            recordGatheringMastery("mining", areaId, quantity);
        }

        statistics.resourcesByItem[
            itemId
        ] =
            (
                Number(
                    statistics
                        .resourcesByItem[
                    itemId
                    ]
                ) || 0
            ) +
            quantity;

        if (
            resource.rarityGroup ===
            "rare"
        ) {
            statistics.rareResources +=
                quantity;
        }

        if (
            resource.rarityGroup ===
            "exceptional"
        ) {
            statistics
                .exceptionalResources +=
                quantity;
        }
    });
}

function getMiningExpToNextLevel(level) {
    const normalizedLevel =
        Math.max(
            1,
            Math.floor(
                Number(level) || 1
            )
        );

    const levelIndex =
        normalizedLevel - 1;

    return Math.floor(
        Math.floor(
        100 +
        levelIndex * 8 +
        Math.pow(
            levelIndex,
            1.7
        ) * 4.8
    ) * getProfessionRequirementScale(normalizedLevel, 5.65)
    );
}

function isMiningAreaUnlocked(area) {
    ensureMiningState();

    return Boolean(
        area &&
        player.mining.level >= area.requiredMiningLevel
    );
}

function openMiningScreen() {
    ensureMiningState();

    showScreen(
        "screen-mining-locations"
    );
}

function enterMiningArea(areaId) {
    ensureMiningState();

    const area = getMiningArea(areaId);

    if (!area) {
        console.warn(
            "Nie znaleziono obszaru kopalni:",
            areaId
        );

        return;
    }

    if (!isMiningAreaUnlocked(area)) {
        if (
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Ten obszar wymaga " +
                area.requiredMiningLevel +
                " poziomu kopania.",
                "error"
            );
        }

        return;
    }

    player.mining.selectedAreaId =
        areaId;

    const shouldSwitchMiningArea =
        player.mining.isMining &&
        player.mining.activeAreaId !== areaId;

    if (shouldSwitchMiningArea) {
        stopMining(false);
    }

    player.mining.lastResult =
        null;

    if (shouldSwitchMiningArea) {
        startMining();
        return;
    }

    saveGame();

    if (
        typeof renderMining ===
        "function"
    ) {
        renderMining();
    }
}

function startMining() {
    ensureMiningState();

    const area = getMiningArea(player.mining.selectedAreaId);

    if (!area || !isMiningAreaUnlocked(area)) {
        if (typeof showNotification === "function") {
            showNotification(
                "Najpierw wybierz odblokowany obszar kopalni.",
                "error"
            );
        }

        return;
    }

    if (player.mining.isMining || miningIntervalId) {
        return;
    }

    const activityCanStart =
        prepareActivityStart(
            ACTIVITY_TYPES.MINING
        );

    if (!activityCanStart) {
        return;
    }

    applyActivityLoadout("mining");

    player.mining.isMining = true;

    player.mining.activeAreaId =
        player.mining.selectedAreaId;

    beginMiningCycle(area);

    miningIntervalId = setInterval(updateMining, 100);

    if (typeof addSystemLog === "function") {
        addSystemLog(
            "⛏️ Rozpoczęto kopanie: " +
            area.name +
            ".",
            "mining"
        );
    }

    saveGame();
    render();
}

function stopMining(writeLog = true) {
    ensureMiningState();

    const wasMining =
        player.mining.isMining ||
        miningIntervalId !== null;

    player.mining.isMining = false;
    player.mining.activeAreaId = null;

    player.mining.cycleStartedAt = 0;
    player.mining.cycleDurationMs = 0;

    if (miningIntervalId !== null) {
        clearInterval(miningIntervalId);
        miningIntervalId = null;
    }

    if (
        wasMining &&
        writeLog &&
        typeof addSystemLog === "function"
    ) {
        addSystemLog(
            "⏹️ Zatrzymano kopanie.",
            "mining"
        );
    }

    if (wasMining) {
        saveGame();
        render();
    }
}

function toggleMiningInViewedArea() {
    ensureMiningState();

    const isMiningThisArea =
        player.mining.isMining &&
        player.mining.activeAreaId ===
        player.mining.selectedAreaId;

    if (isMiningThisArea) {
        stopMining();
        return;
    }

    if (player.mining.isMining) {
        stopMining(false);
    }

    startMining();
}

function beginMiningCycle(area) {
    if (!area) {
        return;
    }

    /*
     * Premia z aktywnej mikstury górnika.
     */
    const potionMiningSpeedBonus =
        typeof getActivePotionEffectValue ===
            "function"
            ? getActivePotionEffectValue(
                "mining_speed"
            )
            : 0;

    /*
     * Premia z wybranego kilofa.
     */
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

    const totalMiningSpeedBonus =
        Math.max(
            0,
            Number(
                potionMiningSpeedBonus
            ) || 0
        ) +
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
        (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("mining", "speedPercent") : 0);

    const speedMultiplier =
        1 +
        totalMiningSpeedBonus /
        100;

    const baseDurationMilliseconds =
        Math.max(
            1000,
            Number(
                area.durationSeconds
            ) * 1000
        );

    const finalDurationMilliseconds =
        baseDurationMilliseconds /
        speedMultiplier;

    player.mining.cycleStartedAt =
        Date.now();

    player.mining.cycleDurationMs =
        Math.max(
            1000,
            Math.round(
                finalDurationMilliseconds
            )
        );
}

function updateMining() {
    ensureMiningState();

    if (!player.mining.isMining) {
        stopMining(false);
        return;
    }

    const area = getMiningArea(
        player.mining.activeAreaId
    );

    if (!area || !isMiningAreaUnlocked(area)) {
        stopMining(false);
        return;
    }

    const elapsed =
        Date.now() -
        player.mining.cycleStartedAt;

    if (
        elapsed >=
        player.mining.cycleDurationMs
    ) {
        completeMiningCycle(area);

        /* Drzewko górnictwa: szansa na natychmiastowy, darmowy dodatkowy cykl. */
        const instantCycleChance = typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("mining", "instantCycleChancePercent") : 0;
        if (Math.random() * 100 < instantCycleChance) {
            completeMiningCycle(area);
        }

        beginMiningCycle(area);

        saveGame();

        if (
            typeof renderMiningActivity ===
            "function"
        ) {
            const activityContainer =
                document.getElementById(
                    "mining-activity"
                );

            if (activityContainer) {
                renderMiningActivity(
                    activityContainer
                );
            }
        }

        return;
    }

    updateMiningProgressUI();
}

function completeMiningCycle(area) {
    const foundResources = [];

    const basicDrop =
        chooseWeightedMiningDrop(
            area.basicDrops
        );

    if (basicDrop) {
        foundResources.push({
            ...basicDrop,
            rarityGroup: "basic"
        });
    }

    const extraOreChance =
        typeof getProfessionToolBonus ===
            "function"
            ? getProfessionToolBonus(
                "pickaxe",
                "extraOreChancePercent"
            )
            : 0;
    const professionExtraOreChance = typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("mining", "extraOreChancePercent") : 0;

    const didFindExtraOre =
        basicDrop &&
        Math.random() * 100 <
        Math.max(
            0,
            Number(
                extraOreChance
            ) || 0
        ) + professionExtraOreChance;

    if (didFindExtraOre) {
        foundResources.push({
            ...basicDrop,
            rarityGroup: "basic",
            isToolBonus: true,
            miningExp: 0
        });
    }

    if (
        basicDrop &&
        typeof rollCompanionExtraMaterial === "function" &&
        rollCompanionExtraMaterial()
    ) {
        foundResources.push({
            ...basicDrop,
            rarityGroup: "basic",
            isToolBonus: true,
            miningExp: 0
        });
    }

    /* Niedźwiedź (Potężne uderzenie): dodatkowy surowiec tego samego rodzaju i/lub rzadki materiał. */
    const bearStrike =
        typeof rollBearMightyStrike === "function"
            ? rollBearMightyStrike(area, basicDrop)
            : null;

    if (bearStrike && bearStrike.extra) {
        foundResources.push({
            ...basicDrop,
            rarityGroup: "basic",
            isToolBonus: true,
            miningExp: 0
        });
    }

    if (bearStrike && bearStrike.rareDrop) {
        foundResources.push({
            ...bearStrike.rareDrop,
            rarityGroup: "rare",
            isToolBonus: true,
            miningExp: 0
        });
    }

    if (
        Math.random() * 100 <
        (typeof getCompanionGatherRareChance === "function"
            ? getCompanionGatherRareChance(area.rareChance || 0)
            : (area.rareChance || 0)) +
        (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("mining", "rareChanceBonus") : 0) +
        (typeof getSettlementBonus === "function" ? getSettlementBonus("gatheringRareChanceBonus") : 0)
    ) {
        const rareDrop =
            chooseWeightedMiningDrop(area.rareDrops);

        if (rareDrop) {
            foundResources.push({
                ...rareDrop,
                rarityGroup: "rare"
            });
        }
    }

    if (
        Math.random() * 100 <
        ((area.exceptionalChance || 0) + (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("mining", "exceptionalChanceBonus") : 0))
    ) {
        const exceptionalDrop =
            chooseWeightedMiningDrop(
                area.exceptionalDrops
            );

        if (exceptionalDrop) {
            foundResources.push({
                ...exceptionalDrop,
                rarityGroup: "exceptional"
            });
        }
    }

    const outfitDrop = typeof rollOutfitMiningBonusDrop === "function"
        ? rollOutfitMiningBonusDrop(area)
        : null;
    if (outfitDrop) {
        foundResources.push(outfitDrop);
    }

    let totalMiningExp = 0;

    foundResources.forEach(resource => {
        /*
         * Dodatkowy surowiec z kilofa
         * nie jest ponownie podwajany.
         */
        const resourceQuantity =
            resource.isToolBonus
                ? 1
                : (
                    typeof rollBountifulHarvestAmount ===
                        "function"
                        ? rollBountifulHarvestAmount(1)
                        : 1
                );

        /* Drzewko górnictwa: szansa na podwójny uzysk (dodatkowa sztuka). */
        const professionDoubleChance = typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("mining", "doubleYieldChancePercent") : 0;
        const doubleBonus =
            !resource.isToolBonus &&
            Math.random() * 100 < professionDoubleChance
                ? 1
                : 0;

        /* Talizman górnika: podwójne klejnoty i znaleziska. */
        const findBonus =
            !resource.isToolBonus &&
            resource.rarityGroup !== "basic" &&
            typeof getOutfitBonus === "function" &&
            Math.random() * 100 < getOutfitBonus("mining", "rareDoubleChancePercent")
                ? 1
                : 0;

        resource.quantity =
            resourceQuantity + doubleBonus + findBonus;

        addItemToInventory(
            resource.itemId,
            resource.quantity
        );

        /*
         * Doświadczenie naliczamy tylko
         * za podstawowy surowiec.
         */
        totalMiningExp +=
            resource.miningExp || 0;
    });

    recordMiningProgress(
        foundResources,
        1,
        area.id
    );


    if (
        typeof updateQuestMenuHighlight ===
        "function"
    ) {
        updateQuestMenuHighlight();
    }
    addMiningExp(totalMiningExp);

    player.mining.lastResult = {
        time: Date.now(),
        totalMiningExp: totalMiningExp,
        resources: foundResources.map(resource => ({
            itemId: resource.itemId,
            rarityGroup: resource.rarityGroup,
            miningExp: resource.miningExp,
            quantity: Math.max(
                1,
                Number(resource.quantity) || 1
            )
        }))
    };

    logImportantMiningFinds(foundResources);

    if (typeof renderInventory === "function") {
        renderInventory();
    }
}

function chooseWeightedMiningDrop(dropList) {
    if (!Array.isArray(dropList) || dropList.length === 0) {
        return null;
    }

    const totalWeight = dropList.reduce(
        (sum, drop) => sum + Math.max(0, drop.weight || 0),
        0
    );

    if (totalWeight <= 0) {
        return dropList[0];
    }

    let roll = Math.random() * totalWeight;

    for (const drop of dropList) {
        roll -= Math.max(0, drop.weight || 0);

        if (roll <= 0) {
            return drop;
        }
    }

    return dropList[dropList.length - 1];
}

function addMiningExp(amount) {
    amount = scaleProfessionExpForProfession(amount, "mining");
    /* Drzewko górnictwa: premia do EXP kopania. */
    amount *= 1 + (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("mining", "expPercent") : 0) / 100;
    ensureMiningState();

    const gainedExp =
        typeof applyProfessionExperienceBonus ===
            "function"
            ? applyProfessionExperienceBonus(
                amount
            )
            : Math.max(
                0,
                Number(amount) || 0
            );

    if (gainedExp <= 0) {
        return;
    }

    player.mining.exp += gainedExp;

    while (
        player.mining.exp >=
        player.mining.expToNextLevel
    ) {
        player.mining.exp -=
            player.mining.expToNextLevel;

        player.mining.level++;

        player.mining.expToNextLevel =
            getMiningExpToNextLevel(
                player.mining.level
            );

        if (typeof addSystemLog === "function") {
            addSystemLog(
                "⬆️ Osiągnięto " +
                player.mining.level +
                " poziom kopania.",
                "mining-level"
            );
        }

        const unlockedArea =
            miningAreas.find(area => {
                return (
                    area.requiredMiningLevel ===
                    player.mining.level
                );
            });

        if (
            unlockedArea &&
            typeof addSystemLog === "function"
        ) {
            addSystemLog(
                "🗺️ Odblokowano obszar kopalni: " +
                unlockedArea.name +
                ".",
                "mining-unlock"
            );
        }

        if (
            unlockedArea &&
            typeof showNotification === "function"
        ) {
            showNotification(
                "Odblokowano: " +
                unlockedArea.name +
                "!",
                "success"
            );
        }
    }
}

function logImportantMiningFinds(foundResources) {
    if (typeof addSystemLog !== "function") {
        return;
    }

    foundResources.forEach(resource => {
        if (
            resource.rarityGroup !== "rare" &&
            resource.rarityGroup !== "exceptional"
        ) {
            return;
        }

        const item = items[resource.itemId];
        const itemName =
            item?.name || resource.itemId;

        if (resource.rarityGroup === "exceptional") {
            addSystemLog(
                "🌟 Znaleziono wyjątkowy surowiec: " +
                itemName +
                ". +" +
                resource.miningExp +
                " EXP kopania.",
                "mining-exceptional"
            );
        } else {
            addSystemLog(
                "💎 Znaleziono rzadki surowiec: " +
                itemName +
                ". +" +
                resource.miningExp +
                " EXP kopania.",
                "mining-rare"
            );
        }
    });
}

function getMiningProgressPercent() {
    ensureMiningState();

    if (
        !player.mining.isMining ||
        !player.mining.cycleStartedAt ||
        !player.mining.cycleDurationMs
    ) {
        return 0;
    }

    const elapsed =
        Date.now() - player.mining.cycleStartedAt;

    return Math.max(
        0,
        Math.min(
            100,
            elapsed /
            player.mining.cycleDurationMs *
            100
        )
    );
}

function resumeMining() {
    ensureMiningState();

    /*
        Jeżeli zapis mówi, że gracz nie kopał,
        nie mamy czego wznawiać.
    */
    if (!player.mining.isMining) {
        return;
    }

    /*
        Sprawdzamy obszar zapisany jako aktywny.
    */
    const area =
        getMiningArea(
            player.mining.activeAreaId
        );

    /*
        Jeżeli obszar nie istnieje albo nie jest
        odblokowany, bezpiecznie kończymy kopanie.
    */
    if (
        !area ||
        !isMiningAreaUnlocked(area)
    ) {
        stopMining(false);
        return;
    }

    /*
        Zabezpieczenie przed uruchomieniem
        drugiego identycznego interwału.
    */
    if (miningIntervalId !== null) {
        clearInterval(
            miningIntervalId
        );
    }

    /*
        Gdy w starszym zapisie brakuje czasu cyklu,
        rozpoczynamy nowy cykl.
    */
    if (
        !player.mining.cycleStartedAt ||
        !player.mining.cycleDurationMs
    ) {
        beginMiningCycle(area);
    }

    /*
        Ponownie uruchamiamy timer kopania.
    */
    miningIntervalId =
        setInterval(
            updateMining,
            100
        );

    if (
        typeof renderMining ===
        "function"
    ) {
        renderMining();
    }
}
