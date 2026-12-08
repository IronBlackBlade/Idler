const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("sprzedaż: wybrana ilość, historia 5 transakcji i cofnięcie", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const out = {};
        addItemToInventory("wolf_fang", 100);
        const goldBefore = player.gold;
        openSellQuantityDialog("wolf_fang");
        out.dialog = !!document.getElementById("sale-quantity-input");
        document.getElementById("sale-quantity-input").value = "30";
        confirmSellQuantity("wolf_fang");
        out.left = getInventoryItemQuantity("wolf_fang");
        out.gained = player.gold - goldBefore;
        out.history = player.saleHistory.length;
        out.entryQty = player.saleHistory[0].items[0].quantity;
        // 6 sprzedaży – historia trzyma tylko 5
        for (let i = 0; i < 6; i++) sellItem("wolf_fang", 1);
        out.capped = player.saleHistory.length;
        const goldAfter = player.gold;
        const id = player.saleHistory[0].id;
        const entryGold = player.saleHistory[0].gold;
        out.undone = undoSale(id);
        out.goldAfterUndo = goldAfter - player.gold === entryGold;
        out.fangsBack = getInventoryItemQuantity("wolf_fang") === out.left - 6 + 1;
        out.lock = player.hotMerchandiseLockedUntil > Date.now();
        out.historyAfter = player.saleHistory.length;
        return out;
    });
    assert.equal(r.dialog, true);
    assert.equal(r.left, 70);
    assert.ok(r.gained > 0);
    assert.equal(r.history, 1);
    assert.equal(r.entryQty, 30);
    assert.equal(r.capped, 5);
    assert.equal(r.undone, true);
    assert.equal(r.goldAfterUndo, true);
    assert.equal(r.fangsBack, true);
    assert.equal(r.lock, true);
    assert.equal(r.historyAfter, 4);
    await g.close();
});

test("sprzedaż: nie można cofnąć, gdy zabrakło złota na zwrot; cofnięcie śmieci przywraca wiele przedmiotów", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const out = {};
        addItemToInventory("wolf_fang", 10);
        sellItem("wolf_fang", 10);
        const id = player.saleHistory[0].id;
        const gold = player.saleHistory[0].gold;
        player.gold = 0;
        out.blocked = undoSale(id) === false && getInventoryItemQuantity("wolf_fang") === 0;
        player.gold = gold;
        out.ok = undoSale(id) === true && getInventoryItemQuantity("wolf_fang") === 10;
        // wielu przedmiotów naraz (jak „Sprzedaj śmieci”)
        player.saleHistory = [{ id: "multi", at: Date.now(), gold: 0, items: [{ itemId: "wolf_fang", quantity: 2 }, { itemId: "rat_tail", quantity: 3 }] }];
        undoSale("multi");
        out.multi = getInventoryItemQuantity("wolf_fang") === 12 && getInventoryItemQuantity("rat_tail") >= 3;
        openSaleUndoDialog();
        out.undoDialog = !!document.getElementById("sale-dialog-overlay");
        return out;
    });
    assert.deepEqual(r, { blocked: true, ok: true, multi: true, undoDialog: true });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
