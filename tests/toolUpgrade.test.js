const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

const setup = () => {
    player.gold = 100000;
    player.mining.level = 25;
    player.crafting.level = 13;
    addItemToInventory("simple_pickaxe", 1);
    const recipe = professionToolUpgradeRecipes.find((r) => r.resultItemId === "improved_pickaxe");
    recipe.materials
        .filter((m) => m.itemId !== recipe.upgradeFromItemId)
        .forEach((m) => addItemToInventory(m.itemId, m.quantity * 2));
    player.professionTools.pickaxe = "simple_pickaxe";
};

test("ulepszenie z panelu idzie do kolejki, stary bonus działa do końca, potem zakłada się nowe", async () => {
    const g = await openGame({ seed: 1 });
    await g.evaluate(setup);
    const queued = await g.evaluate(() => {
        const before = getProfessionToolBonus("pickaxe", "miningSpeedPercent");
        const added = upgradeProfessionToolFromPanel("pickaxe");
        const again = upgradeProfessionToolFromPanel("pickaxe");
        const model = getProfessionToolContextModel("pickaxe");
        return {
            before, added, again, queue: player.crafting.queue.length,
            during: getProfessionToolBonus("pickaxe", "miningSpeedPercent"),
            old: getInventoryItemQuantity("simple_pickaxe"), isQueued: model.isQueued,
            duration: player.crafting.queue[0].craftingDurationMs
        };
    });
    assert.deepEqual(queued, { before: 2.5, added: true, again: false, queue: 1, during: 2.5, old: 0, isQueued: true, duration: 900000 });
    /* Symulacja całych 15 minut trwa zbyt długo, więc przesuwamy koniec zadania. */
    await g.evaluate(() => {
        const job = player.crafting.queue[0];
        job.cycleStartedAt -= job.craftingDurationMs;
        job.cycleFinishesAt -= job.craftingDurationMs;
    });
    await g.advance(2000);
    const done = await g.evaluate(() => ({
        queue: player.crafting.queue.length, active: player.professionTools.pickaxe,
        bonus: getProfessionToolBonus("pickaxe", "miningSpeedPercent")
    }));
    assert.deepEqual(done, { queue: 0, active: "improved_pickaxe", bonus: 4.5 });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("anulowanie ulepszenia oddaje i zakłada stare narzędzie", async () => {
    const g = await openGame({ seed: 1 });
    await g.evaluate(setup);
    const r = await g.evaluate(() => {
        upgradeProfessionToolFromPanel("pickaxe");
        cancelCraftingQueueJob(player.crafting.queue[0].id);
        return { queue: player.crafting.queue.length, active: player.professionTools.pickaxe, gold: player.gold };
    });
    assert.deepEqual(r, { queue: 0, active: "simple_pickaxe", gold: 100000 });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("pierwsze narzędzie wytwarza się z panelu (nie ma go w sklepie) i zakłada się samo", async () => {
    const g = await openGame({ seed: 1 });
    const start = await g.evaluate(() => {
        rebuildShopItems();
        player.gold = 100;
        professionToolUpgradeRecipes.find((r) => r.resultItemId === "simple_pickaxe")
            .materials.forEach((m) => addItemToInventory(m.itemId, m.quantity));
        const added = upgradeProfessionToolFromPanel("pickaxe");
        return {
            inShop: shopItems.filter((x) => items[x.itemId]?.type === "profession_tool").length,
            added, again: upgradeProfessionToolFromPanel("pickaxe"), gold: player.gold,
            duration: player.crafting.queue[0].craftingDurationMs
        };
    });
    assert.deepEqual(start, { inShop: 0, added: true, again: false, gold: 0, duration: 120000 });
    await g.advance(122000);
    const done = await g.evaluate(() => ({
        active: player.professionTools.pickaxe, owned: getInventoryItemQuantity("simple_pickaxe")
    }));
    assert.deepEqual(done, { active: "simple_pickaxe", owned: 1 });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("każde narzędzie wymaga składników ze swojej profesji, dostępnych przed poziomem używania", async () => {
    const g = await openGame();
    const problems = await g.evaluate(() => {
        const gathered = (areas, levelKey) => (id, max) => areas.some((a) => a[levelKey] <= max
            && Object.values(a).some((v) => Array.isArray(v) && v.some((d) => d.itemId === id)));
        const made = (list, levelKey) => (id, max) => list.some((r) => r.resultItemId === id && r[levelKey] <= max);
        const source = {
            pickaxe: gathered(miningAreas, "requiredMiningLevel"),
            sickle: gathered(herbalismAreas, "requiredHerbalismLevel"),
            fishingRod: gathered(fishingAreas, "requiredFishingLevel"),
            alchemyKit: made(alchemyRecipes, "requiredAlchemyLevel"),
            cookingTools: made(cookingRecipes, "requiredCookingLevel"),
            craftingHammer: made(craftingMaterialRecipes, "requiredCraftingLevel")
        };
        const out = [];
        professionToolUpgradeRecipes.forEach((recipe) => {
            const tool = items[recipe.resultItemId];
            const own = recipe.materials.filter((m) => source[tool.toolType](m.itemId, tool.requiredProfessionLevel));
            if (!own.length) out.push(recipe.id + ": brak składnika z profesji");
            recipe.materials.forEach((m) => { if (!items[m.itemId]) out.push(recipe.id + ": nieznany " + m.itemId); });
        });
        return out;
    });
    assert.deepEqual(problems, []);
    await g.close();
});
