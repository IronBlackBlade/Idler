let herbalismIntervalId = null;

function getDefaultHerbalismStatistics() {
    return {
        totalCycles: 0,
        totalIngredients: 0,
        rareIngredients: 0,
        exceptionalIngredients: 0,
        ingredientsByItem: {},
        cyclesByArea: {}
    };
}

function getDefaultHerbalismState() {
    return {
        level: 1,
        exp: 0,
        expToNextLevel:
            getHerbalismExpToNextLevel(1),

        isGathering: false,

        selectedAreaId:
            "forest_clearing",

        activeAreaId: null,

        cycleStartedAt: 0,
        cycleDurationMs: 0,

        statistics:
            getDefaultHerbalismStatistics(),

        lastResult: null
    };
}

function ensureHerbalismState() {
    if (
        !player.herbalism ||
        typeof player.herbalism !==
        "object"
    ) {
        player.herbalism =
            getDefaultHerbalismState();
    }

    if (
        !Number.isFinite(
            player.herbalism.level
        ) ||
        player.herbalism.level < 1
    ) {
        player.herbalism.level = 1;
    }

    if (
        !Number.isFinite(
            player.herbalism.exp
        ) ||
        player.herbalism.exp < 0
    ) {
        player.herbalism.exp = 0;
    }

    player.herbalism.expToNextLevel =
        getHerbalismExpToNextLevel(
            player.herbalism.level
        );

    while (
        player.herbalism.exp >=
        player.herbalism
            .expToNextLevel
    ) {
        player.herbalism.exp -=
            player.herbalism
                .expToNextLevel;
        player.herbalism.level++;
        player.herbalism
            .expToNextLevel =
            getHerbalismExpToNextLevel(
                player.herbalism.level
            );
    }

    if (
        !getHerbalismArea(
            player.herbalism.selectedAreaId
        )
    ) {
        player.herbalism.selectedAreaId =
            "forest_clearing";
    }

    if (
        player.herbalism.activeAreaId !==
        null &&
        !getHerbalismArea(
            player.herbalism.activeAreaId
        )
    ) {
        player.herbalism.activeAreaId =
            null;
    }

    if (
        typeof player.herbalism
            .isGathering !== "boolean"
    ) {
        player.herbalism.isGathering =
            false;
    }

    if (
        player.herbalism.isGathering &&
        !player.herbalism.activeAreaId
    ) {
        player.herbalism.activeAreaId =
            player.herbalism
                .selectedAreaId;
    }

    if (
        !Number.isFinite(
            player.herbalism
                .cycleStartedAt
        )
    ) {
        player.herbalism
            .cycleStartedAt = 0;
    }

    if (
        !Number.isFinite(
            player.herbalism
                .cycleDurationMs
        )
    ) {
        player.herbalism
            .cycleDurationMs = 0;
    }

    if (
        !player.herbalism.statistics ||
        typeof player.herbalism.statistics !==
        "object"
    ) {
        player.herbalism.statistics =
            getDefaultHerbalismStatistics();
    }

    const statistics =
        player.herbalism.statistics;

    statistics.totalCycles =
        Math.max(
            0,
            Math.floor(
                Number(
                    statistics.totalCycles
                ) || 0
            )
        );

    statistics.totalIngredients =
        Math.max(
            0,
            Math.floor(
                Number(
                    statistics.totalIngredients
                ) || 0
            )
        );

    statistics.rareIngredients =
        Math.max(
            0,
            Math.floor(
                Number(
                    statistics.rareIngredients
                ) || 0
            )
        );

    statistics.exceptionalIngredients =
        Math.max(
            0,
            Math.floor(
                Number(
                    statistics
                        .exceptionalIngredients
                ) || 0
            )
        );

    if (
        !statistics.ingredientsByItem ||
        typeof statistics.ingredientsByItem !==
        "object" ||
        Array.isArray(
            statistics.ingredientsByItem
        )
    ) {
        statistics.ingredientsByItem = {};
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
    if (typeof initializeHerbalismSeedItems === "function") {
        initializeHerbalismSeedItems();
    }
    ``

}

function recordHerbalismProgress(
    ingredients,
    completedCycles = 0,
    areaId = null
) {
    ensureHerbalismState();

    const statistics =
        player.herbalism.statistics;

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

    if (!Array.isArray(ingredients)) {
        return;
    }

    ingredients.forEach(
        ingredient => {
            if (!ingredient) {
                return;
            }

            const itemId =
                ingredient.itemId;

            const quantity =
                Math.max(
                    0,
                    Math.floor(
                        Number(
                            ingredient.quantity ??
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

            statistics
                .totalIngredients +=
                quantity;

            if (typeof recordGatheringMastery === "function") {
                recordGatheringMastery("herbalism", areaId, quantity);
            }

            statistics.ingredientsByItem[
                itemId
            ] =
                (
                    Number(
                        statistics
                            .ingredientsByItem[
                        itemId
                        ]
                    ) || 0
                ) +
                quantity;

            if (
                ingredient.rarityGroup ===
                "rare"
            ) {
                statistics
                    .rareIngredients +=
                    quantity;
            }

            if (
                ingredient.rarityGroup ===
                "exceptional"
            ) {
                statistics
                    .exceptionalIngredients +=
                    quantity;
            }
        }
    );
}

function getHerbalismExpToNextLevel(
    level
) {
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
    ) * getProfessionRequirementScale(normalizedLevel, 5.63)
    );
}

function isHerbalismAreaUnlocked(
    area
) {
    ensureHerbalismState();

    return Boolean(
        area &&
        player.herbalism.level >=
        area.requiredHerbalismLevel
    );
}



function openHerbalismScreen() {
    ensureHerbalismState();

    showScreen(
        "screen-herbalism-locations"
    );

    if (
        typeof renderHerbalism ===
        "function"
    ) {
        renderHerbalism();
    }
}

function enterHerbalismArea(
    areaId
) {
    ensureHerbalismState();

    const area =
        getHerbalismArea(areaId);

    if (!area) {
        console.warn(
            "Nie znaleziono lokacji zielarskiej:",
            areaId
        );

        return;
    }

    if (
        !isHerbalismAreaUnlocked(
            area
        )
    ) {
        if (
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Ta lokacja wymaga " +
                area.requiredHerbalismLevel +
                " poziomu zielarstwa.",
                "error"
            );
        }

        return;
    }

    const shouldSwitchHerbalismArea =
        player.herbalism.isGathering &&
        player.herbalism.activeAreaId !==
        areaId;

    player.herbalism.selectedAreaId =
        areaId;

    if (shouldSwitchHerbalismArea) {
        stopHerbalism(false);
    }

    player.herbalism.lastResult =
        null;

    if (shouldSwitchHerbalismArea) {
        startHerbalism();
        return;
    }

    saveGame();

    if (
        typeof renderHerbalism ===
        "function"
    ) {
        renderHerbalism();
    }
}



function startHerbalism() {
    ensureHerbalismState();

    const area =
        getHerbalismArea(
            player.herbalism
                .selectedAreaId
        );

    if (
        !area ||
        !isHerbalismAreaUnlocked(area)
    ) {
        if (
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Najpierw wybierz odblokowaną lokację zielarską.",
                "error"
            );
        }

        return;
    }

    if (
        player.herbalism.isGathering ||
        herbalismIntervalId !== null
    ) {
        return;
    }

    const activityCanStart =
        prepareActivityStart(
            ACTIVITY_TYPES.HERBALISM
        );

    if (!activityCanStart) {
        return;
    }

    applyActivityLoadout("herbalism");

    player.herbalism.isGathering =
        true;

    player.herbalism.activeAreaId =
        player.herbalism
            .selectedAreaId;

    beginHerbalismCycle(area);

    herbalismIntervalId =
        setInterval(
            updateHerbalism,
            100
        );

    if (
        typeof addSystemLog ===
        "function"
    ) {
        addSystemLog(
            "🌿 Rozpoczęto zbieranie ziół: " +
            area.name +
            ".",
            "herbalism"
        );
    }

    saveGame();

    if (
        typeof renderHerbalism ===
        "function"
    ) {
        renderHerbalism();
    }
}

