const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

/* Regresja: na telefonie wiersze listy kuźni były ściśnięte (flex-shrink) i teksty nachodziły na siebie. */
test("kuźnia na telefonie: wiersze listy mieszczą nazwę i opis bez nakładania", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(() => {
        player.level = 100;
        Object.keys(items)
            .filter(id => ["weapon", "shield", "helmet", "armor", "amulet"].includes(items[id].type))
            .slice(0, 40)
            .forEach(id => addItemToInventory(id, 1));
        showScreen("screen-forge");
        const rows = [...document.querySelectorAll("#screen-forge .forge-item")];
        return rows.slice(0, 8).map(row => {
            const name = row.querySelector(".forge-item-name").getBoundingClientRect();
            const meta = row.querySelector(".forge-item-meta").getBoundingClientRect();
            const box = row.getBoundingClientRect();
            return { count: rows.length, overlap: name.bottom > meta.top + 0.5, inside: meta.bottom <= box.bottom + 0.5 };
        });
    });
    assert.ok(r.length >= 4 && r[0].count >= 8, "lista ma wiele wierszy");
    r.forEach((row, i) => {
        assert.equal(row.overlap, false, "nazwa nie nachodzi na opis, wiersz " + i);
        assert.equal(row.inside, true, "opis mieści się w wierszu " + i);
    });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

/* Regresja: przy 320–360 px kolumna szczegółów i wiersze statystyk kuźni wystawały poza ekran. */
test("kuźnia na bardzo wąskim telefonie (320 px): nic nie wystaje poza ekran", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 320, height: 700 });
    const r = await g.evaluate(() => {
        player.level = 100;
        Object.keys(items)
            .filter(id => ["weapon", "shield", "helmet", "armor", "amulet"].includes(items[id].type))
            .slice(0, 30)
            .forEach(id => addItemToInventory(id, 1));
        showScreen("screen-forge");
        const vw = document.documentElement.clientWidth;
        const outside = [...document.querySelectorAll("#screen-forge *")]
            .filter(e => e.offsetParent !== null && !e.closest(".forge-list"))
            .filter(e => e.getBoundingClientRect().right > vw + 1)
            .map(e => e.className || e.tagName);
        return { outside, wide: document.documentElement.scrollWidth > vw + 1 };
    });
    assert.deepEqual(r.outside, [], "elementy poza ekranem: " + r.outside.join(", "));
    assert.equal(r.wide, false, "strona nie jest szersza niż ekran");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

