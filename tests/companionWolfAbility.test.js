const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(async () => { await closeBrowser(); });

const GIVE = (level, active = true) => `(() => {
    const state = getCompanionState();
    state.owned.wolf = createOwnedEntry();
    state.owned.wolf.level = ${level};
    state.activeId = ${active ? '"wolf"' : "null"};
    player.companionAbilities = {};
})()`;

test("Wilk: pasywny bonus obrażeń rośnie do +5% na poz. 10, regeneracja HP zniknęła z bonusów bazowych", async () => {
    const g = await openGame({ seed: 1 });
    const l1 = await g.evaluate((code) => { eval(code); return getCompanionBonus("damageDealt"); }, GIVE(1));
    const r = await g.evaluate((code) => {
        eval(code);
        return { l10: getCompanionBonus("damageDealt"), regen: getCompanionBonus("hpRegen"), def: getCompanionDefinition("wolf").bonuses };
    }, GIVE(10));
    assert.equal(l1, 0.5);
    assert.equal(r.l10, 5);
    assert.equal(r.regen, 0);
    assert.deepEqual(r.def, { damageDealt: 5 });
    await g.close();
});

test("Wilk: parametry zdolności na poz. 1/5/10 i HP po uratowaniu", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        const maxHp = 1000;
        return [1, 4, 5, 9, 10].map(l => {
            const t = getCompanionAbilityTier("wolf", l);
            return [t.chance, getWolfRescueHp(t, maxHp), t.cooldownSeconds];
        });
    });
    assert.deepEqual(r, [[5, 1, 300], [5, 1, 300], [10, 100, 300], [10, 100, 300], [15, 200, 300]]);
    await g.close();
});

test("Wilk: udana aktywacja ustawia HP i 5-minutowy cooldown, nie zużywa mikstur", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        player.gold = 1e6;
        buyItemQuantity("health_potion", 360, 3);
        const potionsBefore = getInventoryItemQuantity("health_potion");
        const maxHp = getDerivedStats().maxHp;
        const realRandom = Math.random;
        Math.random = () => 0;
        player.hp = 0;
        const t0 = Date.now();
        const result = tryTriggerWolfSurvival();
        Math.random = realRandom;
        return { result, hp: player.hp, expected: Math.round(maxHp * 0.2), potionsBefore, potionsAfter: getInventoryItemQuantity("health_potion"), cooldownMs: getWolfCooldownUntil() - t0 };
    }, GIVE(10));
    assert.equal(r.result.triggered, true);
    assert.equal(r.hp, r.expected);
    assert.equal(r.potionsBefore, r.potionsAfter);
    assert.ok(Math.abs(r.cooldownMs - 300000) < 2000);
    await g.close();
});

test("Wilk: nieudana aktywacja = zwykła śmierć, brak cooldownu; cooldown blokuje kolejną próbę", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const realRandom = Math.random;
        Math.random = () => 0.99;
        player.hp = 0;
        const failed = tryTriggerWolfSurvival();
        const hpAfterFail = player.hp;
        const cooldownAfterFail = getWolfCooldownUntil();
        Math.random = () => 0;
        const first = tryTriggerWolfSurvival();
        player.hp = 0;
        const second = tryTriggerWolfSurvival();
        Math.random = realRandom;
        return { failed, hpAfterFail, cooldownAfterFail, first, hpAfterBlocked: player.hp, second };
    }, GIVE(1));
    assert.equal(r.failed.triggered, false);
    assert.equal(r.hpAfterFail, 0);
    assert.equal(r.cooldownAfterFail, 0);
    assert.equal(r.first.triggered, true);
    assert.equal(r.first.hp, 1);
    assert.equal(r.second.triggered, false, "cooldown");
    assert.equal(r.hpAfterBlocked, 0);
    await g.close();
});

