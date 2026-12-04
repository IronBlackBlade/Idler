const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../js/core/companionCore");

const {
    COMPANIONS, COMPANION_RULES, COMPANION_MAX_LEVEL, createCompanionState, normalizeCompanionState,
    getCompanionProgress, getGrowthDurationMs, advanceCompanionGrowth, getExpForNextLevel, getFeedForNextLevel, addCompanionFeed, getUsefulFeedCount, getCompanionBonusValues, getActiveCompanionBonuses,
    addCompanionExp, getFeedExp, rollEggDrop, addEgg, advanceEggs, setActiveCompanion
} = core;

const constant = value => () => value;

test("jest 8 towarzyszy z unikalnymi ID, 6 zwykłych i 2 rzadkich", () => {
    assert.equal(COMPANIONS.length, 8);
    assert.equal(new Set(COMPANIONS.map(c => c.id)).size, 8);
    assert.equal(COMPANIONS.filter(c => c.tier === "common").length, 6);
    assert.equal(COMPANIONS.filter(c => c.tier === "rare").length, 2);
    COMPANIONS.forEach(c => assert.ok(Object.keys(c.bonuses).length >= 1, c.id));
});

const entry = (level, exp = 0, fed = 0, growthRemainingMs = 0) => ({ level, exp, fed, growthRemainingMs });
const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
// Progi bierzemy z reguł, żeby strojenie balansu nie psuło testów.
const EXP1 = getExpForNextLevel(1);
const FEED1 = getFeedForNextLevel(1);
const HATCH = COMPANION_RULES.eggHatchKills;

test("postęp: progi EXP i nakarmienia rosną z poziomem, maksimum to 10", () => {
    assert.deepEqual(getCompanionProgress(entry(1)), { level: 1, exp: 0, expToNext: EXP1, fed: 0, fedToNext: FEED1, isMax: false, growthRemainingMs: 0, isGrowing: false });
    for (let level = 2; level < COMPANION_MAX_LEVEL; level++) {
        assert.ok(getExpForNextLevel(level) > getExpForNextLevel(level - 1), "EXP rośnie: " + level);
        assert.ok(getFeedForNextLevel(level) > getFeedForNextLevel(level - 1), "pokarm rośnie: " + level);
    }
    assert.equal(getExpForNextLevel(3), COMPANION_RULES.expPerLevelStep * 9, "EXP rośnie z kwadratem poziomu");
    assert.equal(getFeedForNextLevel(3), COMPANION_RULES.feedPerLevelStep * 3);
    assert.deepEqual(getCompanionProgress(entry(10, 5, 5)), { level: 10, exp: 0, expToNext: 0, fed: 0, fedToNext: 0, isMax: true, growthRemainingMs: 0, isGrowing: false });
    assert.equal(getCompanionProgress(null).level, 1);
    assert.equal(getCompanionProgress(entry(99)).level, COMPANION_MAX_LEVEL);
});

test("czas wzrostu: 1 godzina na poziom 2, 7 dni na poziom 10, rośnie z poziomem", () => {
    assert.equal(getGrowthDurationMs(2), HOUR);
    assert.equal(getGrowthDurationMs(10), 7 * DAY);
    for (let level = 3; level <= COMPANION_MAX_LEVEL; level++) {
        assert.ok(getGrowthDurationMs(level) > getGrowthDurationMs(level - 1), "poziom " + level);
    }
});

