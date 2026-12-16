const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("mikstury leczą procentowo: 5/10/15/20/25%", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => ["small_health_potion", "blossom_healing_potion", "health_potion", "large_health_potion", "renewal_elixir"].map(id => items[id].healingPercent));
    assert.deepEqual(r, [5, 10, 15, 20, 25]);
    await g.close();
});

test("leczenie jest procentem max HP, nie przekracza max HP i nie działa przy pełnym zdrowiu", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        const out = {};
        const max = getDerivedStats().maxHp;
        addItemToInventory("health_potion", 5);
        player.hp = 1;
        player.autoHealing.cooldownUntil = 0;
        const a = useHealingPotion("health_potion", false);
        out.healing = a.healing; out.expected = Math.floor(max * 15 / 100);
        player.hp = max - 1;
        player.autoHealing.cooldownUntil = 0;
        const b = useHealingPotion("health_potion", false);
        out.capped = player.hp === max; out.cappedHealing = b.healing;
        player.autoHealing.cooldownUntil = 0;
        const c = useHealingPotion("health_potion", false);
        out.fullUsed = c.used; out.qty = getInventoryItemQuantity("health_potion");
        return out;
    });
    assert.equal(r.healing, r.expected);
    assert.equal(r.capped, true);
    assert.equal(r.cappedHealing, 1);
    assert.equal(r.fullUsed, false);
    assert.equal(r.qty, 3);
    await g.close();
});

test("mikstury leczenia nie mają cooldownu (można pić jedna po drugiej)", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        addItemToInventory("small_health_potion", 3);
        addItemToInventory("renewal_elixir", 3);
        player.hp = 1; player.autoHealing.cooldownUntil = 0;
        const a = useHealingPotion("small_health_potion", true).used;
        const b = useHealingPotion("renewal_elixir", true).used;
        const c = useHealingPotion("small_health_potion", true).used;
        return { a, b, c, cooldown: AUTO_HEALING_COOLDOWN_MS, left: getAutoHealingCooldownSecondsLeft() };
    });
    assert.equal(r.cooldown, 0);
    assert.deepEqual([r.a, r.b, r.c, r.left], [true, true, true, 0]);
    await g.close();
});

test("własny próg auto-leczenia: dowolna liczba 1–99, błędne wartości wracają do 40", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        const out = {};
        [1, 17, 63, 99].forEach(v => { setAutoHealingThreshold(v); out["v" + v] = player.autoHealing.thresholdPercent; });
        [0, 100, -5, "abc", ""].forEach((v, i) => { setAutoHealingThreshold(v); out["bad" + i] = player.autoHealing.thresholdPercent; });
        setAutoHealingThreshold("55.4"); out.round = player.autoHealing.thresholdPercent;
        // Zapis ze starym progiem nadal działa, a własny próg przeżywa zapis/wczytanie.
        setAutoHealingThreshold(73); saveGame(); loadGame(); out.saved = player.autoHealing.thresholdPercent;
        player.autoHealing.thresholdPercent = 30; ensureAutoHealingState(); out.old = player.autoHealing.thresholdPercent;
        // Mikstura używana przy własnym progu.
        addItemToInventory("health_potion", 5);
        player.autoHealing.selectedPotionId = "health_potion"; player.autoHealing.cooldownUntil = 0;
        const max = getDerivedStats().maxHp;
        setAutoHealingThreshold(17);
        player.hp = Math.floor(max * 0.18); out.above = tryUseAutoHealingPotion();
        player.hp = Math.floor(max * 0.16); out.below = tryUseAutoHealingPotion();
        return out;
    });
    assert.deepEqual([r.v1, r.v17, r.v63, r.v99], [1, 17, 63, 99]);
    assert.deepEqual([r.bad0, r.bad1, r.bad2, r.bad3, r.bad4], [40, 40, 40, 40, 40]);
    assert.equal(r.round, 55);
    assert.equal(r.saved, 73);
    assert.equal(r.old, 30);
    assert.equal(r.above, false);
    assert.equal(r.below, true);
    await g.close();
});

