const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(async () => { await closeBrowser(); });

test("offline: boss jest liczony wyłącznie w puli EXP bossowego towarzysza", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => {
        const state = getCompanionState();
        state.owned.fox = createOwnedEntry();
        state.activeId = "fox";
        beginOfflineCompanionStats();
        const counts = getOfflineCompanionKillStats(11, 1);
        recordOfflineCompanionStats(counts);
        const rows = applyCompanionOfflineProgress(0);
        return {
            counts,
            gainedExp: rows.find(row => row.label === "EXP więzi towarzysza")?.value || 0,
            expectedExp: 10 * COMPANION_RULES.killExp + COMPANION_RULES.bossKillExp
        };
    });
    assert.deepEqual(result.counts, { kills: 10, bossKills: 1 });
    assert.equal(result.gainedExp, result.expectedExp);
    await game.close();
});

test("Lis offline: złoty przeciwnik daje 5 tropów, zwykły 1", async () => {
    const game = await openGame({ seed: 1 });
    const result = await game.evaluate(() => {
        const state = getCompanionState();
        state.owned.fox = createOwnedEntry();
        state.activeId = "fox";
        player.companionAbilities = { fox: { trail: 0 } };
        player.inventory = [];
        player.gold = 0;
        const rare = { id: "golden", gold: 0, encounterType: "rare", loot: [] };
        const normal = { id: "normal", gold: 0, encounterType: "normal", loot: [] };
        const report = applyFoxTrailOffline([
            { enemy: rare, quantity: 6 },
            { enemy: normal, quantity: 10 }
        ], 60 * 60 * 1000);
        return { caches: report.caches, trail: getFoxTrail() };
    });
    assert.deepEqual(result, { caches: 1, trail: 0 });
    await game.close();
});

test("Lis offline: limit skrytek nie usuwa nadmiarowego tropu", async () => {
    const game = await openGame({ seed: 1 });
    const result = await game.evaluate(() => {
        const state = getCompanionState();
        state.owned.fox = createOwnedEntry();
        state.activeId = "fox";
        player.companionAbilities = { fox: { trail: 40 * 5001 } };
        player.inventory = [];
        player.gold = 0;
        const normal = { id: "normal", gold: 0, encounterType: "normal", loot: [] };
        const firstReport = applyFoxTrailOffline([{ enemy: normal, quantity: 1 }], 60 * 60 * 1000);
        const firstCaches = firstReport.caches;
        const trailAfterFirst = getFoxTrail();
        const secondReport = applyFoxTrailOffline([{ enemy: normal, quantity: 1 }], 60 * 60 * 1000);
        return {
            firstCaches,
            trailAfterFirst,
            nextBatchCaches: secondReport.caches - firstCaches,
            finalTrail: getFoxTrail()
        };
    });
    assert.deepEqual(result, { firstCaches: 5000, trailAfterFirst: 41, nextBatchCaches: 1, finalTrail: 2 });
    await game.close();
});

test("Orzeł offline: liczy normalnych, złotych i zwykłych wrogów lochu, pomija strong, elite i bossów", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => {
        const state = getCompanionState();
        state.owned.eagle = createOwnedEntry();
        state.activeId = "eagle";
        player.companionAbilities = { eagle: { killCount: 0, ready: false, readyDamagePercent: 0 } };
        applyEagleScoutOfflineKills([
            { enemy: { encounterType: "strong" }, quantity: 5 },
            { enemy: { encounterType: "elite" }, quantity: 4 },
            { enemy: { encounterType: "boss" }, quantity: 2 },
            { enemy: { encounterType: "rare" }, quantity: 2 },
            { enemy: { encounterType: "dungeon" }, quantity: 3 },
            { enemy: { encounterType: "normal" }, quantity: 1 }
        ]);
        return getEagleScoutState().killCount;
    });
    assert.equal(result, 6);
    await game.close();
});

