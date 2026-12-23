const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

/* Ustawia aktywną serię i kolejkę; zwraca dane pomocnicze. */
function setupScript() {
    return `
    window.__alc = (activeQty, queue, startedAgoMs) => {
        Math.random = () => 0.99; // bez losowych dodatkowych mikstur
        const recipe = alchemyRecipes[0];
        const recipe2 = alchemyRecipes[1];
        const D = getAlchemyRecipeDurationMs(recipe);
        const D2 = getAlchemyRecipeDurationMs(recipe2);
        const now = Date.now();
        const startedAt = now - startedAgoMs(D, D2);
        ensureAlchemyState();
        player.inventory = [];
        player.alchemy.queue = queue(recipe, recipe2);
        player.alchemy.isCrafting = true;
        player.alchemy.activeJobId = "job_active";
        player.alchemy.activeRecipeId = recipe.id;
        player.alchemy.craftingQuantity = activeQty;
        player.alchemy.activeCompletedQuantity = 0;
        player.alchemy.craftingStartedAt = startedAt;
        player.alchemy.craftingDurationMs = D;
        player.alchemy.craftingFinishesAt = startedAt + D;
        player.alchemy.statistics.totalCrafted = 0;
        return { recipe, recipe2, D, D2, now, startedAt };
    };`;
}

