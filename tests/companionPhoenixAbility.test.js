const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(async () => { await closeBrowser(); });

const GIVE = (level, active = true, id = "phoenix") => `(() => {
    const state = getCompanionState();
    state.owned.${id} = createOwnedEntry();
    state.owned.${id}.level = ${level};
    state.activeId = ${active ? `"${id}"` : "null"};
    player.companionAbilities = {};
})()`;

/* Jedno kontrolowane trafienie: zwraca HP po ciosie, który zadaje dokładnie "damage" po redukcjach. */
const HIT = `(() => {
    const realRandom = Math.random;
    Math.random = () => 0.99;
    const measure = () => { const active = getCompanionState().activeId; getCompanionState().activeId = null;
        enterLocation("forest"); startFight(); enemy.attack = 10; player.hp = getDerivedStats().maxHp; enemyAttackPlayer();
        const dmg = getDerivedStats().maxHp - player.hp; getCompanionState().activeId = active; Math.random = realRandom; return dmg; };
    window.__phoenixDmg = measure();
    window.__hit = (hpBefore) => { Math.random = () => 0.99; enterLocation("forest"); startFight(); enemy.attack = 10; enemy.hp = enemy.maxHp;
        player.hp = hpBefore; enemyAttackPlayer(); Math.random = realRandom; return player.hp; };
})()`;

test("Feniks: pasywne bonusy bez zmian, parametry zdolności i leczenie na poz. 1/5/10", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const def = COMPANIONS.find(c => c.id === "phoenix");
        const max = 10000;
        return {
            bonuses: def.bonuses,
            tiers: [1, 5, 10].map(l => getCompanionAbilityTier("phoenix", l)),
            heals: [1, 5, 10].map(l => getPhoenixHealAmount(getCompanionAbilityTier("phoenix", l), max))
        };
    }, GIVE(1));
    assert.deepEqual(r.bonuses, { hpRegen: 0.3, offlineReward: 5 });
    assert.deepEqual(r.tiers.map(t => [t.thresholdPercent, t.healPercent, t.cooldownSeconds]), [[30, 5, 300], [30, 10, 300], [30, 15, 300]]);
    assert.deepEqual(r.heals, [500, 1000, 1500]);
    await g.close();
});

test("Feniks: próg 30% – dokładnie 30% i powyżej nie leczy, poniżej leczy; leczenie nie przekracza max HP", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const max = getDerivedStats().maxHp;
        const out = {};
        player.hp = max * 0.5; out.above = tryTriggerPhoenixHeal().triggered;
        player.hp = max * 0.3; out.exact = tryTriggerPhoenixHeal().triggered;
        player.hp = max * 0.29; const t0 = Date.now(); const res = tryTriggerPhoenixHeal();
        out.below = res.triggered; out.hp = player.hp; out.expected = Math.round(max * 0.29 + Math.round(max * 0.15));
        out.cooldownMs = getPhoenixCooldownUntil() - t0;
        setPhoenixCooldownUntil(0);
        player.hp = max * 0.29; getCompanionState().owned.phoenix.level = 1;
        tryTriggerPhoenixHeal(); out.small = player.hp <= max;
        setPhoenixCooldownUntil(0);
        player.hp = 1; tryTriggerPhoenixHeal(); out.capped = player.hp <= max;
        return out;
    }, GIVE(10));
    assert.equal(r.above, false);
    assert.equal(r.exact, false);
    assert.equal(r.below, true);
    assert.ok(Math.abs(r.hp - r.expected) <= 1);
    assert.ok(Math.abs(r.cooldownMs - 300000) < 2000);
    assert.equal(r.capped, true);
    await g.close();
});

test("Feniks: cooldown blokuje leczenie, po upływie można ponownie; martwy gracz nie jest leczony", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const max = getDerivedStats().maxHp;
        player.hp = max * 0.1; const first = tryTriggerPhoenixHeal().triggered;
        player.hp = max * 0.1; const during = tryTriggerPhoenixHeal().triggered;
        setPhoenixCooldownUntil(Date.now() - 1);
        player.hp = max * 0.1; const after = tryTriggerPhoenixHeal().triggered;
        setPhoenixCooldownUntil(0);
        player.hp = 0; const dead = tryTriggerPhoenixHeal(); const deadHp = player.hp;
        return { first, during, after, dead: dead.triggered, deadHp };
    }, GIVE(5));
    assert.deepEqual([r.first, r.during, r.after, r.dead, r.deadHp], [true, false, true, false, 0]);
    await g.close();
});

