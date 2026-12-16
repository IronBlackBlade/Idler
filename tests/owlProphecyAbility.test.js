const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

const ACTIVATE_OWL = level => `(() => {
    const state = getCompanionState();
    state.owned.owl = { level: ${level}, exp: 0, talents: {}, moodMs: 0 };
    state.activeId = "owl";
    const owl = getOwlProphecyState();
    owl.progressMs = 0;
    owl.lastUpdatedAt = Date.now();
})()`;

test("Sowa ma zdolność Przepowiednia z progami 4/3/2 godziny", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => ({
        ability: getCompanionAbility("owl"),
        tier1: getCompanionAbilityTier("owl", 1),
        tier5: getCompanionAbilityTier("owl", 5),
        tier10: getCompanionAbilityTier("owl", 10)
    }));
    assert.equal(result.ability.name, "Przepowiednia");
    assert.equal(result.tier1.durationMs, 4 * 60 * 60 * 1000);
    assert.equal(result.tier5.durationMs, 3 * 60 * 60 * 1000);
    assert.equal(result.tier10.durationMs, 2 * 60 * 60 * 1000);
    await game.close();
});

test("Sowa spełnia przepowiednię po czasie maksymalnym i rozpoczyna następną", async () => {
    const game = await openGame();
    const result = await game.evaluate(code => {
        eval(code);
        const before = player.exp;
        const originalRandom = Math.random;
        Math.random = () => 0; // EXP
        const completed = advanceOwlProphecy(4 * 60 * 60 * 1000, false);
        Math.random = originalRandom;
        return {
            completed,
            expGain: player.exp - before,
            progress: getOwlProphecyState().progressMs
        };
    }, ACTIVATE_OWL(1));
    assert.equal(result.completed, 1);
    assert.ok(result.expGain > 0);
    assert.equal(result.progress, 0);
    await game.close();
});

test("aktywność przyspiesza przepowiednię o 50%", async () => {
    const game = await openGame();
    const result = await game.evaluate(code => {
        eval(code);
        const completed = advanceOwlProphecy(2 * 60 * 60 * 1000, true);
        return { completed, progress: getOwlProphecyState().progressMs };
    }, ACTIVATE_OWL(1));
    assert.equal(result.completed, 0);
    assert.equal(result.progress, 3 * 60 * 60 * 1000);
    await game.close();
});

test("offline uwzględnia czas rzeczywisty i premię aktywności", async () => {
    const game = await openGame();
    const result = await game.evaluate(code => {
        eval(code);
        const originalRandom = Math.random;
        Math.random = () => 0;
        const rows = applyCompanionOfflineProgress(4 * 60 * 60 * 1000, "mining");
        Math.random = originalRandom;
        return {
            progress: getOwlProphecyState().progressMs,
            rows: rows.map(row => row.label)
        };
    }, ACTIVATE_OWL(1));
    assert.equal(result.progress, 2 * 60 * 60 * 1000);
    assert.ok(result.rows.some(label => label.includes("Przepowiedni") || label.includes("Spełnione przepowiednie")));
    await game.close();
});
