/*
 * Eksport i import zapisu gry (Ustawienia → Zarządzanie zapisem).
 *
 * Eksport: plik .json z surową zawartością zapisu (idler_save).
 * Import: walidacja pliku, potwierdzenie, kopia operacyjna bieżącego zapisu
 * (idler_save_backup) i przeładowanie strony. Automatyczna kopia cykliczna
 * jest przechowywana osobno jako idler_save_auto_backup.
 */
const SAVE_TRANSFER_FORMAT = "idler-save";
const SAVE_BACKUP_KEY = "idler_save_backup";
const SAVE_AUTO_BACKUP_KEY = "idler_save_auto_backup";

function getSaveTransferStatusElement() {
    return document.getElementById("save-transfer-status");
}

function setSaveTransferStatus(message, isError = false) {
    const element = getSaveTransferStatusElement();
    if (!element) {
        return;
    }
    element.textContent = message;
    element.className = "save-transfer-status" + (isError ? " error" : " ok");
}

function buildSaveExportText() {
    if (typeof saveGame === "function") {
        saveGame();
    }
    const raw = localStorage.getItem("idler_save");
    if (!raw) {
        return null;
    }
    return JSON.stringify({
        format: SAVE_TRANSFER_FORMAT,
        exportedAt: new Date().toISOString(),
        save: raw
    });
}

function pad2Transfer(n) {
    return String(n).padStart(2, "0");
}

function exportSaveToFile() {
    const text = buildSaveExportText();
    if (!text) {
        setSaveTransferStatus("Brak zapisu do wyeksportowania.", true);
        return;
    }
    const now = new Date();
    const fileName = "idler-zapis-" + now.getFullYear() + "-" + pad2Transfer(now.getMonth() + 1) +
        "-" + pad2Transfer(now.getDate()) + "-" + pad2Transfer(now.getHours()) +
        pad2Transfer(now.getMinutes()) + ".json";
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSaveTransferStatus("Zapisano plik: " + fileName);
    if (typeof markBackupDone === "function") {
        markBackupDone();
    }
}

async function copySaveToClipboard() {
    const text = buildSaveExportText();
    if (!text) {
        setSaveTransferStatus("Brak zapisu do skopiowania.", true);
        return;
    }
    try {
        await navigator.clipboard.writeText(text);
        setSaveTransferStatus("Zapis skopiowany do schowka.");
        if (typeof markBackupDone === "function") {
            markBackupDone();
        }
    } catch (error) {
        setSaveTransferStatus("Nie udało się skopiować. Użyj eksportu do pliku.", true);
    }
}

function parseImportedSave(text) {
    let parsed;
    try {
        parsed = JSON.parse(text);
    } catch (error) {
        throw new Error("Plik nie jest poprawnym JSON-em.");
    }
    let raw;
    if (parsed && parsed.format === SAVE_TRANSFER_FORMAT && typeof parsed.save === "string") {
        raw = parsed.save;
    } else if (parsed && typeof parsed === "object" && parsed.player) {
        // Surowy zapis (sam obiekt idler_save).
        raw = JSON.stringify(parsed);
    } else {
        throw new Error("To nie jest plik zapisu gry Velmora.");
    }
    let save;
    try {
        save = JSON.parse(raw);
    } catch (error) {
        throw new Error("Zapis w pliku jest uszkodzony.");
    }
    if (
        !save ||
        typeof save !== "object" ||
        Array.isArray(save) ||
        !save.player ||
        typeof save.player !== "object" ||
        Array.isArray(save.player)
    ) {
        throw new Error("W pliku brak danych postaci.");
    }

    // Importowane dane mogą pochodzić ze starego pliku albo być ręcznie zmienione.
    // Sprawdź podstawowe pola, które po wczytaniu wpływają na stan gracza.
    if (save.player.level === undefined) {
        throw new Error("Zapis nie zawiera poziomu postaci.");
    }

    const numericPlayerFields = ["level", "exp", "gold", "hp", "mana"];
    for (const field of numericPlayerFields) {
        if (save.player[field] === undefined) {
            continue;
        }

        const value = save.player[field];
        if (typeof value !== "number" || !Number.isFinite(value)) {
            throw new Error("Zapis zawiera nieprawidłowe pole gracza: " + field + ".");
        }
        if ((field === "level" && value < 1) || ((field === "exp" || field === "gold") && value < 0)) {
            throw new Error("Zapis zawiera nieprawidłowe pole gracza: " + field + ".");
        }
    }

    if (save.player.inventory !== undefined && !Array.isArray(save.player.inventory)) {
        throw new Error("Ekwipunek w zapisie ma nieprawidłowy format.");
    }

    if (save.time !== undefined) {
        if (typeof save.time !== "number" || !Number.isFinite(save.time) || save.time < 0) {
            throw new Error("Zapis zawiera nieprawidłowy czas.");
        }
    }

    return { raw, save };
}

