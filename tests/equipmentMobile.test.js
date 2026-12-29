const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("telefon: wyposażenie to jedna kolumna kompaktowych wierszy, bez pustych dziur i rozciągania", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(async () => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        player.level = 65;
        const firstOfType = {};
        Object.values(items).forEach(item => {
            if (["weapon", "helmet", "armor", "amulet", "talisman", "shield", "pants", "boots", "gloves", "ring"].includes(item.type) && !firstOfType[item.type]) {
                firstOfType[item.type] = item.id;
            }
        });
        Object.values(firstOfType).forEach(id => { addItemToInventory(id, 1); equipItem(id); });
        openHeroTab("equipment");
        await new Promise(resolve => setTimeout(resolve, 400));
        const grid = document.querySelector(".equipment-grid");
        const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
        const slots = [...document.querySelectorAll(".equipment-slot:not(.empty-slot):not([hidden])")].map(slot => {
            const label = slot.querySelector(":scope > span").getBoundingClientRect();
            const name = slot.querySelector(".equipment-item-name").getBoundingClientRect();
            const rect = slot.getBoundingClientRect();
            const tags = slot.querySelector(".equipment-item-tags").getBoundingClientRect();
            return { height: rect.height, gapAboveName: name.top - label.bottom, spaceBelowTags: rect.bottom - tags.bottom };
        });
        return { columns, gridWidth: grid.getBoundingClientRect().width, slots, overflow: document.documentElement.scrollWidth > innerWidth };
    });
    assert.equal(r.columns, 1);
    assert.ok(r.gridWidth >= 300, "siatka wykorzystuje szerokość ekranu: " + r.gridWidth);
    assert.ok(r.slots.length >= 8, "założono sprzęt: " + r.slots.length);
    r.slots.forEach(slot => {
        assert.ok(slot.gapAboveName < 20, "brak pustej dziury nad nazwą: " + JSON.stringify(slot));
        assert.ok(slot.spaceBelowTags < 30, "brak pustej dziury pod tagami: " + JSON.stringify(slot));
        assert.ok(slot.height < 260, JSON.stringify(slot));
    });
    assert.equal(r.overflow, false, "brak poziomego przewijania");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("telefon: panel aktywności w spoczynku zajmuje najwyżej 140 px", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const h = await g.evaluate(async () => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        showScreen("screen-combat");
        await new Promise(resolve => setTimeout(resolve, 400));
        return document.getElementById("activity-hud").getBoundingClientRect().height;
    });
    assert.ok(h <= 140, "wysokość panelu: " + h);
    await g.close();
});

test("telefon: kolejka wytwarzania nie ucina treści w poziomie, a wiersze są czytelne", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(async () => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        player.level = 50;
        const recs = recipes.filter(x => x.tier === 1).slice(0, 4);
        ensureCraftingState();
        recs.forEach(rec => { getCraftingQueue().push(createCraftingQueueJob(rec, 1)); });
        showScreen("screen-crafting");
        if (typeof renderCrafting === "function") renderCrafting();
        await new Promise(resolve => setTimeout(resolve, 500));
        const list = document.querySelector(".crafting-queue-list");
        if (!list) return { none: true };
        const rows = [...list.querySelectorAll(".crafting-queue-item")];
        const bad = rows.filter(row => [...row.children].some(c => c.getBoundingClientRect().right > row.getBoundingClientRect().right + 1));
        const side = [...list.querySelectorAll(".crafting-queue-side-status")].map(e => parseFloat(getComputedStyle(e).fontSize));
        return { rows: rows.length, bad: bad.length, listOverflow: list.scrollWidth - list.clientWidth, maxSide: Math.max(...side) };
    });
    assert.ok(!r.none && r.rows >= 2, JSON.stringify(r));
    assert.equal(r.bad, 0, JSON.stringify(r));
    assert.ok(r.listOverflow <= 1, JSON.stringify(r));
    assert.ok(r.maxSide <= 14, JSON.stringify(r));
    await g.close();
});

