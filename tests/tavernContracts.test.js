const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("karczma: kontrakt wymaga renomy, złota i potraw, a koszt jest pobierany", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const out = {};
        player.mining.level = 50;
        player.gold = 10000;
        const area = getUnlockedTavernAreas("mining")[0].id;
        out.noFood = hireTavernAdventurer("tavern_miner", area, "short");
        addItemToInventory("mint_carp_broth", 5);
        out.lockedMedium = hireTavernAdventurer("tavern_miner", area, "medium");
        out.ok = hireTavernAdventurer("tavern_miner", area, "short");
        out.gold = player.gold;
        out.foodLeft = getInventoryItemQuantity("mint_carp_broth");
        out.job = { hours: Math.round((player.tavern.activeJob.finishesAt - player.tavern.activeJob.startedAt) / 3600000), eff: player.tavern.activeJob.efficiencyPercent, tier: player.tavern.activeJob.tierId };
        out.second = hireTavernAdventurer("tavern_herbalist", getUnlockedTavernAreas("herbalism")[0].id, "short");
        player.tavern.activeJob = null;
        player.tavern.kitchen.level = 3;
        out.medium = hireTavernAdventurer("tavern_miner", area, "medium");
        out.foodAfterMedium = getInventoryItemQuantity("mint_carp_broth");
        return out;
    });
    assert.equal(r.noFood, false, "bez potraw kontrakt się nie zaczyna");
    assert.equal(r.lockedMedium, false, "kontrakt 6 h wymaga renomy 3");
    assert.equal(r.ok, true);
    assert.equal(r.gold, 9600);
    assert.equal(r.foodLeft, 4);
    assert.deepEqual(r.job, { hours: 2, eff: 6, tier: "short" });
    assert.equal(r.second, false, "tylko jeden kontrakt naraz");
    assert.equal(r.medium, true);
    assert.equal(r.foodAfterMedium, 2);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("karczma: nagroda specjalna wypada według specjalisty i trafia do łupów", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const realRandom = Math.random;
        Math.random = () => 0;
        const out = {};
        for (const type of ["mining", "herbalism", "fishing", "hunting"]) {
            const rewards = [];
            rollTavernSpecialRewardInto(rewards, { activityType: type, specialChancePercent: 100 });
            out[type] = rewards.map(x => x.itemId);
        }
        Math.random = () => 0.99;
        const none = [];
        rollTavernSpecialRewardInto(none, { activityType: "mining", specialChancePercent: 15 });
        out.none = none.length;
        Math.random = realRandom;
        player.tavern.kitchen.level = 1;
        out.chance1 = getTavernSpecialChance(tavernContractTiers[0]);
        player.tavern.kitchen.level = 5;
        out.chance5 = getTavernSpecialChance(tavernContractTiers[0]);
        return out;
    });
    assert.deepEqual(r.mining, ["tavern_geode"]);
    assert.ok(r.herbalism[0].endsWith("_seed"));
    assert.equal(r.fishing.length, 1);
    assert.deepEqual(r.hunting, ["hunter_trophy"]);
    assert.equal(r.none, 0);
    assert.equal(r.chance1, 15);
    assert.equal(r.chance5, 25);
    await g.close();
});

test("karczma: zamówienia gości są na ekranie Karczmy, a trwający stary kontrakt dokańcza się", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.tavern.activeJob = {
            adventurerId: "tavern_miner", activityType: "mining",
            areaId: getUnlockedTavernAreas("mining")[0].id,
            startedAt: Date.now() - 4000000, finishesAt: Date.now() - 1000,
            hireCost: 500, durationMultiplier: 1, efficiencyPercent: 10
        };
        openTavernScreen();
        return {
            ordersInTavern: !!document.querySelector("#screen-tavern .tavern-orders-grid"),
            ordersInCooking: !!document.querySelector("#screen-cooking .tavern-orders-grid"),
            finished: player.tavern.activeJob === null && !!player.tavern.lastCompletedJob
        };
    });
    assert.deepEqual(r, { ordersInTavern: true, ordersInCooking: false, finished: true });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("karczma: geoda podnosi szansę ulepszenia w kuźni i jest zużywana, a trofeum ma przepis", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const out = {};
        out.base = getEffectiveUpgradeChance(0.65);
        player.equipmentUpgradeSettings = { useGeode: true };
        out.noGeode = getEffectiveUpgradeChance(0.65);
        addItemToInventory("tavern_geode", 2);
        out.withGeode = Math.round(getEffectiveUpgradeChance(0.65) * 100);
        out.guaranteed = getEffectiveUpgradeChance(1);
        const itemId = Object.keys(items).find(id => items[id].type === "weapon" && (items[id].requiredLevel || 1) === 1);
        player.gold = 1e9;
        player.equipmentUpgrades = { [itemId]: 7 };
        const cost = getEquipmentUpgradeCost(itemId);
        addItemToInventory(cost.ingotId, 50);
        attemptItemUpgrade(itemId, true);
        out.geodesLeft = getInventoryItemQuantity("tavern_geode");
        const rec = alchemyRecipes.find(x => x.id === "recipe_hunter_trophy_elixir");
        out.recipe = !!rec && rec.ingredients.every(i => items[i.itemId]) && !!items[rec.resultItemId];
        return out;
    });
    assert.equal(r.base, 0.65);
    assert.equal(r.noGeode, 0.65);
    assert.equal(r.withGeode, 75);
    assert.equal(r.guaranteed, 1);
    assert.equal(r.geodesLeft, 1);
    assert.equal(r.recipe, true);
    await g.close();
});

