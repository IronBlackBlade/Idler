const player = {
    hp: 100,
    mana: 50,

    gold: 0,
    exp: 0,
    expToNextLevel: 120,
    level: 1,
    attributePoints: 0,
    skillPoints: 0,
    skillResetCount: 0,
    skillGoldSpent: 0,
    classId: null,
    subclassId: null,
    subclassChangeCount: 0,
    skills: {},
    selectedWarriorCapstone: null,
    selectedHunterCapstone: null,
    selectedMageCapstone: null,
    selectedGuardianCapstone: null,
    selectedRogueCapstone: null,
    systemLog: [],

    journal: {
        bestiary: {},

        materials: {
            discovered: {},
            unseen: {}
        },

        achievementPoints: 0,
        totalAchievementPoints: 0,

        lastSeenAchievementAt: 0,

        unlockedAchievements: {}
    },

    selectedSpells: {
        offensive: null,
        defensive: null
    },

    autoHealing: {
        selectedPotionId: null,
        thresholdPercent: 40,
        cooldownUntil: 0
    },

    combatFood: {
        selectedFoodId: null,
        cooldownUntil: 0
    },

    spellCooldowns: {},

    activeEffects: {
        arcaneBarrierUntil: 0,
        manaShieldUntil: 0,
        regenerationUntil: 0,
        regenerationNextTickAt: 0,
        regenerationTickMilliseconds: 1000,
        regenerationHealingPerTick: 0,
        mirrorImageUntil: 0,
        mirrorImageCharges: 0,

        potionEffects: {}
    },

    timedEffects: [],

    isFighting: false,
    combatCooldownUntil: 0,
    locationChangeCooldownUntil: 0,

    bossKillsCounter: 0,
    bossChance: 0,
    isBossFight: false,

    dungeonKeyProgress: {
        goblinHideout: {
            firstKeyGranted: false,
            bossKillsSinceKey: 0
        },
        koboldTunnels: {
            firstKeyGranted: false,
            bossKillsSinceKey: 0
        },
        guardianSanctum: {
            firstKeyGranted: false,
            bossKillsSinceKey: 0
        },
        frostCitadel: {
            firstKeyGranted: false,
            bossKillsSinceKey: 0
        },
        volcanoHeart: {
            firstKeyGranted: false,
            bossKillsSinceKey: 0
        }
    },

    dungeons: {
        goblinHideout: {
            active: false,
            roomIndex: 0,
            completed: false,
            completionCount: 0,
            failedRuns: 0,
            enteredAt: 0,
            completedAt: 0
        },
        koboldTunnels: {
            active: false,
            roomIndex: 0,
            completed: false,
            completionCount: 0,
            failedRuns: 0,
            enteredAt: 0,
            completedAt: 0
        },
        guardianSanctum: {
            active: false,
            roomIndex: 0,
            completed: false,
            completionCount: 0,
            failedRuns: 0,
            enteredAt: 0,
            completedAt: 0
        },
        frostCitadel: {
            active: false,
            roomIndex: 0,
            completed: false,
            completionCount: 0,
            failedRuns: 0,
            enteredAt: 0,
            completedAt: 0
        },
        volcanoHeart: {
            active: false,
            roomIndex: 0,
            completed: false,
            completionCount: 0,
            failedRuns: 0,
            enteredAt: 0,
            completedAt: 0
        }
    },

    locationProgress: {
        forest: {
            bossKillsCounter: 0,
            bossChance: 0
        },
        cave: {
            bossKillsCounter: 0,
            bossChance: 0
        }
    },

    location: "forest",

    stats: {
        strength: 5,
        dexterity: 5,
        intelligence: 5,
        endurance: 5,
        luck: 5
    },

    inventory: [],

    settlement: {
        buildings: {
            town_hall: 1
        }
    },

    lockedInventoryItems: {},

    unlockedRecipes: [],

    crafting: {
        level: 1,
        exp: 0,
        expToNextLevel: 100
    },

    mining: {
        level: 1,
        exp: 0,
        expToNextLevel: 100,
        isMining: false,
        selectedAreaId: "upper_shaft",
        cycleStartedAt: 0,
        cycleDurationMs: 0,
        lastResult: null
    },

    herbalism: {
        level: 1,
        exp: 0,
        expToNextLevel: 100,

        isGathering: false,

        selectedAreaId: "forest_clearing",
        activeAreaId: null,

        cycleStartedAt: 0,
        cycleDurationMs: 0,

        lastResult: null
    },

    fishing: {
        level: 1,
        exp: 0,
        expToNextLevel: 225,
        isFishing: false,
        selectedAreaId: "forest_pond",
        activeAreaId: null,
        selectedBaitId: null,
        activeBaitId: null,
        cycleStartedAt: 0,
        cycleDurationMs: 0,
        lastResult: null
    },

    cooking: {
        level: 1,
        exp: 0,
        expToNextLevel: 100,
        statistics: {
            totalMealsCooked: 0,
            mealsByItem: {},
            recipesById: {}
        },
        lastResult: null
    },

    alchemy: {
        level: 1,
        exp: 0,
        expToNextLevel: 100,

        isCrafting: false,

        queue: [],
        activeJobId: null,
        activeRecipeId: null,
        craftingQuantity: 1,

        craftingStartedAt: 0,
        craftingDurationMs: 0,
        craftingFinishesAt: 0,

        lastResult: null
    },

    garden: {
        level: 1,
        exp: 0,
        upgradeLevel: 1,
        upgrades: {
            greenhouseLevel: 0,
            fertileSoilLevel: 0,
            seedChestLevel: 0
        },
        expansionLevel: 0,
        expToNextLevel: 80,
        statistics: {
            totalPlanted: 0,
            totalHarvests: 0,
            totalHarvestedItems: 0
        },
        plots: [
            { id: "garden_plot_1", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 },
            { id: "garden_plot_2", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 },
            { id: "garden_plot_3", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 },
            { id: "garden_plot_4", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 },
            { id: "garden_plot_5", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 },
            { id: "garden_plot_6", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 },
            { id: "garden_plot_7", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 },
            { id: "garden_plot_8", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 },
            { id: "garden_plot_9", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 }
        ]
    },

    professionTools: {
        pickaxe: null,
        sickle: null,
        fishingRod: null,
        alchemyKit: null,
        cookingTools: null,
        craftingHammer: null
    },

    equipment: {
        weapon: null,
        shield: null,
        helmet: null,
        armor: null,
        pants: null,
        boots: null,
        gloves: null,
        ring: null,
        amulet: null,
        talisman: null
    },

    equipmentLoadouts: {
        combat: null,
        mining: null,
        herbalism: null,
        hunting: null
    },

    tavern: {
        kitchen: {
            level: 1,
            reputation: 0,
            reputationToNextLevel: 5,
            completedOrders: 0,
            totalGoldEarned: 0,
            nextOrderSequence: 1,
            activeOrders: []
        },
        activeJob: null,
        completedJobs: 0,
        statistics: {
            totalGoldSpent: 0,
            totalJobsCompleted: 0
        }
    },
};