test("Orzeł offline: po osiągnięciu progu zwiad pozostaje gotowy dla następnego zwykłego celu", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => {
        const state = getCompanionState();
        state.owned.eagle = createOwnedEntry();
        state.activeId = "eagle";
        player.companionAbilities = { eagle: { killCount: 49, ready: false, readyDamagePercent: 0 } };
        applyEagleScoutOfflineKills([
            { enemy: { encounterType: "normal" }, quantity: 3 },
            { enemy: { encounterType: "boss" }, quantity: 2 }
        ]);
        const scout = getEagleScoutState();
        const readyAfterBatch = scout.ready;
        const target = { encounterType: "normal", hp: 100, maxHp: 100 };
        const marked = applyEagleScoutMark(target);
        return { killCount: scout.killCount, readyAfterBatch, marked, bonus: target.eagleScoutBonusPercent };
    });
    assert.deepEqual(result, { killCount: 50, readyAfterBatch: true, marked: true, bonus: 10 });
    await game.close();
});

test("Sowa: aktywne procesy czasowe przyspieszają przepowiednię", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => {
        const state = getCompanionState();
        state.owned.owl = createOwnedEntry();
        state.activeId = "owl";

        player.alchemy = { isCrafting: true, activeRecipeId: "healing_potion" };
        const alchemy = isOwlActivityActive(null);
        player.alchemy = { isCrafting: false, activeRecipeId: null };

        player.crafting = { queue: [{}] };
        const crafting = isOwlActivityActive(null);
        player.crafting = { queue: [] };

        player.cooking = { queue: [{}] };
        const cooking = isOwlActivityActive(null);
        player.cooking = { queue: [] };

        player.tavern = { activeJob: { finishesAt: Date.now() + 60000 } };
        const tavern = isOwlActivityActive(null);
        player.tavern = { activeJob: null };

        player.garden = { plots: [{ seedItemId: "seed", nextHarvestAt: Date.now() + 60000 }] };
        const garden = isOwlActivityActive(null);
        player.garden = { plots: [{ seedItemId: "seed", nextHarvestAt: Date.now() - 1, offlineNotified: true }] };
        const finishedGarden = isOwlActivityActive(null);
        player.garden = { plots: [] };

        const inactive = isOwlActivityActive(null);
        return { alchemy, crafting, cooking, tavern, garden, finishedGarden, inactive };
    });
    assert.deepEqual(result, {
        alchemy: true,
        crafting: true,
        cooking: true,
        tavern: true,
        garden: true,
        finishedGarden: false,
        inactive: false
    });
    await game.close();
});

test("Sowa: po uśpieniu karty rozlicza cały czas, bez limitu 60 sekund", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => {
        const realNow = Date.now;
        const fixedNow = realNow();
        try {
            Date.now = () => fixedNow;
            const state = getCompanionState();
            state.owned.owl = createOwnedEntry();
            state.activeId = "owl";
            player.alchemy = { isCrafting: true, activeRecipeId: "healing_potion" };
            const owl = getOwlProphecyState();
            owl.progressMs = 0;
            owl.lastUpdatedAt = fixedNow - 120000;
            tickOwlProphecy();
        } finally {
            Date.now = realNow;
        }
        return getOwlProphecyState().progressMs;
    });
    assert.equal(result, 180000);
    await game.close();
});

test("Sowa offline: aktywność poboczna jest zapamiętana przed rozliczeniem kolejki", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => {
        const state = getCompanionState();
        state.owned.owl = createOwnedEntry();
        state.activeId = "owl";
        const owl = getOwlProphecyState();
        owl.progressMs = 0;

        // Alchemia była aktywna na początku nieobecności, ale kończy się
        // przed końcowym rozliczeniem przepowiedni. Snapshot musi zachować ten fakt.
        player.alchemy = { isCrafting: true, activeRecipeId: "healing_potion" };
        const activityAtLogout = isOwlActivityActive(null);
        player.alchemy = { isCrafting: false, activeRecipeId: null };
        applyCompanionOfflineProgress(2 * 60 * 60 * 1000, null, activityAtLogout);
        return getOwlProphecyState().progressMs;
    });
    assert.equal(result, 3 * 60 * 60 * 1000);
    await game.close();
});

test("Sowa: rozliczenie nadrabia ponad 100 zaległych przepowiedni w jednym przebiegu", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => {
        const state = getCompanionState();
        state.owned.owl = createOwnedEntry();
        state.activeId = "owl";
        const originalRandom = Math.random;
        Math.random = () => 0;
        const completed = advanceOwlProphecy(404 * 60 * 60 * 1000, false);
        Math.random = originalRandom;
        return { completed, progress: getOwlProphecyState().progressMs };
    });
    assert.deepEqual(result, { completed: 101, progress: 0 });
    await game.close();
});
