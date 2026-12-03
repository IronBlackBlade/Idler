/*
 * Czysta logika przypomnienia o kopii zapisu: kiedy przypomnieć i jak opisać wiek kopii.
 * Nie dotyka `player`, `window`, localStorage ani DOM – dostaje dane w argumentach,
 * więc da się ją testować samym Node (tests/backupReminderCore.test.js).
 */
(function (root) {
    const HOUR = 60 * 60 * 1000;
    const DAY = 24 * HOUR;

    const BACKUP_REMINDER_RULES = Object.freeze({
        minLevel: 5,          // poniżej tego poziomu nie ma jeszcze czego chronić
        remindAfterDays: 7,   // tyle dni bez kopii, zanim pojawi się przypomnienie
        snoozeDays: 3,        // „Później” odkłada przypomnienie o tyle dni
        minGapHours: 20       // nie częściej niż raz na tyle godzin (np. po przeładowaniach)
    });

    function toTime(value) {
        const number = Number(value);
        return Number.isFinite(number) && number > 0 ? number : 0;
    }

    /* Odmiana: 1 dzień, w pozostałych przypadkach (też 0, 2–4, 12–14) „dni”. */
    function formatDays(days) {
        const count = Math.max(0, Math.floor(Number(days) || 0));
        return count === 1 ? "1 dzień" : count + " dni";
    }

    /*
     * Wejście: { now, enabled, level, lastExportAt, cloudSyncedAt, trackingSince,
     *            snoozedUntil, lastShownAt }.
     * Kopią jest eksport do pliku/schowka albo aktualny zapis w chmurze (cloudSyncedAt).
     * Wyjście: { remind, reason, days, hasBackup }.
     */
    function evaluateBackupReminder(input, rules) {
        const rule = rules || BACKUP_REMINDER_RULES;
        const data = input || {};
        const now = toTime(data.now);
        const lastBackupAt = Math.max(toTime(data.lastExportAt), toTime(data.cloudSyncedAt));
        const reference = lastBackupAt || toTime(data.trackingSince);
        const hasBackup = lastBackupAt > 0;
        const idle = reference ? now - reference : 0;
        const days = Math.max(0, Math.floor(idle / DAY));

        const result = (remind, reason) => ({ remind, reason, days, hasBackup });

        if (data.enabled === false) {
            return result(false, "disabled");
        }

        if ((Number(data.level) || 0) < rule.minLevel) {
            return result(false, "low-level");
        }

        if (!reference) {
            return result(false, "untracked");
        }

        if (idle < rule.remindAfterDays * DAY) {
            return result(false, "recent-backup");
        }

        if (toTime(data.snoozedUntil) > now) {
            return result(false, "snoozed");
        }

        const lastShownAt = toTime(data.lastShownAt);

        if (lastShownAt && now - lastShownAt < rule.minGapHours * HOUR) {
            return result(false, "shown-recently");
        }

        return result(true, hasBackup ? "stale-backup" : "never-backed-up");
    }

    /* Treść przypomnienia. */
    function describeBackupReminder(result) {
        if (result && result.hasBackup) {
            return "Ostatnia kopia zapisu: " + formatDays(result.days) + " temu. " +
                "Postać jest tylko w tej przeglądarce – wyczyszczenie jej danych usunie ją bezpowrotnie.";
        }

        return "Nie masz jeszcze kopii zapisu. " +
            "Postać jest tylko w tej przeglądarce – wyczyszczenie jej danych usunie ją bezpowrotnie.";
    }

    /* Jednolinijkowy status do Ustawień. */
    function describeBackupStatus(input) {
        const data = input || {};
        const now = toTime(data.now);
        const exportAt = toTime(data.lastExportAt);

        if (toTime(data.cloudSyncedAt)) {
            return "Zapis w chmurze jest aktualny – kopia do pliku jest dodatkowa." +
                (exportAt ? " Ostatnia kopia do pliku: " + describeAge(now, exportAt) + "." : "");
        }

        return exportAt
            ? "Ostatnia kopia do pliku: " + describeAge(now, exportAt) + "."
            : "Nie wykonano jeszcze kopii do pliku.";
    }

    function describeAge(now, then) {
        const days = Math.floor(Math.max(0, now - then) / DAY);
        return days === 0 ? "dzisiaj" : formatDays(days) + " temu";
    }

    const api = {
        BACKUP_REMINDER_RULES,
        evaluateBackupReminder,
        describeBackupReminder,
        describeBackupStatus,
        formatDays
    };

    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }

    Object.assign(root, api);
})(typeof globalThis !== "undefined" ? globalThis : this);