test("tryb od najsłabszej wybiera najsłabszą, a przy krytycznym HP najmocniejszą", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        const mk = q => [5, 10, 15, 20, 25].map((p, i) => ({ id: "p" + p, healingPercent: p, quantity: q[i] }));
        const all = mk([1, 1, 1, 1, 1]);
        return {
            covering: chooseWeakestFirstPotion(all, 92).id,   // brakuje 8% -> 10%
            weakest: chooseWeakestFirstPotion(all, 60).id,    // brakuje 40% -> najsłabsza
            critical: chooseWeakestFirstPotion(all, 20).id,   // krytycznie -> najmocniejsza
            skipEmpty: chooseWeakestFirstPotion(mk([0, 0, 1, 1, 1]), 60).id,
            none: chooseWeakestFirstPotion(mk([0, 0, 0, 0, 0]), 60)
        };
    });
    assert.equal(r.covering, "p10");
    assert.equal(r.weakest, "p5");
    assert.equal(r.critical, "p25");
    assert.equal(r.skipEmpty, "p15");
    assert.equal(r.none, null);
    await g.close();
});

test("auto-leczenie w trybie od najsłabszej zużywa najsłabszą i zapis zachowuje tryb", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        addItemToInventory("small_health_potion", 2);
        addItemToInventory("renewal_elixir", 2);
        setAutoHealingPotion(AUTO_HEALING_WEAKEST_MODE);
        player.autoHealing.thresholdPercent = 50;
        player.hp = Math.floor(getDerivedStats().maxHp * 0.45);
        player.autoHealing.cooldownUntil = 0;
        const used = tryUseAutoHealingPotion();
        saveGame(); loadGame();
        return {
            used,
            small: getInventoryItemQuantity("small_health_potion"),
            renewal: getInventoryItemQuantity("renewal_elixir"),
            mode: player.autoHealing.selectedPotionId
        };
    });
    assert.equal(r.used, true);
    assert.equal(r.small, 0, "automat zużywa serię najsłabszych mikstur aż przekroczy próg");
    assert.equal(r.renewal, 2);
    assert.equal(r.mode, "__weakest_first__");
    await g.close();
});

test("auto-leczenie zużywa kilka mikstur w jednym wywołaniu aż HP przekroczy próg", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        addItemToInventory("small_health_potion", 10);
        setAutoHealingPotion("small_health_potion");
        setAutoHealingThreshold(50);
        const max = getDerivedStats().maxHp;
        player.hp = Math.floor(max * 0.35);
        const before = getInventoryItemQuantity("small_health_potion");
        const used = tryUseAutoHealingPotion();
        return {
            used,
            before,
            after: getInventoryItemQuantity("small_health_potion"),
            hpPercent: player.hp / max * 100,
            threshold: player.autoHealing.thresholdPercent
        };
    });
    assert.equal(r.used, true);
    assert.equal(r.before - r.after, 4, "cztery mikstury po 5% podnoszą HP z 35% do 55%");
    assert.ok(r.hpPercent > r.threshold);
    await g.close();
});

test("offline w trybie od najsłabszej zużywa mikstury od najsłabszych", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        player.level = 12;
        addItemToInventory("small_health_potion", 20);
        addItemToInventory("renewal_elixir", 20);
        setAutoHealingPotion(AUTO_HEALING_WEAKEST_MODE);
        player.autoHealing.thresholdPercent = 50;
        const smallBefore = getInventoryItemQuantity("small_health_potion");
        const renewalBefore = getInventoryItemQuantity("renewal_elixir");
        enterLocation("forest");
        startFight();
        simulateOfflineProgress(120, "combat");
        return {
            smallUsed: smallBefore - getInventoryItemQuantity("small_health_potion"),
            renewalUsed: renewalBefore - getInventoryItemQuantity("renewal_elixir")
        };
    });
    assert.ok(r.smallUsed > 0, "offline zużył najsłabsze mikstury");
    assert.ok(r.smallUsed >= r.renewalUsed);
    await g.close();
});

test("szacunek zarobków nie zużywa mikstur", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        addItemToInventory("health_potion", 30);
        setAutoHealingPotion(AUTO_HEALING_STRONGEST_MODE);
        const before = getInventoryItemQuantity("health_potion");
        calculateOfflineCombatDamage(Date.now() - 3600000, Date.now(), false);
        return [before, getInventoryItemQuantity("health_potion")];
    });
    assert.equal(r[0], r[1]);
    await g.close();
});

test("pole własnego progu w panelu walki ustawia próg i pokazuje zapisaną wartość", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        const input = document.getElementById("auto-healing-threshold-select");
        input.value = "62";
        input.dispatchEvent(new Event("change"));
        const afterChange = player.autoHealing.thresholdPercent;
        setAutoHealingThreshold(28);
        renderAutoHealingPanel();
        return { type: input.type, min: input.min, max: input.max, afterChange, shown: input.value };
    });
    assert.deepEqual([r.type, r.min, r.max, r.afterChange, r.shown], ["number", "1", "99", 62, "28"]);
    await g.close();
});
