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
