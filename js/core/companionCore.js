/*
 * Czysta logika towarzyszy (zwierzaków): lista, bonusy, poziomy, talenty, nastrój i jaja.
 * Nie dotyka `player`, `window`, localStorage ani DOM – dostaje stan w argumentach,
 * więc da się ją testować samym Node (tests/companionCore.test.js).
 *
 * Stan: { owned: { id: { level, exp, talents: { "3": talentId, … }, moodMs } }, activeId, eggs: [{ tier, kills }] }
 *
 * Progresja: jeden zasób, EXP więzi (Bond EXP), z aktywności aktywnego towarzysza (zabicia, zawody,
 * duplikat jaja). Po osiągnięciu progu poziom rośnie od razu (1–10), bez karmienia i bez czekania.
 * Nadwyżka EXP-a przechodzi na kolejny poziom.
 *
 * Jedzenie to opcjonalny „Dobry nastrój”: 12 h (ulubione 18 h), limit 24 h, +25% do aktualnych
 * bonusów aktywnego towarzysza. Licznik `moodMs` to pozostały czas (nie data z zegara) i maleje
 * tylko, gdy towarzysz jest aktywny (tiki gry i czas nieobecności).
 *
 * Talenty: na poziomach 3, 6 i 9 wybór jednego z dwóch talentów (js/data/companionTalents.js),
 * trwały do resetu. Talent dodaje stałą wartość do bonusu (specjalizacja ścieżki).
 *
 * Bonusy celowo nie pokrywają się z umiejętnościami ani przedmiotami:
 *  - encounterLuck   – mnożnik szans rzadkich spotkań (złoty potwór, skarb, szczęśliwe znalezisko),
 *  - hpRegen         – regeneracja HP poza walką (% maks. HP na sekundę),
 *  - damageDealt     – większe obrażenia zadawane przeciwnikom (%),
 *  - offlineReward   – % dodatkowego złota i EXP za czas offline,
 *  - offlineGold / offlineExp – j.w., ale tylko złoto albo tylko EXP (talenty Sowy),
 *  - dungeonKey      – % większa szansa na klucz do lochu,
 *  - bossGold        – % dodatkowego złota z bossów,
 *  - bossDamage      – % większe obrażenia przeciw elitom i bossom,
 *  - baitSave        – % szansy, że przynęta nie zostanie zużyta,
 *  - fishTreasure    – % większa szansa na skarb z łowienia,
 *  - rareLoot        – % większy łup ze złotych potworów,
 *  - gatherRare      – % większa szansa na rzadkie materiały (górnictwo, zielarstwo),
 *  - gatherExtra     – % szansy na dodatkową porcję zwykłego materiału.
 * Bazowy bonus rośnie liniowo z poziomem: wartość = max * poziom / MAX_LEVEL.
 */
