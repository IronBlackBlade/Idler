const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("czas odrodzenia rośnie z poziomem bohatera i ma limit", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => [1, 20, 50, 100, 500].map(level => {
        player.level = level;
        return getPlayerRespawnDurationSeconds();
    }));
    assert.deepEqual(r, [15, 30, 52, 90, 90]);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
