const test = require("node:test");
const assert = require("node:assert/strict");
const {
    createGameClock, getZonedDateParts, getGameDayInfo, calculateOfflineSeconds, shouldWaitForServerTime
} = require("../js/core/gameTimeCore");

const SECOND = 1000;
const HOUR = 3600 * SECOND;
const DAY = 24 * HOUR;

function makeClock(wall = 1_700_000_000_000, perf = 5000) {
    const state = { wall, perf };
    const clock = createGameClock({ wallNow: () => state.wall, perfNow: () => state.perf });
    return { state, clock };
}

test("bez synchronizacji czas gry to zegar systemowy", () => {
    const { state, clock } = makeClock();
    assert.equal(clock.isSynced(), false);
    assert.equal(clock.now(), state.wall);
    state.wall += 5000;
    assert.equal(clock.now(), state.wall);
});

test("po synchronizacji czas płynie według zegara monotonicznego, a nie systemowego", () => {
    const { state, clock } = makeClock();
    const server = 1_800_000_000_000;
    assert.equal(clock.sync(server, 5000, 5000), true);
    assert.equal(clock.isSynced(), true);
    assert.equal(clock.now(), server);

    state.perf += 10 * SECOND;
    assert.equal(clock.now(), server + 10 * SECOND);

    // przestawienie zegara systemowego o rok nic nie zmienia
    state.wall += 365 * DAY;
    assert.equal(clock.now(), server + 10 * SECOND);
    state.wall -= 800 * DAY;
    assert.equal(clock.now(), server + 10 * SECOND);
});

test("opóźnienie sieci: serwer odpowiedział w połowie zapytania", () => {
    const { state, clock } = makeClock();
    state.perf = 1400; // moment odebrania odpowiedzi
    clock.sync(1_800_000_000_000, 1000, 1400); // 400 ms w obie strony
    assert.equal(clock.now(), 1_800_000_000_000 + 200);
    state.perf += 1000;
    assert.equal(clock.now(), 1_800_000_000_000 + 1200);
});

test("dwóch graczy z różnymi zegarami systemowymi ma ten sam czas gry", () => {
    const a = makeClock(1_700_000_000_000, 100);
    const b = makeClock(1_900_000_000_000, 99999);
    a.clock.sync(1_800_000_000_000, 100, 100);
    b.clock.sync(1_800_000_000_000, 99999, 99999);
    a.state.perf += 3000;
    b.state.perf += 3000;
    assert.equal(a.clock.now(), b.clock.now());
});

test("synchronizacja odrzuca śmieci", () => {
    const { clock } = makeClock();
    assert.equal(clock.sync(NaN, 0, 0), false);
    assert.equal(clock.sync(0, 0, 0), false);
    assert.equal(clock.sync("x", 0, 0), false);
    assert.equal(clock.isSynced(), false);
});

test("ponowna synchronizacja koryguje dryf", () => {
    const { state, clock } = makeClock();
    clock.sync(1_800_000_000_000, 0, 0);
    state.perf += 1000;
    clock.sync(1_800_000_000_000 + 1500, state.perf, state.perf);
    assert.equal(clock.now(), 1_800_000_000_000 + 1500);
});

test("dzień gry liczy się w strefie Europe/Warsaw (zima i lato)", () => {
    // 2026-12-04 23:30 w Warszawie (UTC+1) = 22:30 UTC
    const winter = getGameDayInfo(Date.UTC(2026, 11, 4, 22, 30, 0));
    assert.equal(winter.dayKey, "2026-12-04");
    assert.equal(winter.msToNextDay, 30 * 60 * SECOND);
    // 15 minut później jest już 5 grudnia w Polsce
    assert.equal(getGameDayInfo(Date.UTC(2026, 11, 4, 22, 45, 0)).dayKey, "2026-12-04");
    assert.equal(getGameDayInfo(Date.UTC(2026, 11, 4, 23, 0, 0)).dayKey, "2026-12-05");

    // lato: UTC+2, północ w Warszawie to 22:00 UTC
    assert.equal(getGameDayInfo(Date.UTC(2026, 6, 10, 21, 59, 59)).dayKey, "2026-07-10");
    assert.equal(getGameDayInfo(Date.UTC(2026, 6, 10, 22, 0, 0)).dayKey, "2026-07-11");
});

