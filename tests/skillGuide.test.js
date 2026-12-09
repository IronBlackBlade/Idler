const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const guide = require("../js/data/skillGuide.js");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

/* Wszystkie umiejętności (zwykłe i klasowe) z plików danych. */
function loadSkills() {
    const ctx = { window: {} };
    ctx.globalThis = ctx;
    vm.createContext(ctx);
    ["js/data/skillsData.js", "js/data/classAbilitiesData.js"].forEach(file => {
        vm.runInContext(fs.readFileSync(file, "utf8"), ctx, { filename: file });
    });
    return vm.runInContext("skills", ctx);
}
const skills = loadSkills();
const all = Object.values(skills).filter(skill => !skill.legacyClassSkill);

test("każda umiejętność ma 1–2 role i jedną z trzech warstw", () => {
    assert.ok(all.length > 100);
    all.forEach(skill => {
        const roles = guide.getSkillRoleIds(skill);
        assert.ok(roles.length >= 1 && roles.length <= 2, skill.id + " role: " + roles);
        roles.forEach(id => assert.ok(guide.SKILL_ROLES[id], skill.id + " rola " + id));
        assert.ok(guide.SKILL_LAYERS[guide.getSkillLayerId(skill)], skill.id);
    });
    assert.deepEqual(Object.keys(guide.SKILL_ROLES).sort(), ["boss", "crafting", "farming", "offline", "survival", "trade"]);
});

test("role pasują do sensu gałęzi (Rzemiosło, Handel, Przetrwanie, Offline)", () => {
    assert.deepEqual(guide.getSkillRoleIds(skills.efficient_workshop), ["crafting"]);
    assert.deepEqual(guide.getSkillRoleIds(skills.bargaining), ["trade"]);
    assert.ok(guide.getSkillRoleIds(skills.grd_stand_firm).includes("survival"));
    assert.ok(guide.getSkillRoleIds(skills.skilled_hands).includes("offline"));
    assert.equal(guide.getSkillRoleIds(skills.war_rend)[0], "boss");
    assert.match(guide.formatSkillRoles(skills.skilled_hands), /🧭 Farmienie · 🌙 Offline/);
});

test("warstwy: każde drzewko klasy ma Podstawę, Specjalizacje i Finał we właściwej kolejności", () => {
    ["warrior_arts", "hunter_arts", "guardian_arts", "rogue_arts", "crafting", "trade", "combat", "exploration", "magic"].forEach(tree => {
        const layers = new Set(all.filter(s => s.tree === tree).map(s => guide.getSkillLayerId(s)));
        ["base", "specialization", "final"].forEach(layer => assert.ok(layers.has(layer), tree + " ma warstwę " + layer));
    });
    assert.equal(guide.getSkillLayerId(skills.war_offense_adept), "base");
    assert.equal(guide.getSkillLayerId(skills.war_rend), "specialization");
    assert.equal(guide.getSkillLayerId(skills.war_offense_mastery), "final");
    assert.equal(guide.getSkillLayerId(skills.crafting_masterpiece_capstone), "final");
    assert.equal(guide.getSkillLayerId(skills.sl_hardened), "final", "wybór podklasy to finał");
    assert.ok(guide.SKILL_LAYERS.base.order < guide.SKILL_LAYERS.specialization.order);
    assert.ok(guide.SKILL_LAYERS.specialization.order < guide.SKILL_LAYERS.final.order);
});

test("darmowy reset do poziomu 20, potem płatny", () => {
    assert.equal(guide.FREE_SKILL_RESET_MAX_LEVEL, 20);
    assert.equal(guide.isSkillResetFree(1), true);
    assert.equal(guide.isSkillResetFree(20), true);
    assert.equal(guide.isSkillResetFree(21), false);
});

function prereqs(skill) {
    const p = skill.prerequisite;
    return !p ? [] : Array.isArray(p) ? p : [p];
}

