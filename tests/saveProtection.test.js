/* Testy ochrony zapisu bez uruchamiania przeglądarki. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "../js/save.js"), "utf8");

function createSaveContext(savedValue) {
    const values = new Map();
    if (savedValue !== undefined) values.set("idler_save", savedValue);
    const localStorage = {
        getItem(key) { return values.has(key) ? values.get(key) : null; },
        setItem(key, value) { values.set(key, String(value)); },
        removeItem(key) { values.delete(key); }
    };
    const context = {
        window: {},
        localStorage,
        console,
        player: { level: 1, hp: 10, mana: 5 },
        getDerivedStats: () => ({ maxHp: 10, maxMana: 5 }),
        SAVE_VERSION: 1,
        isSaveFromNewerVersion: data => Number.isInteger(data?.saveVersion) && data.saveVersion > 1,
        migrateSaveData: data => data,
        showNotification: () => {}
    };
    vm.createContext(context);
    vm.runInContext(source, context);
    return { context, values, localStorage };
}

test("zapis z nowszej wersji jest zachowany i blokuje autozapis", () => {
    const original = JSON.stringify({ saveVersion: 2, player: { level: 99, gold: 123456 } });
    const { context, localStorage } = createSaveContext(original);

    assert.equal(context.loadGame(), false);
    assert.equal(context.window.idlerSaveLoadBlocked, true);
    assert.equal(context.window.idlerSaveLoadBlockReason, "newer-version");
    assert.equal(context.saveGame(), false);
    assert.equal(context.startAutoSave(), null);
    assert.equal(localStorage.getItem("idler_save"), original);
});

test("uszkodzony JSON nie jest nadpisywany przez autozapis", () => {
    const original = "{broken-json";
    const { context, localStorage } = createSaveContext(original);

    assert.equal(context.loadGame(), false);
    assert.equal(context.window.idlerSaveLoadBlocked, true);
    assert.equal(context.window.idlerSaveLoadBlockReason, "invalid-save");
    assert.equal(context.saveGame(), false);
    assert.equal(context.startAutoSave(), null);
    assert.equal(localStorage.getItem("idler_save"), original);
});

test("zapis bez danych postaci jest traktowany jako niekompletny", () => {
    const original = JSON.stringify({ saveVersion: 1 });
    const { context, localStorage } = createSaveContext(original);

    assert.equal(context.loadGame(), false);
    assert.equal(context.window.idlerSaveLoadBlocked, true);
    assert.equal(context.saveGame(), false);
    assert.equal(localStorage.getItem("idler_save"), original);
});

test("brak istniejącego zapisu pozwala rozpocząć nową grę", () => {
    const { context } = createSaveContext();

    assert.equal(context.loadGame(), true);
    assert.equal(context.window.idlerSaveLoadBlocked, false);
});