async function applyImportedSave(text) {
    let imported;
    try {
        imported = parseImportedSave(text);
    } catch (error) {
        setSaveTransferStatus(error.message, true);
        return;
    }
    const level = Number(imported.save.player.level) || 1;
    const when = imported.save.time ? new Date(imported.save.time).toLocaleString("pl-PL") : "nieznany";
    const message = "Zaimportować zapis? Postać z poziomem " + level + " (zapisano: " + when +
        ") zastąpi obecną. Bieżący zapis zostanie zachowany jako kopia zapasowa.";
    const confirmed = typeof showGameConfirm === "function"
        ? await showGameConfirm(message, { title: "Import zapisu", confirmText: "Importuj" })
        : window.confirm(message);
    if (!confirmed) {
        return;
    }
    // Najpierw wykonaj wszystkie operacje pamięci. Przy błędzie nie przeładowuj gry.
    try {
        const current = localStorage.getItem("idler_save");
        if (current) {
            localStorage.setItem(SAVE_BACKUP_KEY, current);
        }
        localStorage.setItem("idler_save", imported.raw);
        window.idlerIsReloadingAfterBackground = true;
        window.location.reload();
    } catch (error) {
        window.idlerIsReloadingAfterBackground = false;
        console.error("Nie udało się zaimportować zapisu:", error);
        setSaveTransferStatus("Nie udało się zapisać importu w pamięci przeglądarki. Bieżący zapis nie został celowo usunięty. Zwolnij miejsce i spróbuj ponownie.", true);
    }
}

function importSaveFromFile(input) {
    const file = input.files && input.files[0];
    input.value = "";
    if (!file) {
        return;
    }
    const reader = new FileReader();
    reader.onload = () => applyImportedSave(String(reader.result || ""));
    reader.onerror = () => setSaveTransferStatus("Nie udało się odczytać pliku.", true);
    reader.readAsText(file);
}

async function restoreSaveBackup() {
    let backup;
    try {
        backup = localStorage.getItem(SAVE_BACKUP_KEY);
    } catch (error) {
        setSaveTransferStatus("Nie można odczytać kopii z pamięci przeglądarki.", true);
        return;
    }
    if (!backup) {
        setSaveTransferStatus("Brak kopii zapasowej.", true);
        return;
    }
    const confirmed = typeof showGameConfirm === "function"
        ? await showGameConfirm("Przywrócić zapis sprzed ostatniego importu? Obecny zapis zostanie zastąpiony.",
            { title: "Przywracanie kopii", confirmText: "Przywróć" })
        : window.confirm("Przywrócić kopię zapasową?");
    if (!confirmed) {
        return;
    }
    try {
        localStorage.setItem("idler_save", backup);
        // Usunięcie kopii jest dodatkowe: jej pozostawienie jest bezpieczniejsze
        // niż utrata jedynego punktu powrotu przy błędzie pamięci.
        try { localStorage.removeItem(SAVE_BACKUP_KEY); } catch (cleanupError) {}
        window.idlerIsReloadingAfterBackground = true;
        window.location.reload();
    } catch (error) {
        window.idlerIsReloadingAfterBackground = false;
        setSaveTransferStatus("Nie udało się przywrócić kopii w pamięci przeglądarki. Obecny zapis pozostał bez celowej zmiany.", true);
    }
}


async function restoreAutomaticSaveBackup() {
    let backup;
    try {
        backup = localStorage.getItem(SAVE_AUTO_BACKUP_KEY);
    } catch (error) {
        setSaveTransferStatus("Nie można odczytać automatycznej kopii z pamięci przeglądarki.", true);
        return;
    }
    if (!backup) {
        setSaveTransferStatus("Brak automatycznej kopii zapasowej.", true);
        return;
    }

    let parsed;
    try {
        parsed = JSON.parse(backup);
        if (!parsed || typeof parsed !== "object" || !parsed.player || typeof parsed.player !== "object") {
            throw new Error("Nieprawidłowa kopia.");
        }
    } catch (error) {
        setSaveTransferStatus("Automatyczna kopia jest uszkodzona. Bieżący zapis pozostał bez zmian.", true);
        return;
    }

    const confirmed = typeof showGameConfirm === "function"
        ? await showGameConfirm("Przywrócić automatyczną kopię zapasową? Obecny zapis zostanie zachowany jako kopia do cofnięcia tej operacji.",
            { title: "Przywracanie automatycznej kopii", confirmText: "Przywróć" })
        : window.confirm("Przywrócić automatyczną kopię zapasową?");
    if (!confirmed) return;

    let current;
    try {
        current = localStorage.getItem("idler_save");
        if (current) localStorage.setItem(SAVE_BACKUP_KEY, current);
        window.idlerIsReloadingAfterBackground = true;
        localStorage.setItem("idler_save", backup);
        window.location.reload();
    } catch (error) {
        window.idlerIsReloadingAfterBackground = false;
        setSaveTransferStatus("Nie udało się przywrócić kopii. Bieżący zapis nie został celowo usunięty.", true);
    }
}