test("karczma: stary zapis (player.cooking.tavern) przenosi się do player.tavern.kitchen bez utraty renomy i zamówień", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const legacy = {
            level: 4, reputation: 3, reputationToNextLevel: 11, completedOrders: 27,
            totalGoldEarned: 5000, nextOrderSequence: 40,
            activeOrders: [0, 1, 2].map(i => { const t = tavernOrderTemplates[0]; return { id: "tavern_order_" + (37 + i), templateId: t.id, name: t.name, description: t.description, icon: t.icon, requirements: t.requirements.map(q => ({ itemId: q.itemId, quantity: q.minQuantity })), goldReward: 100, reputationReward: 1, createdAt: 1 }; })
        };
        player.tavern = { activeJob: null, completedJobs: 2, statistics: { totalGoldSpent: 10, totalJobsCompleted: 2 } };
        player.cooking.tavern = legacy;
        ensureCookingState();
        const saved = JSON.parse(JSON.stringify(player));
        return {
            level: player.tavern.kitchen.level,
            completed: player.tavern.kitchen.completedOrders,
            orders: player.tavern.kitchen.activeOrders.map(o => o.id),
            seq: player.tavern.kitchen.nextOrderSequence,
            legacyGone: !("tavern" in player.cooking),
            jobs: player.tavern.completedJobs,
            savedHasLegacy: "tavern" in (saved.cooking || {}),
            renown: getTavernRenownLevel(),
            journal: typeof getJournalProfessionRows === "undefined" ? null : 1
        };
    });
    assert.equal(r.level, 4);
    assert.equal(r.completed, 27);
    assert.deepEqual(r.orders, ["tavern_order_37", "tavern_order_38", "tavern_order_39"]);
    assert.equal(r.seq, 40);
    assert.equal(r.legacyGone, true);
    assert.equal(r.jobs, 2);
    assert.equal(r.savedHasLegacy, false);
    assert.equal(r.renown, 4);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("karczma: kontrakt mistrzowski wymaga renomy 10 i daje podwójną nagrodę specjalną", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const out = {};
        player.mining.level = 50;
        player.gold = 100000;
        addItemToInventory("mint_carp_broth", 10);
        const area = getUnlockedTavernAreas("mining")[0].id;
        player.tavern.kitchen.level = 9;
        out.locked = hireTavernAdventurer("tavern_miner", area, "endgame");
        player.tavern.kitchen.level = 10;
        out.ok = hireTavernAdventurer("tavern_miner", area, "endgame");
        out.gold = player.gold;
        out.food = getInventoryItemQuantity("mint_carp_broth");
        out.hours = Math.round((player.tavern.activeJob.finishesAt - player.tavern.activeJob.startedAt) / 3600000);
        out.chance = player.tavern.activeJob.specialChancePercent;
        const realRandom = Math.random;
        Math.random = () => 0;
        const rewards = [];
        rollTavernSpecialRewardInto(rewards, player.tavern.activeJob);
        Math.random = realRandom;
        out.qty = rewards[0]?.quantity;
        return out;
    });
    assert.equal(r.locked, false);
    assert.equal(r.ok, true);
    assert.equal(r.gold, 94000);
    assert.equal(r.food, 6);
    assert.equal(r.hours, 24);
    assert.equal(r.chance, 60);
    assert.equal(r.qty, 2);
    await g.close();
});

