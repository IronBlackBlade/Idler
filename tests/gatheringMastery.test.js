const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("opanowanie obszarów zbierackich: licznik, progi premii i karta", async () => {
    const g = await openGame({ seed: 5 });
    const r = await g.evaluate(() => {
        const out = {};
        const areaId = player.mining.selectedAreaId;
        out.start = getGatheringMasteryCount("mining", areaId);
        out.bonus0 = getProfessionSkillBonus("mining", "expPercent");
        recordGatheringMastery("mining", areaId, 500);
        out.pct25 = getGatheringMasteryPercent("mining", areaId);
        out.count = getGatheringMasteryCount("mining", areaId);
        out.exp25 = getProfessionSkillBonus("mining", "expPercent");
        out.speed25 = getProfessionSkillBonus("mining", "speedPercent");
        recordGatheringMastery("mining", areaId, 500);
        out.speed50 = getProfessionSkillBonus("mining", "speedPercent");
        recordGatheringMastery("mining", areaId, 1000);
        out.htmlFull = getGatheringAreaMasteryHtml("mining", getMiningArea(areaId));
        recordGatheringMastery("mining", areaId, 3);
        out.percent = getGatheringMasteryPercent("mining", areaId);
        out.double100 = getProfessionSkillBonus("mining", "doubleYieldChancePercent");
        out.rare100 = getProfessionSkillBonus("mining", "rareChanceBonus");
        // inny zawód nie dostaje premii z kopalni
        out.herbal = getProfessionSkillBonus("herbalism", "expPercent");
        out.html = getGatheringAreaMasteryHtml("mining", getMiningArea(areaId));
        // migracja: licznik startuje od cykli
        player.fishing.statistics.cyclesByArea = { forest_pond: 42 };
        delete player.fishing.statistics.resourcesByArea;
        out.seeded = getGatheringMasteryCount("fishing", "forest_pond");
        return out;
    });
    assert.equal(r.start, 0);
    assert.equal(r.bonus0, 0);
    assert.equal(r.count, 500);
    assert.equal(r.pct25, 25);
    assert.equal(r.exp25, 5);
    assert.equal(r.speed25, 0);
    assert.equal(r.speed50, 5);
    assert.equal(r.percent, 100);
    assert.equal(r.double100, 5);
    assert.equal(r.rare100, 2);
    assert.equal(r.herbal, 0);
    assert.match(r.htmlFull, /100%/);
    assert.doesNotMatch(r.html, /surowców/);
    assert.equal(r.seeded, 42);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
