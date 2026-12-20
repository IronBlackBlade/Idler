const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("drzewko górnictwa: punkty z poziomu zawodu, wymagania, reset", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        player.mining.level = 1;
        const out = {};
        out.p1 = getProfessionSkillPointsAvailable("mining");
        out.noPoints = canLearnProfessionSkill("mining_fundamentals").ok;
        player.mining.level = 40;
        out.p8 = getProfessionSkillPointsAvailable("mining");
        for (let i = 0; i < 3; i++) learnProfessionSkill("mining_fundamentals");
        out.afterLearn = getProfessionSkillPointsAvailable("mining");
        out.lvl = getProfessionSkillLevel("mining_fundamentals");
        out.speed = getProfessionSkillBonus("mining", "speedPercent");
        out.needLevel = canLearnProfessionSkill("mining_rhythm").ok;
        out.swing = learnProfessionSkill("mining_swing").ok;
        out.capstone = canLearnProfessionSkill("mining_pace_capstone").ok;
        resetProfessionSkills("mining");
        out.afterReset = getProfessionSkillPointsAvailable("mining");
        out.speedReset = getProfessionSkillBonus("mining", "speedPercent");
        return out;
    });
    assert.equal(r.p1, 0);
    assert.equal(r.noPoints, false);
    assert.equal(r.p8, 17);
    assert.equal(r.afterLearn, 14);
    assert.equal(r.lvl, 3);
    assert.equal(r.speed, 4.5);
    assert.equal(r.needLevel, false);
    assert.equal(r.swing, true);
    assert.equal(r.capstone, false);
    assert.equal(r.afterReset, 17);
    assert.equal(r.speedReset, 0);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("drzewko górnictwa: bonusy działają online i offline, UI się otwiera", async () => {
    const g = await openGame({ seed: 2 });
    const r = await g.evaluate(() => {
        player.mining.level = 60;
        player.professionSkills = {
            mining_fundamentals: 5, mining_swing: 5, mining_rhythm: 5, mining_chain: 5,
            mining_pace_capstone: 1, mining_geologist_eye: 5, mining_gem_sense: 5
        };
        const out = {};
        out.speed = getProfessionSkillBonus("mining", "speedPercent");
        out.instant = getProfessionSkillBonus("mining", "instantCycleChancePercent");
        out.rare = getProfessionSkillBonus("mining", "rareChanceBonus");
        const area = miningAreas[0];
        const before = player.mining.exp;
        addMiningExp(100);
        out.expGain = player.mining.exp - before;
        beginMiningCycle(area);
        out.duration = player.mining.cycleDurationMs;
        out.base = area.durationSeconds * 1000;
        openProfessionSkillsPanel("mining");
        out.panel = !!document.querySelector("#profession-skills-overlay .profession-skill-row");
        closeProfessionSkillsPanel();
        return out;
    });
    assert.equal(r.speed, 22.5);
    assert.equal(r.instant, 15);
    assert.equal(r.rare, 10);
    assert.ok(r.expGain > 0);
    assert.ok(r.duration < r.base);
    assert.equal(r.panel, true);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("drzewko zielarstwa: punkty z poziomu zielarstwa i bonusy w cyklu", async () => {
    const g = await openGame({ seed: 3 });
    const r = await g.evaluate(() => {
        player.herbalism.level = 30;
        const out = { points: getProfessionSkillPointsAvailable("herbalism") };
        out.minerUntouched = getProfessionSkillPointsAvailable("mining");
        player.professionSkills = { herbalism_fundamentals: 5, herbalism_swing: 5, herbalism_geologist_eye: 3 };
        out.speed = getProfessionSkillBonus("herbalism", "speedPercent");
        out.miningSpeed = getProfessionSkillBonus("mining", "speedPercent");
        const area = herbalismAreas[0];
        beginHerbalismCycle(area);
        out.shorter = player.herbalism.cycleDurationMs < area.durationSeconds * 1000;
        const before = player.herbalism.exp;
        addHerbalismExp(100);
        out.exp = player.herbalism.exp > before;
        openProfessionSkillsPanel("herbalism");
        out.panel = document.querySelectorAll("#profession-skills-overlay .profession-skill-row").length;
        closeProfessionSkillsPanel();
        return out;
    });
    assert.equal(r.points, 13);
    assert.equal(r.speed, 17.5);
    assert.equal(r.miningSpeed, 0);
    assert.equal(r.shorter, true);
    assert.equal(r.panel, 13);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("drzewko łowienia: punkty, bonusy i okno", async () => {
    const g = await openGame({ seed: 4 });
    const r = await g.evaluate(() => {
        player.fishing.level = 45;
        const out = { points: getProfessionSkillPointsAvailable("fishing") };
        player.professionSkills = {
            fishing_fundamentals: 5, fishing_swift_cast: 5, fishing_shoal: 5,
            fishing_keen_eye: 5, fishing_frugal: 5, fishing_treasure_hunter: 5
        };
        out.speed = getProfessionSkillBonus("fishing", "speedPercent");
        out.bait = getProfessionSkillBonus("fishing", "baitSaveChancePercent");
        out.treasure = getProfessionSkillBonus("fishing", "treasureChanceBonus");
        out.extra = getProfessionSkillBonus("fishing", "extraOreChancePercent");
        const area = fishingAreas[0];
        beginFishingCycle(area);
        out.shorter = player.fishing.cycleDurationMs < area.durationSeconds * 1000;
        for (let i = 0; i < 30; i++) completeFishingCycle(area);
        openProfessionSkillsPanel("fishing");
        out.rows = document.querySelectorAll("#profession-skills-overlay .profession-skill-row").length;
        closeProfessionSkillsPanel();
        return out;
    });
    assert.equal(r.points, 19);
    assert.equal(r.speed, 17.5);
    assert.equal(r.bait, 7.5);
    assert.equal(r.treasure, 2.5);
    assert.equal(r.extra, 7.5);
    assert.equal(r.shorter, true);
    assert.equal(r.rows, 13);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("drzewko ogrodu: wzrost, nasiona i okno", async () => {
    const g = await openGame({ seed: 5 });
    const r = await g.evaluate(() => {
        player.garden.level = 20;
        const out = { points: getProfessionSkillPointsAvailable("garden") };
        const seed = items[Object.keys(items).find(id => items[id].seedGroup)];
        const before = getGardenGrowthSeconds(seed);
        const recBefore = getGardenSeedRecoveryChance();
        player.professionSkills = { garden_fundamentals: 5, garden_green_thumb: 5, garden_seed_keeper: 5 };
        out.faster = getGardenGrowthSeconds(seed) < before;
        out.recovery = getGardenSeedRecoveryChance() - recBefore;
        openProfessionSkillsPanel("garden");
        out.rows = document.querySelectorAll("#profession-skills-overlay .profession-skill-row").length;
        closeProfessionSkillsPanel();
        return out;
    });
    assert.equal(r.points, 8);
    assert.equal(r.faster, true);
    assert.equal(r.recovery, 10);
    assert.equal(r.rows, 13);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("drzewko alchemii: szybkość, odzysk składników i okno", async () => {
    const g = await openGame({ seed: 6 });
    const r = await g.evaluate(() => {
        player.alchemy.level = 30;
        const out = { points: getProfessionSkillPointsAvailable("alchemy") };
        const recipe = alchemyRecipes[0];
        const before = getAlchemyRecipeDurationMs(recipe);
        player.professionSkills = { alchemy_fundamentals: 5, alchemy_steady_hand: 5, alchemy_thrifty: 5, alchemy_thrift_capstone: 0 };
        out.faster = getAlchemyRecipeDurationMs(recipe) < before;
        out.save = getProfessionSkillBonus("alchemy", "ingredientSaveChancePercent");
        player.professionSkills.alchemy_thrifty = 5;
        openProfessionSkillsPanel("alchemy");
        out.rows = document.querySelectorAll("#profession-skills-overlay .profession-skill-row").length;
        closeProfessionSkillsPanel();
        return out;
    });
    assert.equal(r.points, 13);
    assert.equal(r.faster, true);
    assert.equal(r.save, 10);
    assert.equal(r.rows, 13);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("drzewko gotowania: szybkość, odzysk składników i okno", async () => {
    const g = await openGame({ seed: 7 });
    const r = await g.evaluate(() => {
        player.cooking.level = 30;
        const out = { points: getProfessionSkillPointsAvailable("cooking") };
        const recipe = cookingRecipes[0];
        const before = getCookingPortionDurationMs(recipe);
        player.professionSkills = { cooking_fundamentals: 5, cooking_sharp_knife: 5, cooking_thrifty: 5 };
        out.faster = getCookingPortionDurationMs(recipe) < before;
        out.bonuses = getCookingToolBonuses().ingredientSaveChance;
        openProfessionSkillsPanel("cooking");
        out.rows = document.querySelectorAll("#profession-skills-overlay .profession-skill-row").length;
        closeProfessionSkillsPanel();
        return out;
    });
    assert.equal(r.points, 13);
    assert.equal(r.faster, true);
    assert.equal(r.bonuses, 10);
    assert.equal(r.rows, 13);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("migracja: stara gałąź Zbieractwo znika i zwraca punkty", async () => {
    const g = await openGame({ seed: 8 });
    const r = await g.evaluate(() => {
        player.skillPoints = 2;
        player.skills = { experienced_gatherer: 5, skilled_hands: 2, bountiful_harvest: 1, keen_eye: 3 };
        delete player.gatheringBranchMigrated;
        const changed = migrateRemovedGatheringSkills();
        const again = migrateRemovedGatheringSkills();
        return {
            changed, again, points: player.skillPoints, skills: Object.keys(player.skills),
            defs: ["experienced_gatherer", "skilled_hands", "bountiful_harvest"].some(id => skills[id]),
            speed: getGatheringSpeedSkillBonus()
        };
    });
    assert.equal(r.changed, true);
    assert.equal(r.again, false);
    assert.equal(r.points, 2 + 5 + 2 + 3);
    assert.deepEqual(r.skills, ["keen_eye"]);
    assert.equal(r.defs, false);
    assert.equal(r.speed, 0);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("punkty zawodu: 1 co 3 poziomy, nadmiar po zmianie zasad resetuje drzewko, przewijanie zostaje", async () => {
    const g = await openGame({ seed: 9 });
    const r = await g.evaluate(() => {
        const out = {};
        player.mining.level = 2; out.l4 = getProfessionSkillPointsEarned("mining");
        player.mining.level = 3; out.l5 = getProfessionSkillPointsEarned("mining");
        player.mining.level = 7; out.l14 = getProfessionSkillPointsEarned("mining");
        player.mining.level = 30; out.l30 = getProfessionSkillPointsEarned("mining");
        player.mining.level = 9; out.next = getProfessionLevelsToNextPoint("mining");
        player.mining.level = 10;
        player.professionSkills = { mining_fundamentals: 5, mining_swing: 5 };
        out.changed = sanitizeProfessionSkills();
        out.cleared = Object.keys(player.professionSkills).length;
        player.mining.level = 40;
        learnProfessionSkill("mining_fundamentals");
        openProfessionSkillsPanel("mining");
        const body = document.querySelector(".profession-skills-body");
        body.scrollTop = 150;
        document.querySelector("[data-profession-learn='mining_fundamentals']").click();
        out.scrollAfter = document.querySelector(".profession-skills-body").scrollTop;
        closeProfessionSkillsPanel();
        return out;
    });
    assert.deepEqual([r.l4, r.l5, r.l14], [0, 1, 2]);
    assert.equal(r.l30, 13);
    assert.equal(r.next, 1);
    assert.equal(r.changed, true);
    assert.equal(r.cleared, 0);
    assert.ok(r.scrollAfter > 0);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("reset drzewka zawodu: pierwszy darmowy, kolejny płatny jak reset umiejętności", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate(() => {
        player.mining.level = 40;
        player.gold = 0;
        const out = {};
        learnProfessionSkill("mining_fundamentals");
        learnProfessionSkill("mining_fundamentals");
        out.cost1 = getProfessionSkillResetCost("mining");
        out.res1 = resetProfessionSkillsWithCost("mining").ok;
        out.after1 = getProfessionSkillPointsSpent("mining");
        learnProfessionSkill("mining_fundamentals");
        learnProfessionSkill("mining_fundamentals");
        out.cost2 = getProfessionSkillResetCost("mining");
        out.poor = resetProfessionSkillsWithCost("mining").ok;
        out.still = getProfessionSkillPointsSpent("mining");
        player.gold = 10000;
        out.res2 = resetProfessionSkillsWithCost("mining").ok;
        out.gold = player.gold;
        learnProfessionSkill("mining_fundamentals");
        out.cost3 = getProfessionSkillResetCost("mining");
        out.otherTree = getProfessionSkillResetCost("herbalism");
        return out;
    });
    assert.equal(r.cost1, 0);
    assert.equal(r.res1, true);
    assert.equal(r.after1, 0);
    assert.equal(r.cost2, 2000);
    assert.equal(r.poor, false);
    assert.equal(r.still, 2);
    assert.equal(r.res2, true);
    assert.equal(r.gold, 8000);
    assert.equal(r.cost3, 1000 + 250 + 25000);
    assert.equal(r.otherTree, 0);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
