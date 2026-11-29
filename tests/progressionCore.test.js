/* Testy czystych wzorów postępu – samym Node. */
const test = require("node:test");
const assert = require("node:assert/strict");
const p = require("../js/core/progressionCore.js");

test("calculateExpToNextLevel: znane wartości z początku ścieżki", () => {
    assert.equal(p.calculateExpToNextLevel(1), 120);
    assert.equal(p.calculateExpToNextLevel(2), 236);
    assert.equal(p.calculateExpToNextLevel(3), 388);
});

test("calculateExpToNextLevel: rośnie ściśle z poziomem (1–150)", () => {
    for (let l = 1; l < 150; l++) {
        assert.ok(p.calculateExpToNextLevel(l + 1) > p.calculateExpToNextLevel(l), "poziom " + l);
    }
});

test("calculateExpToNextLevel: śmieci na wejściu traktowane jak poziom 1", () => {
    assert.equal(p.calculateExpToNextLevel("abc"), 120);
    assert.equal(p.calculateExpToNextLevel(-4), 120);
    assert.equal(p.calculateExpToNextLevel(undefined), 120);
    assert.equal(p.calculateExpToNextLevel(2.9), p.calculateExpToNextLevel(2));
});

test("getSkillPointsForLevel: 1 pkt co 2 poziomy, +1 co 10", () => {
    assert.equal(p.getSkillPointsForLevel(1), 0);
    assert.equal(p.getSkillPointsForLevel(2), 1);
    assert.equal(p.getSkillPointsForLevel(9), 0);
    assert.equal(p.getSkillPointsForLevel(10), 2);
    let total = 0;
    for (let l = 2; l <= 100; l++) total += p.getSkillPointsForLevel(l);
    assert.equal(total, 50 + 10);
});

test("getAttributePointsForLevel: 5, a co 5 poziomów 10", () => {
    assert.equal(p.getAttributePointsForLevel(2), 5);
    assert.equal(p.getAttributePointsForLevel(5), 10);
    assert.equal(p.getAttributePointsForLevel(10), 10);
    assert.equal(p.getAttributePointsForLevel(11), 5);
});

test("calculateKillReward: mnożniki i zaokrąglenie w dół", () => {
    assert.equal(p.calculateKillReward(100, 0, 1, 1), 100);
    assert.equal(p.calculateKillReward(100, 10, 1, 1), 110);
    assert.equal(p.calculateKillReward(100, 0, 1.5, 2), 300);
    assert.equal(p.calculateKillReward(7, 0, 1, 0.5), 3);
    assert.equal(p.calculateKillReward(0, 50, 2, 2), 0);
});

test("applyExperience: kilka awansów naraz, reszta EXP zostaje, punkty się sumują", () => {
    const state = { level: 1, exp: 120 + 236 + 50, attributePoints: 0, skillPoints: 0 };
    const gained = p.applyExperience(state, p.calculateExpToNextLevel);
    assert.equal(state.level, 3);
    assert.equal(state.exp, 50);
    assert.equal(state.attributePoints, 10);
    assert.equal(state.skillPoints, 1); // tylko poziom 2
    assert.deepEqual(gained.map((g) => g.level), [2, 3]);
});

test("applyExperience: za mało EXP nie awansuje", () => {
    const state = { level: 5, exp: 1, attributePoints: 0, skillPoints: 0 };
    assert.deepEqual(p.applyExperience(state, p.calculateExpToNextLevel), []);
    assert.equal(state.level, 5);
});

test("applyExperience: ogromna ilość EXP daje spójny wynik (poziom rośnie, EXP < próg)", () => {
    const state = { level: 1, exp: 5e8, attributePoints: 0, skillPoints: 0 };
    p.applyExperience(state, p.calculateExpToNextLevel);
    assert.ok(state.level > 50);
    assert.ok(state.exp < p.calculateExpToNextLevel(state.level));
});
