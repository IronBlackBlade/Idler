const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

/* Zapis o danym poziomie, zrobiony prawdziwą funkcją saveGame() w grze. */
async function makeSaveText(level) {
    const g = await openGame();
    const text = await g.evaluate(lvl => {
        player.level = lvl;
        return buildSaveExportText();
    }, level);
    await g.close();
    return text;
}

/* Surowy zapis (zawartość idler_save) postaci o danym poziomie. */
async function makeRawSave(level) {
    return JSON.parse(await makeSaveText(level)).save;
}

/*
 * Rejestruje zapisy kluczy idler_save i idler_save_backup w window.name, które przeżywa reload().
 * Po prawdziwym przeładowaniu headless Chromium czasem nie pokazuje nowej stronie zapisów starej
 * (ok. 5% przebiegów), więc kontrakt importu sprawdzamy na zapisach sprzed reload(), a wczytanie
 * zapisu przez grę osobno (openGame({ storage })).
 */
async function recordSaveWrites(g) {
    await g.evaluate(() => {
        const log = [];
        window.name = "[]";
        const watched = key => key === "idler_save" || key === "idler_save_backup";
        const proto = Storage.prototype;
        const originalSet = proto.setItem;
        const originalRemove = proto.removeItem;
        proto.setItem = function (key, value) {
            if (watched(key)) {
                log.push({ op: "set", key, value });
                window.name = JSON.stringify(log);
            }
            return originalSet.call(this, key, value);
        };
        proto.removeItem = function (key) {
            if (watched(key)) {
                log.push({ op: "remove", key });
                window.name = JSON.stringify(log);
            }
            return originalRemove.call(this, key);
        };
        window.showGameConfirm = async () => true;
    });
}

/* Uruchamia akcję, która przeładowuje stronę, i zwraca zapisy zarejestrowane przed reload(). */
async function writesBeforeReload(g, fn, arg) {
    const loaded = g.page.waitForEvent("load");
    await g.evaluate(({ src, value }) => {
        queueMicrotask(() => eval("(" + src + ")")(value));
    }, { src: fn.toString(), value: arg });
    await loaded;
    return JSON.parse(await g.page.evaluate(() => window.name));
}

const levelOf = text => JSON.parse(text).player.level;

function writeTempFile(name, content) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "idler-save-"));
    const file = path.join(dir, name);
    fs.writeFileSync(file, content);
    return file;
}

