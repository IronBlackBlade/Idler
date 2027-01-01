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
    /* Karty są zwinięte jak receptury: najpierw klik w nagłówek. */
    await g.page.click("#crafting-list .outfit-card .crafting-item-header");
    await g.page.click("#crafting-list .outfit-card button");
    /* Szycie trwa 5 minut, więc przewijamy zegar. */
    assert.equal(await g.evaluate(() => getOutfitTier("mining")), 0);
    await g.skip(5 * 60000);
    await g.advance(2000);
    const r = await g.evaluate(() => ({
        tier: getOutfitTier("mining"), gold: player.gold, stone: getInventoryItemQuantity("stone"),
        exp: getProfessionSkillBonus("mining", "expPercent"),
        other: getProfessionSkillBonus("herbalism", "expPercent"),
        next: document.querySelector("#crafting-list .outfit-card .crafting-level-lock-message").textContent.trim(),
        disabled: document.querySelector("#crafting-list .outfit-card button").disabled
    }));
    assert.deepEqual(r, { tier: 1, gold: 0, stone: 0, exp: 1, other: 0, next: "🔒 Wymaga poziomu kopania 10", disabled: true });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("strój górnika: przykryty ekwipunek nie daje premii do kopania, a stopień 10 biżuteria jest ograniczona stopniem stroju", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        const set = equipmentSetDefinitions.find((d) => d.thresholds.some((t) => t.bonuses?.miningSpeedPercent));
        set.itemIds.forEach((id) => { player.equipment[items[id].type] = id; });
        const before = getActiveEquipmentSetActivityBonus("miningSpeedPercent");
        player.outfits = { mining: 10 };
        player.wornOutfit = "mining";
        const after = getActiveEquipmentSetActivityBonus("miningSpeedPercent");
        player.outfits = { mining: 4 };
        const materials = professionOutfits.mining.pieces.ring.tiers[0];
        player.gold = materials.gold;
        Object.entries(materials.materials).forEach(([id, q]) => addItemToInventory(id, q));
        const ring = [upgradeOutfitPiece("mining", "ring"), (player.crafting.queue[0].cycleStartedAt = 1, player.crafting.queue[0].cycleFinishesAt = 2,
            updateCraftingJob(), player.crafting.queue.length === 0), getOutfitPieceLevel("mining", "ring"), player.gold,
            getProfessionSkillBonus("mining", "speedPercent")];
        player.outfitPieces.mining.ring = 4;
        const capped = getOutfitPieceBlocker("mining", "ring");
        saveGame(); loadGame();
        const saved = [getOutfitTier("mining"), getOutfitPieceLevel("mining", "ring")];
        resetPlayer();
        return { before, after, ring, capped, saved, reset: [getOutfitTier("mining"), getOutfitPieceLevel("mining", "ring")] };
    });
    assert.ok(r.before > 0);
    assert.ok(r.after < r.before);
    assert.deepEqual(r.ring, [true, true, 1, 0, 1]);
    assert.equal(r.capped, "Wymaga stroju na 5. stopniu");
    assert.deepEqual(r.saved, [4, 4]);
    assert.deepEqual(r.reset, [0, 0]);
    await g.close();
});

