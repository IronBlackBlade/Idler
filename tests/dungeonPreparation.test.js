const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(async () => { await closeBrowser(); });

const SETUP = `(() => {
    player.level = 100; player.gold = 1e9;
    const id = Object.keys(dungeons)[0];
    addItemToInventory(dungeons[id].keyItemId, 2);
    ensureDungeonProgress(id);
    window.__id = id;
})()`;

test("loch: wejście otwiera przygotowanie bez pobierania klucza, opłaty i bez startu walki", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const id = window.__id, d = dungeons[id];
        const keys = getInventoryItemQuantity(d.keyItemId), gold = player.gold;
        const ok = enterDungeonPreparation(id);
        refreshCombatInterface();
        return {
            ok, prep: getDungeonPreparationId(), active: isDungeonRunActive(), fighting: isFighting,
            keysSame: getInventoryItemQuantity(d.keyItemId) === keys, goldSame: player.gold === gold,
            button: document.getElementById("fight-btn").textContent.trim(),
            title: document.getElementById("current-location-name")?.textContent || "",
            screenVisible: !document.getElementById("screen-combat").hidden && getComputedStyle(document.getElementById("screen-combat")).display !== "none",
            enemyName: document.getElementById("enemy-name").textContent, room: d.rooms[0].name
        };
    }, SETUP);
    assert.equal(r.ok, true);
    assert.ok(r.prep);
    assert.equal(r.active, false);
    assert.equal(r.fighting, false);
    assert.equal(r.keysSame, true);
    assert.equal(r.goldSame, true);
    assert.match(r.button, /ROZPOCZNIJ WYPRAWĘ/);
    assert.match(r.title, /Przygotowanie do wyprawy/);
    assert.equal(r.enemyName, r.room);
    await g.close();
});

test("loch: w przygotowaniu można wybrać miksturę i próg, a start walki pobiera klucz i opłatę", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const id = window.__id, d = dungeons[id];
        addItemToInventory("health_potion", 3);
        enterDungeonPreparation(id);
        const locked = isAutoHealingConfigurationLocked();
        setAutoHealingPotion("health_potion"); setAutoHealingThreshold(33);
        const chosen = [player.autoHealing.selectedPotionId, player.autoHealing.thresholdPercent];
        const keys = getInventoryItemQuantity(d.keyItemId), gold = player.gold, fee = getDungeonEntryFee(d);
        toggleFight();
        return {
            locked, chosen, active: isDungeonRunActive(), fighting: isFighting, prep: getDungeonPreparationId(),
            keyUsed: keys - getInventoryItemQuantity(d.keyItemId), goldUsed: gold - player.gold, fee,
            potionKept: player.autoHealing.selectedPotionId
        };
    }, SETUP);
    assert.equal(r.locked, false);
    assert.deepEqual(r.chosen, ["health_potion", 33]);
    assert.equal(r.active, true);
    assert.equal(r.fighting, true);
    assert.equal(r.prep, null);
    assert.equal(r.keyUsed, 1);
    assert.equal(r.goldUsed, r.fee);
    assert.equal(r.potionKept, "health_potion");
    await g.close();
});

test("loch: bez klucza nie da się wejść; polowanie i zmiana lokacji anulują przygotowanie", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const id = window.__id, d = dungeons[id];
        const out = {};
        removeItemFromInventory(d.keyItemId, getInventoryItemQuantity(d.keyItemId));
        out.noKey = enterDungeonPreparation(id); out.noKeyPrep = getDungeonPreparationId();
        addItemToInventory(d.keyItemId, 1);
        enterDungeonPreparation(id); out.prepared = getDungeonPreparationId();
        enterLocation("forest"); out.afterLocation = getDungeonPreparationId();
        enterDungeonPreparation(id);
        startFight(); out.afterHunt = getDungeonPreparationId(); out.huntFighting = isFighting;
        out.keys = getInventoryItemQuantity(d.keyItemId);
        return out;
    }, SETUP);
    assert.equal(r.noKey, false);
    assert.equal(r.noKeyPrep, null);
    assert.ok(r.prepared);
    assert.equal(r.afterLocation, null);
    assert.equal(r.afterHunt, null);
    assert.equal(r.huntFighting, true);
    assert.equal(r.keys, 1, "klucz nie został pobrany");
    await g.close();
});

test("loch: przygotowanie przeżywa zapis/wczytanie, a aktywna wyprawa je czyści", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const id = window.__id;
        enterDungeonPreparation(id);
        saveGame(); loadGame();
        const afterLoad = getDungeonPreparationId();
        startDungeonRun(id);
        return { afterLoad, afterStart: getDungeonPreparationId(), saved: player.dungeonPreparationId };
    }, SETUP);
    assert.ok(r.afterLoad);
    assert.equal(r.afterStart, null);
    assert.ok(!r.saved);
    await g.close();
});

test("loch: wejście nie przerywa aktywności; przerywa ją dopiero potwierdzony start wyprawy", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(async (code) => {
        eval(code);
        const id = window.__id;
        const wait = () => new Promise(res => setTimeout(res, 50));
        let asked = [];
        let answer = false;
        window.showGameConfirm = (message) => { asked.push(message); return Promise.resolve(answer); };
        enterLocation("forest"); startFight();
        enterDungeonPreparation(id);
        refreshCombatInterface();
        const out = {
            askedOnEnter: asked.length, fightingInPrep: isFighting, prep: getDungeonPreparationId(),
            button: document.getElementById("fight-btn").textContent.trim()
        };
        toggleFight(); await wait();
        out.afterCancel = [isFighting, isDungeonRunActive(), getDungeonPreparationId() === id];
        out.message = asked[0];
        answer = true;
        toggleFight(); await wait();
        out.afterStart = [isDungeonRunActive(), getDungeonPreparationId(), player.dungeonReturnActivity];
        return out;
    }, SETUP);
    assert.equal(r.askedOnEnter, 0);
    assert.equal(r.fightingInPrep, true);
    assert.ok(r.prep);
    assert.match(r.button, /ROZPOCZNIJ WYPRAWĘ/);
    assert.deepEqual(r.afterCancel, [true, false, true]);
    assert.match(r.message, /przerwie aktualną aktywność \(polowanie\)/);
    assert.deepEqual(r.afterStart, [true, null, "combat"]);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("loch: kopanie trwa w przygotowaniu i kończy się dopiero przy starcie", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(async (code) => {
        eval(code);
        const id = window.__id;
        window.showGameConfirm = () => Promise.resolve(true);
        startMining();
        enterDungeonPreparation(id);
        const out = { miningInPrep: player.mining.isMining };
        toggleFight();
        await new Promise(res => setTimeout(res, 50));
        out.after = [player.mining.isMining, isDungeonRunActive(), player.dungeonReturnActivity];
        return out;
    }, SETUP);
    assert.equal(r.miningInPrep, true);
    assert.deepEqual(r.after, [false, true, "mining"]);
    await g.close();
});

test("loch: karta lochu ma przycisk „Wejdź do lochu” zamiast od razu rozpoczynać wyprawę", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const id = window.__id;
        renderDungeons();
        const first = document.querySelector("#dungeons-list .dng-button")?.outerHTML || "";
        enterDungeonPreparation(id); renderDungeons();
        const second = document.querySelector("#dungeons-list .dng-button")?.textContent || "";
        return { first, second };
    }, SETUP);
    assert.match(r.first, /enterDungeonPreparation/);
    assert.match(r.first, /Wejdź do lochu/);
    assert.match(r.second, /Wróć do przygotowań/);
    await g.close();
});
