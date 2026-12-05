const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

/* 0.2.0: główna statystyka broni wybierana przy pierwszym ulepszeniu, potem zablokowana i dziedziczona. */
test("broń: wybrana główna statystyka trafia do wytworzonej broni i blokuje się po pierwszym wytworzeniu", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const recipe = recipes.forest_blade_recipe || craftingWeaponRecipes.find(x => x.id === "forest_blade_recipe");
        const next = craftingWeaponRecipes.find(x => x.id === "cave_sword_recipe");
        const before = getEquipmentUpgradeMainStat(items.forest_blade);
        const picked = setWeaponMainStatChoice("sword", "luck");
        const first = createCustomEquipmentItem("forest_blade");
        lockWeaponMainStat(items.forest_blade);
        const changeAfterLock = setWeaponMainStatChoice("sword", "strength");
        const second = createCustomEquipmentItem("cave_sword");
        return {
            before,
            picked,
            changeAfterLock,
            locked: isWeaponMainStatLocked("sword"),
            firstStats: Object.keys(items[first].upgradeStats),
            secondMain: Object.keys(items[second].upgradeStats)[0],
            otherLineStillDefault: getEquipmentUpgradeMainStat(items.old_bow ? items.simple_crossbow : items.forest_blade),
            hasRecipe: Boolean(recipe && next),
        };
    });
    assert.equal(r.hasRecipe, true);
    assert.equal(r.before, "strength");
    assert.equal(r.picked, true);
    assert.equal(r.changeAfterLock, false);
    assert.equal(r.locked, true);
    assert.equal(r.firstStats[0], "luck");
    assert.equal(r.firstStats.length, 3);
    assert.equal(new Set(r.firstStats).size, 3, "losowe statystyki nie powtarzają głównej");
    assert.equal(r.secondMain, "luck");
    assert.equal(r.otherLineStillDefault, "dexterity");
    await g.close();
});

test("broń: wybór główny statystyki widać w ekranie wytwarzania i zapisuje się w grze", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const html = getWeaponMainStatPickerHtml("bow", "dexterity");
        chooseWeaponMainStat("bow", "endurance");
        return { html, saved: player.weaponMainStats.bow, json: JSON.parse(JSON.stringify(player)).weaponMainStats.bow };
    });
    assert.match(r.html, /data-weapon-main-stat="bow"/);
    assert.equal(r.saved, "endurance");
    assert.equal(r.json, "endurance");
    await g.close();
});