test("buildy: istniejące umiejętności, poprawna klasa, poziomy w zakresie i kolejność zgodna z wymaganiami", () => {
    const ids = new Set();
    guide.SKILL_BUILDS.forEach(build => {
        assert.ok(!ids.has(build.id), "unikalne id " + build.id);
        ids.add(build.id);
        assert.ok(build.name && build.summary && build.icon);
        build.roles.forEach(role => assert.ok(guide.SKILL_ROLES[role]));
        const owned = {};
        build.steps.forEach(step => {
            const skill = skills[step.skill];
            assert.ok(skill, build.id + ": brak umiejętności " + step.skill);
            assert.ok(step.level >= 1 && step.level <= skill.maxLevel, build.id + " " + step.skill);
            if (build.classId && skill.requiredClass) {
                assert.equal(skill.requiredClass, build.classId, build.id + " " + step.skill);
            }
            if (!build.classId) {
                assert.ok(!skill.requiredClass, build.id + ": build uniwersalny, a " + step.skill + " wymaga klasy");
            }
            // Wymagania poprzedników muszą być spełnione wcześniej w tym samym buildzie
            // albo przez umiejętność dającą już poziom (krok o tej samej umiejętności).
            prereqs(skill).forEach(req => {
                assert.ok(
                    (owned[req.skillId] || 0) >= req.requiredSkillLevel ||
                    build.steps.some(s => s.skill === req.skillId),
                    build.id + ": " + step.skill + " wymaga " + req.skillId
                );
            });
            owned[step.skill] = Math.max(owned[step.skill] || 0, step.level);
        });
        // Jeden finał trwałego wyboru (Walka/Rzemiosło/Handel) na build.
        const permanent = build.steps.filter(s => /capstone$/.test(s.skill) && ["combat", "crafting", "trade"].includes(skills[s.skill].tree));
        assert.ok(permanent.length <= 1, build.id);
    });
    assert.ok(guide.SKILL_BUILDS.length >= 20);
});

test("buildy: każda klasa ma co najmniej 3 propozycje, Rzemiosło ma Masę, Oszczędność i Arcydzieło", () => {
    ["warrior", "hunter", "mage", "guardian", "rogue"].forEach(cls => {
        assert.ok(guide.getSkillBuildsForClass(cls).filter(b => b.classId === cls).length >= 3, cls);
    });
    const craft = guide.getSkillBuildsForClass(null).filter(b => b.roles.includes("crafting")).map(b => b.name);
    assert.deepEqual(craft.sort(), ["Arcydzieło", "Masa", "Oszczędność"]);
    assert.equal(guide.getSkillBuildsForClass(null).some(b => b.classId), false, "bez klasy tylko uniwersalne");
});

test("postęp buildu liczy ukończone kroki i wskazuje następny", () => {
    const build = guide.getSkillBuild("warrior_boss");
    const progress = guide.getSkillBuildProgress(build, { war_offense_adept: 5, war_rend: 1 });
    assert.equal(progress.doneCount, 1);
    assert.equal(progress.nextStep.skill, "war_rend");
    assert.equal(guide.getSkillBuildProgress(build, {}).doneCount, 0);
    assert.equal(guide.getSkillBuildProgress(null, {}).steps.length, 0);
});

