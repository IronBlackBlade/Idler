/*
 * Towarzysze – część zależna od stanu gry (player, ekwipunek, zdarzenia walki).
 * Czysta logika (dane, poziomy, jaja) jest w js/core/companionCore.js.
 *
 * Źródła Bond EXP-a aktywnego towarzysza: zabicia wrogów, cykle zawodów i duplikaty jaj.
 * Jedzenie daje opcjonalny „Dobry nastrój” (+25% bonusów), talenty wybiera się na poziomach 3/6/9.
 * Jaja wypadają z bossów i skrzyń łowieckich, a wykluwają się od zabić.
 * Bonusy aktywnego towarzysza podpinamy przez funkcje getCompanion…, którymi
 * posługują się randomEncounters.js, fishing.js i offlineManager.js.
 */
let companionStateRef = null;

function getCompanionState() {
    if (!player.companions || companionStateRef !== player.companions) {
        player.companions = normalizeCompanionState(player.companions, Date.now());
        companionStateRef = player.companions;
    }
    return player.companions;
}

/*
 * Podczas rozliczania nieobecności mnożnik nastroju liczymy proporcjonalnie do czasu, który
 * faktycznie trwał (null = zwykłe liczenie według aktualnego nastroju).
 */
let companionOfflineMoodMultiplier = null;

/* Wartość bonusu aktywnego towarzysza (0, gdy nikt nie jest aktywny). */
function getCompanionBonus(key) {
    const state = getCompanionState();
    if (companionOfflineMoodMultiplier !== null) {
        const raw = Number(getActiveCompanionBonuses(state, { ignoreMood: true })[key]) || 0;
        return raw * companionOfflineMoodMultiplier;
    }
    return Number(getActiveCompanionBonuses(state)[key]) || 0;
}

/* Mnożnik szansy rzadkich spotkań (1 = bez bonusu). */
function getCompanionEncounterLuckMultiplier() {
    return 1 + getCompanionBonus("encounterLuck") / 100;
}

function notifyCompanion(message, type = "success") {
    if (typeof showNotification === "function") {
        showNotification(message, type);
    }
    if (typeof addSystemLog === "function") {
        addSystemLog(message, "reward");
    }
}

function refreshCompanionsScreen() {
    if (typeof renderCompanionsScreen === "function") {
        renderCompanionsScreen();
    }
}

function describeCompanionLevelUp(id, level) {
    const def = getCompanionDefinition(id);
    return def ? def.icon + " " + def.name + " awansował na poziom " + level + "!" : "";
}

/* Czas w formacie „1 d 3 godz. 20 min”. */
function formatCompanionDuration(milliseconds) {
    const totalMinutes = Math.max(1, Math.ceil(milliseconds / 60000));
    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    const minutes = totalMinutes % 60;
    const parts = [];
    if (days) { parts.push(days + " d"); }
    if (hours) { parts.push(hours + " godz."); }
    if (minutes && days === 0) { parts.push(minutes + " min"); }
    return parts.join(" ") || "1 min";
}

/* Powiadomienia po zdobyciu Bond EXP-a: awans i próg talentu do wyboru. */
function announceCompanionExpResult(id, result) {
    if (!result || result.levelsGained <= 0) {
        return;
    }
    notifyCompanion(describeCompanionLevelUp(id, result.levelAfter));
    if (result.pendingTalentLevel) {
        const def = getCompanionDefinition(id);
        notifyCompanion("🌟 " + def.name + ": wybierz talent (poz. " + result.pendingTalentLevel + ") w zakładce Towarzysze.");
    }
    if (typeof saveGame === "function") {
        saveGame();
    }
    refreshCompanionsScreen();
}

/*
 * Dobry nastrój to licznik pozostałego czasu, a nie data z zegara: skraca go czas gry (tiki liczone
 * zegarem monotonicznym) oraz czas nieobecności zaliczony przez moduł offline. Maleje tylko
 * aktywnemu towarzyszowi.
 */
let companionMoodLastTickAt = null;
const COMPANION_MAX_TICK_MS = 60000;

function tickCompanionMood() {
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    const last = companionMoodLastTickAt;
    companionMoodLastTickAt = now;
    if (last === null) {
        return 0;
    }
    return advanceCompanionMood(getCompanionState(), Math.min(COMPANION_MAX_TICK_MS, Math.max(0, now - last)));
}

/* Bond EXP dla aktywnego towarzysza. */
function grantActiveCompanionExp(amount) {
    const state = getCompanionState();
    if (!state.activeId) {
        return;
    }
    announceCompanionExpResult(state.activeId, addCompanionExp(state, state.activeId, amount));
}

function announceHatched(hatched) {
    hatched.forEach(result => {
        const def = getCompanionDefinition(result.id);
        if (!def) {
            return;
        }
        if (result.isNew) {
            notifyCompanion("🥚 Jajo się wykluło! Nowy towarzysz: " + def.icon + " " + def.name + ".");
        } else {
            notifyCompanion(
                "🥚 Z jaja wykluł się " + def.icon + " " + def.name +
                ", którego już masz: +" + result.duplicateExp + " EXP więzi."
            );
            if (result.levelsGained > 0) {
                notifyCompanion(describeCompanionLevelUp(result.id, result.levelAfter));
            }
        }
    });
}

/* Zabicie wroga: EXP towarzysza i postęp wykluwania jaja. */
function onCompanionEnemyKilled(wasBoss) {
    const rules = COMPANION_RULES;
    grantActiveCompanionExp(wasBoss ? rules.bossKillExp : rules.killExp);
    const hatched = advanceEggs(getCompanionState(), 1, Math.random);
    if (hatched.length > 0) {
        announceHatched(hatched);
        refreshCompanionsScreen();
    }
}

/* Szansa na jajo z bossa lub skrzyni. */
function tryDropCompanionEgg(source) {
    const tier = rollEggDrop(source, Math.random);
    if (!tier) {
        return null;
    }
    if (!addEgg(getCompanionState(), tier)) {
        if (typeof addSystemLog === "function") {
            addSystemLog("🥚 Znalazłeś jajo, ale masz już pełną kolejkę jaj.", "reward");
        }
        return null;
    }
    notifyCompanion(tier === "rare" ? "🥚✨ Znalazłeś rzadkie jajo!" : "🥚 Znalazłeś jajo towarzysza!");
    refreshCompanionsScreen();
    return tier;
}

/*
 * Karmienie: oddajesz `quantity` sztuk przedmiotu, aktywny towarzysz dostaje „Dobry nastrój”
 * (12 h, ulubione 18 h; limit 24 h). Zabieramy tylko tyle sztuk, ile mieści się w limicie.
 * Zwraca { ok, used, addedMs, moodMs, reason }.
 */
