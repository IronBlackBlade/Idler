const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

/* Daje graczowi towarzysza na danym poziomie i robi z niego aktywnego. */
const GIVE = (id, level) => `(() => {
    const state = getCompanionState();
    state.owned["${id}"] = { level: ${level}, exp: 0, fed: 0, growthRemainingMs: 0 };
    state.activeId = "${id}";
})()`;

test("ekran Towarzysze: pusta kolekcja i brak błędów strony", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        showScreen("screen-companions");
        const root = document.getElementById("companions-content");
        return {
            visible: document.getElementById("screen-companions").style.display,
            cards: root.querySelectorAll(".companion-card").length,
            locked: root.querySelectorAll(".companion-card.is-locked").length,
            text: root.textContent,
            menuButton: !!document.querySelector('[data-menu-section="companions"]')
        };
    });
    assert.equal(r.visible, "flex");
    assert.equal(r.cards, 8);
    assert.equal(r.locked, 8);
    assert.match(r.text, /Jaja wypadają z pokonanych bossów/);
    assert.equal(r.menuButton, true);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("posiadany towarzysz jest widoczny, aktywny i ma pasek EXP", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        showScreen("screen-companions");
        const active = document.querySelector(".companion-card.is-active");
        return {
            active: !!active,
            text: active ? active.textContent : "",
            locked: document.querySelectorAll(".companion-card.is-locked").length
        };
    }, GIVE("fox", 3));
    assert.equal(r.active, true);
    assert.match(r.text, /Lis — poz\. 3\/10/);
    assert.match(r.text, /Aktywny/);
    assert.equal(r.locked, 7);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("zabicie wroga daje EXP aktywnemu i wykluwa jajo po komplecie zabójstw", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const state = getCompanionState();
        state.owned.fox = { level: 1, exp: 0, fed: 0 };
        state.activeId = "fox";
        addEgg(state, "common");
        const hatch = COMPANION_RULES.eggHatchKills;
        for (let i = 0; i < hatch - 1; i++) { onCompanionEnemyKilled(false); }
        const before = { owned: Object.keys(state.owned), kills: state.eggs[0].kills, exp: state.owned.fox.exp };
        Math.random = () => 0.5; // wilk / dowolny z puli zwykłych
        onCompanionEnemyKilled(true); // ostatnie zabójstwo, boss: +bossKillExp
        return {
            before, hatch, cap: getExpForNextLevel(1),
            owned: Object.keys(state.owned).sort(),
            eggs: state.eggs.length,
            exp: state.owned.fox.exp
        };
    });
    assert.deepEqual(r.before.owned, ["fox"]);
    assert.equal(r.before.kills, r.hatch - 1);
    assert.equal(r.before.exp, r.cap, "EXP zatrzymuje się na pełnym pasku");
    assert.equal(r.eggs, 0);
    assert.equal(r.owned.length, 2, "wykluł się nowy towarzysz");
    assert.equal(r.exp, r.cap);
    await g.close();
});

test("prawdziwy rollLoot liczy zabójstwo (EXP towarzysza)", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        const before = getCompanionState().owned.fox.exp;
        player.isBossFight = false;
        rollLoot(enemy);
        return { before, after: getCompanionState().owned.fox.exp };
    }, GIVE("fox", 1));
    assert.equal(r.after - r.before, 1);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("boss lochu daje EXP bossa i może dać jajo, zwykły wróg lochu tylko 1 EXP", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        player.isBossFight = false;
        const exp = () => getCompanionState().owned.fox.exp;
        const a = exp();
        rollLoot({ id: "x", name: "x", loot: [], encounterType: "dungeon", isDungeonEncounter: true });
        const b = exp();
        rollLoot({ id: "y", name: "y", loot: [], encounterType: "dungeon_boss", isDungeonEncounter: true });
        const bossDelta = exp() - b;
        const eggsBefore = getCompanionState().eggs.length;
        Math.random = () => 0; // trafia w jajo
        rollLoot({ id: "z", name: "z", loot: [], encounterType: "dungeon", isDungeonEncounter: true });
        const eggsAfterNormal = getCompanionState().eggs.length;
        rollLoot({ id: "y", name: "y", loot: [], encounterType: "dungeon_boss", isDungeonEncounter: true });
        const eggsAfterBoss = getCompanionState().eggs.length;
        return { eggsBefore, eggsAfterNormal, eggsAfterBoss, normal: b - a, boss: bossDelta, kill: COMPANION_RULES.killExp, bossExp: COMPANION_RULES.bossKillExp };
    }, GIVE("fox", 1));
    assert.equal(r.normal, r.kill);
    assert.equal(r.boss, r.bossExp);
    assert.equal(r.eggsAfterNormal, r.eggsBefore, "zwykły wróg lochu nie daje jaja");
    assert.equal(r.eggsAfterBoss, r.eggsBefore + 1, "boss lochu może dać jajo");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("jajo z bossa i ze skrzyni trafia do kolejki, pełna kolejka nie rośnie", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        Math.random = () => 0; // zawsze trafia, zawsze rzadkie
        const state = getCompanionState();
        const boss = tryDropCompanionEgg("boss");
        const chest = tryDropCompanionEgg("chest");
        for (let i = 0; i < 10; i++) { tryDropCompanionEgg("boss"); }
        return { boss, chest, eggs: state.eggs.length, tiers: state.eggs.map(e => e.tier).slice(0, 2) };
    });
    assert.equal(r.boss, "rare");
    assert.equal(r.chest, "rare");
    assert.equal(r.eggs, 5);
    assert.deepEqual(r.tiers, ["rare", "rare"]);
    await g.close();
});

