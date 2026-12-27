const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

const goalText = (g) =>
    g.evaluate(() => {
        renderNextGoal();
        const el = document.getElementById("next-goal");
        return { hidden: el.hidden, type: el.dataset.goalType, text: el.textContent };
    });

test("HUD pokazuje następny cel dla świeżej postaci (klucz do pierwszego lochu)", async () => {
    const g = await openGame();
    const r = await goalText(g);
    assert.equal(r.hidden, false);
    assert.equal(r.type, "dungeonKey");
    assert.match(r.text, /Następny cel/);
    assert.match(r.text, /Kryjówka Rabusiów z Arven/);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("po ukończeniu pierwszego lochu cel to odblokowanie Jaskini z paskiem postępu", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.dungeons = player.dungeons || {};
        player.dungeons.goblinHideout = Object.assign(createDungeonProgress(), { completed: true });
        renderNextGoal();
        const el = document.getElementById("next-goal");
        return { type: el.dataset.goalType, text: el.textContent, bar: !!el.querySelector(".next-goal-progress-fill") };
    });
    assert.equal(r.type, "nextLocation");
    assert.match(r.text, /Kamienne Pogranicze/);
    assert.equal(r.bar, true);
    await g.close();
});

test("poziom 10 bez klasy: cel to wybór klasy, a kliknięcie otwiera zakładkę atrybutów", async () => {
    const g = await openGame();
    await g.evaluate(() => {
        player.level = 10;
    });
    const r = await goalText(g);
    assert.equal(r.type, "class");
    await g.page.click("#next-goal");
    const tab = await g.evaluate(() => ({
        heroVisible: getComputedStyle(document.getElementById("screen-hero")).display !== "none",
        active: document.querySelector(".hero-tab-button.active")?.dataset.heroTab
    }));
    assert.equal(tab.heroVisible, true);
    assert.equal(tab.active, "attributes");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("kliknięcie celu lokacji otwiera ekran lokacji", async () => {
    const g = await openGame();
    await g.page.click("#next-goal");
    const visible = await g.evaluate(() => getComputedStyle(document.getElementById("screen-hunting")).display !== "none");
    assert.equal(visible, true);
    await g.close();
});

test("klucz do lochu w ekwipunku: cel to wejście do lochu", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.level = 12;
        player.classId = Object.keys(characterClasses)[0];
        addItemToInventory("goblin_hideout_key", 1);
        renderNextGoal();
        return document.getElementById("next-goal").dataset.goalType;
    });
    assert.equal(r, "dungeon");
    await g.close();
});

test("zestaw: po zdobyciu części pojawia się cel kompletowania (gdy brak ważniejszych)", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.level = 200;
        player.classId = Object.keys(characterClasses)[0];
        player.subclassId = Object.keys(characterSubclasses).find((id) => characterSubclasses[id].classId === player.classId);
        player.attributePoints = 0;
        player.skillPoints = 0;
        player.location = "stormySkies";
        Object.keys(dungeons).forEach((id) => {
            player.dungeons = player.dungeons || {};
            player.dungeons[id] = Object.assign(createDungeonProgress(), { completed: true });
        });
        addItemToInventory(equipmentSetDefinitions[0].itemIds[0], 1);
        renderNextGoal();
        const el = document.getElementById("next-goal");
        return { type: el.dataset.goalType, text: el.textContent };
    });
    assert.equal(r.type, "set");
    assert.match(r.text, /1 \/ 6/);
    await g.close();
});