function feedCompanion(id, itemId, quantity = 1) {
    const state = getCompanionState();
    const wanted = Math.max(1, Math.floor(Number(quantity) || 1));
    const fail = reason => ({ ok: false, used: 0, addedMs: 0, moodMs: 0, reason });

    if (!state.owned[id]) {
        return fail("Nie masz tego towarzysza.");
    }
    if (state.activeId !== id) {
        return fail("Dobry nastrój działa tylko na aktywnego towarzysza. Najpierw go aktywuj.");
    }

    const unitMs = getFeedMoodMs(id, items[itemId]);
    if (unitMs <= 0) {
        return fail("Towarzysz tego nie zje.");
    }

    const useful = getUsefulFeedCount(state, id, unitMs);
    if (useful <= 0) {
        return fail("Towarzysz ma już maksymalny Dobry nastrój (" + formatCompanionDuration(COMPANION_RULES.moodMaxMs) + ").");
    }

    if (getInventoryItemQuantity(itemId) < wanted) {
        return fail("Masz za mało tego przedmiotu.");
    }

    const used = Math.min(wanted, useful);
    removeItemFromInventory(itemId, used);
    const result = addCompanionMood(state, id, unitMs * used);

    if (typeof saveGame === "function") {
        saveGame();
    }
    refreshCompanionsScreen();
    return { ok: true, used, addedMs: result.added, moodMs: result.moodMs, reason: "" };
}

function isCompanionInCombat() {
    return typeof isFighting !== "undefined" && isFighting === true;
}

/* Wybór talentu na osiągniętym progu (3/6/9). Wybór jest trwały do resetu. */
function selectCompanionTalent(id, tierLevel, talentId) {
    const result = chooseCompanionTalent(getCompanionState(), id, tierLevel, talentId);
    if (result.ok) {
        const talent = getCompanionTalentById(id, talentId);
        notifyCompanion("🌟 Wybrano talent: " + talent.icon + " " + talent.name + ".");
        if (typeof saveGame === "function") {
            saveGame();
        }
        refreshCompanionsScreen();
    }
    return result;
}

/* Reset talentów: za darmo, ale tylko poza walką (żeby testować build bez kary). */
function resetCompanionTalentsFree(id) {
    if (isCompanionInCombat()) {
        return { ok: false, cleared: 0, reason: "Talenty można zresetować tylko poza walką." };
    }
    const result = resetCompanionTalents(getCompanionState(), id);
    if (result.ok) {
        if (typeof saveGame === "function") {
            saveGame();
        }
        refreshCompanionsScreen();
    }
    return result;
}

/* Zmiana aktywnego towarzysza – tylko poza walką. */
function activateCompanion(id) {
    if (typeof isFighting !== "undefined" && isFighting === true) {
        return { ok: false, reason: "Towarzysza można zmienić tylko poza walką." };
    }
    if (!setActiveCompanion(getCompanionState(), id)) {
        return { ok: false, reason: "Nie masz tego towarzysza." };
    }
    if (typeof saveGame === "function") {
        saveGame();
    }
    refreshCompanionsScreen();
    return { ok: true, reason: "" };
}

/* Regeneracja poza walką (Wilk, Feniks). Zwraca wyleczone HP. */
function applyCompanionRestingRegen(seconds = 1) {
    const percent = getCompanionBonus("hpRegen");
    if (percent <= 0 || player.hp <= 0) {
        return 0;
    }
    if (typeof isFighting !== "undefined" && isFighting === true) {
        return 0;
    }
    if (typeof isRespawning !== "undefined" && isRespawning === true) {
        return 0;
    }
    const maxHp = getDerivedStats().maxHp;
    if (player.hp >= maxHp) {
        return 0;
    }
    const heal = Math.max(1, Math.round((maxHp * percent / 100) * seconds));
    const before = player.hp;
    player.hp = Math.min(maxHp, player.hp + heal);
    return player.hp - before;
}

/* ---------- Offline ---------- */

/*
 * Moduły offline (walka, górnictwo, zielarstwo, łowienie) zgłaszają tu, ile zabić, bossów,
 * skrzyń i cykli zaliczyły. Na tej podstawie towarzysz zdobywa EXP, jaja i wykluwa się.
 */
let offlineCompanionStats = { kills: 0, bossKills: 0, chests: 0, cycles: 0 };

function beginOfflineCompanionStats() {
    offlineCompanionStats = { kills: 0, bossKills: 0, chests: 0, cycles: 0 };
    offlineFoxReport = null;
    offlineWolfRescues = 0;
    offlinePhoenixHeals = 0;
    offlineDragonReport = null;
}

function recordOfflineCompanionStats(partial) {
    Object.keys(offlineCompanionStats).forEach(key => {
        offlineCompanionStats[key] += Math.max(0, Math.floor(Number(partial?.[key]) || 0));
    });
}

const COMPANION_MAX_OFFLINE_EGG_ROLLS = 5000;

/* Jaka część nieobecności przypadała na Dobry nastrój aktywnego towarzysza (0–1). */
let companionOfflineMoodShare = 0;

/*
 * Postęp towarzyszy za czas nieobecności: czas Dobrego nastroju, Bond EXP aktywnego,
 * jaja z bossów i skrzyń oraz wykluwanie od zabójstw. Zwraca wiersze do raportu.
 */
