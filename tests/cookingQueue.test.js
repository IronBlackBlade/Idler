const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("gotowanie: czas porcji rośnie z poziomem przepisu od 30 s do 5 min", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const seconds = cookingRecipes.map(recipe => [recipe.requiredCookingLevel, getCookingPortionSeconds(recipe)]);
        return { seconds, ms: getCookingPortionDurationMs(cookingRecipes[0]) };
    });
    assert.equal(r.seconds[0][1], 30);
    assert.equal(r.ms, 30000);
    const sorted = [...r.seconds].sort((a, b) => a[0] - b[0]);
    sorted.forEach((row, i) => {
        assert.ok(row[1] >= 30 && row[1] <= 300, "zakres: " + row);
        if (i > 0) assert.ok(row[1] >= sorted[i - 1][1], "rośnie z poziomem");
    });
    assert.equal(sorted[sorted.length - 1][1] <= 300, true);
    await g.close();
});

test("gotowanie: dodanie do kolejki zabiera składniki, a potrawy pojawiają się po kolei w czasie", async () => {
    const g = await openGame();
    const start = await g.evaluate(() => {
        const recipe = cookingRecipes[0];
        recipe.ingredients.forEach(i => addItemToInventory(i.itemId, i.quantity * 3));
        const ok = cookRecipe(recipe.id, 3);
        return {
            ok,
            meal: getInventoryItemQuantity(recipe.resultItemId),
            left: getInventoryItemQuantity(recipe.ingredients[0].itemId),
            queue: player.cooking.queue.length
        };
    });
    assert.equal(start.ok, true);
    assert.equal(start.meal, 0, "nic od razu");
    assert.equal(start.left, 0, "składniki zabrane przy dodaniu");
    assert.equal(start.queue, 1);

    await g.advance(31000);
    const first = await g.evaluate(() => ({
        meal: getInventoryItemQuantity(cookingRecipes[0].resultItemId),
        remaining: getCookingJobRemainingPortions(player.cooking.queue[0])
    }));
    assert.equal(first.meal, 1, "po 30 s jedna porcja");
    assert.equal(first.remaining, 2);

    await g.advance(65000);
    const done = await g.evaluate(() => ({
        meal: getInventoryItemQuantity(cookingRecipes[0].resultItemId),
        queue: player.cooking.queue.length,
        started: player.cooking.activeStartedAt,
        total: player.cooking.statistics.totalMealsCooked,
        exp: player.cooking.exp + (player.cooking.level - 1) * 1000
    }));
    assert.equal(done.meal, 3);
    assert.equal(done.queue, 0);
    assert.equal(done.started, 0);
    assert.equal(done.total, 3);
    assert.ok(done.exp > 0, "EXP gotowania naliczony");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("gotowanie: kolejne zlecenia idą jedno po drugim, a anulowanie zwraca składniki", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const a = cookingRecipes[0];
        a.ingredients.forEach(i => addItemToInventory(i.itemId, i.quantity * 4));
        cookRecipe(a.id, 2);
        cookRecipe(a.id, 2);
        const jobs = player.cooking.queue.map(j => j.id);
        const cancelled = cancelCookingJob(jobs[1]);
        return {
            cancelled,
            queue: player.cooking.queue.length,
            ingredient: getInventoryItemQuantity(a.ingredients[0].itemId),
            remainingMs: getCookingQueueRemainingMs()
        };
    });
    assert.equal(r.cancelled, true);
    assert.equal(r.queue, 1);
    assert.equal(r.ingredient, 4, "za 2 porcje wróciły 2 × 2 sztuki");
    assert.ok(r.remainingMs > 55000 && r.remainingMs <= 60000, "2 porcje po 30 s: " + r.remainingMs);
    await g.close();
});