test("oba paski pełne zaczynają wzrost (licznik), a poziom zmienia się dopiero po jego upływie", () => {
    const state = createCompanionState();
    state.owned.fox = entry(1);

    // sam EXP (ponad próg) nie zaczyna wzrostu
    assert.equal(addCompanionExp(state, "fox", 999999).growthStarted, false);
    assert.deepEqual(state.owned.fox, entry(1, EXP1, 0));

    // nakarmienie domyka paski → licznik na godzinę, poziom jeszcze 1
    assert.equal(addCompanionFeed(state, "fox", FEED1 - 40).growthStarted, false);
    const last = addCompanionFeed(state, "fox", 5000);
    assert.equal(last.added, 40);
    assert.equal(last.growthStarted, true);
    assert.deepEqual(state.owned.fox, entry(1, EXP1, FEED1, HOUR));
    assert.equal(getCompanionProgress(state.owned.fox).isGrowing, true);

    // w trakcie wzrostu nic się nie dokłada ani nie restartuje
    assert.equal(addCompanionExp(state, "fox", 10).added, 0);
    assert.equal(addCompanionFeed(state, "fox", 10).growthStarted, false);

    // licznik maleje o upływający czas gry
    assert.deepEqual(advanceCompanionGrowth(state, HOUR - 1000), []);
    assert.equal(state.owned.fox.growthRemainingMs, 1000);
    assert.equal(state.owned.fox.level, 1);
    assert.deepEqual(advanceCompanionGrowth(state, 0), []);
    assert.deepEqual(advanceCompanionGrowth(state, -5000), [], "ujemny czas nic nie zmienia");
    assert.equal(state.owned.fox.growthRemainingMs, 1000);

    // po upływie: poziom 2, paski i licznik wyzerowane
    assert.deepEqual(advanceCompanionGrowth(state, 1000), [{ id: "fox", level: 2 }]);
    assert.deepEqual(state.owned.fox, entry(2));
    assert.deepEqual(advanceCompanionGrowth(state, 10 * HOUR), []);
});

test("kolejny poziom rośnie dłużej, kilku towarzyszy rośnie niezależnie", () => {
    const state = createCompanionState();
    state.owned.fox = entry(2, getExpForNextLevel(2), getFeedForNextLevel(2) - 1);
    state.owned.owl = entry(1, EXP1, FEED1 - 1);
    addCompanionFeed(state, "fox", 1);
    addCompanionFeed(state, "owl", 1);
    assert.equal(state.owned.fox.growthRemainingMs, 3 * HOUR);
    assert.equal(state.owned.owl.growthRemainingMs, HOUR);
    assert.deepEqual(advanceCompanionGrowth(state, HOUR), [{ id: "owl", level: 2 }]);
    assert.equal(state.owned.fox.growthRemainingMs, 2 * HOUR);
    assert.deepEqual(advanceCompanionGrowth(state, 5 * HOUR), [{ id: "fox", level: 3 }]);
});

test("wzrost nie zależy od daty: ten sam czas gry daje ten sam wynik w dowolnym momencie", () => {
    const realNow = Date.now;
    const run = () => {
        const state = createCompanionState();
        state.owned.fox = entry(1, EXP1, FEED1 - 1);
        addCompanionFeed(state, "fox", 1);
        advanceCompanionGrowth(state, 30 * 60 * 1000);
        return state.owned.fox.growthRemainingMs;
    };
    const normal = run();
    try {
        Date.now = () => realNow() + 400 * DAY;
        assert.equal(run(), normal);
        Date.now = () => 0;
        assert.equal(run(), normal);
    } finally {
        Date.now = realNow;
    }
    assert.equal(normal, 30 * 60 * 1000);
});

test("nadmiar ponad pełny pasek nie jest przechowywany, a w trakcie wzrostu karmienie jest niepotrzebne", () => {
    const state = createCompanionState();
    state.owned.fox = entry(1, EXP1, 0);
    addCompanionExp(state, "fox", EXP1 * 10);
    assert.equal(state.owned.fox.exp, EXP1);
    assert.equal(getUsefulFeedCount(state, "fox", 25), Math.ceil(FEED1 / 25));
    assert.equal(getUsefulFeedCount(state, "fox", FEED1 * 100), 1);
    assert.equal(getUsefulFeedCount(state, "nieznany", 5), 0);
    addCompanionFeed(state, "fox", FEED1);
    assert.equal(getUsefulFeedCount(state, "fox", 5), 0, "rośnie");
});

test("na poziomie 10 nic już nie rośnie", () => {
    const state = createCompanionState();
    state.owned.fox = entry(10);
    assert.equal(addCompanionExp(state, "fox", 500).added, 0);
    assert.equal(addCompanionFeed(state, "fox", 500).added, 0);
    assert.equal(getUsefulFeedCount(state, "fox", 5), 0);
});

