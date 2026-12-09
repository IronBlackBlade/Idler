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