test("telefon: nieodkryci towarzysze to niskie wiersze", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const h = await g.evaluate(async () => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        showScreen("screen-companions");
        await new Promise(resolve => setTimeout(resolve, 400));
        const cards = [...document.querySelectorAll(".companion-card.is-locked")];
        return { count: cards.length, max: Math.max(...cards.map(c => c.getBoundingClientRect().height)) };
    });
    assert.ok(h.count > 0, JSON.stringify(h));
    assert.ok(h.max <= 120, JSON.stringify(h));
    await g.close();
});

test("telefon: kolejka alchemii ma przyciski obok nazwy i czytelne czcionki", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(async () => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        player.level = 70; player.gold = 1e7; ensureAlchemyState(); player.alchemy.level = 60;
        Object.values(items).forEach(i => { try { addItemToInventory(i.id, 50); } catch (e) { /* brak */ } });
        alchemyRecipes.slice(0, 4).forEach(rec => startAlchemyCrafting(rec.id, 3));
        showScreen("screen-alchemy");
        renderAlchemy();
        await new Promise(resolve => setTimeout(resolve, 500));
        const rows = [...document.querySelectorAll(".alchemy-queue-item")];
        const sameLine = rows.every(row => {
            const info = row.querySelector(".alchemy-queue-info").getBoundingClientRect();
            const button = row.querySelector(".alchemy-queue-remove-button").getBoundingClientRect();
            return Math.abs((info.top + info.bottom) / 2 - (button.top + button.bottom) / 2) < 30;
        });
        const minFont = Math.min(...rows.map(row => parseFloat(getComputedStyle(row.querySelector(".alchemy-queue-info span")).fontSize)));
        return { rows: rows.length, sameLine, minFont };
    });
    assert.ok(r.rows >= 3, JSON.stringify(r));
    assert.equal(r.sameLine, true, JSON.stringify(r));
    assert.ok(r.minFont >= 12, JSON.stringify(r));
    await g.close();
});

test("bestiariusz: nieodkryci wrogowie to jedna zbiorcza karta na lokację", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(async () => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        showScreen("screen-journal");
        openJournalTab("bestiary");
        await new Promise(resolve => setTimeout(resolve, 500));
        const locations = [...document.querySelectorAll(".journal-bestiary-location")];
        const summaries = document.querySelectorAll(".journal-bestiary-locked-summary").length;
        const lockedCards = document.querySelectorAll(".journal-bestiary-card.locked").length;
        return { locations: locations.length, summaries, lockedCards, firstText: document.querySelector(".journal-bestiary-locked-summary")?.textContent.replace(/\s+/g, " ").trim() };
    });
    assert.ok(r.locations > 0, JSON.stringify(r));
    assert.equal(r.lockedCards, r.summaries, JSON.stringify(r));
    assert.ok(r.summaries <= r.locations, JSON.stringify(r));
    assert.match(r.firstText, /Nieodkryci przeciwnicy: \d+/, JSON.stringify(r));
    await g.close();
});

test("telefon: karty lochów są zwarte (bez opisu odblokowanych, zablokowane bez statystyk)", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(async () => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        showScreen("screen-dungeons");
        renderDungeons();
        await new Promise(resolve => setTimeout(resolve, 400));
        const cards = [...document.querySelectorAll(".dng-card")];
        const unlocked = cards.filter(c => c.classList.contains("discovered"));
        const locked = cards.filter(c => c.classList.contains("locked"));
        const maxH = list => Math.max(0, ...list.map(c => c.getBoundingClientRect().height));
        return {
            unlocked: unlocked.length, locked: locked.length,
            unlockedMax: maxH(unlocked), lockedMax: maxH(locked),
            descHidden: unlocked.every(c => getComputedStyle(c.querySelector(".dng-desc")).display === "none")
        };
    });
    assert.ok(r.unlocked + r.locked > 0, JSON.stringify(r));
    assert.equal(r.descHidden, true, JSON.stringify(r));
    assert.ok(r.unlockedMax <= 420, JSON.stringify(r));
    assert.ok(r.lockedMax <= 280, JSON.stringify(r));
    await g.close();
});

