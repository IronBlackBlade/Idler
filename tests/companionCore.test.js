const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../js/core/companionCore");
const talentData = require("../js/data/companionTalents");

const {
    COMPANIONS, COMPANION_RULES, COMPANION_MAX_LEVEL, COMPANION_BONUS_INFO, COMPANION_TALENT_LEVELS,
    createCompanionState, createOwnedEntry, normalizeCompanionState, getCompanionProgress, getExpForNextLevel,
    getCompanionBaseBonusValues, getCompanionBonusValues, getActiveCompanionBonuses,
    addCompanionExp, getFeedMoodMs, getUsefulFeedCount, addCompanionMood, advanceCompanionMood,
    getCompanionTalentOptions, getPendingTalentLevel, getNextTalentLevel, chooseCompanionTalent,
    resetCompanionTalents, rollEggDrop, addEgg, advanceEggs, setActiveCompanion
} = core;

const constant = value => () => value;
const entry = (level, exp = 0, extra = {}) => Object.assign({ level, exp, talents: {}, moodMs: 0 }, extra);
const HOUR = 3600 * 1000;
const HATCH = COMPANION_RULES.eggHatchKills;
const stateWith = (id, e) => ({ owned: { [id]: e }, activeId: id, eggs: [] });

test("jest 8 towarzyszy z unikalnymi ID, 6 zwykłych i 2 rzadkich", () => {
    assert.equal(COMPANIONS.length, 8);
    assert.equal(new Set(COMPANIONS.map(c => c.id)).size, 8);
    assert.equal(COMPANIONS.filter(c => c.tier === "common").length, 6);
    assert.equal(COMPANIONS.filter(c => c.tier === "rare").length, 2);
    COMPANIONS.forEach(c => assert.ok(Object.keys(c.bonuses).length >= 1, c.id));
});

test("Bond EXP: jeden pasek, awans od razu po progu, poziomy 1–10", () => {
    assert.equal(COMPANION_MAX_LEVEL, 10);
    const state = stateWith("fox", createOwnedEntry());
    const need1 = getExpForNextLevel(1);
    let r = addCompanionExp(state, "fox", need1 - 1);
    assert.equal(r.levelsGained, 0);
    assert.equal(state.owned.fox.level, 1);
    r = addCompanionExp(state, "fox", 1);
    assert.equal(r.levelsGained, 1);
    assert.equal(state.owned.fox.level, 2);
    assert.equal(state.owned.fox.exp, 0);

    // progi rosną, a nadwyżka przechodzi na kolejny poziom
    assert.ok(getExpForNextLevel(9) > getExpForNextLevel(2));
    addCompanionExp(state, "fox", getExpForNextLevel(2) + 5);
    assert.equal(state.owned.fox.level, 3);
    assert.equal(state.owned.fox.exp, 5);

    // wiele poziomów naraz aż do maksimum
    let total = 0;
    for (let l = 3; l < 10; l++) { total += getExpForNextLevel(l); }
    r = addCompanionExp(state, "fox", total + 99999);
    assert.equal(state.owned.fox.level, 10);
    assert.equal(state.owned.fox.exp, 0);
    assert.equal(addCompanionExp(state, "fox", 100).added, 0, "na 10 nic już nie rośnie");
    assert.equal(getCompanionProgress(state.owned.fox).isMax, true);
});

test("Bond EXP nie wymaga karmienia ani czasu: sam EXP wystarcza", () => {
    const state = stateWith("wolf", createOwnedEntry());
    addCompanionExp(state, "wolf", getExpForNextLevel(1));
    assert.equal(state.owned.wolf.level, 2);
    assert.equal(state.owned.wolf.moodMs, 0);
    assert.deepEqual(Object.keys(state.owned.wolf).sort(), ["exp", "level", "moodMs", "talents"]);
});

test("bonus bazowy rośnie liniowo do maksimum na poziomie 10", () => {
    COMPANIONS.forEach(def => {
        Object.entries(def.bonuses).forEach(([key, max]) => {
            for (let level = 1; level <= 10; level++) {
                const value = getCompanionBaseBonusValues(def.id, level)[key];
                assert.ok(Math.abs(value - max * level / 10) < 1e-9, def.id + key + level);
            }
        });
    });
    assert.deepEqual(getCompanionBaseBonusValues("fox", 0), {});
});

