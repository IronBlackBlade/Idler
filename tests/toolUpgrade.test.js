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
    await g.advance(900000 + 2000);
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
