const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("ogród: ulepszenia wymagają poziomu Ogrodnictwa", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        ensureGardenState();
        player.gold = 1e7;
        player.garden.level = 1;
        const low = {
            soil: buyGardenSoilUpgrade(),
            greenhouse: buyGardenGreenhouseUpgrade(),
            chest: buyGardenSeedChestUpgrade(),
            expansion: buyGardenExpansionUpgrade(),
            goldAfterLow: player.gold
        };
        player.garden.level = 3;
        const soilAt3 = buyGardenSoilUpgrade();
        const soilNextAt3 = buyGardenSoilUpgrade();
        player.garden.level = 8;
        const expansionAt8 = buyGardenExpansionUpgrade();
        showScreen("screen-garden");
        renderGarden();
        const labels = [...document.querySelectorAll(".garden-upgrade-button")].map(b => b.textContent.trim());
        return { low, soilAt3, soilNextAt3, expansionAt8, labels, req: getGardenUpgradeRequiredLevel("soil") };
    });
    assert.deepEqual([r.low.soil, r.low.greenhouse, r.low.chest, r.low.expansion], [false, false, false, false]);
    assert.equal(r.low.goldAfterLow, 1e7);
    assert.equal(r.soilAt3, true);
    assert.equal(r.soilNextAt3, false, "drugi poziom gleby wymaga 6. poziomu ogrodu");
    assert.equal(r.req, 6);
    assert.equal(r.expansionAt8, true);
    assert.ok(r.labels.some(l => l.includes("Wymaga poziomu ogrodu")), JSON.stringify(r.labels));
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
