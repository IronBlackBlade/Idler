/* ======================================================
   KODEKS VELMORY - logika (wersja 0.3.0)
   ------------------------------------------------------
   Stan zapisany w player.codex:
     unlocked   - czy Kodeks został odblokowany (po odebraniu nagrody
                  za pierwsze zadanie),
     discovered - odkryte wpisy: { "chronicle_rift": true, "region_ice": true }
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

    /* Stare zapisy: kto już odebrał nagrodę za zadanie, dostaje Kodeks od razu. */
    if (
        !player.codex.unlocked &&
        typeof quests !== "undefined" &&
        Array.isArray(quests) &&
        quests.some(quest => quest.claimed === true)
    ) {
        player.codex.unlocked = true;
    }

    syncCodexDiscoveries();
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

function getRegionUnlockLevel(locationId) {
    const location = typeof locations !== "undefined" ? locations[locationId] : null;
    return location ? Math.max(1, Number(location.requiredLevel) || 1) : 1;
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

    getCodexRegionKeys().forEach(locationId => {
        const entryId = "region_" + locationId;

        if (
            !isCodexEntryDiscovered(entryId) &&
            (Number(player.level) || 1) >= getRegionUnlockLevel(locationId)
        ) {
            player.codex.discovered[entryId] = true;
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
