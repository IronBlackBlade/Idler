const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);


test("ogród: jedno nasiono daje kilka zbiorów, nasiono wraca dopiero po ostatnim", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const id = Object.keys(items).find(k => items[k].type === "seed" && (items[k].seedGroup || "basic") === "basic");
        addItemToInventory(id, 1);
        const realRandom = Math.random;
        Math.random = () => 0; // zawsze odzysk nasiona, jeśli wolno
        plantGardenSeed(0, id);
        const plot = player.garden.plots[0];
        const out = { max: plot.maxHarvests, left0: plot.harvestsRemaining, regrow: plot.regrowMs > 0 };
        const t0 = plot.nextHarvestAt;
        const realNow = Date.now;
        let now = t0;
        Date.now = () => now;
        harvestGardenPlot(0);
        out.afterFirst = plot.harvestsRemaining;
        out.stillPlanted = !!plot.seedItemId;
        out.seedsAfterFirst = getInventoryItemQuantity(id);
        out.readyImmediately = isGardenPlotReady(plot);
        // długa nieobecność: wszystkie pozostałe zbiory dojrzewają naraz
        now = t0 + plot.regrowMs * 50;
        out.due = getGardenDueHarvests(plot);
        harvestGardenPlot(0);
        out.cleared = !plot.seedItemId;
        out.seedsAtEnd = getInventoryItemQuantity(id);
        Date.now = realNow;
        Math.random = realRandom;
        return out;
    });
    assert.equal(r.max, 3);
    assert.equal(r.left0, 3);
    assert.ok(r.regrow);
    assert.equal(r.afterFirst, 2);
    assert.equal(r.stillPlanted, true);
    assert.equal(r.seedsAfterFirst, 0, "po pierwszym zbiorze nasiono nie wraca");
    assert.equal(r.readyImmediately, false);
    assert.equal(r.due, 2, "zaległe zbiory są ograniczone do pozostałych");
    assert.equal(r.cleared, true);
    assert.equal(r.seedsAtEnd, 1, "po ostatnim zbiorze nasiono wraca");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("ogród: stary zapis z trwającą uprawą dokańcza się jednym zbiorem", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const id = Object.keys(items).find(k => items[k].type === "seed");
        const plot = player.garden.plots[0];
        plot.seedItemId = id;
        plot.sourceItemId = items[id].sourceItemId;
        plot.plantedAt = Date.now() - 1000;
        plot.finishesAt = Date.now() + 5000;
        delete plot.harvestsRemaining; delete plot.maxHarvests; delete plot.nextHarvestAt;
        ensureGardenState();
        return { max: plot.maxHarvests, left: plot.harvestsRemaining, next: plot.nextHarvestAt === plot.finishesAt };
    });
    assert.deepEqual(r, { max: 1, left: 1, next: true });
    await g.close();
});
