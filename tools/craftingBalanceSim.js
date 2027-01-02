const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const GLOBAL_PROFESSION_EXP_SCALE = 0.6;
const DEFAULT_OPTIONS = Object.freeze({
  combatDps: 100,
  combatAttackIntervalMs: 1000,
  lootBonusPercent: 0,
  gatheringSpeedBonusPercent: 0,
  bossLootMultiplier: 1,
  maxRelaxationPasses: 400,
});

const DATA_FILES = [
  "js/data/locations/forest.js",
  "js/data/locations/cave.js",
  "js/data/locations/ruins.js",
  "js/data/locations/ice.js",
  "js/data/locations/volcano.js",
  "js/data/locations/abyss.js",
  "js/data/locations/sunkenKingdom.js",
  "js/data/locations/crystalPeaks.js",
  "js/data/locations/forgottenDepths.js",
  "js/data/locations/stormySkies.js",
  "js/data/professionTools.js",
  "js/data/items.js",
  "js/data/shop/merchantItems.js",
  "js/data/mining.js",
  "js/data/herbalismData.js",
  "js/data/fishingData.js",
  "js/data/alchemyData.js",
  "js/data/cookingData.js",
  "js/data/crafting/craftingBalance.js",
  "js/data/crafting/weaponRecipes.js",
  "js/data/crafting/armorRecipes.js",
  "js/data/crafting/jewelryRecipes.js",
  "js/data/crafting/materialRecipes.js",
  "js/data/crafting/reinforcedGear.js",
  "js/data/crafting/stormforgedGear.js",
  "js/data/crafting/recipes.js",
  "js/data/locations.js",
  "js/rewardScale.js",
];

function loadGameData() {
  const context = { console, Math, Date };
  context.window = context;
  vm.createContext(context);

  for (const relativePath of DATA_FILES) {
    const absolutePath = path.join(ROOT, relativePath);
    const source = fs.readFileSync(absolutePath, "utf8");
    vm.runInContext(source, context, { filename: relativePath });
  }

  // Wczytujemy rzeczywiste funkcje craftingu bez uruchamiania timera ani UI.
  const craftingPath = path.join(ROOT, "js/crafting.js");
  const craftingSource = fs.readFileSync(craftingPath, "utf8");
  const timerStart = craftingSource.indexOf("function startCraftingTimer()");
  if (timerStart < 0) {
    throw new Error("Nie znaleziono granicy funkcji startCraftingTimer w js/crafting.js");
  }
  vm.runInContext(craftingSource.slice(0, timerStart), context, {
    filename: "js/crafting.js (funkcje balansu)",
  });

  // Identyczna kolejność modyfikacji receptur jak przy starcie gry.
  for (const functionName of [
    "initializeCraftingLocationMaterials",
    "mergeDuplicateRecipeMaterials",
    "applyRecipeMaterialQuantityOverrides",
    "applySlotRecipeVariety",
    "applyRecipeSlotQuantityMultipliers",
    "initializeEquipmentUpgradeData",
    "applyHalfProductScaling",
    "initializeEquipmentCraftingTimes",
  ]) {
    vm.runInContext(`${functionName}()`, context);
  }

  return {
    items: vm.runInContext("items", context),
    recipes: vm.runInContext("recipes", context),
    locations: vm.runInContext("locations", context),
    miningAreas: vm.runInContext("miningAreas", context),
    herbalismAreas: vm.runInContext("herbalismAreas", context),
    fishingAreas: vm.runInContext("fishingAreas", context),
    // Mikstury i potrawy bywają składnikami narzędzi profesji.
    consumableRecipes: vm.runInContext("[...alchemyRecipes, ...cookingRecipes]", context),
    merchantItems: vm.runInContext("merchantItems", context),
    professionToolItems: vm.runInContext("professionToolItems", context),
    craftingBalance: vm.runInContext("craftingBalance", context),
    getRecipeCraftingExp: vm.runInContext("getRecipeCraftingExp", context),
    getCraftingExpToNextLevel: vm.runInContext("getCraftingExpToNextLevel", context),
    getRecipeCraftingDurationMs: vm.runInContext("getRecipeCraftingDurationMs", context),
    isInstantCraftingRecipe: vm.runInContext("isInstantCraftingRecipe", context),
  };
}

function addSource(sourceMap, itemId, source) {
  if (!itemId || !(source.quantityPerCycle > 0) || !(source.timeSecondsPerCycle >= 0)) {
    return;
  }
  if (!sourceMap.has(itemId)) sourceMap.set(itemId, []);
  sourceMap.get(itemId).push({
    ...source,
    timeSecondsPerUnit: source.timeSecondsPerCycle / source.quantityPerCycle,
    quantityPerCycle: source.quantityPerCycle,
  });
}

