const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

// Wartości z prawdziwego zapisu, na którym gra zawieszała się przy wczytywaniu.
test("symulacja mikstur nie zapętla się przy błędzie zaokrąglenia progu HP", async () => {
    const g = await openGame({ seed: 1 });
    try {
        const used = await g.evaluate(() => {
            player.autoHealing = { selectedPotionId: "__strongest_available__", thresholdPercent: 40, cooldownUntil: 0 };
            addItemToInventory("small_health_potion", 50);
            return simulateOfflineHealingPotions({
                durationMilliseconds: 3600000,
                averageDamagePerSecond: 149.63971249630598,
                maximumHp: 1140,
                firstLifeEffectiveHp: 1111,
                fullLifeEffectiveHp: 1140,
                respawnSeconds: 39,
                savedAt: Date.now(),
                consumePotions: false
            });
        });
        assert.ok(used.usedPotionCount > 0, "mikstury powinny być użyte");
        assert.deepEqual(g.pageErrors, []);
    } finally {
        await g.close();
    }
});
