const test = require("node:test");
const assert = require("node:assert/strict");
const {
    evaluateBackupReminder,
    describeBackupReminder,
    describeBackupStatus,
    formatDays,
    BACKUP_REMINDER_RULES
} = require("../js/core/backupReminderCore");

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse("2026-03-10T12:00:00Z");
const base = { now: NOW, enabled: true, level: 20, trackingSince: NOW - 10 * DAY };
const check = overrides => evaluateBackupReminder({ ...base, ...overrides });

test("przypomina po 7 dniach bez kopii, licząc od pierwszego uruchomienia funkcji", () => {
    const result = check({});
    assert.equal(result.remind, true);
    assert.equal(result.reason, "never-backed-up");
    assert.equal(result.days, 10);
    assert.equal(result.hasBackup, false);
});

test("przed upływem 7 dni nie przypomina", () => {
    assert.equal(check({ trackingSince: NOW - 6 * DAY }).remind, false);
    assert.equal(check({ trackingSince: NOW - 6 * DAY }).reason, "recent-backup");
    assert.equal(check({ trackingSince: NOW - 7 * DAY }).remind, true, "dokładnie 7 dni to już czas");
});

test("świeży eksport odsuwa przypomnienie, stary eksport je włącza", () => {
    assert.equal(check({ lastExportAt: NOW - 2 * DAY }).remind, false);
    const stale = check({ lastExportAt: NOW - 9 * DAY });
    assert.equal(stale.remind, true);
    assert.equal(stale.reason, "stale-backup");
    assert.equal(stale.days, 9);
    assert.equal(stale.hasBackup, true);
});

test("aktualny zapis w chmurze liczy się jako kopia", () => {
    assert.equal(check({ cloudSyncedAt: NOW }).remind, false);
    assert.equal(check({ cloudSyncedAt: NOW - 20 * DAY }).remind, true);
    assert.equal(check({ cloudSyncedAt: NOW, lastExportAt: NOW - 30 * DAY }).remind, false, "liczy się nowsza z kopii");
});

test("nie przypomina: wyłączone, niski poziom, brak odniesienia", () => {
    assert.equal(check({ enabled: false }).reason, "disabled");
    assert.equal(check({ level: 4 }).reason, "low-level");
    assert.equal(check({ level: BACKUP_REMINDER_RULES.minLevel }).remind, true);
    assert.equal(check({ trackingSince: 0 }).reason, "untracked");
    assert.equal(evaluateBackupReminder(null).remind, false);
    assert.equal(evaluateBackupReminder(undefined).remind, false);
});

test("„Później” i odstęp między pokazaniami wyciszają przypomnienie", () => {
    assert.equal(check({ snoozedUntil: NOW + DAY }).reason, "snoozed");
    assert.equal(check({ snoozedUntil: NOW - 1 }).remind, true, "po upływie odroczenia wraca");
    assert.equal(check({ lastShownAt: NOW - 5 * 60 * 60 * 1000 }).reason, "shown-recently");
    assert.equal(check({ lastShownAt: NOW - 21 * 60 * 60 * 1000 }).remind, true);
});

test("cofnięty zegar (kopia „z przyszłości”) nie wywołuje przypomnienia", () => {
    const result = check({ lastExportAt: NOW + 5 * DAY });
    assert.equal(result.remind, false);
    assert.equal(result.days, 0);
});

test("śmieciowe wartości są ignorowane", () => {
    const result = check({ lastExportAt: "abc", cloudSyncedAt: NaN, snoozedUntil: null, lastShownAt: undefined });
    assert.equal(result.remind, true);
});

test("odmiana dni i treść komunikatów", () => {
    assert.equal(formatDays(0), "0 dni");
    assert.equal(formatDays(1), "1 dzień");
    assert.equal(formatDays(2), "2 dni");
    assert.equal(formatDays(12), "12 dni");
    assert.equal(formatDays(-3), "0 dni");

    assert.match(describeBackupReminder({ hasBackup: true, days: 9 }), /Ostatnia kopia zapisu: 9 dni temu/);
    assert.match(describeBackupReminder({ hasBackup: false, days: 9 }), /Nie masz jeszcze kopii zapisu/);
});

test("status w Ustawieniach: brak kopii, kopia sprzed dni, dzisiaj, chmura", () => {
    assert.equal(describeBackupStatus({ now: NOW }), "Nie wykonano jeszcze kopii do pliku.");
    assert.equal(describeBackupStatus({ now: NOW, lastExportAt: NOW - 3 * DAY }), "Ostatnia kopia do pliku: 3 dni temu.");
    assert.equal(describeBackupStatus({ now: NOW, lastExportAt: NOW - 1000 }), "Ostatnia kopia do pliku: dzisiaj.");
    assert.match(describeBackupStatus({ now: NOW, cloudSyncedAt: NOW }), /Zapis w chmurze jest aktualny/);
    assert.match(describeBackupStatus({ now: NOW, cloudSyncedAt: NOW, lastExportAt: NOW - DAY }), /Ostatnia kopia do pliku: 1 dzień temu/);
});
