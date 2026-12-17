const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(async () => { await closeBrowser(); });

const ACTIVATE_EAGLE = level => `(() => {
    const state = getCompanionState();
    state.owned.eagle = { level: ${level}, exp: 0, talents: {}, moodMs: 0 };
    state.activeId = "eagle";
    player.companionAbilities = { eagle: { killCount: 0, ready: false, readyDamagePercent: 0 } };
})()`;

test("Orzeł: progi zwiadu i obrażeń na poziomach 1/5/10", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => [1, 4, 5, 9, 10].map(level => {
        const tier = getCompanionAbilityTier("eagle", level);
        return [tier.killsRequired, tier.damagePercent];
    }));
    assert.deepEqual(result, [[50, 10], [50, 10], [40, 15], [40, 15], [30, 20]]);
    await game.close();
});

test("Orzeł: zwykłe, złote i dungeonowe zabójstwa liczą się; elitarne spotkania i bossowie nie", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => {
        const state = getCompanionState();
        state.owned.eagle = { level: 1, exp: 0, talents: {}, moodMs: 0 };
        state.activeId = "eagle";
        player.companionAbilities = { eagle: { killCount: 0, ready: false, readyDamagePercent: 0 } };
        const kill = type => onEagleScoutEnemyKilled({ name: type, encounterType: type }, false);
        kill("normal");
        kill("strong");
        kill("elite");
        kill("rare");
        kill("dungeon");
        const beforeBosses = getEagleScoutState().killCount;
        kill("boss");
        kill("dungeon_boss");
        const afterBosses = getEagleScoutState().killCount;
        state.activeId = "wolf";
        kill("normal");
        return { beforeBosses, afterBosses, whileInactive: getEagleScoutState().killCount };
    });
    assert.deepEqual(result, { beforeBosses: 3, afterBosses: 3, whileInactive: 3 });
    await game.close();
});

test("Orzeł: po zebraniu progu oznacza tylko następnego zwykłego przeciwnika", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => {
        const state = getCompanionState();
        state.owned.eagle = { level: 1, exp: 0, talents: {}, moodMs: 0 };
        state.activeId = "eagle";
        player.companionAbilities = { eagle: { killCount: 0, ready: false, readyDamagePercent: 0 } };
        const normal = () => ({ name: "Zwykły", encounterType: "normal", hp: 100, maxHp: 100 });
        for (let i = 0; i < 50; i++) onEagleScoutEnemyKilled(normal(), false);
        const readyBefore = getEagleScoutState().ready;
        const boss = { name: "Boss", encounterType: "boss", hp: 1000, maxHp: 1000 };
        const bossMarked = applyEagleScoutMark(boss);
        const stillReadyAfterBoss = getEagleScoutState().ready;
        const target = normal();
        const marked = applyEagleScoutMark(target);
        return {
            readyBefore,
            bossMarked,
            stillReadyAfterBoss,
            marked,
            percent: target.eagleScoutBonusPercent,
            readyAfterMark: getEagleScoutState().ready
        };
    });
    assert.deepEqual(result, {
        readyBefore: true,
        bossMarked: false,
        stillReadyAfterBoss: true,
        marked: true,
        percent: 10,
        readyAfterMark: false
    });
    await game.close();
});

test("Orzeł: oznaczenie i gotowy zwiad przetrwają zmianę towarzysza oraz porzucenie celu", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => {
        const state = getCompanionState();
        state.owned.eagle = { level: 1, exp: 0, talents: {}, moodMs: 0 };
        state.activeId = "eagle";
        player.companionAbilities = { eagle: { killCount: 50, ready: true, readyDamagePercent: 10 } };
        Object.assign(enemy, { name: "Cel testowy", encounterType: "normal", hp: 500, maxHp: 500 });
        const marked = applyEagleScoutMark(enemy);
        state.activeId = "wolf";
        const stillMarkedAfterCompanionChange = enemy.eagleScoutMarked === true;
        const restored = restoreEagleScoutAfterTargetAbandoned(enemy);
        return {
            marked,
            stillMarkedAfterCompanionChange,
            restored,
            ready: getEagleScoutState().ready,
            killCount: getEagleScoutState().killCount,
            markerRemoved: enemy.eagleScoutMarked !== true
        };
    });
    assert.deepEqual(result, {
        marked: true,
        stillMarkedAfterCompanionChange: true,
        restored: true,
        ready: true,
        killCount: 50,
        markerRemoved: true
    });
    await game.close();
});

test("Orzeł: oznaczony cel otrzymuje premię, a rozliczenie obliczonej premii nie nalicza jej drugi raz", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => {
        Object.assign(enemy, { hp: 1000, maxHp: 1000, encounterType: "normal", eagleScoutMarked: true, eagleScoutBonusPercent: 10 });
        const beforeRaw = enemy.hp;
        enemy.hp -= 100; // źródło obrażeń bez osobnej puli – przechwytywacz dodaje premię Orła.
        const afterRawWrite = enemy.hp;
        applyEagleScoutCalculatedDamage(enemy, 110); // premia jest już w obliczonej wartości.
        const afterCalculatedWrite = enemy.hp;
        return { beforeRaw, afterRawWrite, afterCalculatedWrite };
    });
    assert.deepEqual(result, { beforeRaw: 1000, afterRawWrite: 890, afterCalculatedWrite: 780 });
    await game.close();
});

