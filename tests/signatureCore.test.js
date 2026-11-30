/* Testy sygnaturowych mechanik podklas – samym Node. */
const test = require("node:test");
const assert = require("node:assert/strict");
const s = require("../js/core/signatureCore.js");

const vals = (over) => ({ ...s.emptySignatureValues(), ...over });
const ctx = (over) => ({
    hpFraction: 1,
    manaFraction: 0,
    enemyHpFraction: 0.5,
    isBossOrElite: false,
    focusStacks: 0,
    isFirstHit: false,
    dodgeReady: false,
    killReady: false,
    retributionReady: false,
    ...over
});

test("bez umiejętności sygnaturowych nic się nie zmienia", () => {
    const r = s.applyOutgoingMultiplier(100, vals({}), ctx({ hpFraction: 0.1, isBossOrElite: true, focusStacks: 5, isFirstHit: true, dodgeReady: true }));
    assert.equal(r.damage, 100);
    assert.equal(r.percent, 0);
});

test("Szał krwi: im mniej HP, tym więcej obrażeń (max przy 10% HP)", () => {
    const v = vals({ lowHpDamage: 4.5 });
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ hpFraction: 1 })).damage, 100);
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ hpFraction: 0.5 })).damage, 122); // 4,5 × 5 = 22,5%
    const low = s.applyOutgoingMultiplier(100, v, ctx({ hpFraction: 0.01 })).damage;
    const lower = s.applyOutgoingMultiplier(100, v, ctx({ hpFraction: 0 })).damage;
    assert.equal(low, lower, "limit brakującego HP 90%");
    assert.equal(lower, 140);
});

test("Zabójca bestii i Dobijanie: tylko na bossów/elity oraz poniżej 30% HP wroga", () => {
    const v = vals({ bossDamage: 15, executeDamage: 18 });
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ isBossOrElite: true })).damage, 115);
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ enemyHpFraction: 0.3 })).damage, 118);
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ enemyHpFraction: 0.31 })).damage, 100);
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ isBossOrElite: true, enemyHpFraction: 0.1 })).damage, 133);
});

test("Skupienie: ładunki rosną do limitu 5", () => {
    const v = vals({ focusDamage: 4.5 });
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ focusStacks: 2 })).damage, 109);
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ focusStacks: 5 })).damage, 122);
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ focusStacks: 99 })).damage, 122);
});

test("jednorazowe premie: pierwszy cios, po uniku, po zabiciu, po otrzymanym ciosie", () => {
    const v = vals({ openingStrike: 24, dodgeCounter: 18, killMomentum: 18, retribution: 18 });
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ isFirstHit: true })).damage, 124);
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ dodgeReady: true })).damage, 118);
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ killReady: true })).damage, 118);
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ retributionReady: true })).damage, 118);
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({})).damage, 100);
});

test("Przepełnienie arkanów: od 70% many", () => {
    const v = vals({ fullManaDamage: 12 });
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ manaFraction: 0.69 })).damage, 100);
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ manaFraction: 0.7 })).damage, 112);
});

test("Cios w plecy: dodatkowy krytyk tylko przy pełnym HP wroga i bez wcześniejszego krytyka", () => {
    const v = vals({ fullHpCrit: 12 });
    const hit = (o) => s.rollSignatureCrit(v, { damage: 100, critDamagePercent: 150, roll: 5, enemyHpFraction: 1, alreadyCritical: false, ...o });
    assert.deepEqual(hit({}), { isCritical: true, damage: 150 });
    assert.equal(hit({ roll: 50 }).isCritical, false);
    assert.equal(hit({ enemyHpFraction: 0.5 }).isCritical, false);
    assert.equal(hit({ alreadyCritical: true }).isCritical, false);
    assert.equal(s.rollSignatureCrit(vals({}), { damage: 100, roll: 0, enemyHpFraction: 1 }).isCritical, false);
});

test("obrażenia otrzymywane: osłabienie, niskie HP i blok działają razem, min. 1", () => {
    const base = (v, c) => s.calculateIncomingAdjustment(100, vals(v), { hpFraction: 1, roll: 100, ...c });
    assert.deepEqual(base({}, {}), { damage: 100, blocked: false });
    assert.equal(base({ enemyWeaken: 9 }, {}).damage, 91);
    assert.equal(base({ lowHpReduction: 12 }, { hpFraction: 0.5 }).damage, 100);
    assert.equal(base({ lowHpReduction: 12 }, { hpFraction: 0.39 }).damage, 88);
    assert.deepEqual(base({ blockChance: 12 }, { roll: 12 }), { damage: 50, blocked: true });
    assert.deepEqual(base({ blockChance: 12 }, { roll: 12.1 }), { damage: 100, blocked: false });
    assert.equal(s.calculateIncomingAdjustment(1, vals({ enemyWeaken: 60, blockChance: 60 }), { hpFraction: 0, roll: 0 }).damage, 1);
});

test("limity: osłabienie wroga i szansa bloku nie rosną w nieskończoność", () => {
    assert.equal(s.calculateIncomingAdjustment(100, vals({ enemyWeaken: 999 }), { hpFraction: 1, roll: 100 }).damage, 40);
    assert.equal(s.calculateIncomingAdjustment(100, vals({ blockChance: 999 }), { hpFraction: 1, roll: 61 }).blocked, false);
    assert.equal(s.calculateIncomingAdjustment(100, vals({ blockChance: 999 }), { hpFraction: 1, roll: 60 }).blocked, true);
});