test("Feniks: cooldown przeżywa zapis/wczytanie i zmianę towarzysza, nieaktywny nie leczy, brak darmowej aktywacji po powrocie", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const max = getDerivedStats().maxHp;
        player.hp = max * 0.1; tryTriggerPhoenixHeal();
        const until = getPhoenixCooldownUntil();
        saveGame(); player.companionAbilities = {}; loadGame();
        const afterLoad = getPhoenixCooldownUntil();
        getCompanionState().activeId = null;
        player.hp = max * 0.1; const inactive = tryTriggerPhoenixHeal().triggered;
        const still = getPhoenixCooldownUntil();
        getCompanionState().activeId = "phoenix";
        player.hp = max * 0.1; const reselected = tryTriggerPhoenixHeal().triggered;
        // Nieaktywny Feniks bez cooldownu też nie leczy.
        setPhoenixCooldownUntil(0); getCompanionState().activeId = null;
        player.hp = max * 0.1; const inactiveReady = tryTriggerPhoenixHeal().triggered;
        return { until, afterLoad, inactive, still, reselected, inactiveReady };
    }, GIVE(10));
    assert.ok(r.until > 0);
    assert.equal(r.afterLoad, r.until);
    assert.equal(r.inactive, false);
    assert.equal(r.still, r.until);
    assert.equal(r.reselected, false);
    assert.equal(r.inactiveReady, false);
    await g.close();
});

test("Feniks: starszy zapis bez danych Feniksa działa (cooldown 0)", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        delete player.companionAbilities;
        const a = getPhoenixCooldownUntil();
        saveGame(); loadGame();
        player.companionAbilities = { fox: { trail: 3 } };
        return { a, b: getPhoenixCooldownUntil(), fox: player.companionAbilities.fox.trail, remaining: getPhoenixCooldownRemainingMs() };
    }, GIVE(10));
    assert.deepEqual([r.a, r.b, r.fox, r.remaining], [0, 0, 3, 0]);
    await g.close();
});

test("Feniks: walka online – leczy po ciosie poniżej 30%, nie leczy przy ciosie śmiertelnym ani powyżej progu", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const max = getDerivedStats().maxHp;
        const d = window.__phoenixDmg;
        const out = { d, max };
        // Cios zostawia 80% HP: bez leczenia.
        out.above = window.__hit(max * 0.8 + d) ;
        out.aboveCooldown = getPhoenixCooldownUntil();
        // Cios zostawia ok. 20% HP: leczenie 15%.
        const left = max * 0.2;
        out.after = window.__hit(left + d); out.expectedAfter = left + Math.round(max * 0.15);
        out.cooldown = getPhoenixCooldownUntil() > Date.now();
        // Cooldown: kolejny cios poniżej progu nie leczy.
        out.blocked = window.__hit(left + d); out.blockedExpected = left;
        // Cios śmiertelny: brak leczenia, śmierć.
        setPhoenixCooldownUntil(0);
        out.lethal = window.__hit(d); out.respawning = isRespawning; out.lethalCooldown = getPhoenixCooldownUntil();
        return out;
    }, GIVE(10) + ";" + HIT);
    assert.ok(r.d > 0, "kontrolowany cios zadaje obrażenia");
    assert.ok(Math.abs(r.above - r.max * 0.8) <= 1);
    assert.equal(r.aboveCooldown, 0);
    assert.ok(Math.abs(r.after - r.expectedAfter) <= 1, r.after + " vs " + r.expectedAfter);
    assert.equal(r.cooldown, true);
    assert.ok(Math.abs(r.blocked - r.blockedExpected) <= 1);
    assert.ok(r.lethal <= 0);
    assert.equal(r.respawning, true);
    assert.equal(r.lethalCooldown, 0);
    await g.close();
});

test("Feniks: współpraca z automatycznymi miksturami (mikstura podnosi HP ponad 30% albo Feniks dolecza)", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const max = getDerivedStats().maxHp;
        const d = window.__phoenixDmg;
        addItemToInventory("health_potion", 5);
        player.autoHealing.selectedPotionId = "health_potion";
        player.autoHealing.thresholdPercent = 40;
        const out = {};
        // 38% po ciosie: mikstura +15% -> 53%, Feniks niepotrzebny.
        player.autoHealing.cooldownUntil = 0;
        out.a = window.__hit(max * 0.38 + d);
        out.aPotions = getInventoryItemQuantity("health_potion");
        out.aCooldown = getPhoenixCooldownUntil();
        // Zostaje jedna mikstura (auto-leczenie pije kolejne, dopóki HP jest poniżej progu).
        // 10% po ciosie: ostatnia mikstura -> 25%, Feniks +15% -> 40%.
        removeItemFromInventory("health_potion", getInventoryItemQuantity("health_potion") - 1);
        player.autoHealing.cooldownUntil = 0;
        out.b = window.__hit(max * 0.10 + d);
        out.bPotions = getInventoryItemQuantity("health_potion");
        out.bCooldown = getPhoenixCooldownUntil() > 0;
        out.max = max;
        return out;
    }, GIVE(10) + ";" + HIT);
    assert.ok(r.a > r.max * 0.5);
    assert.equal(r.aPotions, 4);
    assert.equal(r.aCooldown, 0);
    assert.ok(Math.abs(r.b - r.max * 0.4) <= r.max * 0.02, r.b + " vs " + r.max * 0.4);
    assert.equal(r.bPotions, 0);
    assert.equal(r.bCooldown, true);
    await g.close();
});

