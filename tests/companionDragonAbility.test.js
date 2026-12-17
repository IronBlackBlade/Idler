const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(async () => { await closeBrowser(); });

const GIVE = (level, active = true) => `(() => {
    const state = getCompanionState();
    state.owned.dragon = createOwnedEntry();
    state.owned.dragon.level = ${level};
    state.activeId = ${active ? '"dragon"' : "null"};
    player.companionAbilities = {};
})()`;

/* Zwykły wróg lochu z tabelą łupów pierwszego lochu. */
const SETUP = `;window.__dungeonEnemy = (boss) => {
    const id = Object.keys(dungeons)[0];
    const room = dungeons[id].rooms.find(r => !!r.isBoss === !!boss) || dungeons[id].rooms[0];
    return { id: room.id, name: room.name, gold: 100, exp: 1, loot: [{ item: room.loot && room.loot[0] ? room.loot[0].item : "wood", chance: 100 }],
        lootChanceMultiplier: 1, encounterType: boss ? "dungeon_boss" : "dungeon", isDungeonEncounter: true, isOfflineKill: true };
};
window.__queue = (values) => { const real = window.__realRandom || Math.random; window.__realRandom = real; const q = values.slice(); Math.random = () => q.length ? q.shift() : 0.99; };
window.__restore = () => { if (window.__realRandom) { Math.random = window.__realRandom; } };`;

test("Smoczek: parametry zdolności na poz. 1/5/10 i pasywny bonus kluczy bez zmian", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        return {
            bonuses: COMPANIONS.find(c => c.id === "dragon").bonuses,
            tiers: [1, 5, 10].map(l => getCompanionAbilityTier("dragon", l))
        };
    }, GIVE(1));
    assert.deepEqual(r.bonuses, { dungeonKey: 50 });
    assert.deepEqual(r.tiers.map(t => [t.goldChance, t.goldPercent, t.itemChance]), [[5, 50, 0], [10, 50, 0], [15, 50, 5]]);
    await g.close();
});

test("Smoczek: dodatkowe złoto = 50% zwykłej nagrody, osobne przyznanie (poz. 1, 5, 10)", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const out = [];
        [1, 5, 10].forEach(level => {
            getCompanionState().owned.dragon.level = level;
            const e = window.__dungeonEnemy(false);
            const normal = getDungeonKillGoldReward(e);
            const before = player.gold;
            window.__queue([0, 0.99]); // złoto trafione, przedmiot nie
            const res = onDragonKill(e);
            window.__restore();
            out.push({ level, normal, gained: player.gold - before, res, enemyGold: e.gold });
        });
        return out;
    }, GIVE(1) + SETUP);
    r.forEach(x => {
        assert.equal(x.gained, Math.floor(x.normal * 0.5));
        assert.equal(x.res.itemId, null);
        assert.equal(x.enemyGold, 100, "zwykła nagroda nie została zwiększona");
    });
    await g.close();
});

test("Smoczek: poz. 1 i 5 nie losują przedmiotu, poz. 10 tak; efekty są niezależne (4 kombinacje)", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const run = (level, rolls) => {
            getCompanionState().owned.dragon.level = level;
            const e = window.__dungeonEnemy(false);
            const g0 = player.gold;
            window.__queue(rolls);
            const res = onDragonKill(e);
            window.__restore();
            return { gold: player.gold - g0, item: res ? res.itemId : null, none: res === null };
        };
        return {
            lvl1Item: run(1, [0, 0, 0]),                 // wszystkie rzuty trafione, ale poziom 1 nie ma przedmiotu
            both: run(10, [0.01, 0.01, 0]),
            goldOnly: run(10, [0.01, 0.99, 0]),
            itemOnly: run(10, [0.99, 0.01, 0]),
            none: run(10, [0.99, 0.99, 0])
        };
    }, GIVE(1) + SETUP);
    assert.equal(r.lvl1Item.item, null);
    assert.ok(r.lvl1Item.gold > 0);
    assert.ok(r.both.gold > 0 && r.both.item);
    assert.ok(r.goldOnly.gold > 0 && r.goldOnly.item === null);
    assert.equal(r.itemOnly.gold, 0);
    assert.ok(r.itemOnly.item);
    assert.equal(r.none.none, true);
    assert.equal(r.none.gold, 0);
    await g.close();
});

test("Smoczek: brak aktywacji na bossie, poza lochem, u nieaktywnego Smoczka i przy rollLoot bossa", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        getCompanionState().owned.dragon.level = 10;
        const out = {};
        window.__queue([0, 0, 0, 0, 0, 0]);
        const boss = window.__dungeonEnemy(true);
        out.boss = onDragonKill(boss) === null;
        const orig = window.onDragonKill; let calls = 0;
        window.onDragonKill = function () { calls++; return orig.apply(this, arguments); };
        rollLoot(boss);
        window.onDragonKill = orig;
        out.bossGoldSame = calls === 0;
        // Zwykłe polowanie poza lochem (brak aktywnego biegu lochu, wróg bez flagi lochu).
        const hunt = { id: "x", name: "x", gold: 100, loot: [{ item: "wood", chance: 100 }], encounterType: "normal" };
        out.hunt = onDragonKill(hunt) === null;
        // Wróg lochu online bez aktywnego biegu lochu.
        const online = Object.assign(window.__dungeonEnemy(false), { isOfflineKill: false });
        out.noRun = onDragonKill(online) === null;
        // Nieaktywny Smoczek.
        getCompanionState().activeId = null;
        out.inactive = onDragonKill(window.__dungeonEnemy(false)) === null;
        window.__restore();
        return out;
    }, GIVE(10) + SETUP);
    assert.deepEqual(r, { boss: true, bossGoldSame: true, hunt: true, noRun: true, inactive: true });
    await g.close();
});

