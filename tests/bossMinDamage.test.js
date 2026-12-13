const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("boss zadaje minimum 10 obrażeń, zwykły potwór minimum 1", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const out = {};
        const realRandom = Math.random;
        Math.random = () => 0.999;
        const hit = (boss) => {
            Object.assign(enemy, { name: "Test", hp: 100, maxHp: 100, attack: 1, encounterType: boss ? "boss" : "normal" });
            player.isBossFight = boss;
            player.hp = 1000;
            player.mana = 0;
            enemyAttackPlayer();
            return 1000 - player.hp;
        };
        out.normal = hit(false);
        out.boss = hit(true);
        Math.random = realRandom;
        return out;
    });
    assert.ok(r.normal >= 1 && r.normal < 10, "zwykły: " + r.normal);
    assert.ok(r.boss >= 10, "boss: " + r.boss);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
