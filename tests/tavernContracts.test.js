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
        player.cooking.tavern.level = 3;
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
        player.cooking.tavern.level = 1;
        out.chance1 = getTavernSpecialChance(tavernContractTiers[0]);
        player.cooking.tavern.level = 5;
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