test("w grze: karty pokazują role i warstwę, a w widoku ikon zostają same ikony ról", async () => {
    const g = await openGame();
    const r = await g.evaluate(async () => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        player.level = 50; player.skillPoints = 20; player.classId = "warrior"; player.characterClass = "warrior";
        openHeroTab("skills");
        await new Promise(resolve => setTimeout(resolve, 300));
        const tab = [...document.querySelectorAll(".skill-tree-tabs button")].find(b => /Sztuki wojownika/.test(b.textContent));
        tab.click();
        await new Promise(resolve => setTimeout(resolve, 300));
        const cards = [...document.querySelectorAll("#skills-list .skill-card")];
        const withRoles = cards.filter(c => c.querySelector(".skill-role")).length;
        const withLayer = cards.filter(c => c.querySelector(".skill-layer-chip")).length;
        const layers = new Set(cards.map(c => c.querySelector(".skill-layer-chip")?.textContent.trim().split(" ")[0]));
        const sample = cards.find(c => /Rzeź/.test(c.textContent));
        const compactLabelHidden = sample && getComputedStyle(sample.querySelector(".skill-role-label")).display === "none";
        return { total: cards.length, withRoles, withLayer, layers: [...layers], compactLabelHidden, title: sample && sample.title };
    });
    assert.ok(r.total >= 10);
    assert.equal(r.withRoles, r.total);
    assert.equal(r.withLayer, r.total);
    assert.ok(r.layers.includes("Podstawa") && r.layers.includes("Specjalizacja") && r.layers.includes("Finał"), r.layers.join());
    assert.equal(r.compactLabelHidden, true);
    assert.match(r.title, /Specjalizacja/);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("w grze: podpowiedź buildu podświetla umiejętności, ale niczego nie kupuje", async () => {
    const g = await openGame();
    const r = await g.evaluate(async () => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        player.level = 50; player.skillPoints = 20; player.gold = 100000; player.classId = "warrior"; player.characterClass = "warrior";
        openHeroTab("skills");
        await new Promise(resolve => setTimeout(resolve, 300));
        [...document.querySelectorAll(".skill-tree-tabs button")].find(b => /Sztuki wojownika/.test(b.textContent)).click();
        await new Promise(resolve => setTimeout(resolve, 200));
        const before = { points: player.skillPoints, gold: player.gold, skills: JSON.stringify(player.skills) };
        document.querySelector(".skill-build-toggle").click();
        const chips = [...document.querySelectorAll(".skill-build-chip")].map(c => c.textContent);
        [...document.querySelectorAll(".skill-build-chip")].find(c => /Boss/.test(c.textContent)).click();
        const highlighted = [...document.querySelectorAll("#skills-list .skill-recommended")].map(c => c.querySelector("h4").textContent);
        const steps = [...document.querySelectorAll(".skill-build-steps li")].map(li => li.textContent);
        const next = document.querySelector(".skill-build-next").textContent;
        return {
            chips, highlighted, steps, next,
            unchanged: before.points === player.skillPoints && before.gold === player.gold && before.skills === JSON.stringify(player.skills)
        };
    });
    assert.ok(r.chips.length >= 3 && r.chips.some(c => /Boss/.test(c)) && r.chips.some(c => /Przetrwanie/.test(c)));
    assert.ok(r.highlighted.includes("Rzeź"), r.highlighted.join());
    assert.ok(r.steps.length >= 4);
    assert.match(r.next, /Następny krok: /);
    assert.equal(r.unchanged, true, "podpowiedź nic nie kupuje");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("reset umiejętności: darmowy do poz. 20 (bez podnoszenia kosztu kolejnych), potem płatny", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.classId = "warrior"; player.characterClass = "warrior";
        player.level = 15; player.skillPoints = 0; player.skills = { war_offense_adept: 3 }; player.gold = 5;
        const freeCost = getSkillResetCost();
        const label = (() => { renderSkills(); return document.getElementById("skills-reset-button").textContent; })();
        applyAllSkillsReset(getSpentSkillPoints(), freeCost, player.gold);
        const afterFree = { gold: player.gold, points: player.skillPoints, count: player.skillResetCount, skills: Object.keys(player.skills).length };

        player.level = 21; player.skills = { war_offense_adept: 3 }; player.skillPoints = 0; player.gold = 1e9;
        const paidCost = getSkillResetCost();
        applyAllSkillsReset(getSpentSkillPoints(), paidCost, player.gold);
        return { freeCost, label, afterFree, paidCost, countAfterPaid: player.skillResetCount };
    });
    assert.equal(r.freeCost, 0);
    assert.match(r.label, /za darmo/);
    assert.equal(r.afterFree.gold, 5, "darmowy reset nie zabiera złota");
    assert.equal(r.afterFree.points, 3);
    assert.equal(r.afterFree.count, 0, "darmowy reset nie podnosi kosztu kolejnych");
    assert.equal(r.afterFree.skills, 0);
    assert.ok(r.paidCost > 0);
    assert.equal(r.countAfterPaid, 1);
    await g.close();
});

test("w grze: każdy build po uzupełnieniu wymagań jest kupowalny krok po kroku", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const problems = [];
        SKILL_BUILDS.forEach(build => {
            const steps = expandSkillBuildSteps(build.steps, id => getSkillPrerequisites(skills[id]));
            const owned = {};
            steps.forEach(step => {
                const skill = skills[step.skill];
                if (!skill || skill.legacyClassSkill) { problems.push(build.id + ": " + step.skill + " niekupowalna"); return; }
                if (step.level > skill.maxLevel) { problems.push(build.id + ": poziom " + step.skill); }
                if (build.classId && skill.requiredClass && skill.requiredClass !== build.classId) { problems.push(build.id + ": klasa " + step.skill); }
                getSkillPrerequisites(skill).forEach(p => {
                    if ((owned[p.skillId] || 0) < p.requiredSkillLevel) { problems.push(build.id + ": " + step.skill + " wymaga " + p.skillId); }
                });
                owned[step.skill] = step.level;
            });
            build.steps.forEach(step => { if ((owned[step.skill] || 0) < step.level) { problems.push(build.id + ": zgubiony krok " + step.skill); } });
        });
        return problems;
    });
    assert.deepEqual(r, []);
    await g.close();
});
