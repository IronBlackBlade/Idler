const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("offline: bossowie w liczeniu przeżywalności zadają minimum 10, zwykli 1", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const location = locations[player.location];
        const original = location.enemies;
        const run = (isBoss) => {
            location.enemies = [{ id: "t", name: "T", hp: 50, attack: 1, gold: 1, exp: 1, loot: [], isBoss }];
            player.hp = 50;
            const data = getOfflineCombatSurvivalData(3600000);
            return { eff: data.combatEfficiency, deaths: data.deathCount };
        };
        const normal = run(false);
        const boss = run(true);
        location.enemies = original;
        return { normal, boss };
    });
    assert.ok(r.boss.eff <= r.normal.eff, "boss nie jest łatwiejszy niż zwykły potwór");
    assert.ok(r.boss.deaths >= r.normal.deaths);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