test("Dobry nastrój: 12 h, ulubione 18 h, limit 24 h", () => {
    const fox = { type: "companion_food", companionFood: "herb" };
    const other = { type: "companion_food", companionFood: "food" };
    assert.equal(getFeedMoodMs("fox", fox), 18 * HOUR);
    assert.equal(getFeedMoodMs("fox", other), 12 * HOUR);
    assert.equal(getFeedMoodMs("fox", { type: "herb" }), 0, "zwykłe zioło to już nie jedzenie");
    assert.equal(getFeedMoodMs("fox", { type: "food" }), 0, "zwykła potrawa to nie karma");
    assert.equal(getFeedMoodMs("fox", { type: "weapon" }), 0);
    assert.equal(getFeedMoodMs("fox", null), 0);

    const state = stateWith("fox", createOwnedEntry());
    assert.equal(addCompanionMood(state, "fox", 12 * HOUR).moodMs, 12 * HOUR);
    assert.equal(addCompanionMood(state, "fox", 12 * HOUR).moodMs, 24 * HOUR);
    const over = addCompanionMood(state, "fox", 12 * HOUR);
    assert.equal(over.added, 0, "limit 24 h");
    assert.equal(state.owned.fox.moodMs, 24 * HOUR);
    assert.equal(getUsefulFeedCount(state, "fox", 12 * HOUR), 0);

    state.owned.fox.moodMs = 10 * HOUR;
    assert.equal(getUsefulFeedCount(state, "fox", 12 * HOUR), 2, "2 × 12 h domyka limit");
    assert.equal(getUsefulFeedCount(state, "fox", 18 * HOUR), 1);
});

test("czas nastroju mija tylko aktywnemu towarzyszowi", () => {
    const state = { owned: { fox: entry(1, 0, { moodMs: 5 * HOUR }), wolf: entry(1, 0, { moodMs: 5 * HOUR }) }, activeId: "fox", eggs: [] };
    advanceCompanionMood(state, 2 * HOUR);
    assert.equal(state.owned.fox.moodMs, 3 * HOUR);
    assert.equal(state.owned.wolf.moodMs, 5 * HOUR);
    advanceCompanionMood(state, 10 * HOUR);
    assert.equal(state.owned.fox.moodMs, 0);
    state.activeId = null;
    assert.equal(advanceCompanionMood(state, HOUR), 0);
});

test("Dobry nastrój daje +25% do aktualnych bonusów, tylko aktywnemu", () => {
    const state = { owned: { fox: entry(10, 0, { moodMs: HOUR }), wolf: entry(10, 0, { moodMs: HOUR }) }, activeId: "fox", eggs: [] };
    const withMood = getActiveCompanionBonuses(state);
    assert.equal(withMood.encounterLuck, 50 * 1.25);
    assert.equal(withMood.hpRegen, 0, "bonusów nieaktywnego Wilka nie ma");

    state.owned.fox.moodMs = 0;
    assert.equal(getActiveCompanionBonuses(state).encounterLuck, 50);
    assert.equal(getActiveCompanionBonuses(state, { ignoreMood: true }).encounterLuck, 50);

    state.owned.fox.moodMs = HOUR;
    assert.equal(getActiveCompanionBonuses(state, { ignoreMood: true }).encounterLuck, 50);

    state.activeId = null;
    Object.values(getActiveCompanionBonuses(state)).forEach(v => assert.equal(v, 0));
});

test("nastrój mnoży też talenty (wszystkie aktualne bonusy)", () => {
    const talent = getCompanionTalentOptions("fox", 3)[0];
    const e = entry(3, 0, { talents: { 3: talent.id }, moodMs: HOUR });
    const base = getCompanionBaseBonusValues("fox", 3).encounterLuck + talent.effects.encounterLuck;
    assert.ok(Math.abs(getCompanionBonusValues("fox", 3, e).encounterLuck - base * 1.25) < 1e-9);
});

