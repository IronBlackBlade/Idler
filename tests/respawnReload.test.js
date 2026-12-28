const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

async function die(g) {
    await g.evaluate(() => {
        player.level = 50;
        startFight();
        player.hp = 0;
        startRespawnCooldown();
    });
}

/* openGame czyści localStorage przy każdym wejściu, więc zapis przenosimy do nowej strony. */
async function reload(g) {
    const save = await g.evaluate(() => localStorage.getItem("idler_save"));
    const now = await g.evaluate(() => Date.now());
    await g.close();
    return openGame({ storage: { idler_save: save }, startTime: new Date(now + 2000) });
}

const state = () => ({
    hp: player.hp,
    max: getDerivedStats().maxHp,
    respawning: isRespawning,
    left: respawnTimeLeft,
    ends: player.respawnEndsAt || null,
    fighting: isFighting
});

test("odświeżenie strony nie pomija czekania na odrodzenie", async () => {
    let g = await openGame();
    await die(g);
    g = await reload(g);
    const r = await g.evaluate(state);
    assert.equal(r.respawning, true);
    assert.equal(r.hp, 0);
    assert.ok(r.left > 40 && r.left <= 52, "zostało " + r.left);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("po upływie czasu wczytana gra ma żywego bohatera", async () => {
    let g = await openGame();
    await die(g);
    await g.evaluate(() => {
        player.respawnEndsAt = Date.now() - 1000;
        saveGame();
    });
    g = await reload(g);
    const r = await g.evaluate(state);
    assert.equal(r.respawning, false);
    assert.equal(r.ends, null);
    assert.ok(r.hp > 0);
    assert.equal(r.fighting, true);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
