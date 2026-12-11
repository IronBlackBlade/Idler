const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("dane lore: motto, 3 siły, 5 epok i opisy wszystkich lokacji", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => ({
        motto: WORLD_LORE.motto,
        forces: WORLD_LORE.forces.map(f => f.name),
        eras: WORLD_LORE.eras.length,
        current: WORLD_LORE.eras[4].name,
        missing: Object.keys(locations).filter(id => !REGION_LORE[id]),
        noName: Object.keys(REGION_LORE).filter(id => !REGION_LORE[id].worldText || !REGION_LORE[id].loreName),
        ready: CODEX_SECTIONS.filter(s => s.ready).map(s => s.id),
        total: CODEX_SECTIONS.length
    }));
    assert.equal(r.motto, "Świat, który pamięta więcej, niż zdradza.");
    assert.deepEqual(r.forces, ["Materia", "Przepływ", "Echo"]);
    assert.equal(r.eras, 5);
    assert.equal(r.current, "Era Odbudowy");
    assert.deepEqual(r.missing, []);
    assert.deepEqual(r.noName, []);
    assert.deepEqual(r.ready, ["chronicles", "atlas", "bestiary"]);
    assert.equal(r.total, 7);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("nazwa gry to Velmora, a Kodeks jest ukryty na starcie", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => ({
        title: document.title,
        hidden: document.getElementById("menu-codex-button").hidden,
        unlocked: isCodexUnlocked(),
        state: player.codex
    }));
    assert.equal(r.title, "Velmora");
    assert.equal(r.hidden, true);
    assert.equal(r.unlocked, false);
    assert.equal(r.state.unlocked, false);
    assert.deepEqual(r.state.discovered, { region_forest: true });
    await g.close();
});

test("Kodeks odblokowuje się po odebraniu nagrody za pierwsze zadanie i zapisuje odkrycia", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const q = quests[0];
        q.completed = true;
        q.claimed = false;
        claimQuestReward(q.id);
        const afterClaim = {
            unlocked: isCodexUnlocked(),
            hidden: document.getElementById("menu-codex-button").hidden,
            world: isCodexEntryDiscovered("chronicle_world"),
            rift: isCodexEntryDiscovered("chronicle_rift"),
            forest: isCodexEntryDiscovered("region_forest"),
            ice: isCodexEntryDiscovered("region_ice")
        };
        player.level = 30;
        checkLevelUp();
        refreshCodexProgress();
        const afterLevel = {
            rift: isCodexEntryDiscovered("chronicle_rift"),
            ice: isCodexEntryDiscovered("region_ice"),
            volcano: isCodexEntryDiscovered("region_volcano")
        };
        saveGame();
        const saved = JSON.parse(localStorage.getItem("idler_save")).player.codex;
        return { afterClaim, afterLevel, saved };
    });
    assert.equal(r.afterClaim.unlocked, true);
    assert.equal(r.afterClaim.hidden, false);
    assert.equal(r.afterClaim.world, true);
    assert.equal(r.afterClaim.rift, false);
    assert.equal(r.afterClaim.forest, true);
    assert.equal(r.afterClaim.ice, false);
    assert.equal(r.afterLevel.rift, true);
    assert.equal(r.afterLevel.ice, false, "poziom sam nie odkrywa regionu");
    assert.equal(r.afterLevel.volcano, false);
    assert.equal(r.saved.unlocked, true);
    assert.equal(r.saved.discovered.chronicle_rift, true);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("ekran Kodeksu: Kroniki i Atlas, zablokowane wpisy jako ❓, brak pustych działów", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.codex = { unlocked: true, discovered: {}, seen: {} };
        ensureCodexState();
        showScreen("screen-codex");
        const root = document.getElementById("codex-content");
        const tabs = [...root.querySelectorAll("[data-codex-tab]")].map(b => b.dataset.codexTab);
        const chronicles = root.textContent;
        const lockedChronicles = root.querySelectorAll(".codex-card-locked").length;
        openCodexSection("atlas");
        const atlas = document.getElementById("codex-content").textContent;
        const atlasLocked = document.querySelectorAll("#codex-content .codex-card-locked").length;
        return { tabs, chronicles, lockedChronicles, atlas, atlasLocked };
    });
    assert.deepEqual(r.tabs, ["chronicles", "atlas", "bestiary"]);
    assert.match(r.chronicles, /O świecie Velmory/);
    assert.match(r.chronicles, /Materia/);
    assert.match(r.chronicles, /Era Odbudowy/);
    assert.doesNotMatch(r.chronicles, /Kilkaset lat temu świat doznał/);
    assert.equal(r.lockedChronicles, 3);
    assert.match(r.atlas, /Szmaragdowy Las/);
    assert.doesNotMatch(r.atlas, /Pustkowie Wiecznego Żaru/);
    assert.equal(r.atlasLocked, 9);
    await g.close();
});

