/*
 * Przypomnienie o kopii zapisu: nieblokujący baner, gdy od dawna nie było eksportu
 * do pliku, a zapis nie jest też w chmurze. Reguły: js/core/backupReminderCore.js.
 * Ustawienia i status: Ustawienia → Zarządzanie zapisem.
 */
const BACKUP_KEYS = {
    lastExport: "idler_backup_last_export",
    trackingSince: "idler_backup_tracking_since",
    snoozedUntil: "idler_backup_snooze_until",
    lastShown: "idler_backup_last_shown",
    disabled: "idler_backup_reminder_off"
};
const BACKUP_FIRST_CHECK_MS = 15 * 1000;
const BACKUP_CHECK_INTERVAL_MS = 30 * 60 * 1000;

function readBackupNumber(key) {
    try {
        const value = Number(localStorage.getItem(key));
        return Number.isFinite(value) ? value : 0;
    } catch (error) {
        return 0;
    }
}

function writeBackupValue(key, value) {
    try {
        if (value === null) {
            localStorage.removeItem(key);
        } else {
            localStorage.setItem(key, String(value));
        }
    } catch (error) { /* brak localStorage */ }
}

function isBackupReminderEnabled() {
    try {
        return localStorage.getItem(BACKUP_KEYS.disabled) !== "1";
    } catch (error) {
        return true;
    }
}

/* Zapis w chmurze też jest kopią: liczymy go, gdy synchronizacja działa lub niedawno się udała. */
function getBackupCloudSyncedAt(now) {
    const cloud = typeof IdlerCloudSave !== "undefined" ? IdlerCloudSave.getState() : null;

    if (!cloud) {
        return 0;
    }

    if (cloud.status === "synced" || cloud.status === "uploading") {
        return now;
    }

    return cloud.lastSyncedAt || 0;
}

function collectBackupReminderInput() {
    const now = Date.now();

    return {
        now,
        enabled: isBackupReminderEnabled(),
        level: typeof player !== "undefined" ? player.level : 0,
        lastExportAt: readBackupNumber(BACKUP_KEYS.lastExport),
        cloudSyncedAt: getBackupCloudSyncedAt(now),
        trackingSince: readBackupNumber(BACKUP_KEYS.trackingSince),
        snoozedUntil: readBackupNumber(BACKUP_KEYS.snoozedUntil),
        lastShownAt: readBackupNumber(BACKUP_KEYS.lastShown)
    };
}

/* Wywoływane po udanym eksporcie do pliku lub schowka. */
function markBackupDone() {
    writeBackupValue(BACKUP_KEYS.lastExport, Date.now());
    writeBackupValue(BACKUP_KEYS.snoozedUntil, null);
    hideBackupReminder();
    refreshBackupReminderUi();
}

function hideBackupReminder() {
    const banner = document.getElementById("backup-reminder");

    if (banner) {
        banner.remove();
    }
}

function snoozeBackupReminder() {
    writeBackupValue(
        BACKUP_KEYS.snoozedUntil,
        Date.now() + BACKUP_REMINDER_RULES.snoozeDays * 24 * 60 * 60 * 1000
    );
    hideBackupReminder();
}

function setBackupReminderEnabled(enabled) {
    writeBackupValue(BACKUP_KEYS.disabled, enabled ? null : "1");

    if (!enabled) {
        hideBackupReminder();
    }

    refreshBackupReminderUi();
}

function disableBackupReminder() {
    setBackupReminderEnabled(false);

    if (typeof showNotification === "function") {
        showNotification("Przypomnienia wyłączone. Możesz je włączyć w Ustawieniach.", "success");
    }
}

function exportFromBackupReminder() {
    if (typeof exportSaveToFile === "function") {
        exportSaveToFile();
    }
}

function showBackupReminderBanner(result) {
    hideBackupReminder();

    const banner = document.createElement("section");
    banner.id = "backup-reminder";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Przypomnienie o kopii zapisu");

    const title = document.createElement("strong");
    title.textContent = "💾 Zrób kopię zapisu";

    const text = document.createElement("p");
    text.textContent = describeBackupReminder(result);

    const actions = document.createElement("div");
    actions.className = "backup-reminder-actions";

    [
        ["backup-reminder-export", "Eksportuj teraz", exportFromBackupReminder],
        ["backup-reminder-later", "Później", snoozeBackupReminder],
        ["backup-reminder-off", "Nie przypominaj", disableBackupReminder]
    ].forEach(([id, label, handler]) => {
        const button = document.createElement("button");
        button.type = "button";
        button.id = id;
        button.textContent = label;
        button.addEventListener("click", handler);
        actions.appendChild(button);
    });

    banner.append(title, text, actions);
    document.body.appendChild(banner);
    writeBackupValue(BACKUP_KEYS.lastShown, Date.now());
}

/* Czy w tej chwili nie przeszkadzamy: otwarte okno dialogowe lub raport offline. */
function isBackupReminderBlocked() {
    return Boolean(
        document.querySelector(".game-dialog-overlay") ||
        document.body.classList.contains("offline-summary-open")
    );
}

function checkBackupReminder() {
    if (!document.body) {
        return null;
    }

    // Pierwsze uruchomienie funkcji: odliczanie 7 dni zaczyna się teraz, nie od razu.
    if (!readBackupNumber(BACKUP_KEYS.trackingSince)) {
        writeBackupValue(BACKUP_KEYS.trackingSince, Date.now());
    }

    if (document.getElementById("backup-reminder") || isBackupReminderBlocked()) {
        return null;
    }

    const result = evaluateBackupReminder(collectBackupReminderInput());

    if (result.remind) {
        showBackupReminderBanner(result);
    }

    return result;
}

function refreshBackupReminderUi() {
    const status = document.getElementById("backup-status");
    const toggle = document.getElementById("backup-reminder-toggle");

    if (status) {
        status.textContent = describeBackupStatus(collectBackupReminderInput());
    }

    if (toggle) {
        toggle.checked = isBackupReminderEnabled();
    }
}

function startBackupReminder() {
    refreshBackupReminderUi();
    setTimeout(checkBackupReminder, BACKUP_FIRST_CHECK_MS);
    setInterval(checkBackupReminder, BACKUP_CHECK_INTERVAL_MS);
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
            checkBackupReminder();
        }
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startBackupReminder);
} else {
    startBackupReminder();
}