function applyCompanionOfflineProgress(awayMilliseconds) {
    const state = getCompanionState();
    const stats = [];
    const rules = COMPANION_RULES;
    const counts = offlineCompanionStats;
    const away = Math.max(0, Number(awayMilliseconds) || 0);

    // 1. Dobry nastrój: bonus działał przez część nieobecności, potem czas mija aktywnemu.
    const activeEntry = state.activeId ? state.owned[state.activeId] : null;
    const moodBefore = activeEntry ? getCompanionProgress(activeEntry).moodMs : 0;
    companionOfflineMoodShare = away > 0 ? Math.min(1, moodBefore / away) : 0;
    if (moodBefore > 0 && away > 0) {
        advanceCompanionMood(state, away);
        const left = getCompanionProgress(activeEntry).moodMs;
        stats.push({
            label: "😊 Dobry nastrój",
            value: left > 0 ? "jeszcze " + formatCompanionDuration(left) : "minął"
        });
    }

    // 1b. Skrytki Lisa naliczone podczas walki offline.
    if (offlineFoxReport && offlineFoxReport.caches > 0) {
        stats.push({ label: "🐾 Skrytki Lisa", value: offlineFoxReport.caches, prefix: "+" });
        Object.entries(offlineFoxReport.items).forEach(([itemId, quantity]) => {
            stats.push({ label: "🐾 " + (items[itemId]?.name || itemId), value: quantity, prefix: "+" });
        });
        if (offlineFoxReport.gold > 0) {
            stats.push({ label: "🐾 Złoto ze skrytek", value: offlineFoxReport.gold, prefix: "+" });
        }
    }
    offlineFoxReport = null;

    // 1c. Uratowania przez Wilka w walce offline.
    if (offlineWolfRescues > 0) {
        stats.push({ label: "🐺 Wilk uratował Cię przed śmiercią", value: offlineWolfRescues, prefix: "+" });
    }
    offlineWolfRescues = 0;

    // 1d. Leczenia Feniksa (Ostatni płomień) w walce offline.
    if (offlinePhoenixHeals > 0) {
        stats.push({ label: "🔥 Feniks uleczył Cię (Ostatni płomień)", value: offlinePhoenixHeals, prefix: "+" });
    }
    offlinePhoenixHeals = 0;

    // 1e. Smoczy skarbiec w lochach offline.
    if (offlineDragonReport && (offlineDragonReport.gold > 0 || Object.keys(offlineDragonReport.items).length > 0)) {
        if (offlineDragonReport.gold > 0) {
            stats.push({ label: "🐲 Złoto ze Smoczego skarbca", value: offlineDragonReport.gold, prefix: "+" });
        }
        Object.entries(offlineDragonReport.items).forEach(([itemId, quantity]) => {
            stats.push({ label: "🐲 " + (items[itemId]?.name || itemId), value: quantity, prefix: "+" });
        });
    }
    offlineDragonReport = null;

    // 2. Bond EXP aktywnego towarzysza.
    const exp = counts.kills * rules.killExp + counts.bossKills * rules.bossKillExp + counts.cycles * rules.gatherExp;
    if (state.activeId && exp > 0) {
        const result = addCompanionExp(state, state.activeId, exp);
        if (result.added > 0) {
            stats.push({ label: "EXP więzi towarzysza", value: result.added, prefix: "+" });
        }
        if (result.levelsGained > 0) {
            const def = getCompanionDefinition(state.activeId);
            stats.push({ label: def.icon + " " + def.name + " awansował", value: "poz. " + result.levelAfter });
            if (result.pendingTalentLevel) {
                stats.push({ label: "🌟 Talent do wyboru", value: "poz. " + result.pendingTalentLevel });
            }
        }
    }

    // 3. Jaja z bossów i skrzyń.
    let eggsFound = 0;
    // Offline nie losuje bossów, a jaja są głównie z nich, więc na rzut jaja liczymy też
    // „wirtualnych” bossów: 1 na ok. 50 zabójstw (tyle średnio zajmuje boss online).
    const bossRolls = counts.bossKills + Math.floor(counts.kills / rules.offlineKillsPerBoss);
    [["boss", bossRolls], ["chest", counts.chests]].forEach(([source, count]) => {
        for (let i = 0; i < Math.min(count, COMPANION_MAX_OFFLINE_EGG_ROLLS); i++) {
            const tier = rollEggDrop(source, Math.random);
            if (tier && addEgg(state, tier)) {
                eggsFound++;
            }
        }
    });
    if (eggsFound > 0) {
        stats.push({ label: "Znalezione jaja", value: eggsFound, prefix: "+" });
    }

    // 4. Wykluwanie od zabójstw.
    advanceEggs(state, counts.kills, Math.random).forEach(result => {
        const def = getCompanionDefinition(result.id);
        stats.push({
            label: "🥚 Wykluł się " + def.icon + " " + def.name,
            value: result.isNew ? "nowy" : "+" + result.duplicateExp + " EXP"
        });
        if (!result.isNew && result.levelsGained > 0) {
            stats.push({ label: def.icon + " " + def.name + " awansował", value: "poz. " + result.levelAfter });
        }
    });

    beginOfflineCompanionStats();
    return stats;
}

function formatCompanionPercent(percent) {
    return percent.toFixed(1).replace(".", ",") + "%";
}

/*
 * Premie offline Sowy/Feniksa (dodatkowe złoto i EXP proporcjonalne do zdobytego offline)
 * oraz leczenie Wilka/Feniksa, gdy gracz nie walczył. Dobry nastrój liczy się proporcjonalnie
 * do czasu, który faktycznie trwał podczas nieobecności. `progressStats` to wiersze z
 * applyCompanionOfflineProgress. Zwraca sekcję raportu albo null.
 */
function applyCompanionOfflineBonus(before, activityType, durationMilliseconds, progressStats = []) {
    const state = getCompanionState();
    const def = getCompanionDefinition(state.activeId);
    const stats = progressStats.slice();

    companionOfflineMoodMultiplier = 1 + (COMPANION_RULES.moodBonusPercent / 100) * companionOfflineMoodShare;
    try {
        if (def) {
            const rewardPercent = getCompanionBonus("offlineReward");
            const goldPercent = rewardPercent + getCompanionBonus("offlineGold");
            const expPercent = rewardPercent + getCompanionBonus("offlineExp");

            if (goldPercent > 0 || expPercent > 0) {
                const goldGain = Math.max(0, (Number(player.gold) || 0) - before.gold);
                const expGain = Math.max(0, getOfflineTotalExperience() - before.totalExperience);
                const bonusGold = Math.floor(goldGain * goldPercent / 100);
                const bonusExp = Math.floor(expGain * expPercent / 100);

                if (bonusGold > 0) {
                    player.gold += bonusGold;
                    stats.push({ label: "Dodatkowe złoto (+" + formatCompanionPercent(goldPercent) + ")", value: bonusGold, prefix: "+" });
                }
                if (bonusExp > 0) {
                    player.exp += bonusExp;
                    if (typeof checkLevelUp === "function") {
                        checkLevelUp();
                    }
                    stats.push({ label: "Dodatkowy EXP (+" + formatCompanionPercent(expPercent) + ")", value: bonusExp, prefix: "+" });
                }
            }

            if (activityType !== "combat" && getCompanionBonus("hpRegen") > 0) {
                const healed = applyCompanionRestingRegen(Math.max(0, durationMilliseconds) / 1000);
                if (healed > 0) {
                    stats.push({ label: "Wyleczone HP", value: healed, prefix: "+" });
                }
            }
        }
    } finally {
        companionOfflineMoodMultiplier = null;
        companionOfflineMoodShare = 0;
    }

    if (stats.length === 0) {
        return null;
    }
    return def
        ? { icon: def.icon, title: "Towarzysz: " + def.name, stats }
        : { icon: "🐾", title: "Towarzysze", stats };
}

/* ---------- Zdolności specjalne towarzyszy ---------- */

/*
 * Każdy towarzysz może mieć unikalną zdolność uruchamianą automatycznie.
 * Poziomy zdolności odpowiadają poziomom towarzysza: 1 (podstawa), 5 i 10 (ulepszenia).
 * Dane stanu zdolności trzymamy osobno (player.companionAbilities), żeby nie zmieniać
 * struktury zapisu towarzyszy.
 */