function addWeightedGatheringSources(sourceMap, areas, kind, options) {
  const groups = kind === "fishing"
    ? ["basicDrops", "rareDrops", "treasureDrops"]
    : ["basicDrops", "rareDrops", "exceptionalDrops"];

  for (const area of areas) {
    const duration = Math.max(1, Number(area.durationSeconds) || 1) /
      (1 + options.gatheringSpeedBonusPercent / 100);

    for (const group of groups) {
      const drops = Array.isArray(area[group]) ? area[group] : [];
      if (!drops.length) continue;
      const weightTotal = drops.reduce((sum, drop) => sum + Math.max(0, Number(drop.weight) || 0), 0);
      if (weightTotal <= 0) continue;

      let groupChance = 1;
      if (group === "rareDrops") groupChance = Math.max(0, Number(area.rareChance) || 0) / 100;
      if (group === "exceptionalDrops") groupChance = Math.max(0, Number(area.exceptionalChance) || 0) / 100;
      if (group === "treasureDrops") groupChance = Math.max(0, Number(area.treasureChance) || 0) / 100;

      for (const drop of drops) {
        const itemId = drop.itemId;
        const weightedChance = groupChance * Math.max(0, Number(drop.weight) || 0) / weightTotal;
        addSource(sourceMap, itemId, {
          sourceType: kind,
          sourceName: area.name,
          sourceId: area.id,
          timeSecondsPerCycle: duration,
          quantityPerCycle: weightedChance,
          cyclesPerUnit: 1 / weightedChance,
          killsPerUnit: 0,
          gatheringCyclesPerUnit: 1 / weightedChance,
          goldPerUnit: 0,
        });
      }
    }
  }
}

function buildRawSources(data, options) {
  const sources = new Map();
  const averageEncounterLootMultiplier = 1.025; // 90% normal + 10% strong przy braku mistrzostwa lokacji.
  const attackIntervalSeconds = Math.max(0.1, options.combatAttackIntervalMs / 1000);
  const killSeconds = hp => Math.max(attackIntervalSeconds,
    Math.ceil(Math.max(1, hp) / (options.combatDps * attackIntervalSeconds)) * attackIntervalSeconds);

  for (const [locationId, location] of Object.entries(data.locations)) {
    const enemies = Array.isArray(location.enemies) ? location.enemies : [];
    if (enemies.length) {
      const averageKillSeconds = enemies.reduce((sum, enemy) => {
        const hp = Math.max(1, Number(enemy.hp) || 1);
        const normalSeconds = killSeconds(hp);
        const strongSeconds = killSeconds(hp * 1.5);
        return sum + (normalSeconds * 0.9 + strongSeconds * 0.1) / enemies.length;
      }, 0);
      const itemChanceById = new Map();

      for (const enemy of enemies) {
        for (const drop of enemy.loot || []) {
          if (!drop.item) continue;
          itemChanceById.set(drop.item, (itemChanceById.get(drop.item) || 0) +
            Math.max(0, Number(drop.chance) || 0) / 100 / enemies.length);
        }
      }

      for (const [itemId, baseChance] of itemChanceById) {
        const expectedQuantity = Math.min(1, baseChance * averageEncounterLootMultiplier *
          (1 + options.lootBonusPercent / 100));
        addSource(sources, itemId, {
          sourceType: "combat",
          sourceName: `${location.name} – zwykli przeciwnicy`,
          sourceId: locationId,
          timeSecondsPerCycle: averageKillSeconds,
          quantityPerCycle: expectedQuantity,
          cyclesPerUnit: 1 / expectedQuantity,
          killsPerUnit: 1 / expectedQuantity,
          gatheringCyclesPerUnit: 0,
          goldPerUnit: 0,
        });
      }
    }

    const boss = location.boss;
    if (boss) {
      const bossKillSeconds = killSeconds(Math.max(1, Number(boss.hp) || 1));
      for (const drop of boss.loot || []) {
        if (!drop.item) continue;
        const chance = Math.min(1, Math.max(0, Number(drop.chance) || 0) / 100 *
          options.bossLootMultiplier * (1 + options.lootBonusPercent / 100));
        addSource(sources, drop.item, {
          sourceType: "boss",
          sourceName: `${location.name} – ${boss.name}`,
          sourceId: locationId,
          timeSecondsPerCycle: bossKillSeconds,
          quantityPerCycle: chance,
          cyclesPerUnit: 1 / chance,
          killsPerUnit: 1 / chance,
          gatheringCyclesPerUnit: 0,
          goldPerUnit: 0,
        });
      }
    }
  }

  addWeightedGatheringSources(sources, data.miningAreas, "mining", options);
  addWeightedGatheringSources(sources, data.herbalismAreas, "herbalism", options);
  addWeightedGatheringSources(sources, data.fishingAreas, "fishing", options);

  for (const [itemId, price] of Object.entries(data.merchantItems)) {
    addSource(sources, itemId, {
      sourceType: "merchant",
      sourceName: "Kupiec",
      sourceId: "merchant",
      timeSecondsPerCycle: 0,
      quantityPerCycle: 1,
      cyclesPerUnit: 0,
      killsPerUnit: 0,
      gatheringCyclesPerUnit: 0,
      goldPerUnit: Math.max(0, Number(price) || 0),
    });
  }

  return sources;
}

function chooseBestSource(sources) {
  if (!sources || !sources.length) return null;
  return [...sources].sort((a, b) => {
    if (a.timeSecondsPerUnit !== b.timeSecondsPerUnit) return a.timeSecondsPerUnit - b.timeSecondsPerUnit;
    return a.goldPerUnit - b.goldPerUnit;
  })[0];
}

