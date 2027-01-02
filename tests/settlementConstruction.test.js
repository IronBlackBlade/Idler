const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

const rich = () => {
    player.gold = 1e7;
    ["town_hall", "mining_guild"].forEach((id) => getSettlementBuildingUpgradeCost(id).materials
        .forEach((m) => addItemToInventory(m.itemId, 500)));
};

test("osada: czas budowy od 1 do 48 godzin rośnie z poziomem", async () => {
    const g = await openGame();
    const hours = await g.evaluate(() => Array.from({ length: 10 }, (_, i) => getSettlementBuildDurationMs(i + 1) / 3600000));
    assert.equal(hours[0], 1);
    assert.equal(hours[9], 48);
    hours.slice(1).forEach((h, i) => assert.ok(h > hours[i]));
    await g.close();
});

test("osada: budowa trwa, blokuje budowniczego, daje poziom po czasie i da się ją anulować", async () => {
    const g = await openGame();
    await g.evaluate(rich);
    const start = await g.evaluate(() => {
        const first = upgradeSettlementBuilding("town_hall");
        showScreen("screen-settlement");
        renderSettlementScreen();
        return {
            ok: first.ok,
            level: getSettlementBuildingLevel("town_hall"),
            second: upgradeSettlementBuilding("mining_guild").ok,
            card: Boolean(document.querySelector(".settlement-construction"))
        };
    });
    assert.deepEqual(start, { ok: true, level: 1, second: false, card: true });

    await g.skip(2 * 3600 * 1000);
    await g.advance(2000);
    const done = await g.evaluate(() => ({
        level: getSettlementBuildingLevel("town_hall"),
        job: getSettlementConstruction(),
        card: Boolean(document.querySelector(".settlement-construction"))
    }));
    assert.deepEqual(done, { level: 2, job: null, card: false });

    const cancel = await g.evaluate(() => {
        const gold = player.gold;
        const stone = getInventoryItemQuantity("stone");
        upgradeSettlementBuilding("town_hall");
        cancelSettlementConstruction();
        return {
            gold: player.gold - gold,
            stone: getInventoryItemQuantity("stone") - stone,
            job: getSettlementConstruction(),
            level: getSettlementBuildingLevel("town_hall")
        };
    });
    assert.deepEqual(cancel, { gold: 0, stone: 0, job: null, level: 2 });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("osada: znacznik w menu tylko gdy budowniczy jest wolny i stać na budowę", async () => {
    const g = await openGame();
    const marked = () => g.evaluate(() => {
        updateSettlementMenuBadge();
        return document.querySelector('[data-menu-section="settlement"]').classList.contains("has-free-builder");
    });
    assert.equal(await marked(), false);
    await g.evaluate(rich);
    assert.equal(await marked(), true);
    await g.evaluate(() => upgradeSettlementBuilding("town_hall"));
    assert.equal(await marked(), false);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("osada: na telefonie kliknięcie w menu zamyka je i pokazuje osadę", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    await g.page.click(".mobile-topbar-menu");
    await g.page.click('[data-menu-section="settlement"]');
    assert.equal(await g.evaluate(() => document.body.classList.contains("mobile-menu-open")), false);
    assert.equal(await g.page.locator("#screen-settlement").isVisible(), true);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
