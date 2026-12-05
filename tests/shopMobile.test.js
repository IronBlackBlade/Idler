const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

/* Regresja: na telefonie kafelki kategorii kupca wychodziły poza panel,
   a plakietka „Założone” była ucięta przez panel z overflow:hidden. */
test("kupiec na telefonie: kafelki mieszczą się w panelu, plakietka ma miejsce nad kartą", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(async () => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        showScreen("screen-shop");
        await new Promise(resolve => setTimeout(resolve, 300));
        const click = re => {
            const b = [...document.querySelectorAll("#screen-shop button")].find(x => re.test(x.textContent) && x.offsetParent);
            if (b) { b.click(); }
        };
        click(/Broń/);
        await new Promise(resolve => setTimeout(resolve, 200));
        const panels = [...document.querySelectorAll("#screen-shop .shop-category-panel, #screen-shop .shop-subcategory-panel")]
            .filter(p => p.offsetParent);
        const margins = panels.map(p => {
            const box = p.getBoundingClientRect();
            return [...p.children].filter(c => c.offsetParent).map(c => {
                const rc = c.getBoundingClientRect();
                return { left: rc.left - box.left, right: box.right - rc.right };
            });
        }).flat();
        const items = document.querySelector("#screen-shop .shop-category-items");
        return { margins, paddingTop: items ? parseFloat(getComputedStyle(items).paddingTop) : null };
    });
    assert.ok(r.margins.length >= 4, "są kafelki kategorii");
    r.margins.forEach(m => {
        assert.ok(m.left >= 8 && m.right >= 8, "kafelek ma margines od krawędzi panelu: " + JSON.stringify(m));
    });
    assert.ok(r.paddingTop >= 12, "miejsce na plakietkę „Założone”: " + r.paddingTop);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