const COMPANION_ABILITIES = Object.freeze({
    fox: Object.freeze({
        id: "fox_trail",
        icon: "🐾",
        name: "Tropiciel skarbów",
        description:
            "Lis zbiera trop za zabite potwory. Gdy trop się zapełni, wywęszy skrytkę: " +
            "gwarantowany łup z tabeli łupów potwora i złoto.",
        condition:
            "Zabijaj potwory w lokacjach i lochach: +1 trop, złoty potwór +5, boss 0.",
        describeTier: tier =>
            "skrytka co " + tier.trailNeeded + " tropu, złoto ×" + tier.goldMultiplier +
            (tier.secondItemChance > 0 ? ", " + tier.secondItemChance + "% na drugi przedmiot" : ""),
        tiers: Object.freeze([
            Object.freeze({ level: 1, trailNeeded: 40, goldMultiplier: 3, secondItemChance: 0 }),
            Object.freeze({ level: 5, trailNeeded: 32, goldMultiplier: 4, secondItemChance: 0 }),
            Object.freeze({ level: 10, trailNeeded: 25, goldMultiplier: 4, secondItemChance: 25 })
        ])
    }),
    wolf: Object.freeze({
        id: "wolf_instinct",
        icon: "🐺",
        name: "Instynkt przetrwania",
        description:
            "Gdy cios miałby Cię zabić, Wilk może w ostatniej chwili uratować Ci życie " +
            "i zostawić Cię przy życiu z częścią zdrowia.",
        condition:
            "Aktywuje się automatycznie przy śmiertelnym ciosie (po zdolnościach ratunkowych klasy), " +
            "o ile Wilk jest aktywny i minął cooldown 5 minut.",
        describeTier: tier =>
            "szansa " + tier.chance + "%, HP po uratowaniu: " +
            (tier.healPercent > 0 ? tier.healPercent + "% maks. HP" : "1 HP") +
            ", cooldown 5 min",
        tiers: Object.freeze([
            Object.freeze({ level: 1, chance: 5, healPercent: 0, cooldownSeconds: 300 }),
            Object.freeze({ level: 5, chance: 10, healPercent: 10, cooldownSeconds: 300 }),
            Object.freeze({ level: 10, chance: 15, healPercent: 20, cooldownSeconds: 300 })
        ])
    }),
    phoenix: Object.freeze({
        id: "phoenix_last_flame",
        icon: "🔥",
        name: "Ostatni płomień",
        description:
            "Gdy zdrowie spadnie poniżej 30% maksymalnego HP, Feniks automatycznie Cię leczy. " +
            "Nie chroni przed ciosem, który zabija od razu.",
        condition:
            "Aktywuje się automatycznie po otrzymaniu obrażeń (po miksturach), o ile Feniks jest aktywny, " +
            "HP jest poniżej 30% i minął cooldown 5 minut.",
        describeTier: tier =>
            "poniżej 30% HP, leczenie " + tier.healPercent + "% maks. HP, cooldown 5 min",
        tiers: Object.freeze([
            Object.freeze({ level: 1, thresholdPercent: 30, healPercent: 5, cooldownSeconds: 300 }),
            Object.freeze({ level: 5, thresholdPercent: 30, healPercent: 10, cooldownSeconds: 300 }),
            Object.freeze({ level: 10, thresholdPercent: 30, healPercent: 15, cooldownSeconds: 300 })
        ])
    }),
    dragon: Object.freeze({
        id: "dragon_hoard",
        icon: "🐲",
        name: "Smoczy skarbiec",
        description:
            "Podczas eksploracji lochów Smoczek może znaleźć dodatkowe złoto, a na poziomie 10 " +
            "także dodatkowy przedmiot z łupów tego lochu.",
        condition:
            "Po pokonaniu zwykłego przeciwnika w lochu (nie bossa): osobny rzut na złoto (+50% zwykłej " +
            "nagrody złota) i osobny na przedmiot z tabeli łupów lochu. Poza lochami nie działa.",
        describeTier: tier =>
            "złoto +50% nagrody: " + tier.goldChance + "% szansy" +
            (tier.itemChance > 0 ? ", dodatkowy przedmiot: " + tier.itemChance + "% szansy" : ", przedmiot od poz. 10"),
        tiers: Object.freeze([
            Object.freeze({ level: 1, goldChance: 5, goldPercent: 50, itemChance: 0 }),
            Object.freeze({ level: 5, goldChance: 10, goldPercent: 50, itemChance: 0 }),
            Object.freeze({ level: 10, goldChance: 15, goldPercent: 50, itemChance: 5 })
        ])
    }),
    bear: Object.freeze({
        id: "bear_mighty_strike",
        icon: "🐻",
        name: "Potężne uderzenie",
        description:
            "Niedźwiedź pomaga podczas wydobywania, zwiększając szansę na zdobycie dodatkowych surowców. " +
            "Na najwyższym poziomie może również znaleźć rzadkie materiały.",
        condition:
            "Po zakończeniu cyklu górnictwa (nie zielarstwa ani rybołówstwa): osobny rzut na dodatkowy " +
            "surowiec tego samego rodzaju i osobny na rzadki materiał z tego obszaru.",
        describeTier: tier =>
            "dodatkowy surowiec: " + tier.extraChance + "% szansy" +
            (tier.rareChance > 0 ? ", rzadki materiał: " + tier.rareChance + "% szansy" : ", rzadki materiał od poz. 10"),
        tiers: Object.freeze([
            Object.freeze({ level: 1, extraChance: 5, rareChance: 0 }),
            Object.freeze({ level: 5, extraChance: 10, rareChance: 0 }),
            Object.freeze({ level: 10, extraChance: 15, rareChance: 5 })
        ])
    }),
    otter: Object.freeze({
        id: "otter_lucky_catch",
        icon: "🦦",
        name: "Szczęśliwy połów",
        description:
            "Wydra przynosi szczęście podczas połowów. Zwiększa szansę na dodatkową rybę, a na najwyższym " +
            "poziomie może również znaleźć dodatkowy przedmiot związany z wędkarstwem.",
        condition:
            "Po udanym cyklu wędkowania (nie zielarstwa ani górnictwa): osobny rzut na dodatkową rybę " +
            "tego samego gatunku i osobny na przedmiot z tabeli skarbów aktualnego łowiska.",
        describeTier: tier =>
            "dodatkowa ryba: " + tier.fishChance + "% szansy" +
            (tier.itemChance > 0 ? ", dodatkowy przedmiot: " + tier.itemChance + "% szansy" : ", przedmiot od poz. 10"),
        tiers: Object.freeze([
            Object.freeze({ level: 1, fishChance: 5, itemChance: 0 }),
            Object.freeze({ level: 5, fishChance: 10, itemChance: 0 }),
            Object.freeze({ level: 10, fishChance: 15, itemChance: 5 })
        ])
    })
});

const FOX_TRAIL_GOLDEN_AMOUNT = 5;
const FOX_TRAIL_MOOD_REDUCTION_PERCENT = 25;
const FOX_TRAIL_MAX_CACHES_PER_CALL = 5000;

function getCompanionAbility(companionId) {
    return COMPANION_ABILITIES[companionId] || null;
}

/* Najwyższy odblokowany stopień zdolności dla danego poziomu towarzysza. */
function getCompanionAbilityTier(companionId, level) {
    const ability = getCompanionAbility(companionId);
    if (!ability) {
        return null;
    }
    let result = null;
    ability.tiers.forEach(tier => {
        if (level >= tier.level) {
            result = tier;
        }
    });
    return result;
}

function getFoxTrail() {
    if (!player.companionAbilities || typeof player.companionAbilities !== "object") {
        player.companionAbilities = {};
    }
    const data = player.companionAbilities.fox;
    const trail = Math.max(0, Math.floor(Number(data?.trail) || 0));
    player.companionAbilities.fox = { trail };
    return trail;
}

function setFoxTrail(value) {
    getFoxTrail();
    player.companionAbilities.fox.trail = Math.max(0, Math.floor(Number(value) || 0));
}

/* Lis jest aktywny: zwraca { tier, level } albo null. */
function getActiveFoxAbility() {
    const state = getCompanionState();
    if (state.activeId !== "fox" || !state.owned.fox) {
        return null;
    }
    const level = getCompanionProgress(state.owned.fox).level;
    const tier = getCompanionAbilityTier("fox", level);
    return tier ? { tier, level } : null;
}