test("bonusy rosną liniowo do wartości maksymalnej na poziomie 10", () => {
    assert.equal(getCompanionBonusValues("fox", 10).encounterLuck, 50);
    assert.equal(getCompanionBonusValues("fox", 5).encounterLuck, 25);
    assert.ok(getCompanionBonusValues("fox", 1).encounterLuck > 0);
    assert.equal(getCompanionBonusValues("fox", 99).encounterLuck, 50);
    assert.deepEqual(getCompanionBonusValues("fox", 0), {});
    assert.deepEqual(getCompanionBonusValues("nieznany", 5), {});
    const phoenix = getCompanionBonusValues("phoenix", 10);
    assert.equal(phoenix.hpRegen, 0.3);
    assert.equal(phoenix.offlineReward, 5);
});

test("bonusy aktywnego: bez aktywnego wszystko 0, z aktywnym zależy od EXP", () => {
    const state = createCompanionState();
    assert.ok(Object.values(getActiveCompanionBonuses(state)).every(v => v === 0));

    state.owned.owl = entry(1);
    assert.equal(getActiveCompanionBonuses(state).offlineReward, 0);
    setActiveCompanion(state, "owl");
    assert.equal(getActiveCompanionBonuses(state).offlineReward, 1);
    state.owned.owl = entry(5);
    assert.equal(getActiveCompanionBonuses(state).offlineReward, 5);
    assert.equal(getActiveCompanionBonuses(state).hpRegen, 0);
});

test("karmienie: ulubiona kategoria daje więcej, nieznane przedmioty 0", () => {
    const fav = COMPANION_RULES.favoriteFeedFactor, other = COMPANION_RULES.otherFeedFactor;
    assert.equal(getFeedExp("otter", { type: "fish", value: 100 }), Math.floor(10 * fav));
    assert.equal(getFeedExp("otter", { type: "herb", value: 100 }), Math.floor(10 * other));
    assert.ok(getFeedExp("otter", { type: "fish", value: 100 }) > getFeedExp("otter", { type: "herb", value: 100 }));
    assert.equal(getFeedExp("otter", { type: "herb", value: 1 }), 1);
    // pierwiastek: przedmiot 100× droższy daje tylko 10× więcej pokarmu
    assert.equal(getFeedExp("otter", { type: "fish", value: 10000 }), Math.floor(100 * fav));
    assert.equal(getFeedExp("otter", { type: "weapon", value: 500 }), 0);
    assert.equal(getFeedExp("otter", { type: "potion", value: 60 }), 0);
    assert.equal(getFeedExp("nieznany", { type: "fish", value: 10 }), 0);
    assert.equal(getFeedExp("otter", null), 0);
});

test("jaja: szansa zależy od źródła, rzadkie jaja są rzadsze", () => {
    const { bossEggChance, chestEggChance } = COMPANION_RULES;
    assert.ok(bossEggChance > chestEggChance, "boss daje jaja częściej niż skrzynia");
    assert.equal(rollEggDrop("boss", constant(0.99)), null);
    assert.equal(rollEggDrop("boss", constant(0)), "rare");
    const rolls = [bossEggChance / 100 * 0.5, 0.9];
    assert.equal(rollEggDrop("boss", () => rolls.shift()), "common");
    // tuż pod szansą skrzyni trafia, tuż nad nią nie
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
    assert.equal(state.eggs.length, 1);
    assert.equal(state.eggs[0].kills, 30);

    const second = advanceEggs(state, HATCH - 30, constant(0));
    assert.equal(second[0].id, "eagle");
    assert.equal(state.activeId, "fox", "kolejny nie przejmuje aktywnego miejsca");
    assert.equal(state.eggs.length, 0);
    assert.deepEqual(advanceEggs(state, 500, constant(0)), []);
});

test("duplikat daje EXP zamiast nowego towarzysza", () => {
    const state = createCompanionState();
    state.owned.fox = entry(3);
    addEgg(state, "common");
    const [result] = advanceEggs(state, HATCH, constant(0));
    assert.equal(result.isNew, false);
    assert.equal(state.owned.fox.exp, Math.min(COMPANION_RULES.duplicateExp, getExpForNextLevel(3)));
    assert.equal(state.owned.fox.level, 3, "sam EXP nie awansuje bez nakarmienia");
});

