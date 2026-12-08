const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);


test("ogród: jedno nasiono daje kilka zbiorów, nasiono wraca dopiero po ostatnim", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const id = Object.keys(items).find(k => items[k].type === "seed" && (items[k].seedGroup || "basic") === "basic");
        addItemToInventory(id, 1);
        const realRandom = Math.random;
        Math.random = () => 0; // zawsze odzysk nasiona, jeśli wolno
        plantGardenSeed(0, id);
        const plot = player.garden.plots[0];
        const out = { max: plot.maxHarvests, left0: plot.harvestsRemaining, regrow: plot.regrowMs > 0 };
        const t0 = plot.nextHarvestAt;
        const realNow = Date.now;
        let now = t0;
        Date.now = () => now;
        harvestGardenPlot(0);
        out.afterFirst = plot.harvestsRemaining;
        out.stillPlanted = !!plot.seedItemId;
        out.seedsAfterFirst = getInventoryItemQuantity(id);
        out.readyImmediately = isGardenPlotReady(plot);
        // długa nieobecność: wszystkie pozostałe zbiory dojrzewają naraz
        now = t0 + plot.regrowMs * 50;
        out.due = getGardenDueHarvests(plot);
        harvestGardenPlot(0);
        out.cleared = !plot.seedItemId;
        out.seedsAtEnd = getInventoryItemQuantity(id);
        Date.now = realNow;
        Math.random = realRandom;
        return out;
    });
    assert.equal(r.max, 3);
    assert.equal(r.left0, 3);
    assert.ok(r.regrow);
    assert.equal(r.afterFirst, 2);
    assert.equal(r.stillPlanted, true);
    assert.equal(r.seedsAfterFirst, 0, "po pierwszym zbiorze nasiono nie wraca");
    assert.equal(r.readyImmediately, false);
    assert.equal(r.due, 2, "zaległe zbiory są ograniczone do pozostałych");
    assert.equal(r.cleared, true);
    assert.equal(r.seedsAtEnd, 1, "po ostatnim zbiorze nasiono wraca");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("ogród: stary zapis z trwającą uprawą dokańcza się jednym zbiorem", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const id = Object.keys(items).find(k => items[k].type === "seed");
        const plot = player.garden.plots[0];
        plot.seedItemId = id;
        plot.sourceItemId = items[id].sourceItemId;
        plot.plantedAt = Date.now() - 1000;
        plot.finishesAt = Date.now() + 5000;
        delete plot.harvestsRemaining; delete plot.maxHarvests; delete plot.nextHarvestAt;
        ensureGardenState();
        return { max: plot.maxHarvests, left: plot.harvestsRemaining, next: plot.nextHarvestAt === plot.finishesAt };
    });
    assert.deepEqual(r, { max: 1, left: 1, next: true });
    await g.close();
});

test("ogród: rośliny ogrodowe mają nasiona, przepisy i dają składnik", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const out = {};
        out.plants = gardenPlantDefinitions.every(p => items[p.id] && items[p.id + "_seed"].sourceItemId === p.id);
        const recipeIds = ["recipe_blossom_healing_potion", "recipe_garden_fury_elixir", "recipe_garden_guard_elixir"];
        out.alchemy = recipeIds.every(id => {
            const rec = alchemyRecipes.find(x => x.id === id);
            return rec && items[rec.resultItemId] && rec.ingredients.every(i => items[i.itemId]);
        });
        const cook = cookingRecipes.find(x => x.id === "spiced_carp_broth_recipe");
        out.cooking = !!cook && !!items[cook.resultItemId] && cook.ingredients.every(i => items[i.itemId]);
        player.garden.level = 5;
        addItemToInventory("warrior_thorn_seed", 1);
        plantGardenSeed(0, "warrior_thorn_seed");
        out.maxHarvests = player.garden.plots[0].maxHarvests;
        return out;
    });
    assert.equal(r.plants, true);
    assert.equal(r.alchemy, true);
    assert.equal(r.cooking, true);
    assert.equal(r.maxHarvests, 2);
    await g.close();
});

test("ogród: szklarnia skraca odrost, odzysk nasiona ma limit, rzadkie nasiona wymagają poziomu", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const seed = items.warrior_thorn_seed;
        const base = getGardenRegrowSeconds(seed);
        player.garden.upgrades.greenhouseLevel = 5;
        const fast = getGardenRegrowSeconds(seed);
        player.garden.upgrades.seedChestLevel = 5;
        const chance = getGardenSeedRecoveryChance();
        player.garden.level = 1;
        addItemToInventory("warrior_thorn_seed", 1);
        const blocked = plantGardenSeed(0, "warrior_thorn_seed") === false && !player.garden.plots[0].seedItemId;
        player.garden.level = 5;
        const allowed = plantGardenSeed(0, "warrior_thorn_seed");
        return { faster: fast < base * 0.6, chance, blocked, allowed };
    });
    assert.equal(r.faster, true);
    assert.ok(r.chance <= 50);
    assert.equal(r.blocked, true);
    assert.equal(r.allowed, true);
    await g.close();
});

test("ogród: karta i wybór nasiona pokazują do czego służy roślina", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.garden.level = 5;
        addItemToInventory("warrior_thorn_seed", 1);
        plantGardenSeed(0, "warrior_thorn_seed");
        addItemToInventory("healing_blossom_seed", 1);
        renderGarden();
        const text = document.getElementById("garden-panel").innerText;
        return {
            card: text.includes("Składnik: Eliksir furii ogrodu"),
            time: text.includes("Zbiór za:"),
            left: text.includes("Pozostało zbiorów: 2/2"),
            option: document.getElementById("garden-panel").innerHTML.includes("Mikstura z kwiatu leczenia")
        };
    });
    assert.deepEqual(r, { card: true, time: true, left: true, option: true });
    await g.close();
});

test("zielarstwo: nasiona zwykłych ziół nie wypadają, tylko rzadkie nasiona roślin ogrodowych", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const realRandom = Math.random;
        Math.random = () => 0.5; // żadnych rzadkich dropów ogrodowych (4%)
        const area = herbalismAreas[0];
        let herbSeeds = 0;
        for (let i = 0; i < 40; i++) {
            completeHerbalismCycle(area);
        }
        player.inventory.forEach(entry => {
            const item = items[entry.itemId];
            if (item?.type === "seed" && !item.gardenPlantSeed) herbSeeds += entry.quantity;
        });
        // Dla porównania: przy losowaniu 0 wypadają nasiona ogrodowe
        Math.random = () => 0;
        completeHerbalismCycle(area);
        const gardenSeeds = player.inventory.some(entry => items[entry.itemId]?.gardenPlantSeed);
        Math.random = realRandom;
        return { herbSeeds, gardenSeeds, noDrop: typeof rollHerbalismSeedDrop };
    });
    assert.equal(r.herbSeeds, 0);
    assert.equal(r.gardenSeeds, true);
    await g.close();
});
