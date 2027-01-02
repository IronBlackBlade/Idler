/*
 * Rdzeń osady: stan, koszty budowy i premie. Warstwa prezentacji może później
 * korzystać z tych funkcji bez przenoszenia logiki ekonomii do interfejsu.
 */
const SETTLEMENT_BUILDINGS = Object.freeze({
    town_hall: Object.freeze({
        id: "town_hall",
        name: "Ratusz",
        description: "Wyznacza maksymalny poziom pozostałych budynków.",
        resourceSource: "Rozwijanie budynków",
        maxLevel: 10,
        bonusesPerLevel: Object.freeze({}),
        baseCost: Object.freeze({
            gold: 250,
            materials: Object.freeze([
                Object.freeze({ itemId: "stone", quantity: 20 }),
                Object.freeze({ itemId: "copper_ingot", quantity: 4 })
            ])
        })
    }),
    workshop: Object.freeze({
        id: "workshop",
        name: "Warsztat",
        description: "Skraca czas wytwarzania przedmiotów.",
        resourceSource: "kopanie i wytwarzanie",
        maxLevel: 10,
        bonusesPerLevel: Object.freeze({ productionSpeedPercent: 0.5 }),
        baseCost: Object.freeze({
            gold: 120,
            materials: Object.freeze([
                Object.freeze({ itemId: "whetstone", quantity: 2 }),
                Object.freeze({ itemId: "iron_ingot", quantity: 2 })
            ])
        })
    }),
    library: Object.freeze({
        id: "library",
        name: "Biblioteka",
        description: "Zwiększa doświadczenie zdobywane w profesjach.",
        resourceSource: "zielarstwo i wytwarzanie",
        maxLevel: 10,
        bonusesPerLevel: Object.freeze({ professionExpPercent: 0.5 }),
        baseCost: Object.freeze({
            gold: 150,
            materials: Object.freeze([
                Object.freeze({ itemId: "silver_leaf", quantity: 2 }),
                Object.freeze({ itemId: "bronze_ingot", quantity: 2 })
            ])
        })
    }),
    watchtower: Object.freeze({
        id: "watchtower",
        name: "Strażnica",
        description: "Zwiększa szansę na rzadkie znaleziska z aktywności zbierackich.",
        resourceSource: "kopanie i walka",
        maxLevel: 10,
        bonusesPerLevel: Object.freeze({ gatheringRareChanceBonus: 0.15 }),
        baseCost: Object.freeze({
            gold: 180,
            materials: Object.freeze([
                Object.freeze({ itemId: "stone", quantity: 12 }),
                Object.freeze({ itemId: "wolf_fur", quantity: 2 })
            ])
        })
    }),
    barracks: Object.freeze({
        id: "barracks",
        name: "Koszary",
        description: "Nieznacznie zwiększają maksymalne zdrowie postaci.",
        resourceSource: "walka i wytwarzanie",
        maxLevel: 10,
        bonusesPerLevel: Object.freeze({ combatMaxHpPercent: 0.5 }),
        baseCost: Object.freeze({
            gold: 160,
            materials: Object.freeze([
                Object.freeze({ itemId: "wolf_fang", quantity: 2 }),
                Object.freeze({ itemId: "iron_ingot", quantity: 2 })
            ])
        })
    }),
    market: Object.freeze({
        id: "market",
        name: "Rynek",
        description: "Nieznacznie zwiększa złoto zdobywane z nagród.",
        resourceSource: "walka i łowienie",
        maxLevel: 10,
        bonusesPerLevel: Object.freeze({ goldRewardPercent: 0.5 }),
        baseCost: Object.freeze({
            gold: 140,
            materials: Object.freeze([
                Object.freeze({ itemId: "old_coin", quantity: 3 }),
                Object.freeze({ itemId: "small_carp", quantity: 2 })
            ])
        })
    }),
    training_ground: Object.freeze({
        id: "training_ground",
        name: "Plac treningowy",
        description: "Zwiększa obrażenia zadawane przez postać.",
        resourceSource: "kopanie i walka",
        maxLevel: 10,
        bonusesPerLevel: Object.freeze({ attackPercent: 0.25 }),
        baseCost: Object.freeze({
            gold: 170,
            materials: Object.freeze([
                Object.freeze({ itemId: "stone", quantity: 10 }),
                Object.freeze({ itemId: "wolf_fang", quantity: 2 })
            ])
        })
    }),
    mining_guild: Object.freeze({
        id: "mining_guild",
        name: "Gildia górnicza",
        description: "Zwiększa doświadczenie zdobywane podczas kopania.",
        resourceSource: "kopanie",
        maxLevel: 10,
        bonusesPerLevel: Object.freeze({ miningExpPercent: 0.25 }),
        baseCost: Object.freeze({
            gold: 120,
            materials: Object.freeze([
                Object.freeze({ itemId: "copper_ore", quantity: 8 }),
                Object.freeze({ itemId: "coal", quantity: 3 })
            ])
        })
    }),
    herbalist_hut: Object.freeze({
        id: "herbalist_hut",
        name: "Chata zielarza",
        description: "Zwiększa doświadczenie zdobywane podczas zielarstwa.",
        resourceSource: "zielarstwo",
        maxLevel: 10,
        bonusesPerLevel: Object.freeze({ herbalismExpPercent: 0.25 }),
        baseCost: Object.freeze({
            gold: 110,
            materials: Object.freeze([
                Object.freeze({ itemId: "mint_leaf", quantity: 8 }),
                Object.freeze({ itemId: "chamomile", quantity: 6 })
            ])
        })
    }),
    fishing_dock: Object.freeze({
        id: "fishing_dock",
        name: "Przystań rybacka",
        description: "Zwiększa doświadczenie zdobywane podczas łowienia.",
        resourceSource: "łowienie",
        maxLevel: 10,
        bonusesPerLevel: Object.freeze({ fishingExpPercent: 0.25 }),
        baseCost: Object.freeze({
            gold: 130,
            materials: Object.freeze([
                Object.freeze({ itemId: "small_carp", quantity: 8 }),
                Object.freeze({ itemId: "river_perch", quantity: 5 })
            ])
        })
    }),
    greenhouse: Object.freeze({
        id: "greenhouse",
        name: "Szklarnia",
        description: "Zwiększa doświadczenie zdobywane w ogrodzie.",
        resourceSource: "ogród",
        maxLevel: 10,
        bonusesPerLevel: Object.freeze({ gardenExpPercent: 0.25 }),
        baseCost: Object.freeze({
            gold: 120,
            materials: Object.freeze([
                Object.freeze({ itemId: "healing_blossom", quantity: 4 }),
                Object.freeze({ itemId: "garden_spice", quantity: 4 })
            ])
        })
    }),
    alchemy_lab: Object.freeze({
        id: "alchemy_lab",
        name: "Laboratorium",
        description: "Zwiększa doświadczenie zdobywane podczas alchemii.",
        resourceSource: "alchemia",
        maxLevel: 10,
        bonusesPerLevel: Object.freeze({ alchemyExpPercent: 0.25 }),
        baseCost: Object.freeze({
            gold: 150,
            materials: Object.freeze([
                Object.freeze({ itemId: "small_health_potion", quantity: 2 }),
                Object.freeze({ itemId: "silver_leaf", quantity: 2 })
            ])
        })
    }),
    cookhouse: Object.freeze({
        id: "cookhouse",
        name: "Kuchnia osady",
        description: "Zwiększa doświadczenie zdobywane podczas gotowania.",
        resourceSource: "gotowanie",
        maxLevel: 10,
        bonusesPerLevel: Object.freeze({ cookingExpPercent: 0.25 }),
        baseCost: Object.freeze({
            gold: 120,
            materials: Object.freeze([
                Object.freeze({ itemId: "mint_carp_broth", quantity: 2 }),
                Object.freeze({ itemId: "cave_eel_stew", quantity: 1 })
            ])
        })
    }),
    artisans_guild: Object.freeze({
        id: "artisans_guild",
        name: "Gildia rzemieślników",
        description: "Zwiększa doświadczenie zdobywane podczas wytwarzania.",
        resourceSource: "wytwarzanie",
        maxLevel: 10,
        bonusesPerLevel: Object.freeze({ craftingExpPercent: 0.25 }),
        baseCost: Object.freeze({
            gold: 140,
            materials: Object.freeze([
                Object.freeze({ itemId: "iron_ingot", quantity: 4 }),
                Object.freeze({ itemId: "tanned_sheep_leather", quantity: 2 })
            ])
        })
    })
});

