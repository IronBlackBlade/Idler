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

/* Regresja: kolejka alchemii po nieobecności produkowała tylko 1 miksturę, a reszta czasu przepadała. */
test("alchemia: po nieobecności nadrabiane są wszystkie mikstury z kolejki", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        Math.random = () => 0.99; /* bez losowej dodatkowej mikstury */
        ensureAlchemyState();
        player.alchemy.level = 50;
        const rec = alchemyRecipes[0];
        rec.ingredients.forEach(i => addItemToInventory(i.itemId, i.quantity * 500));
        const before = getInventoryItemQuantity(rec.resultItemId);
        startAlchemyCrafting(rec.id, 100);
        startAlchemyCrafting(rec.id, 50);
        const dur = player.alchemy.craftingDurationMs;
        const shift = dur * 30 + 5000;
        player.alchemy.craftingStartedAt -= shift;
        player.alchemy.craftingFinishesAt -= shift;
        resumeAlchemyCrafting();
        const afterPartial = getInventoryItemQuantity(rec.resultItemId) - before;
        const partialState = { crafting: player.alchemy.isCrafting, done: player.alchemy.activeCompletedQuantity, queued: player.alchemy.queue.length };
        const shift2 = dur * 1000;
        player.alchemy.craftingStartedAt -= shift2;
        player.alchemy.craftingFinishesAt -= shift2;
        resumeAlchemyCrafting();
        const afterAll = getInventoryItemQuantity(rec.resultItemId) - before;
        return { afterPartial, partialState, afterAll, crafting: player.alchemy.isCrafting, queued: player.alchemy.queue.length, dur };
    });
    assert.equal(r.afterPartial, 30, "30 mikstur po czasie 30 warzeń");
    assert.equal(r.partialState.crafting, true);
    assert.equal(r.partialState.done, 30);
    assert.equal(r.partialState.queued, 1, "drugie zlecenie nadal czeka");
    assert.equal(r.afterAll, 150, "po dłuższej nieobecności powstaje cała kolejka");
    assert.equal(r.crafting, false);
    assert.equal(r.queued, 0);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

