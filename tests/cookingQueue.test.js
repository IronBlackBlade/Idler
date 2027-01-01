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

    await g.skip(65000);
    await g.advance(2000);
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

test("gotowanie: EXP i potrawa są przyznawane po każdej porcji, a anulowanie nie odbiera ukończonej nagrody", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        Math.random = () => 0.99; // bez losowych bonusowych potraw i odzyskiwania składników
        const recipe = cookingRecipes[0];
        const bonuses = getCookingToolBonuses();
        const basePortionExp = Math.floor(
            recipe.cookingExp * (1 + bonuses.expPercent / 100)
        );
        const potionBonus = Math.max(0, Number(getActivePotionEffectValue("cooking_exp")) || 0);
        const expectedPortionExp = Math.floor(
            scaleProfessionExp(basePortionExp) * (1 + potionBonus / 100)
        );
        recipe.ingredients.forEach(i => addItemToInventory(i.itemId, i.quantity * 3));
        player.cooking.exp = 0;
        player.cooking.level = 1;
        player.cooking.expToNextLevel = getCookingExpToNextLevel(1);
        cookRecipe(recipe.id, 3);
        const jobId = player.cooking.queue[0].id;
        const startedAt = player.cooking.activeStartedAt;
        advanceCookingQueueTo(startedAt + getCookingPortionDurationMs(recipe));
        const afterFirst = {
            meal: getInventoryItemQuantity(recipe.resultItemId),
            exp: player.cooking.exp,
            completed: player.cooking.queue[0]?.completed || 0
        };
        const cancelled = cancelCookingJob(jobId);
        return {
            expectedPortionExp,
            afterFirst,
            cancelled,
            finalMeal: getInventoryItemQuantity(recipe.resultItemId),
            finalExp: player.cooking.exp,
            queue: player.cooking.queue.length
        };
    });
    assert.equal(r.afterFirst.meal, 1, "pierwsza potrawa trafia do plecaka od razu");
    assert.equal(r.afterFirst.exp, r.expectedPortionExp, "EXP odpowiada dokładnie jednej porcji");
    assert.equal(r.afterFirst.completed, 1);
    assert.equal(r.cancelled, true);
    assert.equal(r.finalMeal, 1, "anulowanie nie odbiera gotowej potrawy");
    assert.equal(r.finalExp, r.expectedPortionExp, "anulowanie nie odbiera zdobytego EXP");
    assert.equal(r.queue, 0);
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
        Math.random = () => 0.99;
        const portionExp = Math.floor(
            scaleProfessionExp(Math.floor(a.cookingExp * (1 + getCookingToolBonuses().expPercent / 100))) *
            (1 + Math.max(0, Number(getActivePotionEffectValue("cooking_exp")) || 0) / 100)
        );
        player.cooking.exp = 0;
        player.cooking.level = 1;
        player.cooking.expToNextLevel = getCookingExpToNextLevel(1);
        const summary = processOfflineCookingProgress(now - 3600000, now + 3600000);
        const totalEarnedExp = player.cooking.exp + Array.from(
            { length: Math.max(0, player.cooking.level - 1) },
            (_, index) => getCookingExpToNextLevel(index + 1)
        ).reduce((sum, value) => sum + value, 0);
        return {
            meal: getInventoryItemQuantity(a.resultItemId),
            exp: totalEarnedExp,
            remainingExp: player.cooking.exp,
            expectedExp: portionExp * 10,
            summaryExp: summary ? summary.sections[0].stats.find(x => x.label === "EXP gotowania").value : null,
            queue: player.cooking.queue.length,
            labels: summary ? summary.sections[0].stats.map(x => x.label) : null,
            title: summary ? summary.sections[0].title : null
        };
    });
    assert.equal(r.meal, 10);
    assert.equal(r.exp, r.expectedExp, "offline przyznaje EXP za każdą ukończoną porcję");
    assert.equal(r.summaryExp, r.expectedExp);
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

test("gotowanie: oczekujące zlecenia można przestawiać, aktywne zostaje na miejscu", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const a = cookingRecipes[0];
        a.ingredients.forEach(i => addItemToInventory(i.itemId, i.quantity * 6));
        cookRecipe(a.id, 1); cookRecipe(a.id, 2); cookRecipe(a.id, 3);
        const ids = player.cooking.queue.map(j => j.id);
        const changed = reorderCookingWaitingJobs([ids[2], ids[1]]);
        const after = player.cooking.queue.map(j => j.id);
        const noChange = reorderCookingWaitingJobs([ids[2], ids[1]]);
        const withActive = reorderCookingWaitingJobs([ids[0], ids[1], ids[2]]);
        return { changed, noChange, withActive, same: after[0] === ids[0], swapped: after[1] === ids[2] && after[2] === ids[1], len: after.length };
    });
    assert.equal(r.changed, true);
    assert.equal(r.same, true, "aktywne zostaje pierwsze");
    assert.equal(r.swapped, true);
    assert.equal(r.noChange, false);
    assert.equal(r.len, 3);
    await g.close();
});

test("gotowanie: przeciągnięcie uchwytem zmienia kolejność w interfejsie", async () => {
    const g = await openGame();
    await g.evaluate(() => {
        const a = cookingRecipes[0];
        a.ingredients.forEach(i => addItemToInventory(i.itemId, i.quantity * 6));
        cookRecipe(a.id, 1); cookRecipe(a.id, 2); cookRecipe(a.id, 3);
        window.__ids = player.cooking.queue.map(j => j.id);
        openCookingScreen();
        document.querySelectorAll(".tutorial-overlay,[id*=tutorial],.game-dialog-overlay").forEach(e => e.remove());
    });
    await g.evaluate(() => document.getElementById("cooking-queue-panel").scrollIntoView({ block: "center" }));
    const rows = await g.page.$$(".alchemy-queue-waiting");
    const h0 = await (await g.page.$$("[data-cooking-drag-handle]"))[0].boundingBox();
    const b1 = await rows[1].boundingBox();
    await g.page.mouse.move(h0.x + h0.width / 2, h0.y + h0.height / 2);
    await g.page.mouse.down();
    await g.page.mouse.move(h0.x + h0.width / 2, b1.y + b1.height - 2, { steps: 4 });
    await g.page.mouse.up();
    const r = await g.evaluate(() => ({ order: player.cooking.queue.map(j => j.id), ids: window.__ids }));
    assert.equal(r.order[0], r.ids[0]);
    assert.equal(r.order[1], r.ids[2]);
    assert.equal(r.order[2], r.ids[1]);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("gotowanie: pasek w aktywnościach w tle też rusza się płynnie", async () => {
    const g = await openGame();
    await g.evaluate(() => {
        const a = cookingRecipes[0];
        a.ingredients.forEach(i => addItemToInventory(i.itemId, i.quantity));
        cookRecipe(a.id, 1);
        renderActivityHud();
    });
    await g.advance(5000);
    const widths = [];
    for (let i = 0; i < 4; i++) {
        await g.advance(100);
        widths.push(await g.evaluate(() => parseFloat(document.querySelector('.activity-hud-work-row[data-work-type="cooking"] .activity-hud-work-progress-fill').style.width)));
    }
    assert.ok(widths[3] > widths[0] && widths[1] >= widths[0], "pasek HUD rośnie: " + widths);
    assert.ok(new Set(widths.map(w => w.toFixed(1))).size >= 3, "kilka różnych wartości w ciągu sekundy: " + widths);
    await g.close();
});