test("gotowanie offline: kolejka jest nadrabiana i trafia do raportu", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const a = cookingRecipes[0];
        a.ingredients.forEach(i => addItemToInventory(i.itemId, i.quantity * 10));
        cookRecipe(a.id, 10);
        const now = Date.now();
        const summary = processOfflineCookingProgress(now - 3600000, now + 3600000);
        return {
            meal: getInventoryItemQuantity(a.resultItemId),
            queue: player.cooking.queue.length,
            labels: summary ? summary.sections[0].stats.map(x => x.label) : null,
            title: summary ? summary.sections[0].title : null
        };
    });
    assert.equal(r.meal, 10);
    assert.equal(r.queue, 0);
    assert.equal(r.title, "Gotowanie");
    assert.ok(r.labels.includes("Ugotowane porcje"));
    await g.close();
});

test("gotowanie: stary zapis bez kolejki działa, a ekran pokazuje panel kolejki bez błędów", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        delete player.cooking.queue;
        delete player.cooking.activeStartedAt;
        ensureCookingState();
        openCookingScreen();
        const empty = document.getElementById("cooking-queue-panel").textContent;
        const a = cookingRecipes[0];
        a.ingredients.forEach(i => addItemToInventory(i.itemId, i.quantity));
        cookRecipe(a.id, 1);
        return {
            queueIsArray: Array.isArray(player.cooking.queue),
            empty,
            filled: document.getElementById("cooking-queue-panel").textContent,
            card: document.querySelector(".cooking-recipe-card").textContent
        };
    });
    assert.equal(r.queueIsArray, true);
    assert.match(r.empty, /Kolejka jest pusta/);
    assert.match(r.filled, /Aktualnie gotowane/);
    assert.match(r.card, /30 s \/ porcja/);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("gotowanie: panel kolejki ma pasek postępu, czas, listę zleceń i trafia do aktywności w tle", async () => {
    const g = await openGame();
    await g.evaluate(() => {
        const a = cookingRecipes[0];
        a.ingredients.forEach(i => addItemToInventory(i.itemId, i.quantity * 4));
        cookRecipe(a.id, 2);
        cookRecipe(a.id, 2);
        openCookingScreen();
    });
    await g.advance(15000);
    const r = await g.evaluate(() => {
        const panel = document.getElementById("cooking-queue-panel");
        const work = getCurrentBackgroundWorks().find(w => w.type === "cooking");
        return {
            percent: panel.querySelector("[data-cooking-percent]").textContent,
            fill: parseFloat(panel.querySelector("[data-cooking-fill]").style.width),
            remaining: panel.querySelector("[data-cooking-remaining]").textContent,
            active: panel.querySelectorAll(".alchemy-queue-active").length,
            waiting: panel.querySelectorAll(".alchemy-queue-waiting").length,
            work: work ? { queue: work.queueCount, progress: work.progress, seconds: work.remainingSeconds } : null
        };
    });
    assert.ok(r.fill > 30 && r.fill < 70, "po 15 s z 30 s: " + r.fill);
    assert.match(r.percent, /^(4|5)\d%$/);
    assert.match(r.remaining, /min/);
    assert.equal(r.active, 1);
    assert.equal(r.waiting, 1);
    assert.ok(r.work && r.work.queue === 2 && r.work.seconds > 90, JSON.stringify(r.work));
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("gotowanie: pasek postępu przesuwa się płynnie, a nie tylko co sekundę", async () => {
    const g = await openGame();
    await g.evaluate(() => {
        const a = cookingRecipes[0];
        a.ingredients.forEach(i => addItemToInventory(i.itemId, i.quantity));
        cookRecipe(a.id, 1);
        openCookingScreen();
    });
    await g.advance(5000);
    const widths = [];
    for (let i = 0; i < 4; i++) {
        await g.advance(100);
        widths.push(await g.evaluate(() => parseFloat(document.querySelector("[data-cooking-fill]").style.width)));
    }
    assert.ok(widths[1] > widths[0] && widths[2] > widths[1] && widths[3] > widths[2], "rośnie co 100 ms: " + widths);
    await g.close();
});