test("Wilk: cooldown przeżywa zapis/wczytanie, zmianę towarzysza i nie daje darmowej aktywacji po powrocie", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const realRandom = Math.random;
        Math.random = () => 0;
        player.hp = 0;
        tryTriggerWolfSurvival();
        const until = getWolfCooldownUntil();
        saveGame();
        player.companionAbilities = {};
        loadGame();
        const afterLoad = getWolfCooldownUntil();
        // Zmiana aktywnego towarzysza nie zeruje cooldownu, a nieaktywny Wilk nie ratuje.
        getCompanionState().activeId = null;
        player.hp = 0;
        const inactive = tryTriggerWolfSurvival();
        const stillCooling = getWolfCooldownUntil();
        getCompanionState().activeId = "wolf";
        player.hp = 0;
        const reselected = tryTriggerWolfSurvival();
        Math.random = realRandom;
        return { until, afterLoad, inactive: inactive.triggered, stillCooling, reselected: reselected.triggered };
    }, GIVE(10));
    assert.equal(r.afterLoad, r.until);
    assert.equal(r.inactive, false);
    assert.equal(r.stillCooling, r.until);
    assert.equal(r.reselected, false);
    await g.close();
});

test("Wilk: starszy zapis bez danych Wilka działa (cooldown 0)", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        delete player.companionAbilities;
        const a = getWolfCooldownUntil();
        player.companionAbilities = { fox: { trail: 3 } };
        const b = getWolfCooldownUntil();
        return { a, b, fox: player.companionAbilities.fox.trail };
    }, GIVE(5));
    assert.deepEqual(r, { a: 0, b: 0, fox: 3 });
    await g.close();
});

test("Wilk: walka online – śmiertelny cios jest uratowany, a przy cooldownie gracz ginie normalnie", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        enterLocation("forest"); startFight();
        const realRandom = Math.random;
        Math.random = () => 0.99;
        const orig = window.tryTriggerWolfSurvival;
        window.tryTriggerWolfSurvival = () => { const r = Math.random; Math.random = () => 0; try { return orig(); } finally { Math.random = r; } };
        const kill = () => { player.hp = 1; enemy.attack = 1e7; enemy.hp = enemy.maxHp; enemyAttackPlayer(); };
        kill();
        const saved = { hp: player.hp, respawning: isRespawning, cooldown: getWolfCooldownRemainingMs() > 0 };
        kill();
        const second = { hp: player.hp, respawning: isRespawning };
        window.tryTriggerWolfSurvival = orig;
        Math.random = realRandom;
        return { saved, second };
    }, GIVE(10));
    assert.ok(r.saved.hp > 1);
    assert.equal(r.saved.respawning, false);
    assert.equal(r.saved.cooldown, true);
    assert.equal(r.second.respawning, true);
    await g.close();
});

test("Wilk: nie uruchamia się, gdy zdolność ratunkowa klasy już uratowała gracza", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        enterLocation("forest"); startFight();
        const realRandom = Math.random;
        Math.random = () => 0.99;
        const origWolf = window.tryTriggerWolfSurvival;
        window.tryTriggerWolfSurvival = () => { const r = Math.random; Math.random = () => 0; try { return origWolf(); } finally { Math.random = r; } };
        const original = window.tryTriggerWarriorSecondWind;
        window.tryTriggerWarriorSecondWind = () => { player.hp = 500; return 500; };
        player.hp = 1; enemy.attack = 1e7; enemy.hp = enemy.maxHp;
        enemyAttackPlayer();
        window.tryTriggerWarriorSecondWind = original;
        window.tryTriggerWolfSurvival = origWolf;
        Math.random = realRandom;
        return { hp: player.hp, cooldown: getWolfCooldownUntil() };
    }, GIVE(10));
    assert.equal(r.hp, 500);
    assert.equal(r.cooldown, 0);
    await g.close();
});