/* Ile tropu trzeba na skrytkę; Dobry nastrój skraca próg o 25% (offline proporcjonalnie do czasu). */
function getFoxTrailNeeded(tier, moodShare) {
    const share = Math.max(0, Math.min(1, Number(moodShare) || 0));
    const factor = 1 - (FOX_TRAIL_MOOD_REDUCTION_PERCENT / 100) * share;
    return Math.max(1, Math.ceil(tier.trailNeeded * factor));
}

function getFoxCurrentMoodShare() {
    const state = getCompanionState();
    const entry = state.owned.fox;
    return entry && getCompanionProgress(entry).moodMs > 0 ? 1 : 0;
}

/* Wybiera przedmiot z tabeli łupów proporcjonalnie do szansy wypadnięcia. */
function pickFoxCacheItem(lootTable, excludedItemId) {
    const entries = (Array.isArray(lootTable) ? lootTable : []).filter(drop => {
        return drop && drop.item && drop.item !== excludedItemId &&
            Number(drop.chance) > 0 && typeof items !== "undefined" && items[drop.item];
    });
    const total = entries.reduce((sum, drop) => sum + Number(drop.chance), 0);
    if (entries.length === 0 || total <= 0) {
        return null;
    }
    let roll = Math.random() * total;
    for (const drop of entries) {
        roll -= Number(drop.chance);
        if (roll < 0) {
            return drop.item;
        }
    }
    return entries[entries.length - 1].item;
}

/* Jedna skrytka: zwraca { itemIds: [...], gold }. Nie dotyka tropu. */
function rollFoxCache(tier, lootTable, enemyGold) {
    const itemIds = [];
    const first = pickFoxCacheItem(lootTable, null);
    if (first) {
        itemIds.push(first);
        if (tier.secondItemChance > 0 && Math.random() * 100 < tier.secondItemChance) {
            const second = pickFoxCacheItem(lootTable, first);
            if (second) {
                itemIds.push(second);
            }
        }
    }
    const gold = Math.max(0, Math.floor((Number(enemyGold) || 0) * tier.goldMultiplier));
    return { itemIds, gold };
}

/* Zabicie potwora (online, także w lochach i offline-lochach przez rollLoot): +trop i skrytki. */
function onFoxTrailKill(enemyData, wasBoss) {
    const ability = getActiveFoxAbility();
    if (!ability || wasBoss || !enemyData) {
        return null;
    }
    const type = enemyData.encounterType;
    if (type === "boss" || type === "dungeon_boss") {
        return null;
    }
    const amount = type === "rare" ? FOX_TRAIL_GOLDEN_AMOUNT : 1;
    const needed = getFoxTrailNeeded(ability.tier, getFoxCurrentMoodShare());
    let trail = getFoxTrail() + amount;
    let caches = 0;
    // Trop zerujemy przed przyznaniem nagrody, więc skrytka nie może zostać naliczona dwa razy.
    while (trail >= needed && caches < FOX_TRAIL_MAX_CACHES_PER_CALL) {
        trail -= needed;
        caches++;
    }
    setFoxTrail(trail);
    const rewards = [];
    for (let i = 0; i < caches; i++) {
        const cache = rollFoxCache(ability.tier, enemyData.loot, enemyData.gold);
        const added = cache.itemIds.filter(itemId => addItemToInventory(itemId, 1));
        if (cache.gold > 0) {
            player.gold += cache.gold;
        }
        rewards.push({ itemIds: added, gold: cache.gold });
        if (typeof addCombatLog === "function") {
            const names = added.map(itemId => items[itemId]?.name || itemId).join(", ");
            addCombatLog(
                "🐾 Lis wywęszył skrytkę: " + (names || "pusta") +
                (cache.gold > 0 ? " i " + cache.gold + " złota." : ".")
            );
        }
    }
    if (caches > 0) {
        refreshCompanionsScreen();
    }
    return { caches, rewards };
}

/* ---------- Wilk: Instynkt przetrwania ---------- */

function getWolfCooldownUntil() {
    if (!player.companionAbilities || typeof player.companionAbilities !== "object") {
        player.companionAbilities = {};
    }
    const data = player.companionAbilities.wolf;
    const until = Math.max(0, Math.floor(Number(data?.cooldownUntil) || 0));
    player.companionAbilities.wolf = { cooldownUntil: until };
    return until;
}

function setWolfCooldownUntil(timestamp) {
    getWolfCooldownUntil();
    player.companionAbilities.wolf.cooldownUntil = Math.max(0, Math.floor(Number(timestamp) || 0));
}

function getWolfCooldownRemainingMs() {
    return Math.max(0, getWolfCooldownUntil() - Date.now());
}

/* Wilk jest aktywny: zwraca { tier, level } albo null. Cooldown trwa niezależnie od aktywności. */
function getActiveWolfAbility() {
    const state = getCompanionState();
    if (state.activeId !== "wolf" || !state.owned.wolf) {
        return null;
    }
    const level = getCompanionProgress(state.owned.wolf).level;
    const tier = getCompanionAbilityTier("wolf", level);
    return tier ? { tier, level } : null;
}

function getWolfRescueHp(tier, maxHp) {
    if (tier.healPercent > 0) {
        return Math.max(1, Math.min(maxHp, Math.round(maxHp * tier.healPercent / 100)));
    }
    return 1;
}

/*
 * Wołane tylko wtedy, gdy po wszystkich innych mechanikach obronnych gracz nadal ma 0 HP.
 * Szansa jest losowana wyłącznie przy takim ciosie i tylko po upływie cooldownu.
 */
function tryTriggerWolfSurvival() {
    if (player.hp > 0) {
        return { triggered: false };
    }
    const ability = getActiveWolfAbility();
    if (!ability || getWolfCooldownRemainingMs() > 0) {
        return { triggered: false };
    }
    if (Math.random() * 100 >= ability.tier.chance) {
        return { triggered: false };
    }
    const maxHp = Math.max(1, Number(getDerivedStats().maxHp) || 1);
    const hp = getWolfRescueHp(ability.tier, maxHp);
    player.hp = hp;
    setWolfCooldownUntil(Date.now() + ability.tier.cooldownSeconds * 1000);
    notifyCompanion("🐺 Wilk uratował Cię przed śmiertelnym ciosem!");
    if (typeof saveGame === "function") {
        saveGame();
    }
    refreshCompanionsScreen();
    return { triggered: true, hp };
}

/* Dane dla symulacji offline (bez zmiany stanu gry). */
function getOfflineWolfRescueData(savedAt) {
    const ability = getActiveWolfAbility();
    if (!ability) {
        return null;
    }
    const start = Number(savedAt);
    const readyAt = Number.isFinite(start)
        ? Math.max(0, (getWolfCooldownUntil() - start) / 1000)
        : 0;
    const maxHp = Math.max(1, Number(getDerivedStats().maxHp) || 1);
    return {
        chance: ability.tier.chance,
        healHp: getWolfRescueHp(ability.tier, maxHp),
        cooldownSeconds: ability.tier.cooldownSeconds,
        readyAtSeconds: readyAt
    };
}

