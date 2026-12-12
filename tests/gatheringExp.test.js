const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("średni EXP na godzinę jest liczony dla każdego obszaru kopalni, zielarstwa i łowienia", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const sets = { mining: miningAreas, herbalism: herbalismAreas, fishing: fishingAreas };
        const bad = [];
        let total = 0;
        Object.entries(sets).forEach(([kind, areas]) => {
            areas.forEach(area => {
                total += 1;
                const est = estimateGatheringAreaExp(kind, area);
                if (!est || !(est.expPerHour > 0) || !(est.cycleSeconds > 0)) bad.push(kind + ":" + area.id);
            });
        });
        return { bad, total };
    });
    assert.deepEqual(r.bad, []);
    assert.ok(r.total >= 15, "liczba obszarów: " + r.total);
    await g.close();
});

test("wzór: EXP na cykl to średnia z wag, a premia do szybkości skraca cykl", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const area = {
            id: "test", durationSeconds: 10, rareChance: 0, exceptionalChance: 0,
            basicDrops: [{ weight: 1, miningExp: 10 }, { weight: 3, miningExp: 30 }],
            rareDrops: [], exceptionalDrops: []
        };
        const est = estimateGatheringAreaExp("mining", area);
        return { raw: est.rawPerCycle, cycle: est.cycleSeconds };
    });
    assert.equal(r.raw, 25);
    assert.ok(r.cycle <= 10);
    await g.close();
});

test("karty obszarów pokazują średni EXP", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const result = {};
        [["mining", "screen-mining-locations", "mining-area-card"],
         ["herbalism", "screen-herbalism-locations", "herbalism-area-card"],
         ["fishing", "screen-fishing-locations", "fishing-area-card"]].forEach(([kind, screenId, cardClass]) => {
            showScreen(screenId);
            result[kind] = [...document.querySelectorAll("." + cardClass)]
                .filter(card => !card.querySelector(".gathering-exp-estimate")).length;
            result[kind + "Count"] = document.querySelectorAll("." + cardClass + " .gathering-exp-estimate").length;
        });
        return result;
    });
    for (const kind of ["mining", "herbalism", "fishing"]) {
        assert.equal(r[kind], 0, kind + ": karty bez średniego EXP");
        assert.ok(r[kind + "Count"] > 0);
    }
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("zielarstwo offline zbiera też nasiona ogrodu (jak zbieranie na żywo)", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        ensureHerbalismState();
        const area = herbalismAreas[0];
        player.herbalism.isGathering = true;
        player.herbalism.activeAreaId = area.id;
        player.herbalism.selectedAreaId = area.id;
        player.herbalism.cycleStartedAt = Date.now();
        player.herbalism.cycleDurationMs = area.durationSeconds * 1000;

        const gardenSeedIds = gardenPlantDefinitions.map(plant => plant.id + "_seed");
        const countSeeds = () => gardenSeedIds.reduce((sum, id) => sum + getInventoryItemQuantity(id), 0);

        const hours = 20;
        const before = countSeeds();
        const now = Date.now();
        const summary = processOfflineHerbalismProgress(now - hours * 3600 * 1000, now);
        const stats = summary && summary.sections[0].stats.map(stat => stat.label);
        const cycles = summary && summary.sections[0].stats.find(stat => stat.label === "Ukończone cykle").value;
        return { gained: countSeeds() - before, cycles, stats, chance: GARDEN_PLANT_SEED_DROP_CHANCE_PERCENT };
    });
    const expected = (r.cycles * r.chance) / 100;
    assert.ok(r.gained >= Math.floor(expected) && r.gained <= Math.ceil(expected), "nasiona: " + r.gained + " z oczekiwanych " + expected);
    assert.ok(r.gained > 0);
    assert.ok(r.stats.includes("Nasiona ogrodu"));
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
