/* Testy czystej matematyki offline – samym Node. */
const test = require("node:test");
const assert = require("node:assert/strict");
const o = require("../js/core/offlineCore.js");

const T0 = 1_000_000_000_000;
const progress = (over) =>
    o.calculateOfflineCycleProgress({
        savedAt: T0,
        currentTime: T0 + 60_000,
        cycleStartedAt: T0,
        cycleDurationMs: 10_000,
        baseCycleDurationMs: 10_000,
        ...over
    });

test("cykle offline: 60 s przy cyklu 10 s to 6 cykli", () => {
    assert.equal(progress({}).completedCycles, 6);
});

test("cykle offline: rozpoczęta część cyklu przed zapisem się liczy", () => {
    // cykl zaczęty 5 s przed zapisem: 5 s pracy + 60 s = 65 s → 6 cykli, 5 s reszty
    const r = progress({ cycleStartedAt: T0 - 5_000 });
    assert.equal(r.completedCycles, 6);
    assert.equal(r.cycleStartedAt, T0 + 60_000 - 5_000);
});

test("cykle offline: stały bonus szybkości przyspiesza (+100% = dwa razy więcej)", () => {
    assert.equal(progress({ persistentSpeedBonus: 100 }).completedCycles, 12);
    assert.equal(progress({ persistentSpeedBonus: 100 }).cycleDurationMs, 5_000);
});

test("cykle offline: efekt czasowy działa tylko do wygaśnięcia", () => {
    // +100% przez pierwsze 30 s: 60 s + 30 s dodatkowej pracy = 90 s → 9 cykli
    const r = progress({ speedEffect: { value: 100, startedAt: T0, expiresAt: T0 + 30_000 } });
    assert.equal(r.completedCycles, 9);
    assert.equal(r.cycleDurationMs, 10_000); // efekt już wygasł
});

test("cykle offline: zerowy i ujemny czas nie dają cykli ani błędów", () => {
    assert.equal(progress({ currentTime: T0 }).completedCycles, 0);
    assert.equal(progress({ savedAt: T0 + 999_999, cycleStartedAt: T0 + 60_000 }).completedCycles, 0);
    assert.equal(progress({ baseCycleDurationMs: undefined, cycleDurationMs: "x" }).completedCycles, 60);
});

test("więcej czasu offline nigdy nie daje mniej cykli", () => {
    let prev = -1;
    for (let s = 0; s <= 7200; s += 311) {
        const c = progress({ currentTime: T0 + s * 1000 }).completedCycles;
        assert.ok(c >= prev);
        prev = c;
    }
});

test("getOfflineOccurrenceCount: szansa 100% i 0%, ułamek losowany", () => {
    assert.equal(o.getOfflineOccurrenceCount(10, 100), 10);
    assert.equal(o.getOfflineOccurrenceCount(10, 0), 0);
    assert.equal(o.getOfflineOccurrenceCount(10, 25, () => 0), 3); // 2.5 → 2 + (0 < .5)
    assert.equal(o.getOfflineOccurrenceCount(10, 25, () => 0.99), 2);
    assert.equal(o.getOfflineOccurrenceCount(-5, 50), 0);
    assert.equal(o.getOfflineOccurrenceCount(10, 500), 10); // szansa ucięta do 100%
});

test("getOfflineOccurrenceCount: średnia z wielu losowań ≈ oczekiwana", () => {
    let sum = 0;
    for (let i = 0; i < 4000; i++) sum += o.getOfflineOccurrenceCount(3, 50);
    assert.ok(Math.abs(sum / 4000 - 1.5) < 0.05);
});

test("distributeOfflineDrops: suma ilości zawsze równa liczbie dropów", () => {
    const list = [
        { itemId: "a", weight: 50, xp: 1 },
        { itemId: "b", weight: 30, xp: 2 },
        { itemId: "c", weight: 20, xp: 3 }
    ];
    for (const n of [1, 2, 7, 100, 999]) {
        const r = o.distributeOfflineDrops(list, n, "basic", "xp");
        assert.equal(r.reduce((s, d) => s + d.quantity, 0), n);
    }
    const exact = o.distributeOfflineDrops(list, 100, "basic", "xp");
    assert.deepEqual(exact.map((d) => d.quantity), [50, 30, 20]);
    assert.equal(exact[1].experience, 2);
    assert.equal(exact[1].rarityGroup, "basic");
});

test("distributeOfflineDrops: puste wejście, zerowe wagi, zerowy drop", () => {
    assert.deepEqual(o.distributeOfflineDrops([], 5, "x", "xp"), []);
    assert.deepEqual(o.distributeOfflineDrops([{ itemId: "a", weight: 1 }], 0, "x", "xp"), []);
    const r = o.distributeOfflineDrops([{ itemId: "a", weight: 0, xp: 4 }, { itemId: "b", weight: 0 }], 9, "x", "xp");
    assert.deepEqual(r, [{ itemId: "a", rarityGroup: "x", experience: 4, quantity: 9 }]);
});

test("shouldDisplayOfflineSummary: minimum minuta, wymaga sekcji", () => {
    const s = (ms) => ({ durationMilliseconds: ms, sections: [{}] });
    assert.equal(o.shouldDisplayOfflineSummary(s(59_999), 0), false);
    assert.equal(o.shouldDisplayOfflineSummary(s(60_000), 0), true);
    assert.equal(o.shouldDisplayOfflineSummary(s(0), 120), true);
    assert.equal(o.shouldDisplayOfflineSummary({ durationMilliseconds: 9e9, sections: [] }, 0), false);
    assert.equal(o.shouldDisplayOfflineSummary(null, 999), false);
});

test("łączny EXP i poziom z łącznego EXP są wzajemnie spójne", () => {
    const need = (l) => 100 * l;
    assert.equal(o.calculateTotalExperience(1, 40, need), 40);
    assert.equal(o.calculateTotalExperience(3, 40, need), 100 + 200 + 40);
    for (const [level, exp] of [[1, 0], [1, 99], [4, 0], [4, 250], [10, 999]]) {
        const total = o.calculateTotalExperience(level, exp, need);
        const back = o.calculateLevelFromTotalExperience(total, need);
        assert.equal(back, level + (exp >= need(level) ? 1 : 0));
    }
    assert.equal(o.calculateLevelFromTotalExperience(500, null, 7), 7);
});
