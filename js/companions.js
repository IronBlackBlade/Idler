/*
 * Towarzysze – część zależna od stanu gry (player, ekwipunek, zdarzenia walki).
 * Czysta logika (dane, poziomy, jaja) jest w js/core/companionCore.js.
 *
 * Źródła EXP-a aktywnego towarzysza: zabicia wrogów, cykle zawodów i karmienie.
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

/* Wartość bonusu aktywnego towarzysza (0, gdy nikt nie jest aktywny). */
function getCompanionBonus(key) {
    return Number(getActiveCompanionBonuses(getCompanionState())[key]) || 0;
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
    return def ? def.icon + " " + def.name + " urósł i awansował na poziom " + level + "!" : "";
}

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

/* Oba paski pełne: zaczyna się wzrost (powiadomienie z czasem). */
function announceGrowthStart(id, result) {
    if (!result.growthStarted) {
        return;
    }
    const def = getCompanionDefinition(id);
    const entry = getCompanionState().owned[id];
    if (def && entry) {
        notifyCompanion(
            def.icon + " " + def.name + " zaczyna rosnąć: poziom " + (result.levelBefore + 1) +
            " za " + formatCompanionDuration(entry.growthRemainingMs) + "."
        );
    }
}

/*
 * Wzrost to licznik pozostałego czasu, a nie data z zegara: skraca go czas gry (tiki liczone
 * zegarem monotonicznym) oraz czas nieobecności zaliczony przez moduł offline.
 * Zwraca listę towarzyszy, którzy awansowali.
 */
function applyCompanionGrowthElapsed(elapsedMs, quiet = false) {
    const grown = advanceCompanionGrowth(getCompanionState(), elapsedMs);
    if (!quiet) {
        grown.forEach(result => notifyCompanion(describeCompanionLevelUp(result.id, result.level)));
    }
    if (grown.length > 0 && !quiet) {
        if (typeof saveGame === "function") {
            saveGame();
        }
        refreshCompanionsScreen();
    }
    return grown;
}

/* Tik gry: ile czasu minęło od poprzedniego tiku (zegar monotoniczny, z limitem na tik). */
let companionGrowthLastTickAt = null;
const COMPANION_MAX_TICK_MS = 60000;

function tickCompanionGrowth() {
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    const last = companionGrowthLastTickAt;
    companionGrowthLastTickAt = now;
    if (last === null) {
        return [];
    }
    return applyCompanionGrowthElapsed(Math.min(COMPANION_MAX_TICK_MS, Math.max(0, now - last)));
}

/* EXP dla aktywnego towarzysza. */
function grantActiveCompanionExp(amount) {
    const state = getCompanionState();
    if (!state.activeId) {
        return;
    }
    const result = addCompanionExp(state, state.activeId, amount);
    announceGrowthStart(state.activeId, result);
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
                ", którego już masz: +" + result.duplicateExp + " EXP (do awansu potrzebne jest też nakarmienie)."
            );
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
 * Karmienie: oddajesz `quantity` sztuk przedmiotu, towarzysz dostaje punkty pokarmu.
 * Awans wymaga pełnego paska EXP ORAZ pełnego paska nakarmienia, więc zabieramy tylko tyle
 * sztuk, ile mieści się w pasku. Zwraca { ok, exp (punkty pokarmu), used, reason }.
 */