test("Smoczek: loch online – rollLoot raz na zabójstwo, przedmiot z tabeli łupów tego lochu, stackowanie", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        player.level = 100; player.gold = 1e6;
        const ids = Object.keys(dungeons);
        addItemToInventory(dungeons[ids[0]].keyItemId, 2);
        ensureDungeonProgress(ids[0]);
        beginDungeonRun(ids[0], dungeons[ids[0]], ensureDungeonProgress(ids[0]));
        const e = enemy;
        const lootItem = e.loot[0].item;
        e.loot = [{ item: lootItem, chance: 0.0001 }]; // zwykły łup praktycznie nie wypada
        const tableItems = e.loot.map(d => d.item);
        const gold0 = player.gold, wood0 = getInventoryItemQuantity(lootItem);
        window.__queue([0, 0, 0.5]); // złoto i przedmiot trafione
        const normal = getDungeonKillGoldReward(e);
        rollLoot(e);
        const afterFirst = { gold: player.gold - gold0, wood: getInventoryItemQuantity(lootItem) - wood0 };
        window.__queue([0, 0, 0.5]);
        rollLoot(e);
        window.__restore();
        const afterSecond = { wood: getInventoryItemQuantity(lootItem) - wood0, gold: player.gold - gold0 };
        return { normal, afterFirst, afterSecond, tableItems };
    }, GIVE(10) + SETUP);
    assert.equal(r.afterFirst.gold, Math.floor(r.normal * 0.5));
    assert.equal(r.afterFirst.wood, 1);
    assert.equal(r.afterSecond.wood, 2, "dwa zabójstwa = dwie osobne nagrody, stack się zgadza");
    assert.equal(r.afterSecond.gold, Math.floor(r.normal * 0.5) * 2);
    await g.close();
});

test("Smoczek: loch offline – nagroda za pokonaną salę raz, raport i brak nagrody za bossa", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        beginOfflineCompanionStats();
        const id = Object.keys(dungeons)[0];
        const rooms = dungeons[id].rooms;
        const normalRoom = rooms.find(r => !r.isBoss);
        const bossRoom = rooms.find(r => r.isBoss);
        player.location = player.location;
        const out = {};
        const realRandom = Math.random;
        Math.random = () => 0; // wszystkie rzuty trafione
        grantOfflineDungeonRoomReward(normalRoom);
        out.normalGain = offlineDragonReport ? offlineDragonReport.gold : 0;
        out.expected = Math.floor(getDungeonKillGoldReward({ gold: normalRoom.gold, dungeonBaseGold: normalRoom.gold }) * 0.5);
        grantOfflineDungeonRoomReward(bossRoom);
        out.bossGain = (offlineDragonReport ? offlineDragonReport.gold : 0) - out.normalGain;
        Math.random = realRandom;
        window.__restore();
        out.report = JSON.parse(JSON.stringify(offlineDragonReport));
        const rows = applyCompanionOfflineProgress(1000);
        out.hasRow = rows.some(row => /Smoczego skarbca/.test(row.label));
        out.reportAfter = offlineDragonReport;
        return out;
    }, GIVE(10) + SETUP);
    assert.equal(r.normalGain, r.expected);
    assert.ok(r.expected > 0);
    assert.equal(r.bossGain, 0);
    assert.equal(r.report.gold, r.expected);
    assert.equal(r.hasRow, true);
    assert.equal(r.reportAfter, null, "raport czyszczony po rozliczeniu – brak podwójnego naliczenia");
    await g.close();
});

test("Smoczek: nieaktywny nie działa offline; zmiana towarzysza nie zostawia stanu; starszy zapis działa", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const id = Object.keys(dungeons)[0];
        const room = dungeons[id].rooms.find(r => !r.isBoss);
        getCompanionState().activeId = null;
        window.__queue([0, 0, 0.5]);
        const g0 = player.gold;
        const reward = grantOfflineDungeonRoomReward(room);
        const inactiveGain = player.gold - g0 - reward.gold;
        window.__restore();
        delete player.companionAbilities;
        saveGame(); loadGame();
        return { inactiveGain, ability: !!getActiveDragonAbility(), keys: Object.keys(player.companionAbilities || {}) };
    }, GIVE(10) + SETUP);
    assert.equal(r.inactiveGain, 0);
    assert.equal(r.ability, false);
    assert.ok(!r.keys.includes("dragon"), "Smoczek nie dodaje nowych pól zapisu");
    await g.close();
});

test("Smoczek: karta pokazuje Smoczy skarbiec, szanse i poziomy", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        showScreen("screen-companions");
        Object.keys(getCompanionState().owned).forEach(id => companionDetailOpenIds.add(id));
        const modal = document.getElementById("companion-talent-modal");
        if (modal) { modal.remove(); }
        renderCompanionsScreen();
        return document.querySelector(".companion-ability")?.textContent || "";
    }, GIVE(5));
    assert.match(r, /Smoczy skarbiec/);
    assert.match(r, /50% nagrody: 15% szansy/);
    assert.match(r, /5% szansy/);
    await g.close();
});