const SETTLEMENT_COST_GROWTH_EXPONENT = 1.2;
/* Czas budowy rośnie z poziomem docelowym: poz. 1 = 1 godz., poz. 10 = 48 godz. */
const SETTLEMENT_BUILD_HOURS = Object.freeze({ first: 1, last: 48, lastLevel: 10 });
const SETTLEMENT_TIERED_MATERIALS = Object.freeze({
    town_hall: [
        { itemId: "tin_ingot", quantity: 1, unlockLevel: 3 },
        { itemId: "silver_ingot", quantity: 1, unlockLevel: 5 },
        { itemId: "gold_ingot", quantity: 1, unlockLevel: 7 },
        { itemId: "mithril_ingot", quantity: 1, unlockLevel: 9 }
    ],
    workshop: [
        { itemId: "steel_ingot", quantity: 1, unlockLevel: 3 },
        { itemId: "platinum_ingot", quantity: 1, unlockLevel: 5 },
        { itemId: "mithril_ingot", quantity: 1, unlockLevel: 7 },
        { itemId: "dragonsteel_ingot", quantity: 1, unlockLevel: 9 }
    ],
    library: [
        { itemId: "blood_flower", quantity: 1, unlockLevel: 3 },
        { itemId: "marsh_flower", quantity: 1, unlockLevel: 5 },
        { itemId: "crystal_orchid", quantity: 1, unlockLevel: 7 },
        { itemId: "moon_leaf", quantity: 1, unlockLevel: 9 }
    ],
    watchtower: [
        { itemId: "wolf_claw", quantity: 1, unlockLevel: 3 },
        { itemId: "goblin_blade_fragment", quantity: 1, unlockLevel: 5 },
        { itemId: "guardian_core", quantity: 1, unlockLevel: 7 },
        { itemId: "spectral_essence", quantity: 1, unlockLevel: 9 }
    ],
    barracks: [
        { itemId: "tanned_wolf_leather", quantity: 1, unlockLevel: 3 },
        { itemId: "tanned_ice_wolf_leather", quantity: 1, unlockLevel: 5 },
        { itemId: "tanned_lava_hound_leather", quantity: 1, unlockLevel: 7 },
        { itemId: "ancient_chitin_plate", quantity: 1, unlockLevel: 9 }
    ],
    market: [
        { itemId: "golden_trout", quantity: 1, unlockLevel: 3 },
        { itemId: "freshwater_pearl", quantity: 1, unlockLevel: 5 },
        { itemId: "azure_tuna", quantity: 1, unlockLevel: 7 },
        { itemId: "coral_relic", quantity: 1, unlockLevel: 9 }
    ],
    training_ground: [
        { itemId: "amethyst", quantity: 1, unlockLevel: 3 },
        { itemId: "ruby", quantity: 1, unlockLevel: 5 },
        { itemId: "diamond", quantity: 1, unlockLevel: 7 },
        { itemId: "earth_core_shard", quantity: 1, unlockLevel: 9 }
    ],
    mining_guild: [
        { itemId: "tin_ore", quantity: 1, unlockLevel: 3 },
        { itemId: "silver_ore", quantity: 1, unlockLevel: 5 },
        { itemId: "platinum_ore", quantity: 1, unlockLevel: 7 },
        { itemId: "mithril_ore", quantity: 1, unlockLevel: 9 }
    ],
    herbalist_hut: [
        { itemId: "blood_flower", quantity: 1, unlockLevel: 3 },
        { itemId: "poison_cap", quantity: 1, unlockLevel: 5 },
        { itemId: "crystal_orchid", quantity: 1, unlockLevel: 7 },
        { itemId: "moon_leaf", quantity: 1, unlockLevel: 9 }
    ],
    fishing_dock: [
        { itemId: "golden_trout", quantity: 1, unlockLevel: 3 },
        { itemId: "crystal_fish", quantity: 1, unlockLevel: 5 },
        { itemId: "frost_cod", quantity: 1, unlockLevel: 7 },
        { itemId: "volcanic_cache", quantity: 1, unlockLevel: 9 }
    ],
    greenhouse: [
        { itemId: "warrior_thorn", quantity: 1, unlockLevel: 3 },
        { itemId: "guard_herb", quantity: 1, unlockLevel: 5 },
        { itemId: "garden_fury_elixir", quantity: 1, unlockLevel: 7 },
        { itemId: "garden_guard_elixir", quantity: 1, unlockLevel: 9 }
    ],
    alchemy_lab: [
        { itemId: "health_potion", quantity: 1, unlockLevel: 3 },
        { itemId: "large_health_potion", quantity: 1, unlockLevel: 5 },
        { itemId: "prismatic_mining_elixir", quantity: 1, unlockLevel: 7 },
        { itemId: "titan_mining_essence", quantity: 1, unlockLevel: 9 }
    ],
    cookhouse: [
        { itemId: "sage_tuna_steak", quantity: 1, unlockLevel: 3 },
        { itemId: "frost_salmon_plate", quantity: 1, unlockLevel: 5 },
        { itemId: "twilight_cod_plate", quantity: 1, unlockLevel: 7 },
        { itemId: "aether_magma_feast", quantity: 1, unlockLevel: 9 }
    ],
    artisans_guild: [
        { itemId: "silver_ingot", quantity: 1, unlockLevel: 3 },
        { itemId: "gold_ingot", quantity: 1, unlockLevel: 5 },
        { itemId: "platinum_ingot", quantity: 1, unlockLevel: 7 },
        { itemId: "dragonsteel_ingot", quantity: 1, unlockLevel: 9 }
    ]
});
const SETTLEMENT_BUILDING_DEPENDENCIES = Object.freeze({
    workshop: [{ buildingId: "mining_guild", divisor: 2, minimumLevel: 1 }],
    library: [{ buildingId: "herbalist_hut", divisor: 1, minimumLevel: 1 }],
    watchtower: [{ buildingId: "mining_guild", divisor: 1, minimumLevel: 1 }],
    barracks: [{ buildingId: "watchtower", divisor: 1, minimumLevel: 1 }],
    market: [
        { buildingId: "fishing_dock", divisor: 1, minimumLevel: 1 },
        { buildingId: "watchtower", divisor: 2, minimumLevel: 1 }
    ],
    training_ground: [{ buildingId: "barracks", divisor: 1, minimumLevel: 1 }],
    greenhouse: [{ buildingId: "herbalist_hut", divisor: 1, minimumLevel: 1, levelOffset: 1, firstLevelRequirement: 1 }],
    alchemy_lab: [{ buildingId: "herbalist_hut", divisor: 1, minimumLevel: 1 }],
    cookhouse: [
        { buildingId: "fishing_dock", divisor: 1, minimumLevel: 1 },
        { buildingId: "herbalist_hut", divisor: 2, minimumLevel: 1 }
    ],
    artisans_guild: [{ buildingId: "workshop", divisor: 1, minimumLevel: 1 }]
});