function feedCompanion(id, itemId, quantity = 1) {
    const state = getCompanionState();
    const wanted = Math.max(1, Math.floor(Number(quantity) || 1));

    if (!state.owned[id]) {
        return { ok: false, exp: 0, used: 0, reason: "Nie masz tego towarzysza." };
    }

    const unit = getFeedExp(id, items[itemId]);
    if (unit <= 0) {
        return { ok: false, exp: 0, used: 0, reason: "Towarzysz tego nie zje." };
    }

    if (getCompanionProgress(state.owned[id]).isMax) {
        return { ok: false, exp: 0, used: 0, reason: "Ten towarzysz ma już maksymalny poziom." };
    }

    if (getCompanionProgress(state.owned[id]).isGrowing) {
        return { ok: false, exp: 0, used: 0, reason: "Towarzysz właśnie rośnie. Poczekaj do końca wzrostu." };
    }

    const useful = getUsefulFeedCount(state, id, unit);
    if (useful <= 0) {
        return { ok: false, exp: 0, used: 0, reason: "Towarzysz jest już syty. Zdobądź jeszcze EXP z aktywności." };
    }

    if (getInventoryItemQuantity(itemId) < wanted) {
        return { ok: false, exp: 0, used: 0, reason: "Masz za mało tego przedmiotu." };
    }

    const used = Math.min(wanted, useful);
    removeItemFromInventory(itemId, used);
    const result = addCompanionFeed(state, id, unit * used);

    announceGrowthStart(id, result);

    if (typeof saveGame === "function") {
        saveGame();
    }
    refreshCompanionsScreen();
    return { ok: true, exp: result.added, used, reason: "" };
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

/*
 * Postęp towarzyszy za czas nieobecności: wzrost (o całą nieobecność), EXP aktywnego,
 * jaja z bossów i skrzyń oraz wykluwanie od zabójstw. Zwraca wiersze do raportu.
 */
function applyCompanionOfflineProgress(awayMilliseconds) {
    const state = getCompanionState();
    const stats = [];
    const rules = COMPANION_RULES;
    const counts = offlineCompanionStats;

    // 1. Wzrost trwa niezależnie od aktywności (przed nowymi nagrodami, które mogą go dopiero zacząć).
    applyCompanionGrowthElapsed(awayMilliseconds, true).forEach(result => {
        const def = getCompanionDefinition(result.id);
        stats.push({ label: def.icon + " " + def.name + " urósł", value: "poz. " + result.level });
    });

    // 2. EXP aktywnego towarzysza.
    const exp = counts.kills * rules.killExp + counts.bossKills * rules.bossKillExp + counts.cycles * rules.gatherExp;
    if (state.activeId && exp > 0) {
        const result = addCompanionExp(state, state.activeId, exp);
        if (result.added > 0) {
            stats.push({ label: "EXP towarzysza", value: result.added, prefix: "+" });
        }
        if (result.growthStarted) {
            const def = getCompanionDefinition(state.activeId);
            stats.push({
                label: def.icon + " " + def.name + " zaczyna rosnąć",
                value: formatCompanionDuration(state.owned[state.activeId].growthRemainingMs)
            });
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
    });

    beginOfflineCompanionStats();
    return stats;
}

/*
 * Premie offline Sowy/Feniksa (dodatkowe złoto i EXP proporcjonalne do zdobytego offline)
 * oraz leczenie Wilka/Feniksa, gdy gracz nie walczył. `progressStats` to wiersze z
 * applyCompanionOfflineProgress. Zwraca sekcję raportu albo null.
 */
function applyCompanionOfflineBonus(before, activityType, durationMilliseconds, progressStats = []) {
    const state = getCompanionState();
    const def = getCompanionDefinition(state.activeId);
    const stats = progressStats.slice();

    if (def) {
        const percent = getCompanionBonus("offlineReward");

        if (percent > 0) {
            const goldGain = Math.max(0, (Number(player.gold) || 0) - before.gold);
            const expGain = Math.max(0, getOfflineTotalExperience() - before.totalExperience);
            const bonusGold = Math.floor(goldGain * percent / 100);
            const bonusExp = Math.floor(expGain * percent / 100);

            if (bonusGold > 0) {
                player.gold += bonusGold;
                stats.push({ label: "Dodatkowe złoto (+" + percent.toFixed(1).replace(".", ",") + "%)", value: bonusGold, prefix: "+" });
            }
            if (bonusExp > 0) {
                player.exp += bonusExp;
                if (typeof checkLevelUp === "function") {
                    checkLevelUp();
                }
                stats.push({ label: "Dodatkowy EXP (+" + percent.toFixed(1).replace(".", ",") + "%)", value: bonusExp, prefix: "+" });
            }
        }

        if (activityType !== "combat" && getCompanionBonus("hpRegen") > 0) {
            const healed = applyCompanionRestingRegen(Math.max(0, durationMilliseconds) / 1000);
            if (healed > 0) {
                stats.push({ label: "Wyleczone HP", value: healed, prefix: "+" });
            }
        }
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
        onCompanionEnemyKilled(player.isBossFight === true || isDungeonBoss);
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
            tickCompanionGrowth();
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
