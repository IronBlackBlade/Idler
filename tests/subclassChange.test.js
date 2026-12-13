const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("podklasa: pierwsza zmiana darmowa i zwraca punkty oraz złoto, kolejne płatne i zwracają tylko punkty", async () => {
    const g = await openGame();
    const r = await g.evaluate(async () => {
        const out = {};
        window.showGameConfirm = () => Promise.resolve(true);
        player.level = 60;
        player.gold = 1000000;
        player.classId = Object.keys(characterClasses)[0];
        const subs = getClassSubclasses(player.classId);
        player.subclassId = subs[0].id;
        player.subclassChangeCount = 0;
        player.skills = { x: 3 };
        player.skillPoints = 2;
        player.skillGoldSpent = 40000;
        window.getSpentSkillPoints = () => (Object.keys(player.skills).length ? 5 : 0);
        out.cost1 = getSubclassChangeCost();
        chooseCharacterSubclass(subs[1].id);
        await new Promise(r => setTimeout(r, 50));
        out.after1 = { gold: player.gold, points: player.skillPoints, sub: player.subclassId, count: player.subclassChangeCount, spent: player.skillGoldSpent };
        out.cost2 = getSubclassChangeCost();
        player.skills = { x: 3 };
        player.skillGoldSpent = 40000;
        chooseCharacterSubclass(subs[0].id);
        await new Promise(r => setTimeout(r, 50));
        out.after2 = { gold: player.gold, points: player.skillPoints, sub: player.subclassId, count: player.subclassChangeCount };
        return out;
    });
    assert.equal(r.cost1, 0);
    assert.equal(r.after1.gold, 1040000);
    assert.equal(r.after1.points, 7);
    assert.equal(r.after1.count, 1);
    assert.equal(r.cost2, 200000 + 1000 * 60);
    assert.equal(r.after2.gold, 1040000 - 260000);
    assert.equal(r.after2.points, 12);
    assert.equal(r.after2.count, 2);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