function ensureSettlementState() {
    if (!player.settlement || typeof player.settlement !== "object" || Array.isArray(player.settlement)) {
        player.settlement = {};
    }

    if (!player.settlement.buildings || typeof player.settlement.buildings !== "object" || Array.isArray(player.settlement.buildings)) {
        player.settlement.buildings = {};
    }

    for (const [buildingId, building] of Object.entries(SETTLEMENT_BUILDINGS)) {
        const rawLevel = Number(player.settlement.buildings[buildingId]);
        const defaultLevel = buildingId === "town_hall" ? 1 : 0;
        player.settlement.buildings[buildingId] = Math.max(
            0,
            Math.min(building.maxLevel, Math.floor(Number.isFinite(rawLevel) ? rawLevel : defaultLevel))
        );
    }

    const job = player.settlement.construction;
    if (job && (!SETTLEMENT_BUILDINGS[job.buildingId] || !Number.isFinite(Number(job.endsAt)))) {
        delete player.settlement.construction;
    }

    return player.settlement;
}

function getSettlementBuildDurationMs(targetLevel) {
    const { first, last, lastLevel } = SETTLEMENT_BUILD_HOURS;
    const progress = Math.max(0, Math.min(1, (targetLevel - 1) / (lastLevel - 1)));
    const minutes = Math.round(first * Math.pow(last / first, progress) * 60);
    return minutes * 60 * 1000;
}

