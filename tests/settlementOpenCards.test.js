const test = require("node:test");
const assert = require("node:assert");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("Osada: rozwinięty kafelek zostaje otwarty po ulepszeniu", async () => {
    const g = await openGame({ seed: 1 });
    await g.evaluate(() => {
        player.gold = 1000000;
        const cost = getSettlementBuildingInfo().find((b) => b.id === "town_hall").cost;
        cost.materials.forEach((m) => player.inventory.push({ itemId: m.itemId, quantity: m.quantity }));
        openSettlementScreen();
        renderSettlementScreen();
    });
    const card = '#settlement-content details[data-building-id="town_hall"]';
    await g.page.click(card + " summary");
    await g.page.click(card + " .settlement-upgrade-button");
    const result = await g.evaluate((selector) => ({
        level: getSettlementBuildingInfo().find((b) => b.id === "town_hall").level,
        open: document.querySelector(selector).open,
        others: document.querySelectorAll("#settlement-content details[open]").length
    }), card);
    assert.deepStrictEqual(result, { level: 2, open: true, others: 1 });
    assert.deepStrictEqual(g.pageErrors, []);
    await g.close();
});