function stopHerbalism(
    writeLog = true
) {
    ensureHerbalismState();

    const wasGathering =
        player.herbalism
            .isGathering ||
        herbalismIntervalId !== null;

    player.herbalism.isGathering =
        false;

    player.herbalism.activeAreaId =
        null;

    player.herbalism.cycleStartedAt =
        0;

    player.herbalism.cycleDurationMs =
        0;

    if (
        herbalismIntervalId !== null
    ) {
        clearInterval(
            herbalismIntervalId
        );

        herbalismIntervalId = null;
    }

    if (
        wasGathering &&
        writeLog &&
        typeof addSystemLog ===
        "function"
    ) {
        addSystemLog(
            "⏹️ Zatrzymano zbieranie ziół.",
            "herbalism"
        );
    }

    if (wasGathering) {
        saveGame();

        if (
            typeof renderHerbalism ===
            "function"
        ) {
            renderHerbalism();
        }
    }
}



function toggleHerbalismInViewedArea() {
    ensureHerbalismState();

    const isGatheringThisArea =
        player.herbalism.isGathering &&
        player.herbalism.activeAreaId ===
        player.herbalism.selectedAreaId;

    if (isGatheringThisArea) {
        stopHerbalism();
        return;
    }

    if (
        player.herbalism.isGathering
    ) {
        stopHerbalism(false);
    }

    startHerbalism();
}