test("Wilk: offline – uratowanie zamiast śmierci, cooldown 5 min i następna śmierć po cooldownie", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const params = (wolf, consume) => ({
            durationMilliseconds: 3600000, averageDamagePerSecond: 100, maximumHp: 1000,
            firstLifeEffectiveHp: 1000, fullLifeEffectiveHp: 1000, respawnSeconds: 10,
            savedAt: 1000000, consumePotions: consume, wolfRescue: wolf
        });
        player.autoHealing.selectedPotionId = null;
        const without = simulateOfflineHealingPotions(params(null, false));
        const wolf = { chance: 100, healHp: 200, cooldownSeconds: 300, readyAtSeconds: 0 };
        const preview = simulateOfflineHealingPotions(params(wolf, false));
        const cooldownAfterPreview = getWolfCooldownUntil();
        const real = simulateOfflineHealingPotions(params(wolf, true));
        return { without: without.deathCount, preview: preview.deathCount, cooldownAfterPreview, real: real.deathCount, cooldownUntil: getWolfCooldownUntil() };
    }, GIVE(10));
    assert.ok(r.without > r.preview, "uratowania zmniejszają liczbę śmierci (" + r.without + " vs " + r.preview + ")");
    assert.equal(r.cooldownAfterPreview, 0, "podgląd nie zmienia stanu gry");
    assert.ok(r.cooldownUntil > 1000000, "zapisany cooldown");
    // Ratunek nie może zdarzać się częściej niż raz na 300 s: w godzinie najwyżej 12.
    assert.ok(r.without - r.real <= 12 + 1);
    await g.close();
});

test("Wilk: offline – cooldown z przed zamknięcia gry blokuje uratowanie", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const savedAt = 1000000;
        const params = (readyAt) => ({
            durationMilliseconds: 15000, averageDamagePerSecond: 100, maximumHp: 1000,
            firstLifeEffectiveHp: 1000, fullLifeEffectiveHp: 1000, respawnSeconds: 10, savedAt,
            consumePotions: false, wolfRescue: { chance: 100, healHp: 600, cooldownSeconds: 300, readyAtSeconds: readyAt }
        });
        player.autoHealing.selectedPotionId = null;
        return { ready: simulateOfflineHealingPotions(params(0)).deathCount, blocked: simulateOfflineHealingPotions(params(9999)).deathCount };
    }, GIVE(10));
    assert.ok(r.blocked > r.ready);
    await g.close();
});

test("Wilk: podgląd zarobków (calculateOfflineCombatDamage bez zużywania) nie zmienia cooldownu ani mikstur", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        player.gold = 1e6;
        buyItemQuantity("health_potion", 360, 5);
        enterLocation("forest");
        const now = Date.now();
        const before = { potions: getInventoryItemQuantity("health_potion"), cooldown: getWolfCooldownUntil() };
        calculateOfflineCombatDamage(now - 3600000, now, false);
        return { before, after: { potions: getInventoryItemQuantity("health_potion"), cooldown: getWolfCooldownUntil() } };
    }, GIVE(10));
    assert.deepEqual(r.after, r.before);
    await g.close();
});

test("Wilk: karta pokazuje zdolność, poziomy i status cooldownu", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        showScreen("screen-companions");
        Object.keys(getCompanionState().owned).forEach(id => companionDetailOpenIds.add(id));
        const modal = document.getElementById("companion-talent-modal");
        if (modal) { modal.remove(); }
        renderCompanionsScreen();
        const ready = document.querySelector(".companion-wolf-status")?.textContent;
        setWolfCooldownUntil(Date.now() + 125000);
        updateCompanionTimers();
        return { text: document.querySelector(".companion-ability")?.textContent || "", ready, cooling: document.querySelector(".companion-wolf-status")?.textContent };
    }, GIVE(5));
    assert.match(r.text, /Instynkt przetrwania/);
    assert.match(r.text, /szansa 15%/);
    assert.match(r.text, /20% maks\. HP/);
    assert.match(r.ready, /gotowy/);
    assert.match(r.cooling, /cooldown 2:0[45]/);
    await g.close();
});