test("talenty: każdy towarzysz ma po 2 unikalne talenty na progach 3, 6 i 9", () => {
    assert.deepEqual(COMPANION_TALENT_LEVELS, [3, 6, 9]);
    const allIds = new Set();
    COMPANIONS.forEach(def => {
        const names = new Set();
        const signatures = new Set();
        COMPANION_TALENT_LEVELS.forEach(level => {
            const options = getCompanionTalentOptions(def.id, level);
            assert.equal(options.length, 2, def.id + " poz. " + level);
            options.forEach(t => {
                assert.ok(!allIds.has(t.id), "id globalnie unikalne: " + t.id);
                allIds.add(t.id);
                assert.ok(!names.has(t.name), "nazwa unikalna w obrębie towarzysza: " + t.name);
                names.add(t.name);
                const sig = JSON.stringify(t.effects) + level;
                assert.ok(!signatures.has(sig), "efekt unikalny: " + t.id);
                signatures.add(sig);
                assert.ok(t.description.length > 0);
                Object.keys(t.effects).forEach(key => assert.ok(COMPANION_BONUS_INFO[key], "klucz bonusu: " + key));
            });
            // dwie różne ścieżki do wyboru
            assert.notDeepEqual(Object.keys(options[0].effects), Object.keys(options[1].effects));
        });
    });
    assert.equal(allIds.size, 8 * 6);
    assert.ok(talentData.COMPANION_TALENTS.fox);
});

test("talenty specjalizują, a nie podwajają siły: suma ścieżki ≤ 65% bonusu bazowego, brak bonusów uniwersalnych", () => {
    COMPANIONS.forEach(def => {
        const sums = {};
        COMPANION_TALENT_LEVELS.forEach(level => {
            getCompanionTalentOptions(def.id, level).forEach(t => {
                Object.entries(t.effects).forEach(([key, value]) => { sums[key] = (sums[key] || 0) + value; });
            });
        });
        Object.entries(sums).forEach(([key, sum]) => {
            const pathSum = sum / 2; // jedna ścieżka = 3 talenty z 6 w sumie dla klucza
            if (def.bonuses[key]) {
                assert.ok(pathSum <= def.bonuses[key] * 0.65, def.id + " " + key + ": " + pathSum);
            }
        });
        assert.ok(Object.keys(def.bonuses).length <= 2, "brak bonusów typu +X% do wszystkiego");
    });
});

test("wybór talentu: tylko osiągnięty próg, raz, trwały do resetu", () => {
    const state = stateWith("fox", entry(2));
    const [a3, b3] = getCompanionTalentOptions("fox", 3);
    assert.equal(chooseCompanionTalent(state, "fox", 3, a3.id).ok, false, "poziom za niski");
    assert.equal(getPendingTalentLevel(state.owned.fox), null);
    assert.equal(getNextTalentLevel(state.owned.fox), 3);

    addCompanionExp(state, "fox", getExpForNextLevel(2));
    assert.equal(state.owned.fox.level, 3);
    assert.equal(getPendingTalentLevel(state.owned.fox), 3);
    assert.equal(getNextTalentLevel(state.owned.fox), 6);

    assert.equal(chooseCompanionTalent(state, "fox", 3, "nie_ma").ok, false);
    assert.equal(chooseCompanionTalent(state, "fox", 3, getCompanionTalentOptions("fox", 6)[0].id).ok, false, "talent z innego progu");
    assert.equal(chooseCompanionTalent(state, "wolf", 3, a3.id).ok, false, "nie ten towarzysz");
    assert.equal(chooseCompanionTalent(state, "fox", 4, a3.id).ok, false);
    assert.equal(chooseCompanionTalent(state, "fox", 3, a3.id).ok, true);
    assert.equal(chooseCompanionTalent(state, "fox", 3, b3.id).ok, false, "wybór jest trwały");
    assert.equal(state.owned.fox.talents[3], a3.id);
    assert.equal(getPendingTalentLevel(state.owned.fox), null);

    // trwałość: awanse i normalizacja zapisu nie ruszają wyboru
    addCompanionExp(state, "fox", 100000);
    const reloaded = normalizeCompanionState(JSON.parse(JSON.stringify(state)));
    assert.equal(reloaded.owned.fox.talents[3], a3.id);
    assert.equal(getPendingTalentLevel(reloaded.owned.fox), 6);

    const bonus = getCompanionBonusValues("fox", 3, entry(3, 0, { talents: { 3: a3.id } })).encounterLuck;
    assert.ok(bonus > getCompanionBaseBonusValues("fox", 3).encounterLuck);

    const reset = resetCompanionTalents(state, "fox");
    assert.equal(reset.ok, true);
    assert.equal(reset.cleared, 1);
    assert.deepEqual(state.owned.fox.talents, {});
    assert.equal(chooseCompanionTalent(state, "fox", 3, b3.id).ok, true, "po resecie można wybrać inaczej");
    assert.equal(resetCompanionTalents(state, "nie_ma").ok, false);
});