function resetPlayer() {

    // Dane nowszych systemów (moduły same odtwarzają pusty stan).
    // Bez tego po resecie liczniki zostawały i osiągnięcia odblokowywały się od razu.
    delete player.worldStats;
    delete player.equipmentUpgrades;
    delete player.equipmentUpgradeSettings;
    delete player.dailyQuests;
    delete player.loginRewards;
    delete player.travelingMerchant;
    delete player.selectedTitleId;
    delete player.professionSkills;
    delete player.professionSkillResets;
    delete player.dungeonReturnActivity;
    delete player.dungeonPreparationId;
    delete player.companions;
    delete player.craftingPrefs;
    delete player.codex;
    delete player.offlineSummaryHistory;
    delete player.outfits;
    delete player.respawnEndsAt;
    delete player.respawnFromDungeon;
    delete player.outfitRelics;
    delete player.wornOutfit;
    delete player.outfitPreference;
    delete player.outfitPieces;
    delete player.outfitJob;

    player.gold = 0;
    player.exp = 0;
    player.level = 1;
    player.expToNextLevel =
        getExpToNextLevel(1);
    player.systemLog = [];

    player.journal = {
        bestiary: {},

        materials: {
            discovered: {},
            unseen: {}
        },

        achievementPoints: 0,
        totalAchievementPoints: 0,

        lastSeenAchievementAt: 0,

        unlockedAchievements: {}
    };

    player.mining = {
        level: 1,
        exp: 0,
        expToNextLevel: 100,
        isMining: false,
        selectedAreaId: "upper_shaft",
        cycleStartedAt: 0,
        cycleDurationMs: 0,
        lastResult: null
    };

    player.herbalism = {
        level: 1,
        exp: 0,
        expToNextLevel: 100,

        isGathering: false,

        selectedAreaId: "forest_clearing",
        activeAreaId: null,

        cycleStartedAt: 0,
        cycleDurationMs: 0,

        lastResult: null
    };

    player.fishing = {
        level: 1,
        exp: 0,
        expToNextLevel: 225,
        isFishing: false,
        selectedAreaId: "forest_pond",
        activeAreaId: null,
        selectedBaitId: null,
        activeBaitId: null,
        cycleStartedAt: 0,
        cycleDurationMs: 0,
        lastResult: null
    };

    player.cooking = {
        level: 1,
        exp: 0,
        expToNextLevel: 100,
        statistics: {
            totalMealsCooked: 0,
            mealsByItem: {},
            recipesById: {}
        },
        lastResult: null
    };

    player.alchemy = {
        level: 1,
        exp: 0,
        expToNextLevel: 100,

        isCrafting: false,
        activeRecipeId: null,
        craftingQuantity: 1,

        craftingStartedAt: 0,
        craftingDurationMs: 0,
        craftingFinishesAt: 0,

        lastResult: null
    };

    player.garden = {
        level: 1,
        exp: 0,
        upgradeLevel: 1,
        upgrades: {
            greenhouseLevel: 0,
            fertileSoilLevel: 0,
            seedChestLevel: 0
        },
        expansionLevel: 0,
        expToNextLevel: 80,
        statistics: {
            totalPlanted: 0,
            totalHarvests: 0,
            totalHarvestedItems: 0
        },
        plots: [
            { id: "garden_plot_1", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 },
            { id: "garden_plot_2", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 },
            { id: "garden_plot_3", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 },
            { id: "garden_plot_4", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 },
            { id: "garden_plot_5", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 },
            { id: "garden_plot_6", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 },
            { id: "garden_plot_7", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 },
            { id: "garden_plot_8", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 },
            { id: "garden_plot_9", seedItemId: null, sourceItemId: null, plantedAt: 0, finishesAt: 0 }
        ]
    };

    player.isFighting = false;
    player.combatCooldownUntil = 0;
    player.locationChangeCooldownUntil = 0;
    player.unlockedRecipes = [];

    player.crafting = {
        level: 1,
        exp: 0,
        expToNextLevel: 100
    };

    player.bossKillsCounter = 0;
    player.bossChance = 0;
    player.isBossFight = false;
    player.dungeonKeyProgress = {
        goblinHideout: {
            firstKeyGranted: false,
            bossKillsSinceKey: 0
        },
        koboldTunnels: {
            firstKeyGranted: false,
            bossKillsSinceKey: 0
        },
        guardianSanctum: {
            firstKeyGranted: false,
            bossKillsSinceKey: 0
        },
        frostCitadel: {
            firstKeyGranted: false,
            bossKillsSinceKey: 0
        },
        volcanoHeart: {
            firstKeyGranted: false,
            bossKillsSinceKey: 0
        }
    };

    player.dungeons = {
        goblinHideout: {
            active: false,
            roomIndex: 0,
            completed: false,
            completionCount: 0,
            failedRuns: 0,
            enteredAt: 0,
            completedAt: 0
        },
        koboldTunnels: {
            active: false,
            roomIndex: 0,
            completed: false,
            completionCount: 0,
            failedRuns: 0,
            enteredAt: 0,
            completedAt: 0
        },
        guardianSanctum: {
            active: false,
            roomIndex: 0,
            completed: false,
            completionCount: 0,
            failedRuns: 0,
            enteredAt: 0,
            completedAt: 0
        },
        frostCitadel: {
            active: false,
            roomIndex: 0,
            completed: false,
            completionCount: 0,
            failedRuns: 0,
            enteredAt: 0,
            completedAt: 0
        },
        volcanoHeart: {
            active: false,
            roomIndex: 0,
            completed: false,
            completionCount: 0,
            failedRuns: 0,
            enteredAt: 0,
            completedAt: 0
        }
    };

    player.skills = {};
    player.selectedWarriorCapstone = null;
    player.selectedHunterCapstone = null;
    player.selectedMageCapstone = null;
    player.selectedGuardianCapstone = null;
    player.selectedRogueCapstone = null;

    player.selectedSpells = {
        offensive: null,
        defensive: null
    };

    if (
        typeof resetCombatSkillPathSelection ===
        "function"
    ) {
        resetCombatSkillPathSelection();
    }

    localStorage.removeItem(
        "idler_combat_skill_branch"
    );

    localStorage.removeItem(
        "idler_combat_skill_specialization"
    );
    player.selectedCombatBranch = null;
    player.selectedCombatSpecialization = null;

    player.autoHealing = {
        selectedPotionId: null,
        thresholdPercent: 40,
        cooldownUntil: 0
    };

    player.combatFood = {
        selectedFoodId: null,
        cooldownUntil: 0
    };

    player.spellCooldowns = {};

    player.activeEffects = {
        arcaneBarrierUntil: 0,
        manaShieldUntil: 0,
        regenerationUntil: 0,
        regenerationNextTickAt: 0,
        regenerationTickMilliseconds: 1000,
        regenerationHealingPerTick: 0,
        mirrorImageUntil: 0,
        mirrorImageCharges: 0,

        potionEffects: {}
    };

    player.timedEffects = [];

    player.locationProgress = {
        forest: {
            bossKillsCounter: 0,
            bossChance: 0
        },
        cave: {
            bossKillsCounter: 0,
            bossChance: 0
        }
    };

    player.attributePoints = 0;
    player.skillPoints = 0;
    player.skillResetCount = 0;
    player.skillGoldSpent = 0;
    player.classId = null;
    player.subclassId = null;
    player.subclassChangeCount = 0;
    player.location = "forest";

    player.stats = {
        strength: 5,
        dexterity: 5,
        intelligence: 5,
        endurance: 5,
        luck: 5
    };

    player.inventory = [];

    player.lockedInventoryItems = {};

    player.professionTools = {
        pickaxe: null,
        sickle: null,
        fishingRod: null,
        alchemyKit: null,
        cookingTools: null,
        craftingHammer: null
    };

    player.equipment = {
        weapon: null,
        shield: null,
        helmet: null,
        armor: null,
        pants: null,
        boots: null,
        gloves: null,
        ring: null,
        amulet: null,
        talisman: null
    };

    player.equipmentLoadouts = {
        combat: null,
        mining: null,
        herbalism: null,
        hunting: null,
        fishing: null,
        alchemy: null,
        cooking: null,
        crafting: null
    };
    delete player.equipmentLoadoutSettings;

    const derived = getDerivedStats();

    player.hp = derived.maxHp;
    player.mana = derived.maxMana;

    console.log("resetPlayer wykonany:", player);
    
    if (typeof renderSkills === "function") {
        renderSkills();
    }
}