function beginHerbalismCycle(
    area
) {
    if (!area) {
        return;
    }

    /*
     * Premia z mikstury zielarza.
     */
    const potionHerbalismSpeedBonus =
        typeof getActivePotionEffectValue ===
            "function"
            ? getActivePotionEffectValue(
                "herbalism_speed"
            )
            : 0;

    /*
     * Premia z aktywnego sierpa.
     */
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

    const totalHerbalismSpeedBonus =
        Math.max(
            0,
            Number(
                potionHerbalismSpeedBonus
            ) || 0
        ) +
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
        (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("herbalism", "speedPercent") : 0);

    const speedMultiplier =
        1 +
        totalHerbalismSpeedBonus /
        100;

    const baseDurationMilliseconds =
        Math.max(
            1000,
            (
                Number(
                    area.durationSeconds
                ) || 1
            ) * 1000
        );

    const finalDurationMilliseconds =
        baseDurationMilliseconds /
        speedMultiplier;

    player.herbalism
        .cycleStartedAt =
        Date.now();

    player.herbalism
        .cycleDurationMs =
        Math.max(
            1000,
            Math.round(
                finalDurationMilliseconds
            )
        );
}

function updateHerbalism() {
    ensureHerbalismState();

    if (
        !player.herbalism.isGathering
    ) {
        stopHerbalism(false);
        return;
    }

    const area =
        getHerbalismArea(
            player.herbalism
                .activeAreaId
        );

    if (
        !area ||
        !isHerbalismAreaUnlocked(
            area
        )
    ) {
        stopHerbalism(false);
        return;
    }

    const elapsed =
        Date.now() -
        player.herbalism
            .cycleStartedAt;

    if (
        elapsed >=
        player.herbalism
            .cycleDurationMs
    ) {
        completeHerbalismCycle(
            area
        );

        /* Drzewko zielarstwa: szansa na natychmiastowy, darmowy dodatkowy cykl. */
        const instantCycleChance = typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("herbalism", "instantCycleChancePercent") : 0;
        if (Math.random() * 100 < instantCycleChance) {
            completeHerbalismCycle(area);
        }

        beginHerbalismCycle(
            area
        );

        saveGame();

        const activityContainer =
            document.getElementById(
                "herbalism-activity"
            );

        if (
            activityContainer &&
            typeof renderHerbalismActivity ===
            "function"
        ) {
            renderHerbalismActivity(
                activityContainer
            );
        }

        return;
    }

    if (
        typeof updateHerbalismProgressUI ===
        "function"
    ) {
        updateHerbalismProgressUI();
    }
}

