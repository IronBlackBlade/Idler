const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("opanowanie lokacji: 2000 zwycięstw = 100%, licznik w procentach co 0,05%", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        enterLocation("forest");
        const progress = ensureLocationProgress("forest");
        updateLocationMasteryAfterKill();
        const one = formatLocationMasteryPercent(getLocationMasteryPercent("forest"));
        progress.totalKills = 499;
        updateLocationMasteryAfterKill();
        const quarter = [getLocationMasteryPercent("forest"), getLocationMasteryBonuses("forest").goldBonus];
        renderLocationJournal();
        openHuntingScreen();
        const text = document.getElementById("journal-location-list").textContent;
        progress.totalKills = 2000;
        return { one, quarter, full: getLocationMasteryPercent("forest"), journal: /25%/.test(text) };
    });
    assert.equal(r.one, "0,05%");
    assert.deepEqual(r.quarter, [25, 5]);
    assert.equal(r.full, 100);
    assert.equal(r.journal, true);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
