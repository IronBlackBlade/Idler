const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

/* Regresja: przerysowanie listy (np. po wytworzeniu przedmiotu) zerowało wybraną liczbę porcji,
 * a <label> wokół przycisków sprawiał, że najechanie na „+” podświetlało też „−”. */
test("gotowanie: liczba porcji przeżywa przerysowanie, a przyciski +/− nie siedzą w <label>", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        ensureCookingState();
        player.cooking.level = 50;
        const recipe = cookingRecipes[0];
        showScreen("screen-cooking");
        renderCooking();
        changeCookingQuantity(recipe.id, 1);
        changeCookingQuantity(recipe.id, 1);
        changeCookingQuantity(recipe.id, 1);
        renderCooking();
        renderCooking();
        const input = document.getElementById("cooking-quantity-" + recipe.id);
        return {
            value: input.value,
            labelsAroundButtons: document.querySelectorAll(".cooking-quantity-control").length
                ? [...document.querySelectorAll(".cooking-quantity-control")].filter(c => c.closest("label")).length
                : -1,
            controls: document.querySelectorAll(".cooking-quantity-control").length
        };
    });
    assert.equal(r.value, "4", "po przerysowaniu nadal 4 porcje");
    assert.ok(r.controls > 0);
    assert.equal(r.labelsAroundButtons, 0, "przyciski ilości nie są w <label>");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
