const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

const setup = async g => g.evaluate(async () => {
    document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
    player.level = 50; player.skillPoints = 10; player.gold = 100000; player.skills = {}; player.skillGoldSpent = 0;
    player.classId = "warrior"; player.characterClass = "warrior";
    openHeroTab("skills");
    await new Promise(resolve => setTimeout(resolve, 200));
});

test("planowanie: zmiany statystyk liczy się z prawdziwych funkcji i pokazuje przed → po", async () => {
    const g = await openGame();
    await setup(g);
    const r = await g.evaluate(async () => {
        const hpBefore = getDerivedStats().maxHp;
        const treeBtn = [...document.querySelectorAll(".skill-tree-tabs button")].find(b => /Eksploracja/.test(b.textContent));
        if (treeBtn) { treeBtn.click(); }
        ["keen_eye", "keen_eye", "keen_eye", "enduring_traveler", "enduring_traveler"].forEach(planSkillUpgrade);
        await new Promise(resolve => setTimeout(resolve, 100));
        const panel = document.getElementById("skill-plan-panel");
        const hpAfter = getDerivedStats().maxHp;
        const row = [...(panel?.querySelectorAll(".skill-plan-changes li") || [])].map(li => li.textContent);
        return { hpBefore, hpAfter, hasPanel: Boolean(panel), row, title: panel?.querySelector(".skill-plan-title")?.textContent,
            items: [...(panel?.querySelectorAll(".skill-plan-item") || [])].map(i => i.textContent) };
    });
    assert.equal(r.hasPanel, true);
    assert.ok(r.hpAfter > r.hpBefore);
    assert.ok(r.row.some(t => /^Maks\. HP: .+ → .+/.test(t)), r.row.join("|"));
    assert.match(r.title, /Do zatwierdzenia: 5 pkt/);
    assert.ok(r.row.some(t => /^Szansa na łup/.test(t)), r.row.join("|"));
    assert.equal(r.items.length, 2);
    assert.match(r.items[0], /0 → 3$/);
    assert.match(r.items[1], /0 → 2$/);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("planowanie: zapis gry nie zawiera niezatwierdzonych punktów, a Zatwierdź je zapisuje", async () => {
    const g = await openGame();
    await setup(g);
    const r = await g.evaluate(async () => {
        const goldBefore = player.gold;
        planSkillUpgrade("keen_eye");
        saveGame();
        const saved = () => JSON.parse(localStorage.getItem("idler_save")).player;
        const duringPlan = { level: saved().skills?.keen_eye || 0, points: saved().skillPoints, live: player.skills.keen_eye, livePoints: player.skillPoints };
        confirmSkillPlan();
        const after = { level: saved().skills.keen_eye, points: saved().skillPoints, active: isSkillPlanActive(), panel: Boolean(document.getElementById("skill-plan-panel")) };
        return { duringPlan, after, goldBefore };
    });
    assert.equal(r.duringPlan.level, 0, "zapis sprzed zatwierdzenia");
    assert.equal(r.duringPlan.points, 10);
    assert.equal(r.duringPlan.live, 1, "gra liczy zaplanowany poziom");
    assert.equal(r.after.level, 1);
    assert.ok(r.after.points < 10);
    assert.equal(r.after.active, false);
    assert.equal(r.after.panel, false);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("planowanie: Wyczyść i Cofnij ostatni zwracają punkty i złoto, nie ruszając zarobionego w międzyczasie", async () => {
    const g = await openGame();
    await setup(g);
    const r = await g.evaluate(async () => {
        planSkillUpgrade("keen_eye");
        planSkillUpgrade("keen_eye");
        const mid = { points: player.skillPoints, level: player.skills.keen_eye };
        undoLastSkillPlanStep();
        const afterUndo = { points: player.skillPoints, level: player.skills.keen_eye };
        player.gold += 777;
        const goldWithEarned = player.gold;
        cancelSkillPlan();
        return { mid, afterUndo, goldWithEarned, points: player.skillPoints, gold: player.gold, skills: JSON.stringify(player.skills),
            spent: player.skillGoldSpent, active: isSkillPlanActive() };
    });
    assert.equal(r.mid.level, 2);
    assert.equal(r.afterUndo.level, 1);
    assert.equal(r.points, 10);
    assert.equal(r.skills, "{}");
    assert.equal(r.gold, 100000 + 777, "zarobione złoto zostaje, wydane wraca");
    assert.equal(r.spent, 0);
    assert.equal(r.active, false);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("planowanie: wymagania liczą zaplanowane poziomy, a reset anuluje plan", async () => {
    const g = await openGame();
    await setup(g);
    const r = await g.evaluate(async () => {
        const before = canUpgradeSkill("enduring_traveler");
        ["keen_eye", "keen_eye", "keen_eye", "enduring_traveler"].forEach(planSkillUpgrade);
        const planned = getSkillPlannedLevels();
        resetAllSkills();
        document.querySelectorAll(".game-dialog-overlay button").forEach(() => {});
        return { before, planned, active: isSkillPlanActive(), points: player.skillPoints, skills: JSON.stringify(player.skills) };
    });
    assert.equal(r.before, false);
    assert.equal(r.planned.enduring_traveler, 1, "wymaganie spełnione zaplanowanym poziomem");
    assert.equal(r.active, false, "reset anuluje plan");
    assert.equal(r.points, 10);
    assert.equal(r.skills, "{}");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("planowanie: czar pokazuje liczby przed → po (obrażenia i krwawienie)", async () => {
    const g = await openGame();
    await setup(g);
    const r = await g.evaluate(async () => {
        const tab = [...document.querySelectorAll(".skill-tree-tabs button")].find(b => /Sztuki wojownika/.test(b.textContent));
        if (tab) { tab.click(); }
        ["war_offense_adept", "war_blade_drill", "war_blade_drill", "war_rend", "war_rend"].forEach(planSkillUpgrade);
        await new Promise(resolve => setTimeout(resolve, 100));
        const rows = [...document.querySelectorAll("#skill-plan-panel .skill-plan-changes li.is-spell")].map(li => li.textContent);
        const summary = getSkillPlanSummary();
        cancelSkillPlan();
        return { rows, spells: summary.spells };
    });
    assert.equal(r.rows.length, 1, r.rows.join("|"));
    assert.match(r.rows[0], /^Rzeź \(poz\. 0 → 2\): nie masz → \d+ obrażeń \+ krwawienie/);
    assert.equal(r.spells[0].from, 0);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("planowanie: panel z przyciskami jest zawsze nad dolnym paskiem (Czat / Log), także w niskim oknie", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 1280, height: 520 });
    await setup(g);
    const r = await g.evaluate(async () => {
        ["keen_eye", "keen_eye"].forEach(planSkillUpgrade);
        const panel = document.getElementById("skill-plan-panel");
        const positions = [];
        for (const y of [0, 400, 1e6]) {
            window.scrollTo(0, y);
            await new Promise(resolve => setTimeout(resolve, 100));
            const bar = document.getElementById("bottom-bar").getBoundingClientRect();
            const confirm = panel.querySelector(".skill-plan-confirm").getBoundingClientRect();
            const rect = panel.getBoundingClientRect();
            positions.push({ y, barTop: bar.top, confirmTop: confirm.top, confirmBottom: confirm.bottom, panelBottom: rect.bottom });
        }
        openHeroTab("equipment");
        await new Promise(resolve => setTimeout(resolve, 600));
        const hiddenElsewhere = panel.hidden;
        cancelSkillPlan();
        return { positions, hiddenElsewhere, removed: !document.getElementById("skill-plan-panel") };
    });
    r.positions.forEach(p => {
        assert.ok(p.confirmTop >= 0, JSON.stringify(p));
        assert.ok(p.confirmBottom <= p.barTop + 1, "Zatwierdź nad paskiem: " + JSON.stringify(p));
        assert.ok(p.panelBottom <= p.barTop + 1, "panel nad paskiem: " + JSON.stringify(p));
    });
    assert.equal(r.hiddenElsewhere, true, "poza zakładką umiejętności panel jest ukryty");
    assert.equal(r.removed, true, "po wyczyszczeniu planu panelu nie ma");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("umiejętności: filtr ról ukrywa karty bez wybranej roli, a panel planu da się zwinąć na telefonie", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    await setup(g);
    const r = await g.evaluate(async () => {
        const treeBtn = [...document.querySelectorAll(".skill-tree-tabs button")].find(b => /Eksploracja/.test(b.textContent));
        if (treeBtn) { treeBtn.click(); }
        await new Promise(resolve => setTimeout(resolve, 150));
        const visible = () => [...document.querySelectorAll("#skills-list .skill-card")].filter(c => getComputedStyle(c).display !== "none");
        const all = visible().length;
        const select = document.getElementById("skill-role-select");
        select.value = "farming";
        select.dispatchEvent(new Event("change"));
        const filtered = visible();
        const onlyFarming = filtered.every(c => (c.dataset.roles || "").split(" ").includes("farming"));
        planSkillUpgrade("keen_eye");
        await new Promise(resolve => setTimeout(resolve, 100));
        const panel = document.getElementById("skill-plan-panel");
        const full = panel.getBoundingClientRect().height;
        panel.querySelector(".skill-plan-toggle").click();
        const collapsed = panel.getBoundingClientRect().height;
        return { all, filtered: filtered.length, onlyFarming, full, collapsed, buttons: document.querySelectorAll("#skill-role-select option").length };
    });
    assert.equal(r.buttons, 7);
    assert.ok(r.filtered < r.all && r.filtered > 0, JSON.stringify(r));
    assert.equal(r.onlyFarming, true);
    assert.ok(r.collapsed < r.full, JSON.stringify(r));
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("darmowy reset umiejętności zwraca wydane na nie złoto, płatny nie", async () => {
    const g = await openGame();
    await setup(g);
    const r = await g.evaluate(() => {
        player.level = 10;
        player.skills = { keen_eye: 2 };
        player.skillGoldSpent = 500;
        player.gold = 1000;
        const free = getFreeSkillResetGoldRefund();
        applyAllSkillsReset(getSpentSkillPoints(), 0, 1000);
        const after = { gold: player.gold, spent: player.skillGoldSpent };
        player.level = 60;
        player.skillGoldSpent = 500;
        return { free, after, paid: getFreeSkillResetGoldRefund() };
    });
    assert.equal(r.free, 500);
    assert.equal(r.after.gold, 1500);
    assert.equal(r.after.spent, 0);
    assert.equal(r.paid, 0);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