test("alchemia offline: aktywna seria x10 i czas na 10 warzeń → 10 mikstur, kolejka pusta", async () => {
    const g = await openGame();
    await g.evaluate(setupScript());
    const r = await g.evaluate(() => {
        const ctx = window.__alc(10, () => [], (D) => D * 10 + 500);
        const summary = processOfflineAlchemyProgress(ctx.startedAt, ctx.now);
        return {
            potions: getInventoryItemQuantity(ctx.recipe.resultItemId),
            expected: 10 * (ctx.recipe.resultQuantity || 1),
            crafting: player.alchemy.isCrafting,
            queue: player.alchemy.queue.length,
            counter: player.alchemy.activeCompletedQuantity,
            crafted: player.alchemy.statistics.totalCrafted,
            stat: summary.sections[0].stats.find(s => s.label === "Ukończone warzenia").value,
            remaining: summary.sections[0].stats.some(s => s.label === "Pozostało do uwarzenia")
        };
    });
    assert.equal(r.potions, r.expected);
    assert.equal(r.crafting, false);
    assert.equal(r.queue, 0);
    assert.equal(r.counter, 0);
    assert.equal(r.crafted, 10);
    assert.equal(r.stat, 10);
    assert.equal(r.remaining, false);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("alchemia offline: seria x10 i następna seria w kolejce – czas przechodzi przez obie", async () => {
    const g = await openGame();
    await g.evaluate(setupScript());
    const r = await g.evaluate(() => {
        const queue = (rec, rec2) => [{ id: "job_next", recipeId: rec2.id, quantity: 5, completedQuantity: 0 }];
        const ctx = window.__alc(10, queue, (D, D2) => D * 10 + D2 * 5 + 500);
        processOfflineAlchemyProgress(ctx.startedAt, ctx.now);
        return {
            a: getInventoryItemQuantity(ctx.recipe.resultItemId),
            b: getInventoryItemQuantity(ctx.recipe2.resultItemId),
            ea: 10 * (ctx.recipe.resultQuantity || 1),
            eb: 5 * (ctx.recipe2.resultQuantity || 1),
            crafting: player.alchemy.isCrafting,
            queue: player.alchemy.queue.length,
            crafted: player.alchemy.statistics.totalCrafted
        };
    });
    assert.equal(r.a, r.ea);
    assert.equal(r.b, r.eb);
    assert.equal(r.crafting, false);
    assert.equal(r.queue, 0);
    assert.equal(r.crafted, 15);
    await g.close();
});

test("alchemia offline: czas wystarcza na część serii – reszta zostaje aktywna bez utraty postępu", async () => {
    const g = await openGame();
    await g.evaluate(setupScript());
    const r = await g.evaluate(() => {
        const queue = (rec, rec2) => [{ id: "job_next", recipeId: rec2.id, quantity: 5, completedQuantity: 0 }];
        const ctx = window.__alc(10, queue, (D) => D * 4 + Math.floor(D / 2));
        const summary = processOfflineAlchemyProgress(ctx.startedAt, ctx.now);
        const out = {
            potions: getInventoryItemQuantity(ctx.recipe.resultItemId),
            expected: 4 * (ctx.recipe.resultQuantity || 1),
            crafting: player.alchemy.isCrafting,
            active: player.alchemy.activeRecipeId === ctx.recipe.id,
            qty: player.alchemy.craftingQuantity,
            done: player.alchemy.activeCompletedQuantity,
            finishesAt: player.alchemy.craftingFinishesAt === ctx.startedAt + 5 * ctx.D,
            queue: player.alchemy.queue.length,
            remaining: summary.sections[0].stats.find(s => s.label === "Pozostało do uwarzenia").value
        };
        // Ta sama sytuacja przez catchUp (wspólna funkcja) daje ten sam wynik
        const ctx2 = window.__alc(10, queue, (D) => D * 4 + Math.floor(D / 2));
        catchUpAlchemyCrafting();
        out.sameAsCatchUp =
            getInventoryItemQuantity(ctx2.recipe.resultItemId) === out.potions &&
            player.alchemy.activeCompletedQuantity === out.done &&
            player.alchemy.craftingFinishesAt === ctx2.startedAt + 5 * ctx2.D;
        return out;
    });
    assert.equal(r.potions, r.expected);
    assert.equal(r.crafting, true);
    assert.equal(r.active, true);
    assert.equal(r.qty, 10);
    assert.equal(r.done, 4);
    assert.equal(r.finishesAt, true);
    assert.equal(r.queue, 1);
    assert.equal(r.remaining, 6 + 5);
    assert.equal(r.sameAsCatchUp, true);
    await g.close();
});

test("alchemia: licznik ukończonych sztuk rośnie dokładnie raz na miksturę", async () => {
    const g = await openGame();
    await g.evaluate(setupScript());
    const r = await g.evaluate(() => {
        const ctx = window.__alc(3, () => [], (D) => D);
        const counters = [];
        for (let i = 0; i < 3; i++) {
            completeAlchemyCrafting(player.alchemy.craftingFinishesAt);
            counters.push(player.alchemy.isCrafting ? player.alchemy.activeCompletedQuantity : "done");
        }
        return { counters, potions: getInventoryItemQuantity(ctx.recipe.resultItemId), expected: 3 * (ctx.recipe.resultQuantity || 1) };
    });
    assert.deepEqual(r.counters, [1, 2, "done"]);
    assert.equal(r.potions, r.expected);
    await g.close();
});


test("alchemia: anulowanie całej kolejki zwraca składniki za pozostałe porcje aktywnej serii i kolejki", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        Math.random = () => 0.99; // bez bonusowych mikstur i odzyskiwania składników
        const recipe = alchemyRecipes[0];
        // Pierwsza receptura wymaga poziomu 3; test musi spełniać jej warunek odblokowania.
        player.alchemy.level = recipe.requiredAlchemyLevel;
        const ingredient = recipe.ingredients[0];
        const totalQueued = 5; // aktywne x3 oraz oczekujące x2

        recipe.ingredients.forEach(entry => {
            addItemToInventory(entry.itemId, entry.quantity * totalQueued);
        });

        startAlchemyCrafting(recipe.id, 3);
        startAlchemyCrafting(recipe.id, 2);

        const beforeCompletion = getInventoryItemQuantity(ingredient.itemId);
        completeAlchemyCrafting(player.alchemy.craftingFinishesAt);
        const afterOneCompleted = getInventoryItemQuantity(recipe.resultItemId);
        const expAfterOneCompleted = player.alchemy.exp;
        const completed = player.alchemy.activeCompletedQuantity;

        const cancelled = cancelAlchemyActivity(false);
        return {
            beforeCompletion,
            afterOneCompleted,
            expAfterOneCompleted,
            completed,
            cancelled,
            ingredientReturned: getInventoryItemQuantity(ingredient.itemId),
            expectedIngredientReturn: ingredient.quantity * (totalQueued - 1),
            queue: player.alchemy.queue.length,
            crafting: player.alchemy.isCrafting
        };
    });

    assert.equal(r.beforeCompletion, 0, "składniki obu zleceń są pobrane przy dodaniu do kolejki");
    assert.ok(r.afterOneCompleted > 0, "ukończona mikstura pozostaje w plecaku");
    assert.ok(r.expAfterOneCompleted > 0, "ukończona mikstura przyznaje EXP");
    assert.equal(r.completed, 1);
    assert.equal(r.cancelled, true);
    assert.equal(r.ingredientReturned, r.expectedIngredientReturn, "zwracane są tylko składniki za 4 nieukończone mikstury");
    assert.equal(r.queue, 0);
    assert.equal(r.crafting, false);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
