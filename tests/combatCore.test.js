/* Testy czystej matematyki walki – samym Node, bez przeglądarki. */
const test = require("node:test");
const assert = require("node:assert/strict");
const c = require("../js/core/combatCore.js");

test("getSafeAttributeValue: ujemne, NaN i napisy → bezpieczna liczba", () => {
    assert.equal(c.getSafeAttributeValue(-5), 0);
    assert.equal(c.getSafeAttributeValue("abc"), 0);
    assert.equal(c.getSafeAttributeValue(undefined), 0);
    assert.equal(c.getSafeAttributeValue("7"), 7);
});

test("getSoftCappedAttributeBonus: 0 dla zera, połowa maksimum w punkcie połowy, nigdy ponad maksimum", () => {
    assert.equal(c.getSoftCappedAttributeBonus(0, 50, 100), 0);
    assert.equal(c.getSoftCappedAttributeBonus(-10, 50, 100), 0);
    assert.equal(c.getSoftCappedAttributeBonus(100, 50, 100), 25);
    assert.ok(c.getSoftCappedAttributeBonus(1e9, 50, 100) < 50);
});

test("getSoftCappedAttributeBonus: rośnie monotonicznie", () => {
    let prev = -1;
    for (let v = 0; v <= 1000; v += 25) {
        const cur = c.getSoftCappedAttributeBonus(v, 35, 150);
        assert.ok(cur >= prev);
        prev = cur;
    }
});

test("calculateMaximumHp: wzór 50 + 6*wytrzymałość + 10*(poziom-1)", () => {
    assert.equal(c.calculateMaximumHp(5, 1), 80); // świeża postać w grze: 80 HP
    assert.equal(c.calculateMaximumHp(5, 10), 170);
    assert.equal(c.calculateMaximumHp(0, 1), 50);
    assert.equal(c.calculateMaximumHp(-3, 0), 50);
    assert.equal(c.calculateMaximumHp(5, 2.9), 90);
});

test("wzory atrybutów: wartości bazowe i maksima", () => {
    assert.equal(c.getMaximumManaFromIntelligence(0), 50);
    assert.equal(c.getMaximumManaFromIntelligence(150), 350);
    assert.equal(c.getCritDamageFromLuck(0), 150);
    assert.equal(c.getCritDamageFromLuck(200), 187.5);
    assert.equal(c.getDodgeChanceFromDexterity(250), 17.5);
    assert.equal(c.getDamageReductionFromEndurance(300), 22.5);
    assert.equal(c.getCritChanceFromLuck(150), 17.5);
    assert.equal(c.getLootBonusFromLuck(250), 37.5);
    assert.equal(c.getMeleeCritDamageBonusFromStrength(200), 12.5);
});

test("limity: żaden bonus nie przekracza swojego maksimum", () => {
    const huge = 1e12;
    assert.ok(c.getDodgeChanceFromDexterity(huge) <= 35);
    assert.ok(c.getDamageReductionFromEndurance(huge) <= 45);
    assert.ok(c.getCritChanceFromLuck(huge) <= 35);
    assert.ok(c.getCritDamageFromLuck(huge) <= 225);
    assert.ok(c.getLootBonusFromLuck(huge) <= 75);
});

const base = () => ({
    stats: { strength: 10, dexterity: 20, intelligence: 30, endurance: 5, luck: 0 },
    level: 1,
    hpPercentParts: [0, 0, 0],
    manaPercentParts: [0, 0],
    armorFlat: 0,
    armorPercentParts: [0, 0, 0],
    dodgeParts: [0],
    critChanceParts: [0],
    critDamageParts: [0],
    lootParts: [0]
});

test("composeDerivedStats: świeża postać bez bonusów", () => {
    const r = c.composeDerivedStats(base());
    assert.equal(r.maxHp, 80);
    assert.equal(r.meleeDamage, 8);
    assert.equal(r.rangedDamage, 16);
    assert.equal(r.magicDamage, 24);
    assert.equal(r.armor, 0);
    assert.equal(r.critDamage, 150);
    assert.equal(r.lootBonus, 0);
    assert.equal(r.generalDamage, 0);
});

test("composeDerivedStats: procentowe bonusy HP, many i pancerza", () => {
    const i = base();
    i.hpPercentParts = [10, 5, 5]; // +20%
    i.armorFlat = 100;
    i.armorPercentParts = [10, 10, 0]; // 120%
    i.manaPercentParts = [50, 0];
    const r = c.composeDerivedStats(i);
    assert.equal(r.maxHp, 96);
    assert.equal(r.armor, 120);
    assert.equal(r.maxMana, Math.floor(c.getMaximumManaFromIntelligence(30) * 1.5));
});

test("composeDerivedStats: unik i krytyk mają twardy limit 75%, krytyk min. 100%, łupy min. 0", () => {
    const i = base();
    i.dodgeParts = [500];
    i.critChanceParts = [500];
    i.critDamageParts = [-1000];
    i.lootParts = [-1000];
    const r = c.composeDerivedStats(i);
    assert.equal(r.dodgeChance, 75);
    assert.equal(r.critChance, 75);
    assert.equal(r.critDamage, 100);
    assert.equal(r.lootBonus, 0);
});

