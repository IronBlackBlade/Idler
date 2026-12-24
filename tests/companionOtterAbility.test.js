const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(async () => { await closeBrowser(); });

const GIVE = (level, active = true) => `(() => {
    const state = getCompanionState();
    state.owned.otter = createOwnedEntry();
    state.owned.otter.level = ${level};
    state.activeId = ${active ? '"otter"' : "null"};
})()`;

const SETUP = `;window.__area = fishingAreas.find(a => Array.isArray(a.treasureDrops) && a.treasureDrops.length > 0);
window.__realRandom = Math.random;
window.__queue = (values) => { const q = values.slice(); Math.random = () => q.length ? q.shift() : 0.99; };
window.__restore = () => { Math.random = window.__realRandom; };
window.__qty = (id) => getInventoryItemQuantity(id);`;

test("Wydra: pasywny bonus 30% oszczędzania przynęty bez zmian, parametry zdolności", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        getCompanionState().owned.otter.level = 10;
        return {
            bonuses: COMPANIONS.find(c => c.id === "otter").bonuses,
            baitSave: getCompanionBonus("baitSave"),
            tiers: [1, 4, 5, 9, 10].map(l => getCompanionAbilityTier("otter", l))
        };
    }, GIVE(1));
    assert.deepEqual(r.bonuses, { baitSave: 30 });
    assert.equal(r.baitSave, 30);
    assert.deepEqual(r.tiers.map(t => [t.fishChance, t.itemChance]), [[5, 0], [5, 0], [10, 0], [10, 0], [15, 5]]);
    await g.close();
});

test("Wydra: progi szansy na dodatkową rybę (poz. 1/5/10) i przedmiot tylko na poz. 10", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const basic = window.__area.basicDrops[0];
        const roll = (level, a, b) => {
            getCompanionState().owned.otter.level = level;
            window.__queue([a, b, 0]);
            const res = rollOtterLuckyCatch(window.__area, basic);
            window.__restore();
            return res ? { fish: res.fish, item: !!res.treasureDrop } : null;
        };
        const out = {};
        [[1, 5], [5, 10], [10, 15]].forEach(([level, chance]) => {
            out[level] = { hit: roll(level, (chance - 0.01) / 100, 0.99), miss: roll(level, chance / 100, 0.99), itemRoll: roll(level, 0.99, 0) };
        });
        out.item10hit = roll(10, 0.99, 0.0499);
        out.item10miss = roll(10, 0.99, 0.05);
        return out;
    }, GIVE(1) + SETUP);
    [1, 5, 10].forEach(l => {
        assert.deepEqual(r[l].hit, { fish: true, item: false }, "poz. " + l);
        assert.equal(r[l].miss, null);
    });
    assert.equal(r[1].itemRoll, null);
    assert.equal(r[5].itemRoll, null);
    assert.deepEqual(r[10].itemRoll, { fish: false, item: true });
    assert.deepEqual(r.item10hit, { fish: false, item: true });
    assert.equal(r.item10miss, null);
    await g.close();
});

test("Wydra: efekty niezależne – tylko ryba, tylko przedmiot, oba, żaden; nieaktywna nie działa", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const basic = window.__area.basicDrops[0];
        const run = (rolls) => { window.__queue(rolls); const res = rollOtterLuckyCatch(window.__area, basic); window.__restore();
            return res ? { fish: res.fish, item: !!res.treasureDrop } : null; };
        const out = { fishOnly: run([0, 0.99, 0]), itemOnly: run([0.99, 0, 0]), both: run([0, 0, 0]), none: run([0.99, 0.99, 0]) };
        getCompanionState().activeId = null;
        out.inactive = run([0, 0, 0]);
        return out;
    }, GIVE(10) + SETUP);
    assert.deepEqual(r.fishOnly, { fish: true, item: false });
    assert.deepEqual(r.itemOnly, { fish: false, item: true });
    assert.deepEqual(r.both, { fish: true, item: true });
    assert.equal(r.none, null);
    assert.equal(r.inactive, null);
    await g.close();
});

test("Wydra: cykl online – ta sama ryba, stackowanie, przedmiot tylko z tabeli łowiska, bez dodatkowej przynęty", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        ensureFishingState();
        const area = window.__area;
        const baitId = fishingBaits[0].itemId;
        const ids = [...area.basicDrops, ...area.rareDrops, ...area.treasureDrops].map(d => d.itemId);
        const run = (rolls) => {
            addItemToInventory(baitId, 5);
            player.fishing.selectedBaitId = baitId; player.fishing.activeBaitId = baitId;
            const orig = window.rollOtterLuckyCatch;
            window.rollOtterLuckyCatch = function () { window.__queue(rolls); try { return orig.apply(this, arguments); } finally { Math.random = () => 0.99; } };
            Math.random = () => 0.99;
            const before = {}; ids.forEach(id => { before[id] = window.__qty(id); });
            const baitBefore = window.__qty(baitId);
            completeFishingCycle(area);
            window.rollOtterLuckyCatch = orig; window.__restore();
            const delta = {}; ids.forEach(id => { const d = window.__qty(id) - before[id]; if (d) { delta[id] = d; } });
            return { delta, baitUsed: baitBefore - window.__qty(baitId) };
        };
        return { none: run([0.99, 0.99, 0]), fish: run([0, 0.99, 0]), both: run([0, 0, 0]), basicIds: area.basicDrops.map(d => d.itemId), treasureIds: area.treasureDrops.map(d => d.itemId) };
    }, GIVE(10) + SETUP);
    const sum = d => Object.values(d).reduce((a, b) => a + b, 0);
    assert.equal(sum(r.none.delta), 1);
    assert.equal(sum(r.fish.delta), 2);
    assert.equal(Object.keys(r.fish.delta).length, 1, "ten sam gatunek (stack)");
    assert.ok(r.basicIds.includes(Object.keys(r.fish.delta)[0]));
    assert.equal(sum(r.both.delta), 3);
    assert.ok(Object.keys(r.both.delta).some(id => r.treasureIds.includes(id)));
    assert.equal(r.none.baitUsed, 1);
    assert.equal(r.fish.baitUsed, 1);
    assert.equal(r.both.baitUsed, 1);
    await g.close();
});

