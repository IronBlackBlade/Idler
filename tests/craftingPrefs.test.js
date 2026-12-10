const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("wytwarzanie: przypięty schemat jest na górze, ukryty znika i wraca po przełączniku", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        showScreen("screen-crafting");
        renderCrafting();
        const ids = () => [...document.querySelectorAll(".crafting-category:not([hidden]) .crafting-item[data-crafting-recipe-id]")].map(e => e.dataset.craftingRecipeId);
        const before = ids();
        const last = before[before.length - 1];
        const first = before[0];
        const second = before[1];
        toggleCraftingRecipePin(last);
        const afterPin = ids();
        toggleCraftingRecipeHidden(first);
        const afterHide = ids();
        toggleShowHiddenCraftingRecipes();
        const withHidden = ids();
        const hiddenDim = !!document.querySelector(".crafting-recipe-hidden");
        toggleShowHiddenCraftingRecipes();
        toggleCraftingRecipeHidden(first);
        const restored = ids();
        const pinnedSaved = JSON.parse(JSON.stringify(player)).craftingPrefs.pinned;
        return {
            pinnedFirst: afterPin[0] === last,
            hiddenGone: !afterHide.includes(first),
            shown: withHidden.includes(first) && hiddenDim,
            restored: restored.includes(first),
            pinnedSaved,
            last,
            hasButtons: !!document.querySelector(".crafting-pin-button")
        };
    });
    assert.equal(r.pinnedFirst, true);
    assert.equal(r.hiddenGone, true);
    assert.equal(r.shown, true);
    assert.equal(r.restored, true);
    assert.deepEqual(r.pinnedSaved, [r.last]);
    assert.equal(r.hasButtons, true);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("telefon: Przypnij i Ukryj są ikonami obok nazwy, a nie osobną linijką nad kartą", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(async () => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        player.level = 65;
        showScreen("screen-crafting");
        await new Promise(resolve => setTimeout(resolve, 500));
        const card = document.querySelector("#crafting-list .crafting-item[data-crafting-recipe-id]");
        const bar = card.querySelector(".crafting-recipe-pref-bar").getBoundingClientRect();
        const name = card.querySelector(".crafting-item-name").getBoundingClientRect();
        const cardRect = card.getBoundingClientRect();
        const label = card.querySelector(".crafting-pref-label");
        return {
            sameLine: bar.top < name.bottom && bar.bottom > name.top,
            rightOfName: bar.left >= name.left,
            insideCard: bar.right <= cardRect.right && bar.top >= cardRect.top,
            labelHidden: getComputedStyle(label).display === "none",
            titleKept: Boolean(card.querySelector(".crafting-pin-button").title)
        };
    });
    assert.deepEqual(r, { sameLine: true, rightOfName: true, insideCard: true, labelHidden: true, titleKept: true });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
