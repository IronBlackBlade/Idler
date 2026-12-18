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
        player.mining.level = 8;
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
    assert.equal(r.p8, 7);
    assert.equal(r.afterLearn, 4);
    assert.equal(r.lvl, 3);
    assert.equal(r.speed, 4.5);
    assert.equal(r.needLevel, false);
    assert.equal(r.swing, true);
    assert.equal(r.capstone, false);
    assert.equal(r.afterReset, 7);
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
    assert.equal(r.points, 29);
    assert.equal(r.speed, 17.5);
    assert.equal(r.miningSpeed, 0);
    assert.equal(r.shorter, true);
    assert.equal(r.panel, 13);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
