/* Regresja: czasowy bonus nastroju musi być proporcjonalny w całym rozliczeniu offline. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const companionCore = require("../js/core/companionCore.js");

const source = fs.readFileSync(path.join(__dirname, "../js/companions.js"), "utf8");

test("30 minut nastroju w godzinnej nieobecności daje średnio +12,5% bonusu", () => {
    const state = companionCore.createCompanionState();
    state.owned.wolf = companionCore.createOwnedEntry("wolf", 10);
    state.activeId = "wolf";
    state.owned.wolf.moodMs = 30 * 60 * 1000;

    const context = {
        ...companionCore,
        player: { companions: state },
        console,
        Date,
        Math
    };
    context.globalThis = context;
    vm.createContext(context);
    vm.runInContext(source, context);

    const rawBonus = companionCore.getActiveCompanionBonuses(state, { ignoreMood: true }).damageDealt;
    context.beginOfflineCompanionStats(60 * 60 * 1000);

    assert.equal(context.getCompanionBonus("damageDealt"), rawBonus * 1.125);

    companionCore.advanceCompanionMood(context.player.companions, 60 * 60 * 1000);
    context.finishCompanionOfflineMood();
    assert.equal(context.getCompanionBonus("damageDealt"), rawBonus);
});
