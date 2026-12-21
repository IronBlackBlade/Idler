const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function createInventoryContext(initialInventory = []) {
    const context = {
        player: { inventory: initialInventory },
        items: {
            health_potion: { id: "health_potion", name: "Mikstura zdrowia", type: "potion" },
            ore: { id: "ore", name: "Ruda", type: "material" }
        },
        console,
        Math,
        Number,
        Array,
        Map,
        Object,
        JSON
    };
    vm.createContext(context);
    const root = path.resolve(__dirname, "..");
    vm.runInContext(fs.readFileSync(path.join(root, "js/inventory.js"), "utf8"), context);
    vm.runInContext(fs.readFileSync(path.join(root, "js/loot.js"), "utf8"), context);
    return context;
}

test("ilość przedmiotu sumuje historyczne duplikaty stosów", () => {
    const game = createInventoryContext([
        { itemId: "health_potion", quantity: 12000 },
        { itemId: "health_potion", quantity: 3000 }
    ]);
    assert.equal(game.getInventoryItemQuantity("health_potion"), 15000);
});

test("normalizacja łączy duplikaty i usuwa nieprawidłowe ilości", () => {
    const game = createInventoryContext([
        { itemId: "health_potion", quantity: 12000 },
        { itemId: "health_potion", quantity: 3000 },
        { itemId: "ore", quantity: Infinity },
        { itemId: "ore", quantity: -4 },
        { itemId: "", quantity: 5 }
    ]);
    game.normalizeInventoryStacks();
    assert.deepEqual(JSON.parse(JSON.stringify(game.player.inventory)), [
        { itemId: "health_potion", quantity: 15000 }
    ]);
});

test("dodanie 15000 mikstur zachowuje pełną ilość", () => {
    const game = createInventoryContext();
    assert.equal(game.addItemToInventory("health_potion", 15000), true);
    assert.equal(game.getInventoryItemQuantity("health_potion"), 15000);
});

test("dodanie odrzuca Infinity, NaN, zero i ujemne ilości", () => {
    const game = createInventoryContext();
    for (const quantity of [Infinity, NaN, 0, -1]) {
        assert.equal(game.addItemToInventory("health_potion", quantity), false);
    }
    assert.equal(game.getInventoryItemQuantity("health_potion"), 0);
});

test("usuwanie jest atomowe i nie kasuje stosu przy zbyt dużej żądanej ilości", () => {
    const game = createInventoryContext([
        { itemId: "health_potion", quantity: 12000 },
        { itemId: "health_potion", quantity: 3000 }
    ]);
    assert.equal(game.removeItemFromInventory("health_potion", 15001), false);
    assert.equal(game.getInventoryItemQuantity("health_potion"), 15000);
    assert.equal(game.removeItemFromInventory("health_potion", 7493), true);
    assert.equal(game.getInventoryItemQuantity("health_potion"), 7507);
});

test("usuwanie odrzuca wartości ujemne i niecałkowite", () => {
    const game = createInventoryContext([{ itemId: "ore", quantity: 10 }]);
    assert.equal(game.removeItemFromInventory("ore", -2), false);
    assert.equal(game.removeItemFromInventory("ore", 1.5), false);
    assert.equal(game.getInventoryItemQuantity("ore"), 10);
});