/* Wynik końcowej (nie podglądowej) symulacji offline: zapis cooldownu i raport. */
let offlineWolfRescues = 0;

function applyOfflineWolfRescueResult(savedAt, rescues, lastCooldownEndsAtSeconds) {
    if (!(rescues > 0)) {
        return;
    }
    const start = Number(savedAt);
    if (Number.isFinite(start)) {
        setWolfCooldownUntil(start + lastCooldownEndsAtSeconds * 1000);
    }
    offlineWolfRescues += rescues;
}

/* ---------- Feniks: Ostatni płomień ---------- */

function getPhoenixCooldownUntil() {
    if (!player.companionAbilities || typeof player.companionAbilities !== "object") {
        player.companionAbilities = {};
    }
    const data = player.companionAbilities.phoenix;
    const until = Math.max(0, Math.floor(Number(data?.cooldownUntil) || 0));
    player.companionAbilities.phoenix = { cooldownUntil: until };
    return until;
}

function setPhoenixCooldownUntil(timestamp) {
    getPhoenixCooldownUntil();
    player.companionAbilities.phoenix.cooldownUntil = Math.max(0, Math.floor(Number(timestamp) || 0));
}

function getPhoenixCooldownRemainingMs() {
    return Math.max(0, getPhoenixCooldownUntil() - Date.now());
}

/* Feniks jest aktywny: zwraca { tier, level } albo null. Cooldown trwa niezależnie od aktywności. */
function getActivePhoenixAbility() {
    const state = getCompanionState();
    if (state.activeId !== "phoenix" || !state.owned.phoenix) {
        return null;
    }
    const level = getCompanionProgress(state.owned.phoenix).level;
    const tier = getCompanionAbilityTier("phoenix", level);
    return tier ? { tier, level } : null;
}

function getPhoenixHealAmount(tier, maxHp) {
    return Math.max(1, Math.round(maxHp * tier.healPercent / 100));
}

/*
 * Wołane po obrażeniach, miksturach i ratunku Wilka, tylko gdy gracz żyje.
 * Nie blokuje śmiertelnych ciosów: przy HP <= 0 nic nie robi.
 */
function tryTriggerPhoenixHeal() {
    if (!(player.hp > 0)) {
        return { triggered: false };
    }
    const ability = getActivePhoenixAbility();
    if (!ability || getPhoenixCooldownRemainingMs() > 0) {
        return { triggered: false };
    }
    const maxHp = Math.max(1, Number(getDerivedStats().maxHp) || 1);
    if (!(player.hp < maxHp * ability.tier.thresholdPercent / 100)) {
        return { triggered: false };
    }
    const before = player.hp;
    player.hp = Math.min(maxHp, before + getPhoenixHealAmount(ability.tier, maxHp));
    setPhoenixCooldownUntil(Date.now() + ability.tier.cooldownSeconds * 1000);
    notifyCompanion("🔥 Feniks przywrócił Ci zdrowie dzięki Ostatniemu płomieniowi!");
    if (typeof saveGame === "function") {
        saveGame();
    }
    refreshCompanionsScreen();
    return { triggered: true, hp: player.hp, healed: player.hp - before };
}

/* Dane dla symulacji offline (bez zmiany stanu gry). */
function getOfflinePhoenixHealData(savedAt) {
    const ability = getActivePhoenixAbility();
    if (!ability) {
        return null;
    }
    const start = Number(savedAt);
    const readyAt = Number.isFinite(start)
        ? Math.max(0, (getPhoenixCooldownUntil() - start) / 1000)
        : 0;
    const maxHp = Math.max(1, Number(getDerivedStats().maxHp) || 1);
    return {
        thresholdPercent: ability.tier.thresholdPercent,
        healHp: getPhoenixHealAmount(ability.tier, maxHp),
        cooldownSeconds: ability.tier.cooldownSeconds,
        readyAtSeconds: readyAt
    };
}

let offlinePhoenixHeals = 0;

function applyOfflinePhoenixHealResult(savedAt, heals, lastCooldownEndsAtSeconds) {
    if (!(heals > 0)) {
        return;
    }
    const start = Number(savedAt);
    if (Number.isFinite(start)) {
        setPhoenixCooldownUntil(start + lastCooldownEndsAtSeconds * 1000);
    }
    offlinePhoenixHeals += heals;
}

/* ---------- Smoczek: Smoczy skarbiec (tylko zwykli przeciwnicy w lochach) ---------- */

function getActiveDragonAbility() {
    const state = getCompanionState();
    if (state.activeId !== "dragon" || !state.owned.dragon) {
        return null;
    }
    const level = getCompanionProgress(state.owned.dragon).level;
    const tier = getCompanionAbilityTier("dragon", level);
    return tier ? { tier, level } : null;
}

/* Zwykła nagroda złota za zabójstwo w lochu (te same bonusy co w walce; loch nie ma mnożników lokacji). */
function getDungeonKillGoldReward(enemyData) {
    const base = Number(enemyData.dungeonBaseGold ?? enemyData.gold) || 0;
    const bonuses = typeof getSetKillRewardBonuses === "function"
        ? getSetKillRewardBonuses()
        : { goldPercent: 0 };
    if (typeof calculateKillReward === "function") {
        return Math.max(0, Number(calculateKillReward(base, bonuses.goldPercent, 1, 1)) || 0);
    }
    return Math.max(0, Math.floor(base * (1 + (Number(bonuses.goldPercent) || 0) / 100)));
}

/* Dwa niezależne rzuty: złoto i przedmiot. Nie zmienia stanu gry. */
function rollDragonTreasure(tier, enemyData) {
    const goldHit = Math.random() * 100 < tier.goldChance;
    const itemHit = tier.itemChance > 0 && Math.random() * 100 < tier.itemChance;
    const gold = goldHit
        ? Math.floor(getDungeonKillGoldReward(enemyData) * tier.goldPercent / 100)
        : 0;
    const itemId = itemHit ? pickFoxCacheItem(enemyData.loot, null) : null;
    return { goldHit, itemHit, gold, itemId };
}

let offlineDragonReport = null;

/* Wołane z rollLoot (raz na zabójstwo). Zwraca { gold, itemId } albo null. */
function onDragonKill(enemyData) {
    const ability = getActiveDragonAbility();
    if (!ability || !enemyData || enemyData.encounterType !== "dungeon" || enemyData.isDungeonEncounter !== true) {
        return null;
    }
    const offline = enemyData.isOfflineKill === true;
    if (!offline && !(typeof isDungeonRunActive === "function" && isDungeonRunActive())) {
        return null;
    }
    const roll = rollDragonTreasure(ability.tier, enemyData);
    let gold = 0;
    let itemId = null;
    if (roll.gold > 0) {
        player.gold += roll.gold;
        gold = roll.gold;
    }
    if (roll.itemId && addItemToInventory(roll.itemId, 1)) {
        itemId = roll.itemId;
    }
    if (gold <= 0 && !itemId) {
        return null;
    }
    if (offline) {
        const report = offlineDragonReport || { gold: 0, items: {} };
        report.gold += gold;
        if (itemId) {
            report.items[itemId] = (report.items[itemId] || 0) + 1;
        }
        offlineDragonReport = report;
    } else {
        const itemName = itemId ? (items[itemId]?.name || itemId) : "";
        let message;
        if (gold > 0 && itemId) {
            message = "🐲 Smoczek znalazł dodatkowe złoto (+" + gold + ") i odkrył dodatkowy skarb: " + itemName + "!";
        } else if (gold > 0) {
            message = "🐲 Smoczek znalazł dodatkowe złoto! +" + gold + " złota.";
        } else {
            message = "🐲 Smoczek odkrył dodatkowy skarb: " + itemName + "!";
        }
        notifyCompanion(message);
        if (typeof addCombatLog === "function") {
            addCombatLog(message);
        }
    }
    return { gold, itemId };
}