const HERBALISM_SEED_DROP_CHANCES = {
    basic: 50,
    rare: 25,
    exceptional: 10
};

function getHerbalismSeedItemId(itemId) {
    if (!itemId) {
        return null;
    }

    return itemId + "_seed";
}

function createHerbalismSeedItem(
    itemId,
    seedGroup = "basic"
) {
    if (!itemId || typeof items === "undefined") {
        return null;
    }

    const sourceItem = items[itemId];

    if (!sourceItem) {
        return null;
    }

    const seedItemId = getHerbalismSeedItemId(itemId);

    if (items[seedItemId]) {
        return seedItemId;
    }

    items[seedItemId] = {
        id: seedItemId,
        name: "Nasiono: " + sourceItem.name,
        rarity: sourceItem.rarity || "common",
        type: "seed",
        sourceItemId: itemId,
        seedGroup: seedGroup,
        value: Math.max(
            1,
            Math.floor(
                (Number(sourceItem.value) || 1) / 2
            )
        ),
        description:
            "Nasiono używane do sadzenia."
    };

    return seedItemId;
}

function initializeHerbalismSeedItems() {
    if (
        typeof herbalismAreas === "undefined" ||
        !Array.isArray(herbalismAreas)
    ) {
        return;
    }
    const groups = [
        {
            dropsKey: "basicDrops",
            seedGroup: "basic"
        },
        {
            dropsKey: "rareDrops",
            seedGroup: "rare"
        },
        {
            dropsKey: "exceptionalDrops",
            seedGroup: "exceptional"
        }
    ];

    herbalismAreas.forEach(area => {
        groups.forEach(group => {
            const drops =
                Array.isArray(area[group.dropsKey])
                    ? area[group.dropsKey]
                    : [];

            drops.forEach(drop => {
                createHerbalismSeedItem(
                    drop.itemId,
                    group.seedGroup
                );
            });
        });
    });
}

function rollHerbalismSeedDrop(ingredient) {
    if (!ingredient || !ingredient.itemId) {
        return null;
    }

    const rarityGroup = ingredient.rarityGroup || "basic";
    const chance = HERBALISM_SEED_DROP_CHANCES[rarityGroup] || 0;

    if (chance <= 0) {
        return null;
    }

    const seedItemId = createHerbalismSeedItem(ingredient.itemId);

    if (!seedItemId) {
        return null;
    }

    const quantity = Math.max(
        1,
        Math.floor(Number(ingredient.quantity) || 1)
    );

    let seedQuantity = 0;

    for (let index = 0; index < quantity; index++) {
        if (Math.random() * 100 < chance) {
            seedQuantity++;
        }
    }

    if (seedQuantity <= 0) {
        return null;
    }

    return {
        itemId: seedItemId,
        quantity: seedQuantity,
        rarityGroup: "seed",
        herbalismExp: 0,
        isSeed: true
    };
}


/*
 * Losuje roślinę ogrodową, której nasiono wypada przy zbieraniu ziół.
 * Losujemy tylko spośród roślin, które da się już posadzić na obecnym poziomie
 * ogrodu - inaczej nowy gracz dostawał rzadkie nasiona (poz. 5+) i nie miał czym
 * zdobywać pierwszych poziomów ogrodu. Używane online (completeHerbalismCycle)
 * i offline (js/offline/offlineHerbalism.js).
 */
