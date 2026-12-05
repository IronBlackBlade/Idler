const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("kara za starszą lokację: 5 poziomów łaski, potem 5% za poziom, maksimum 60%", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const at = (level, id) => { player.level = level; return Math.round(getLocationRewardPenalty(id) * 100); };
        const next = getNextLocationRequiredLevel("ice"); // kolejna lokacja po lodowej
        return {
            next,
            beforeNext: at(next - 1, "ice"),
            graceEnd: at(next + 4, "ice"),
            firstStep: at(next + 5, "ice"),
            tenAfter: at(next + 10, "ice"),
            max: at(next + 40, "ice"),
            newest: at(500, "stormySkies")
        };
    });
    assert.equal(r.beforeNext, 0);
    assert.equal(r.graceEnd, 0, "w okresie łaski brak kary");
    assert.equal(r.firstStep, 5);
    assert.equal(r.tenAfter, 30, "10 poziomów po odblokowaniu następnej lokacji: -30%, nie -80%");
    assert.equal(r.max, 60);
    assert.equal(r.newest, 0, "najnowsza lokacja nie jest karana");
    await g.close();
});
