/* ======================================================
   KODEKS VELMORY - logika (wersja 0.3.0)
   ------------------------------------------------------
   Stan zapisany w player.codex:
     unlocked   - czy Kodeks został odblokowany (po odebraniu nagrody
                  za pierwsze zadanie),
     discovered - odkryte wpisy: { "chronicle_rift": true, "region_ice": true }
     bestiary   - Bestiariusz: { "<id przeciwnika>": { status: "encountered" | "defeated",
                  encounters: liczba spotkań, firstEncounterAt, firstDefeatAt } }
     seen       - zarezerwowane na przyszłość (np. oznaczenie "nowe")
   Teksty świata są w js/data/loreData.js, ekran w js/ui/codexUI.js.
   ====================================================== */

function ensureCodexState() {
    if (typeof player === "undefined" || !player) return;

    const codex = player.codex;

    if (!codex || typeof codex !== "object" || Array.isArray(codex)) {
        player.codex = { unlocked: false, discovered: {}, seen: {} };
    } else {
        codex.unlocked = codex.unlocked === true;

        if (!codex.discovered || typeof codex.discovered !== "object" || Array.isArray(codex.discovered)) {
            codex.discovered = {};
        }

        if (!codex.seen || typeof codex.seen !== "object" || Array.isArray(codex.seen)) {
            codex.seen = {};
        }
    }

    if (!player.codex.bestiary || typeof player.codex.bestiary !== "object" || Array.isArray(player.codex.bestiary)) {
        player.codex.bestiary = {};
    }

    /* Region, w którym bohater aktualnie jest, jest na pewno odwiedzony. */
    if (typeof locations !== "undefined" && locations[player.location]) {
        player.codex.discovered["region_" + player.location] = true;
    }

    /* Regiony, w których bohater już walczył (Bestiariusz pamięta miejsca spotkań). */
    const bestiary = player.journal && player.journal.bestiary;

    if (bestiary && typeof bestiary === "object" && typeof locations !== "undefined") {
        Object.values(bestiary).forEach(entry => {
            if (!entry || !Array.isArray(entry.locationIds)) return;

            entry.locationIds.forEach(locationId => {
                if (locations[locationId]) {
                    player.codex.discovered["region_" + locationId] = true;
                }
            });
        });
    }

    syncCodexDiscoveries();
}

/*
 * Migracja starych zapisów - wywoływana TYLKO przy wczytywaniu zapisu (js/save.js).
 * Kto miał już odebrane zadanie, dostaje Kodeks po cichu (bez powiadomienia).
 * Pierwsze odblokowanie w trakcie gry idzie przez unlockCodex() i pokazuje powiadomienie.
 */
function migrateCodexFromLegacySave() {
    ensureCodexState();

    if (
        !player.codex.unlocked &&
        typeof quests !== "undefined" &&
        Array.isArray(quests) &&
        quests.some(quest => quest.claimed === true)
    ) {
        player.codex.unlocked = true;
    }

    syncCodexDiscoveries();
    syncCodexBestiaryFromJournal();
    updateCodexMenuVisibility();
}

/* Odkrywa region przy pierwszym wejściu. Zwraca true, jeśli to było nowe odkrycie. */
function discoverCodexRegion(locationId) {
    if (typeof player === "undefined" || !player) return false;
    if (typeof locations === "undefined" || !locations[locationId]) return false;

    ensureCodexState();

    const entryId = "region_" + locationId;
    if (player.codex.discovered[entryId]) return false;

    player.codex.discovered[entryId] = true;

    if (typeof renderCodex === "function") renderCodex();
    return true;
}

function isCodexUnlocked() {
    return !!(player && player.codex && player.codex.unlocked === true);
}

function isCodexEntryUnlockedByRule(unlock) {
    if (!unlock || unlock.type === "codex") return isCodexUnlocked();

    if (unlock.type === "level") {
        return isCodexUnlocked() && (Number(player.level) || 1) >= unlock.level;
    }

    return false;
}

function getCodexRegionKeys() {
    return Object.keys(REGION_LORE).filter(id => typeof locations !== "undefined" && locations[id]);
}

function isCodexEntryDiscovered(entryId) {
    return !!(player && player.codex && player.codex.discovered && player.codex.discovered[entryId]);
}

/* Zapisuje na stałe wszystko, co bohater już odkrył (poziom nie "cofa" odkryć). */
function syncCodexDiscoveries() {
    if (!player || !player.codex || !isCodexUnlocked()) return false;

    let changed = false;

    WORLD_LORE.chronicles.forEach(entry => {
        if (!isCodexEntryDiscovered(entry.id) && isCodexEntryUnlockedByRule(entry.unlock)) {
            player.codex.discovered[entry.id] = true;
            changed = true;
        }
    });

    return changed;
}

function updateCodexMenuVisibility() {
    const button = document.getElementById("menu-codex-button");
    if (!button) return;
    button.hidden = !isCodexUnlocked();
}