function pickGardenSeedPlantId() {
    if (typeof gardenPlantDefinitions === "undefined" || gardenPlantDefinitions.length === 0) {
        return null;
    }

    const gardenLevel = Number(player.garden?.level) || 1;

    const plantablePlants = gardenPlantDefinitions.filter(candidate => {
        const seed = items[candidate.id + "_seed"];

        return (
            !seed ||
            typeof getGardenSeedRequiredLevel !== "function" ||
            getGardenSeedRequiredLevel(seed) <= gardenLevel
        );
    });

    const plantPool = plantablePlants.length > 0 ? plantablePlants : gardenPlantDefinitions;

    return plantPool[Math.floor(Math.random() * plantPool.length)].id;
}

function completeHerbalismCycle(
    area
) {
    const foundIngredients = [];

    const basicDrop =
        chooseWeightedHerbalismDrop(
            area.basicDrops
        );

    if (basicDrop) {
        foundIngredients.push({
            ...basicDrop,
            rarityGroup: "basic"
        });
    }

    const extraHerbChance =
        typeof getProfessionToolBonus ===
            "function"
            ? getProfessionToolBonus(
                "sickle",
                "extraHerbChancePercent"
            )
            : 0;
    const professionExtraHerbChance = typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("herbalism", "extraOreChancePercent") : 0;

    const didFindExtraHerb =
        basicDrop &&
        Math.random() * 100 <
        Math.max(
            0,
            Number(
                extraHerbChance
            ) || 0
        ) + professionExtraHerbChance;

    if (didFindExtraHerb) {
        foundIngredients.push({
            ...basicDrop,
            rarityGroup: "basic",
            isToolBonus: true,
            herbalismExp: 0
        });
    }

    if (
        basicDrop &&
        typeof rollCompanionExtraMaterial === "function" &&
        rollCompanionExtraMaterial()
    ) {
        foundIngredients.push({
            ...basicDrop,
            rarityGroup: "basic",
            isToolBonus: true,
            herbalismExp: 0
        });
    }

    if (
        Math.random() * 100 <
        (typeof getCompanionGatherRareChance === "function"
            ? getCompanionGatherRareChance(area.rareChance || 0)
            : (area.rareChance || 0)) +
        (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("herbalism", "rareChanceBonus") : 0) +
        (typeof getSettlementBonus === "function" ? getSettlementBonus("gatheringRareChanceBonus") : 0)
    ) {
        const rareDrop =
            chooseWeightedHerbalismDrop(
                area.rareDrops
            );

        if (rareDrop) {
            foundIngredients.push({
                ...rareDrop,
                rarityGroup: "rare"
            });
        }
    }

    if (
        Math.random() * 100 <
        (
            (area.exceptionalChance || 0) +
            (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("herbalism", "exceptionalChanceBonus") : 0)
        )
    ) {
        const exceptionalDrop =
            chooseWeightedHerbalismDrop(
                area.exceptionalDrops
            );

        if (exceptionalDrop) {
            foundIngredients.push({
                ...exceptionalDrop,
                rarityGroup:
                    "exceptional"
            });
        }
    }

    const outfitDrop = typeof rollOutfitHerbalismBonusDrop === "function"
        ? rollOutfitHerbalismBonusDrop(area)
        : null;
    if (outfitDrop) {
        foundIngredients.push(outfitDrop);
    }

    let totalHerbalismExp = 0;
    const foundSeeds = [];

    foundIngredients.forEach(
        ingredient => {
            /*
             * Dodatkowe zioło z sierpa
             * nie jest ponownie podwajane.
             */
            const ingredientQuantity =
                ingredient.isToolBonus
                    ? 1
                    : (
                        typeof rollBountifulHarvestAmount ===
                            "function"
                            ? rollBountifulHarvestAmount(1)
                            : 1
                    );

            /* Drzewko zielarstwa: szansa na podwójny uzysk (dodatkowa sztuka). */
            const professionDoubleChance = typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("herbalism", "doubleYieldChancePercent") : 0;
            const doubleBonus =
                !ingredient.isToolBonus &&
                Math.random() * 100 < professionDoubleChance
                    ? 1
                    : 0;

            /* Talizman zielarza: podwójne rzadkie i wyjątkowe zioła. */
            const findBonus =
                !ingredient.isToolBonus &&
                ingredient.rarityGroup !== "basic" &&
                typeof getOutfitBonus === "function" &&
                Math.random() * 100 < getOutfitBonus("herbalism", "rareDoubleChancePercent")
                    ? 1
                    : 0;

            ingredient.quantity =
                ingredientQuantity + doubleBonus + findBonus;

            addItemToInventory(
                ingredient.itemId,
                ingredient.quantity
            );

            /* Nasiona zwykłych ziół już nie wypadają (0.2.43) – ogród ma własne rośliny. */

            /*
             * Dodatkowa sztuka nie daje
             * dodatkowego doświadczenia.
             */
            totalHerbalismExp +=
                ingredient.herbalismExp ||
                0;
        }
    );

    /* Rzadkie nasiono rośliny ogrodowej (ogród to dodatek do ziół z lokacji). */
    if (
        typeof gardenPlantDefinitions !== "undefined" &&
        Math.random() * 100 <
        GARDEN_PLANT_SEED_DROP_CHANCE_PERCENT
    ) {
        const plant = { id: pickGardenSeedPlantId() };

        const gardenSeedId = plant.id + "_seed";

        addItemToInventory(gardenSeedId, 1);

        foundSeeds.push({
            itemId: gardenSeedId,
            quantity: 1,
            rarityGroup: "seed",
            herbalismExp: 0,
            isSeed: true
        });
    }

    recordHerbalismProgress(
        foundIngredients,
        1,
        area.id
    );

    if (
        typeof updateQuestMenuHighlight ===
        "function"
    ) {
        updateQuestMenuHighlight();
    }
    addHerbalismExp(

        totalHerbalismExp
    );


    player.herbalism.lastResult = {
        time: Date.now(),

        totalHerbalismExp:
            totalHerbalismExp,

        resources:
            foundIngredients.concat(foundSeeds).map(
                ingredient => {
                    return {
                        itemId:
                            ingredient.itemId,

                        rarityGroup:
                            ingredient.rarityGroup,

                        herbalismExp:
                            ingredient.herbalismExp,

                        quantity:
                            Math.max(
                                1,
                                Number(
                                    ingredient.quantity
                                ) || 1
                            )
                    };
                }
            )
    };

    logImportantHerbalismFinds(
        foundIngredients
    );

    if (
        typeof renderInventory ===
        "function"
    ) {
        renderInventory();
    }
}

