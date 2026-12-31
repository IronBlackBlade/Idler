const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("nowe urządzenie: okno czekania na zapis pokazuje błąd i daje grać mimo to", async () => {
    const g = await openGame({ seed: 1 });
    try {
        await g.evaluate(() => window.IdlerCloudSaveUI._updateWaiting({ waitingForSave: true, status: "offline" }));
        const text = await g.page.textContent(".cloud-wait-dialog");
        assert.match(text, /Nie pobrano zapisu/);
        assert.match(text, /postęp nie zniknął/);
        await g.page.click(".cloud-wait-dialog button:has-text('Graj mimo to')");
        await g.evaluate(() => window.IdlerCloudSaveUI._updateWaiting({ waitingForSave: true, status: "offline" }));
        assert.equal(await g.page.locator(".cloud-wait-dialog").count(), 0);
        assert.deepEqual(g.pageErrors, []);
    } finally {
        await g.close();
    }
});

test("okno konfliktu zapisów pokazuje szczegóły i podpowiada, który zapis jest dalej", async () => {
    const g = await openGame({ seed: 1 });
    try {
        const r = await g.evaluate(() => {
            const summary = (level, mining) => ({
                level, gold: 1000, achievements: 12, companions: 2,
                professions: { mining, herbalism: 5, fishing: 5, alchemy: 5, cooking: 5, crafting: 5, garden: 5 }
            });
            const conflict = {
                kind: "diverged",
                local: { level: 20, time: 2000, summary: summary(20, 30) },
                cloud: { level: 25, time: 1000, revision: 3, summary: summary(25, 10) }
            };
            window.IdlerCloudSave.getConflict = () => conflict;
            window.IdlerCloudSaveUI._openConflictDialog(true);
            const mixed = document.querySelector(".cloud-progress-hint")?.textContent || "";
            const details = document.querySelector(".cloud-option-details")?.textContent || "";
            document.querySelector(".game-dialog-overlay")?.remove();
            conflict.local.summary = summary(30, 30);
            window.IdlerCloudSaveUI._openConflictDialog(true);
            const ahead = document.querySelector(".cloud-progress-hint")?.textContent || "";
            document.querySelector(".game-dialog-overlay")?.remove();
            const unsummarized = window.IdlerCloudSave._summarizeSave({ level: 7, gold: 5, mining: { level: 9 } });
            return { mixed, details, ahead, unsummarized };
        });
        assert.match(r.mixed, /każdy zapis wyprzedza drugi/);
        assert.match(r.details, /Złoto: 1[\s\u00a0]?000/);
        assert.match(r.details, /Kopalnia 10/);
        assert.match(r.ahead, /zapis z tego urządzenia ma większy postęp/i);
        assert.equal(r.unsummarized.level, 7);
        assert.equal(r.unsummarized.professions.mining, 9);
        assert.deepEqual(g.pageErrors, []);
    } finally {
        await g.close();
    }
});
