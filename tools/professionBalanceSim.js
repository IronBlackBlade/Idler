const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ALCHEMY_MAX_SCALE = 61.52;
const COOKING_MAX_SCALE = 10.72;
const GLOBAL_PROFESSION_EXP_SCALE = 0.6;

function loadDataArray(relativePath, expression) {
    const context = {};
    vm.createContext(context);
    const source = fs.readFileSync(path.join(__dirname, "..", relativePath), "utf8");
    vm.runInContext(source, context, { filename: relativePath });
    return vm.runInContext(expression, context);
}

function getRequirementScale(level, maxScale) {
    const normalizedLevel = Math.min(100, Math.max(1, Math.floor(Number(level) || 1)));
    const progress = (normalizedLevel - 1) / 99;
    return 1 + (maxScale - 1) * progress * progress;
}

function getAlchemyRequirement(level) {
    const index = level - 1;
    return Math.floor(
        (110 + index * 9 + Math.pow(index, 1.7) * 5.3) *
        getRequirementScale(level, ALCHEMY_MAX_SCALE)
    );
}

function getCookingRequirement(level) {
    const index = level - 1;
    return Math.floor(
        (120 + index * 70 + Math.pow(index, 1.45) * 28) *
        getRequirementScale(level, COOKING_MAX_SCALE)
    );
}

function getAlchemyRecipeExp(recipe) {
    const customExp = Math.floor(Number(recipe.alchemyExp) || 0);
    if (customExp > 0) return customExp;
    return Math.max(1, Math.floor(Number(recipe.craftingDurationSeconds) || 1));
}

function getAlchemyRecipeDurationSeconds(recipe) {
    return Math.max(1, Number(recipe.craftingDurationSeconds) || 60) * 0.5;
}

function getCookingPortionSeconds(recipe) {
    const level = Math.min(85, Math.max(1, Number(recipe.requiredCookingLevel) || 1));
    const ratio = (level - 1) / 84;
    const seconds = 30 + ratio * (300 - 30);
    return Math.round(seconds / 5) * 5;
}

function simulateProfessionHours(recipes, options) {
    let totalSeconds = 0;
    const levels = [];

    for (let level = 1; level < 100; level++) {
        const available = recipes.filter(recipe =>
            Number(recipe[options.levelField]) <= level
        );
        if (!available.length) {
            throw new Error(`${options.name}: brak receptury dostępnej na poziomie ${level}`);
        }

        let best = null;
        for (const recipe of available) {
            const rawExp = options.getExp(recipe);
            const durationSeconds = options.getDuration(recipe);
            const expPerSecond = rawExp * GLOBAL_PROFESSION_EXP_SCALE / durationSeconds;
            if (!best || expPerSecond > best.expPerSecond) {
                best = { recipeId: recipe.id, rawExp, durationSeconds, expPerSecond };
            }
        }

        const requiredExp = options.getRequirement(level);
        const seconds = requiredExp / best.expPerSecond;
        totalSeconds += seconds;
        levels.push({
            level,
            requiredExp,
            bestRecipe: best.recipeId,
            expPerHour: best.expPerSecond * 3600,
            hours: seconds / 3600
        });
    }

    return {
        profession: options.name,
        hoursTo100: totalSeconds / 3600,
        assumptions: "Najlepsza odblokowana receptura, stała dostępność składników, bazowe czasy, globalne EXP ×0,6, bez bonusów narzędzi/mikstur/drzewek.",
        levels
    };
}

function simulateAlchemyHours() {
    const recipes = loadDataArray("js/data/alchemyData.js", "alchemyRecipes");
    return simulateProfessionHours(recipes, {
        name: "alchemy",
        levelField: "requiredAlchemyLevel",
        getExp: getAlchemyRecipeExp,
        getDuration: getAlchemyRecipeDurationSeconds,
        getRequirement: getAlchemyRequirement
    });
}

function simulateCookingHours() {
    const recipes = loadDataArray("js/data/cookingData.js", "cookingRecipes");
    return simulateProfessionHours(recipes, {
        name: "cooking",
        levelField: "requiredCookingLevel",
        getExp: recipe => Math.max(0, Math.floor(Number(recipe.cookingExp) || 0)),
        getDuration: getCookingPortionSeconds,
        getRequirement: getCookingRequirement
    });
}

function run() {
    const results = [simulateAlchemyHours(), simulateCookingHours()];
    for (const result of results) {
        console.log(`${result.profession}: ${result.hoursTo100.toFixed(2)} h`);
    }
    return results;
}

if (require.main === module) run();

module.exports = {
    ALCHEMY_MAX_SCALE,
    COOKING_MAX_SCALE,
    getAlchemyRequirement,
    getCookingRequirement,
    getCookingPortionSeconds,
    simulateAlchemyHours,
    simulateCookingHours,
    simulateProfessionHours
};
