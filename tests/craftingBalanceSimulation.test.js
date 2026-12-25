const test = require("node:test");
const assert = require("node:assert/strict");
const {
  loadGameData,
  simulateCraftingBalance,
  getOptimizedExpBonusForLevel,
  getExpectedCraftingExp,
  getCraftingScenarioModifiers,
  getExpectedMaterialQuantity,
  getExpectedRecipeOutputQuantity,
} = require("../tools/craftingBalanceSim.js");

test("symulator ładuje pełne dane craftingu i dynamiczne receptury tier 13–14", () => {
  const data = loadGameData();

  assert.equal(Object.keys(data.items).length, 685);
  assert.equal(data.recipes.length, 276);
  assert.equal(data.recipes.filter(recipe => recipe.category === "materials").length, 42);
  assert.equal(data.recipes.filter(recipe => Number(recipe.tier) === 13).length, 15);
  assert.equal(data.recipes.filter(recipe => Number(recipe.tier) === 14).length, 15);

  const reinforced = data.recipes.find(recipe => recipe.tier === 13);
  const stormforged = data.recipes.find(recipe => recipe.tier === 14);
  assert.equal(data.getRecipeCraftingDurationMs(reinforced), 1_800_000);
  assert.equal(data.getRecipeCraftingDurationMs(stormforged), 3_600_000);
});

test("42 przetworzone półprodukty mają zerowy czas kolejki, ale ich surowce są liczone", () => {
  const data = loadGameData();
  const instantRecipes = data.recipes.filter(recipe => data.isInstantCraftingRecipe(recipe));

  assert.equal(instantRecipes.length, 42);
  assert.ok(instantRecipes.every(recipe => data.getRecipeCraftingDurationMs(recipe) === 0));
  assert.ok(instantRecipes.every(recipe => recipe.materials.length > 0));
});

test("symulacja uwzględnia wszystkie składniki i zwraca powtarzalne wyniki", () => {
  const first = simulateCraftingBalance({ combatDps: 100 });
  const second = simulateCraftingBalance({ combatDps: 100 });

  assert.equal(first.dataSummary.recipeCount, 276);
  assert.equal(first.dataSummary.instantMaterialRecipes, 42);
  assert.equal(first.unresolvedMaterials.length, 0);
  assert.ok(first.progression.hoursTo100 > 0);
  assert.deepEqual(first.progression.milestones, second.progression.milestones);
  assert.equal(first.progression.hoursTo100, second.progression.hoursTo100);
  assert.ok(first.bottlenecks.length > 0);
});

test("czas pozyskania materiałów reaguje proporcjonalnie na DPS modelu walki", () => {
  const slow = simulateCraftingBalance({ combatDps: 100 });
  const fast = simulateCraftingBalance({ combatDps: 200 });

  assert.ok(fast.progression.hoursTo100 < slow.progression.hoursTo100);
  assert.ok(fast.progression.hoursTo100 > 0);
});


test("wariant bonusowy odzwierciedla premie umiejętności i młota rzemieślniczego", () => {
  assert.equal(getOptimizedExpBonusForLevel(1), 2);
  assert.equal(getOptimizedExpBonusForLevel(6), 22);
  assert.equal(getOptimizedExpBonusForLevel(25), 24.5);
  assert.equal(getOptimizedExpBonusForLevel(50), 28);
  assert.equal(getOptimizedExpBonusForLevel(75), 32.5);
  assert.equal(getOptimizedExpBonusForLevel(99), 32.5);
  assert.equal(getOptimizedExpBonusForLevel(100), 37);
  assert.equal(getExpectedCraftingExp(100, 0), 60);
  assert.equal(getExpectedCraftingExp(100, 20), 72);
});


test("wariant odzysku odzwierciedla szanse, mastery młota i dodatkowy wynik bez dodatkowego EXP", () => {
  const data = loadGameData();
  const recipe = data.recipes.find(entry => entry.id === "tanned_lava_hound_leather_recipe");
  const base = getCraftingScenarioModifiers(99, "optimizedXp");
  const recovery = getCraftingScenarioModifiers(99, "optimizedWithRecovery");
  const lossless = getCraftingScenarioModifiers(99, "optimizedWithLossless");

  assert.equal(base.materialRecoveryChance, 0);
  assert.equal(recovery.materialRecoveryChance, 0.1);
  assert.equal(recovery.fullRecoveryChance, 1);
  assert.equal(recovery.hammerRefundChance, 0.0575);
  assert.equal(recovery.extraResultChance, 0.1);
  assert.equal(recovery.extraResultQuantity, 3);
  assert.equal(lossless.losslessWorkshopChance, 0.2);
  assert.ok(Math.abs(getExpectedMaterialQuantity(recipe.materials[0], recipe, recovery) - 1.7425) < 1e-10);
  assert.ok(Math.abs(getExpectedMaterialQuantity(recipe.materials[0], recipe, lossless) - 1.3425) < 1e-10);
  assert.equal(getExpectedRecipeOutputQuantity(recipe, recovery), 1.3);
});

test("pełny symulator raportuje osobno bazę, bonus EXP, odzysk i Warsztat bez strat", () => {
  const result = simulateCraftingBalance({ combatDps: 1000 });
  assert.ok(result.optimizedProgression.hoursTo100 < result.progression.hoursTo100);
  assert.ok(result.recoveryProgression.hoursTo100 < result.optimizedProgression.hoursTo100);
  assert.ok(result.losslessProgression.hoursTo100 < result.recoveryProgression.hoursTo100);
  assert.equal(result.unresolvedMaterials.length, 0);
  const baselineHide = result.bottlenecks.find(entry => entry.itemId === "lava_hound_hide");
  const losslessHide = result.losslessBottlenecks.find(entry => entry.itemId === "lava_hound_hide");
  assert.ok(baselineHide && losslessHide);
  assert.ok(losslessHide.demandUnits < baselineHide.demandUnits);
});