test("karczma: nieodebrane łupy blokują nowy kontrakt, a nie przepadają", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.mining.level = 50;
        player.gold = 10000;
        addItemToInventory("mint_carp_broth", 5);
        const area = getUnlockedTavernAreas("mining")[0].id;
        player.tavern.lastCompletedJob = { adventurerId: "tavern_miner", activityType: "mining", areaId: area, completedAt: 1, rewards: [{ itemId: "tavern_geode", quantity: 1 }], claimed: false };
        const blocked = hireTavernAdventurer("tavern_miner", area, "short") === false && !player.tavern.activeJob;
        claimTavernLastReturn();
        const geode = getInventoryItemQuantity("tavern_geode");
        const allowed = hireTavernAdventurer("tavern_miner", area, "short");
        return { blocked, geode, allowed };
    });
    assert.deepEqual(r, { blocked: true, geode: 1, allowed: true });
    await g.close();
});

test("karczma: złoto z zamówienia liczy się raz w statystyce", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const kitchen = getTavernKitchen();
        const order = kitchen.activeOrders[0];
        order.requirements.forEach(q => addItemToInventory(q.itemId, q.quantity));
        const goldBefore = player.gold;
        const statBefore = kitchen.totalGoldEarned;
        completeTavernOrder(order.id);
        return { gained: player.gold - goldBefore, stat: kitchen.totalGoldEarned - statBefore };
    });
    assert.ok(r.gained > 0);
    assert.equal(r.stat, r.gained);
    await g.close();
});

test("karczma: wybrane danie idzie na kontrakt w pierwszej kolejności, bez wyboru zużywane są najtańsze", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const foods = Object.values(items).filter(item => item.type === "food" && Number(item.value) > 0).sort((a, b) => a.value - b.value);
        const cheap = foods[0].id;
        const dear = foods[foods.length - 1].id;
        player.mining.level = 50;
        player.gold = 100000;
        player.tavern.kitchen.level = 7;
        const area = getUnlockedTavernAreas("mining")[0].id;
        const q = id => getInventoryItemQuantity(id);

        player.inventory = player.inventory.filter(entry => items[entry.itemId]?.type !== "food");
        addItemToInventory(cheap, 5);
        addItemToInventory(dear, 5);
        const auto = hireTavernAdventurer("tavern_miner", area, "medium");
        const afterAuto = { cheap: q(cheap), dear: q(dear) };
        player.tavern.activeJob = null;

        const chosen = hireTavernAdventurer("tavern_miner", area, "medium", dear);
        const afterChosen = { cheap: q(cheap), dear: q(dear) };
        player.tavern.activeJob = null;

        player.inventory = player.inventory.filter(entry => items[entry.itemId]?.type !== "food");
        addItemToInventory(cheap, 1);
        addItemToInventory(dear, 1);
        const mixed = hireTavernAdventurer("tavern_miner", area, "medium", dear);
        const afterMixed = { cheap: q(cheap), dear: q(dear) };

        const ui = (() => {
            player.tavern.activeJob = null;
            addItemToInventory(cheap, 2); addItemToInventory(dear, 2);
            setTavernPreferredProvision(dear);
            const html = getTavernProvisionChoiceHtml();
            return { hasSelect: /tavern-provision-select/.test(html), selected: new RegExp('value="' + dear + '" selected').test(html), auto: /Automatycznie/.test(html) };
        })();
        return { auto, afterAuto, chosen, afterChosen, mixed, afterMixed, ui, same: cheap !== dear };
    });
    assert.equal(r.same, true);
    assert.equal(r.auto, true);
    assert.deepEqual(r.afterAuto, { cheap: 3, dear: 5 }, "bez wyboru: najtańsze");
    assert.equal(r.chosen, true);
    assert.deepEqual(r.afterChosen, { cheap: 3, dear: 3 }, "wybrane danie najpierw");
    assert.equal(r.mixed, true);
    assert.deepEqual(r.afterMixed, { cheap: 0, dear: 0 }, "brak wybranego wystarczająco: uzupełnia innym");
    assert.deepEqual(r.ui, { hasSelect: true, selected: true, auto: true });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("karczma: odebrany kontrakt daje renomę, tylko raz", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.mining.level = 50;
        player.gold = 10000;
        addItemToInventory("mint_carp_broth", 5);
        hireTavernAdventurer("tavern_miner", getUnlockedTavernAreas("mining")[0].id, "short");
        player.tavern.activeJob.finishesAt = Date.now() - 1;
        completeTavernJob();
        const before = player.tavern.kitchen.reputation;
        claimTavernLastReturn();
        const after = player.tavern.kitchen.reputation;
        claimTavernLastReturn();
        return { before, after, again: player.tavern.kitchen.reputation };
    });
    assert.deepEqual(r, { before: 0, after: 1, again: 1 });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
