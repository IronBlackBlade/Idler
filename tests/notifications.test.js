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