function mergeMetrics(target, source, quantity) {
  const amount = Math.max(0, Number(quantity) || 0);
  target.timeSeconds += source.timeSeconds * amount;
  target.craftingExp += source.craftingExp * amount;
  target.kills += source.kills * amount;
  target.miningCycles += source.miningCycles * amount;
  target.herbalismCycles += source.herbalismCycles * amount;
  target.fishingCycles += source.fishingCycles * amount;
  target.crafts += source.crafts * amount;
  target.gold += source.gold * amount;
  target.combatSeconds += source.combatSeconds * amount;
  target.miningSeconds += source.miningSeconds * amount;
  target.herbalismSeconds += source.herbalismSeconds * amount;
  target.fishingSeconds += source.fishingSeconds * amount;
  target.craftingSeconds += source.craftingSeconds * amount;
}

function getExpectedCraftingExp(rawExp, bonusPercent = 0) {
  const scaled = Math.max(0, Number(rawExp) || 0) * GLOBAL_PROFESSION_EXP_SCALE;
  const whole = Math.floor(scaled);
  const fraction = scaled - whole;
  const multiplier = 1 + Math.max(0, Number(bonusPercent) || 0) / 100;
  return (1 - fraction) * Math.floor(whole * multiplier) +
    fraction * Math.floor((whole + 1) * multiplier);
}

function getOptimizedExpBonusForLevel(level) {
  // Maksymalny wariant XP: 5 poziomów Podstaw warsztatu + 5 Praktyki rzemieślniczej, młot i mastery profesji.
  // Zakładamy pełne rozwinięcie umiejętności od poziomu 6 oraz narzędzie dostępne od progu.
  const skillBonus = level >= 6 ? 20 : level >= 2 ? Math.min(5, level - 1) : 0;
  const hammerBonus = level >= 100 ? 15 : level >= 75 ? 11 : level >= 50 ? 7 : level >= 25 ? 4 : 2;
  const masteryBonus = Math.floor(Math.max(0, Number(level) || 0) / 25) * 0.5;
  return skillBonus + hammerBonus + masteryBonus;
}


function getCraftingScenarioModifiers(level, scenario = "baseline") {
  const safeLevel = Math.max(1, Number(level) || 1);
  if (scenario === "baseline" || scenario === "optimizedXp") {
    return { materialRecoveryChance: 0, fullRecoveryChance: 0, losslessWorkshopChance: 0, hammerRefundChance: 0, extraResultChance: 0, extraResultQuantity: 0 };
  }

  const hammerTier = safeLevel >= 100 ? 5 : safeLevel >= 75 ? 4 : safeLevel >= 50 ? 3 : safeLevel >= 25 ? 2 : 1;
  const hammerRefundByTier = [1, 2, 3, 5, 7];
  const hasSavingsSkills = safeLevel >= 15;
  const hasFullRecovery = safeLevel >= 25;
  const hasQualityControl = safeLevel >= 15;
  const hasPerfectBatch = safeLevel >= 25;

  return {
    materialRecoveryChance: hasSavingsSkills ? 0.10 : 0,
    fullRecoveryChance: hasFullRecovery ? 1 : 0,
    losslessWorkshopChance: scenario === "optimizedWithLossless" && safeLevel >= 40 ? 0.20 : 0,
    hammerRefundChance: (hammerRefundByTier[hammerTier - 1] + Math.floor(safeLevel / 25) * 0.25) / 100,
    extraResultChance: hasQualityControl ? 0.10 : 0,
    extraResultQuantity: hasPerfectBatch ? 3 : 1,
  };
}

function getExpectedMaterialQuantity(material, recipe, modifiers) {
  const quantity = Math.max(1, Math.floor(Number(material.quantity ?? material.amount ?? 1) || 1));
  const itemId = material.itemId;
  let expectedRefund = 0;

  // Umiejętności: udany odzysk zwraca jedną sztukę, a pełny odzysk zastępuje ją pełną ilością.
  expectedRefund += modifiers.materialRecoveryChance * (1 + modifiers.fullRecoveryChance * (quantity - 1));

  // Finał Warsztat bez strat wykonuje niezależne losowanie i zwraca pełny koszt.
  expectedRefund += modifiers.losslessWorkshopChance * quantity;

  // Młot zwraca jedną sztukę losowego materiału; nie obejmuje ulepszanego przedmiotu bazowego.
  const hammerEligibleMaterials = (recipe.materials || []).filter(entry => entry.itemId && entry.itemId !== recipe.upgradeFromItemId);
  if (itemId !== recipe.upgradeFromItemId && hammerEligibleMaterials.length > 0) {
    expectedRefund += modifiers.hammerRefundChance / hammerEligibleMaterials.length;
  }

  return Math.max(0, quantity - expectedRefund);
}

function getExpectedRecipeOutputQuantity(recipe, modifiers) {
  const baseQuantity = Math.max(1, Math.floor(Number(recipe.resultQuantity) || 1));
  return baseQuantity + modifiers.extraResultChance * modifiers.extraResultQuantity;
}