/* ---------- Niedźwiedź: Potężne uderzenie (tylko górnictwo) ---------- */

function getActiveBearAbility() {
    const state = getCompanionState();
    if (state.activeId !== "bear" || !state.owned.bear) {
        return null;
    }
    const level = getCompanionProgress(state.owned.bear).level;
    const tier = getCompanionAbilityTier("bear", level);
    return tier ? { tier, level } : null;
}

/*
 * Online: dwa niezależne rzuty po zakończeniu cyklu. Nic nie zmienia w grze (nagrody dopisuje
 * completeMiningCycle). Zwraca { extra: bool, rareDrop: drop|null } albo null.
 */
function rollBearMightyStrike(area, basicDrop) {
    const ability = getActiveBearAbility();
    if (!ability || !area || !basicDrop) {
        return null;
    }
    const extra = Math.random() * 100 < ability.tier.extraChance;
    const rareHit = ability.tier.rareChance > 0 && Math.random() * 100 < ability.tier.rareChance;
    const rareDrop = rareHit && typeof chooseWeightedMiningDrop === "function"
        ? chooseWeightedMiningDrop(area.rareDrops)
        : null;
    if (!extra && !rareDrop) {
        return null;
    }
    const itemName = id => items[id]?.name || id;
    let message;
    if (extra && rareDrop) {
        message = "🐻 Potężne uderzenie: dodatkowy surowiec (" + itemName(basicDrop.itemId) +
            ") i rzadki materiał (" + itemName(rareDrop.itemId) + ")!";
    } else if (extra) {
        message = "🐻 Potężne uderzenie: dodatkowy surowiec (" + itemName(basicDrop.itemId) + ")!";
    } else {
        message = "🐻 Potężne uderzenie: rzadki materiał (" + itemName(rareDrop.itemId) + ")!";
    }
    notifyCompanion(message);
    return { extra, rareDrop };
}

/* Offline: liczba dodatkowych surowców i rzadkich materiałów dla N cykli (bez zmiany stanu gry). */
function getBearStrikeOfflineCounts(cycles) {
    const ability = getActiveBearAbility();
    if (!ability || !(cycles > 0)) {
        return { extraCount: 0, rareCount: 0 };
    }
    return {
        extraCount: getOfflineOccurrenceCount(cycles, ability.tier.extraChance),
        rareCount: ability.tier.rareChance > 0 ? getOfflineOccurrenceCount(cycles, ability.tier.rareChance) : 0
    };
}

/* ---------- Wydra: Szczęśliwy połów (tylko wędkowanie) ---------- */

function getActiveOtterAbility() {
    const state = getCompanionState();
    if (state.activeId !== "otter" || !state.owned.otter) {
        return null;
    }
    const level = getCompanionProgress(state.owned.otter).level;
    const tier = getCompanionAbilityTier("otter", level);
    return tier ? { tier, level } : null;
}

/*
 * Online: dwa niezależne rzuty po udanym cyklu. Nic nie zmienia w grze (nagrody dopisuje
 * completeFishingCycle). Przedmiot pochodzi wyłącznie z tabeli skarbów aktualnego łowiska.
 * Zwraca { fish: bool, treasureDrop: drop|null } albo null.
 */
function rollOtterLuckyCatch(area, basicDrop) {
    const ability = getActiveOtterAbility();
    if (!ability || !area || !basicDrop) {
        return null;
    }
    const fish = Math.random() * 100 < ability.tier.fishChance;
    const itemHit = ability.tier.itemChance > 0 && Math.random() * 100 < ability.tier.itemChance;
    const treasureDrop = itemHit && typeof chooseWeightedFishingDrop === "function" &&
        Array.isArray(area.treasureDrops) && area.treasureDrops.length > 0
        ? chooseWeightedFishingDrop(area.treasureDrops)
        : null;
    if (!fish && !treasureDrop) {
        return null;
    }
    const itemName = id => items[id]?.name || id;
    let message;
    if (fish && treasureDrop) {
        message = "🦦 Szczęśliwy połów: dodatkowa ryba (" + itemName(basicDrop.itemId) +
            ") i przedmiot (" + itemName(treasureDrop.itemId) + ")!";
    } else if (fish) {
        message = "🦦 Szczęśliwy połów: dodatkowa ryba (" + itemName(basicDrop.itemId) + ")!";
    } else {
        message = "🦦 Szczęśliwy połów: dodatkowy przedmiot (" + itemName(treasureDrop.itemId) + ")!";
    }
    notifyCompanion(message);
    return { fish, treasureDrop };
}

/* Offline: liczba dodatkowych ryb i przedmiotów dla N udanych cykli (bez zmiany stanu gry). */
function getOtterLuckOfflineCounts(cycles) {
    const ability = getActiveOtterAbility();
    if (!ability || !(cycles > 0)) {
        return { fishCount: 0, itemCount: 0 };
    }
    return {
        fishCount: getOfflineOccurrenceCount(cycles, ability.tier.fishChance),
        itemCount: ability.tier.itemChance > 0 ? getOfflineOccurrenceCount(cycles, ability.tier.itemChance) : 0
    };
}

/* Raport offline Lisa (uzupełniany przez walkę offline, czytany w applyCompanionOfflineProgress). */
let offlineFoxReport = null;

/*
 * Walka offline w lokacji: kills = [{ enemy, quantity }] (bez bossów). Do zabitych dolicza trop
 * zapisany przed wylogowaniem, wydaje skrytki i zachowuje resztę tropu.
 */