function chooseWeightedHerbalismDrop(
    dropList
) {
    if (
        !Array.isArray(dropList) ||
        dropList.length === 0
    ) {
        return null;
    }

    const totalWeight =
        dropList.reduce(
            (sum, drop) => {
                return (
                    sum +
                    Math.max(
                        0,
                        drop.weight || 0
                    )
                );
            },
            0
        );

    if (totalWeight <= 0) {
        return dropList[0];
    }

    let roll =
        Math.random() *
        totalWeight;

    for (const drop of dropList) {
        roll -= Math.max(
            0,
            drop.weight || 0
        );

        if (roll <= 0) {
            return drop;
        }
    }

    return dropList[
        dropList.length - 1
    ];
}

function addHerbalismExp(
    amount
) {
    amount = scaleProfessionExpForProfession(amount, "herbalism");
    /* Drzewko zielarstwa: premia do EXP zielarstwa. */
    amount *= 1 + (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("herbalism", "expPercent") : 0) / 100;
    ensureHerbalismState();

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

    player.herbalism.exp +=
        gainedExp;

    while (
        player.herbalism.exp >=
        player.herbalism
            .expToNextLevel
    ) {
        player.herbalism.exp -=
            player.herbalism
                .expToNextLevel;

        player.herbalism.level++;

        player.herbalism
            .expToNextLevel =
            getHerbalismExpToNextLevel(
                player.herbalism.level
            );

        if (
            typeof addSystemLog ===
            "function"
        ) {
            addSystemLog(
                "⬆️ Osiągnięto " +
                player.herbalism.level +
                " poziom zielarstwa.",
                "herbalism-level"
            );
        }

        const unlockedArea =
            herbalismAreas.find(
                currentArea => {
                    return (
                        currentArea
                            .requiredHerbalismLevel ===
                        player.herbalism
                            .level
                    );
                }
            );

        if (
            unlockedArea &&
            typeof addSystemLog ===
            "function"
        ) {
            addSystemLog(
                "🗺️ Odblokowano lokację zielarską: " +
                unlockedArea.name +
                ".",
                "herbalism-unlock"
            );
        }

        if (
            unlockedArea &&
            typeof showNotification ===
            "function"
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

function logImportantHerbalismFinds(
    foundIngredients
) {
    if (
        typeof addSystemLog !==
        "function"
    ) {
        return;
    }

    foundIngredients.forEach(
        ingredient => {
            if (
                ingredient.rarityGroup !==
                "rare" &&
                ingredient.rarityGroup !==
                "exceptional"
            ) {
                return;
            }

            const item =
                items[
                ingredient.itemId
                ];

            const itemName =
                item?.name ||
                ingredient.itemId;

            if (
                ingredient.rarityGroup ===
                "exceptional"
            ) {
                addSystemLog(
                    "🌟 Znaleziono wyjątkowy składnik: " +
                    itemName +
                    ". +" +
                    ingredient.herbalismExp +
                    " EXP zielarstwa.",
                    "herbalism-exceptional"
                );
            } else {
                addSystemLog(
                    "🌿 Znaleziono rzadki składnik: " +
                    itemName +
                    ". +" +
                    ingredient.herbalismExp +
                    " EXP zielarstwa.",
                    "herbalism-rare"
                );
            }
        }
    );
}

function getHerbalismProgressPercent() {
    ensureHerbalismState();

    if (
        !player.herbalism
            .isGathering ||
        !player.herbalism
            .cycleStartedAt ||
        !player.herbalism
            .cycleDurationMs
    ) {
        return 0;
    }

    const elapsed =
        Date.now() -
        player.herbalism
            .cycleStartedAt;

    return Math.max(
        0,
        Math.min(
            100,
            elapsed /
            player.herbalism
                .cycleDurationMs *
            100
        )
    );
}

function resumeHerbalism() {
    ensureHerbalismState();

    /*
        Jeżeli zielarstwo nie było aktywne,
        nie uruchamiamy go ponownie.
    */
    if (
        !player.herbalism.isGathering
    ) {
        return;
    }

    const area =
        getHerbalismArea(
            player.herbalism.activeAreaId
        );

    /*
        Nieprawidłowa lub zablokowana lokacja
        oznacza bezpieczne zatrzymanie czynności.
    */
    if (
        !area ||
        !isHerbalismAreaUnlocked(area)
    ) {
        stopHerbalism(false);
        return;
    }

    /*
        Usuwamy ewentualny stary timer,
        żeby nie uruchomić dwóch naraz.
    */
    if (
        herbalismIntervalId !== null
    ) {
        clearInterval(
            herbalismIntervalId
        );
    }

    /*
        Starszy zapis może nie mieć pełnych
        informacji o rozpoczętym cyklu.
    */
    if (
        !player.herbalism
            .cycleStartedAt ||
        !player.herbalism
            .cycleDurationMs
    ) {
        beginHerbalismCycle(area);
    }

    /*
        Uruchamiamy ponownie aktualizację
        postępu zielarstwa.
    */
    herbalismIntervalId =
        setInterval(
            updateHerbalism,
            100
        );

    if (
        typeof renderHerbalism ===
        "function"
    ) {
        renderHerbalism();
    }
}