/* Regresja: silna postać w słabej lokacji miała offline po kilkanaście zabójstw na jedno uderzenie. */
test("offline: zabójstw nie może być więcej niż wykonanych ataków", async () => {
    const g = await openGame({ seed: 5 });
    const r = await g.evaluate(() => {
        player.level = 60;
        player.location = "forest";
        player.hp = getDerivedStats().maxHp;
        startFight();
        const original = calculateOfflineCombatDamage;
        window.calculateOfflineCombatDamage = (savedAt, now) => {
            const base = original(savedAt, now);
            return { ...base, attackCount: 50, damage: 10000000 };
        };
        const k0 = getJournalTotalLocationCounter("totalKills");
        const t = Date.now();
        processOfflineCombatProgress(t - 81000, t);
        return { kills: getJournalTotalLocationCounter("totalKills") - k0 };
    });
    assert.ok(r.kills >= 1, "jakieś zabójstwa są");
    assert.ok(r.kills <= 50, "zabójstw (" + r.kills + ") nie więcej niż ataków (50)");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

/* Regresja: offline pomijało 2-sekundową przerwę po każdym zabójstwie (wojownik miał 2x więcej niż online). */
test("offline: przerwa po zabójstwie ogranicza tempo zabójstw nawet przy ogromnych obrażeniach", async () => {
    const g = await openGame({ seed: 5 });
    const r = await g.evaluate(() => {
        player.level = 60;
        player.location = "forest";
        player.hp = getDerivedStats().maxHp;
        startFight();
        const original = calculateOfflineCombatDamage;
        window.calculateOfflineCombatDamage = (savedAt, now) => {
            const base = original(savedAt, now);
            return { ...base, attackCount: 5000, damage: 1e12, combatEfficiency: 1 };
        };
        const k0 = getJournalTotalLocationCounter("totalKills");
        const t = Date.now();
        processOfflineCombatProgress(t - 100000, t);
        return { kills: getJournalTotalLocationCounter("totalKills") - k0, pause: NEXT_FIGHT_DELAY_MS };
    });
    const maxKills = Math.ceil(100000 / r.pause) + 1;
    assert.ok(r.kills >= 20, "silna postać zabija sporo (" + r.kills + ")");
    assert.ok(r.kills <= maxKills, "zabójstw (" + r.kills + ") nie więcej niż 1 na przerwę (" + maxKills + ")");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("offline: bossowie pojawiają się podczas nieobecności, są liczeni w raporcie i zerują licznik", async () => {
    const g = await openGame({ seed: 5 });
    const r = await g.evaluate(() => {
        player.level = 60;
        player.location = "forest";
        player.hp = getDerivedStats().maxHp;
        startFight();
        const original = calculateOfflineCombatDamage;
        window.calculateOfflineCombatDamage = (savedAt, now) => {
            const base = original(savedAt, now);
            return { ...base, attackCount: 5000, damage: 1e12, combatEfficiency: 1 };
        };
        Math.random = () => 0; // każdy rzut na bossa trafia, gdy szansa > 0
        const progress = getCurrentLocationProgress();
        const bossKills0 = progress.bossKills || 0;
        const t = Date.now();
        const summary = processOfflineCombatProgress(t - 600000, t);
        const rows = summary.sections[0].stats;
        return {
            bossKills: (progress.bossKills || 0) - bossKills0,
            row: (rows.find(x => x.label === "Pokonani bossowie") || {}).value,
            counter: progress.bossKillsCounter,
            fighting: player.isBossFight
        };
    });
    assert.ok(r.bossKills >= 2, "bossowie offline: " + r.bossKills);
    assert.equal(r.row, r.bossKills);
    assert.ok(r.counter < 30, "licznik zerowany po bossie: " + r.counter);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("offline: boss, na którego nie starczyło czasu, czeka po powrocie jako przeciwnik", async () => {
    const g = await openGame({ seed: 5 });
    const r = await g.evaluate(() => {
        player.level = 60;
        player.location = "forest";
        player.hp = getDerivedStats().maxHp;
        startFight();
        const progress = getCurrentLocationProgress();
        progress.bossKillsCounter = 40;
        const original = calculateOfflineCombatDamage;
        const enemyHp = Number(enemy.maxHp) || 1;
        window.calculateOfflineCombatDamage = (savedAt, now) => {
            const base = original(savedAt, now);
            // starcza na bieżącego przeciwnika i kilka kolejnych, ale nie na całego bossa
            return { ...base, attackCount: 6, damage: enemyHp * 3, combatEfficiency: 1 };
        };
        Math.random = () => 0;
        const t = Date.now();
        processOfflineCombatProgress(t - 600000, t);
        return { boss: player.isBossFight, type: enemy.encounterType, name: enemy.name, expected: locations.forest.boss.name };
    });
    assert.equal(r.boss, true);
    assert.equal(r.type, "boss");
    assert.equal(r.name, r.expected);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("offline: złoto i EXP za zabójstwa liczone jak online (zaokrąglenie w dół na każde zabójstwo)", async () => {
    const g = await openGame({ seed: 3 });
    const r = await g.evaluate(() => {
        const loc = locations[player.location];
        loc.boss = null;
        /* Silna kara lokacji: pojedyncza nagroda 1 złota * 0.6 online daje 0 (zaokrąglenie w dół). */
        window.getLocationRewardMultiplier = () => 0.6;
        window.getHuntingChestChance = () => 0; /* bez złota ze skrzyń */
        loc.enemies = [{ id: "t", name: "T", hp: 10, attack: 1, gold: 1, exp: 1, loot: [] }];
        const onlinePerKill = calculateKillReward(1, 0, 0.6, 1);
        player.level = 20;
        const goldBefore = player.gold;
        const killsBefore = getCurrentLocationProgress().totalKills;
        startFight();
        const now = Date.now();
        processOfflineCombatProgress(now - 600000, now);
        return { onlinePerKill, gained: player.gold - goldBefore, kills: getCurrentLocationProgress().totalKills - killsBefore };
    });
    assert.equal(r.onlinePerKill, 0);
    /* Tylko silni przeciwnicy (1,5x) dają tu 1 złota, zwykli 0 – tak jak online. */
    assert.ok(r.kills > 50, "zabójstw: " + r.kills);
    assert.ok(r.gained <= r.kills * 0.2, "offline nie może dawać złota, którego online by nie dało: " + r.gained + " za " + r.kills);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("offline: potwory mają to samo HP i atak co online (tabela idlerMonsterBalance)", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const loc = locations[player.location];
        const first = loc.enemies[0];
        const balance = window.idlerMonsterBalance[first.id];
        const balanced = getOfflineBalancedEnemies(loc)[0];
        const bossBalanced = loc.boss ? getOfflineBalancedBoss(loc) : null;
        const bossBalance = loc.boss ? window.idlerMonsterBalance[loc.boss.id] : null;
        return { balance, balanced: { hp: balanced.hp, attack: balanced.attack }, base: { hp: first.hp, attack: first.attack }, bossOk: !loc.boss || (bossBalanced.hp === bossBalance.hp && bossBalanced.attack === bossBalance.attack) };
    });
    assert.equal(r.balanced.hp, r.balance.hp);
    assert.equal(r.balanced.attack, r.balance.attack);
    assert.notEqual(r.balanced.attack, r.base.attack, "dane bazowe lokacji różnią się od balansu – offline nie może ich używać");
    assert.ok(r.bossOk);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
