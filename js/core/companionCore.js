/*
 * Czysta logika towarzyszy (zwierzaków): lista, bonusy, poziomy, karmienie i jaja.
 * Nie dotyka `player`, `window`, localStorage ani DOM – dostaje stan w argumentach,
 * więc da się ją testować samym Node (tests/companionCore.test.js).
 *
 * Stan: { owned: { id: { level, exp, fed, growthRemainingMs } }, activeId, eggs: [{ tier, kills }] }
 * Awans wymaga JEDNOCZEŚNIE pełnego paska EXP (aktywność) i pełnego paska nakarmienia
 * (karmienie przedmiotami). Gdy oba są pełne, zaczyna się WZROST: licznik pozostałego czasu
 * (od 1 godziny na poziom 2 do 7 dni na poziom 10). Nie ma w nim daty z zegara systemowego:
 * licznik zmniejszają tiki gry oraz czas nieobecności zaliczony przez moduł offline. Dopiero po nim
 * towarzysz awansuje. Nadmiar ponad pełny pasek nie jest przechowywany.
 *
 * Bonusy celowo nie pokrywają się z umiejętnościami ani przedmiotami:
 *  - encounterLuck   – mnożnik szans rzadkich spotkań (złoty potwór, skarb, szczęśliwe znalezisko),
 *  - hpRegen         – regeneracja HP poza walką (% maks. HP na sekundę),
 *  - offlineReward   – % dodatkowego złota i EXP za czas offline,
 *  - dungeonKey      – % większa szansa na klucz do lochu,
 *  - baitSave        – % szansy, że przynęta nie zostanie zużyta,
 *  - rareLoot        – % większy łup ze złotych potworów.
 * (getFeedExp zwraca punkty pokarmu, nie EXP.)
 * Każdy bonus rośnie liniowo z poziomem: wartość = max * poziom / MAX_LEVEL.
 */