/* Budowniczy jest jeden: naraz powstaje tylko jeden poziom jednego budynku. */
function getSettlementConstruction() {
    return ensureSettlementState().construction || null;
}

function getSettlementConstructionRemainingMs() {
    const job = getSettlementConstruction();
    return job ? Math.max(0, job.endsAt - Date.now()) : 0;
}

/* Kończy budowę, której czas minął (także pod nieobecność gracza). */
function processSettlementConstruction() {
    const job = player?.settlement?.construction;
    if (!job || Date.now() < job.endsAt) {
        return false;
    }

    ensureSettlementState();
    delete player.settlement.construction;
    const building = SETTLEMENT_BUILDINGS[job.buildingId];
    const level = Math.min(building.maxLevel, player.settlement.buildings[job.buildingId] + 1);
    player.settlement.buildings[job.buildingId] = level;

    const message = "🏘️ Budowa zakończona: " + building.name + " (poz. " + level + ").";
    if (typeof addSystemLog === "function") {
        addSystemLog(message, "settlement");
    }
    if (typeof showNotification === "function") {
        showNotification(message, "success");
    }
    if (typeof saveGame === "function") {
        saveGame();
    }
    if (typeof render === "function") {
        render();
    }
    return true;
}

/* Anulowanie zwraca pełny koszt, żeby pomyłka nie blokowała budowniczego na dni. */
function cancelSettlementConstruction() {
    const job = getSettlementConstruction();
    if (!job || Date.now() >= job.endsAt) {
        return false;
    }

    delete player.settlement.construction;
    player.gold = (Number(player.gold) || 0) + (Number(job.cost?.gold) || 0);
    (job.cost?.materials || []).forEach((material) => addItemToInventory(material.itemId, material.quantity));
    if (typeof saveGame === "function") {
        saveGame();
    }
    return true;
}

