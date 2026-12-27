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

test("opanowanie lokacji: progi zdobyte przy 500 zwycięstwach zostają", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        enterLocation("forest");
        const progress = ensureLocationProgress("forest");
        progress.totalKills = 500;
        progress.masteryUnlockedMilestones = [25, 50, 75, 100];
        renderLocationJournal();
        const bonuses = getLocationMasteryBonuses("forest");
        return {
            shown: formatLocationMasteryPercent(getLocationMasteryPercent("forest")),
            bonuses: [bonuses.goldBonus, bonuses.experienceBonus, bonuses.chestChanceBonus, bonuses.lootChanceBonus],
            mastered: getJournalMasteredLocationData().mastered,
            journal: document.getElementById("journal-location-list").textContent.includes("Mistrz lokacji")
        };
    });
    assert.deepEqual(r, { shown: "25%", bonuses: [5, 5, 15, 10], mastered: 1, journal: true });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