test("strój górnika: każdy koszt używa istniejących przedmiotów, a kopanie ze strojem działa online i offline", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        const outfit = professionOutfits.mining;
        const missing = [...outfit.tiers, ...Object.values(outfit.pieces).flatMap((piece) => piece.tiers)]
            .flatMap((entry) => Object.keys(entry.materials)).filter((id) => !items[id]);
        player.outfits = { mining: 10 };
        player.outfitPieces = { mining: { ring: 10, amulet: 10, talisman: 10 } };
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
        player.outfitPieces = { mining: { ring: 10, amulet: 10, talisman: 10 } };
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

test("panel bohatera: przycisk zakłada strój i zostają kafelki stroju i biżuterii", async () => {
    const g = await openGame({ seed: 1 });
    await g.evaluate(() => {
        player.outfits = { mining: 2 };
        showScreen("screen-hero");
        showHeroTab("equipment");
        renderEquipmentSlots();
    });
    await g.page.click('#equipment-outfit-bar button[data-outfit="mining"]');
    const visible = await g.evaluate(() => [...document.querySelectorAll("#screen-hero .equipment-grid > .equipment-slot")]
        .filter((slot) => getComputedStyle(slot).display !== "none")
        .map((slot) => slot.className.match(/slot-(\w+)/)[1]).sort());
    assert.deepEqual(visible, ["amulet", "outfit", "ring", "talisman"]);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("strój zielarza: osobna podzakładka, poprawne koszty, premie i przebieranie między zawodami", async () => {
    const g = await openGame({ seed: 1 });
    await g.evaluate(() => {
        showScreen("screen-crafting");
        setCraftingCategory("profession_outfit");
    });
    await g.page.click('#crafting-list [data-outfit-tab="herbalism"]');
    const r = await g.evaluate(() => {
        const title = document.querySelector("#crafting-list .outfit-card .crafting-item-name").textContent;
        const outfit = professionOutfits.herbalism;
        const missing = [...outfit.tiers, ...Object.values(outfit.pieces).flatMap((piece) => piece.tiers)]
            .flatMap((entry) => Object.keys(entry.materials)).filter((id) => !items[id]);
        player.outfits = { mining: 1, herbalism: 10 };
        player.outfitPieces = { herbalism: { ring: 10, amulet: 10, talisman: 10 } };
        player.herbalism.level = 100;
        setOutfitWorn("mining", true);
        startHerbalism();
        const herbs = [getWornOutfit(), getProfessionSkillBonus("herbalism", "speedPercent")];
        processOfflineHerbalismProgress(Date.now() - 3600000, Date.now());
        const gathered = player.inventory.length;
        startMining();
        return { title, missing, herbs, gathered, after: getWornOutfit() };
    });
    assert.equal(r.title, "🍀 Strój zielarza");
    assert.deepEqual(r.missing, []);
    assert.deepEqual(r.herbs, ["herbalism", 10]);
    assert.ok(r.gathered > 0);
    assert.equal(r.after, "mining");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("strój rybaka: koszty istnieją, premie działają w łowieniu online i offline", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        const outfit = professionOutfits.fishing;
        const missing = [...outfit.tiers, ...Object.values(outfit.pieces).flatMap((piece) => piece.tiers)]
            .flatMap((entry) => Object.keys(entry.materials)).filter((id) => !items[id]);
        player.outfits = { fishing: 10 };
        player.outfitPieces = { fishing: { ring: 10, amulet: 10, talisman: 10 } };
        player.fishing.level = 100;
        startFishing();
        const bonus = [getWornOutfit(), getProfessionSkillBonus("fishing", "speedPercent"),
            Math.round(getProfessionSkillBonus("fishing", "treasureChanceBonus") * 10) / 10];
        for (let i = 0; i < 200; i += 1) completeFishingCycle(getFishingArea(player.fishing.activeAreaId));
        const before = player.fishing.statistics.totalFish;
        processOfflineFishingProgress(Date.now() - 3600000, Date.now());
        return { missing, bonus, online: before > 200, offline: player.fishing.statistics.totalFish > before };
    });
    assert.deepEqual(r.missing, []);
    assert.deepEqual(r.bonus, ["fishing", 10, 1.5]);
    assert.ok(r.online);
    assert.ok(r.offline);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("stroje prac w tle: działają bez zakładania, koszty istnieją, nie ma ich w panelu bohatera", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        const missing = Object.values(professionOutfits)
            .flatMap((o) => [...o.tiers, ...Object.values(o.pieces).flatMap((piece) => piece.tiers)])
            .flatMap((entry) => Object.keys(entry.materials)).filter((id) => !items[id]);
        const recipe = recipes.find((entry) => entry.craftingTimeSeconds >= 60);
        const before = getRecipeCraftingDurationMs(recipe);
        player.outfits = { alchemy: 10, cooking: 10, crafting: 10 };
        player.outfitPieces = { crafting: { ring: 10, amulet: 10, talisman: 10 } };
        const bonus = [getProfessionSkillBonus("alchemy", "extraPotionChancePercent"),
            getProfessionSkillBonus("cooking", "speedPercent"),
            getOutfitBonus("crafting", "speedPercent"), getOutfitBonus("crafting", "materialRefundChancePercent")];
        const faster = getRecipeCraftingDurationMs(recipe) < before;
        const wear = setOutfitWorn("alchemy", true);
        showScreen("screen-hero");
        showHeroTab("equipment");
        renderEquipmentSlots();
        const buttons = document.querySelectorAll("#equipment-outfit-bar button").length;
        showScreen("screen-crafting");
        setCraftingCategory("profession_outfit");
        setOutfitTab("crafting");
        return { missing, bonus, faster, wear, buttons,
            tabs: document.querySelectorAll("#crafting-list [data-outfit-tab]").length,
            text: document.querySelector("#crafting-list .outfit-card").textContent };
    });
    assert.deepEqual(r.missing, []);
    assert.deepEqual(r.bonus, [12, 5, 15, 22]);
    assert.ok(r.faster);
    assert.equal(r.wear, false);
    assert.equal(r.buttons, 0);
    assert.equal(r.tabs, 6);
    assert.match(r.text, /zwrot materiału \+12%/);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("stroje w kolejce wytwarzania: wspólna kolejka, anulowanie zwraca koszt, ukończenie daje EXP", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        const cost = professionOutfits.mining.tiers[0];
        const give = (c) => {
            player.gold += c.gold;
            Object.entries(c.materials).forEach(([id, q]) => addItemToInventory(id, q));
        };
        player.gold = 0;
        give(cost);
        const started = upgradeOutfit("mining");
        give(cost);
        const sameAgain = upgradeOutfit("mining");
        give(professionOutfits.alchemy.tiers[0]);
        const other = upgradeOutfit("alchemy");
        const queue = () => getCraftingQueue().map((job) => job.recipeId);
        const both = queue();
        cancelCraftingQueueJob(getCraftingQueue()[1].id);
        const cancelled = queue();
        currentCraftingCategory = "profession";
        const exp = () => player.crafting.level * 1000000 + player.crafting.exp;
        const before = exp();
        Object.assign(getCraftingQueue()[0], { cycleStartedAt: 1, cycleFinishesAt: Date.now() - 1000 });
        saveGame(); loadGame();
        updateCraftingJob();
        return { started, sameAgain, other, both, cancelled, tier: getOutfitTier("mining"),
            gained: exp() > before, left: queue() };
    });
    assert.deepEqual(r, { started: true, sameAgain: false, other: true, both: ["outfit_mining", "outfit_alchemy"],
        cancelled: ["outfit_mining"], tier: 1, gained: true, left: [] });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("stroje w kolejce: stoją za zwykłym przedmiotem, liczą się offline, stare szycie ze zapisu trafia do kolejki", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        const now = Date.now();
        player.outfitJob = { professionId: "mining", slot: null, level: 1, startedAt: now - 1000, finishesAt: now + 60000 };
        const migrated = getCraftingQueue().map((job) => [job.recipeId, job.reservedGoldCost]);
        const legacyGone = !player.outfitJob;
        const recipe = recipes.find((entry) => !isInstantCraftingRecipe(entry) && entry.category !== "materials");
        const job = createCraftingQueueJob(recipe, 1);
        getCraftingQueue().unshift(job);
        const names = getCraftingQueue().map((entry) => getCraftingJobRecipe(entry).name);
        render(); renderCrafting();
        const rows = [...document.querySelectorAll(".crafting-queue-item strong")].map((node) => node.textContent);
        const summary = processOfflineCraftingProgress(now, now + 24 * 3600000);
        return { migrated: migrated.length === 1 && migrated[0][1] === professionOutfits.mining.tiers[0].gold,
            legacyGone, name: names[1], rows, tier: getOutfitTier("mining"), left: getCraftingQueue().length,
            stat: summary.sections[0].stats.find((entry) => entry.label.startsWith("Gotowy strój"))?.value };
    });
    assert.equal(r.migrated, true);
    assert.equal(r.legacyGone, true);
    assert.match(r.name, /stopień 1/);
    assert.deepEqual(r.rows, [r.name]);
    assert.equal(r.tier, 1);
    assert.equal(r.left, 0);
    assert.equal(r.stat, r.name);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