function createItemAcquisitionMap(data, rawSources, options, craftingLevel, expBonusPercent = 0) {
  const acquisition = new Map();
  for (const [itemId, sourceList] of rawSources) {
    const source = chooseBestSource(sourceList);
    if (!source) continue;
    acquisition.set(itemId, {
      timeSeconds: source.timeSecondsPerUnit,
      craftingExp: 0,
      kills: source.killsPerUnit,
      miningCycles: source.sourceType === "mining" ? source.gatheringCyclesPerUnit : 0,
      herbalismCycles: source.sourceType === "herbalism" ? source.gatheringCyclesPerUnit : 0,
      fishingCycles: source.sourceType === "fishing" ? source.gatheringCyclesPerUnit : 0,
      crafts: 0,
      gold: source.goldPerUnit,
      combatSeconds: source.sourceType === "combat" || source.sourceType === "boss" ? source.timeSecondsPerUnit : 0,
      miningSeconds: source.sourceType === "mining" ? source.timeSecondsPerUnit : 0,
      herbalismSeconds: source.sourceType === "herbalism" ? source.timeSecondsPerUnit : 0,
      fishingSeconds: source.sourceType === "fishing" ? source.timeSecondsPerUnit : 0,
      craftingSeconds: 0,
      sourceType: source.sourceType,
      sourceName: source.sourceName,
    });
  }

  const modifiers = getCraftingScenarioModifiers(craftingLevel, options.craftingScenario || "baseline");
  const recipes = data.recipes.filter(recipe => {
    const resultItem = data.items[recipe.resultItemId];
    if (!resultItem) return false;
    const requiredCraftingLevel = Math.max(1, Number(recipe.requiredCraftingLevel) || 1);
    const requiredToolLevel = resultItem.type === "profession_tool" && resultItem.toolType === "craftingHammer"
      ? Math.max(1, Number(resultItem.requiredProfessionLevel) || 1)
      : 1;
    return Math.max(requiredCraftingLevel, requiredToolLevel) <= craftingLevel;
  });

  const recipeExp = new Map(recipes.map(recipe => [recipe.id,
    getExpectedCraftingExp(data.getRecipeCraftingExp(recipe), expBonusPercent)]));
  const recipeDuration = new Map(recipes.map(recipe => [recipe.id,
    data.getRecipeCraftingDurationMs(recipe) / 1000]));

  const consumables = data.consumableRecipes.map(recipe => ({
    ...recipe,
    materials: recipe.ingredients || recipe.materials || [],
    isConsumable: true,
  }));
  for (const recipe of consumables) {
    recipeExp.set(recipe.id, 0);
    recipeDuration.set(recipe.id, Number(recipe.craftingDurationSeconds) || 0);
  }

  let changed = true;
  let pass = 0;
  while (changed && pass < options.maxRelaxationPasses) {
    changed = false;
    pass++;

    for (const recipe of [...recipes, ...consumables]) {
      // Premie warsztatu (zwroty, dodatkowe sztuki) nie dotyczą mikstur i potraw.
      const recipeModifiers = recipe.isConsumable
        ? getCraftingScenarioModifiers(1, "baseline")
        : modifiers;
      const materials = Array.isArray(recipe.materials) ? recipe.materials : [];
      if (materials.some(material => getExpectedMaterialQuantity(material, recipe, recipeModifiers) > 1e-9 && !acquisition.has(material.itemId))) continue;

      const resultQuantity = getExpectedRecipeOutputQuantity(recipe, recipeModifiers);
      const candidate = {
        timeSeconds: recipeDuration.get(recipe.id),
        craftingExp: recipeExp.get(recipe.id),
        kills: 0,
        miningCycles: 0,
        herbalismCycles: 0,
        fishingCycles: 0,
        crafts: recipe.isConsumable ? 0 : 1,
        gold: 0,
        combatSeconds: 0,
        miningSeconds: 0,
        herbalismSeconds: 0,
        fishingSeconds: 0,
        craftingSeconds: recipe.isConsumable ? 0 : recipeDuration.get(recipe.id),
        sourceType: "crafting",
        sourceName: recipe.name,
        recipeId: recipe.id,
      };

      for (const material of materials) {
        const quantity = getExpectedMaterialQuantity(material, recipe, recipeModifiers);
        if (quantity > 1e-9) mergeMetrics(candidate, acquisition.get(material.itemId), quantity);
      }

      for (const metric of [
        "timeSeconds", "craftingExp", "kills", "miningCycles",
        "herbalismCycles", "fishingCycles", "crafts", "gold",
        "combatSeconds", "miningSeconds", "herbalismSeconds",
        "fishingSeconds", "craftingSeconds",
      ]) {
        candidate[metric] /= resultQuantity;
      }

      const current = acquisition.get(recipe.resultItemId);
      const isBetter = !current || candidate.timeSeconds < current.timeSeconds - 1e-9;
      if (isBetter) {
        acquisition.set(recipe.resultItemId, candidate);
        changed = true;
      }
    }
  }

  return { acquisition, passes: pass, converged: !changed, recipeExp, recipeDuration };
}