test("Wydra: zielarstwo i górnictwo nie wywołują zdolności; brak aktywacji przy anulowaniu (stopFishing nie nagradza)", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const orig = window.rollOtterLuckyCatch; let calls = 0;
        window.rollOtterLuckyCatch = function () { calls++; return orig.apply(this, arguments); };
        try { completeHerbalismCycle(herbalismAreas[0]); } catch (e) { }
        try { completeMiningCycle(miningAreas[0]); } catch (e) { }
        const afterOthers = calls;
        let cancelled = null;
        try {
            ensureFishingState();
            player.fishing.isFishing = true; player.fishing.activeAreaId = window.__area.id;
            window.__queue([0, 0, 0]);
            stopFishing();
            window.__restore();
            cancelled = calls;
        } catch (e) { cancelled = "err " + e.message; }
        window.rollOtterLuckyCatch = orig;
        return { afterOthers, cancelled };
    }, GIVE(10) + SETUP);
    assert.equal(r.afterOthers, 0);
    assert.equal(r.cancelled, 0);
    await g.close();
});

test("Wydra: offline – dodatkowe ryby i przedmioty rozliczone raz, tylko z łowiska; nieaktywna nie dostaje", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const area = window.__area;
        const ids = [...area.basicDrops, ...area.rareDrops, ...area.treasureDrops].map(d => d.itemId);
        const run = (level, active) => {
            ensureFishingState();
            player.fishing.statistics.resourcesByArea = {}; // opanowanie obszaru nie może zmieniać wyniku kolejnych przebiegów
            getCompanionState().owned.otter.level = level;
            getCompanionState().activeId = active ? "otter" : null;
            player.fishing.isFishing = true; player.fishing.activeAreaId = area.id; player.fishing.selectedAreaId = area.id;
            player.fishing.selectedBaitId = null; player.fishing.activeBaitId = null;
            const now = Date.now(), cycleMs = Math.max(1000, area.durationSeconds * 1000);
            const savedAt = now - cycleMs * 200;
            player.fishing.cycleStartedAt = savedAt; player.fishing.cycleDurationMs = cycleMs;
            const before = {}; ids.forEach(id => { before[id] = window.__qty(id); });
            Math.random = () => 0.99;
            window.getOfflineOccurrenceCount = (c, ch) => Math.floor(c * ch / 100);
            beginOfflineCompanionStats();
            const result = processOfflineFishingProgress(savedAt, now);
            window.__restore();
            const delta = {}; ids.forEach(id => { delta[id] = window.__qty(id) - before[id]; });
            const stats = result.sections[0].stats;
            return { delta, cycles: stats.find(s => s.label === "Zakończone połowy").value, labels: stats.map(s => s.label) };
        };
        const base = run(10, false);
        const l10 = run(10, true);
        const l1 = run(1, true);
        const treasureIds = area.treasureDrops.map(d => d.itemId);
        return { base, l10, l1, treasureIds };
    }, GIVE(10) + SETUP);
    const sum = d => Object.values(d).reduce((a, b) => a + b, 0);
    const fish10 = Math.floor(r.l10.cycles * 15 / 100), item10 = Math.floor(r.l10.cycles * 5 / 100);
    assert.equal(sum(r.l10.delta) - sum(r.base.delta), fish10 + item10 + (r.l10.cycles - r.base.cycles));
    const fish1 = Math.floor(r.l1.cycles * 5 / 100);
    assert.equal(sum(r.l1.delta) - sum(r.base.delta), fish1 + (r.l1.cycles - r.base.cycles));
    assert.ok(r.l10.labels.some(l => /dodatkowe ryby/.test(l)));
    assert.ok(r.l10.labels.some(l => /dodatkowe przedmioty/.test(l)));
    assert.ok(!r.base.labels.some(l => /Szczęśliwy połów/.test(l)));
    assert.ok(!r.l1.labels.some(l => /dodatkowe przedmioty/.test(l)));
    await g.close();
});

test("Wydra: zapis/wczytanie i zmiana towarzysza nie przyznają nagród; brak nowych pól zapisu", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const area = window.__area;
        const ids = [...area.basicDrops, ...area.rareDrops, ...area.treasureDrops].map(d => d.itemId);
        const snap = () => ids.map(id => window.__qty(id)).join(",");
        const before = snap();
        saveGame(); loadGame();
        getCompanionState().activeId = null; getCompanionState().activeId = "otter";
        return { same: snap() === before, keys: Object.keys(player.companionAbilities || {}) };
    }, GIVE(10) + SETUP);
    assert.equal(r.same, true);
    assert.ok(!r.keys.includes("otter"));
    await g.close();
});

test("Wydra: karta pokazuje Szczęśliwy połów i szanse", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        showScreen("screen-companions");
        Object.keys(getCompanionState().owned).forEach(id => companionDetailOpenIds.add(id));
        const modal = document.getElementById("companion-talent-modal");
        if (modal) { modal.remove(); }
        renderCompanionsScreen();
        return document.querySelector(".companion-ability")?.textContent || "";
    }, GIVE(5));
    assert.match(r, /Szczęśliwy połów/);
    assert.match(r, /dodatkowa ryba: 15% szansy, dodatkowy przedmiot: 5% szansy/);
    await g.close();
});
