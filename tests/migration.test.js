const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

async function makeSave(mutate) {
    const g = await openGame();
    const save = await g.evaluate((src) => {
        const fn = new Function("player", src);
        fn(player);
        saveGame();
        return localStorage.getItem("idler_save");
    }, mutate);
    await g.close();
    return save;
}

test("stary zapis z umiejętnościami klasowymi zwraca punkty i ustawia flagę migracji", async () => {
    const save = await makeSave(
        "player.level=60;player.classId='warrior';player.skillPoints=0;player.skills={warrior_training:3,combat_training:2};player.classRebuildMigrated=false;"
    );
    const g = await openGame({ storage: { idler_save: save } });
    const r = await g.evaluate(() => ({
        sp: player.skillPoints,
        skills: player.skills,
        migrated: player.classRebuildMigrated,
        level: player.level
    }));
    assert.equal(r.migrated, true);
    assert.equal(r.sp, 3, "punkty z 3 poziomów starej umiejętności klasowej wracają");
    assert.equal(r.skills.warrior_training, undefined);
    assert.equal(r.skills.combat_training, 2, "zwykłe umiejętności zostają");
    assert.equal(r.level, 60);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("migracja jest jednorazowa (drugi odczyt nie zwraca punktów ponownie)", async () => {
    const save = await makeSave(
        "player.level=60;player.classId='warrior';player.skillPoints=0;player.skills={warrior_training:3};player.classRebuildMigrated=false;"
    );
    const g1 = await openGame({ storage: { idler_save: save } });
    const again = await g1.evaluate(() => {
        saveGame();
        const s = localStorage.getItem("idler_save");
        return s;
    });
    await g1.close();
    const g2 = await openGame({ storage: { idler_save: again } });
    const sp = await g2.evaluate(() => player.skillPoints);
    assert.equal(sp, 3);
    await g2.close();
});

test("zapis bez saveVersion (bardzo stary) wczytuje się bez błędów", async () => {
    const save = JSON.parse(await makeSave("player.level=15;player.gold=321;"));
    delete save.saveVersion;
    const g = await openGame({ storage: { idler_save: JSON.stringify(save) } });
    const r = await g.evaluate(() => ({ level: player.level, gold: player.gold }));
    assert.equal(r.level, 15);
    assert.equal(r.gold, 321);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("zapis z nieznaną aktywnością nie wywala gry", async () => {
    const save = JSON.parse(await makeSave("player.level=5;"));
    save.currentActivity = "aktywnosc_ktorej_nie_ma";
    const g = await openGame({ storage: { idler_save: JSON.stringify(save) } });
    const ok = await g.evaluate(() => player.level);
    assert.equal(ok, 5);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("zapis z brakującymi polami nowych systemów dostaje wartości domyślne", async () => {
    const save = JSON.parse(await makeSave("player.level=9;"));
    delete save.player.mining;
    delete save.player.skills;
    delete save.player.inventory;
    const g = await openGame({ storage: { idler_save: JSON.stringify(save) } });
    const r = await g.evaluate(() => ({
        level: player.level,
        skills: typeof player.skills,
        mining: typeof player.mining
    }));
    assert.equal(r.level, 9);
    assert.equal(r.skills, "object");
    assert.equal(r.mining, "object");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