function calculateRecipeCost(recipe, acquisition, data, recipeExp, recipeDuration, modifiers) {
  const cost = {
    timeSeconds: recipeDuration.get(recipe.id),
    craftingExp: recipeExp.get(recipe.id),
    kills: 0,
    miningCycles: 0,
    herbalismCycles: 0,
    fishingCycles: 0,
    crafts: 1,
    gold: 0,
    combatSeconds: 0,
    miningSeconds: 0,
    herbalismSeconds: 0,
    fishingSeconds: 0,
    craftingSeconds: recipeDuration.get(recipe.id),
  };

  for (const material of recipe.materials || []) {
    const quantity = getExpectedMaterialQuantity(material, recipe, modifiers);
    if (quantity <= 1e-9) continue;
    const source = acquisition.get(material.itemId);
    if (!source) return null;
    mergeMetrics(cost, source, quantity);
  }
  return cost;
}

function simulateProgression(data, rawSources, options, scenario = "baseline") {
  const levels = [];
  const milestones = new Set([10, 25, 50, 75, 100]);
  const milestoneResults = {};
  let totalSeconds = 0;
  let totalKills = 0;
  let totalMiningCycles = 0;
  let totalHerbalismCycles = 0;
  let totalFishingCycles = 0;
  let totalCrafts = 0;
  let totalGold = 0;
  let totalCraftingExp = 0;
  const chosenRecipes = new Map();
  const bottleneckDemand = new Map();
  let finalAcquisitionData = null;

  function expandItemDemand(itemId, quantity, acquisition, modifiers, depth = 0) {
    if (depth > 40 || quantity <= 0) return;
    const source = acquisition.get(itemId);
    if (!source) return;

    if (source.sourceType === "crafting" && source.recipeId) {
      const recipe = data.recipes.find(entry => entry.id === source.recipeId);
      if (!recipe) return;
      const resultQuantity = getExpectedRecipeOutputQuantity(recipe, modifiers);
      const craftsNeeded = quantity / resultQuantity;
      for (const material of recipe.materials || []) {
        const materialQuantity = getExpectedMaterialQuantity(material, recipe, modifiers);
        if (materialQuantity > 1e-9) expandItemDemand(material.itemId, craftsNeeded * materialQuantity, acquisition, modifiers, depth + 1);
      }
      return;
    }

    const current = bottleneckDemand.get(itemId) || {
      itemId,
      demandUnits: 0,
      totalTimeSeconds: 0,
      sourceType: source.sourceType,
      sourceName: source.sourceName,
      gold: 0,
    };
    current.demandUnits += quantity;
    current.totalTimeSeconds += source.timeSeconds * quantity;
    current.gold += source.gold * quantity;
    bottleneckDemand.set(itemId, current);
  }

  for (let level = 1; level < 100; level++) {
    const expBonusPercent = scenario === "optimizedXp" ? getOptimizedExpBonusForLevel(level) : 0;
    const acquisitionData = createItemAcquisitionMap(data, rawSources, options, level, expBonusPercent);
    finalAcquisitionData = acquisitionData;
    const { acquisition, recipeExp, recipeDuration } = acquisitionData;
    const modifiers = getCraftingScenarioModifiers(level, options.craftingScenario || scenario);
    const availableRecipes = data.recipes.filter(recipe =>
      Number(recipe.requiredCraftingLevel || 1) <= level &&
      !data.items[recipe.resultItemId]?.toolType &&
      Array.isArray(recipe.materials) && recipe.materials.length > 0
    );

    let best = null;
    for (const recipe of availableRecipes) {
      const cost = calculateRecipeCost(recipe, acquisition, data, recipeExp, recipeDuration, modifiers);
      if (!cost || cost.timeSeconds <= 0 || !Number.isFinite(cost.timeSeconds)) continue;
      const expPerSecond = cost.craftingExp / cost.timeSeconds;
      if (!best || expPerSecond > best.expPerSecond) {
        best = { recipe, cost, expPerSecond };
      }
    }

    if (!best) {
      throw new Error(`Brak dostępnej receptury z możliwymi składnikami na poziomie ${level}.`);
    }

    const requiredExp = data.getCraftingExpToNextLevel(level);
    const seconds = requiredExp / best.expPerSecond;
    const rootCrafts = seconds / best.cost.timeSeconds;
    totalSeconds += seconds;
    totalCraftingExp += requiredExp;
    totalKills += best.cost.kills * rootCrafts;
    totalMiningCycles += best.cost.miningCycles * rootCrafts;
    totalHerbalismCycles += best.cost.herbalismCycles * rootCrafts;
    totalFishingCycles += best.cost.fishingCycles * rootCrafts;
    totalCrafts += best.cost.crafts * rootCrafts;
    totalGold += best.cost.gold * rootCrafts;

    for (const material of best.recipe.materials || []) {
      const materialQuantity = getExpectedMaterialQuantity(material, best.recipe, modifiers);
      if (materialQuantity > 1e-9) expandItemDemand(material.itemId, rootCrafts * materialQuantity, acquisition, modifiers);
    }

    chosenRecipes.set(best.recipe.id, (chosenRecipes.get(best.recipe.id) || 0) + rootCrafts);
    levels.push({
      level,
      requiredExp,
      recipeId: best.recipe.id,
      recipeName: best.recipe.name,
      recipeTier: Number(best.recipe.tier) || 0,
      expPerHour: best.expPerSecond * 3600,
      hours: seconds / 3600,
      timePerCraftMinutes: best.cost.timeSeconds / 60,
      expPerCraftIncludingMaterials: best.cost.craftingExp,
      expBonusPercent,
      expectedKillsPerCraft: best.cost.kills,
      expectedMiningCyclesPerCraft: best.cost.miningCycles,
      expectedHerbalismCyclesPerCraft: best.cost.herbalismCycles,
      expectedFishingCyclesPerCraft: best.cost.fishingCycles,
      goldPerCraft: best.cost.gold,
      combatHoursPerCraft: best.cost.combatSeconds / 3600,
      miningHoursPerCraft: best.cost.miningSeconds / 3600,
      herbalismHoursPerCraft: best.cost.herbalismSeconds / 3600,
      fishingHoursPerCraft: best.cost.fishingSeconds / 3600,
      craftingHoursPerCraft: best.cost.craftingSeconds / 3600,
      estimatedRootCrafts: rootCrafts,
    });

    if (milestones.has(level + 1)) milestoneResults[level + 1] = totalSeconds / 3600;
  }

  const topRecipes = [...chosenRecipes.entries()]
    .map(([recipeId, crafts]) => ({ recipe: data.recipes.find(recipe => recipe.id === recipeId), crafts }))
    .sort((a, b) => b.crafts - a.crafts)
    .slice(0, 15)
    .map(entry => ({
      recipeId: entry.recipe.id,
      name: entry.recipe.name,
      tier: Number(entry.recipe.tier) || 0,
      estimatedCrafts: entry.crafts,
    }));

  return {
    hoursTo100: totalSeconds / 3600,
    milestones: milestoneResults,
    totalCraftingExp,
    expectedTotals: {
      enemyKills: totalKills,
      miningCycles: totalMiningCycles,
      herbalismCycles: totalHerbalismCycles,
      fishingCycles: totalFishingCycles,
      craftsIncludingMaterials: totalCrafts,
      merchantGold: totalGold,
      combatHours: levels.reduce((sum, level) => sum + level.hours * level.combatHoursPerCraft / level.timePerCraftMinutes * 60, 0),
      miningHours: levels.reduce((sum, level) => sum + level.hours * level.miningHoursPerCraft / level.timePerCraftMinutes * 60, 0),
      herbalismHours: levels.reduce((sum, level) => sum + level.hours * level.herbalismHoursPerCraft / level.timePerCraftMinutes * 60, 0),
      fishingHours: levels.reduce((sum, level) => sum + level.hours * level.fishingHoursPerCraft / level.timePerCraftMinutes * 60, 0),
      craftingHours: levels.reduce((sum, level) => sum + level.hours * level.craftingHoursPerCraft / level.timePerCraftMinutes * 60, 0),
    },
    topRecipes,
    levels,
    bottleneckDemand,
    finalAcquisitionData,
  };
}

