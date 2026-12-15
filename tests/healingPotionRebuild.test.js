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

test("wspólny cooldown 1,5 s dla wszystkich mikstur", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        addItemToInventory("small_health_potion", 3);
        addItemToInventory("renewal_elixir", 3);
        player.hp = 1; player.autoHealing.cooldownUntil = 0;
        const a = useHealingPotion("small_health_potion", true).used;
        const b = useHealingPotion("renewal_elixir", true).used;
        return { a, b, cooldown: AUTO_HEALING_COOLDOWN_MS };
    });
    assert.equal(r.cooldown, 1500);
    assert.equal(r.a, true);
    assert.equal(r.b, false);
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
    assert.equal(r.small, 1);
    assert.equal(r.renewal, 2);
    assert.equal(r.mode, "__weakest_first__");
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
