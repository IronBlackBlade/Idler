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
    assert.deepEqual(r.ready, ["chronicles", "atlas"]);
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
    assert.deepEqual(r.state, { unlocked: false, discovered: {}, seen: {} });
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
    assert.equal(r.afterLevel.ice, true);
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
        syncCodexDiscoveries();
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
    assert.deepEqual(r.tabs, ["chronicles", "atlas"]);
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

test("stary zapis bez player.codex dostaje bezpieczne wartości, a gracz po zadaniu ma Kodeks", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        quests[0].completed = true;
        quests[0].claimed = true;
        saveGame();
        const save = JSON.parse(localStorage.getItem("idler_save"));
        delete save.player.codex;
        save.player.level = 25;
        localStorage.setItem("idler_save", JSON.stringify(save));
        loadGame();
        return {
            unlocked: player.codex.unlocked,
            level: player.level,
            rift: isCodexEntryDiscovered("chronicle_rift"),
            ruins: isCodexEntryDiscovered("region_ruins"),
            volcano: isCodexEntryDiscovered("region_volcano")
        };
    });
    assert.equal(r.unlocked, true);
    assert.equal(r.level, 25);
    assert.equal(r.rift, true);
    assert.equal(r.ruins, true);
    assert.equal(r.volcano, false);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("uszkodzone dane player.codex są naprawiane", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.codex = { unlocked: "tak", discovered: [], seen: 5 };
        ensureCodexState();
        return player.codex;
    });
    assert.deepEqual(r, { unlocked: false, discovered: {}, seen: {} });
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
