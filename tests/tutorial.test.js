const { test } = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("samouczek: pełny przewodnik, każdy krok ma tekst i działającą akcję bez błędów", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.tutorialDone = true;
        const steps = TUTORIAL_STEPS;
        const titles = steps.map(s => s.title);
        const problems = [];
        steps.forEach((step, index) => {
            if (!step.title || !step.icon || !Array.isArray(step.text) || step.text.length === 0) problems.push("pusty krok " + index);
            if (step.action) {
                try { step.action.run(); } catch (error) { problems.push(step.title + ": " + error.message); }
            }
        });
        openTutorial();
        for (let i = 1; i < steps.length; i++) {
            document.querySelector(".tutorial-next").click();
        }
        const lastLabel = document.querySelector(".tutorial-next").textContent;
        document.querySelector(".tutorial-next").click();
        return { count: steps.length, titles, problems, lastLabel, open: isTutorialOpen() };
    });
    assert.ok(r.count >= 14, JSON.stringify(r.titles));
    assert.deepEqual(r.problems, []);
    assert.equal(r.lastLabel, "Zakończ");
    assert.equal(r.open, false);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("samouczek: nowa postać dostaje złoto, kupuje broń, zakłada ją i rusza na polowanie", async () => {
    const g = await openGame();
    const show = () => g.page.click("#tutorial-card .tutorial-show");
    const label = () => g.page.textContent("#tutorial-card .tutorial-show");
    await g.evaluate(() => {
        openTutorial();
        document.querySelector(".tutorial-next").click();
    });
    assert.equal(await g.evaluate(() => player.gold), 150);
    assert.match(await label(), /Idź do kupca/);
    await show();
    await g.evaluate(() => buyItem("old_sword", 90));
    await g.advance(600);
    assert.match(await label(), /Załóż/);
    await show();
    await g.advance(600);
    assert.match(await label(), /Rozpocznij polowanie/);
    await show();
    await g.advance(600);
    const r = await g.evaluate(() => {
        /* Ponowne otwarcie nie daje złota drugi raz. */
        const gold = player.gold;
        openTutorial();
        document.querySelector(".tutorial-next").click();
        return {
            weapon: player.equipment.weapon, fighting: Boolean(player.isFighting),
            done: document.querySelectorAll(".tutorial-checklist .is-done").length, same: player.gold === gold
        };
    });
    assert.deepEqual(r, { weapon: "old_sword", fighting: true, done: 3, same: true });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("samouczek: pominięcie też daje złoto na broń, ale nie starej postaci", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        openTutorial();
        document.querySelector(".tutorial-skip").click();
        const fresh = player.gold;
        player.tutorialGoldGiven = false;
        player.level = 20;
        openTutorial();
        document.querySelector(".tutorial-next").click();
        return { fresh, old: player.gold };
    });
    assert.deepEqual(r, { fresh: 150, old: 150 });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