test("tryGrantDungeonKey (każdy boss) losuje jajo", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        Math.random = () => 0;
        tryGrantDungeonKey({ id: "nie_ma_takiego_bossa" }, player.location);
        return getCompanionState().eggs.length;
    });
    assert.equal(r, 1);
    await g.close();
});

test("karmienie: EXP za ulubione, odmowy dla niejadalnych i braków", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        const herbId = Object.keys(items).find(id => items[id].type === "herb");
        const swordId = Object.keys(items).find(id => items[id].type === "weapon");
        addItemToInventory(herbId, 5);
        addItemToInventory(swordId, 1);
        const unit = getFeedExp("fox", items[herbId]);
        const noItem = feedCompanion("fox", "nie_ma", 1);
        const inedible = feedCompanion("fox", swordId, 1);
        const tooMany = feedCompanion("fox", herbId, 99);
        const ok = feedCompanion("fox", herbId, 3);
        const stranger = feedCompanion("wolf", herbId, 1);
        return {
            unit, noItem, inedible, tooMany, ok, stranger,
            left: getInventoryItemQuantity(herbId),
            exp: getCompanionState().owned.fox.exp,
            fed: getCompanionState().owned.fox.fed
        };
    }, GIVE("fox", 1));
    assert.equal(r.noItem.ok, false);
    assert.equal(r.inedible.ok, false);
    assert.equal(r.tooMany.ok, false);
    assert.equal(r.stranger.ok, false);
    assert.equal(r.ok.ok, true);
    assert.equal(r.ok.exp, r.unit * 3);
    assert.equal(r.left, 2);
    assert.equal(r.fed, r.unit * 3);
    assert.equal(r.exp, 0, "karmienie nie daje EXP-a z aktywności");
    await g.close();
});

test("karmienie przy maksymalnym poziomie jest odrzucone i nic nie zabiera", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        const herbId = Object.keys(items).find(id => items[id].type === "herb");
        addItemToInventory(herbId, 2);
        const result = feedCompanion("fox", herbId, 1);
        return { result, left: getInventoryItemQuantity(herbId) };
    }, GIVE("fox", 10));
    assert.equal(r.result.ok, false);
    assert.equal(r.left, 2);
    await g.close();
});

test("zmiana aktywnego towarzysza jest zablokowana w walce", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        getCompanionState().owned.wolf = { level: 1, exp: 0, fed: 0 };
        isFighting = true;
        const fighting = activateCompanion("wolf");
        isFighting = false;
        const resting = activateCompanion("wolf");
        return { fighting, resting, active: getCompanionState().activeId };
    }, GIVE("fox", 1));
    assert.equal(r.fighting.ok, false);
    assert.equal(r.resting.ok, true);
    assert.equal(r.active, "wolf");
    await g.close();
});

test("bonusy: Lis zwiększa szansę rzadkich spotkań, Smoczek szansę na klucz", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        const none = {
            luck: getEncounterLuckMultiplier(),
            key: getGoblinHideoutKeyDropChance(1),
            rareLoot: getRareLootMultiplier()
        };
        eval(code.fox);
        const fox = getEncounterLuckMultiplier();
        eval(code.dragon);
        const dragon = getGoblinHideoutKeyDropChance(1);
        const dragonCapped = getGoblinHideoutKeyDropChance(99);
        eval(code.bear);
        return { none, fox, dragon, dragonCapped, bear: getRareLootMultiplier() };
    }, { fox: GIVE("fox", 10), dragon: GIVE("dragon", 10), bear: GIVE("bear", 10) });
    assert.equal(r.none.luck, 1);
    assert.equal(r.none.key, 5);
    assert.equal(r.none.rareLoot, 2);
    assert.equal(r.fox, 1.5);
    assert.equal(r.dragon, 7.5);
    assert.equal(r.dragonCapped, 75);
    assert.equal(r.bear, 3);
    await g.close();
});