test("tydzień gry zaczyna się w poniedziałek, a odliczanie do niego jest poprawne", () => {
    // piątek 2026-12-04 (po polsku) → poniedziałek 2026-11-30
    const friday = getGameDayInfo(Date.UTC(2026, 11, 4, 10, 0, 0)); // 11:00 w Polsce
    assert.equal(friday.weekKey, "2026-11-30");
    assert.equal(friday.weekday, 4);
    // do poniedziałku 00:00: reszta piątku (13 h) + sobota + niedziela
    assert.equal(friday.msToNextWeek, 13 * HOUR + 2 * DAY);

    const monday = getGameDayInfo(Date.UTC(2026, 11, 6, 23, 0, 0)); // poniedziałek 00:00 w Polsce
    assert.equal(monday.dayKey, "2026-12-07");
    assert.equal(monday.weekKey, "2026-12-07");
    assert.equal(monday.weekday, 0);
    assert.equal(monday.msToNextWeek, 7 * DAY);

    const sunday = getGameDayInfo(Date.UTC(2026, 11, 6, 22, 0, 0)); // niedziela 23:00
    assert.equal(sunday.weekKey, "2026-11-30");
    assert.equal(sunday.msToNextWeek, HOUR);
});

test("zmiana czasu letniego nie psuje klucza dnia", () => {
    // 2026-03-29: przejście na czas letni, doba ma 23 godziny
    assert.equal(getGameDayInfo(Date.UTC(2026, 2, 28, 23, 0, 0)).dayKey, "2026-03-29");
    assert.equal(getGameDayInfo(Date.UTC(2026, 2, 29, 21, 59, 0)).dayKey, "2026-03-29");
    assert.equal(getGameDayInfo(Date.UTC(2026, 2, 29, 22, 0, 0)).dayKey, "2026-03-30");
});

test("getZonedDateParts: północ to godzina 0, nie 24", () => {
    const parts = getZonedDateParts(Date.UTC(2026, 11, 4, 23, 0, 0));
    assert.deepEqual(parts, { year: 2026, month: 12, day: 5, hour: 0, minute: 0, second: 0 });
});

test("nieobecność: bez czasu serwera liczy się zegar systemowy", () => {
    const r = calculateOfflineSeconds({ savedAt: 1_000_000, nowTime: 1_000_000 + 3 * HOUR });
    assert.deepEqual(r, { seconds: 10800, source: "clock", clockSeconds: 10800, serverSeconds: null });
    assert.equal(calculateOfflineSeconds({ savedAt: 5000, nowTime: 1000 }).seconds, 0);
});

test("nieobecność: z czasem serwera wygrywa mniejsza wartość", () => {
    // zegar przestawiony do przodu o 10 dni: serwer mówi, że minęła 1 godzina
    const forward = calculateOfflineSeconds({
        savedAt: 0, nowTime: 10 * DAY + HOUR, savedServerTime: 1_800_000_000_000, serverNow: 1_800_000_000_000 + HOUR
    });
    assert.equal(forward.seconds, 3600);
    assert.equal(forward.source, "server");

    // zegar cofnięty: serwer mówi o 5 godzinach, zegar o 1 godzinie → 1 godzina (nie ma zysku)
    const back = calculateOfflineSeconds({
        savedAt: 0, nowTime: HOUR, savedServerTime: 1_800_000_000_000, serverNow: 1_800_000_000_000 + 5 * HOUR
    });
    assert.equal(back.seconds, 3600);
    assert.equal(back.source, "clock");

    // zgodne zegary
    assert.equal(calculateOfflineSeconds({
        savedAt: 0, nowTime: 2 * HOUR, savedServerTime: 1_800_000_000_000, serverNow: 1_800_000_000_000 + 2 * HOUR
    }).seconds, 7200);
});

test("nieobecność: śmieciowy czas serwera jest ignorowany", () => {
    const r = calculateOfflineSeconds({ savedAt: 0, nowTime: HOUR, savedServerTime: "x", serverNow: 5 });
    assert.equal(r.source, "clock");
    assert.equal(r.seconds, 3600);
    assert.equal(calculateOfflineSeconds({ savedAt: 0, nowTime: HOUR, savedServerTime: null, serverNow: 1_800_000_000_000 }).source, "clock");
});

test("czekanie na serwer przy starcie tylko po dłuższej nieobecności", () => {
    const now = 1_700_000_000_000;
    assert.equal(shouldWaitForServerTime({ savedAt: now - 60 * SECOND, nowTime: now }), false);
    assert.equal(shouldWaitForServerTime({ savedAt: now - 10 * 60 * SECOND, nowTime: now }), true);
    assert.equal(shouldWaitForServerTime({ savedAt: 0, nowTime: now }), false, "brak zapisu");
    assert.equal(shouldWaitForServerTime({ savedAt: now + HOUR, nowTime: now }), false, "zegar cofnięty");
});