function getSettlementBuildingLevel(buildingId) {
    const building = SETTLEMENT_BUILDINGS[buildingId];
    if (!building) {
        return 0;
    }

    ensureSettlementState();
    return player.settlement.buildings[buildingId];
}

function getSettlementBuildingUpgradeLimit(buildingId) {
    const building = SETTLEMENT_BUILDINGS[buildingId];
    if (!building) {
        return 0;
    }

    if (buildingId === "town_hall") {
        return building.maxLevel;
    }

    return Math.min(
        building.maxLevel,
        Math.max(1, getSettlementBuildingLevel("town_hall"))
    );
}

function getSettlementBuildingUpgradeCost(buildingId) {
    const building = SETTLEMENT_BUILDINGS[buildingId];
    if (!building) {
        return null;
    }

    const currentLevel = getSettlementBuildingLevel(buildingId);
    const growth = Math.pow(currentLevel + 1, SETTLEMENT_COST_GROWTH_EXPONENT);
    const targetLevel = currentLevel + 1;
    const materials = building.baseCost.materials.map((material) => ({
        itemId: material.itemId,
        quantity: Math.ceil(material.quantity * growth)
    }));

    for (const material of SETTLEMENT_TIERED_MATERIALS[buildingId] || []) {
        if (targetLevel < material.unlockLevel) {
            continue;
        }

        const materialGrowth = Math.pow(targetLevel - material.unlockLevel + 1, 0.6);
        materials.push({
            itemId: material.itemId,
            quantity: Math.ceil(material.quantity * materialGrowth)
        });
    }

    return {
        gold: Math.ceil(building.baseCost.gold * growth),
        materials
    };
}