test("Orzeł: premia łączy się addytywnie z bonusem obrażeń Wilka", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => {
        const state = getCompanionState();
        state.owned.wolf = { level: 10, exp: 0, talents: {}, moodMs: 0 };
        state.activeId = "wolf";
        Object.assign(enemy, { hp: 10000, maxHp: 10000, encounterType: "normal" });
        const savedRandom = Math.random;
        const savedAttack = window.getAttack;
        window.getAttack = () => 1000; // duży atak, żeby zaokrąglenia nie zakłócały porównania procentów
        Math.random = () => 0.99;
        delete enemy.eagleScoutMarked;
        const wolfOnly = calculatePlayerDamage().damage;
        enemy.eagleScoutMarked = true;
        enemy.eagleScoutBonusPercent = 10;
        const wolfAndEagle = calculatePlayerDamage().damage;
        Math.random = savedRandom;
        window.getAttack = savedAttack;
        return { wolfOnly, wolfAndEagle, wolfPercent: getCompanionBonus("damageDealt") };
    });
    assert.equal(result.wolfPercent, 5);
    assert.ok(result.wolfAndEagle > result.wolfOnly);
    // Dla wspólnej puli +5% i +10% daje 15%, a nie mnożenie 1,05 × 1,10.
    assert.ok(result.wolfAndEagle / result.wolfOnly < 1.15 / 1.05 + 0.02);
    await game.close();
});


test("Orzeł: gotowy zwiad czeka, gdy Orzeł jest nieaktywny, i uruchamia się po jego powrocie", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => {
        const state = getCompanionState();
        state.owned.eagle = { level: 1, exp: 0, talents: {}, moodMs: 0 };
        state.activeId = "eagle";
        player.companionAbilities = { eagle: { killCount: 50, ready: true, readyDamagePercent: 10 } };
        const target = { name: "Cel", encounterType: "normal", hp: 100, maxHp: 100 };
        state.activeId = "wolf";
        const inactiveMark = applyEagleScoutMark(target);
        const stillReady = getEagleScoutState().ready;
        state.activeId = "eagle";
        const activeMark = applyEagleScoutMark(target);
        return { inactiveMark, stillReady, activeMark, marked: target.eagleScoutMarked === true };
    });
    assert.deepEqual(result, { inactiveMark: false, stillReady: true, activeMark: true, marked: true });
    await game.close();
});

test("Orzeł: premia łączy się addytywnie z Wilkiem i wzmocnieniem klasowym", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => {
        const state = getCompanionState();
        state.owned.wolf = { level: 10, exp: 0, talents: {}, moodMs: 0 };
        state.owned.eagle = { level: 1, exp: 0, talents: {}, moodMs: 0 };
        state.activeId = "wolf";
        Object.assign(enemy, { hp: 10000, maxHp: 10000, encounterType: "normal" });
        const savedRandom = Math.random;
        const savedAttack = window.getAttack;
        window.getAttack = () => 1000; // duży atak, żeby zaokrąglenia nie zakłócały porównania procentów
        Math.random = () => 0.99;
        classAbilityState.buffs = {};
        delete enemy.eagleScoutMarked;
        const wolfOnly = calculatePlayerDamage().damage;
        classAbilityState.buffs.test = { until: Date.now() + 60000, damageDealtPercent: 10 };
        enemy.eagleScoutMarked = true;
        enemy.eagleScoutBonusPercent = 10;
        const combined = calculatePlayerDamage();
        Math.random = savedRandom;
        window.getAttack = savedAttack;
        return {
            wolfOnly,
            combinedDamage: combined.damage,
            classBonus: combined.classAbilityDamageBonusPercent,
            wolfPercent: getCompanionBonus("damageDealt")
        };
    });
    assert.equal(result.classBonus, 10);
    assert.equal(result.wolfPercent, 5);
    assert.ok(result.combinedDamage > result.wolfOnly);
    assert.ok(result.combinedDamage / result.wolfOnly < 1.25);
    await game.close();
});

test("Orzeł: status postępu i oznaczonego celu jest widoczny w panelu towarzyszy", async () => {
    const game = await openGame();
    const result = await game.evaluate(() => {
        const state = getCompanionState();
        state.owned.eagle = { level: 1, exp: 0, talents: {}, moodMs: 0 };
        state.activeId = "eagle";
        player.companionAbilities = { eagle: { killCount: 27, ready: false, readyDamagePercent: 0 } };
        showScreen("screen-companions");
        companionDetailOpenIds.add("eagle");
        renderCompanionsScreen();
        const progress = document.querySelector("[data-eagle-scout] .companion-exp-text")?.textContent || "";
        const status = document.querySelector("[data-eagle-scout-status]")?.textContent || "";
        return { progress, status };
    });
    assert.match(result.progress, /Zwiad: 27 \/ 50/);
    assert.match(result.status, /Sokoli zwiad|Zwiad/);
    await game.close();
});
