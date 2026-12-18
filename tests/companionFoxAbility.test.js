const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(async () => { await closeBrowser(); });


test("Lis: stopnie zdolności 1/5/10 i próg tropu", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => [1, 4, 5, 9, 10].map(l => getCompanionAbilityTier("fox", l).trailNeeded));
    assert.deepEqual(r, [40, 40, 32, 32, 25]);
    await g.close();
});

test("Lis: skrytka po 40 zabójstwach daje przedmiot i 3x złota, trop zeruje się", async () => {
    const g = await openGame({ seed: 1 });
    const res = await g.evaluate(() => {
        const state = getCompanionState();
        state.owned.fox = createOwnedEntry(); state.activeId = "fox";
        player.companionAbilities = { fox: { trail: 0 } }; player.gold = 0; player.inventory = [];
        const enemyData = () => ({ id: "g", gold: 10, encounterType: "normal", loot: [{ item: Object.keys(items)[0], chance: 50 }] });
        let caches = 0;
        for (let i = 0; i < 39; i++) { caches += onFoxTrailKill(enemyData(), false).caches; }
        const before = { caches, trail: getFoxTrail(), gold: player.gold };
        caches += onFoxTrailKill(enemyData(), false).caches;
        return { before, caches, trail: getFoxTrail(), gold: player.gold, inv: player.inventory.length };
    });
    assert.deepEqual(res.before, { caches: 0, trail: 39, gold: 0 });
    assert.equal(res.caches, 1);
    assert.equal(res.trail, 0);
    assert.equal(res.gold, 30);
    assert.equal(res.inv, 1);
    await g.close();
});

test("Lis: złoty potwór +5, boss 0, nieaktywny Lis nic nie zbiera", async () => {
    const g = await openGame({ seed: 1 });
    const res = await g.evaluate(() => {
        const state = getCompanionState();
        state.owned.fox = createOwnedEntry(); state.activeId = "fox";
        player.companionAbilities = { fox: { trail: 0 } };
        const e = type => ({ id: "g", gold: 1, encounterType: type, loot: [] });
        onFoxTrailKill(e("rare"), false);
        const gold = getFoxTrail();
        onFoxTrailKill(e("boss"), true);
        onFoxTrailKill(e("dungeon_boss"), false);
        const afterBoss = getFoxTrail();
        onFoxTrailKill(e("dungeon"), false);
        const dungeon = getFoxTrail();
        state.activeId = null;
        onFoxTrailKill(e("normal"), false);
        return { gold, afterBoss, dungeon, inactive: getFoxTrail() };
    });
    assert.deepEqual(res, { gold: 5, afterBoss: 5, dungeon: 6, inactive: 6 });
    await g.close();
});

test("Lis poz. 10: próg 25, Dobry nastrój skraca go o 25%", async () => {
    const g = await openGame({ seed: 1 });
    const res = await g.evaluate(() => {
        const state = getCompanionState();
        state.owned.fox = createOwnedEntry(); state.owned.fox.level = 10; state.activeId = "fox";
        const tier = getActiveFoxAbility().tier;
        const noMood = getFoxTrailNeeded(tier, getFoxCurrentMoodShare());
        state.owned.fox.moodMs = 3600000;
        return { noMood, mood: getFoxTrailNeeded(tier, getFoxCurrentMoodShare()), second: tier.secondItemChance };
    });
    assert.deepEqual(res, { noMood: 25, mood: 19, second: 25 });
    await g.close();
});

test("Lis: offline dolicza zapisany trop, wydaje skrytki i zachowuje resztę", async () => {
    const g = await openGame({ seed: 1 });
    const res = await g.evaluate(() => {
        const state = getCompanionState();
        state.owned.fox = createOwnedEntry(); state.activeId = "fox";
        player.companionAbilities = { fox: { trail: 10 } }; player.gold = 0; player.inventory = [];
        const enemy = { id: "g", gold: 10, encounterType: "normal", loot: [{ item: Object.keys(items)[0], chance: 50 }] };
        const boss = { id: "b", gold: 99, encounterType: "boss", loot: [] };
        const report = applyFoxTrailOffline([{ enemy, quantity: 100 }, { enemy: boss, quantity: 1 }], 3600000);
        return { caches: report.caches, trail: getFoxTrail(), gold: player.gold };
    });
    // 10 + 100 = 110 -> 2 skrytki po 40, reszta 30
    assert.deepEqual(res, { caches: 2, trail: 30, gold: 60 });
    await g.close();
});

test("Lis: trop zapisuje się w save i przeżywa wczytanie", async () => {
    const g = await openGame({ seed: 1 });
    const res = await g.evaluate(() => {
        const state = getCompanionState();
        state.owned.fox = createOwnedEntry(); state.activeId = "fox";
        setFoxTrail(17);
        saveGame(); player.companionAbilities = {}; loadGame();
        return getFoxTrail();
    });
    assert.equal(res, 17);
    await g.close();
});

test("Lis: karta towarzysza pokazuje zdolność i pasek tropu", async () => {
    const g = await openGame({ seed: 1 });
    const res = await g.evaluate(() => {
        const state = getCompanionState();
        state.owned.fox = createOwnedEntry(); state.activeId = "fox";
        setFoxTrail(7);
        showScreen("screen-companions"); companionDetailOpenIds.add("fox"); renderCompanionsScreen();
        const t = document.querySelector(".companion-ability")?.textContent || "";
        return { t, bar: document.querySelector(".companion-exp[data-fox-trail] .companion-exp-text")?.textContent };
    });
    assert.match(res.t, /Tropiciel skarbów/);
    assert.match(res.t, /Warunek/);
    assert.equal(res.bar, "Trop: 7 / 40");
    await g.close();
});

test("Lis: zabicie przez rollLoot (lokacja i loch) dodaje trop, boss lochu nie", async () => {
    const g = await openGame({ seed: 1 });
    const res = await g.evaluate(() => {
        const state = getCompanionState();
        state.owned.fox = createOwnedEntry(); state.activeId = "fox";
        setFoxTrail(0);
        const mk = type => ({ id: "g", name: "x", gold: 1, encounterType: type, loot: [] });
        rollLoot(mk("normal"));
        rollLoot(mk("dungeon"));
        rollLoot(mk("dungeon_boss"));
        return getFoxTrail();
    });
    assert.equal(res, 2);
    await g.close();
});

test("Lis: skrytka w lochu offline daje też złoto (pokój ma pole gold)", async () => {
    const g = await openGame({ seed: 1 });
    const res = await g.evaluate(() => {
        const state = getCompanionState();
        state.owned.fox = createOwnedEntry(); state.activeId = "fox";
        player.inventory = []; player.gold = 0; player.exp = 0;
        const need = getCompanionAbilityTier("fox", getCompanionProgress(state.owned.fox).level).trailNeeded;
        player.companionAbilities = { fox: { trail: need - 1 } };
        const room = { id: "test_room", name: "Test", gold: 100, exp: 1, loot: [{ item: Object.keys(items)[0], chance: 50 }] };
        const reward = grantOfflineDungeonRoomReward(room);
        return { reward, gold: player.gold };
    });
    assert.equal(res.reward.gold, 100);
    assert.ok(res.gold > 100, JSON.stringify(res));
    await g.close();
});
