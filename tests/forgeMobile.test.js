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