/* Regresja: wyszukiwarka materiałów w dzienniku odtwarzała pole przy każdej literze (znikała klawiatura). */
test("dziennik: wpisywanie w wyszukiwarce materiałów nie odtwarza pola ani nie gubi fokusu", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    await g.evaluate(() => {
        showScreen("screen-journal");
        renderJournalMaterials();
        openJournalTab("materials");
    });
    const input = await g.page.$("#journal-material-search-input");
    assert.ok(input, "pole wyszukiwania istnieje");
    await g.page.evaluate(() => {
        const el = document.getElementById("journal-material-search-input");
        el.__marker = "ten-sam-wezel";
    });
    await input.focus();
    await g.page.keyboard.type("skora", { delay: 30 });
    await g.page.waitForTimeout(200);
    const r = await g.evaluate(() => {
        const el = document.getElementById("journal-material-search-input");
        return { marker: el.__marker, value: el.value, focused: document.activeElement === el };
    });
    assert.equal(r.marker, "ten-sam-wezel", "pole nie zostało odtworzone");
    assert.equal(r.value, "skora", "wpisano cały wyraz");
    assert.equal(r.focused, true, "pole nadal ma fokus");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

/* Kliknięcie w składnik receptury prowadzi do źródła (lokacja / zbieractwo / lista wyboru). */
test("wytwarzanie: kliknięcie w składnik otwiera źródło lub listę źródeł", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(() => {
        player.level = 60;
        const out = {};
        out.wolfClaw = getCraftingMaterialSourceOptions("wolf_claw").map(s => s.type);
        out.ore = getCraftingMaterialSourceOptions("copper_ore").map(s => s.type);
        out.none = getCraftingMaterialSourceOptions("___brak___").length;
        openCraftingMaterialSource("wolf_claw");
        out.screen = document.querySelector(".screen.active, .game-screen.active")?.id || "";
        out.popup = !!document.getElementById("crafting-material-source-popup");
        out.huntingVisible = !!document.querySelector("#screen-hunting.active, #screen-hunting:not([hidden])");
        return out;
    });
    assert.ok(r.wolfClaw.length >= 1 && r.wolfClaw.every(t => t === "hunting"), "pazur wilka pochodzi z polowania");
    assert.ok(r.ore.length >= 1, "ruda ma źródło");
    assert.equal(r.none, 0);
    assert.equal(r.popup, false, "jedno źródło otwiera się bez listy");
    const popup = await g.evaluate(() => {
        const multi = Object.keys(items).find(id => getCraftingMaterialSourceOptions(id).length > 1);
        if (!multi) return { skipped: true };
        openCraftingMaterialSource(multi);
        const p = document.getElementById("crafting-material-source-popup");
        const n = p ? p.querySelectorAll("button").length : 0;
        closeCraftingMaterialSourcePopup();
        return { n, closed: !document.getElementById("crafting-material-source-popup") };
    });
    if (!popup.skipped) {
        assert.ok(popup.n > 1, "kilka źródeł → lista wyboru");
        assert.equal(popup.closed, true);
    }
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

/* Telefon: zwinięta receptura nie pokazuje ścieżki, porównania ani statystyk; rozwinięta ma ścieżkę w jednym rzędzie. */
test("wytwarzanie na telefonie: zwinięta karta jest zwarta, rozwinięta ma ścieżkę w rzędzie", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    await g.evaluate(() => {
        player.level = 60;
        showScreen("screen-crafting");
        renderCrafting();
        document.querySelectorAll(".crafting-tab-button")[1].click();
    });
    await g.advance(500);
    const r = await g.evaluate(() => {
        const cards = [...document.querySelectorAll("#screen-crafting .crafting-item")].filter(e => e.offsetParent);
        const collapsed = cards.find(c => c.classList.contains("crafting-collapsed"));
        const vis = (c, sel) => { const n = c.querySelector(sel); return n ? getComputedStyle(n).display !== "none" : false; };
        const res = {
            cards: cards.length,
            collapsedPath: vis(collapsed, ".equipment-upgrade-path"),
            collapsedStats: vis(collapsed, ".crafting-item-stats"),
            collapsedHeight: Math.round(collapsed.getBoundingClientRect().height)
        };
        collapsed.querySelector(".crafting-item-header").click();
        const opened = cards.find(c => !c.classList.contains("crafting-collapsed")) || collapsed;
        const path = opened.querySelector(".equipment-upgrade-path");
        res.pathColumns = path ? getComputedStyle(path).gridTemplateColumns.split(" ").length : 0;
        return res;
    });
    assert.ok(r.cards > 3);
    assert.equal(r.collapsedPath, false, "zwinięta karta nie pokazuje ścieżki");
    assert.equal(r.collapsedStats, false, "zwinięta karta nie pokazuje statystyk");
    assert.ok(r.collapsedHeight < 130, "zwinięta karta jest niska (" + r.collapsedHeight + " px)");
    assert.equal(r.pathColumns, 3, "ścieżka ulepszenia w jednym rzędzie (3 kolumny)");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

/* Tablet: karty wytwarzania wypełniają szerokość (min. 2 kolumny), bez pustego bloku z prawej. */
test("wytwarzanie na tablecie: siatka kart ma co najmniej 2 kolumny", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 1180, height: 820 });
    const r = await g.evaluate(() => {
        player.level = 60;
        showScreen("screen-crafting");
        renderCrafting();
        document.querySelectorAll(".crafting-tab-button")[1].click();
        const grid = [...document.querySelectorAll("#crafting-list .crafting-category-items")].find(e => e.offsetParent);
        const cols = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
        const cards = [...grid.children];
        const gridRect = grid.getBoundingClientRect();
        const rightMost = Math.max(...cards.map(c => c.getBoundingClientRect().right));
        return { cols, gap: Math.round(gridRect.right - rightMost) };
    });
    assert.ok(r.cols >= 2, "kolumn: " + r.cols);
    assert.ok(r.gap < 60, "pusty pas z prawej: " + r.gap + " px");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

/* Zlecenia dzienne na telefonie: zwarte karty w stylu zwykłych zadań. */
test("zlecenia dzienne na telefonie są zwarte i w stylu zadań", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(() => {
        showScreen("screen-quests");
        renderDailyQuests();
        const cards = [...document.querySelectorAll(".daily-quest-card")];
        const cs = getComputedStyle(cards[0]);
        return {
            n: cards.length,
            max: Math.max(...cards.map(c => c.getBoundingClientRect().height)),
            bg: cs.backgroundColor,
            bgImage: cs.backgroundImage,
            radius: cs.borderRadius
        };
    });
    assert.ok(r.n > 0);
    assert.ok(r.max < 130, "karta za wysoka: " + r.max);
    assert.ok(r.bgImage !== "none" || r.bg !== "rgba(0, 0, 0, 0)", "karta ma tło (gradient lub kolor)");
    assert.ok(parseInt(r.radius, 10) >= 8, "zaokrąglone rogi: " + r.radius);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