function applyFoxTrailOffline(kills, awayMilliseconds) {
    const ability = getActiveFoxAbility();
    const entries = (Array.isArray(kills) ? kills : []).filter(entry => {
        return entry && entry.enemy && Number(entry.quantity) > 0 &&
            entry.enemy.encounterType !== "boss" && entry.enemy.encounterType !== "dungeon_boss";
    });
    if (!ability || entries.length === 0) {
        return null;
    }
    const totalKills = entries.reduce((sum, entry) => sum + Math.floor(Number(entry.quantity)), 0);
    const away = Math.max(1, Number(awayMilliseconds) || 1);
    const moodMs = getCompanionProgress(getCompanionState().owned.fox).moodMs;
    const needed = getFoxTrailNeeded(ability.tier, Math.min(1, moodMs / away));
    const totalTrail = getFoxTrail() + totalKills;
    const caches = Math.min(FOX_TRAIL_MAX_CACHES_PER_CALL, Math.floor(totalTrail / needed));
    setFoxTrail(totalTrail - Math.floor(totalTrail / needed) * needed);

    const report = offlineFoxReport || { caches: 0, gold: 0, items: {} };
    for (let i = 0; i < caches; i++) {
        // Skrytka dotyczy losowego zabitego wroga, proporcjonalnie do liczby zabójstw.
        let pick = Math.random() * totalKills;
        let chosen = entries[entries.length - 1].enemy;
        for (const entry of entries) {
            pick -= Math.floor(Number(entry.quantity));
            if (pick < 0) {
                chosen = entry.enemy;
                break;
            }
        }
        const cache = rollFoxCache(ability.tier, chosen.loot, chosen.gold);
        cache.itemIds.forEach(itemId => {
            if (addItemToInventory(itemId, 1)) {
                report.items[itemId] = (report.items[itemId] || 0) + 1;
            }
        });
        player.gold += cache.gold;
        report.gold += cache.gold;
        report.caches++;
    }
    offlineFoxReport = report;
    return report;
}

/* ---------- Podpięcie pod istniejące zdarzenia gry ---------- */

/* Zabicia (także w lochach): EXP towarzysza i wykluwanie jaj. */
if (typeof rollLoot === "function") {
    const baseRollLootForCompanions = rollLoot;
    rollLoot = function (enemyData) {
        const result = baseRollLootForCompanions.apply(this, arguments);
        // Boss lochu (online i offline) liczy się jak boss, choć nie ustawia isBossFight.
        const isDungeonBoss = enemyData && enemyData.encounterType === "dungeon_boss";
        const wasBoss = player.isBossFight === true || isDungeonBoss;
        onCompanionEnemyKilled(wasBoss);
        try {
            onFoxTrailKill(enemyData, wasBoss);
        } catch (error) {
            console.error("Trop Lisa:", error);
        }
        try {
            if (!wasBoss) {
                onDragonKill(enemyData);
            }
        } catch (error) {
            console.error("Smoczy skarbiec:", error);
        }
        // Smoczek (talent): dodatkowe złoto z bossa.
        const bossGoldPercent = wasBoss ? getCompanionBonus("bossGold") : 0;
        if (bossGoldPercent > 0 && enemyData && Number(enemyData.gold) > 0) {
            player.gold += Math.floor(enemyData.gold * bossGoldPercent / 100);
        }
        if (isDungeonBoss) {
            tryDropCompanionEgg("boss"); // jak po bossie z polowania (tam woła tryGrantDungeonKey)
        }
        return result;
    };
}

/* Bossy: szansa na jajo (funkcja wołana po każdym pokonanym bossie). */
if (typeof tryGrantDungeonKey === "function") {
    const baseTryGrantDungeonKey = tryGrantDungeonKey;
    tryGrantDungeonKey = function () {
        const result = baseTryGrantDungeonKey.apply(this, arguments);
        tryDropCompanionEgg("boss");
        return result;
    };
}

/* Skrzynie łowieckie: szansa na jajo, gdy skrzynia faktycznie się otworzyła. */
if (typeof tryOpenAutomaticHuntingChest === "function") {
    const baseTryOpenChest = tryOpenAutomaticHuntingChest;
    tryOpenAutomaticHuntingChest = function () {
        const result = baseTryOpenChest.apply(this, arguments);
        if (result) {
            tryDropCompanionEgg("chest");
        }
        return result;
    };
}

/* Cykle zawodów dają EXP aktywnemu towarzyszowi. */
["completeMiningCycle", "completeHerbalismCycle", "completeFishingCycle"].forEach(name => {
    const base = globalThis[name];
    if (typeof base !== "function") {
        return;
    }
    globalThis[name] = function () {
        const result = base.apply(this, arguments);
        grantActiveCompanionExp(COMPANION_RULES.gatherExp);
        return result;
    };
});

/* Niedźwiedź (talenty): rzadkie materiały i dodatkowy zwykły materiał w zawodach. */
function getCompanionGatherRareChance(baseChance) {
    return (Number(baseChance) || 0) * (1 + getCompanionBonus("gatherRare") / 100);
}

function rollCompanionExtraMaterial() {
    return Math.random() * 100 < getCompanionBonus("gatherExtra");
}

/* Wydra (talent): większa szansa na skarb z łowienia. */
function getCompanionFishTreasureChance(baseChance) {
    return (Number(baseChance) || 0) * (1 + getCompanionBonus("fishTreasure") / 100);
}

/* Wilk (talent): większe obrażenia przeciw elitom i bossom. */
function isCompanionBossTarget() {
    if (player.isBossFight === true) {
        return true;
    }
    const type = typeof enemy !== "undefined" && enemy ? enemy.encounterType : null;
    return type === "elite" || type === "boss" || type === "dungeon_boss";
}

if (typeof calculatePlayerDamage === "function") {
    const baseCalculatePlayerDamage = calculatePlayerDamage;
    calculatePlayerDamage = function () {
        const result = baseCalculatePlayerDamage.apply(this, arguments);
        const percent = getCompanionBonus("bossDamage");
        if (percent > 0 && result && Number(result.damage) > 0 && isCompanionBossTarget()) {
            result.damage = Math.max(1, Math.round(result.damage * (1 + percent / 100)));
        }
        // Wilk: większe obrażenia zadawane wszystkim przeciwnikom.
        const dealtPercent = getCompanionBonus("damageDealt");
        if (dealtPercent > 0 && result && Number(result.damage) > 0) {
            result.damage = Math.max(1, Math.round(result.damage * (1 + dealtPercent / 100)));
        }
        return result;
    };
}

/* To samo wzmocnienie obrażeń w walce offline (zagregowany wynik okna czasowego). */
if (typeof calculateOfflineCombatDamage === "function") {
    const baseCalculateOfflineCombatDamage = calculateOfflineCombatDamage;
    calculateOfflineCombatDamage = function () {
        const result = baseCalculateOfflineCombatDamage.apply(this, arguments);
        const dealtPercent = getCompanionBonus("damageDealt");
        if (dealtPercent > 0 && result && Number(result.damage) > 0) {
            result.damage = result.damage * (1 + dealtPercent / 100);
        }
        return result;
    };
}

/* Smoczek/Orzeł: większa szansa na klucz lochu (też w dzienniku bossów). */
if (typeof getGoblinHideoutKeyDropChance === "function") {
    const baseKeyChance = getGoblinHideoutKeyDropChance;
    getGoblinHideoutKeyDropChance = function () {
        const base = baseKeyChance.apply(this, arguments);
        return Math.min(100, base * (1 + getCompanionBonus("dungeonKey") / 100));
    };
}

/* Wilk/Feniks: leczenie poza walką, raz na sekundę. */
if (typeof setInterval === "function") {
    setInterval(() => {
        try {
            tickCompanionMood();
            if (typeof updateCompanionTimers === "function") {
                updateCompanionTimers();
            }
            if (applyCompanionRestingRegen(1) > 0 && typeof renderPlayerHud === "function") {
                renderPlayerHud();
            }
        } catch (error) {
            console.error("Regeneracja towarzysza:", error);
        }
    }, 1000);
}
