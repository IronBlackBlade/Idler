const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("menu: Wytwarzanie jest w kategorii Rzemiosło (nie w Mieście) i otwiera ekran wytwarzania", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const button = document.querySelector('#menu [data-menu-section="crafting"]');
        const category = button && button.closest("[data-menu-category]");
        const town = document.querySelector('#menu [data-menu-category="town"]');
        showScreen("screen-crafting");
        const panel = document.getElementById("menu-category-crafting");
        return {
            category: category ? category.dataset.menuCategory : null,
            inTown: Boolean(town && town.querySelector('[data-menu-section="crafting"]')),
            screenVisible: getComputedStyle(document.getElementById("screen-crafting")).display !== "none",
            categoryOpen: panel ? !panel.hidden : null
        };
    });
    assert.equal(r.category, "crafting");
    assert.equal(r.inTown, false);
    assert.equal(r.screenVisible, true);
    assert.equal(r.categoryOpen, true, "kategoria Rzemiosło rozwija się przy otwarciu ekranu");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