(function (root) {
    const talentData =
        typeof module !== "undefined" && module.exports
            ? require("../data/companionTalents.js")
            : { COMPANION_TALENT_LEVELS: root.COMPANION_TALENT_LEVELS, COMPANION_TALENTS: root.COMPANION_TALENTS };
    const TALENT_LEVELS = talentData.COMPANION_TALENT_LEVELS;
    const TALENTS = talentData.COMPANION_TALENTS;

    const MAX_LEVEL = 10;
    const HOUR_MS = 60 * 60 * 1000;

    const COMPANION_RULES = Object.freeze({
        expPerLevelStep: 250,     // Bond EXP do awansu = 250 * poziom²
        killExp: 1,               // Bond EXP aktywnego towarzysza za zabicie wroga
        bossKillExp: 10,          // …za zabicie bossa
        gatherExp: 2,             // …za cykl górnictwa/zielarstwa/rybołówstwa
        moodDurationMs: 12 * HOUR_MS,         // jedno karmienie: Dobry nastrój na 12 h
        moodFavoriteDurationMs: 18 * HOUR_MS, // …ulubione jedzenie: 18 h
        moodMaxMs: 24 * HOUR_MS,              // limit kumulacji
        moodBonusPercent: 25,                 // +25% do aktualnych bonusów
        eggHatchKills: 1500,      // tyle zabić wykluwa jajo (liczy się jedno jajo naraz)
        maxEggs: 5,
        duplicateExp: 1000,        // duplikat po wykluciu daje tyle EXP-a posiadanemu towarzyszowi
        bossEggChance: 1,         // % na jajo po zabiciu bossa
        chestEggChance: 0.1,      // % na jajo ze skrzyni łowieckiej
        rareEggShare: 15,         // % jaj, które są rzadkie
        offlineKillsPerBoss: 50   // offline nie ma bossów: na jaja liczymy 1 „bossa” na tyle zabójstw (online ≈ 50)
    });

    /* Bonusy: max przy poziomie MAX_LEVEL (talenty dodają do tych samych kluczy). */
    const BONUS_INFO = Object.freeze({
        encounterLuck: { icon: "🍀", label: "Szczęście do rzadkich spotkań", unit: "%" },
        hpRegen: { icon: "🩹", label: "Regeneracja poza walką", unit: "% maks. HP/s", decimals: 2 },
        damageDealt: { icon: "⚔️", label: "Obrażenia zadawane", unit: "%", decimals: 1 },
        offlineReward: { icon: "🌙", label: "Nagrody offline", unit: "%" },
        offlineGold: { icon: "💰", label: "Złoto offline", unit: "%" },
        offlineExp: { icon: "📘", label: "EXP offline", unit: "%" },
        dungeonKey: { icon: "🔑", label: "Szansa na klucz lochu", unit: "%" },
        bossGold: { icon: "👑", label: "Złoto z bossów", unit: "%" },
        bossDamage: { icon: "🗡️", label: "Obrażenia vs elity i bossy", unit: "%" },
        baitSave: { icon: "🎣", label: "Oszczędzanie przynęty", unit: "%" },
        fishTreasure: { icon: "💎", label: "Skarby z łowienia", unit: "%" },
        rareLoot: { icon: "✨", label: "Łup ze złotych potworów", unit: "%" },
        gatherRare: { icon: "💠", label: "Rzadkie materiały", unit: "%" },
        gatherExtra: { icon: "📦", label: "Dodatkowy zwykły materiał", unit: "%" }
    });

    const COMPANIONS = Object.freeze([
        {
            id: "fox", tier: "common", icon: "🦊", name: "Lis",
            description: "Przynosi szczęście: częściej trafiasz na złotych potworów, skarby i szczęśliwe znaleziska.",
            bonuses: { encounterLuck: 50 }, favorite: "herb"
        },
        {
            id: "wolf", tier: "common", icon: "🐺", name: "Wilk",
            description: "Większe obrażenia i szansa na uratowanie przed śmiercią.",
            bonuses: { damageDealt: 5 }, favorite: "food"
        },
        {
            id: "owl", tier: "common", icon: "🦉", name: "Sowa",
            description: "Czuwa, gdy śpisz: większe nagrody za czas spędzony offline.",
            bonuses: { offlineReward: 10 }, favorite: "herb"
        },
        {
            id: "dragon", tier: "common", icon: "🐲", name: "Smoczek",
            description: "Wyczuwa skarby lochów: więcej kluczy i dodatkowy łup.",
            bonuses: { dungeonKey: 50 }, favorite: "processed_material"
        },
        {
            id: "otter", tier: "common", icon: "🦦", name: "Wydra",
            description: "Dba o wędkę: czasem przynęta nie zostaje zużyta.",
            bonuses: { baitSave: 30 }, favorite: "fish"
        },
        {
            id: "bear", tier: "common", icon: "🐻", name: "Niedźwiedź",
            description: "Wyczuwa najlepszy łup: złoci potwory zostawiają więcej.",
            bonuses: { rareLoot: 50 }, favorite: "crafting_material"
        },
        {
            id: "eagle", tier: "rare", icon: "🦅", name: "Orzeł",
            description: "Rzadki towarzysz: szczęście do spotkań i klucze do lochów.",
            bonuses: { encounterLuck: 25, dungeonKey: 25 }, favorite: "fish"
        },
        {
            id: "phoenix", tier: "rare", icon: "🔥", name: "Feniks",
            description: "Rzadki towarzysz: leczy, gdy HP jest niskie, i wzmacnia nagrody offline.",
            bonuses: { hpRegen: 0.3, offlineReward: 5 }, favorite: "food"
        }
    ]);

    const byId = Object.fromEntries(COMPANIONS.map(c => [c.id, c]));

    function getCompanionDefinition(id) {
        return byId[id] || null;
    }

    function createCompanionState() {
        return { owned: {}, activeId: null, eggs: [] };
    }

    function toNumber(value, fallback = 0) {
        const number = Number(value);
        return Number.isFinite(number) ? number : fallback;
    }

    /* Bond EXP potrzebny, by awansować z poziomu `level` (rośnie z kwadratem poziomu). */
    function getExpForNextLevel(level) {
        const safeLevel = Math.max(1, Math.floor(level));
        return COMPANION_RULES.expPerLevelStep * safeLevel * safeLevel;
    }

    function createOwnedEntry() {
        return { level: 1, exp: 0, talents: {}, moodMs: 0 };
    }

    /* ---------- Talenty ---------- */

    function getAllTalents(companionId) {
        const tiers = TALENTS[companionId] || {};
        return TALENT_LEVELS.flatMap(level => tiers[level] || []);
    }

    /* Dwa talenty do wyboru na danym progu (3, 6, 9); pusta lista dla innych poziomów. */
    function getCompanionTalentOptions(companionId, tierLevel) {
        return (TALENTS[companionId] && TALENTS[companionId][tierLevel]) || [];
    }

    function getCompanionTalentById(companionId, talentId) {
        return getAllTalents(companionId).find(talent => talent.id === talentId) || null;
    }

    /* Zostawia tylko poprawne wybory (próg ≤ poziom, talent istnieje na tym progu). */
    function normalizeTalentChoices(companionId, raw, level) {
        const result = {};
        if (!raw || typeof raw !== "object") {
            return result;
        }
        TALENT_LEVELS.forEach(tierLevel => {
            const talentId = raw[tierLevel];
            if (tierLevel <= level && getCompanionTalentOptions(companionId, tierLevel).some(t => t.id === talentId)) {
                result[tierLevel] = talentId;
            }
        });
        return result;
    }

    /* Najniższy próg talentu, który osiągnięto, ale jeszcze nic na nim nie wybrano (albo null). */
    function getPendingTalentLevel(entry) {
        const level = Math.min(MAX_LEVEL, Math.max(1, Math.floor(toNumber(entry?.level, 1))));
        const chosen = entry?.talents || {};
        return TALENT_LEVELS.find(tierLevel => tierLevel <= level && !chosen[tierLevel]) || null;
    }

    /* Następny próg talentu powyżej aktualnego poziomu (albo null po poziomie 9). */
    function getNextTalentLevel(entry) {
        const level = Math.min(MAX_LEVEL, Math.max(1, Math.floor(toNumber(entry?.level, 1))));
        return TALENT_LEVELS.find(tierLevel => tierLevel > level) || null;
    }

    /* Wybrane talenty jako lista definicji (w kolejności progów). */
    function getChosenTalents(companionId, entry) {
        const chosen = entry?.talents || {};
        return TALENT_LEVELS
            .map(tierLevel => getCompanionTalentById(companionId, chosen[tierLevel]))
            .filter(Boolean);
    }

    /* Wybór talentu: tylko osiągnięty próg, tylko talent z tego progu, raz do resetu. */
    function chooseCompanionTalent(state, id, tierLevel, talentId) {
        const entry = state?.owned?.[id];
        if (!entry) {
            return { ok: false, reason: "Nie masz tego towarzysza." };
        }
        if (!TALENT_LEVELS.includes(tierLevel)) {
            return { ok: false, reason: "Nieprawidłowy próg talentu." };
        }
        if (getCompanionProgress(entry).level < tierLevel) {
            return { ok: false, reason: "Ten talent odblokuje się na poziomie " + tierLevel + "." };
        }
        if (entry.talents && entry.talents[tierLevel]) {
            return { ok: false, reason: "Na tym progu talent jest już wybrany. Zresetuj talenty, by zmienić." };
        }
        if (!getCompanionTalentOptions(id, tierLevel).some(talent => talent.id === talentId)) {
            return { ok: false, reason: "Nie ma takiego talentu na tym progu." };
        }
        entry.talents = Object.assign({}, entry.talents, { [tierLevel]: talentId });
        return { ok: true, reason: "" };
    }

    /* Reset talentów towarzysza (bez kosztów; blokadę w walce stawia warstwa gry). */
    function resetCompanionTalents(state, id) {
        const entry = state?.owned?.[id];
        if (!entry) {
            return { ok: false, cleared: 0, reason: "Nie masz tego towarzysza." };
        }
        const cleared = Object.keys(entry.talents || {}).length;
        entry.talents = {};
        return { ok: true, cleared, reason: "" };
    }

    /* ---------- Normalizacja stanu / migracja ---------- */

    /*
     * Naprawia wpis towarzysza i migruje stare formaty:
     *  - najstarszy ({ exp } = łączny EXP): poziom z dawnych progów 150 × poziom;
     *  - poprzedni (level, exp, fed, growthRemainingMs / growthEndsAt): karmienie i wzrost przestały
     *    istnieć. Zdobyty EXP zostaje Bond EXP-em, a pełny pasek (także tego, kto czekał na
     *    nakarmienie albo rósł) daje awans od razu – poziom nigdy nie maleje.
     * Pola starego systemu (fed, growthRemainingMs, growthEndsAt) nie trafiają do wyniku.
     */
    function normalizeOwnedEntry(raw, id) {
        let level;
        let exp = Math.max(0, Math.floor(toNumber(raw?.exp)));

        if (Number.isFinite(Number(raw?.level)) && raw.level >= 1) {
            level = Math.min(MAX_LEVEL, Math.floor(raw.level));
        } else {
            // Najstarszy format: łączny EXP, poziom z progów 150 × poziom (dawna krzywa).
            level = 1;
            while (level < MAX_LEVEL && exp >= 150 * level) {
                exp -= 150 * level;
                level++;
            }
        }

        while (level < MAX_LEVEL && exp >= getExpForNextLevel(level)) {
            exp -= getExpForNextLevel(level);
            level++;
        }
        if (level >= MAX_LEVEL) {
            exp = 0;
        }

        return {
            level,
            exp,
            talents: normalizeTalentChoices(id, raw?.talents, level),
            moodMs: Math.min(COMPANION_RULES.moodMaxMs, Math.max(0, Math.floor(toNumber(raw?.moodMs))))
        };
    }

    /* Naprawia stan wczytany z zapisu (brak pól, śmieci, nieznane ID). */
    function normalizeCompanionState(raw) {
        const state = createCompanionState();
        if (!raw || typeof raw !== "object") {
            return state;
        }

        if (raw.owned && typeof raw.owned === "object") {
            Object.keys(raw.owned).forEach(id => {
                if (byId[id]) {
                    state.owned[id] = normalizeOwnedEntry(raw.owned[id], id);
                }
            });
        }

        state.activeId = state.owned[raw.activeId] ? raw.activeId : null;

        if (Array.isArray(raw.eggs)) {
            raw.eggs.slice(0, COMPANION_RULES.maxEggs).forEach(egg => {
                const tier = egg?.tier === "rare" ? "rare" : "common";
                state.eggs.push({
                    tier,
                    kills: Math.min(
                        COMPANION_RULES.eggHatchKills - 1,
                        Math.max(0, Math.floor(toNumber(egg?.kills)))
                    )
                });
            });
        }

        return state;
    }

    /* Postęp wpisu: poziom, pasek Bond EXP i pozostały Dobry nastrój. */
    function getCompanionProgress(entry) {
        const level = Math.min(MAX_LEVEL, Math.max(1, Math.floor(toNumber(entry?.level, 1))));
        const moodMs = Math.min(COMPANION_RULES.moodMaxMs, Math.max(0, Math.floor(toNumber(entry?.moodMs))));
        if (level >= MAX_LEVEL) {
            return { level, exp: 0, expToNext: 0, isMax: true, moodMs };
        }
        return {
            level,
            exp: Math.max(0, Math.floor(toNumber(entry?.exp))),
            expToNext: getExpForNextLevel(level),
            isMax: false,
            moodMs
        };
    }

    function getCompanionLevel(state, id) {
        const entry = state?.owned?.[id];
        return entry ? getCompanionProgress(entry).level : 0;
    }

    /* ---------- Bonusy ---------- */

    /* Bazowe bonusy towarzysza na danym poziomie (liniowo 1/10 … 10/10 maksimum). */
    function getCompanionBaseBonusValues(id, level) {
        const def = byId[id];
        const result = {};
        if (!def || level < 1) {
            return result;
        }
        Object.entries(def.bonuses).forEach(([key, max]) => {
            result[key] = (max * Math.min(MAX_LEVEL, level)) / MAX_LEVEL;
        });
        return result;
    }

    /* Suma efektów wybranych talentów (klucz → wartość). */
    function getCompanionTalentBonusValues(id, entry) {
        const result = {};
        getChosenTalents(id, entry).forEach(talent => {
            Object.entries(talent.effects).forEach(([key, value]) => {
                result[key] = (result[key] || 0) + value;
            });
        });
        return result;
    }

    /* Mnożnik z Dobrego nastroju (1 albo 1,25). */
    function getMoodMultiplier(entry) {
        return getCompanionProgress(entry).moodMs > 0 ? 1 + COMPANION_RULES.moodBonusPercent / 100 : 1;
    }

    /*
     * Pełne bonusy towarzysza: (baza + talenty) × nastrój. `entry` może być pominięty
     * (wtedy sama baza danego poziomu), a { ignoreMood: true } pomija mnożnik nastroju.
     */
    function getCompanionBonusValues(id, level, entry, options) {
        const result = getCompanionBaseBonusValues(id, level);
        if (!entry) {
            return result;
        }
        const talents = getCompanionTalentBonusValues(id, entry);
        Object.keys(talents).forEach(key => {
            result[key] = (result[key] || 0) + talents[key];
        });
        const multiplier = options && options.ignoreMood ? 1 : getMoodMultiplier(entry);
        if (multiplier !== 1) {
            Object.keys(result).forEach(key => {
                result[key] *= multiplier;
            });
        }
        return result;
    }

    /* Bonusy aktywnego towarzysza (wszystkie klucze obecne, domyślnie 0); tylko aktywny je daje. */
    function getActiveCompanionBonuses(state, options) {
        const result = Object.fromEntries(Object.keys(BONUS_INFO).map(key => [key, 0]));
        const id = state?.activeId;
        if (id && state.owned?.[id]) {
            const entry = state.owned[id];
            Object.assign(result, getCompanionBonusValues(id, getCompanionLevel(state, id), entry, options));
        }
        return result;
    }

    /* ---------- Bond EXP ---------- */

    /*
     * Dodaje Bond EXP (zabicia, zawody, duplikat jaja). Awansuje od razu, nadwyżka przechodzi dalej.
     * Zwraca { added, levelBefore, levelAfter, levelsGained, pendingTalentLevel }.
     */
    function addCompanionExp(state, id, amount) {
        const entry = state?.owned?.[id];
        const gain = Math.max(0, Math.floor(toNumber(amount)));
        const levelBefore = entry ? getCompanionProgress(entry).level : 0;
        const empty = { added: 0, levelBefore, levelAfter: levelBefore, levelsGained: 0, pendingTalentLevel: null };
        if (!entry || gain <= 0 || levelBefore >= MAX_LEVEL) {
            return empty;
        }
        entry.level = levelBefore;
        entry.exp = getCompanionProgress(entry).exp + gain;
        while (entry.level < MAX_LEVEL && entry.exp >= getExpForNextLevel(entry.level)) {
            entry.exp -= getExpForNextLevel(entry.level);
            entry.level++;
        }
        if (entry.level >= MAX_LEVEL) {
            entry.exp = 0;
        }
        return {
            added: gain,
            levelBefore,
            levelAfter: entry.level,
            levelsGained: entry.level - levelBefore,
            pendingTalentLevel: getPendingTalentLevel(entry)
        };
    }

    /* ---------- Dobry nastrój (jedzenie) ---------- */

    /*
     * Towarzysze jedzą tylko specjalną karmę (przedmioty typu "companion_food" z Gotowania).
     * item.companionFood to grupa karmy; pasująca do ulubionej grupy towarzysza daje dłuższy nastrój.
     */
    const COMPANION_FOOD_TYPE = "companion_food";

    /* Ile ms Dobrego nastroju daje jeden przedmiot; 0 = to nie jest karma. */
    function getFeedMoodMs(id, item) {
        const def = byId[id];
        if (!def || !item || item.type !== COMPANION_FOOD_TYPE) {
            return 0;
        }
        return item.companionFood === def.favorite ? COMPANION_RULES.moodFavoriteDurationMs : COMPANION_RULES.moodDurationMs;
    }

    /* Ile sztuk jedzenia o czasie `unitMs` jeszcze się przyda (limit 24 h, bez marnowania). */
    function getUsefulFeedCount(state, id, unitMs) {
        const entry = state?.owned?.[id];
        if (!entry || unitMs <= 0) {
            return 0;
        }
        const room = COMPANION_RULES.moodMaxMs - getCompanionProgress(entry).moodMs;
        return room <= 0 ? 0 : Math.ceil(room / unitMs);
    }

    /* Dodaje czas nastroju z limitem; zwraca { added, moodMs }. */
    function addCompanionMood(state, id, durationMs) {
        const entry = state?.owned?.[id];
        const add = Math.max(0, Math.floor(toNumber(durationMs)));
        if (!entry || add <= 0) {
            return { added: 0, moodMs: entry ? getCompanionProgress(entry).moodMs : 0 };
        }
        const before = getCompanionProgress(entry).moodMs;
        entry.moodMs = Math.min(COMPANION_RULES.moodMaxMs, before + add);
        return { added: entry.moodMs - before, moodMs: entry.moodMs };
    }

    /* Czas mija tylko aktywnemu towarzyszowi (zegar gry, nie data systemowa). */
    function advanceCompanionMood(state, elapsedMs) {
        const entry = state?.owned?.[state?.activeId];
        const elapsed = Math.max(0, toNumber(elapsedMs));
        if (!entry || elapsed <= 0) {
            return 0;
        }
        const before = getCompanionProgress(entry).moodMs;
        entry.moodMs = Math.max(0, before - elapsed);
        return before - entry.moodMs;
    }

    /* Losowanie jaja za zabicie bossa / skrzynię: null albo "common" / "rare". */
    function rollEggDrop(source, random) {
        const chance = source === "boss" ? COMPANION_RULES.bossEggChance : COMPANION_RULES.chestEggChance;
        if (random() * 100 >= chance) {
            return null;
        }
        return random() * 100 < COMPANION_RULES.rareEggShare ? "rare" : "common";
    }

    /* Dodaje jajo do kolejki; false, gdy kolejka jest pełna. */
    function addEgg(state, tier) {
        if (!state || state.eggs.length >= COMPANION_RULES.maxEggs) {
            return false;
        }
        state.eggs.push({ tier: tier === "rare" ? "rare" : "common", kills: 0 });
        return true;
    }

    /* Wykluwa jajo: losuje gatunek danego poziomu rzadkości. */
    function pickHatchling(tier, random) {
        const pool = COMPANIONS.filter(c => c.tier === tier);
        return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
    }

    /*
     * Zabicia wykluwają pierwsze jajo w kolejce. Zwraca listę wyników wykluć:
     * { id, isNew, duplicateExp }. Nowy towarzysz trafia do `owned`; duplikat daje EXP.
     */
    function advanceEggs(state, kills, random) {
        const hatched = [];
        let remaining = Math.max(0, Math.floor(toNumber(kills)));

        while (remaining > 0 && state.eggs.length > 0) {
            const egg = state.eggs[0];
            const need = COMPANION_RULES.eggHatchKills - egg.kills;
            const used = Math.min(need, remaining);
            egg.kills += used;
            remaining -= used;

            if (egg.kills >= COMPANION_RULES.eggHatchKills) {
                state.eggs.shift();
                const def = pickHatchling(egg.tier, random);
                if (state.owned[def.id]) {
                    const gained = addCompanionExp(state, def.id, COMPANION_RULES.duplicateExp);
                    hatched.push({
                        id: def.id, isNew: false, duplicateExp: COMPANION_RULES.duplicateExp,
                        levelAfter: gained.levelAfter, levelsGained: gained.levelsGained
                    });
                } else {
                    state.owned[def.id] = createOwnedEntry();
                    if (!state.activeId) {
                        state.activeId = def.id;
                    }
                    hatched.push({ id: def.id, isNew: true, duplicateExp: 0 });
                }
            }
        }

        return hatched;
    }

    /* Ustawia aktywnego towarzysza (null = nikt); false, gdy go nie posiadasz. */
    function setActiveCompanion(state, id) {
        if (id === null) {
            state.activeId = null;
            return true;
        }
        if (!state.owned[id]) {
            return false;
        }
        state.activeId = id;
        return true;
    }

    const api = {
        COMPANION_MAX_LEVEL: MAX_LEVEL,
        COMPANION_RULES,
        COMPANION_BONUS_INFO: BONUS_INFO,
        COMPANION_TALENT_LEVELS: TALENT_LEVELS,
        COMPANIONS,
        getCompanionDefinition,
        createCompanionState,
        createOwnedEntry,
        normalizeCompanionState,
        getExpForNextLevel,
        getCompanionProgress,
        getCompanionLevel,
        getCompanionBaseBonusValues,
        getCompanionTalentBonusValues,
        getCompanionBonusValues,
        getActiveCompanionBonuses,
        getMoodMultiplier,
        addCompanionExp,
        getFeedMoodMs,
        getUsefulFeedCount,
        addCompanionMood,
        advanceCompanionMood,
        getCompanionTalentOptions,
        getCompanionTalentById,
        getPendingTalentLevel,
        getNextTalentLevel,
        getChosenTalents,
        chooseCompanionTalent,
        resetCompanionTalents,
        rollEggDrop,
        addEgg,
        advanceEggs,
        setActiveCompanion
    };

    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }

    Object.assign(root, api);
})(typeof globalThis !== "undefined" ? globalThis : this);
