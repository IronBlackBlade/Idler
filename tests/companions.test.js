const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

/* Daje graczowi towarzysza na danym poziomie i robi z niego aktywnego. */
const GIVE = (id, level) => `(() => {
    const state = getCompanionState();
    state.owned["${id}"] = { level: ${level}, exp: 0, talents: {}, moodMs: 0 };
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

test("Feniks leczy poza walką, ale nie w walce, na zero HP ani przy pełnym zdrowiu", async () => {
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
        return { inFight, resting, dead, full, expected: Math.max(1, Math.round(max * 0.003)) };
    }, GIVE("phoenix", 10));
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

test("stary zapis bez towarzyszy wczytuje się z pustym stanem", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        delete player.companions;
        return JSON.parse(JSON.stringify(getCompanionState()));
    });
    assert.deepEqual(r, { owned: {}, activeId: null, eggs: [] });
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

test("zabicie wroga daje Bond EXP aktywnemu, awansuje od razu i wykluwa jajo po komplecie zabójstw", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const state = getCompanionState();
        state.owned.fox = { level: 1, exp: 0, talents: {}, moodMs: 0 };
        state.activeId = "fox";
        addEgg(state, "common");
        const hatch = COMPANION_RULES.eggHatchKills;
        const need = getExpForNextLevel(1);
        for (let i = 0; i < need - 1; i++) { onCompanionEnemyKilled(false); }
        const justBelow = { level: state.owned.fox.level, exp: state.owned.fox.exp };
        onCompanionEnemyKilled(false);
        const afterLevelUp = { level: state.owned.fox.level, exp: state.owned.fox.exp };
        for (let i = 0; i < hatch - need - 1; i++) { onCompanionEnemyKilled(false); }
        const kills = state.eggs[0].kills;
        Math.random = () => 0.5;
        onCompanionEnemyKilled(true);
        return { need, justBelow, afterLevelUp, kills, hatch, eggs: state.eggs.length, owned: Object.keys(state.owned).length };
    });
    assert.deepEqual(r.justBelow, { level: 1, exp: r.need - 1 });
    assert.deepEqual(r.afterLevelUp, { level: 2, exp: 0 });
    assert.equal(r.kills, r.hatch - 1);
    assert.equal(r.eggs, 0);
    assert.equal(r.owned, 2, "wykluł się nowy towarzysz");
    await g.close();
});

test("karmienie: Dobry nastrój 12 h / ulubione 18 h, limit 24 h, odmowy i brak wpływu na EXP", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        const herbId = "companion_feed_herb";   // ulubiona karma Lisa
        const foodId = "companion_feed_food";  // zwykła karma dla Lisa
        const swordId = Object.keys(items).find(id => items[id].type === "weapon");
        addItemToInventory(herbId, 5);
        addItemToInventory(foodId, 5);
        addItemToInventory(swordId, 1);
        const entry = () => getCompanionState().owned.fox;
        const noItem = feedCompanion("fox", "nie_ma", 1);
        const inedible = feedCompanion("fox", swordId, 1);
        const stranger = feedCompanion("wolf", herbId, 1);
        const favorite = feedCompanion("fox", herbId, 1);
        const afterFavorite = entry().moodMs;
        const normal = feedCompanion("fox", foodId, 1);
        const afterNormal = entry().moodMs;               // 18 + 12 = 30 → limit 24
        const full = feedCompanion("fox", foodId, 1);
        return {
            noItem, inedible, stranger, favorite, afterFavorite, normal, afterNormal, full,
            herbLeft: getInventoryItemQuantity(herbId), foodLeft: getInventoryItemQuantity(foodId),
            exp: entry().exp, level: entry().level
        };
    }, GIVE("fox", 1));
    const H = 3600 * 1000;
    assert.equal(r.noItem.ok, false);
    assert.equal(r.inedible.ok, false);
    assert.equal(r.stranger.ok, false);
    assert.equal(r.favorite.ok, true);
    assert.equal(r.afterFavorite, 18 * H);
    assert.equal(r.normal.ok, true);
    assert.equal(r.afterNormal, 24 * H, "limit 24 h");
    assert.equal(r.normal.addedMs, 6 * H);
    assert.equal(r.full.ok, false);
    assert.equal(r.herbLeft, 4);
    assert.equal(r.foodLeft, 4, "przy pełnym limicie nic się nie zabiera");
    assert.equal(r.exp, 0, "karmienie nie daje Bond EXP-a");
    assert.equal(r.level, 1);
    await g.close();
});

test("karmienie: tylko aktywny towarzysz, ilość ograniczona do limitu 24 h", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        const state = getCompanionState();
        state.owned.wolf = { level: 1, exp: 0, talents: {}, moodMs: 0 };
        const foodId = "companion_feed_food";   // ulubiona karma Wilka
        addItemToInventory(foodId, 10);
        const inactive = feedCompanion("wolf", foodId, 1);
        const ok = feedCompanion("fox", foodId, 10);                                // zwykłe dla Lisa: 12 h/szt.
        return { inactive, ok, left: getInventoryItemQuantity(foodId), mood: state.owned.fox.moodMs, wolfMood: state.owned.wolf.moodMs };
    }, GIVE("fox", 1));
    assert.equal(r.inactive.ok, false);
    assert.equal(r.ok.used, 2);
    assert.equal(r.left, 8);
    assert.equal(r.mood, 24 * 3600 * 1000);
    assert.equal(r.wolfMood, 0);
    await g.close();
});

test("Dobry nastrój: +25% dla aktywnego, czas maleje z zegarem gry (nie z datą systemową) i wygasa", async () => {
    const g = await openGame();
    const base = await g.evaluate(code => {
        eval(code);
        const entry = getCompanionState().owned.fox;
        const without = getCompanionBonus("encounterLuck");
        entry.moodMs = 5000;
        const withMood = getCompanionBonus("encounterLuck");
        state_ = getCompanionState();
        // przestawiony zegar systemowy nie skraca nastroju
        const realNow = Date.now;
        Date.now = () => realNow() + 365 * 24 * 3600 * 1000;
        tickCompanionMood();
        return { without, withMood };
    }, GIVE("fox", 10));
    assert.equal(base.without, 50);
    assert.equal(base.withMood, 62.5);
    await g.page.clock.runFor(2000);
    const mid = await g.evaluate(() => getCompanionState().owned.fox.moodMs);
    assert.ok(mid > 2000 && mid <= 4500, "po ok. 2 s: " + mid);
    await g.page.clock.runFor(6000);
    const end = await g.evaluate(() => ({ mood: getCompanionState().owned.fox.moodMs, bonus: getCompanionBonus("encounterLuck") }));
    assert.equal(end.mood, 0);
    assert.equal(end.bonus, 50);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("+25% działa tylko na aktywnego towarzysza (nieaktywny z nastrojem nic nie daje)", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        const state = getCompanionState();
        state.owned.wolf = { level: 10, exp: 0, talents: {}, moodMs: 3600000 };
        const wolfRegenWhileFoxActive = getCompanionBonus("damageDealt");
        const foxLuck = getCompanionBonus("encounterLuck");
        state.activeId = "wolf";
        const wolfRegen = getCompanionBonus("damageDealt");
        const foxLuckAfter = getCompanionBonus("encounterLuck");
        return { wolfRegenWhileFoxActive, foxLuck, wolfRegen, foxLuckAfter };
    }, GIVE("fox", 10));
    assert.equal(r.wolfRegenWhileFoxActive, 0);
    assert.equal(r.foxLuck, 50);
    assert.ok(Math.abs(r.wolfRegen - 5 * 1.25) < 1e-9);
    assert.equal(r.foxLuckAfter, 0);
    await g.close();
});

test("ekran: poziom, pasek więzi, bonus, nastrój z czasem, talenty, następny próg i ulubione jedzenie", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const state = getCompanionState();
        state.owned.fox = { level: 4, exp: 300, talents: { 3: getCompanionTalentOptions("fox", 3)[0].id }, moodMs: 2 * 3600 * 1000 };
        state.activeId = "fox";
        companionDetailOpenIds.add("fox");
        showScreen("screen-companions");
        const card = document.querySelector(".companion-card.is-active");
        const first = card.textContent;
        state.owned.fox.moodMs = 90 * 60 * 1000;
        updateCompanionTimers();
        return {
            first, second: card.querySelector(".companion-mood-timer").textContent,
            bar: !!card.querySelector(".companion-exp-bar"),
            chips: card.querySelectorAll(".companion-talent-chip").length,
            modal: !!document.getElementById("companion-talent-modal")
        };
    });
    assert.match(r.first, /Lis — poz\. 4\/10/);
    assert.match(r.first, /Więź \(EXP\): 300 \//);
    assert.match(r.first, /Szczęście do rzadkich spotkań: \+/);
    assert.match(r.first, /Dobry nastrój \+25% · zostało 2 godz\./);
    assert.match(r.first, /Następny talent: poziom 6/);
    assert.match(r.first, /Ulubiona: karma ziołowa/);
    assert.match(r.second, /1 godz\. 30 min/);
    assert.equal(r.bar, true);
    assert.equal(r.chips, 3);
    assert.equal(r.modal, false, "bez niewybranego talentu modal się nie otwiera");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("modal talentów: otwiera go gracz, wybór jest trwały, reset darmowy poza walką", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const state = getCompanionState();
        state.owned.fox = { level: 3, exp: 0, talents: {}, moodMs: 0 };
        state.activeId = "fox";
        showScreen("screen-companions");
        const autoOpened = !!document.getElementById("companion-talent-modal");
        openCompanionTalentModal("fox");
        const modal = document.getElementById("companion-talent-modal");
        const opened = !!modal;
        const options = modal ? [...modal.querySelectorAll(".companion-talent-option")] : [];
        const enabled = options.filter(b => !b.disabled).length;
        options[1].click();
        const chosen = state.owned.fox.talents[3];
        const expected = getCompanionTalentOptions("fox", 3)[1].id;
        const afterPick = [...document.querySelectorAll("#companion-talent-modal .companion-talent-option")].filter(b => !b.disabled).length;
        renderCompanionsScreen();
        const persists = !!document.getElementById("companion-talent-modal");
        isFighting = true;
        const blocked = resetCompanionTalentsFree("fox");
        isFighting = false;
        const stillChosen = state.owned.fox.talents[3] === expected;
        const reset = resetCompanionTalentsFree("fox");
        return { autoOpened, opened, total: options.length, enabled, chosen, expected, afterPick, persists, blocked, stillChosen, reset, after: JSON.stringify(state.owned.fox.talents) };
    });
    assert.equal(r.autoOpened, false, "okno nie wyskakuje samo");
    assert.equal(r.opened, true);
    assert.equal(r.total, 6);
    assert.equal(r.enabled, 2, "tylko próg 3 jest dostępny");
    assert.equal(r.chosen, r.expected);
    assert.equal(r.afterPick, 0);
    assert.equal(r.blocked.ok, false);
    assert.equal(r.stillChosen, true);
    assert.equal(r.reset.ok, true);
    assert.equal(r.after, "{}");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("karta towarzysza na telefonie nie jest przeładowana tekstem", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(() => {
        const state = getCompanionState();
        COMPANIONS.slice(0, 4).forEach(def => { state.owned[def.id] = { level: 9, exp: 100, talents: {}, moodMs: 3600000 }; });
        state.activeId = "fox";
        showScreen("screen-companions");
        const modal = document.getElementById("companion-talent-modal");
        if (modal) { modal.remove(); }
        const cards = [...document.querySelectorAll(".companion-card:not(.is-locked)")];
        return {
            inactiveHeights: cards.filter(c => !c.classList.contains("is-active")).map(c => c.getBoundingClientRect().height),
            overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
            minFont: Math.min(...[...document.querySelectorAll(".companion-card *")].filter(e => e.textContent.trim() && !e.children.length).map(e => parseFloat(getComputedStyle(e).fontSize)))
        };
    });
    r.inactiveHeights.forEach(h => assert.ok(h < 300, "zwinięta karta: " + h));
    assert.equal(r.overflow, false);
    assert.ok(r.minFont >= 10, "czcionka " + r.minFont);
    await g.close();
});

test("talenty zmieniają działanie: Lis (łupy), Wilk (obrażenia vs boss), Smoczek (złoto z bossa), Niedźwiedź i Wydra", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const state = getCompanionState();
        const set = (id, level, talentId) => {
            state.owned[id] = { level, exp: 0, talents: talentId ? { [level >= 9 ? 9 : 3]: talentId } : {}, moodMs: 0 };
            state.activeId = id;
        };
        const opt = (id, tier, idx) => getCompanionTalentOptions(id, tier)[idx].id;
        const out = {};
        set("fox", 10, null); out.foxBase = getCompanionBonus("rareLoot");
        state.owned.fox.talents = { 3: opt("fox", 3, 1) }; out.foxLoot = getCompanionBonus("rareLoot");
        state.owned.wolf = { level: 10, exp: 0, talents: { 3: opt("wolf", 3, 1) }, moodMs: 0 }; state.activeId = "wolf";
        out.wolfBoss = getCompanionBonus("bossDamage");
        state.owned.dragon = { level: 10, exp: 0, talents: { 3: opt("dragon", 3, 1) }, moodMs: 0 }; state.activeId = "dragon";
        out.dragonGold = getCompanionBonus("bossGold");
        const gainFor = encounterType => {
            const before = player.gold;
            rollLoot({ gold: 1000, loot: [], encounterType });
            return player.gold - before;
        };
        gainFor("dungeon_boss"); // rozgrzewka: pierwszy rzut może dać jednorazowe nagrody
        const withTalent = gainFor("dungeon_boss");
        state.owned.dragon.talents = {};
        const withoutTalent = gainFor("dungeon_boss");
        out.bossGoldGain = withTalent - withoutTalent;
        state.owned.dragon.talents = { 3: opt("dragon", 3, 1) };
        const normalWith = gainFor("dungeon");
        state.owned.dragon.talents = {};
        out.normalGoldGain = normalWith - gainFor("dungeon");
        state.owned.bear = { level: 10, exp: 0, talents: { 3: opt("bear", 3, 1) }, moodMs: 0 }; state.activeId = "bear";
        out.bearExtra = getCompanionBonus("gatherExtra");
        state.owned.otter = { level: 10, exp: 0, talents: { 3: opt("otter", 3, 1) }, moodMs: 0 }; state.activeId = "otter";
        out.treasure = getCompanionFishTreasureChance(2);
        return out;
    });
    assert.equal(r.foxBase, 0, "Lis bazowo nie ma bonusu łupu – dopiero talent go specjalizuje");
    assert.equal(r.foxLoot, 5);
    assert.equal(r.wolfBoss, 3);
    assert.equal(r.dragonGold, 5);
    assert.equal(r.bossGoldGain, 50);
    assert.equal(r.normalGoldGain, 0);
    assert.equal(r.bearExtra, 3);
    assert.ok(Math.abs(r.treasure - 2 * 1.15) < 1e-9);
    await g.close();
});

test("Wilk z talentem zwiększa obrażenia tylko przeciw bossom i elitom", async () => {
    const g = await openGame({ seed: 5 });
    const r = await g.evaluate(code => {
        eval(code);
        const state = getCompanionState();
        state.owned.fox = undefined; delete state.owned.fox;
        state.owned.wolf = { level: 10, exp: 0, talents: { 3: getCompanionTalentOptions("wolf", 3)[1].id }, moodMs: 0 };
        state.activeId = "wolf";
        Math.random = () => 0.9; // bez krytyków
        getAttack = () => 1000;
        enemy.encounterType = "normal"; player.isBossFight = false;
        const normal = calculatePlayerDamage().damage;
        enemy.encounterType = "elite";
        const elite = calculatePlayerDamage().damage;
        player.isBossFight = true;
        const boss = calculatePlayerDamage().damage;
        return { normal, elite, boss };
    }, "0");
    assert.ok(r.elite > r.normal);
    assert.equal(r.elite, r.boss);
    await g.close();
});

test("zapis: towarzysze trafiają do zapisu bez pól starego systemu, a zepsute dane są naprawiane", async () => {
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
    assert.deepEqual(r.saved.owned.fox, { level: 2, exp: 0, talents: {}, moodMs: 0 });
    assert.deepEqual(r.fixed, { owned: { fox: { level: 2, exp: 7, talents: {}, moodMs: 0 } }, activeId: null, eggs: [] });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("migracja przy wczytaniu: stary zapis (karmienie/wzrost) zachowuje poziomy, jaja i aktywnego, bez starych pól", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const save = JSON.parse(localStorage.getItem("idler_save") || "null") || { saveVersion: 1, player: JSON.parse(JSON.stringify(player)) };
        save.player.companions = {
            owned: {
                fox: { level: 4, exp: 120, fed: 90, growthRemainingMs: 0 },
                wolf: { level: 3, exp: 2250, fed: 180, growthRemainingMs: 7200000 },
                owl: { level: 7, exp: 10, fed: 0, growthEndsAt: 123 }
            },
            activeId: "wolf",
            eggs: [{ tier: "rare", kills: 500 }, { tier: "common", kills: 3 }]
        };
        localStorage.setItem("idler_save", JSON.stringify(save));
        loadGame();
        const loaded = JSON.parse(JSON.stringify(player.companions));
        saveGame();
        const saved = JSON.parse(localStorage.getItem("idler_save")).player.companions;
        return { loaded, saved };
    });
    [r.loaded, r.saved].forEach(c => {
        assert.equal(c.owned.fox.level, 4);
        assert.equal(c.owned.wolf.level, 4, "pełny pasek + wzrost = należny poziom");
        assert.equal(c.owned.owl.level, 7);
        assert.equal(c.activeId, "wolf");
        assert.deepEqual(c.eggs, [{ tier: "rare", kills: 500 }, { tier: "common", kills: 3 }]);
        Object.values(c.owned).forEach(e => {
            assert.deepEqual(Object.keys(e).sort(), ["exp", "level", "moodMs", "talents"]);
        });
    });
    await g.close();
});

test("offline: czas nastroju mija aktywnemu, a bonus Sowy liczy się proporcjonalnie do jego trwania", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        const state = getCompanionState();
        state.owned.owl.moodMs = 3600 * 1000;          // 1 h nastroju
        state.owned.fox = { level: 1, exp: 0, talents: {}, moodMs: 5 * 3600000 };
        beginOfflineCompanionStats(2 * 3600 * 1000);
        const stats = applyCompanionOfflineProgress(2 * 3600 * 1000); // nieobecność 2 h → 50% czasu z nastrojem
        const before = { gold: player.gold, totalExperience: getOfflineTotalExperience() };
        player.gold += 1000;
        const section = applyCompanionOfflineBonus(before, "combat", 2 * 3600 * 1000, stats);
        return {
            mood: state.owned.owl.moodMs, foxMood: state.owned.fox.moodMs,
            gold: player.gold - before.gold - 1000, labels: section.stats.map(x => x.label)
        };
    }, GIVE("owl", 10));
    assert.equal(r.mood, 0);
    assert.equal(r.foxMood, 5 * 3600000, "nieaktywny nie traci czasu");
    // Sowa poz. 10: 10% × (1 + 0,25 × 0,5) = 11,25% z 1000 = 112
    assert.equal(r.gold, 112);
    assert.ok(r.labels.some(x => /Dobry nastrój/.test(x)));
    await g.close();
});

test("offline: Sowa z talentem złota dostaje większą premię do złota niż do EXP-a", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        const state = getCompanionState();
        state.owned.owl.talents = { 3: getCompanionTalentOptions("owl", 3)[0].id }; // offlineGold
        applyCompanionOfflineProgress(0);
        const before = { gold: player.gold, level: player.level, totalExperience: getOfflineTotalExperience() };
        player.gold += 1000;
        player.exp += 1000;
        const section = applyCompanionOfflineBonus(before, "combat", 3600000, []);
        return section.stats.map(x => ({ label: x.label, value: x.value }));
    }, GIVE("owl", 10));
    const gold = r.find(x => /złoto/.test(x.label)).value;
    const exp = r.find(x => /EXP/.test(x.label)).value;
    assert.equal(gold, 115);
    assert.equal(exp, 100);
    await g.close();
});

test("offline: walka daje aktywnemu Bond EXP, wykluwa jajo i pokazuje wiersze w raporcie", async () => {
    const g = await openGame({ seed: 7 });
    const r = await g.evaluate(code => {
        eval(code);
        const state = getCompanionState();
        addEgg(state, "common");
        state.eggs[0].kills = COMPANION_RULES.eggHatchKills - 20;
        player.level = 10;
        player.hp = getDerivedStats().maxHp;
        startFight();
        const summary = simulateOfflineProgress(2 * 3600, "combat");
        const section = summary && summary.sections.find(x => /Towarzysz/.test(x.title));
        const e = state.owned.fox;
        return {
            progress: e.exp + (e.level - 1) * 1000, level: e.level,
            eggs: state.eggs.length, owned: Object.keys(state.owned).length,
            labels: section ? section.stats.map(x => x.label) : null,
            fields: Object.keys(e).sort()
        };
    }, GIVE("fox", 1));
    assert.ok(r.progress > 0, "Bond EXP z offline-owych zabójstw");
    assert.equal(r.eggs, 0, "jajo wykluło się od offline-owych zabójstw");
    assert.ok(r.owned >= 1);
    assert.ok(r.labels && r.labels.some(x => /EXP więzi/.test(x)), JSON.stringify(r.labels));
    assert.ok(r.labels.some(x => /Wykluł się/.test(x)));
    assert.deepEqual(r.fields, ["exp", "level", "moodMs", "talents"]);
    await g.close();
});

test("offline: cykle zawodów dają Bond EXP i awans zgłaszany w raporcie", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        beginOfflineCompanionStats();
        recordOfflineCompanionStats({ cycles: 200 });          // 400 EXP: poz. 1 (250) → 2
        const stats = applyCompanionOfflineProgress(0);
        const e = getCompanionState().owned.fox;
        return { stats, level: e.level, exp: e.exp };
    }, GIVE("fox", 1));
    assert.equal(r.level, 2);
    assert.equal(r.exp, 150);
    assert.ok(r.stats.some(x => /awansował/.test(x.label)));
    await g.close();
});

test("karmienie: zwykłe jedzenie nie karmi, a karma z Gotowania ma receptury", async () => {
    const g = await openGame();
    const r = await g.evaluate(code => {
        eval(code);
        const plainHerb = Object.keys(items).find(id => items[id].type === "herb");
        const plainFood = Object.keys(items).find(id => items[id].type === "food");
        addItemToInventory(plainHerb, 3);
        addItemToInventory(plainFood, 3);
        const herb = feedCompanion("fox", plainHerb, 1);
        const food = feedCompanion("fox", plainFood, 1);
        const feeds = Object.values(items).filter(i => i.type === "companion_food");
        const recipesOk = feeds.every(i => {
            const recipe = cookingRecipes.find(x => x.resultItemId === i.id);
            return recipe && recipe.ingredients.every(m => items[m.itemId]);
        });
        const groups = new Set(feeds.map(i => i.companionFood));
        return { herb: herb.ok, food: food.ok, feeds: feeds.length, recipesOk, groups: [...groups].sort() };
    }, GIVE("fox", 1));
    assert.equal(r.herb, false);
    assert.equal(r.food, false);
    assert.equal(r.feeds, 5);
    assert.equal(r.recipesOk, true);
    assert.deepEqual(r.groups, ["crafting_material", "fish", "food", "herb", "processed_material"]);
    await g.close();
});

test("karma dla towarzyszy: kategoria Jedzenie, opis przeznaczenia, da się sprzedać, brak w zamówieniach tawerny", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const item = items.companion_feed_herb;
        addItemToInventory("companion_feed_herb", 2);
        const goldBefore = player.gold;
        sellItem("companion_feed_herb", 1);
        return {
            category: getInventoryItemCategory(item, "companion_feed_herb"),
            price: getFinalSellPrice(item, "companion_feed_herb"),
            goldGain: player.gold - goldBefore,
            left: getInventoryItemQuantity("companion_feed_herb"),
            inTavern: JSON.stringify(tavernOrderTemplates).includes("companion_feed")
        };
    });
    assert.equal(r.category, "food");
    assert.ok(r.price > 0, JSON.stringify(r));
    assert.ok(r.goldGain > 0, JSON.stringify(r));
    assert.equal(r.left, 1);
    assert.equal(r.inTavern, false);
    await g.close();
});

test("karmienie: bez ulubionej karmy pokazuje jej nazwę i przycisk przejścia do Gotowania", async () => {
    const g = await openGame();
    const r = await g.evaluate(async code => {
        eval(code);
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        showScreen("screen-companions");
        renderCompanionsScreen();
        await new Promise(resolve => setTimeout(resolve, 300));
        [...document.querySelectorAll("#screen-companions button")].find(b => b.textContent === "Nakarm").click();
        await new Promise(resolve => setTimeout(resolve, 200));
        const empty = document.querySelector(".companion-feed-cook-text")?.textContent;
        const ingredients = document.querySelector(".companion-feed-cook-ingredients")?.textContent;
        const button = [...document.querySelectorAll(".companion-feed-cook button")][0];
        button.click();
        await new Promise(resolve => setTimeout(resolve, 300));
        const onCooking = document.getElementById("screen-cooking")?.classList.contains("active") || getComputedStyle(document.getElementById("screen-cooking")).display !== "none";
        addItemToInventory("companion_feed_herb", 1);
        showScreen("screen-companions");
        renderCompanionsScreen();
        await new Promise(resolve => setTimeout(resolve, 300));
        const open = [...document.querySelectorAll("#screen-companions button")].find(b => b.textContent === "Nakarm" || b.textContent === "Zwiń karmienie");
        if (open.textContent === "Nakarm") open.click();
        await new Promise(resolve => setTimeout(resolve, 200));
        return { empty, ingredients, onCooking, withFavorite: document.querySelectorAll(".companion-feed-cook").length };
    }, GIVE("fox", 2));
    assert.match(r.empty, /Nie masz karmy\. Ulubiona: Karma ziołowa/);
    assert.match(r.ingredients, /Składniki: ✖ .+ 0\/3, ✖ .+ 0\/2/);
    assert.equal(r.onCooking, true);
    assert.equal(r.withFavorite, 0, "z ulubioną karmą w plecaku wiersz z odnośnikiem znika");
    await g.close();
});

test("karmienie: w wierszu karmy jest jeden przycisk Nakarm i karmi do limitu nastroju", async () => {
    const g = await openGame();
    const r = await g.evaluate(async code => {
        eval(code);
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        addItemToInventory("companion_feed_herb", 5);
        showScreen("screen-companions");
        renderCompanionsScreen();
        await new Promise(resolve => setTimeout(resolve, 300));
        [...document.querySelectorAll("#screen-companions button")].find(b => b.textContent === "Nakarm").click();
        await new Promise(resolve => setTimeout(resolve, 200));
        const row = document.querySelector(".companion-feed-row");
        const labels = [...row.querySelectorAll("button")].map(b => b.textContent);
        row.querySelector("button").click();
        await new Promise(resolve => setTimeout(resolve, 200));
        return { labels, left: getInventoryItemQuantity("companion_feed_herb") };
    }, GIVE("fox", 2));
    assert.deepEqual(r.labels, ["Nakarm"]);
    assert.ok(r.left < 5 && r.left >= 0, JSON.stringify(r));
    await g.close();
});