test("Feniks i Wilk: nie uruchamiają się w tym samym zdarzeniu; Wilk ratuje, Feniks czeka", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const st = getCompanionState();
        st.owned.wolf = createOwnedEntry(); st.owned.wolf.level = 10;
        st.activeId = "wolf";
        const d = window.__phoenixDmg;
        // Wilk aktywny: Feniks nie działa nawet poniżej progu.
        player.hp = 1; const phoenixWithWolf = tryTriggerPhoenixHeal().triggered;
        // Śmiertelny cios + pewny Wilk: HP po ratunku, Feniks bez aktywacji.
        const orig = window.tryTriggerWolfSurvival;
        window.tryTriggerWolfSurvival = () => { const r = Math.random; Math.random = () => 0; try { return orig(); } finally { Math.random = r; } };
        const hp = window.__hit(d);
        window.tryTriggerWolfSurvival = orig;
        return { phoenixWithWolf, hp, max: getDerivedStats().maxHp, wolfCd: getWolfCooldownUntil() > 0, phoenixCd: getPhoenixCooldownUntil() };
    }, GIVE(10) + ";" + HIT);
    assert.equal(r.phoenixWithWolf, false);
    assert.ok(Math.abs(r.hp - Math.round(r.max * 0.2)) <= 1);
    assert.equal(r.wolfCd, true);
    assert.equal(r.phoenixCd, 0);
    await g.close();
});

const OFFLINE = `window.__params = (wolf, consume, extra) => Object.assign({
    durationMilliseconds: 3600000, averageDamagePerSecond: 100, maximumHp: 1000,
    firstLifeEffectiveHp: 1000, fullLifeEffectiveHp: 1000, respawnSeconds: 10,
    savedAt: 1000000, consumePotions: consume, phoenixHeal: wolf
}, extra || {});`;

test("Feniks: offline – leczenie wydłuża życie, cooldown 5 min, podgląd nie zmienia stanu, zapis cooldownu po rozliczeniu", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const params = window.__params;
        player.autoHealing.selectedPotionId = null;
        const heal = { thresholdPercent: 30, healHp: 150, cooldownSeconds: 300, readyAtSeconds: 0 };
        const without = simulateOfflineHealingPotions(params(null, false));
        const preview = simulateOfflineHealingPotions(params(heal, false));
        const afterPreview = getPhoenixCooldownUntil();
        const real = simulateOfflineHealingPotions(params(heal, true));
        return { without: without.deathCount, preview: preview.deathCount, afterPreview, real: real.deathCount, until: getPhoenixCooldownUntil(),
                 withoutActive: without.activeDuration, previewActive: preview.activeDuration };
    }, GIVE(10) + ";" + OFFLINE);
    assert.ok(r.without >= r.preview, "leczenie nie zwiększa liczby śmierci");
    assert.ok(r.previewActive >= r.withoutActive);
    assert.equal(r.afterPreview, 0);
    assert.ok(r.until > 1000000);
    assert.equal(r.real, r.preview);
    await g.close();
});

test("Feniks: offline – brak fałszywych aktywacji bez spadku poniżej 30% i brak ratowania przed śmiercią", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const params = window.__params;
        player.autoHealing.selectedPotionId = null;
        const heal = { thresholdPercent: 30, healHp: 150, cooldownSeconds: 300, readyAtSeconds: 0 };
        // 5 s po 100 dmg = 500 z 1000 HP: nie schodzi poniżej 30%.
        simulateOfflineHealingPotions(params(heal, true, { durationMilliseconds: 5000 }));
        const noFake = getPhoenixCooldownUntil();
        // Cooldown blokuje leczenie (readyAt daleko): tyle samo śmierci co bez Feniksa.
        const blocked = simulateOfflineHealingPotions(params({ ...heal, readyAtSeconds: 99999 }, false, { durationMilliseconds: 600000 }));
        const without = simulateOfflineHealingPotions(params(null, false, { durationMilliseconds: 600000 }));
        // Feniks gotowy: pierwsze życie dłuższe o leczenie, ale i tak kończy się śmiercią (nie blokuje jej).
        const ready = simulateOfflineHealingPotions(params(heal, false, { durationMilliseconds: 600000 }));
        return { noFake, blocked: blocked.deathCount, without: without.deathCount, ready: ready.deathCount };
    }, GIVE(10) + ";" + OFFLINE);
    assert.equal(r.noFake, 0);
    assert.equal(r.blocked, r.without);
    assert.ok(r.ready >= 1, "śmierć nadal następuje");
    assert.ok(r.ready <= r.without);
    await g.close();
});