function findUnresolvedMaterials(data, acquisition) {
  const unresolved = new Map();
  for (const recipe of data.recipes) {
    for (const material of recipe.materials || []) {
      if (!acquisition.has(material.itemId)) {
        unresolved.set(material.itemId, (unresolved.get(material.itemId) || 0) + 1);
      }
    }
  }
  return [...unresolved.entries()].map(([itemId, occurrences]) => ({ itemId, occurrences }));
}

function findBottlenecks(progression) {
  return [...progression.bottleneckDemand.values()]
    .map(entry => ({
      ...entry,
      estimatedHours: entry.totalTimeSeconds / 3600,
      pressureScore: entry.totalTimeSeconds,
    }))
    .sort((a, b) => b.pressureScore - a.pressureScore)
    .slice(0, 20);
}

function simulateCraftingBalance(options = {}) {
  const safeOptions = { ...DEFAULT_OPTIONS, ...options };
  for (const key of ["combatDps", "bossLootMultiplier"]) {
    if (!(Number(safeOptions[key]) > 0)) throw new Error(`${key} musi być większe od zera.`);
  }
  safeOptions.combatDps = Number(safeOptions.combatDps);
  safeOptions.combatAttackIntervalMs = Math.max(100, Number(safeOptions.combatAttackIntervalMs) || 1000);
  safeOptions.lootBonusPercent = Math.max(0, Number(safeOptions.lootBonusPercent) || 0);
  safeOptions.gatheringSpeedBonusPercent = Math.max(0, Number(safeOptions.gatheringSpeedBonusPercent) || 0);
  safeOptions.bossLootMultiplier = Number(safeOptions.bossLootMultiplier);

  const data = loadGameData();
  const rawSources = buildRawSources(data, safeOptions);
  const progression = simulateProgression(data, rawSources, { ...safeOptions, craftingScenario: "baseline" }, "baseline");
  const optimizedProgression = simulateProgression(data, rawSources, { ...safeOptions, craftingScenario: "optimizedXp" }, "optimizedXp");
  const recoveryProgression = simulateProgression(data, rawSources, { ...safeOptions, craftingScenario: "optimizedWithRecovery" }, "optimizedXp");
  const losslessProgression = simulateProgression(data, rawSources, { ...safeOptions, craftingScenario: "optimizedWithLossless" }, "optimizedXp");
  const finalAcquisitionData = progression.finalAcquisitionData;
  const acquisition = finalAcquisitionData.acquisition;
  const unresolvedMaterials = findUnresolvedMaterials(data, acquisition);
  const bottlenecks = findBottlenecks(progression);
  const recoveryBottlenecks = findBottlenecks(recoveryProgression);
  const losslessBottlenecks = findBottlenecks(losslessProgression);
  delete progression.bottleneckDemand;
  delete progression.finalAcquisitionData;
  delete optimizedProgression.bottleneckDemand;
  delete optimizedProgression.finalAcquisitionData;
  delete recoveryProgression.bottleneckDemand;
  delete recoveryProgression.finalAcquisitionData;
  delete losslessProgression.bottleneckDemand;
  delete losslessProgression.finalAcquisitionData;

  return {
    assumptions: {
      ...safeOptions,
      globalProfessionExpScale: GLOBAL_PROFESSION_EXP_SCALE,
      recipeData: "rzeczywiste dane gry po dynamicznych modyfikacjach craftingu",
      combat: "przeciwnicy losowani równomiernie z puli lokacji; 90% zwykłych i 10% silnych przy zerowym mistrzostwie; czas walki jest zaokrąglany do pełnych cykli ataku (DPS × interwał), z podanym interwałem ataku",
      boss: "bez czasu odnowienia i bez pierwszego-killa; czas walki = HP / DPS",
      gathering: "wszystkie obszary dostępne; wybierane jest najtańsze czasowo źródło surowca; bez bonusów narzędzi i umiejętności, chyba że podano je w opcjach",
      materials: "najkrótsza czasowo oczekiwana ścieżka pozyskania składnika; przetworzone materiały są natychmiastowe, ale ich surowce nie są darmowe; wolniejsza ścieżka craftingu nie jest wybierana tylko po to, by zdobyć dodatkowy EXP",
      craftingExp: "bazowy wariant bez bonusów; wariant XP zakłada maksymalne +20% z umiejętności XP, młot (+2/+4/+7/+11%) od progów 1/25/50/75 oraz mastery (+0,5% co 25 poziomów); bonusy są naliczane z uwzględnieniem zaokrąglenia w grze",
      recovery: "wariant odzysku zakłada maksymalne umiejętności Odzysk materiałów (10%), Pełny odzysk (100% spośród udanych odzysków), zwrot młota wraz z mastery (1/2/3/5/7% + 0,25% co 25 poziomów na jedną losową sztukę materiału) i Kontrolę jakości (10% szansy na dodatkowe 1 lub 3 sztuki); osobny wariant dodaje Warsztat bez strat (20% niezależnej szansy na zwrot pełnego kosztu). Zwroty są modelowane jako wartości oczekiwane; dodatkowe rezultaty nie dają dodatkowego EXP",
      excluded: "czas zdobywania złota, podróże, ograniczenia ekwipunku, przerwy, mikstury, mistrzostwo lokacji, towarzysze, losowe premie do łupu, odblokowywanie lokacji/poziomu postaci, koszt i czas zdobycia młota oraz punktów umiejętności; bonus szybkości craftingu nie wpływa na wybrane natychmiastowe receptury",
    },
    dataSummary: {
      itemCount: Object.keys(data.items).length,
      recipeCount: data.recipes.length,
      materialRecipes: data.recipes.filter(recipe => recipe.category === "materials").length,
      instantMaterialRecipes: data.recipes.filter(recipe => data.isInstantCraftingRecipe(recipe)).length,
      tier13Recipes: data.recipes.filter(recipe => Number(recipe.tier) === 13).length,
      tier14Recipes: data.recipes.filter(recipe => Number(recipe.tier) === 14).length,
      miningAreas: data.miningAreas.length,
      herbalismAreas: data.herbalismAreas.length,
      fishingAreas: data.fishingAreas.length,
      locations: Object.keys(data.locations).length,
      professionToolItems: Object.keys(data.professionToolItems).length,
      relaxationPasses: finalAcquisitionData.passes,
      relaxationConverged: finalAcquisitionData.converged,
    },
    progression,
    optimizedProgression,
    recoveryProgression,
    losslessProgression,
    unresolvedMaterials,
    bottlenecks,
    recoveryBottlenecks,
    losslessBottlenecks,
    sourceCoverage: {
      sourcedItems: acquisition.size,
      rawSourceItems: rawSources.size,
      unresolvedMaterialCount: unresolvedMaterials.length,
    },
  };
}