test("Lis: złoty potwór pojawia się częściej (szansa × mnożnik)", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        const trials = 4000;
        let hits = 0;
        const run = () => {
            hits = 0;
            for (let i = 0; i < trials; i++) {
                spawnEnemy();
                if (enemy.encounterType === "rare") { hits++; }
            }
            return hits;
        };
        player.isBossFight = false;
        const without = run();
        eval(code);
        const withFox = run();
        return { without, withFox };
    }, GIVE("fox", 10));
    assert.ok(r.withFox > r.without, JSON.stringify(r));
    await g.close();
});

test("Wydra: przynęta nie jest zużywana, gdy bonus zadziała", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        const area = fishingAreas[0];
        const baitId = "worm_bait";
        player.fishing.activeBaitId = baitId;
        addItemToInventory(baitId, 5);
        Math.random = () => 0.1; // 10 < 30 → oszczędza
        completeFishingCycle(area);
        const saved = getInventoryItemQuantity(baitId);
        Math.random = () => 0.9; // 90 ≥ 30 → zużywa
        completeFishingCycle(area);
        const used = getInventoryItemQuantity(baitId);
        return { saved, used };
    }, GIVE("otter", 10));
    assert.equal(r.saved, 5);
    assert.equal(r.used, 4);
    await g.close();
});

test("Wilk leczy poza walką, ale nie w walce, na zero HP ani przy pełnym zdrowiu", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        const max = getDerivedStats().maxHp;
        player.hp = 1;
        isFighting = true;
        const inFight = applyCompanionRestingRegen(1);
        isFighting = false;
        const resting = applyCompanionRestingRegen(1);
        player.hp = 0;
        const dead = applyCompanionRestingRegen(1);
        player.hp = max;
        const full = applyCompanionRestingRegen(1);
        return { inFight, resting, dead, full, expected: Math.max(1, Math.round(max * 0.006)) };
    }, GIVE("wolf", 10));
    assert.equal(r.inFight, 0);
    assert.equal(r.resting, r.expected);
    assert.equal(r.dead, 0);
    assert.equal(r.full, 0);
    await g.close();
});

test("Sowa: raport offline dostaje premię do złota i EXP-a", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        const before = { gold: player.gold, level: player.level, totalExperience: getOfflineTotalExperience() };
        player.gold += 1000;
        player.exp += 200;
        const section = applyCompanionOfflineBonus(before, "combat", 3600000);
        return { section, goldGain: player.gold - before.gold };
    }, GIVE("owl", 10));
    assert.equal(r.goldGain, 1100);
    assert.match(r.section.title, /Sowa/);
    assert.equal(r.section.stats[0].value, 100);
    assert.equal(r.section.stats[1].value, 20);
    await g.close();
});

test("bez aktywnego towarzysza offline nic się nie zmienia", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const before = { gold: player.gold, level: player.level, totalExperience: getOfflineTotalExperience() };
        player.gold += 1000;
        return { section: applyCompanionOfflineBonus(before, "combat", 3600000), gold: player.gold - before.gold };
    });
    assert.equal(r.section, null);
    assert.equal(r.gold, 1000);
    await g.close();
});

test("zapis: towarzysze trafiają do zapisu, a zepsute dane są naprawiane", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        getCompanionState().eggs.push({ tier: "rare", kills: 12 });
        saveGame();
        const saved = JSON.parse(localStorage.getItem("idler_save")).player.companions;
        player.companions = { owned: { fox: { level: 2, exp: "7" }, wolf_nieznany: {} }, activeId: "x", eggs: "śmieci" };
        const fixed = getCompanionState();
        return { saved, fixed: JSON.parse(JSON.stringify(fixed)) };
    }, GIVE("fox", 2));
    assert.equal(r.saved.activeId, "fox");
    assert.equal(r.saved.eggs[0].kills, 12);
    assert.deepEqual(r.fixed, { owned: { fox: { level: 2, exp: 7, fed: 0, growthRemainingMs: 0 } }, activeId: null, eggs: [] });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("stary zapis bez towarzyszy wczytuje się z pustym stanem", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        delete player.companions;
        return JSON.parse(JSON.stringify(getCompanionState()));
    });
    assert.deepEqual(r, { owned: {}, activeId: null, eggs: [] });
    await g.close();
});