test("talent poziomu 3 specjalizuje bonus towarzysza w wybraną stronę", () => {
    const [luck, loot] = getCompanionTalentOptions("fox", 3);
    const withLuck = getCompanionBonusValues("fox", 3, entry(3, 0, { talents: { 3: luck.id } }));
    const withLoot = getCompanionBonusValues("fox", 3, entry(3, 0, { talents: { 3: loot.id } }));
    assert.ok(withLuck.encounterLuck > (withLoot.encounterLuck || 0));
    assert.ok(withLoot.rareLoot > (withLuck.rareLoot || 0));
});

test("jaja: szansa zależy od źródła, rzadkie jaja są rzadsze", () => {
    const { bossEggChance, chestEggChance } = COMPANION_RULES;
    assert.ok(bossEggChance > chestEggChance, "boss daje jaja częściej niż skrzynia");
    assert.equal(rollEggDrop("boss", constant(0.99)), null);
    assert.equal(rollEggDrop("boss", constant(0)), "rare");
    const rolls = [bossEggChance / 100 * 0.5, 0.9];
    assert.equal(rollEggDrop("boss", () => rolls.shift()), "common");
    assert.equal(rollEggDrop("chest", constant(chestEggChance / 100 * 1.5)), null);
    assert.equal(rollEggDrop("chest", constant(chestEggChance / 100 * 0.5)), "rare");
});

test("kolejka jaj ma limit", () => {
    const state = createCompanionState();
    for (let i = 0; i < COMPANION_RULES.maxEggs; i++) {
        assert.equal(addEgg(state, "common"), true);
    }
    assert.equal(addEgg(state, "common"), false);
    assert.equal(state.eggs.length, COMPANION_RULES.maxEggs);
});

test("wykluwanie: zabicia wykluwają pierwsze jajo, nadwyżka idzie do następnego", () => {
    const state = createCompanionState();
    addEgg(state, "common");
    addEgg(state, "rare");

    assert.deepEqual(advanceEggs(state, HATCH - 1, constant(0)), []);
    assert.equal(state.eggs[0].kills, HATCH - 1);

    const first = advanceEggs(state, 1 + 30, constant(0));
    assert.equal(first.length, 1);
    assert.equal(first[0].isNew, true);
    assert.equal(first[0].id, "fox");
    assert.equal(state.activeId, "fox", "pierwszy towarzysz zostaje aktywny");
    assert.deepEqual(state.owned.fox, createOwnedEntry());
    assert.equal(state.eggs.length, 1);
    assert.equal(state.eggs[0].kills, 30);

    const second = advanceEggs(state, HATCH - 30, constant(0));
    assert.equal(second[0].id, "eagle");
    assert.equal(state.activeId, "fox", "kolejny nie przejmuje aktywnego miejsca");
    assert.equal(state.eggs.length, 0);
    assert.deepEqual(advanceEggs(state, 500, constant(0)), []);
});

test("duplikat daje Bond EXP zamiast nowego towarzysza i może dać awans", () => {
    const state = createCompanionState();
    state.owned.fox = entry(3);
    addEgg(state, "common");
    const [result] = advanceEggs(state, HATCH, constant(0));
    assert.equal(result.isNew, false);
    assert.equal(result.duplicateExp, COMPANION_RULES.duplicateExp);
    // poziom 3 wymaga 2250, więc 1000 EXP-a zostaje na pasku
    assert.equal(state.owned.fox.level, 3);
    assert.equal(state.owned.fox.exp, COMPANION_RULES.duplicateExp);

    state.owned.owl = entry(1, 0);
    addEgg(state, "common");
    const [dup] = advanceEggs(state, HATCH, constant(0.4)); // owl (3. z 6 zwykłych)
    assert.equal(dup.id, "owl");
    assert.equal(state.owned.owl.level, 2, "1000 EXP: poz. 1 wymaga 250, poz. 2 aż 1000");
    assert.equal(state.owned.owl.exp, 750);
    assert.equal(dup.levelsGained, 1);
});