test("regeneracja i odzyskiwanie zasobów", () => {
    assert.deepEqual(s.calculateKillRecovery(vals({ killHeal: 6, killMana: 9 }), 1000, 200), { heal: 60, mana: 18 });
    assert.deepEqual(s.calculateKillRecovery(vals({}), 1000, 200), { heal: 0, mana: 0 });
    assert.equal(s.calculateCritLifesteal(vals({ critLifesteal: 12 }), 500), 60);
    assert.deepEqual(s.calculateHitRecovery(vals({ damageHeal: 18, thorns: 15 }), 100), { heal: 18, thorns: 15 });
    assert.equal(s.calculateCombatRegen(vals({ combatRegen: 1.2 }), 1000), 12);
    assert.equal(s.calculateDotBonus(vals({ dotDamage: 30 }), 100), 30);
});

test("wartości ujemne i śmieci nie dają ujemnych efektów ani błędów", () => {
    const bad = { lowHpDamage: -5, killHeal: "x", bossDamage: null };
    assert.equal(s.applyOutgoingMultiplier(100, bad, ctx({ hpFraction: 0, isBossOrElite: true })).damage, 100);
    assert.deepEqual(s.calculateKillRecovery(bad, -10, undefined), { heal: 0, mana: 0 });
    assert.equal(s.calculateCombatRegen(undefined, 100), 0);
});

test("lista kluczy: 20 mechanik podklas + 5 klasowych, bez duplikatów", () => {
    assert.equal(s.SIGNATURE_KEYS.length, 25);
    assert.equal(new Set(s.SIGNATURE_KEYS).size, 25);
});

test("Rozpęd: ładunki zabójstw z rzędu do limitu 5", () => {
    const v = vals({ streakDamage: 6 });
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ killStreak: 0 })).damage, 100);
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ killStreak: 3 })).damage, 118);
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ killStreak: 50 })).damage, 130);
});

test("Czysty strzał: bonus tylko od 90% HP", () => {
    const v = vals({ healthyDamage: 12 });
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ hpFraction: 0.89 })).damage, 100);
    assert.equal(s.applyOutgoingMultiplier(100, v, ctx({ hpFraction: 0.9 })).damage, 112);
});

test("Zaparcie: każdy cios zmniejsza kolejne obrażenia, z limitem ładunków i 50%", () => {
    const v = vals({ braceReduction: 6 });
    const dmg = (stacks) => s.calculateIncomingAdjustment(100, v, { hpFraction: 1, roll: 100, braceStacks: stacks }).damage;
    assert.equal(dmg(0), 100);
    assert.equal(dmg(1), 94);
    assert.equal(dmg(5), 70);
    assert.equal(dmg(99), 70);
    assert.equal(s.calculateIncomingAdjustment(100, vals({ braceReduction: 99 }), { hpFraction: 1, roll: 100, braceStacks: 5 }).damage, 50);
});

test("Przepływ many i Śliskie palce", () => {
    assert.equal(s.calculateManaFlow(vals({ manaFlow: 3 }), 200), 6);
    assert.equal(s.calculateDodgeHeal(vals({ dodgeHeal: 3 }), 1000), 30);
    assert.equal(s.calculateManaFlow(vals({}), 200), 0);
    assert.equal(s.calculateDodgeHeal(undefined, 1000), 0);
});

test("model offline: bez umiejętności jest neutralny", () => {
    const m = s.calculateOfflineSignatureModel(s.emptySignatureValues(), { dodgeChancePercent: 10, maxHp: 1000, incomingPerSecond: 50 });
    assert.equal(m.outgoingMultiplier, 1);
    assert.equal(m.incomingMultiplier, 1);
    assert.equal(m.healingPerSecond, 0);
    assert.equal(m.thornsPerSecond, 0);
    const u = s.calculateOfflineSignatureModel(undefined, undefined);
    assert.equal(u.outgoingMultiplier, 1);
    assert.ok(Number.isFinite(u.healingPerSecond));
});

test("model offline: bonusy działają w oczekiwanym kierunku i z limitami", () => {
    const inputs = { dodgeChancePercent: 20, critMultiplier: 2, maxHp: 1000, incomingPerSecond: 100 };
    const out = s.calculateOfflineSignatureModel(vals({ focusDamage: 4, bossDamage: 10 }), inputs);
    assert.ok(out.outgoingMultiplier > 1.05 && out.outgoingMultiplier < 1.3, String(out.outgoingMultiplier));
    const def = s.calculateOfflineSignatureModel(vals({ enemyWeaken: 99, braceReduction: 99, blockChance: 99 }), inputs);
    assert.ok(def.incomingMultiplier > 0.1 && def.incomingMultiplier < 0.6, String(def.incomingMultiplier));
    const heal = s.calculateOfflineSignatureModel(vals({ combatRegen: 1, thorns: 10 }), inputs);
    assert.equal(heal.healingPerSecond, 10);
    assert.equal(heal.thornsPerSecond, 10);
});
