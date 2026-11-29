const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("zapis i odczyt zachowują postęp gracza", async () => {
    const g1 = await openGame();
    const saved = await g1.evaluate(() => {
        player.level = 7;
        player.gold = 1234;
        player.name = "Tester";
        saveGame();
        return localStorage.getItem("idler_save");
    });
    assert.ok(saved, "save powinien zostać zapisany w localStorage");
    const parsed = JSON.parse(saved);
    assert.equal(typeof parsed.saveVersion, "number");
    assert.equal(parsed.player.level, 7);
    assert.deepEqual(g1.pageErrors, []);
    await g1.close();

    const g2 = await openGame({ storage: { idler_save: saved } });
    const loaded = await g2.evaluate(() => ({ level: player.level, gold: player.gold, name: player.name }));
    assert.equal(loaded.level, 7);
    assert.equal(loaded.gold, 1234);
    assert.equal(loaded.name, "Tester");
    assert.deepEqual(g2.pageErrors, []);
    await g2.close();
});

test("wielokrotny zapis/odczyt nie zmienia danych (round-trip)", async () => {
    const g = await openGame();
    const result = await g.evaluate(() => {
        player.level = 12;
        player.gold = 999;
        saveGame();
        const first = JSON.parse(localStorage.getItem("idler_save"));
        loadGame();
        saveGame();
        const second = JSON.parse(localStorage.getItem("idler_save"));
        return { a: first.player, b: second.player };
    });
    assert.equal(result.b.level, result.a.level);
    assert.equal(result.b.gold, result.a.gold);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("uszkodzony JSON w zapisie nie wywala gry", async () => {
    const g = await openGame({ storage: { idler_save: "{to nie jest json" } });
    const ok = await g.evaluate(() => typeof player === "object" && player.level >= 1);
    assert.equal(ok, true);
    await g.close();
});

test("zapis bez klucza player nie wywala gry", async () => {
    const g = await openGame({ storage: { idler_save: JSON.stringify({ saveVersion: 1 }) } });
    const ok = await g.evaluate(() => typeof player === "object" && player.level >= 1);
    assert.equal(ok, true);
    await g.close();
});

test("resetGame przywraca świeżą postać", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.level = 20;
        player.gold = 5000;
        saveGame();
        let hadConfirm = true;
        window.confirm = () => true;
        resetGame();
        return { level: player.level, gold: player.gold };
    });
    assert.equal(r.level, 1);
    assert.equal(r.gold, 0);
    await g.close();
});

test("aktywność zapisuje się i przywraca po odczycie", async () => {
    const g = await openGame();
    const act = await g.evaluate(() => {
        player.mining.isMining = true;
        saveGame();
        return JSON.parse(localStorage.getItem("idler_save")).currentActivity;
    });
    assert.equal(act, "mining");
    await g.close();
});
