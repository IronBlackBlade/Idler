const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("strój górnika: uszycie z zakładki „Zawód” pobiera koszt i daje premie tylko w kopaniu", async () => {
    const g = await openGame({ seed: 1 });
    await g.evaluate(() => {
        player.gold = 500;
        Object.entries(professionOutfits.mining.tiers[0].materials)
            .forEach(([id, q]) => addItemToInventory(id, q));
        showScreen("screen-crafting");
        setCraftingCategory("profession_outfit");
    });
    await g.page.click("#crafting-list .outfit-card button");
    const r = await g.evaluate(() => ({
        tier: getOutfitTier("mining"), gold: player.gold, stone: getInventoryItemQuantity("stone"),
        exp: getProfessionSkillBonus("mining", "expPercent"),
        other: getProfessionSkillBonus("herbalism", "expPercent"),
        next: document.querySelector("#crafting-list .outfit-card button").textContent,
        disabled: document.querySelector("#crafting-list .outfit-card button").disabled
    }));
    assert.deepEqual(r, { tier: 1, gold: 0, stone: 0, exp: 1, other: 0, next: "Wymaga poziomu kopania 10", disabled: true });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("strój górnika: przykryty ekwipunek nie daje premii do kopania, a stopień 10 odblokowuje Serce Góry", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        const set = equipmentSetDefinitions.find((d) => d.thresholds.some((t) => t.bonuses?.miningSpeedPercent));
        set.itemIds.forEach((id) => { player.equipment[items[id].type] = id; });
        const before = getActiveEquipmentSetActivityBonus("miningSpeedPercent");
        player.outfits = { mining: 10 };
        player.wornOutfit = "mining";
        const after = getActiveEquipmentSetActivityBonus("miningSpeedPercent");
        const cost = professionOutfits.mining.relicCost;
        player.gold = cost.gold;
        Object.entries(cost.materials).forEach(([id, q]) => addItemToInventory(id, q));
        const relic = [craftOutfitRelic("mining"), craftOutfitRelic("mining"), hasOutfitRelic("mining"), player.gold];
        saveGame(); loadGame();
        const saved = [getOutfitTier("mining"), hasOutfitRelic("mining")];
        resetPlayer();
        return { before, after, relic, saved, reset: [getOutfitTier("mining"), hasOutfitRelic("mining")] };
    });
    assert.ok(r.before > 0);
    assert.ok(r.after < r.before);
    assert.deepEqual(r.relic, [true, false, true, 0]);
    assert.deepEqual(r.saved, [10, true]);
    assert.deepEqual(r.reset, [0, false]);
    await g.close();
});

test("strój górnika: każdy koszt używa istniejących przedmiotów, a kopanie ze strojem działa online i offline", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        const outfit = professionOutfits.mining;
        const missing = [...outfit.tiers, outfit.relicCost]
            .flatMap((entry) => Object.keys(entry.materials)).filter((id) => !items[id]);
        player.outfits = { mining: 10 };
        player.wornOutfit = "mining";
        player.mining.level = 100;
        const area = miningAreas[2];
        let extra = 0;
        for (let i = 0; i < 200; i += 1) {
            const drop = rollOutfitMiningBonusDrop(area);
            if (drop) extra += miningAreas[1].basicDrops.some((d) => d.itemId === drop.itemId) && drop.miningExp === 0 ? 1 : -1000;
        }
        return { missing, extra };
    });
    assert.deepEqual(r.missing, []);
    assert.ok(r.extra > 10 && r.extra < 80, String(r.extra));
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("strój górnika: nagroda za kopanie offline nalicza się ze strojem", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        player.outfits = { mining: 10 };
        player.mining.level = 100;
        startMining();
        processOfflineMiningProgress(Date.now() - 3600000, Date.now());
        return getInventoryItemQuantity("stone") + getInventoryItemQuantity("coal") + getInventoryItemQuantity("copper_ore");
    });
    assert.ok(r > 0);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("strój i komplety: walka zdejmuje strój i zakłada dostępne części kompletu, kopanie przywraca strój", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        const weapons = Object.keys(items).filter((id) => items[id].type === "weapon");
        const helmet = Object.keys(items).find((id) => items[id].type === "helmet");
        const ring = Object.keys(items).find((id) => items[id].type === "ring");
        const [sword, other] = weapons;
        player.level = 500;
        player.outfits = { mining: 1 };
        player.equipment.weapon = sword;
        player.equipment.helmet = helmet;
        saveEquipmentLoadout("hunting");
        player.equipment.weapon = other;
        player.equipment.helmet = null;
        player.equipment.ring = ring;
        addItemToInventory(sword, 1);
        setOutfitWorn("mining", true);
        startFight();
        const fight = {
            worn: getWornOutfit(), weapon: player.equipment.weapon === sword,
            helmetMissing: player.equipment.helmet === null, ringKept: player.equipment.ring === ring,
            returned: getInventoryItemQuantity(other)
        };
        stopFight(false);
        startMining();
        const mining = { worn: getWornOutfit(), weapon: player.equipment.weapon === sword };
        showScreen("screen-hero");
        refreshHeroEquipmentView();
        renderEquipmentSlots();
        return { fight, mining };
    });
    assert.deepEqual(r.fight, { worn: null, weapon: true, helmetMissing: true, ringKept: true, returned: 1 });
    assert.deepEqual(r.mining, { worn: "mining", weapon: true });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