(function (root) {
    const MAX_LEVEL = 10;
    const HOUR_MS = 60 * 60 * 1000;
    const DAY_MS = 24 * HOUR_MS;

    /* Czas wzrostu do danego poziomu docelowego (2…10). */
    const GROWTH_DURATIONS_MS = Object.freeze({
        2: 1 * HOUR_MS,
        3: 3 * HOUR_MS,
        4: 6 * HOUR_MS,
        5: 12 * HOUR_MS,
        6: 1 * DAY_MS,
        7: 2 * DAY_MS,
        8: 3 * DAY_MS,
        9: 5 * DAY_MS,
        10: 7 * DAY_MS
    });

    const COMPANION_RULES = Object.freeze({
        expPerLevelStep: 250,     // EXP z aktywności do awansu = 250 * poziom²
        feedPerLevelStep: 60,     // nakarmienie do awansu = 60 * poziom
        killExp: 1,               // EXP aktywnego towarzysza za zabicie wroga
        bossKillExp: 10,          // …za zabicie bossa
        gatherExp: 2,             // …za cykl górnictwa/zielarstwa/rybołówstwa
        favoriteFeedFactor: 2,    // pokarm za przedmiot = pierwiastek z jego wartości × 2 (ulubiony)
        otherFeedFactor: 0.5,     // …× 0,5 (inny jadalny); pierwiastek wyrównuje drogie i tanie przedmioty
        minFeedExp: 1,
        eggHatchKills: 1500,      // tyle zabić wykluwa jajo (liczy się jedno jajo naraz)
        maxEggs: 5,
        duplicateExp: 1000,        // duplikat po wykluciu daje tyle EXP-a posiadanemu towarzyszowi
        bossEggChance: 1,         // % na jajo po zabiciu bossa
        chestEggChance: 0.1,      // % na jajo ze skrzyni łowieckiej
        rareEggShare: 15,         // % jaj, które są rzadkie
        offlineKillsPerBoss: 50   // offline nie ma bossów: na jaja liczymy 1 „bossa” na tyle zabójstw (online ≈ 50)
    });

    /* Bonusy: max przy poziomie MAX_LEVEL. */
    const BONUS_INFO = Object.freeze({
        encounterLuck: { icon: "🍀", label: "Szczęście do rzadkich spotkań", unit: "%" },
        hpRegen: { icon: "🩹", label: "Regeneracja poza walką", unit: "% maks. HP/s", decimals: 2 },
        offlineReward: { icon: "🌙", label: "Nagrody offline", unit: "%" },
        dungeonKey: { icon: "🔑", label: "Szansa na klucz lochu", unit: "%" },
        baitSave: { icon: "🎣", label: "Oszczędzanie przynęty", unit: "%" },
        rareLoot: { icon: "✨", label: "Łup ze złotych potworów", unit: "%" }
    });

    const COMPANIONS = Object.freeze([
        {
            id: "fox", tier: "common", icon: "🦊", name: "Lis",
            description: "Przynosi szczęście: częściej trafiasz na złotych potworów, skarby i szczęśliwe znaleziska.",
            bonuses: { encounterLuck: 50 }, favorite: "herb"
        },
        {
            id: "wolf", tier: "common", icon: "🐺", name: "Wilk",
            description: "Pilnuje obozu: leczy Cię, gdy nie walczysz.",
            bonuses: { hpRegen: 0.6 }, favorite: "food"
        },
        {
            id: "owl", tier: "common", icon: "🦉", name: "Sowa",
            description: "Czuwa, gdy śpisz: większe nagrody za czas spędzony offline.",
            bonuses: { offlineReward: 10 }, favorite: "herb"
        },
        {
            id: "dragon", tier: "common", icon: "🐲", name: "Smoczek",
            description: "Wyczuwa skarby lochów: większa szansa na klucze.",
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
            description: "Rzadki towarzysz: leczy poza walką i wzmacnia nagrody offline.",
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

    /* Czas wzrostu do poziomu `targetLevel` w ms. */
    function getGrowthDurationMs(targetLevel) {
        return GROWTH_DURATIONS_MS[Math.min(MAX_LEVEL, Math.max(2, Math.floor(targetLevel)))];
    }

    /* Naprawia stan wczytany z zapisu (brak pól, śmieci, nieznane ID). */
    function normalizeCompanionState(raw, now = Date.now()) {
        const state = createCompanionState();
        if (!raw || typeof raw !== "object") {
            return state;
        }

        if (raw.owned && typeof raw.owned === "object") {
            Object.keys(raw.owned).forEach(id => {
                if (byId[id]) {
                    state.owned[id] = normalizeOwnedEntry(raw.owned[id], now);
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

    /* EXP z aktywności potrzebny, by awansować z poziomu `level` (rośnie z kwadratem poziomu). */
    function getExpForNextLevel(level) {
        const safeLevel = Math.max(1, Math.floor(level));
        return COMPANION_RULES.expPerLevelStep * safeLevel * safeLevel;
    }

    /* Nakarmienie potrzebne, by awansować z poziomu `level`. */
    function getFeedForNextLevel(level) {
        return COMPANION_RULES.feedPerLevelStep * Math.max(1, Math.floor(level));
    }

    /*
     * Naprawia wpis towarzysza. Stary format ({ exp } = łączny EXP, poziom wyliczany
     * z progów) zamieniamy na { level, exp, fed }, żeby nikt nie stracił poziomu.
     */
    function normalizeOwnedEntry(raw, now) {
        let level;
        let exp = Math.max(0, Math.floor(toNumber(raw?.exp)));
        let fed = Math.max(0, Math.floor(toNumber(raw?.fed)));

        if (Number.isFinite(Number(raw?.level)) && raw.level >= 1) {
            level = Math.min(MAX_LEVEL, Math.floor(raw.level));
        } else {
            // Najstarszy format: łączny EXP, poziom z progów 150 × poziom (dawna krzywa).
            level = 1;
            while (level < MAX_LEVEL && exp >= 150 * level) {
                exp -= 150 * level;
                level++;
            }
            fed = 0;
        }

        if (level >= MAX_LEVEL) {
            return { level: MAX_LEVEL, exp: 0, fed: 0, growthRemainingMs: 0 };
        }

        exp = Math.min(exp, getExpForNextLevel(level));
        fed = Math.min(fed, getFeedForNextLevel(level));

        /*
         * Wzrost trwa tylko przy pełnych paskach, więc pełne paski zawsze mają licznik.
         * Stary format (growthEndsAt, data z zegara) przeliczamy jednorazowo na pozostały czas.
         */
        const duration = getGrowthDurationMs(level + 1);
        const bothFull = exp >= getExpForNextLevel(level) && fed >= getFeedForNextLevel(level);
        let growthRemainingMs = 0;
        if (bothFull) {
            if (Number.isFinite(Number(raw?.growthRemainingMs)) && raw.growthRemainingMs > 0) {
                growthRemainingMs = Math.min(duration, Math.floor(raw.growthRemainingMs));
            } else if (Number(raw?.growthEndsAt) > 0) {
                growthRemainingMs = Math.max(1, Math.min(duration, Math.floor(raw.growthEndsAt - now)));
            } else {
                growthRemainingMs = duration;
            }
        }
        return { level, exp, fed, growthRemainingMs };
    }

    /* Postęp wpisu: poziomy, paski i czy czeka tylko na jeden z warunków. */
    function getCompanionProgress(entry) {
        const level = Math.min(MAX_LEVEL, Math.max(1, Math.floor(toNumber(entry?.level, 1))));
        if (level >= MAX_LEVEL) {
            return { level, exp: 0, expToNext: 0, fed: 0, fedToNext: 0, isMax: true, growthRemainingMs: 0, isGrowing: false };
        }
        const growthRemainingMs = Math.max(0, Math.floor(toNumber(entry?.growthRemainingMs)));
        return {
            level,
            exp: Math.max(0, Math.floor(toNumber(entry?.exp))),
            expToNext: getExpForNextLevel(level),
            fed: Math.max(0, Math.floor(toNumber(entry?.fed))),
            fedToNext: getFeedForNextLevel(level),
            isMax: false,
            growthRemainingMs,
            isGrowing: growthRemainingMs > 0
        };
    }

    function getCompanionLevel(state, id) {
        const entry = state?.owned?.[id];
        return entry ? getCompanionProgress(entry).level : 0;
    }

    /* Wartości bonusów danego towarzysza na danym poziomie. */
    function getCompanionBonusValues(id, level) {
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

    /* Bonusy aktywnego towarzysza (wszystkie klucze obecne, domyślnie 0). */
    function getActiveCompanionBonuses(state) {
        const result = Object.fromEntries(Object.keys(BONUS_INFO).map(key => [key, 0]));
        const id = state?.activeId;
        if (id && state.owned?.[id]) {
            Object.assign(result, getCompanionBonusValues(id, getCompanionLevel(state, id)));
        }
        return result;
    }

    /* Gdy oba paski są pełne i wzrost jeszcze nie trwa, zaczyna wzrost. */
    function startGrowthIfReady(entry) {
        const progress = getCompanionProgress(entry);
        if (!progress.isMax && !progress.isGrowing &&
            progress.exp >= progress.expToNext && progress.fed >= progress.fedToNext) {
            entry.growthRemainingMs = getGrowthDurationMs(progress.level + 1);
            return true;
        }
        return false;
    }

    /*
     * Skraca wzrost wszystkich rosnących towarzyszy o `elapsedMs` (czas gry, nie data).
     * Ci, którym licznik dojdzie do zera, awansują: poziom +1, paski i licznik zerują się.
     * Zwraca listę { id, level }.
     */
    function advanceCompanionGrowth(state, elapsedMs) {
        const elapsed = Math.max(0, toNumber(elapsedMs));
        const grown = [];
        Object.keys(state?.owned || {}).forEach(id => {
            const entry = state.owned[id];
            const progress = getCompanionProgress(entry);
            if (!progress.isGrowing || elapsed <= 0) {
                return;
            }
            if (elapsed >= progress.growthRemainingMs) {
                entry.level = progress.level + 1;
                entry.exp = 0;
                entry.fed = 0;
                entry.growthRemainingMs = 0;
                grown.push({ id, level: entry.level });
            } else {
                entry.growthRemainingMs = progress.growthRemainingMs - elapsed;
            }
        });
        return grown;
    }

    /* Dodaje wartość do paska `field` ("exp" lub "fed"); zwraca { added, levelBefore, levelAfter }. */
    function addToBar(state, id, amount, field) {
        const entry = state?.owned?.[id];
        const gain = Math.max(0, Math.floor(toNumber(amount)));
        const levelBefore = entry ? getCompanionProgress(entry).level : 0;
        if (!entry || gain <= 0 || levelBefore >= MAX_LEVEL) {
            return { added: 0, levelBefore, levelAfter: levelBefore, growthStarted: false };
        }
        const progress = getCompanionProgress(entry);
        const limit = field === "exp" ? progress.expToNext : progress.fedToNext;
        const before = entry[field];
        entry[field] = Math.min(limit, before + gain);
        const added = entry[field] - before;
        return { added, levelBefore, levelAfter: levelBefore, growthStarted: startGrowthIfReady(entry) };
    }

    /* EXP z aktywności (zabicia, zawody, duplikat jaja). */
    function addCompanionExp(state, id, amount) {
        return addToBar(state, id, amount, "exp");
    }

    /* Nakarmienie (punkty pokarmu); nadmiar ponad pełny pasek się nie liczy. */
    function addCompanionFeed(state, id, amount) {
        return addToBar(state, id, amount, "fed");
    }

    /* Ile jednostek pokarmu o wartości `unit` jeszcze się przyda (bez marnowania). */
    function getUsefulFeedCount(state, id, unit) {
        const entry = state?.owned?.[id];
        if (!entry || unit <= 0) {
            return 0;
        }
        const progress = getCompanionProgress(entry);
        return progress.isMax || progress.isGrowing ? 0 : Math.ceil(Math.max(0, progress.fedToNext - progress.fed) / unit);
    }

    /* EXP za nakarmienie jednym przedmiotem (item: { type, value }); 0 = nie jadalne. */
    function getFeedExp(id, item) {
        const def = byId[id];
        if (!def || !item) {
            return 0;
        }
        const feedable = new Set(["herb", "food", "fish", "processed_material", "crafting_material", "seed"]);
        if (!feedable.has(item.type)) {
            return 0;
        }
        const value = Math.max(1, toNumber(item.value, 1));
        const factor = item.type === def.favorite
            ? COMPANION_RULES.favoriteFeedFactor
            : COMPANION_RULES.otherFeedFactor;
        // Pierwiastek: drogi przedmiot nie napełnia paska sam, a tani nadal się liczy.
        return Math.max(COMPANION_RULES.minFeedExp, Math.floor(Math.sqrt(value) * factor));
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
                    addCompanionExp(state, def.id, COMPANION_RULES.duplicateExp);
                    hatched.push({ id: def.id, isNew: false, duplicateExp: COMPANION_RULES.duplicateExp });
                } else {
                    state.owned[def.id] = { level: 1, exp: 0, fed: 0, growthRemainingMs: 0 };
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
        COMPANIONS,
        getCompanionDefinition,
        createCompanionState,
        normalizeCompanionState,
        getExpForNextLevel,
        getFeedForNextLevel,
        getGrowthDurationMs,
        advanceCompanionGrowth,
        getCompanionProgress,
        getCompanionLevel,
        getCompanionBonusValues,
        getActiveCompanionBonuses,
        addCompanionExp,
        addCompanionFeed,
        getUsefulFeedCount,
        getFeedExp,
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
