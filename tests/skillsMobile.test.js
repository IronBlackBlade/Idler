const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

/* Regresja: na telefonie górny rząd drzewka (karty „Adept…”) nie reagował na dotyk,
   a przycisk ulepszania jest tam ukryty – nie dało się ich ulepszyć. */
test("telefon: dotknięcie karty z górnego rzędu drzewka otwiera panel z przyciskiem ulepszenia", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(async () => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        player.level = 50;
        player.skillPoints = 20;
        player.characterClass = "mage";
        player.classId = "mage";
        openHeroTab("skills");
        await new Promise(resolve => setTimeout(resolve, 300));
        const tab = [...document.querySelectorAll(".skill-tree-tabs button")].find(b => /Sztuki maga/.test(b.textContent));
        tab.click();
        await new Promise(resolve => setTimeout(resolve, 300));
        const card = document.querySelector(".warrior-tree-root-cards .warrior-tree-node");
        const found = Boolean(card);
        card.click();
        const sheet = document.getElementById("skill-sheet-overlay");
        const button = sheet && sheet.querySelector(".skill-upgrade-button");
        return { found, hasSheet: Boolean(sheet), hasButton: Boolean(button), visible: button ? getComputedStyle(button).display !== "none" : false };
    });
    assert.equal(r.found, true, "w drzewku jest górny rząd");
    assert.equal(r.hasSheet, true, "dotknięcie otwiera panel");
    assert.equal(r.hasButton, true);
    assert.equal(r.visible, true, "przycisk ulepszenia jest widoczny w panelu");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
