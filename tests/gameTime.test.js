const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

const START = new Date("2026-01-15T12:00:00Z");
const HOUR = 3600 * 1000;

/* Zapis z podanym czasem zapisu (i opcjonalnie czasem serwera) – gracz poziomu 10 walczy. */
async function buildSave({ savedAt, serverTime }) {
    const g = await openGame({ startTime: START });
    const save = await g.evaluate(() => {
        player.level = 10;
        startFight();
        saveGame();
        return localStorage.getItem("idler_save");
    });
    await g.close();
    const data = JSON.parse(save);
    data.time = savedAt;
    data.serverTime = serverTime === undefined ? null : serverTime;
    return JSON.stringify(data);
}

test("synchronizacja z serwerem: czas gry nie zależy od zegara systemowego", async () => {
    const SERVER = Date.UTC(2026, 5, 1, 10, 0, 0);
    const g = await openGame({ serverTime: () => SERVER });
    const r = await g.evaluate(async () => {
        const ok = await syncGameTime();
        const first = getGameNow();
        const realNow = Date.now;
        Date.now = () => realNow() + 400 * 24 * 3600 * 1000; // rok do przodu
        const afterShift = getGameNow();
        Date.now = realNow;
        return { ok, synced: isGameTimeSynced(), first, afterShift };
    });
    assert.equal(r.ok, true);
    assert.equal(r.synced, true);
    assert.ok(Math.abs(r.first - SERVER) < 5000, "czas gry ≈ czas serwera");
    assert.ok(Math.abs(r.afterShift - r.first) < 100, "zmiana zegara systemowego nie rusza czasu gry");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("serwer niedostępny: czas gry to zegar systemowy, bez błędów", async () => {
    const g = await openGame();
    const r = await g.evaluate(async () => {
        const ok = await syncGameTime();
        return { ok, synced: isGameTimeSynced(), diff: Math.abs(getGameNow() - Date.now()) };
    });
    assert.equal(r.ok, false);
    assert.equal(r.synced, false);
    assert.ok(r.diff < 50);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("zapis zawiera czas serwera tylko gdy go znamy", async () => {
    const SERVER = Date.UTC(2026, 5, 1, 10, 0, 0);
    const withServer = await openGame({ serverTime: () => SERVER });
    const synced = await withServer.evaluate(async () => {
        await syncGameTime();
        saveGame();
        return JSON.parse(localStorage.getItem("idler_save")).serverTime;
    });
    assert.ok(Math.abs(synced - SERVER) < 5000);
    await withServer.close();

    const offline = await openGame();
    const none = await offline.evaluate(async () => {
        await syncGameTime();
        saveGame();
        return JSON.parse(localStorage.getItem("idler_save")).serverTime;
    });
    assert.equal(none, null);
    await offline.close();
});

test("dzień zadań dziennych i kupca idzie za czasem serwera, nie zegara gracza (Europe/Warsaw)", async () => {
    // 2026-06-01 23:30 w Warszawie (UTC+2) = 21:30 UTC; zegar gracza stoi na 15 stycznia
    const SERVER = Date.UTC(2026, 5, 1, 21, 30, 0);
    const g = await openGame({ serverTime: () => SERVER });
    const r = await g.evaluate(async () => {
        await syncGameTime();
        const synced = getDailyQuestDayKey();
        ensureTravelingMerchantState();
        return { synced, week: getDailyQuestWeekKey(), merchantDay: player.travelingMerchant.dayKey,
            toNextDay: getGameDayInfoNow().msToNextDay };
    });
    assert.equal(r.synced, "2026-06-01");
    assert.equal(r.merchantDay, "2026-06-01");
    assert.equal(r.week, "2026-06-01"); // poniedziałek
    assert.ok(Math.abs(r.toNextDay - 30 * 60 * 1000) < 5000);
    await g.close();
});

test("start po dłuższej nieobecności czeka na serwer i liczy nieobecność według niego", async () => {
    // Zegar gracza mówi: 10 godzin, serwer: tylko 1 godzina (zegar przestawiony do przodu).
    const SERVER_NOW = Date.UTC(2026, 5, 1, 10, 0, 0);
    const saved = await buildSave({
        savedAt: START.getTime() - 10 * HOUR,
        serverTime: SERVER_NOW - 1 * HOUR
    });
    const g = await openGame({
        startTime: START,
        storage: { idler_save: saved },
        serverTime: () => SERVER_NOW,
        keepOverlays: true
    });
    await g.page.waitForFunction(() => document.getElementById("offline-summary-overlay") !== null, null, { timeout: 15000 });
    const r = await g.evaluate(() => ({
        synced: isGameTimeSynced(),
        history: (player.offlineSummaryHistory || []).map(entry => (entry.durationMilliseconds / 1000)),
        raw: JSON.stringify((player.offlineSummaryHistory || [])[0] || {}).slice(0, 300)
    }));
    assert.equal(r.synced, true);
    assert.ok(r.history.length >= 1, r.raw);
    assert.ok(Math.abs(r.history[0] - 3600) < 120, "nieobecność ≈ 1 godzina, a nie 10: " + r.history[0]);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("start po dłuższej nieobecności bez serwera używa zegara systemowego", async () => {
    const saved = await buildSave({ savedAt: START.getTime() - 5 * HOUR });
    const g = await openGame({ startTime: START, storage: { idler_save: saved }, keepOverlays: true });
    await g.page.waitForFunction(() => document.getElementById("offline-summary-overlay") !== null, null, { timeout: 15000 });
    const seconds = await g.evaluate(() => {
        const entry = (player.offlineSummaryHistory || [])[0] || {};
        return (entry.durationMilliseconds / 1000);
    });
    assert.ok(Math.abs(seconds - 5 * 3600) < 120, "5 godzin według zegara: " + seconds);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("start po krótkiej nieobecności startuje poprawnie z serwerem czasu", async () => {
    const saved = await buildSave({ savedAt: START.getTime() - 60 * 1000 });
    const g = await openGame({ startTime: START, storage: { idler_save: saved }, serverTime: () => START.getTime() });
    const started = await g.evaluate(() => typeof player === "object" && player.level === 10);
    assert.equal(started, true);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("po synchronizacji Date.now() to czas gry: przestawienie zegara systemowego nic nie zmienia", async () => {
    const SERVER_NOW = START.getTime() + 3 * HOUR; // serwer wyprzedza zegar gracza o 3 godziny
    const g = await openGame({ startTime: START, serverTime: () => SERVER_NOW });
    const first = await g.evaluate(() => ({ active: isGameTimeSystemClock(), now: Date.now() }));
    assert.equal(first.active, true);
    assert.ok(Math.abs(first.now - SERVER_NOW) < 60 * 1000, "Date.now ≈ czas serwera: " + (first.now - SERVER_NOW));

    // Gracz przestawia zegar o rok do przodu – czas gry płynie dalej wg zegara monotonicznego.
    await g.page.clock.setSystemTime(new Date(START.getTime() + 365 * 24 * HOUR));
    const after = await g.evaluate(() => Date.now());
    assert.ok(Math.abs(after - SERVER_NOW) < 5 * 60 * 1000, "Date.now po zmianie zegara: " + (after - SERVER_NOW));
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("bez serwera Date.now() zostaje zegarem systemowym", async () => {
    const g = await openGame({ startTime: START });
    const active = await g.evaluate(() => isGameTimeSystemClock());
    assert.equal(active, false);
    await g.close();
});

test("bez synchronizacji dzień gry liczy się z zegara systemowego w strefie Europe/Warsaw", async () => {
    const g = await openGame(); // zegar testu: 2026-01-15 12:00 UTC = 13:00 w Warszawie
    const r = await g.evaluate(() => ({ day: getDailyQuestDayKey(), synced: isGameTimeSynced() }));
    assert.equal(r.synced, false);
    assert.equal(r.day, "2026-01-15");
    await g.close();
});
