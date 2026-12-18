const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("zmiana nicka: walidacja po stronie gry i brak okna bez logowania", async () => {
    const g = await openGame();
    const r = await g.evaluate(async () => {
        player.tutorialDone = true;
        const tooShort = await IdlerAccounts.changeUsername("a");
        const notSignedIn = await IdlerAccounts.changeUsername("Nowy Nick");
        IdlerAccountUI.openChangeUsername();
        return {
            tooShort,
            notSignedIn,
            can: IdlerAccounts.canChangeUsername(),
            dialogs: document.querySelectorAll(".change-username-overlay").length
        };
    });
    assert.equal(r.tooShort.ok, false);
    assert.match(r.tooShort.error, /3–20/);
    assert.equal(r.notSignedIn.ok, false);
    assert.equal(r.can, false);
    assert.equal(r.dialogs, 0);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("zmiana nicka: SQL pilnuje jednorazowości, formatu i unikalności", () => {
    const sql = fs.readFileSync("supabase/username_change.sql", "utf8");
    assert.match(sql, /username_changed_at/);
    assert.match(sql, /Nick można zmienić tylko raz/);
    assert.match(sql, /Ten nick jest już zajęty/);
    assert.match(sql, /\^\[A-Za-z0-9_-\]\+/);
    assert.match(fs.readFileSync("supabase/_wszystko.sql", "utf8"), /idler_change_username/);
});

test("konto: przycisk Zmień hasło pojawia się dla zalogowanego i otwiera okno nowego hasła", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.tutorialDone = true;
        const original = IdlerAccounts.getState;
        IdlerAccounts.getState = () => ({ status: "signedIn", user: { id: "u1", email: "a@b.pl" }, profile: { id: "u1", username: "Test" } });
        IdlerAccountUI.renderCard();
        const button = [...document.querySelectorAll("#account-card-body button, .account-card-actions button")].find(b => b.textContent.includes("Zmień hasło"));
        const found = Boolean(button);
        if (button) button.click();
        const dialogText = document.querySelector(".account-dialog")?.textContent || "";
        IdlerAccounts.getState = original;
        return { found, dialogText };
    });
    assert.ok(r.found);
    assert.match(r.dialogText, /Nowe hasło/);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
