/*
 * Wspólny czas gry: czysta logika (bez DOM, localStorage i sieci).
 *
 * Idea: serwer jest jedynym wzorcem czasu. Gra zapamiętuje parę
 * (czas serwera, zegar monotoniczny w chwili odpowiedzi) i od tej pory liczy
 * "czas gry" = czas serwera + upływ zegara monotonicznego. Zmiana zegara systemowego
 * nic wtedy nie zmienia, a wszyscy gracze widzą ten sam czas (z dokładnością do pingu).
 * Bez synchronizacji używamy zegara systemowego jako zastępczego.
 *
 * Testy: tests/gameTimeCore.test.js.
 */
(function (root) {
    const GAME_TIME_ZONE = "Europe/Warsaw"; // wspólny reset dnia dla wszystkich graczy
    const DAY_MS = 24 * 60 * 60 * 1000;

    /*
     * Zegar gry. `wallNow` i `perfNow` podajemy z zewnątrz (łatwe testy).
     * sync(serverMs, sentPerf, receivedPerf): odpowiedź serwera liczymy
     * jako moment w połowie drogi zapytania.
     */
    function createGameClock({ wallNow, perfNow }) {
        let anchorServerMs = null;
        let anchorPerf = 0;

        return {
            sync(serverMs, sentPerf, receivedPerf) {
                const server = Number(serverMs);
                if (!Number.isFinite(server) || server <= 0) {
                    return false;
                }
                const sent = Number(sentPerf);
                const received = Number(receivedPerf);
                const roundTrip = Number.isFinite(sent) && Number.isFinite(received)
                    ? Math.max(0, received - sent)
                    : 0;
                // Serwer odpowiedział w połowie zapytania, więc od odpowiedzi minęła połowa podróży.
                anchorServerMs = server + roundTrip / 2;
                anchorPerf = Number.isFinite(received) ? received : perfNow();
                return true;
            },
            isSynced() {
                return anchorServerMs !== null;
            },
            now() {
                return anchorServerMs === null
                    ? wallNow()
                    : anchorServerMs + (perfNow() - anchorPerf);
            },
            /* Różnica: czas gry minus zegar systemowy (do diagnostyki). */
            offsetFromWall() {
                return anchorServerMs === null ? 0 : this.now() - wallNow();
            }
        };
    }

    const formatters = new Map();

    function getFormatter(timeZone) {
        if (!formatters.has(timeZone)) {
            formatters.set(timeZone, new Intl.DateTimeFormat("en-GB", {
                timeZone,
                hourCycle: "h23",
                year: "numeric", month: "2-digit", day: "2-digit",
                hour: "2-digit", minute: "2-digit", second: "2-digit"
            }));
        }
        return formatters.get(timeZone);
    }

    /* Rozbija chwilę na datę i godzinę w danej strefie. */
    function getZonedDateParts(ms, timeZone = GAME_TIME_ZONE) {
        const parts = {};
        getFormatter(timeZone).formatToParts(new Date(ms)).forEach(part => {
            if (part.type !== "literal") {
                parts[part.type] = Number(part.value);
            }
        });
        return {
            year: parts.year, month: parts.month, day: parts.day,
            hour: parts.hour % 24, minute: parts.minute, second: parts.second
        };
    }

    function pad2(value) {
        return String(value).padStart(2, "0");
    }

    /*
     * Informacje o "dniu gry" dla chwili `ms` w strefie gry:
     * klucz dnia i tygodnia (poniedziałek) oraz ile ms zostało do końca dnia i tygodnia.
     */
    function getGameDayInfo(ms, timeZone = GAME_TIME_ZONE) {
        const p = getZonedDateParts(ms, timeZone);
        const dayKey = p.year + "-" + pad2(p.month) + "-" + pad2(p.day);

        // Dzień tygodnia z daty kalendarzowej (UTC, bez wpływu stref i czasu letniego).
        const civil = Date.UTC(p.year, p.month - 1, p.day);
        const weekday = (new Date(civil).getUTCDay() + 6) % 7; // 0 = poniedziałek
        const monday = new Date(civil - weekday * DAY_MS);
        const weekKey = monday.getUTCFullYear() + "-" + pad2(monday.getUTCMonth() + 1) + "-" +
            pad2(monday.getUTCDate());

        const secondsSinceMidnight = p.hour * 3600 + p.minute * 60 + p.second;
        const msToNextDay = Math.max(1000, DAY_MS - secondsSinceMidnight * 1000);
        const daysToMonday = 7 - weekday;
        const msToNextWeek = msToNextDay + (daysToMonday - 1) * DAY_MS;

        return { dayKey, weekKey, weekday, msToNextDay, msToNextWeek };
    }

    /*
     * Ile sekund gracz był nieobecny.
     *  - zegar systemowy: nowTime - savedAt,
     *  - czas serwera: serverNow - savedServerTime (gdy znamy oba).
     * Gdy mamy czas serwera, bierzemy MNIEJSZĄ wartość: przestawienie zegara do przodu
     * nie daje wtedy dodatkowych nagród, a do tyłu może tylko zmniejszyć nagrodę.
     */
    function calculateOfflineSeconds({ savedAt, nowTime, savedServerTime, serverNow }) {
        const clockSeconds = Math.max(0, Math.floor((nowTime - savedAt) / 1000));
        const hasServer = Number.isFinite(Number(savedServerTime)) && Number(savedServerTime) > 0 &&
            Number.isFinite(Number(serverNow)) && Number(serverNow) > 0;
        if (!hasServer) {
            return { seconds: clockSeconds, source: "clock", clockSeconds, serverSeconds: null };
        }
        const serverSeconds = Math.max(0, Math.floor((serverNow - savedServerTime) / 1000));
        return {
            seconds: Math.min(clockSeconds, serverSeconds),
            source: serverSeconds < clockSeconds ? "server" : "clock",
            clockSeconds,
            serverSeconds
        };
    }

    /* Czy przy starcie warto czekać na serwer czasu (tylko przy dłuższej nieobecności). */
    function shouldWaitForServerTime({ savedAt, nowTime, minAbsenceMs = 5 * 60 * 1000 }) {
        return Number.isFinite(Number(savedAt)) && Number(savedAt) > 0 &&
            nowTime - savedAt >= minAbsenceMs;
    }

    const api = {
        GAME_TIME_ZONE,
        createGameClock,
        getZonedDateParts,
        getGameDayInfo,
        calculateOfflineSeconds,
        shouldWaitForServerTime
    };

    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }

    Object.assign(root, api);
})(typeof globalThis !== "undefined" ? globalThis : this);
