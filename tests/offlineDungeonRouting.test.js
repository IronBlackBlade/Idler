/* Regresja: aktywny loch nie może być równolegle rozliczany jako zwykła walka offline. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "../js/offline/offlineManager.js"), "utf8");

test("niedokończony loch rezerwuje czas i pomija zwykłą walkę offline", () => {
    let normalCombatCalls = 0;
    const context = {
        window: {},
        player: { gold: 0, level: 1, exp: 0 },
        beginOfflineCompanionStats: () => {},
        isOwlActivityActive: () => false,
        calculateTotalExperience: () => 0,
        calculateLevelFromTotalExperience: () => 1,
        isDungeonRunActive: () => true,
        processOfflineDungeonProgress: () => ({
            summary: { durationMilliseconds: 1000, sections: [{ title: "Loch", stats: [] }] },
            finished: false,
            finishedAt: Date.now(),
            returnActivity: null
        }),
        processOfflineCombatProgress: () => {
            normalCombatCalls++;
            return { durationMilliseconds: 1000, sections: [{ title: "Walka", stats: [] }] };
        },
        applyCompanionOfflineProgress: () => [],
        finishCompanionOfflineMood: () => {},
        console
    };
    vm.createContext(context);
    vm.runInContext(source, context);

    const now = Date.now();
    context.simulateOfflineProgress(60, "combat", now - 60000);

    assert.equal(normalCombatCalls, 0);
});
