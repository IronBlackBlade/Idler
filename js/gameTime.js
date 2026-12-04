/*
 * Wspólny czas gry – część przeglądarkowa (logika: js/core/gameTimeCore.js).
 *
 * Gra pyta serwer o czas (funkcja SQL idler_server_time, supabase/server_time.sql)
 * zwykłym zapytaniem HTTP, więc działa też dla gościa i przed zalogowaniem.
 * Po odpowiedzi czas gry płynie według zegara monotonicznego, niezależnie od zegara systemowego.
 * Gdy serwer jest niedostępny, getGameNow() zwraca zegar systemowy.
 */
const gameClock = createGameClock({
    wallNow: () => Date.now(),
    perfNow: () => (typeof performance !== "undefined" ? performance.now() : 0)
});

const GAME_TIME_SYNC_INTERVAL_MS = 5 * 60 * 1000;
const GAME_TIME_REQUEST_TIMEOUT_MS = 4000;
let gameTimeSyncPromise = null;

/* Aktualny czas gry (ms od 1970): z serwera, gdy znamy go, w przeciwnym razie z zegara systemowego. */
function getGameNow() {
    return gameClock.now();
}

function isGameTimeSynced() {
    return gameClock.isSynced();
}

function getGameTimeConfig() {
    const config = window.IDLER_ONLINE_CONFIG || {};
    const url = String(config.supabaseUrl || "").trim().replace(/\/+$/, "");
    const key = String(config.supabaseAnonKey || "").trim();
    return url && key ? { url, key } : null;
}

/* Jedno zapytanie o czas serwera. Zwraca true, gdy synchronizacja się udała. */
function syncGameTime(timeoutMs = GAME_TIME_REQUEST_TIMEOUT_MS) {
    const config = getGameTimeConfig();
    if (!config || typeof fetch !== "function") {
        return Promise.resolve(false);
    }
    if (gameTimeSyncPromise) {
        return gameTimeSyncPromise;
    }

    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    const sentPerf = performance.now();

    gameTimeSyncPromise = fetch(config.url + "/rest/v1/rpc/idler_server_time", {
        method: "POST",
        headers: {
            apikey: config.key,
            Authorization: "Bearer " + config.key,
            "Content-Type": "application/json"
        },
        body: "{}",
        cache: "no-store",
        signal: controller ? controller.signal : undefined
    })
        .then(response => (response.ok ? response.json() : null))
        .then(value => gameClock.sync(Number(value), sentPerf, performance.now()))
        .catch(() => false)
        .finally(() => {
            if (timer) {
                clearTimeout(timer);
            }
            gameTimeSyncPromise = null;
        });

    return gameTimeSyncPromise;
}

/*
 * Przy starcie czekamy na czas serwera tylko wtedy, gdy gracz był nieobecny dłużej niż
 * kilka minut (od tego zależą nagrody offline). Zwraca obietnicę, na którą warto poczekać,
 * albo null, gdy można startować od razu (synchronizacja wtedy idzie w tle).
 */
function syncGameTimeBeforeStart() {
    let savedAt = 0;
    try {
        const raw = localStorage.getItem("idler_save");
        savedAt = raw ? Number(JSON.parse(raw).time) : 0;
    } catch (error) {
        savedAt = 0;
    }

    if (!shouldWaitForServerTime({ savedAt, nowTime: Date.now() }) || !getGameTimeConfig()) {
        syncGameTime().catch(() => {});
        return null;
    }
    return syncGameTime();
}

/* Okresowa ponowna synchronizacja (koryguje dryf zegara monotonicznego). */
function startGameTimeSync() {
    setInterval(() => {
        syncGameTime().catch(() => {});
    }, GAME_TIME_SYNC_INTERVAL_MS);
}
