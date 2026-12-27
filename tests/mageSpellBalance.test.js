const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

/* Na 5. poziomie zaklęcie odblokowane później nie może być słabsze od wcześniejszych. */
test("magia: zaklęcia z wyższych poziomów nie są słabsze od wcześniejszych", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        const at5 = (base, step) => base + step * 4;
        const cooldown = (e) => e.baseCooldownSeconds - e.cooldownReductionSecondsPerLevel * 4;
        const dps = (id) => {
            const e = skills[id].effect;
            let total;
            if (id === "arcane_missiles") {
                total = e.projectileCount * at5(e.baseDamageMultiplierPerProjectile, e.damageMultiplierPerProjectilePerLevel);
            } else {
                total = at5(e.baseDamageMultiplier, e.damageMultiplierPerLevel);
                if (id === "ignite") total += e.durationSeconds * at5(e.baseTickDamageMultiplier, e.tickDamageMultiplierPerLevel);
            }
            return total / cooldown(e);
        };
        const heal = skills.healing.effect;
        const regen = skills.regeneration.effect;
        const mirror = skills.mirror_image.effect;
        return {
            dps: ["fireball", "arcane_missiles", "ignite", "meteor"].map(dps),
            healCast: at5(heal.baseHealingPercent, heal.healingPercentPerLevel),
            healBurst: at5(heal.baseHealingPercent, heal.healingPercentPerLevel),
            regenCast: at5(regen.baseTotalHealingPercent, regen.totalHealingPercentPerLevel),
            regenPerSecond: at5(regen.baseTotalHealingPercent, regen.totalHealingPercentPerLevel) / regen.durationSeconds,
            healPerCooldown: at5(heal.baseHealingPercent, heal.healingPercentPerLevel) / cooldown(heal),
            regenPerCooldown: at5(regen.baseTotalHealingPercent, regen.totalHealingPercentPerLevel) / cooldown(regen),
            // wróg atakuje raz na sekundę
            mirrorDodged: (mirror.baseDodgeCharges + 1) / cooldown(mirror),
            barrierReduced: at5(skills.arcane_barrier.effect.baseDamageReductionPercent, skills.arcane_barrier.effect.damageReductionPercentPerLevel) / 100 *
                skills.arcane_barrier.effect.durationSeconds / cooldown(skills.arcane_barrier.effect)
        };
    });
    assert.deepEqual([...r.dps].sort((a, b) => a - b), r.dps);
    assert.ok(r.regenCast > r.healCast);
    assert.ok(r.regenPerSecond < r.healBurst);
    assert.ok(r.regenPerCooldown > r.healPerCooldown);
    assert.ok(r.mirrorDodged > r.barrierReduced);
    await g.close();
});
