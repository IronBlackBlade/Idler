const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("wymagany EXP wszystkich profesji jest zawsze liczbą całkowitą", async () => {
    const g = await openGame({ seed: 1 });
    try {
        const bad = await g.evaluate(() => {
            const result = [];
            const curves = {
                mining: getMiningExpToNextLevel,
                herbalism: getHerbalismExpToNextLevel,
                fishing: getFishingExpToNextLevel,
                alchemy: getAlchemyExpToNextLevel,
                cooking: getCookingExpToNextLevel,
                crafting: getCraftingExpToNextLevel
            };
            Object.entries(curves).forEach(([name, fn]) => {
                for (let level = 1; level <= 100; level++) {
                    if (!Number.isInteger(fn(level))) result.push(name + ":" + level);
                }
            });
            return result;
        });
        assert.deepEqual(bad, []);
    } finally {
        await g.close();
    }
});