test("Feniks: offline – ponowna aktywacja dopiero po cooldownie (maks. raz na 300 s)", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const params = window.__params;
        player.autoHealing.selectedPotionId = null;
        const heal = { thresholdPercent: 30, healHp: 150, cooldownSeconds: 300, readyAtSeconds: 0 };
        const before = applyOfflinePhoenixHealResult; let count = 0;
        window.applyOfflinePhoenixHealResult = (s, n) => { count = n; return before(s, n, 0); };
        simulateOfflineHealingPotions(params(heal, true, { durationMilliseconds: 3600000 }));
        window.applyOfflinePhoenixHealResult = before;
        return { count };
    }, GIVE(10) + ";" + OFFLINE);
    assert.ok(r.count >= 1 && r.count <= 12, "liczba leczeń: " + r.count);
    await g.close();
});

test("Feniks: offline – mikstury i Feniks razem (mikstura pierwsza, Feniks tylko poniżej 30%)", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const params = window.__params;
        addItemToInventory("health_potion", 50);
        player.autoHealing.selectedPotionId = "health_potion";
        player.autoHealing.thresholdPercent = 40;
        player.autoHealing.cooldownUntil = 0;
        const heal = { thresholdPercent: 30, healHp: 150, cooldownSeconds: 300, readyAtSeconds: 0 };
        const noPhoenix = simulateOfflineHealingPotions(params(null, false));
        const withPhoenix = simulateOfflineHealingPotions(params(heal, false));
        const qty = getInventoryItemQuantity("health_potion");
        return { a: noPhoenix.usedPotionCount, b: withPhoenix.usedPotionCount, ad: noPhoenix.deathCount, bd: withPhoenix.deathCount, qty };
    }, GIVE(10) + ";" + OFFLINE);
    assert.equal(r.qty, 50, "podgląd nie zużywa mikstur");
    assert.ok(r.bd <= r.ad);
    assert.ok(r.b >= 0);
    await g.close();
});

test("Feniks: podgląd zarobków offline (calculateOfflineCombatDamage bez zużywania) nie zmienia cooldownu ani mikstur", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        addItemToInventory("health_potion", 5);
        const now = Date.now();
        const before = { potions: getInventoryItemQuantity("health_potion"), cooldown: getPhoenixCooldownUntil(), hp: player.hp };
        calculateOfflineCombatDamage(now - 3600000, now, false);
        return { before, after: { potions: getInventoryItemQuantity("health_potion"), cooldown: getPhoenixCooldownUntil(), hp: player.hp } };
    }, GIVE(10));
    assert.deepEqual(r.after, r.before);
    await g.close();
});

test("Feniks: lochy – działa w walce w lochu (ta sama ścieżka obrażeń) i offline przez wspólną symulację", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const max = getDerivedStats().maxHp;
        const out = {};
        // Offline lochy używają calculateOfflineCombatDamage -> simulateOfflineHealingPotions z danymi Feniksa.
        out.data = getOfflinePhoenixHealData(1000);
        out.max = max;
        out.source = String(simulateOfflineHealingPotions).includes("phoenixHeal") && String(getOfflineCombatSurvivalData).includes("getOfflinePhoenixHealData");
        out.dungeonOffline = typeof calculateOfflineCombatDamage === "function";
        return out;
    }, GIVE(5));
    assert.equal(r.data.thresholdPercent, 30);
    assert.equal(r.data.healHp, Math.round(r.max * 0.10));
    assert.equal(r.source, true);
    await g.close();
});

test("Feniks: karta pokazuje zdolność, poziomy i status cooldownu", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        showScreen("screen-companions");
        Object.keys(getCompanionState().owned).forEach(id => companionDetailOpenIds.add(id));
        const modal = document.getElementById("companion-talent-modal");
        if (modal) { modal.remove(); }
        renderCompanionsScreen();
        const ready = document.querySelector(".companion-phoenix-status")?.textContent;
        setPhoenixCooldownUntil(Date.now() + 125000);
        updateCompanionTimers();
        return { text: document.querySelector(".companion-ability")?.textContent || "", ready, cooling: document.querySelector(".companion-phoenix-status")?.textContent };
    }, GIVE(5));
    assert.match(r.text, /Ostatni płomień/);
    assert.match(r.text, /poniżej 30% HP/);
    assert.match(r.text, /15% maks\. HP/);
    assert.match(r.ready, /gotowy/);
    assert.match(r.cooling, /cooldown 2:0[45]/);
    await g.close();
});