function getSettlementBuildingPrerequisites(buildingId) {
    if (!SETTLEMENT_BUILDINGS[buildingId]) {
        return [];
    }

    const targetLevel = getSettlementBuildingLevel(buildingId) + 1;
    return (SETTLEMENT_BUILDING_DEPENDENCIES[buildingId] || []).map((dependency) => {
        const calculatedLevel = targetLevel === 1 && dependency.firstLevelRequirement
            ? dependency.firstLevelRequirement
            : Math.ceil(targetLevel / dependency.divisor) + (dependency.levelOffset || 0);
        const requiredLevel = Math.min(SETTLEMENT_BUILDINGS[dependency.buildingId].maxLevel, Math.max(dependency.minimumLevel, calculatedLevel));
        return {
            buildingId: dependency.buildingId,
            name: SETTLEMENT_BUILDINGS[dependency.buildingId].name,
            currentLevel: getSettlementBuildingLevel(dependency.buildingId),
            requiredLevel
        };
    });
}

function canUpgradeSettlementBuilding(buildingId) {
    const building = SETTLEMENT_BUILDINGS[buildingId];
    if (!building) {
        return false;
    }

    if (getSettlementConstruction()) {
        return false;
    }

    const currentLevel = getSettlementBuildingLevel(buildingId);
    if (currentLevel >= getSettlementBuildingUpgradeLimit(buildingId)) {
        return false;
    }

    if (getSettlementBuildingPrerequisites(buildingId).some((prerequisite) => {
        return prerequisite.currentLevel < prerequisite.requiredLevel;
    })) {
        return false;
    }

    const cost = getSettlementBuildingUpgradeCost(buildingId);
    if ((Number(player.gold) || 0) < cost.gold) {
        return false;
    }

    return cost.materials.every((material) => {
        return typeof getInventoryItemQuantity === "function" &&
            getInventoryItemQuantity(material.itemId) >= material.quantity;
    });
}

function upgradeSettlementBuilding(buildingId) {
    processSettlementConstruction();
    if (!canUpgradeSettlementBuilding(buildingId)) {
        return {
            ok: false,
            reason: SETTLEMENT_BUILDINGS[buildingId] ? "requirements" : "unknown_building"
        };
    }

    const cost = getSettlementBuildingUpgradeCost(buildingId);
    for (const material of cost.materials) {
        if (!removeItemFromInventory(material.itemId, material.quantity)) {
            return { ok: false, reason: "materials_changed" };
        }
    }

    player.gold = Math.max(0, Number(player.gold) - cost.gold);
    const level = player.settlement.buildings[buildingId] + 1;
    const startedAt = Date.now();
    const durationMs = getSettlementBuildDurationMs(level);
    player.settlement.construction = { buildingId, startedAt, durationMs, endsAt: startedAt + durationMs, cost };

    if (typeof addSystemLog === "function") {
        addSystemLog(
            "🏗️ Rozpoczęto budowę: " + SETTLEMENT_BUILDINGS[buildingId].name + " (poz. " + level + ").",
            "settlement"
        );
    }
    if (typeof saveGame === "function") {
        saveGame();
    }

    return {
        ok: true,
        buildingId,
        level,
        endsAt: startedAt + durationMs
    };
}

function getSettlementBonus(bonusKey) {
    ensureSettlementState();

    return Object.entries(SETTLEMENT_BUILDINGS).reduce((total, [buildingId, building]) => {
        const perLevel = Number(building.bonusesPerLevel[bonusKey]) || 0;
        return total + perLevel * player.settlement.buildings[buildingId];
    }, 0);
}

function getSettlementBuildingInfo() {
    ensureSettlementState();

    return Object.values(SETTLEMENT_BUILDINGS).map((building) => ({
        id: building.id,
        name: building.name,
        description: building.description,
        resourceSource: building.resourceSource,
        level: getSettlementBuildingLevel(building.id),
        maxLevel: getSettlementBuildingUpgradeLimit(building.id),
        cost: getSettlementBuildingUpgradeCost(building.id),
        prerequisites: getSettlementBuildingPrerequisites(building.id),
        canUpgrade: canUpgradeSettlementBuilding(building.id),
        buildDurationMs: getSettlementBuildDurationMs(getSettlementBuildingLevel(building.id) + 1),
        bonusesPerLevel: { ...building.bonusesPerLevel }
    }));
}

setInterval(processSettlementConstruction, 1000);
