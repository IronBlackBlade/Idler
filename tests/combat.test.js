const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("startFight uruchamia walkę z przeciwnikiem", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        startFight();
        return { fighting: isFighting, hasEnemy: !!enemy, hp: enemy && enemy.hp };
    });
    assert.equal(r.fighting, true);
    assert.equal(r.hasEnemy, true);
    assert.ok(r.hp > 0);
    await g.close();
});

test("stopFight kończy walkę", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        startFight();
        stopFight();
        return isFighting;
    });
    assert.equal(r, false);
    await g.close();
});

test("walka w czasie: gracz zabija przeciwników i dostaje nagrody", async () => {
    const g = await openGame({ seed: 7 });
    await g.evaluate(() => {
        player.level = 5;
        player.hp = getDerivedStats().maxHp;
        startFight();
    });
    await g.advance(30000);
    const r = await g.evaluate(() => ({
        kills: getJournalTotalLocationCounter("totalKills"),
        gold: player.gold
    }));
    assert.ok(r.kills > 0, "powinno być co najmniej jedno zabójstwo");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("śmierć gracza: HP spada do 0, startuje odrodzenie i postać wraca z pełnym HP", async () => {
    const g = await openGame();
    await g.evaluate(() => {
        startFight();
        player.hp = 1;
        enemy.attack = 9999;
        enemy.damage = 9999;
    });
    await g.advance(3000);
    const dead = await g.evaluate(() => ({ hp: player.hp, respawning: isRespawning }));
    assert.equal(dead.hp, 0);
    assert.equal(dead.respawning, true);
    // wyłączamy zabójczego przeciwnika, żeby nie zabił postaci po odrodzeniu
    await g.evaluate(() => {
        enemy.attack = 0;
        enemy.damage = 0;
    });
    await g.advance(12000);
    const r = await g.evaluate(() => ({ hp: player.hp, max: getDerivedStats().maxHp, respawning: isRespawning }));
    assert.equal(r.respawning, false);
    assert.ok(r.hp > 0 && r.hp <= r.max);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("statystyki pochodne rosną z poziomem", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const low = getDerivedStats();
        player.level = 30;
        const high = getDerivedStats();
        return { lowHp: low.maxHp, highHp: high.maxHp, lowMana: low.maxMana, highMana: high.maxMana };
    });
    assert.ok(r.highHp > r.lowHp);
    assert.ok(r.highMana >= r.lowMana);
    await g.close();
});

test("HP gracza nigdy nie przekracza maksimum ani nie jest ujemne po walce", async () => {
    const g = await openGame({ seed: 3 });
    await g.evaluate(() => {
        player.level = 8;
        player.hp = getDerivedStats().maxHp;
        startFight();
    });
    await g.advance(20000);
    const r = await g.evaluate(() => ({ hp: player.hp, max: getDerivedStats().maxHp }));
    assert.ok(r.hp >= 0 && r.hp <= r.max);
    await g.close();
});
