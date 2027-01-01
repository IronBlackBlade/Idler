const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

async function setup(g, activity) {
    return g.evaluate((activity) => {
        player.level = 100;
        player.gold = 1e9;
        const ids = Object.keys(dungeons);
        ids.forEach(id => addItemToInventory(dungeons[id].keyItemId, 2));
        ids.forEach(id => { ensureDungeonProgress(id); });
        if (activity === "mining") {
            const area = Object.keys(miningAreas || {})[0];
            player.mining.activeAreaId = area;
            startMining();
        } else if (activity === "combat") {
            startFight();
        }
        const before = getCurrentActivityTypeForSave();
        window.__dungeonIds = ids;
        window.confirmAuto = true;
        return { ids, before };
    }, activity);
}

test("loch: osobna aktywność w HUD, blokada innych lochów i polowania", async () => {
    const g = await openGame();
    const { ids } = await setup(g, "combat");
    const r = await g.evaluate(async (ids) => {
        const res = {};
        beginDungeonRun(ids[0], dungeons[ids[0]], ensureDungeonProgress(ids[0]));
        res.hud = getCurrentActivity().type;
        res.second = startDungeonRun(ids[1]);
        res.secondActive = ensureDungeonProgress(ids[1]).active;
        const loc = player.location;
        enterLocation(Object.keys(locations)[1]);
        res.locationUnchanged = player.location === loc;
        renderLocations();
        res.btnDisabled = document.querySelector("#locations-list .location-enter-btn").disabled;
        return res;
    }, ids);
    assert.equal(r.hud, "dungeon");
    assert.equal(r.second, false);
    assert.equal(r.secondActive, false);
    assert.equal(r.locationUnchanged, true);
    assert.equal(r.btnDisabled, true);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("loch: po ukończeniu i po śmierci wraca do poprzedniej aktywności", async () => {
    const g = await openGame();
    const { ids } = await setup(g, "combat");
    const r = await g.evaluate((ids) => {
        const res = {};
        const run = () => beginDungeonRun(ids[0], dungeons[ids[0]], ensureDungeonProgress(ids[0]));
        // ukończenie
        run();
        res.returnSaved = player.dungeonReturnActivity;
        completeDungeonRun(getActiveDungeonState());
        res.afterComplete = getCurrentActivity().type;
        res.dungeonOffAfterComplete = !isDungeonRunActive();
        // śmierć
        player.dungeonReturnActivity = null;
        addItemToInventory(dungeons[ids[0]].keyItemId, 2);
        run();
        res.returnSaved2 = player.dungeonReturnActivity;
        abandonDungeonRun("Bohater poległ.");
        res.dungeonOffAfterDeath = !isDungeonRunActive();
        res.hudAfterAbandon = getCurrentActivity().type;
        return res;
    }, ids);
    assert.equal(r.returnSaved, "combat");
    assert.equal(r.dungeonOffAfterComplete, true);
    assert.equal(r.afterComplete, "combat");
    assert.equal(r.returnSaved2, "combat");
    assert.equal(r.dungeonOffAfterDeath, true);
    assert.notEqual(r.hudAfterAbandon, "dungeon");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("loch: śmierć w lochu wraca do kopania po odrodzeniu", async () => {
    const g = await openGame();
    const { ids, before } = await setup(g, "mining");
    assert.equal(before, "mining");
    const r = await g.evaluate((ids) => {
        beginDungeonRun(ids[0], dungeons[ids[0]], ensureDungeonProgress(ids[0]));
        const saved = player.dungeonReturnActivity;
        player.hp = 0;
        startRespawnCooldown();
        return { saved, dungeonOff: !isDungeonRunActive() };
    }, ids);
    await g.skip(95000);
    await g.advance(3000);
    const after = await g.evaluate(() => ({ type: getCurrentActivityTypeForSave(), ret: player.dungeonReturnActivity }));
    assert.equal(r.saved, "mining");
    assert.equal(r.dungeonOff, true);
    assert.equal(after.type, "mining");
    assert.equal(after.ret, null);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});


test("loch: ilustracja aktywnego pomieszczenia zmienia się między pokojami", async () => {
    const g = await openGame();
    const result = await g.evaluate(() => {
        player.level = 100;
        player.gold = 1e9;
        const id = "goblinHideout";
        const dungeon = dungeons[id];
        addItemToInventory(dungeon.keyItemId, 2);
        const progress = ensureDungeonProgress(id);
        beginDungeonRun(id, dungeon, progress);

        const scene = document.querySelector("#enemy-card > .dng-active-room-scene");
        const first = {
            visible: Boolean(scene && !scene.hidden),
            src: scene?.querySelector("img")?.getAttribute("src"),
            name: scene?.querySelector(".dng-active-room-name")?.textContent,
            progress: scene?.querySelector(".dng-active-room-progress")?.textContent
        };

        const defeated = { ...enemy };
        handleDungeonEnemyDefeat(defeated);

        const nextScene = document.querySelector("#enemy-card > .dng-active-room-scene");
        const second = {
            visible: Boolean(nextScene && !nextScene.hidden),
            src: nextScene?.querySelector("img")?.getAttribute("src"),
            name: nextScene?.querySelector(".dng-active-room-name")?.textContent,
            progress: nextScene?.querySelector(".dng-active-room-progress")?.textContent
        };
        return { first, second, roomCount: dungeon.rooms.length };
    });

    assert.equal(result.first.visible, true);
    assert.equal(result.first.src, "assets/locations/dungeon_bandit_watchtower.webp");
    assert.equal(result.first.name, "Zewnętrzna Strażnica");
    assert.match(result.first.progress, /Pomieszczenie 1\/5/);
    assert.equal(result.second.visible, true);
    assert.equal(result.second.src, "assets/locations/dungeon_bandit_treasure_warehouse.webp");
    assert.equal(result.second.name, "Magazyn Łupów");
    assert.match(result.second.progress, /Pomieszczenie 2\/5/);
    assert.equal(result.roomCount, 5);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