test("oba paski pełne → wzrost; poziom rośnie po czasie gry, nie po zmianie zegara systemowego", async () => {
    const g = await openGame();
    const before = await g.evaluate(code => {
        eval(code);
        const herbId = Object.keys(items).find(id => items[id].type === "herb");
        const unit = getFeedExp("fox", items[herbId]);
        addItemToInventory(herbId, 500);

        // najpierw sam EXP z aktywności – nic się nie dzieje
        const needExp = getExpForNextLevel(1), needFeed = getFeedForNextLevel(1);
        for (let i = 0; i < needExp + 10; i++) { onCompanionEnemyKilled(false); }
        const afterExp = { ...getCompanionState().owned.fox };

        // nakarmienie ponad potrzebę: zabiera tylko tyle, ile mieści się w pasku
        const feed = feedCompanion("fox", herbId, 500);
        const entry = { ...getCompanionState().owned.fox };
        const refused = feedCompanion("fox", herbId, 1);
        return { unit, needExp, needFeed, afterExp, feed, entry, refused, left: getInventoryItemQuantity(herbId) };
    }, GIVE("fox", 1));
    assert.deepEqual([before.afterExp.level, before.afterExp.exp, before.afterExp.growthRemainingMs], [1, before.needExp, 0]);
    assert.equal(before.feed.ok, true);
    assert.equal(before.feed.used, Math.ceil(before.needFeed / before.unit));
    assert.equal(before.left, 500 - before.feed.used);
    assert.equal(before.entry.level, 1, "poziom jeszcze się nie zmienił");
    assert.equal(before.entry.growthRemainingMs, 3600 * 1000, "licznik wzrostu: godzina");
    assert.equal(before.refused.ok, false);
    assert.match(before.refused.reason, /rośnie/);

    // Przestawienie zegara systemowego o rok do przodu nie skraca wzrostu.
    await g.evaluate(() => {
        const realNow = Date.now;
        window.__shiftedNow = () => realNow() + 365 * 24 * 3600 * 1000;
        Date.now = window.__shiftedNow;
        tickCompanionGrowth();
    });
    await g.page.clock.runFor(2000);
    const afterShift = await g.evaluate(() => ({ ...getCompanionState().owned.fox }));
    assert.equal(afterShift.level, 1);
    assert.ok(afterShift.growthRemainingMs > 3500 * 1000, "licznik zmalał tylko o czas gry: " + afterShift.growthRemainingMs);

    // Licznik maleje o czas gry (tiki co sekundę, zegar monotoniczny): ustawiamy go blisko końca.
    await g.evaluate(() => { getCompanionState().owned.fox.growthRemainingMs = 5000; });
    await g.page.clock.runFor(3000);
    const mid = await g.evaluate(() => ({ ...getCompanionState().owned.fox }));
    assert.equal(mid.level, 1);
    assert.ok(mid.growthRemainingMs > 1000 && mid.growthRemainingMs <= 3000, "licznik: " + mid.growthRemainingMs);
    await g.page.clock.runFor(4000);
    const after = await g.evaluate(() => ({ ...getCompanionState().owned.fox }));
    assert.deepEqual(after, { level: 2, exp: 0, fed: 0, growthRemainingMs: 0 });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("ekran pokazuje odliczanie wzrostu z licznika", async () => {
    const g = await openGame();
    const text = await g.evaluate(() => {
        const state = getCompanionState();
        state.owned.fox = { level: 3, exp: 450, fed: 300, growthRemainingMs: 2 * 3600 * 1000 };
        state.activeId = "fox";
        showScreen("screen-companions");
        const first = document.querySelector(".companion-growth").textContent;
        state.owned.fox.growthRemainingMs = 90 * 60 * 1000;
        updateCompanionTimers();
        return { first, second: document.querySelector(".companion-growth").textContent };
    });
    assert.match(text.first, /Rośnie: poziom 4 za 2 godz\./);
    assert.match(text.second, /1 godz\. 30 min/);
    await g.close();
});

test("syty/rosnący towarzysz odmawia kolejnego karmienia i nic nie zabiera", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        const herbId = Object.keys(items).find(id => items[id].type === "herb");
        addItemToInventory(herbId, 500);
        feedCompanion("fox", herbId, 500); // pasek pokarmu pełny, brak EXP-a
        const left = getInventoryItemQuantity(herbId);
        const again = feedCompanion("fox", herbId, 1);
        return { again, same: getInventoryItemQuantity(herbId) === left, level: getCompanionState().owned.fox.level };
    }, GIVE("fox", 1));
    assert.equal(r.again.ok, false);
    assert.match(r.again.reason, /syty/);
    assert.equal(r.same, true);
    assert.equal(r.level, 1, "samo karmienie nie daje awansu");
    await g.close();
});

