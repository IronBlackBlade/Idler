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

test("automatyczna kopia nie nadpisuje kopii utworzonej przed importem lub synchronizacją", () => {
    const values = new Map([
        ["idler_save", JSON.stringify({ saveVersion: 1, player: { level: 4 }, time: 100 })],
        ["idler_save_backup", JSON.stringify({ saveVersion: 1, player: { level: 2 }, time: 50 })],
        ["idler_save_backup_at", "0"]
    ]);
    const localStorage = {
        getItem(key) { return values.has(key) ? values.get(key) : null; },
        setItem(key, value) { values.set(key, String(value)); },
        removeItem(key) { values.delete(key); }
    };
    const context = {
        window: {},
        localStorage,
        SAVE_VERSION: 1,
        document: { visibilityState: "visible" },
        console,
        player: { level: 9, hp: 10, mana: 5 },
        enemy: {},
        quests: [],
        isFighting: false,
        getCurrentActivityTypeForSave: () => null
    };
    vm.createContext(context);
    vm.runInContext(source, context);

    assert.equal(context.saveGame(), true);
    assert.equal(JSON.parse(localStorage.getItem("idler_save_auto_backup")).player.level, 4,
        "automatyczna kopia powinna przechować poprzedni zapis");
    assert.equal(JSON.parse(localStorage.getItem("idler_save_backup")).player.level, 2,
        "kopia sprzed importu/synchronizacji nie może zostać nadpisana");
    assert.equal(JSON.parse(localStorage.getItem("idler_save")).player.level, 9,
        "bieżący zapis powinien zostać zapisany normalnie");
});

test("brak dostępu do localStorage blokuje wczytanie i autozapis zamiast tworzyć nową postać", () => {
    const { context, localStorage } = createSaveContext();
    localStorage.getItem = () => { throw new Error("SecurityError"); };

    assert.equal(context.loadGame(), false);
    assert.equal(context.window.idlerSaveLoadBlocked, true);
    assert.equal(context.window.idlerSaveLoadBlockReason, "storage-unavailable");
    assert.equal(context.saveGame(), false);
    assert.equal(context.startAutoSave(), null);
});

test("brak miejsca przy zapisie nie nadpisuje poprzedniego zapisu", () => {
    const original = JSON.stringify({ saveVersion: 1, player: { level: 7 }, time: 10 });
    const { context, localStorage } = createSaveContext(original);
    localStorage.setItem = (key, value) => {
        if (key === "idler_save") throw new Error("QuotaExceededError");
    };
    Object.assign(context, {
        document: { visibilityState: "visible" },
        enemy: {},
        quests: [],
        isFighting: false,
        getCurrentActivityTypeForSave: () => null
    });

    assert.equal(context.saveGame(), false);
    assert.equal(context.window.idlerLastSaveError.message, "QuotaExceededError");
    assert.equal(localStorage.getItem("idler_save"), original);
});

test("brak miejsca na automatyczną kopię nie blokuje właściwego zapisu", () => {
    const original = JSON.stringify({ saveVersion: 1, player: { level: 4 }, time: 10 });
    const { context, localStorage, values } = createSaveContext(original);
    localStorage.getItem = key => values.has(key) ? values.get(key) : null;
    localStorage.setItem = (key, value) => {
        if (key === "idler_save_auto_backup") throw new Error("QuotaExceededError");
        values.set(key, String(value));
    };
    values.set("idler_save_backup_at", "0");
    Object.assign(context, {
        document: { visibilityState: "visible" },
        enemy: {},
        quests: [],
        isFighting: false,
        getCurrentActivityTypeForSave: () => null
    });
    context.player.level = 12;

    assert.equal(context.saveGame(), true);
    assert.equal(JSON.parse(localStorage.getItem("idler_save")).player.level, 12);
    assert.equal(localStorage.getItem("idler_save_auto_backup"), null);
});