function printReport(result) {
  const { progression, assumptions, dataSummary } = result;
  console.log("CRAFTING BALANCE SIMULATION");
  console.log(`Dane: ${dataSummary.recipeCount} receptur, ${dataSummary.itemCount} przedmiotów, ${dataSummary.instantMaterialRecipes} natychmiastowych półproduktów.`);
  console.log(`Model walki: ${assumptions.combatDps} DPS; globalne EXP profesji: ×${assumptions.globalProfessionExpScale}.`);
  console.log("\nSzacowany czas progresji (model bazowy):");
  for (const [level, hours] of Object.entries(progression.milestones)) {
    if (level === "100") continue;
    console.log(`  Poziom ${level}: ${hours.toFixed(2)} h`);
  }
  console.log(`  Poziom 100: ${progression.hoursTo100.toFixed(2)} h`);
  console.log("\nWariant z maksymalnymi bonusami XP (bez kosztu zdobycia młota/umiejętności):");
  for (const level of [10, 25, 50, 75]) {
    console.log(`  Poziom ${level}: ${result.optimizedProgression.milestones[level].toFixed(2)} h`);
  }
  console.log(`  Poziom 100: ${result.optimizedProgression.hoursTo100.toFixed(2)} h`);
  console.log("\nWariant z odzyskiem materiałów i Kontrolą jakości (z bonusami XP):");
  for (const level of [10, 25, 50, 75]) {
    console.log(`  Poziom ${level}: ${result.recoveryProgression.milestones[level].toFixed(2)} h`);
  }
  console.log(`  Poziom 100: ${result.recoveryProgression.hoursTo100.toFixed(2)} h`);
  console.log("\nWariant z finałem Warsztat bez strat (z bonusami XP):");
  for (const level of [10, 25, 50, 75]) {
    console.log(`  Poziom ${level}: ${result.losslessProgression.milestones[level].toFixed(2)} h`);
  }
  console.log(`  Poziom 100: ${result.losslessProgression.hoursTo100.toFixed(2)} h`);
  console.log("\nŁączne zapotrzebowanie w modelu:");
  console.log(`  Zabójstwa przeciwników: ${Math.round(progression.expectedTotals.enemyKills).toLocaleString("pl-PL")}`);
  console.log(`  Cykle kopania: ${Math.round(progression.expectedTotals.miningCycles).toLocaleString("pl-PL")}`);
  console.log(`  Cykle zielarstwa: ${Math.round(progression.expectedTotals.herbalismCycles).toLocaleString("pl-PL")}`);
  console.log(`  Cykle łowienia: ${Math.round(progression.expectedTotals.fishingCycles).toLocaleString("pl-PL")}`);
  console.log(`  Wykonania craftingu (z półproduktami): ${Math.round(progression.expectedTotals.craftsIncludingMaterials).toLocaleString("pl-PL")}`);
  console.log(`  Złoto u kupca (nieprzeliczone na czas): ${Math.round(progression.expectedTotals.merchantGold).toLocaleString("pl-PL")}`);
  console.log(`  Czas walki: ${progression.expectedTotals.combatHours.toFixed(2)} h; kopania: ${progression.expectedTotals.miningHours.toFixed(2)} h; zielarstwa: ${progression.expectedTotals.herbalismHours.toFixed(2)} h; łowienia: ${progression.expectedTotals.fishingHours.toFixed(2)} h; craftingu: ${progression.expectedTotals.craftingHours.toFixed(2)} h`);
  console.log("\nNajczęściej wybierane receptury:");
  for (const entry of progression.topRecipes.slice(0, 10)) {
    console.log(`  ${entry.name} (T${entry.tier || "–"}): ${entry.estimatedCrafts.toFixed(1)} wykonań`);
  }
  console.log(`\nNierozwiązane składniki: ${result.unresolvedMaterials.length}`);
  for (const entry of result.unresolvedMaterials.slice(0, 20)) {
    console.log(`  ${entry.itemId} – ${entry.occurrences} wystąpień`);
  }
  console.log("\nNajwiększe presje materiałowe – wariant bazowy:");
  for (const entry of result.bottlenecks.slice(0, 5)) {
    console.log(`  ${entry.itemId}: ${entry.sourceName}, ${entry.estimatedHours.toFixed(2)} h, ${entry.demandUnits.toFixed(1)} szt.`);
  }
  console.log("\nNajwiększe presje materiałowe – Warsztat bez strat:");
  for (const entry of result.losslessBottlenecks.slice(0, 5)) {
    console.log(`  ${entry.itemId}: ${entry.sourceName}, ${entry.estimatedHours.toFixed(2)} h, ${entry.demandUnits.toFixed(1)} szt.`);
  }
  console.log("\nUwaga: wynik jest modelem oczekiwanych wartości, nie gwarancją czasu konkretnego zapisu gry. Szczegóły i ograniczenia są w assumptions.");
}