test("telefon: wiersz karmienia towarzysza jest zwarty", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(async () => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        const state = getCompanionState();
        state.owned.fox = { level: 2, exp: 0, talents: {}, moodMs: 0 };
        state.activeId = "fox";
        addItemToInventory("companion_feed_herb", 4);
        showScreen("screen-companions");
        renderCompanionsScreen();
        await new Promise(resolve => setTimeout(resolve, 300));
        [...document.querySelectorAll("#screen-companions button")].find(b => b.textContent === "Nakarm").click();
        await new Promise(resolve => setTimeout(resolve, 300));
        const row = document.querySelector(".companion-feed-row");
        const buttons = [...row.querySelectorAll("button")].map(b => Math.round(b.getBoundingClientRect().top));
        return { rowHeight: row.getBoundingClientRect().height, sameLine: new Set(buttons).size === 1 };
    });
    assert.ok(r.rowHeight > 0, JSON.stringify(r));
    assert.ok(r.rowHeight <= 140, JSON.stringify(r));
    await g.close();
});

test("dziennik/wytwarzanie: źródła materiałów (kopalnia, zbieractwo, łowienie) otwierają istniejące ekrany bez błędów", async () => {
    const g = await openGame();
    const r = await g.evaluate(async () => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        const errors = [];
        const originalError = console.error;
        console.error = (...args) => { errors.push(args.join(" ")); };
        const visible = {};
        for (const [type, screen] of [["mining", "screen-mining-locations"], ["herbalism", "screen-herbalism-locations"], ["fishing", "screen-fishing-locations"]]) {
            openJournalMaterialSource(type, "");
            await new Promise(resolve => setTimeout(resolve, 150));
            visible[type] = getComputedStyle(document.getElementById(screen)).display !== "none";
        }
        console.error = originalError;
        return { errors, visible };
    });
    assert.deepEqual(r.errors, []);
    assert.deepEqual(r.visible, { mining: true, herbalism: true, fishing: true });
    await g.close();
});

test("telefon: źródło materiału z lokacją rozwija i podświetla kartę lokacji (kopanie, zbieractwo, łowienie)", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(async () => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        player.mining.level = 50; player.herbalism = player.herbalism || {}; 
        const result = {};
        for (const [type, list, cls] of [["mining", miningAreas, ".mining-area-card"], ["herbalism", herbalismAreas, ".herbalism-area-card"], ["fishing", fishingAreas, ".fishing-area-card"]]) {
            const area = list[list.length - 1];
            openJournalMaterialSource(type, area.id);
            await new Promise(resolve => setTimeout(resolve, 700));
            const card = document.querySelector(cls + '[data-area-id="' + area.id + '"]');
            result[type] = { found: Boolean(card), expanded: card ? !card.classList.contains("accordion-collapsed") : null };
        }
        return result;
    });
    for (const type of ["mining", "herbalism", "fishing"]) {
        assert.equal(r[type].found, true, type + " " + JSON.stringify(r));
        assert.equal(r[type].expanded, true, type + " " + JSON.stringify(r));
    }
    await g.close();
});

test("ekwipunek: kliknięcie w kafelek slotu otwiera menu szybkiego wyboru i zakłada przedmiot", async () => {
    const g = await openGame();
    const r = await g.evaluate(async () => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        player.level = 100;
        player.equipment.helmet = null;
        const helmets = Object.values(items).filter(i => i.type === "helmet" && (i.requiredLevel || 1) <= 5).slice(0, 2);
        helmets.forEach(h => addItemToInventory(h.id, 1));
        showScreen("screen-equipment");
        renderEquipmentSlots();
        document.querySelector('.equipment-slot[data-equipment-slot="helmet"]').click();
        await new Promise(resolve => setTimeout(resolve, 100));
        const rows = document.querySelectorAll(".equipment-quick-item").length;
        const first = document.querySelector(".equipment-quick-item .equipment-quick-button");
        first.click();
        await new Promise(resolve => setTimeout(resolve, 100));
        return { rows, closed: document.querySelectorAll(".equipment-quick-overlay").length === 0, helmet: player.equipment.helmet, ids: helmets.map(h => h.id) };
    });
    assert.ok(r.rows >= 1, JSON.stringify(r));
    assert.ok(r.closed, JSON.stringify(r));
    assert.ok(r.ids.includes(r.helmet), JSON.stringify(r));
    await g.close();
});