test("offline: wzrost trwa o całą nieobecność, także bez żadnych innych nagród", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        const state = getCompanionState();
        state.owned.fox = { level: 3, exp: 450, fed: 300, growthRemainingMs: 5 * 3600 * 1000 };
        state.owned.owl = { level: 1, exp: 150, fed: 100, growthRemainingMs: 3600 * 1000 };
        simulateOfflineProgress(2 * 3600, null);
        return JSON.parse(JSON.stringify(state.owned));
    }, GIVE("fox", 3));
    assert.equal(r.fox.growthRemainingMs, 3 * 3600 * 1000);
    assert.equal(r.fox.level, 3);
    assert.equal(r.owl.level, 2, "owl dokończyła wzrost");
    assert.equal(r.owl.growthRemainingMs, 0);
    await g.close();
});

test("offline: walka daje aktywnemu EXP, wykluwa jajo i pokazuje wiersze w raporcie", async () => {
    const g = await openGame({ seed: 7 });
    const r = await g.evaluate(code => {
        eval(code);
        const state = getCompanionState();
        addEgg(state, "common");
        state.eggs[0].kills = COMPANION_RULES.eggHatchKills - 20; // dobijają je offline-owe zabójstwa
        player.level = 10;
        player.hp = getDerivedStats().maxHp;
        startFight();
        const summary = simulateOfflineProgress(2 * 3600, "combat");
        const section = summary && summary.sections.find(x => /Towarzysz/.test(x.title));
        return {
            exp: state.owned.fox.exp,
            level: state.owned.fox.level,
            eggs: state.eggs.length,
            owned: Object.keys(state.owned).sort(),
            labels: section ? section.stats.map(x => x.label) : null
        };
    }, GIVE("fox", 1));
    assert.ok(r.exp > 0, "EXP z offline-owych zabójstw");
    assert.equal(r.eggs, 0, "jajo wykluło się od offline-owych zabójstw");
    assert.ok(r.owned.length >= 1);
    assert.ok(r.labels && r.labels.some(x => /EXP towarzysza/.test(x)), JSON.stringify(r.labels));
    assert.ok(r.labels.some(x => /Wykluł się/.test(x)));
    await g.close();
});

test("offline: cykle zawodów, bossowie i skrzynie zgłoszone przez moduły dają EXP i jaja", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        Math.random = () => 0; // każdy rzut na jajo trafia
        beginOfflineCompanionStats();
        recordOfflineCompanionStats({ cycles: 10, bossKills: 2, chests: 1 });
        const stats = applyCompanionOfflineProgress(0);
        const state = getCompanionState();
        return { stats, exp: state.owned.fox.exp, eggs: state.eggs.length };
    }, GIVE("fox", 1));
    assert.equal(r.exp, 10 * 2 + 2 * 10);
    assert.equal(r.eggs, 3, "2 bossy + 1 skrzynia");
    assert.ok(r.stats.some(x => x.label === "Znalezione jaja" && x.value === 3));
    await g.close();
});

test("offline: Wydra oszczędza przynęty podczas łowienia", async () => {
    const consumed = async level => {
        const g = await openGame({ seed: 3 });
        const used = await g.evaluate(({ code, withOtter }) => {
            if (withOtter) { eval(code); }
            const area = fishingAreas[0];
            ensureFishingState();
            player.fishing.isFishing = true;
            player.fishing.activeAreaId = area.id;
            player.fishing.selectedBaitId = "worm_bait";
            player.fishing.cycleStartedAt = Date.now();
            player.fishing.cycleDurationMs = area.durationSeconds * 1000;
            addItemToInventory("worm_bait", 5000);
            simulateOfflineProgress(3600, "fishing");
            return 5000 - getInventoryItemQuantity("worm_bait");
        }, { code: GIVE("otter", 10), withOtter: level > 0 });
        await g.close();
        return used;
    };
    const without = await consumed(0);
    const withOtter = await consumed(10);
    assert.ok(without > 100, "bez Wydry zużywa przynęty: " + without);
    assert.ok(withOtter < without * 0.8, "z Wydrą zużywa mniej: " + withOtter + " vs " + without);
    assert.ok(withOtter > without * 0.6);
});
