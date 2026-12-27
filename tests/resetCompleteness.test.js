const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("reset postaci czyści towarzyszy, schematy, ukryte receptury, kodeks i historię offline", async () => {
    const g = await openGame({ seed: 1 });
    try {
        const r = await g.evaluate(() => {
            const companions = getCompanionState();
            companions.owned.bear = { level: 5 };
            companions.active = "bear";
            player.unlockedRecipes = ["jakis_schemat"];
            player.craftingPrefs = { pinned: ["a"], hidden: ["b"], showHidden: true };
            player.codex = { unlocked: true, discovered: { region_x: true }, seen: {} };
            player.offlineSummaryHistory = [{ a: 1 }];
            resetGame();
            const after = getCompanionState();
            return {
                owned: Object.keys(after.owned || {}),
                active: after.active || null,
                unlockedRecipes: player.unlockedRecipes,
                hasPrefs: player.craftingPrefs !== undefined,
                codexUnlocked: !!(player.codex && player.codex.unlocked),
                history: player.offlineSummaryHistory
            };
        });
        assert.deepEqual(r.owned, []);
        assert.equal(r.active, null);
        assert.deepEqual(r.unlockedRecipes, []);
        assert.equal(r.hasPrefs, false);
        assert.equal(r.codexUnlocked, false);
        assert.equal(r.history, undefined);
        assert.deepEqual(g.pageErrors, []);
    } finally {
        await g.close();
    }
});