function unlockCodex() {
    ensureCodexState();

    if (player.codex.unlocked) {
        updateCodexMenuVisibility();
        return false;
    }

    player.codex.unlocked = true;
    syncCodexDiscoveries();
    updateCodexMenuVisibility();

    if (typeof showNotification === "function") {
        showNotification("📚 Odblokowano Kodeks Velmory!");
    }

    if (typeof saveGame === "function") saveGame();
    return true;
}

/* Wywoływane po odebraniu nagrody za zadanie i po awansie. */
function refreshCodexProgress() {
    if (typeof player === "undefined" || !player) return;

    ensureCodexState();

    if (!player.codex.unlocked) {
        if (typeof quests !== "undefined" && quests.some(quest => quest.claimed === true)) {
            unlockCodex();
        }
        return;
    }

    if (syncCodexDiscoveries() && typeof renderCodex === "function") renderCodex();
    updateCodexMenuVisibility();
}


/* ======================================================
   BESTIARIUSZ - odkrywanie w dwóch stopniach (wersja 0.4.0)
   spotkanie  -> status "encountered" (podstawowy opis),
   pokonanie  -> status "defeated" (pełna historia).
   Wywoływane z js/journal.js (recordBestiaryEncounter / recordBestiaryKills),
   więc działa tak samo w walce ręcznej, offline i w lochach.
   ====================================================== */

const CODEX_BESTIARY_NOTIFICATIONS = {
    encounter: "🐾 Nowe odkrycie w Bestiariuszu!",
    encounterBoss: "👑 Nowy wpis bossa!",
    defeat: "🔍 Stworzenie zbadane!",
    defeatBoss: "📖 Historia przeciwnika została uzupełniona!"
};

function getCodexBestiaryRecord(enemyId) {
    return player && player.codex && player.codex.bestiary ? player.codex.bestiary[enemyId] || null : null;
}

function getCodexBestiaryStatus(enemyId) {
    const record = getCodexBestiaryRecord(enemyId);
    return record ? record.status : "unknown";
}

function notifyCodexBestiary(text) {
    if (isCodexUnlocked() && typeof showNotification === "function") {
        showNotification(text);
    }
}

function refreshCodexBestiaryScreen() {
    const screen = document.getElementById("screen-codex");

    if (screen && screen.style.display !== "none" && typeof renderCodex === "function") {
        renderCodex();
    }
}

function codexBestiaryOnEncounter(enemyData) {
    if (typeof player === "undefined" || !player || !enemyData || !BESTIARY_LORE[enemyData.id]) return false;

    ensureCodexState();

    const lore = BESTIARY_LORE[enemyData.id];
    const known = player.codex.bestiary[enemyData.id];

    if (known) {
        known.encounters = (Number(known.encounters) || 0) + 1;
        return false;
    }

    player.codex.bestiary[enemyData.id] = {
        status: "encountered",
        encounters: 1,
        firstEncounterAt: Date.now(),
        firstDefeatAt: null
    };

    notifyCodexBestiary(lore.isBoss ? CODEX_BESTIARY_NOTIFICATIONS.encounterBoss : CODEX_BESTIARY_NOTIFICATIONS.encounter);
    refreshCodexBestiaryScreen();
    return true;
}

function codexBestiaryOnDefeat(enemyData) {
    if (typeof player === "undefined" || !player || !enemyData || !BESTIARY_LORE[enemyData.id]) return false;

    ensureCodexState();

    const lore = BESTIARY_LORE[enemyData.id];
    let record = player.codex.bestiary[enemyData.id];

    /* Pokonanie przed spotkaniem: najpierw zapisz spotkanie (bez osobnego powiadomienia). */
    if (!record) {
        record = player.codex.bestiary[enemyData.id] = {
            status: "encountered",
            encounters: 1,
            firstEncounterAt: Date.now(),
            firstDefeatAt: null
        };
    }

    if (record.status === "defeated") return false;

    record.status = "defeated";
    record.firstDefeatAt = Date.now();

    notifyCodexBestiary(lore.isBoss ? CODEX_BESTIARY_NOTIFICATIONS.defeatBoss : CODEX_BESTIARY_NOTIFICATIONS.defeat);
    refreshCodexBestiaryScreen();
    return true;
}

/* Stare zapisy: Dziennik już pamięta spotkania i pokonania - przenosimy je po cichu. */
function syncCodexBestiaryFromJournal() {
    const journalBestiary = player && player.journal && player.journal.bestiary;

    if (!journalBestiary || typeof journalBestiary !== "object" || typeof BESTIARY_LORE === "undefined") return;

    Object.keys(BESTIARY_LORE).forEach(enemyId => {
        const entry = journalBestiary[enemyId];
        if (!entry || !entry.encountered) return;

        const record = player.codex.bestiary[enemyId] || (player.codex.bestiary[enemyId] = {
            status: "encountered",
            encounters: 1,
            firstEncounterAt: null,
            firstDefeatAt: null
        });

        if (record.status !== "defeated" && (Number(entry.kills) || 0) > 0) {
            record.status = "defeated";
        }
    });
}