test("stary zapis bez player.codex: Kodeks zachowany po cichu, bez powiadomienia, bez zgadywania regionów po poziomie", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        window.__notes = [];
        const original = showNotification;
        showNotification = (text, type) => { window.__notes.push(text); return original(text, type); };
        quests[0].completed = true;
        quests[0].claimed = true;
        saveGame();
        const save = JSON.parse(localStorage.getItem("idler_save"));
        delete save.player.codex;
        save.player.level = 25;
        localStorage.setItem("idler_save", JSON.stringify(save));
        loadGame();
        loadGame();
        return {
            unlocked: player.codex.unlocked,
            level: player.level,
            notes: window.__notes.filter(t => /Kodeks/.test(t)).length,
            ruins: isCodexEntryDiscovered("region_ruins"),
            forest: isCodexEntryDiscovered("region_forest"),
            rift: isCodexEntryDiscovered("chronicle_rift")
        };
    });
    assert.equal(r.unlocked, true);
    assert.equal(r.level, 25);
    assert.equal(r.notes, 0);
    assert.equal(r.ruins, false);
    assert.equal(r.forest, true);
    assert.equal(r.rift, true);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("stary zapis: regiony z Bestiariusza są odtwarzane, istniejące odkrycia zostają", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.codex = { unlocked: true, discovered: { chronicle_rift: true, region_ice: true }, seen: {} };
        const enemyData = locations.cave.enemies[0];
        recordBestiaryEncounter(enemyData, "cave");
        saveGame();
        loadGame();
        return {
            cave: isCodexEntryDiscovered("region_cave"),
            ice: isCodexEntryDiscovered("region_ice"),
            rift: isCodexEntryDiscovered("chronicle_rift"),
            volcano: isCodexEntryDiscovered("region_volcano")
        };
    });
    assert.equal(r.cave, true);
    assert.equal(r.ice, true);
    assert.equal(r.rift, true);
    assert.equal(r.volcano, false);
    await g.close();
});

test("pierwsze odebranie zadania daje dokładnie jedno powiadomienie, ponowne wczytanie żadnego", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        window.__notes = [];
        const original = showNotification;
        showNotification = (text, type) => { window.__notes.push(text); return original(text, type); };
        const count = () => window.__notes.filter(t => /Odblokowano Kodeks Velmory/.test(t)).length;
        const q = quests[0];
        q.completed = true;
        q.claimed = false;
        claimQuestReward(q.id);
        const afterClaim = count();
        refreshCodexProgress();
        loadGame();
        refreshCodexProgress();
        return { afterClaim, total: count(), hidden: document.getElementById("menu-codex-button").hidden };
    });
    assert.equal(r.afterClaim, 1);
    assert.equal(r.total, 1);
    assert.equal(r.hidden, false);
    await g.close();
});

test("wejście do regionu odkrywa go raz, zapis go zachowuje, a poziom sam niczego nie odkrywa", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.level = 200;
        player.codex = { unlocked: true, discovered: {}, seen: {} };
        ensureCodexState();
        const afterLevel = Object.keys(player.codex.discovered).filter(k => k.startsWith("region_"));
        const first = discoverCodexRegion("cave");
        const second = discoverCodexRegion("cave");
        saveGame();
        const savedKeys = Object.keys(JSON.parse(localStorage.getItem("idler_save")).player.codex.discovered)
            .filter(k => k === "region_cave");
        loadGame();
        return { afterLevel, first, second, savedKeys, after: isCodexEntryDiscovered("region_cave") };
    });
    assert.deepEqual(r.afterLevel, ["region_forest"]);
    assert.equal(r.first, true);
    assert.equal(r.second, false);
    assert.deepEqual(r.savedKeys, ["region_cave"]);
    assert.equal(r.after, true);
    await g.close();
});

test("enterLocation prawdziwie odkrywa region, a wszystkie dziesięć regionów można odkryć", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.level = 200;
        player.codex = { unlocked: true, discovered: {}, seen: {} };
        const ids = Object.keys(locations);
        const viaScreen = [];
        const fn = ["enterLocation"].find(n => typeof window[n] === "function");
        if (fn) {
            window[fn]("cave");
            viaScreen.push(isCodexEntryDiscovered("region_cave"));
        }
        ids.forEach(id => discoverCodexRegion(id));
        return {
            fn: fn || null,
            viaScreen,
            count: ids.length,
            all: ids.every(id => isCodexEntryDiscovered("region_" + id))
        };
    });
    assert.equal(r.count, 10);
    assert.equal(r.all, true);
    assert.equal(r.fn, "enterLocation");
    assert.deepEqual(r.viaScreen, [true]);
    await g.close();
});

test("opisy lore nie przesądzają o krasnoludach", async () => {
    const g = await openGame();
    const text = await g.evaluate(() => JSON.stringify([WORLD_LORE, REGION_LORE]));
    assert.doesNotMatch(text, /krasnolud/i);
    assert.match(text, /dawnych mieszkańców Głębin/);
    await g.close();
});

test("uszkodzone dane player.codex są naprawiane", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.codex = { unlocked: "tak", discovered: [], seen: 5 };
        ensureCodexState();
        return player.codex;
    });
    assert.deepEqual(r, { unlocked: false, discovered: { region_forest: true }, seen: {}, bestiary: {} });
    await g.close();
});

test("Kodeks na telefonie nie powoduje poziomego przewijania", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 800 });
    const r = await g.evaluate(() => {
        player.codex = { unlocked: true, discovered: {}, seen: {} };
        syncCodexDiscoveries();
        updateCodexMenuVisibility();
        showScreen("screen-codex");
        document.querySelectorAll("#codex-content details").forEach(d => (d.open = true));
        return document.documentElement.scrollWidth <= window.innerWidth + 1;
    });
    assert.equal(r, true);
    await g.close();
});