function describeStoredSave(raw) {
    if (!raw) {
        return "Brak zapisu";
    }

    try {
        const save = JSON.parse(raw);
        const savedPlayer = save?.player;
        if (!savedPlayer || typeof savedPlayer !== "object" || Array.isArray(savedPlayer)) {
            return "Zapis niekompletny lub uszkodzony";
        }

        const level = Math.max(1, Math.floor(Number(savedPlayer.level) || 1));
        const locationId = String(savedPlayer.location || "");
        const locationName = typeof locations !== "undefined" && locations[locationId]
            ? locations[locationId].name
            : locationId || "nieznana lokacja";
        const name = typeof savedPlayer.name === "string" && savedPlayer.name.trim()
            ? savedPlayer.name.trim()
            : "Postać";
        const gold = Math.max(0, Math.floor(Number(savedPlayer.gold) || 0)).toLocaleString("pl-PL");
        const savedAt = Number(save.time);
        const timeLabel = Number.isFinite(savedAt) && savedAt > 0
            ? new Date(savedAt).toLocaleString("pl-PL")
            : "czas nieznany";

        return `${name} · poziom ${level} · ${locationName} · ${gold} zł · ${timeLabel}`;
    } catch (error) {
        return "Zapis niekompletny lub uszkodzony";
    }
}

function getSaveStorageAddress() {
    if (location.protocol === "file:") {
        return "plik lokalny: " + location.pathname;
    }
    return location.origin + location.pathname;
}

function refreshSaveTransferUi() {
    const button = document.getElementById("restore-save-backup-button");
    const automaticButton = document.getElementById("restore-auto-save-backup-button");
    const summary = document.getElementById("save-current-summary");
    const address = document.getElementById("save-location-info");
    let current = null;
    let backup = null;
    let automatic = null;
    let storageError = false;

    try {
        current = localStorage.getItem("idler_save");
        backup = localStorage.getItem(SAVE_BACKUP_KEY);
        automatic = localStorage.getItem(SAVE_AUTO_BACKUP_KEY);
    } catch (error) {
        storageError = true;
    }

    if (button) {
        button.hidden = !backup;
        if (backup) {
            button.textContent = "↩️ Przywróć kopię sprzed importu / synchronizacji · " + describeStoredSave(backup);
        }
    }
    if (automaticButton) {
        automaticButton.hidden = !automatic;
        if (automatic) {
            automaticButton.textContent = "🛟 Przywróć automatyczną kopię · " + describeStoredSave(automatic);
        }
    }

    if (summary) {
        summary.className = "save-transfer-current";
        if (storageError || window.idlerSaveLoadBlockReason === "storage-unavailable") {
            summary.textContent = "Nie mogę odczytać zapisu z pamięci przeglądarki. Autozapis jest wyłączony.";
            summary.classList.add("error");
        } else if (window.idlerSaveLoadBlockReason === "newer-version") {
            summary.textContent = "Zapis pochodzi z nowszej wersji gry. Zaktualizuj Velmorę; oryginalny zapis jest zachowany.";
            summary.classList.add("error");
        } else if (window.idlerSaveLoadBlockReason === "invalid-save") {
            summary.textContent = "Nie udało się wczytać aktywnego zapisu. Oryginał jest zachowany, a autozapis wyłączony. Sprawdź kopie poniżej.";
            summary.classList.add("error");
        } else if (current) {
            summary.textContent = "Aktywny zapis: " + describeStoredSave(current);
        } else if (backup || automatic) {
            summary.textContent = "Pod tym adresem nie ma aktywnego zapisu. Są dostępne kopie poniżej; gra ich nie wczytuje automatycznie.";
        } else {
            summary.textContent = "Pod tym adresem nie ma jeszcze zapisu. Gra rozpocznie nową postać.";
        }
    }

    if (address) {
        address.textContent = "Miejsce zapisu: " + getSaveStorageAddress() +
            ". Zapis jest przypisany do witryny (protokół, domena i port) oraz profilu przeglądarki. Localhost, GitHub Pages i plik lokalny mogą mieć osobne zapisy.";
    }
}

document.addEventListener("DOMContentLoaded", refreshSaveTransferUi);
