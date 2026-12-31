/* Synchronizacja zapisu w chmurze: logika js/online/cloudSave.js z udawanym serwerem. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const SOURCE = fs.readFileSync(path.join(__dirname, "../js/online/cloudSave.js"), "utf8");
const HOUR = 3600000;

function save(level, time) {
    return JSON.stringify({ time, player: { level, gold: level * 1000 } });
}

/* Urządzenie z zapisem sprzed 10 godzin (zsynchronizowanym), a w chmurze nowszy z innego urządzenia. */
function openDevice({ localTime, syncedTime, failFirst = 0 }) {
    let now = 100 * HOUR;
    const store = new Map([
        ["idler_save", save(10, localTime ?? now - 10 * HOUR)],
        ["idler_cloud_owner", "u1"],
        ["idler_cloud_rev", "5"],
        ["idler_cloud_synced_time", String(syncedTime ?? now - 10 * HOUR)]
    ]);
    const row = { revision: 9, level: 41, saved_time: now - HOUR, save_data: save(41, now - HOUR) };
    let failures = failFirst;
    const events = {};
    const timers = [];
    const calls = { reloads: 0, notes: [] };
    let account;
    let domReady = null;
    const client = {
        from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () =>
            failures-- > 0 ? { error: new Error("Failed to fetch") } : { data: row } }) }) }),
        rpc: async () => ({ data: { ok: false, error: "conflict" } })
    };
    const context = {
        window: {
            IdlerAccounts: { subscribe: (fn) => { account = fn; }, getState: () => ({ status: "loading" }),
                getClient: () => client },
            location: { reload: () => { calls.reloads += 1; } },
            addEventListener: (name, fn) => { events[name] = fn; }
        },
        document: { readyState: "loading", visibilityState: "visible",
            addEventListener: (name, fn) => { if (name === "DOMContentLoaded") domReady = fn; } },
        localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)),
            removeItem: (k) => store.delete(k) },
        Date: { now: () => now },
        setInterval: (fn) => { timers.push(fn); return timers.length; },
        clearInterval() {}, setTimeout, console: { warn() {}, error() {} },
        showNotification: (text) => calls.notes.push(text)
    };
    vm.createContext(context);
    vm.runInContext(SOURCE, context);
    const flush = () => new Promise((resolve) => setImmediate(resolve));
    return {
        calls, store, events,
        api: context.window.IdlerCloudSave,
        wait: (ms) => { now += ms; },
        /* Gra po starcie sama zapisuje stan lokalny, jeszcze zanim zaloguje się konto. */
        autosave: () => store.set("idler_save", save(10, now)),
        ready: () => { domReady?.(); domReady = null; },
        signIn: async () => { domReady?.(); domReady = null; account({ status: "signedIn", user: { id: "u1" } }); await flush(); },
        tick: async () => { timers.forEach((fn) => fn()); await flush(); }
    };
}

test("stare urządzenie bez nowej gry samo pobiera nowszy zapis, mimo autozapisu przy starcie", async () => {
    const device = openDevice({});
    device.wait(5000);
    device.autosave();
    await device.signIn();
    assert.equal(device.calls.reloads, 1);
    assert.equal(JSON.parse(device.store.get("idler_save")).player.level, 41);
    assert.equal(JSON.parse(device.store.get("idler_save_backup")).player.level, 10);
});

test("niewysłana gra z tego urządzenia nadal daje okno wyboru, a nie ciche nadpisanie", async () => {
    const device = openDevice({ localTime: 98 * HOUR, syncedTime: 90 * HOUR });
    device.autosave();
    await device.signIn();
    assert.equal(device.api.getState().status, "conflict");
    assert.equal(device.calls.reloads, 0);
    await device.tick();
    assert.match(device.calls.notes.join(" "), /nie jest synchronizowany/);
});

test("nowe urządzenie: gra wie, że czeka na zapis, aż uda się go pobrać", async () => {
    const device = openDevice({ failFirst: 1 });
    device.store.clear();
    assert.equal(device.api.getState().waitingForSave, false);
    await device.signIn();
    assert.equal(device.api.getState().status, "offline");
    assert.equal(device.api.getState().waitingForSave, true);
    device.events.online();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(device.calls.reloads, 1);
});

test("urządzenie z postacią nie czeka na zapis, nawet bez sieci", async () => {
    const device = openDevice({ failFirst: 1 });
    await device.signIn();
    assert.equal(device.api.getState().waitingForSave, false);
});

test("po nieudanym sprawdzeniu (brak sieci) synchronizacja jest ponawiana", async () => {
    const device = openDevice({ failFirst: 1 });
    await device.signIn();
    assert.equal(device.api.getState().status, "offline");
    device.wait(3000);
    device.events.online();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(device.calls.reloads, 1);
});