test("parseImportedSave: przyjmuje format Idlera i surowy zapis, odrzuca resztę", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const attempt = text => {
            try {
                const parsed = parseImportedSave(text);
                return { ok: true, level: parsed.save.player.level };
            } catch (error) {
                return { ok: false, message: error.message };
            }
        };
        const save = JSON.stringify({ player: { level: 7 }, time: 1 });
        return {
            wrapped: attempt(JSON.stringify({ format: "idler-save", exportedAt: "x", save })),
            raw: attempt(save),
            notJson: attempt("to nie json {"),
            foreign: attempt(JSON.stringify({ hello: "world" })),
            wrongFormatField: attempt(JSON.stringify({ format: "inna-gra", save })),
            brokenInner: attempt(JSON.stringify({ format: "idler-save", save: "{uszkodzony" })),
            noPlayer: attempt(JSON.stringify({ format: "idler-save", save: JSON.stringify({ time: 1 }) })),
            playerNotObject: attempt(JSON.stringify({ format: "idler-save", save: JSON.stringify({ player: 5 }) })),
            empty: attempt(""),
            array: attempt("[]")
        };
    });

    assert.deepEqual(r.wrapped, { ok: true, level: 7 });
    assert.deepEqual(r.raw, { ok: true, level: 7 });
    assert.equal(r.notJson.ok, false);
    assert.match(r.notJson.message, /JSON/);
    assert.match(r.foreign.message, /nie jest plik zapisu/);
    assert.match(r.wrongFormatField.message, /nie jest plik zapisu/);
    assert.match(r.brokenInner.message, /uszkodzony/);
    assert.match(r.noPlayer.message, /brak danych postaci/);
    assert.match(r.playerNotObject.message, /brak danych postaci/);
    assert.equal(r.empty.ok, false);
    assert.equal(r.array.ok, false);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("eksport: tekst ma format Idlera i zawiera aktualny zapis, a bez zapisu zwraca null", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.level = 21;
        const text = buildSaveExportText();
        const parsed = JSON.parse(text);
        const stored = localStorage.getItem("idler_save");
        const inner = JSON.parse(parsed.save);

        localStorage.removeItem("idler_save");
        const original = window.saveGame;
        window.saveGame = () => {}; // bez zapisu nie ma czego eksportować
        const empty = buildSaveExportText();
        window.saveGame = original;

        return {
            format: parsed.format,
            exportedAtIsDate: !Number.isNaN(Date.parse(parsed.exportedAt)),
            sameAsStorage: parsed.save === stored,
            level: inner.player.level,
            empty
        };
    });

    assert.equal(r.format, "idler-save");
    assert.ok(r.exportedAtIsDate);
    assert.ok(r.sameAsStorage, "eksport powinien zawierać dokładnie to, co jest w localStorage");
    assert.equal(r.level, 21);
    assert.equal(r.empty, null);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("eksport do pliku: pobiera plik idler-zapis-*.json z poprawnym zapisem", async () => {
    const g = await openGame();
    await g.evaluate(() => {
        player.level = 14;
    });
    const [download] = await Promise.all([
        g.page.waitForEvent("download"),
        g.evaluate(() => exportSaveToFile())
    ]);

    assert.match(download.suggestedFilename(), /^idler-zapis-\d{4}-\d{2}-\d{2}-\d{4}\.json$/);
    const content = JSON.parse(fs.readFileSync(await download.path(), "utf8"));
    assert.equal(content.format, "idler-save");
    assert.equal(JSON.parse(content.save).player.level, 14);

    const status = await g.evaluate(() => document.getElementById("save-transfer-status").textContent);
    assert.match(status, /Zapisano plik/);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("import z pliku: zapisuje kopię starej postaci i nowy zapis, po czym przeładowuje grę", async () => {
    const exported = await makeSaveText(33);
    const g = await openGame({ storage: { idler_save: await makeRawSave(5) } });
    await recordSaveWrites(g);

    const file = writeTempFile("zapis.json", exported);
    const loaded = g.page.waitForEvent("load");
    await g.page.setInputFiles("#save-import-input", file);
    await loaded;
    const writes = JSON.parse(await g.page.evaluate(() => window.name));

    assert.deepEqual(writes.map(w => w.key), ["idler_save_backup", "idler_save"]);
    assert.equal(levelOf(writes[0].value), 5, "kopia zapasowa to zapis sprzed importu");
    assert.equal(levelOf(writes[1].value), 33, "do idler_save trafia zaimportowana postać");
    await g.close();
});

test("gra wczytuje zaimportowany zapis i pokazuje przycisk przywracania kopii", async () => {
    const g = await openGame({
        storage: { idler_save: await makeRawSave(33), idler_save_backup: await makeRawSave(5) }
    });
    const r = await g.evaluate(() => ({
        level: player.level,
        restoreHidden: document.getElementById("restore-save-backup-button").hidden
    }));
    assert.equal(r.level, 33);
    assert.equal(r.restoreHidden, false);

    const g2 = await openGame({ storage: { idler_save: await makeRawSave(33) } });
    assert.equal(await g2.evaluate(() => document.getElementById("restore-save-backup-button").hidden), true,
        "bez kopii zapasowej przycisk jest ukryty");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
    await g2.close();
});

test("zarządzanie zapisem rozróżnia aktywny zapis, kopię i adres strony", async () => {
    const backup = await makeRawSave(8);
    const g = await openGame({ storage: { idler_save_backup: backup } });
    const r = await g.evaluate(() => ({
        level: player.level,
        current: document.getElementById("save-current-summary").textContent,
        address: document.getElementById("save-location-info").textContent,
        backup: document.getElementById("restore-save-backup-button").textContent,
        backupHidden: document.getElementById("restore-save-backup-button").hidden
    }));

    assert.equal(r.level, 1, "kopia nie zastępuje samodzielnie aktywnego zapisu");
    assert.match(r.current, /Pod tym adresem nie ma aktywnego zapisu/);
    assert.match(r.current, /gra ich nie wczytuje automatycznie/);
    assert.match(r.address, /plik lokalny/);
    assert.match(r.backup, /poziom 8/);
    assert.equal(r.backupHidden, false);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("zarządzanie zapisem pokazuje poziom i lokację aktywnej postaci", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.name = "Ada";
        player.level = 17;
        player.location = "forest";
        saveGame();
        return document.getElementById("save-current-summary").textContent;
    });

    assert.match(r, /Ada · poziom 17/);
    assert.match(r, /Zielone Pogranicze/);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("eksport i import: postać z jednej gry wraca w drugiej z tym samym poziomem i złotem", async () => {
    const a = await openGame();
    const exported = await a.evaluate(() => {
        player.level = 33;
        player.gold = 12345;
        return buildSaveExportText();
    });
    await a.close();

    const b = await openGame({ storage: { idler_save: JSON.parse(exported).save } });
    const r = await b.evaluate(() => ({ level: player.level, gold: player.gold }));
    assert.deepEqual(r, { level: 33, gold: 12345 });
    assert.deepEqual(b.pageErrors, []);
    await b.close();
});

test("import: odmowa w oknie potwierdzenia niczego nie zmienia", async () => {
    const exported = await makeSaveText(40);
    const raw = await makeRawSave(6);
    const g = await openGame({ storage: { idler_save: raw } });

    const r = await g.evaluate(async text => {
        window.showGameConfirm = async () => false;
        let reloaded = false;
        window.addEventListener("beforeunload", () => { reloaded = true; });
        await applyImportedSave(text);
        return {
            save: localStorage.getItem("idler_save"),
            backup: localStorage.getItem("idler_save_backup"),
            reloaded
        };
    }, exported);

    assert.equal(r.save, raw);
    assert.equal(r.backup, null);
    assert.equal(r.reloaded, false);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("import: uszkodzony plik pokazuje błąd i nie dotyka zapisu", async () => {
    const raw = await makeRawSave(9);
    const g = await openGame({ storage: { idler_save: raw } });

    const r = await g.evaluate(async () => {
        window.showGameConfirm = async () => true;
        await applyImportedSave("{ to nie jest zapis");
        const status = document.getElementById("save-transfer-status");
        return {
            text: status.textContent,
            isError: status.classList.contains("error"),
            save: localStorage.getItem("idler_save"),
            backup: localStorage.getItem("idler_save_backup")
        };
    });

    assert.match(r.text, /JSON/);
    assert.ok(r.isError);
    assert.equal(r.save, raw);
    assert.equal(r.backup, null);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("import surowego zapisu (sam obiekt idler_save) też zapisuje postać", async () => {
    const g = await openGame({ storage: { idler_save: await makeRawSave(3) } });
    await recordSaveWrites(g);
    const raw = await makeRawSave(27);

    const writes = await writesBeforeReload(g, text => applyImportedSave(text), raw);
    const saveWrite = writes.find(w => w.key === "idler_save");
    assert.equal(levelOf(saveWrite.value), 27);
    await g.close();
});

test("przywracanie kopii: nadpisuje zapis kopią i usuwa kopię", async () => {
    const g = await openGame({
        storage: { idler_save: await makeRawSave(50), idler_save_backup: await makeRawSave(8) }
    });
    await recordSaveWrites(g);

    const writes = await writesBeforeReload(g, () => restoreSaveBackup());
    assert.equal(writes.length, 2);
    assert.equal(writes[0].op, "set");
    assert.equal(writes[0].key, "idler_save");
    assert.equal(levelOf(writes[0].value), 8, "przywrócono zapis sprzed importu");
    assert.deepEqual(writes[1], { op: "remove", key: "idler_save_backup" });
    await g.close();
});

test("przywracanie bez kopii pokazuje komunikat i niczego nie zmienia", async () => {
    const raw = await makeRawSave(12);
    const g = await openGame({ storage: { idler_save: raw } });
    const r = await g.evaluate(async () => {
        window.showGameConfirm = async () => true;
        await restoreSaveBackup();
        const status = document.getElementById("save-transfer-status");
        return { text: status.textContent, isError: status.classList.contains("error"), save: localStorage.getItem("idler_save") };
    });
    assert.match(r.text, /Brak kopii zapasowej/);
    assert.ok(r.isError);
    assert.equal(r.save, raw);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
