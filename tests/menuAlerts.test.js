const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("menu pokazuje kropki przy niewydanych punktach", async () => {
    const g = await openGame({ seed: 1 });
    try {
        const r = await g.evaluate(() => {
            player.attributePoints = 0;
            player.skillPoints = 0;
            player.mining.level = 1;
            updateMenuAlerts();
            const before = document.querySelectorAll("#menu .has-menu-alert").length;
            player.attributePoints = 3;
            updateMenuAlerts();
            const attr = document.querySelector('[data-hero-menu-tab="attributes"]');
            const after = attr.classList.contains("has-menu-alert");
            const title = attr.title;
            player.attributePoints = 0;
            updateMenuAlerts();
            return { before, after, title, gone: !attr.classList.contains("has-menu-alert") };
        });
        assert.equal(r.before, 0);
        assert.equal(r.after, true);
        assert.match(r.title, /3/);
        assert.equal(r.gone, true);
        assert.deepEqual(g.pageErrors, []);
    } finally {
        await g.close();
    }
});

test("menu pokazuje kropki przy ogrodzie i karczmie", async () => {
    const g = await openGame({ seed: 1 });
    try {
        const r = await g.evaluate(() => {
            const has = (id) => document.querySelector(`[data-menu-section="${id}"]`).classList.contains("has-menu-alert");
            player.tavern.lastCompletedJob = null;
            updateMenuAlerts();
            const before = has("tavern");
            player.tavern.lastCompletedJob = { claimed: false, rewards: [] };
            updateMenuAlerts();
            const tavern = has("tavern");
            const town = document.querySelector('[data-menu-category="town"] .menu-category-toggle').classList.contains("has-menu-alert");
            player.tavern.lastCompletedJob = null;
            return { before, tavern, town };
        });
        assert.equal(r.before, false);
        assert.equal(r.tavern, true);
        assert.equal(r.town, true);
        assert.deepEqual(g.pageErrors, []);
    } finally {
        await g.close();
    }
});

test("kropka zawodu: jest przy wolnych punktach, znika gdy nic nie da się rozwinąć", async () => {
    const g = await openGame({ seed: 1 });
    try {
        const r = await g.evaluate(() => {
            const btn = document.querySelector('[data-menu-section="mining"]');
            const realPoints = window.getProfessionSkillPointsAvailable;
            const realCan = window.canLearnProfessionSkill;
            getProfessionSkillPointsAvailable = () => 3;
            canLearnProfessionSkill = () => ({ ok: true, reason: "" });
            updateMenuAlerts();
            const withSpendable = btn.classList.contains("has-menu-alert");
            canLearnProfessionSkill = () => ({ ok: false, reason: "Maksymalny poziom." });
            updateMenuAlerts();
            const maxed = btn.classList.contains("has-menu-alert");
            getProfessionSkillPointsAvailable = realPoints;
            canLearnProfessionSkill = realCan;
            return { withSpendable, maxed };
        });
        assert.equal(r.withSpendable, true);
        assert.equal(r.maxed, false);
        assert.deepEqual(g.pageErrors, []);
    } finally {
        await g.close();
    }
});

test("zamówienie w karczmie gotowe do podania nie zapala kropki", async () => {
    const g = await openGame({ seed: 1 });
    try {
        const r = await g.evaluate(() => {
            player.tavern.lastCompletedJob = null;
            player.tavern.kitchen = { activeOrders: [{ id: "test" }] };
            window.canCompleteTavernOrder = () => true;
            updateMenuAlerts();
            return document.querySelector('[data-menu-section="tavern"]').classList.contains("has-menu-alert");
        });
        assert.equal(r, false);
        assert.deepEqual(g.pageErrors, []);
    } finally {
        await g.close();
    }
});
