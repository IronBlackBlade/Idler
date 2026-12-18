const { test } = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("avatar i tytuł: okno ma zakładki, tytuły blokują się osiągnięciami i da się je wybrać", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.tutorialDone = true;
        player.journal = player.journal || {};
        player.journal.unlockedAchievements = Object.assign({}, player.journal.unlockedAchievements, { character_level_50: true });
        player.selectedTitleId = null;
        openAvatarPicker();
        const tabs = [...document.querySelectorAll(".avatar-picker-tabs button")].map(b => b.textContent);
        document.querySelectorAll(".avatar-picker-tabs button")[1].click();
        const rows = [...document.querySelectorAll(".avatar-title-row")];
        const lockedCount = rows.filter(row => row.classList.contains("locked")).length;
        const weteran = rows.find(row => row.textContent.includes("Weteran"));
        const lockedButton = rows.find(row => row.classList.contains("locked")).querySelector("button").disabled;
        weteran.querySelector("button").click();
        return {
            tabs,
            total: rows.length,
            lockedCount,
            lockedButton,
            selected: player.selectedTitleId,
            shown: getSelectedTitle(),
            closed: document.querySelectorAll(".avatar-picker-overlay").length === 0
        };
    });
    assert.deepEqual(r.tabs, ["🖼️ Avatary", "🎖️ Tytuły"]);
    assert.ok(r.total >= 10 && r.lockedCount >= 1, JSON.stringify(r));
    assert.equal(r.lockedButton, true);
    assert.equal(r.selected, "character_level_50");
    assert.equal(r.shown, "Weteran");
    assert.equal(r.closed, true);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
