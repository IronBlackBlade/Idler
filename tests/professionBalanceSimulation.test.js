const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {
    simulateAlchemyHours,
    simulateCookingHours,
    getCookingPortionSeconds
} = require("../tools/professionBalanceSim.js");

test("alchemia i gotowanie zbliżają się do celu 500 godzin do poziomu 100", () => {
    const alchemy = simulateAlchemyHours();
    const cooking = simulateCookingHours();

    assert.ok(alchemy.hoursTo100 >= 498 && alchemy.hoursTo100 <= 502,
        `alchemia: ${alchemy.hoursTo100.toFixed(2)} h`);
    assert.ok(cooking.hoursTo100 >= 498 && cooking.hoursTo100 <= 502,
        `gotowanie: ${cooking.hoursTo100.toFixed(2)} h`);
});

test("uczta z koi feniksa nie wyprzedza późniejszej uczty z magmowej płaszczki EXP na godzinę", () => {
    const cooking = simulateCookingHours();
    const context = {};
    vm.runInNewContext(
        fs.readFileSync(path.join(__dirname, "../js/data/cookingData.js"), "utf8") +
        "\nthis.list = cookingRecipes;", context);
    const rate = (id) => {
        const recipe = context.list.find((r) => r.resultItemId === id);
        return recipe.cookingExp / getCookingPortionSeconds(recipe);
    };
    const koiRate = rate("phoenix_koi_feast");
    const rayRate = rate("aether_magma_feast");

    assert.ok(Math.abs(koiRate - rayRate) / rayRate < 0.01,
        `koi: ${koiRate.toFixed(3)} EXP/s, płaszczka: ${rayRate.toFixed(3)} EXP/s`);
    assert.ok(cooking.hoursTo100 > 0);
});
