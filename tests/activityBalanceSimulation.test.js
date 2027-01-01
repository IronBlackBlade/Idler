const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

/* Liczone z danych gry (obszary, EXP, krzywe wymagań) dla postaci bez premii. */
test("profesje zbierackie: osiągnięcie poziomu 100 zajmuje ok. 500 godzin", async () => {
    const g = await openGame();
    const hours = await g.evaluate(() => {
        const professions = {
            mining: [miningAreas, getMiningExpToNextLevel, "requiredMiningLevel"],
            herbalism: [herbalismAreas, getHerbalismExpToNextLevel, "requiredHerbalismLevel"],
            fishing: [fishingAreas, getFishingExpToNextLevel, "requiredFishingLevel"]
        };
        return Object.entries(professions).map(([kind, [areas, expToNext, levelKey]]) => {
            let total = 0;
            for (let level = 1; level < 100; level++) {
                const area = areas.filter((a) => a[levelKey] <= level).pop();
                total += expToNext(level) / estimateGatheringAreaExp(kind, area).expPerHour;
            }
            return { kind, total };
        });
    });
    hours.forEach(({ kind, total }) =>
        assert.ok(total >= 495 && total <= 505, `${kind}: ${total.toFixed(2)} h`));
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