if (require.main === module) {
  const options = {};
  const dpsArg = process.argv.find(arg => arg.startsWith("--dps="));
  if (dpsArg) options.combatDps = Number(dpsArg.split("=")[1]);
  const intervalArg = process.argv.find(arg => arg.startsWith("--attack-interval-ms="));
  if (intervalArg) options.combatAttackIntervalMs = Number(intervalArg.split("=")[1]);
  const lootArg = process.argv.find(arg => arg.startsWith("--loot-bonus="));
  if (lootArg) options.lootBonusPercent = Number(lootArg.split("=")[1]);
  const gatheringArg = process.argv.find(arg => arg.startsWith("--gathering-speed="));
  if (gatheringArg) options.gatheringSpeedBonusPercent = Number(gatheringArg.split("=")[1]);
  const result = simulateCraftingBalance(options);
  if (process.argv.includes("--json")) console.log(JSON.stringify(result, null, 2));
  else printReport(result);
}

module.exports = {
  DEFAULT_OPTIONS,
  GLOBAL_PROFESSION_EXP_SCALE,
  loadGameData,
  buildRawSources,
  createItemAcquisitionMap,
  getExpectedCraftingExp,
  getOptimizedExpBonusForLevel,
  getCraftingScenarioModifiers,
  getExpectedMaterialQuantity,
  getExpectedRecipeOutputQuantity,
  simulateCraftingBalance,
};