test("composeDerivedStats: ujemne składniki nie dają ujemnego pancerza, HP min. 1", () => {
    const i = base();
    i.armorFlat = 10;
    i.armorPercentParts = [-500, 0, 0];
    i.hpPercentParts = [-500, 0, 0];
    const r = c.composeDerivedStats(i);
    assert.equal(r.armor, 0);
    assert.equal(r.maxHp, 1);
});

test("calculateAttackIntervalMs: bonusy skracają odstęp, minimum 100 ms", () => {
    assert.equal(c.calculateAttackIntervalMs(1000, [0, 0, 0]), 1000);
    assert.equal(c.calculateAttackIntervalMs(1000, [25, 0, 0]), 800);
    assert.equal(c.calculateAttackIntervalMs(1000, [10, 10, 5]), 800);
    assert.equal(c.calculateAttackIntervalMs(1000, [100000]), 100);
    assert.equal(c.calculateAttackIntervalMs(1000, undefined), 1000);
});

test("calculateIncomingDamage: pancerz, potem redukcja %, min. 1, limit redukcji 95%", () => {
    assert.equal(c.calculateIncomingDamage(100, 0, 0), 100);
    assert.equal(c.calculateIncomingDamage(100, 30, 0), 70);
    assert.equal(c.calculateIncomingDamage(100, 30, 50), 35);
    assert.equal(c.calculateIncomingDamage(10, 500, 0), 1);
    assert.equal(c.calculateIncomingDamage(1000, 0, 200), 50); // redukcja ucięta do 95%
    assert.equal(c.calculateIncomingDamage(100, "x", "y"), 100);
});

test("applyPercentDamageReduction: bariera zmniejsza obrażenia, nigdy poniżej 1", () => {
    assert.equal(c.applyPercentDamageReduction(100, 25), 75);
    assert.equal(c.applyPercentDamageReduction(1, 90), 1);
});

const hit = (over) =>
    c.resolvePlayerHit({
        baseDamage: 100,
        critChance: 20,
        weaponCritChanceBonus: 0,
        critRoll: 50,
        criticalHitsDisabled: false,
        isMeleeAttack: true,
        meleeCritDamageBonus: 10,
        critDamage: 150,
        crossbowCritDamageBonus: 0,
        bluntDamageBonus: 0,
        ...over
    });

test("resolvePlayerHit: rzut powyżej szansy to zwykłe trafienie, bonus do broni obuchowych", () => {
    assert.deepEqual(hit({}), { damage: 100, isCritical: false });
    assert.deepEqual(hit({ bluntDamageBonus: 20 }), { damage: 120, isCritical: false });
});

test("resolvePlayerHit: krytyk mnoży obrażenia, bonus wręcz tylko dla broni wręcz", () => {
    assert.deepEqual(hit({ critRoll: 10 }), { damage: 160, isCritical: true });
    assert.deepEqual(hit({ critRoll: 10, isMeleeAttack: false }), { damage: 150, isCritical: true });
    assert.deepEqual(hit({ critRoll: 10, isMeleeAttack: false, crossbowCritDamageBonus: 20 }), { damage: 170, isCritical: true });
});

test("resolvePlayerHit: granica szansy jest wyłączna, limit 75% i wyłączone krytyki", () => {
    assert.equal(hit({ critRoll: 19.99 }).isCritical, true);
    assert.equal(hit({ critRoll: 20 }).isCritical, false);
    assert.equal(hit({ critRoll: 20.01 }).isCritical, false);
    assert.equal(hit({ critChance: 500, critRoll: 74.99 }).isCritical, true);
    assert.equal(hit({ critChance: 500, critRoll: 75 }).isCritical, false);
    assert.equal(hit({ critChance: 0, critRoll: 0 }).isCritical, false);
    assert.equal(hit({ critRoll: 0, criticalHitsDisabled: true }).isCritical, false);
});

test("calculateMeleeStatDamage: sztylet ze zręczności, obuchowa z wytrzymałości, reszta z siły", () => {
    const core = require("../js/core/combatCore.js");
    const strong = { strength: 100, dexterity: 5, intelligence: 5, endurance: 5, luck: 5 };
    const agile = { strength: 5, dexterity: 100, intelligence: 5, endurance: 5, luck: 5 };
    const tough = { strength: 5, dexterity: 5, intelligence: 5, endurance: 100, luck: 5 };

    // siła zawsze działa (build sprzed zmiany nic nie traci)
    assert.equal(core.calculateMeleeStatDamage("slashing", strong), 80);
    assert.equal(core.calculateMeleeStatDamage("dagger", strong), 80);
    assert.equal(core.calculateMeleeStatDamage("blunt", strong), 80);

    // slashing ignoruje inne atrybuty
    assert.equal(core.calculateMeleeStatDamage("slashing", agile), 4);
    assert.equal(core.calculateMeleeStatDamage("slashing", tough), 4);

    // sztylet: zręczność w pełni, obuchowa: wytrzymałość w ułamku
    assert.equal(core.calculateMeleeStatDamage("dagger", agile), 80);
    assert.equal(core.calculateMeleeStatDamage("blunt", tough), 100 * 0.8 * core.MELEE_STAT_SCALING.blunt.factor);

    // brak argumentów nie daje NaN
    assert.equal(core.calculateMeleeStatDamage("dagger", undefined), 0);
});