test("normalizeCompanionState naprawia śmieci z zapisu", () => {
    assert.deepEqual(normalizeCompanionState(undefined), createCompanionState());
    assert.deepEqual(normalizeCompanionState("zepsute"), createCompanionState());

    const state = normalizeCompanionState({
        owned: {
            fox: { level: 99, exp: "5" },
            wolf: { level: 2, exp: -3, moodMs: 99 * HOUR, talents: { 3: "x", 6: "fox_rareLoot_6" } },
            niemamnie: { level: 5 },
            owl: { level: 5, exp: "śmieci" }
        },
        activeId: "niemamnie",
        eggs: [{ tier: "rare", kills: 99999 }, { tier: "x", kills: -4 }, ...Array(10).fill({})]
    });
    assert.equal(state.owned.fox.level, 10);
    assert.equal(state.owned.fox.exp, 0);
    assert.equal(state.owned.wolf.exp, 0);
    assert.equal(state.owned.wolf.moodMs, COMPANION_RULES.moodMaxMs);
    assert.deepEqual(state.owned.wolf.talents, {}, "nieprawidłowe talenty i talenty z progu powyżej poziomu znikają");
    assert.equal(state.owned.niemamnie, undefined);
    assert.equal(state.owned.owl.exp, 0);
    assert.equal(state.activeId, null);
    assert.equal(state.eggs.length, COMPANION_RULES.maxEggs);
    assert.equal(state.eggs[0].kills, HATCH - 1);
    assert.equal(state.eggs[1].tier, "common");
});

test("migracja: stary zapis (fed, growth) nie traci poziomów, a pełny pasek daje awans", () => {
    const old = {
        owned: {
            fox: { level: 4, exp: 120, fed: 90, growthRemainingMs: 0 },
            wolf: { level: 3, exp: getExpForNextLevel(3), fed: 180, growthRemainingMs: 2 * HOUR }, // w trakcie wzrostu
            owl: { level: 2, exp: getExpForNextLevel(2), fed: 40, growthRemainingMs: 0 },           // czekał na nakarmienie
            dragon: { level: 5, exp: 0, fed: 0, growthEndsAt: Date.now() - 1000 },                    // wzrost ukończony (data)
            otter: { level: 10, exp: 0, fed: 0, growthRemainingMs: 0 }
        },
        activeId: "wolf",
        eggs: [{ tier: "common", kills: 700 }]
    };
    const migrated = normalizeCompanionState(old);
    assert.equal(migrated.owned.fox.level, 4);
    assert.equal(migrated.owned.fox.exp, 120, "zdobyty EXP zostaje jako Bond EXP");
    assert.equal(migrated.owned.wolf.level, 4, "pełny pasek + wzrost → należny poziom");
    assert.equal(migrated.owned.owl.level, 3);
    assert.equal(migrated.owned.dragon.level, 5, "poziom nigdy nie maleje");
    assert.equal(migrated.owned.otter.level, 10);
    assert.equal(migrated.activeId, "wolf");
    assert.deepEqual(migrated.eggs, [{ tier: "common", kills: 700 }]);

    Object.values(migrated.owned).forEach(e => {
        ["fed", "growthRemainingMs", "growthEndsAt"].forEach(field => assert.ok(!(field in e), field));
        assert.deepEqual(Object.keys(e).sort(), ["exp", "level", "moodMs", "talents"]);
    });
    // idempotentność
    assert.deepEqual(normalizeCompanionState(JSON.parse(JSON.stringify(migrated))), migrated);

    // poziom nigdy nie spada, nawet przy dziwnych danych
    for (let level = 1; level <= 10; level++) {
        const m = normalizeCompanionState({ owned: { fox: { level, exp: 0, fed: 9999, growthRemainingMs: 5 } } });
        assert.ok(m.owned.fox.level >= level);
    }
});

test("stary format zapisu (łączny EXP z wersji 0.1.50) zamienia się na poziom bez straty", () => {
    const migrated = normalizeCompanionState({ owned: { fox: { exp: 475 } }, activeId: "fox" });
    assert.equal(migrated.owned.fox.level, 3);
    assert.equal(migrated.owned.fox.exp, 25);
});

test("setActiveCompanion: tylko posiadany, null zdejmuje", () => {
    const state = createCompanionState();
    state.owned.fox = entry(1);
    assert.equal(setActiveCompanion(state, "wolf"), false);
    assert.equal(setActiveCompanion(state, "fox"), true);
    assert.equal(state.activeId, "fox");
    assert.equal(setActiveCompanion(state, null), true);
    assert.equal(state.activeId, null);
});
