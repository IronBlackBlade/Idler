const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("poziom 50: przycisk wyboru podklasy obok portretu i powiadomienie", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(() => {
        const out = {};
        player.classId = Object.keys(characterClasses)[0];
        player.subclassId = null;
        player.level = 49;
        player.exp = player.expToNextLevel;
        renderSideHeroClassHud();
        out.hiddenBefore = document.getElementById("side-hero-class-button").hidden;
        checkLevelUp();
        renderSideHeroClassHud();
        const btn = document.getElementById("side-hero-class-button");
        out.level = player.level;
        out.visible = !btn.hidden;
        out.text = btn.textContent.trim();
        out.notification = document.body.innerText.includes("Możesz wybrać podklasę");
        player.subclassId = getClassSubclasses(player.classId)[0].id;
        renderSideHeroClassHud();
        out.hiddenAfterChoice = btn.hidden;
        return out;
    });
    assert.equal(r.hiddenBefore, true);
    assert.ok(r.level >= 50);
    assert.equal(r.visible, true);
    assert.equal(r.text, "Wybierz podklasę");
    assert.equal(r.hiddenAfterChoice, true);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
