/* Testy czystej logiki zapisu – bez przeglądarki, samym Node (milisekundy). */
const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../js/core/saveCore.js");

test("getActivityTypesFromState: brak gracza i walka", () => {
    assert.deepEqual(core.getActivityTypesFromState(null, false), []);
    assert.deepEqual(core.getActivityTypesFromState(null, true), ["combat"]);
    assert.deepEqual(core.getActivityTypesFromState({}, false), []);
});

test("getActivityTypesFromState: wykrywa każdą aktywność i kilka naraz", () => {
    assert.deepEqual(core.getActivityTypesFromState({ mining: { isMining: true } }, false), ["mining"]);
    assert.deepEqual(core.getActivityTypesFromState({ herbalism: { isGathering: true } }, false), ["herbalism"]);
    assert.deepEqual(core.getActivityTypesFromState({ fishing: { isFishing: true } }, false), ["fishing"]);
    assert.deepEqual(core.getActivityTypesFromState({ isFighting: true }, false), ["combat"]);
    assert.deepEqual(
        core.getActivityTypesFromState({ mining: { isMining: true }, fishing: { isFishing: true } }, true),
        ["mining", "fishing", "combat"]
    );
});

test("migrateSaveData: zapis v0 dostaje wersję i aktywność, postęp nietknięty", () => {
    const old = { player: { level: 9, gold: 5, mining: { isMining: true } } };
    const out = core.migrateSaveData(old);
    assert.equal(out.saveVersion, core.SAVE_VERSION);
    assert.equal(out.currentActivity, "mining");
    assert.equal(out.player.level, 9);
    assert.equal(out.player.gold, 5);
});

test("migrateSaveData: zapis v0 bez aktywności → currentActivity null", () => {
    assert.equal(core.migrateSaveData({ player: {} }).currentActivity, null);
});

test("migrateSaveData: obecna wersja nie nadpisuje currentActivity", () => {
    const out = core.migrateSaveData({ saveVersion: core.SAVE_VERSION, currentActivity: "fishing", player: { mining: { isMining: true } } });
    assert.equal(out.currentActivity, "fishing");
});

test("migrateSaveData: śmieci na wejściu nie rzucają błędu", () => {
    for (const bad of [null, undefined, 5, "x", []]) {
        const out = core.migrateSaveData(bad);
        assert.equal(out.saveVersion, core.SAVE_VERSION);
    }
});

test("resolveLoadedActivityType: zapisana aktywność wygrywa, jeśli jest aktywna", () => {
    const save = { currentActivity: "fishing", player: { mining: { isMining: true }, fishing: { isFishing: true } } };
    assert.equal(core.resolveLoadedActivityType(save, () => {}), "fishing");
});

test("resolveLoadedActivityType: nieznana/nieaktywna → pierwsza aktywna; ostrzega przy kilku", () => {
    let warned = 0;
    const warn = () => warned++;
    const save = { currentActivity: "nieistnieje", player: { mining: { isMining: true }, fishing: { isFishing: true } } };
    assert.equal(core.resolveLoadedActivityType(save, warn), "mining");
    assert.equal(warned, 1);
    assert.equal(core.resolveLoadedActivityType({ currentActivity: "mining", player: {} }, warn), null);
    assert.equal(warned, 1);
});

test("applyActivityToPlayerState: zostaje tylko jedna aktywność i czyści resztę", () => {
    const p = {
        mining: { isMining: true, activeAreaId: "a", cycleStartedAt: 5, cycleDurationMs: 9 },
        herbalism: { isGathering: true, activeAreaId: "b", cycleStartedAt: 5, cycleDurationMs: 9 },
        fishing: { isFishing: true, activeAreaId: "c", activeBaitId: "d", cycleStartedAt: 5, cycleDurationMs: 9 },
        isFighting: true
    };
    const combat = core.applyActivityToPlayerState(p, "mining");
    assert.equal(combat, false);
    assert.equal(p.mining.isMining, true);
    assert.equal(p.mining.activeAreaId, "a");
    assert.equal(p.herbalism.isGathering, false);
    assert.equal(p.herbalism.activeAreaId, null);
    assert.equal(p.fishing.isFishing, false);
    assert.equal(p.fishing.activeBaitId, null);
    assert.equal(p.fishing.cycleDurationMs, 0);
    assert.equal(p.isFighting, false);
});

test("applyActivityToPlayerState: walka wyłącza pozostałe, null wyłącza wszystko", () => {
    const mk = () => ({ mining: { isMining: true }, herbalism: { isGathering: true }, fishing: { isFishing: true } });
    const p = mk();
    assert.equal(core.applyActivityToPlayerState(p, "combat"), true);
    assert.equal(p.mining.isMining, false);
    const q = mk();
    assert.equal(core.applyActivityToPlayerState(q, null), false);
    assert.deepEqual(core.getActivityTypesFromState(q, false), []);
});
