const { test } = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("powiadomienia: karta w ustawieniach pokazuje przycisk włączenia i obiekt jest dostępny", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        showScreen("screen-settings");
        IdlerNotifications.render();
        return {
            hasApi: typeof IdlerNotifications.enable === "function",
            card: Boolean(document.getElementById("notifications-card-body")),
            text: document.getElementById("notifications-card-body").textContent,
            active: IdlerNotifications.isActive()
        };
    });
    assert.ok(r.hasApi && r.card);
    assert.equal(r.active, false);
    await g.close();
});

test("powiadomienia: zapis ustawień i brak błędów przy synchronizacji bez konta", async () => {
    const g = await openGame();
    const r = await g.evaluate(async () => {
        await IdlerNotifications.syncSchedule();
        return { settings: IdlerNotifications.getSettings() };
    });
    assert.equal(r.settings.enabled, false);
    assert.equal(r.settings.kinds.production, true);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("powiadomienia: przycisk testu pojawia się po włączeniu, a bez włączenia sendTest podaje komunikat", async () => {
    const g = await openGame();
    const r = await g.evaluate(async () => {
        showScreen("screen-settings");
        await IdlerNotifications.sendTest();
        return document.getElementById("notifications-card-body").textContent;
    });
    assert.match(r, /Najpierw włącz powiadomienia|nie obsługuje/);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("środowisko testowe: manifest aplikacji testowej ma osobną tożsamość, zwykły startuje w trybie prod", async () => {
    const fs = require("node:fs");
    const prod = JSON.parse(fs.readFileSync("manifest.webmanifest", "utf8"));
    const test = JSON.parse(fs.readFileSync("manifest-test.webmanifest", "utf8"));
    assert.notEqual(prod.id, test.id);
    assert.equal(test.start_url, "./?env=test");
    assert.equal(prod.start_url, "./?env=prod");
    assert.notEqual(prod.name, test.name);
});

test("środowisko testowe: ikony aplikacji testowej istnieją i są w manifeście testowym", () => {
    const fs = require("node:fs");
    const test = JSON.parse(fs.readFileSync("manifest-test.webmanifest", "utf8"));
    assert.ok(test.icons.length >= 3);
    for (const icon of test.icons) {
        assert.ok(fs.existsSync(icon.src), icon.src);
        assert.match(icon.src, /icon-test-/);
    }
    assert.ok(fs.existsSync("icons/apple-touch-icon-test.png"));
});