test("normalizeCompanionState naprawia śmieci z zapisu", () => {
    assert.deepEqual(normalizeCompanionState(undefined), createCompanionState());
    assert.deepEqual(normalizeCompanionState("x"), createCompanionState());

    const fixed = normalizeCompanionState({
        owned: { fox: { level: 3, exp: "70.9", fed: 99999 }, smok_nieznany: { exp: 5 }, wolf: null },
        activeId: "smok_nieznany",
        eggs: [{ tier: "xx", kills: 9999 }, null, { tier: "rare", kills: -3 }]
    });
    assert.deepEqual(Object.keys(fixed.owned).sort(), ["fox", "wolf"]);
    assert.deepEqual(fixed.owned.fox, entry(3, 70, getFeedForNextLevel(3)), "fed obcięte do progu poziomu, wzrost zdjęty bez pełnych pasków");
    assert.deepEqual(fixed.owned.wolf, entry(1));
    assert.equal(fixed.activeId, null);
    assert.equal(fixed.eggs.length, 3);
    assert.equal(fixed.eggs[0].tier, "common");
    assert.equal(fixed.eggs[0].kills, COMPANION_RULES.eggHatchKills - 1);
    assert.equal(fixed.eggs[2].kills, 0);

    const kept = normalizeCompanionState({ owned: { owl: { level: 2 } }, activeId: "owl" });
    assert.equal(kept.activeId, "owl");
});

test("normalizacja wzrostu: pełne paski zawsze mają licznik, licznik nie przekracza limitu poziomu", () => {
    const full = { level: 1, exp: EXP1, fed: FEED1 };
    assert.equal(normalizeCompanionState({ owned: { fox: { ...full, growthRemainingMs: 1000 } } }).owned.fox.growthRemainingMs, 1000);
    assert.equal(normalizeCompanionState({ owned: { fox: { ...full, growthRemainingMs: 99 * DAY } } }).owned.fox.growthRemainingMs, HOUR);
    assert.equal(normalizeCompanionState({ owned: { fox: full } }).owned.fox.growthRemainingMs, HOUR, "pełne paski bez licznika → start wzrostu");
    assert.equal(normalizeCompanionState({ owned: { fox: { level: 1, exp: 10, fed: 0, growthRemainingMs: 5 } } }).owned.fox.growthRemainingMs, 0);
});

test("zapis z wersji 0.1.52 (growthEndsAt z daty) zamienia się na pozostały czas", () => {
    const now = 5_000_000_000_000;
    const state = normalizeCompanionState(
        { owned: { fox: { level: 4, exp: getExpForNextLevel(4), fed: getFeedForNextLevel(4), growthEndsAt: now + 2 * HOUR } } },
        now
    );
    assert.equal(state.owned.fox.growthRemainingMs, 2 * HOUR);
    const past = normalizeCompanionState(
        { owned: { fox: { level: 4, exp: getExpForNextLevel(4), fed: getFeedForNextLevel(4), growthEndsAt: now - 5 * HOUR } } },
        now
    );
    assert.equal(past.owned.fox.growthRemainingMs, 1, "minięty termin kończy się przy najbliższym tiku");
    const absurd = normalizeCompanionState(
        { owned: { fox: { level: 1, exp: EXP1, fed: FEED1, growthEndsAt: now + 400 * DAY } } },
        now
    );
    assert.equal(absurd.owned.fox.growthRemainingMs, HOUR);
});

test("stary format zapisu (łączny EXP z wersji 0.1.50 wstępnej) zamienia się na poziom bez straty", () => {
    // dawna krzywa: 150 (1→2) + 300 (2→3) + 25 reszty = poziom 3, 25 EXP, pokarm 0
    const migrated = normalizeCompanionState({ owned: { fox: { exp: 475 } }, activeId: "fox" });
    assert.deepEqual(migrated.owned.fox, entry(3, 25, 0));
    assert.deepEqual(normalizeCompanionState({ owned: { fox: { exp: 999999 } } }).owned.fox, entry(10));
});

test("setActiveCompanion: tylko posiadany, null zdejmuje", () => {
    const state = createCompanionState();
    assert.equal(setActiveCompanion(state, "fox"), false);
    state.owned.fox = entry(1);
    assert.equal(setActiveCompanion(state, "fox"), true);
    assert.equal(state.activeId, "fox");
    assert.equal(setActiveCompanion(state, null), true);
    assert.equal(state.activeId, null);
});
