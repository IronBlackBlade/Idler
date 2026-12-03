const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

const DAY = 24 * 60 * 60 * 1000;
const START = Date.parse("2026-01-15T12:00:00Z"); // czas startowy zegara testowego (helpers.js)

/* Gra z postacią na danym poziomie i śledzeniem kopii zaczętym `daysAgo` dni temu. */
async function openWithTracking(daysAgo, extraStorage = {}) {
    const g = await openGame({
        storage: { idler_backup_tracking_since: String(START - daysAgo * DAY), ...extraStorage }
    });
    await g.evaluate(() => { player.level = 20; });
    return g;
}

/* Zegar testowy tyka podczas startu gry, więc daty porównujemy z tolerancją minuty. */
const near = (actual, expected) => Math.abs(actual - expected) < 60 * 1000;

const bannerText = g => g.evaluate(() => {
    const banner = document.getElementById("backup-reminder");
    return banner ? banner.textContent : null;
});

test("pierwsze uruchomienie: zaczyna odliczanie i nie pokazuje baneru od razu", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.level = 20;
        const result = checkBackupReminder();
        return {
            banner: Boolean(document.getElementById("backup-reminder")),
            reason: result.reason,
            tracked: Number(localStorage.getItem("idler_backup_tracking_since")) > 0
        };
    });
    assert.deepEqual(r, { banner: false, reason: "recent-backup", tracked: true });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("po 7 dniach bez kopii pokazuje baner z trzema przyciskami", async () => {
    const g = await openWithTracking(8);
    await g.evaluate(() => checkBackupReminder());
    const text = await bannerText(g);
    assert.match(text, /Zrób kopię zapisu/);
    assert.match(text, /Nie masz jeszcze kopii zapisu/);
    for (const id of ["backup-reminder-export", "backup-reminder-later", "backup-reminder-off"]) {
        assert.equal(await g.evaluate(i => Boolean(document.getElementById(i)), id), true, id);
    }
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("niski poziom i świeża kopia nie wywołują baneru", async () => {
    const low = await openWithTracking(30);
    await low.evaluate(() => { player.level = 3; checkBackupReminder(); });
    assert.equal(await bannerText(low), null);
    await low.close();

    const fresh = await openWithTracking(30, { idler_backup_last_export: String(START - 2 * DAY) });
    await fresh.evaluate(() => checkBackupReminder());
    assert.equal(await bannerText(fresh), null);
    await fresh.close();
});

test("zalogowany z aktualnym zapisem w chmurze nie jest przypominany", async () => {
    const g = await openWithTracking(30);
    // IdlerCloudSave to stała w skrypcie globalnym, więc podmieniamy metodę jej obiektu.
    const result = await g.evaluate(() => {
        IdlerCloudSave.getState = () => ({ status: "synced", lastSyncedAt: Date.now() });
        return { result: checkBackupReminder() };
    });
    assert.equal(await bannerText(g), null);
    assert.equal(result.result.remind, false);
    await g.close();
});

test("„Eksportuj teraz” pobiera plik, zapisuje datę kopii i chowa baner", async () => {
    const g = await openWithTracking(8);
    await g.evaluate(() => checkBackupReminder());
    const [download] = await Promise.all([
        g.page.waitForEvent("download"),
        g.page.click("#backup-reminder-export")
    ]);
    assert.match(download.suggestedFilename(), /^idler-zapis-.*\.json$/);

    const r = await g.evaluate(() => ({
        banner: Boolean(document.getElementById("backup-reminder")),
        lastExport: Number(localStorage.getItem("idler_backup_last_export")),
        again: checkBackupReminder().reason,
        status: document.getElementById("backup-status").textContent
    }));
    assert.equal(r.banner, false);
    assert.ok(near(r.lastExport, START), "data kopii = teraz");
    assert.equal(r.again, "recent-backup");
    assert.equal(r.status, "Ostatnia kopia do pliku: dzisiaj.");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("kopia do schowka też liczy się jako kopia", async () => {
    const g = await openWithTracking(8);
    await g.evaluate(async () => {
        Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => {} }, configurable: true });
        await copySaveToClipboard();
    });
    assert.ok(near(await g.evaluate(() => Number(localStorage.getItem("idler_backup_last_export"))), START));
    await g.close();
});

test("„Później” odkłada o 3 dni, a po upływie odroczenia baner wraca", async () => {
    const g = await openWithTracking(8);
    await g.evaluate(() => checkBackupReminder());
    await g.page.click("#backup-reminder-later");

    const r = await g.evaluate(() => ({
        banner: Boolean(document.getElementById("backup-reminder")),
        snooze: Number(localStorage.getItem("idler_backup_snooze_until")),
        reason: checkBackupReminder().reason
    }));
    assert.equal(r.banner, false);
    assert.ok(near(r.snooze, START + 3 * DAY), "odroczenie o 3 dni");
    assert.equal(r.reason, "snoozed");

    // Odroczenie minęło i minął odstęp między pokazaniami.
    await g.evaluate(now => {
        localStorage.setItem("idler_backup_snooze_until", String(now - 1));
        localStorage.setItem("idler_backup_last_shown", String(now - 3 * 24 * 3600 * 1000));
        checkBackupReminder();
    }, START);
    assert.match(await bannerText(g), /Zrób kopię zapisu/);
    await g.close();
});

test("„Nie przypominaj” wyłącza funkcję, a przełącznik w Ustawieniach ją włącza", async () => {
    const g = await openWithTracking(8);
    await g.evaluate(() => checkBackupReminder());
    await g.page.click("#backup-reminder-off");

    const off = await g.evaluate(() => ({
        banner: Boolean(document.getElementById("backup-reminder")),
        flag: localStorage.getItem("idler_backup_reminder_off"),
        checked: document.getElementById("backup-reminder-toggle").checked,
        reason: checkBackupReminder().reason
    }));
    assert.deepEqual(off, { banner: false, flag: "1", checked: false, reason: "disabled" });

    await g.evaluate(() => {
        showScreen("screen-settings");
        document.getElementById("backup-reminder-toggle").click();
    });
    const on = await g.evaluate(() => ({
        flag: localStorage.getItem("idler_backup_reminder_off"),
        checked: document.getElementById("backup-reminder-toggle").checked
    }));
    assert.deepEqual(on, { flag: null, checked: true });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("nie przeszkadza przy otwartym oknie dialogowym ani raporcie offline", async () => {
    const g = await openWithTracking(8);
    await g.evaluate(() => {
        const overlay = document.createElement("div");
        overlay.className = "game-dialog-overlay";
        overlay.id = "test-dialog";
        document.body.appendChild(overlay);
        checkBackupReminder();
    });
    assert.equal(await bannerText(g), null);

    await g.evaluate(() => {
        document.getElementById("test-dialog").remove();
        document.body.classList.add("offline-summary-open");
        checkBackupReminder();
    });
    assert.equal(await bannerText(g), null);

    await g.evaluate(() => {
        document.body.classList.remove("offline-summary-open");
        checkBackupReminder();
    });
    assert.match(await bannerText(g), /Zrób kopię zapisu/);
    await g.close();
});

test("Ustawienia pokazują status kopii i działający przełącznik", async () => {
    const g = await openWithTracking(8, { idler_backup_last_export: String(START - 3 * DAY) });
    const r = await g.evaluate(() => {
        showScreen("screen-settings");
        return {
            status: document.getElementById("backup-status").textContent,
            checked: document.getElementById("backup-reminder-toggle").checked
        };
    });
    assert.equal(r.status, "Ostatnia kopia do pliku: 3 dni temu.");
    assert.equal(r.checked, true);
    await g.close();
});