/*
 * Wzory (EXP do poziomu, punkty za poziom, nagrody) są w
 * js/core/progressionCore.js – czyste funkcje testowane w Node.
 */
function getExpToNextLevel(level) {
    return calculateExpToNextLevel(level);
}

function checkLevelUp() {
    const levelBeforeLevelUp = Number(player.level) || 1;
    let didLevelUp = false;
    let totalGainedAttributePoints = 0;
    let totalGainedSkillPoints = 0;

    while (
        player.exp >=
        player.expToNextLevel
    ) {
        player.exp -=
            player.expToNextLevel;

        player.level++;

        let gainedAttributePoints = getAttributePointsForLevel(player.level);
        let gainedSkillPoints = getSkillPointsForLevel(player.level);

        totalGainedAttributePoints += gainedAttributePoints;
        totalGainedSkillPoints += gainedSkillPoints;

        player.attributePoints += gainedAttributePoints;
        player.skillPoints += gainedSkillPoints;
        if (
            player.level % 5 === 0 &&
            typeof showNotification === "function"
        ) {
            showNotification(
                "Premia za " +
                player.level +
                ". poziom: +5 pkt atrybutów" +
                (gainedSkillPoints > 1
                    ? " i +" + gainedSkillPoints + " pkt umiejętności!"
                    : "!"),
                "success"
            );
        }
        if (
            player.level === 10 &&
            !player.classId
        ) {
            if (
                typeof showNotification ===
                "function"
            ) {
                showNotification(
                    "Odblokowano wybór klasy postaci!",
                    "success"
                );
            }

            if (
                typeof addSystemLog ===
                "function"
            ) {
                addSystemLog(
                    "🏛️ Osiągnięto 10. poziom. Możesz teraz wybrać klasę postaci w zakładce Bohater → Atrybuty.",
                    "class"
                );
            }
        }
        didLevelUp = true;

        player.expToNextLevel =
            getExpToNextLevel(
                player.level
            );

        const derived =
            getDerivedStats();

        player.hp =
            derived.maxHp;

        player.mana =
            derived.maxMana;

        if (
            typeof addSystemLog ===
            "function"
        ) {
            addSystemLog(
                "⭐ Awansowano na poziom " +
                player.level +
                ". Otrzymano " + totalGainedAttributePoints +
                " pkt atrybutów" +
                (totalGainedSkillPoints > 0
                    ? " i " + totalGainedSkillPoints + " pkt umiejętności"
                    : "") +
                ".",
                "level"
            );
        }
    }

    if (
        didLevelUp &&
        typeof SUBCLASS_UNLOCK_LEVEL !== "undefined" &&
        levelBeforeLevelUp < SUBCLASS_UNLOCK_LEVEL &&
        player.level >= SUBCLASS_UNLOCK_LEVEL &&
        player.classId &&
        !player.subclassId
    ) {
        if (typeof showNotification === "function") {
            showNotification(
                "🌟 Możesz wybrać podklasę! Kliknij przycisk obok portretu bohatera.",
                "success"
            );
        }

        if (typeof addSystemLog === "function") {
            addSystemLog(
                "🌟 Osiągnięto poziom " + SUBCLASS_UNLOCK_LEVEL +
                ": dostępny jest wybór podklasy.",
                "class"
            );
        }
    }

    if (
        didLevelUp &&
        typeof refreshCodexProgress === "function"
    ) {
        refreshCodexProgress();
    }

    if (
        didLevelUp &&
        typeof refreshSkillsView ===
        "function"
    ) {
        refreshSkillsView();
    }
}




function regenerateMana(amount = 1) {
    const derived = getDerivedStats();

    player.mana = Math.min(
        derived.maxMana,
        player.mana + amount
    );
}
