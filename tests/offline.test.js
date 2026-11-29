const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("offline: kopanie przez godzinę daje cykle i przedmioty", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.mining.isMining = true;
        const before = Object.keys(player.inventory || {}).length;
        simulateOfflineProgress(3600, "mining");
        return {
            before,
            after: Object.keys(player.inventory || {}).length,
            cycles: player.mining.statistics && player.mining.statistics.totalCycles
        };
    });
    assert.ok(r.cycles > 0, "powinny być cykle kopania");
    assert.ok(r.after > r.before, "powinny pojawić się przedmioty");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("offline: więcej czasu nie daje mniej wyników", async () => {
    const run = async (seconds) => {
        const g = await openGame({ seed: 42 });
        const c = await g.evaluate((s) => {
            player.mining.isMining = true;
            simulateOfflineProgress(s, "mining");
            return player.mining.statistics.totalCycles;
        }, seconds);
        await g.close();
        return c;
    };
    const short = await run(600);
    const long = await run(3600);
    assert.ok(long > short, `3600 s (${long}) powinno dać więcej cykli niż 600 s (${short})`);
});

test("offline: polowanie daje doświadczenie, złoto i zabójstwa", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.level = 10;
        player.hp = getDerivedStats().maxHp;
        startFight();
        const exp0 = getOfflineTotalExperience();
        const gold0 = player.gold;
        simulateOfflineProgress(3600, "combat");
        return {
            exp: getOfflineTotalExperience() - exp0,
            gold: player.gold - gold0,
            kills: getJournalTotalLocationCounter("totalKills"),
            hp: player.hp
        };
    });
    assert.ok(r.exp > 0);
    assert.ok(r.gold > 0);
    assert.ok(r.kills > 0);
    assert.ok(r.hp > 0, "po offline postać żyje");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("offline: czas 0 i ujemny nie zmienia stanu ani nie rzuca błędu", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const before = JSON.stringify(player.inventory || {});
        simulateOfflineProgress(0, "mining");
        simulateOfflineProgress(-50, "mining");
        return before === JSON.stringify(player.inventory || {});
    });
    assert.equal(r, true);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("offline przy starcie: zapis sprzed godziny nalicza postęp kopania", async () => {
    const g0 = await openGame();
    const save = JSON.parse(
        await g0.evaluate(() => {
            player.mining.isMining = true;
            saveGame();
            return localStorage.getItem("idler_save");
        })
    );
    await g0.close();
    save.time = new Date("2026-01-15T11:00:00Z").getTime(); // gra startuje o 12:00
    save.currentActivity = "mining";
    const g = await openGame({ storage: { idler_save: JSON.stringify(save) } });
    const r = await g.evaluate(() => ({
        cycles: player.mining.statistics && player.mining.statistics.totalCycles,
        inv: Object.keys(player.inventory || {}).length
    }));
    assert.ok(r.cycles > 0);
    assert.ok(r.inv > 0);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("offline: wszystkie aktywności działają bez błędów", async () => {
    const g = await openGame();
    const errors = await g.evaluate(() => {
        const out = [];
        for (const a of ["mining", "herbalism", "fishing", "combat", "alchemy", "crafting", "garden", "tavern"]) {
            try {
                simulateOfflineProgress(300, a);
            } catch (e) {
                out.push(a + ": " + e.message);
            }
        }
        return out;
    });
    assert.deepEqual(errors, []);
    await g.close();
});
