const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(async () => { await closeBrowser(); });

const GIVE = (level, active = true) => `(() => {
    const state = getCompanionState();
    state.owned.bear = createOwnedEntry();
    state.owned.bear.level = ${level};
    state.activeId = ${active ? '"bear"' : "null"};
})()`;

const SETUP = `;window.__area = miningAreas.find(a => Array.isArray(a.rareDrops) && a.rareDrops.length > 0);
window.__realRandom = Math.random;
window.__queue = (values) => { const q = values.slice(); Math.random = () => q.length ? q.shift() : 0.99; };
window.__restore = () => { Math.random = window.__realRandom; };
window.__qty = (id) => getInventoryItemQuantity(id);`;

test("Niedźwiedź: pasywny bonus +50% łupu ze złotych potworów bez zmian, parametry zdolności", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        return {
            bonuses: COMPANIONS.find(c => c.id === "bear").bonuses,
            tiers: [1, 4, 5, 9, 10].map(l => getCompanionAbilityTier("bear", l))
        };
    }, GIVE(1));
    assert.deepEqual(r.bonuses, { rareLoot: 50 });
    assert.deepEqual(r.tiers.map(t => [t.extraChance, t.rareChance]), [[5, 0], [5, 0], [10, 0], [10, 0], [15, 5]]);
    await g.close();
});

test("Niedźwiedź: progi szansy na dodatkowy surowiec na poz. 1/5/10 i rzadki materiał tylko na poz. 10", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const basic = window.__area.basicDrops[0];
        const out = {};
        [1, 5, 10].forEach(level => {
            getCompanionState().owned.bear.level = level;
            const roll = (extraRoll, rareRoll) => {
                window.__queue([extraRoll, rareRoll, 0]);
                const res = rollBearMightyStrike(window.__area, basic);
                window.__restore();
                return res ? { extra: res.extra, rare: !!res.rareDrop } : null;
            };
            const chance = level === 1 ? 5 : level === 5 ? 10 : 15;
            out[level] = {
                hit: roll((chance - 0.01) / 100, 0.99),
                miss: roll(chance / 100, 0.99),
                rareAlways: roll(0.99, 0)
            };
        });
        out.rare10 = (() => { getCompanionState().owned.bear.level = 10;
            window.__queue([0.99, 0.0499, 0]); const a = rollBearMightyStrike(window.__area, basic); window.__restore();
            window.__queue([0.99, 0.05, 0]); const b = rollBearMightyStrike(window.__area, basic); window.__restore();
            return { hit: !!(a && a.rareDrop), miss: b === null }; })();
        return out;
    }, GIVE(1) + SETUP);
    [1, 5, 10].forEach(l => {
        assert.deepEqual(r[l].hit, { extra: true, rare: l === 10 && false }, "poz. " + l + " trafienie");
        assert.equal(r[l].miss, null, "poz. " + l + " pudło");
    });
    assert.equal(r[1].rareAlways, null);
    assert.equal(r[5].rareAlways, null);
    assert.deepEqual(r[10].rareAlways, { extra: false, rare: true });
    assert.deepEqual(r.rare10, { hit: true, miss: true });
    await g.close();
});

test("Niedźwiedź: efekty niezależne – tylko surowiec, tylko rzadki, oba, żaden (poz. 10)", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const basic = window.__area.basicDrops[0];
        const run = (rolls) => { window.__queue(rolls); const res = rollBearMightyStrike(window.__area, basic); window.__restore();
            return res ? { extra: res.extra, rare: !!res.rareDrop } : null; };
        return { only: run([0, 0.99, 0]), rareOnly: run([0.99, 0, 0]), both: run([0, 0, 0]), none: run([0.99, 0.99, 0]) };
    }, GIVE(10) + SETUP);
    assert.deepEqual(r.only, { extra: true, rare: false });
    assert.deepEqual(r.rareOnly, { extra: false, rare: true });
    assert.deepEqual(r.both, { extra: true, rare: true });
    assert.equal(r.none, null);
    await g.close();
});

test("Niedźwiedź: nieaktywny nie działa, podgląd rzutu nie zmienia ekwipunku", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const basic = window.__area.basicDrops[0];
        getCompanionState().activeId = null;
        window.__queue([0, 0, 0]);
        const inactive = rollBearMightyStrike(window.__area, basic);
        window.__restore();
        getCompanionState().activeId = "bear";
        const before = window.__qty(basic.itemId);
        window.__queue([0, 0, 0]);
        rollBearMightyStrike(window.__area, basic);
        window.__restore();
        return { inactive, unchanged: window.__qty(basic.itemId) === before };
    }, GIVE(10) + SETUP);
    assert.equal(r.inactive, null);
    assert.equal(r.unchanged, true);
    await g.close();
});

test("Niedźwiedź: cykl online – dodatkowy surowiec tego samego rodzaju, stackowanie, rzadki materiał, brak wpływu poza górnictwem", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const area = window.__area;
        // Bez Niedźwiedzia (0.99 wszędzie): jeden surowiec.
        const run = (rolls) => {
            const orig = window.rollBearMightyStrike;
            window.rollBearMightyStrike = function () { window.__queue(rolls); try { return orig.apply(this, arguments); } finally { Math.random = () => 0.99; } };
            Math.random = () => 0.99;
            const before = {}; [...area.basicDrops, ...area.rareDrops].forEach(d => { before[d.itemId] = window.__qty(d.itemId); });
            completeMiningCycle(area);
            window.rollBearMightyStrike = orig; window.__restore();
            const delta = {}; Object.keys(before).forEach(id => { const d = window.__qty(id) - before[id]; if (d) { delta[id] = d; } });
            return { delta, result: player.mining.lastResult.resources.map(x => x.itemId) };
        };
        const none = run([0.99, 0.99, 0]);
        const extra = run([0, 0.99, 0]);
        const both = run([0, 0, 0]);
        const basicIds = area.basicDrops.map(d => d.itemId), rareIds = area.rareDrops.map(d => d.itemId);
        return { none, extra, both, basicIds, rareIds };
    }, GIVE(10) + SETUP);
    const sum = d => Object.values(d).reduce((a, b) => a + b, 0);
    assert.equal(sum(r.none.delta), 1);
    assert.equal(sum(r.extra.delta), 2, "dodatkowy surowiec");
    const mainItem = Object.keys(r.extra.delta)[0];
    assert.equal(Object.keys(r.extra.delta).length, 1, "ten sam rodzaj surowca (stack)");
    assert.equal(r.extra.delta[mainItem], 2);
    assert.ok(r.basicIds.includes(mainItem));
    assert.equal(sum(r.both.delta), 3);
    assert.ok(Object.keys(r.both.delta).some(id => r.rareIds.includes(id)), "rzadki materiał z tabeli obszaru");
    await g.close();
});

test("Niedźwiedź: zielarstwo i rybołówstwo nie wywołują zdolności", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const orig = window.rollBearMightyStrike; let calls = 0;
        window.rollBearMightyStrike = function () { calls++; return orig.apply(this, arguments); };
        try { completeHerbalismCycle(herbalismAreas[0]); } catch (e) { }
        try { completeFishingCycle(fishingAreas[0]); } catch (e) { }
        window.rollBearMightyStrike = orig;
        return calls;
    }, GIVE(10) + SETUP);
    assert.equal(r, 0);
    await g.close();
});

test("Niedźwiedź: offline – dodatkowe surowce i rzadkie materiały rozliczone raz, nieaktywny nie dostaje, zwykły przebieg nie jest zmieniony", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const area = window.__area;
        const run = (level, active) => {
            ensureMiningState();
            player.mining.statistics.resourcesByArea = {}; // opanowanie obszaru nie może zmieniać wyniku kolejnych przebiegów
            getCompanionState().owned.bear.level = level;
            getCompanionState().activeId = active ? "bear" : null;
            player.mining.isMining = true; player.mining.activeAreaId = area.id;
            const now = Date.now(), cycleMs = Math.max(1000, area.durationSeconds * 1000);
            const savedAt = now - cycleMs * 200;
            player.mining.cycleStartedAt = savedAt; player.mining.cycleDurationMs = cycleMs;
            const ids = [...area.basicDrops, ...area.rareDrops].map(d => d.itemId);
            const before = {}; ids.forEach(id => { before[id] = window.__qty(id); });
            Math.random = () => 0.99;
            window.getOfflineOccurrenceCount = (c, ch) => Math.floor(c * ch / 100);
            beginOfflineCompanionStats();
            const result = processOfflineMiningProgress(savedAt, now);
            window.__restore();
            const delta = {}; ids.forEach(id => { delta[id] = window.__qty(id) - before[id]; });
            const cycles = result.sections[0].stats.find(s => s.label === "Ukończone cykle").value;
            const labels = result.sections[0].stats.map(s => s.label);
            return { delta, cycles, labels };
        };
        const base = run(10, false);
        const l10 = run(10, true);
        const l1 = run(1, true);
        return { base, l10, l1, basicIds: area.basicDrops.map(d => d.itemId), rareIds: area.rareDrops.map(d => d.itemId) };
    }, GIVE(10) + SETUP);
    const sum = d => Object.values(d).reduce((a, b) => a + b, 0);
    assert.ok(r.base.cycles >= 100);
    const extra10 = Math.floor(r.l10.cycles * 15 / 100), rare10 = Math.floor(r.l10.cycles * 5 / 100);
    assert.equal(sum(r.l10.delta) - sum(r.base.delta), extra10 + rare10 + (r.l10.cycles - r.base.cycles));
    const extra1 = Math.floor(r.l1.cycles * 5 / 100);
    assert.equal(sum(r.l1.delta) - sum(r.base.delta), extra1 + (r.l1.cycles - r.base.cycles));
    assert.ok(r.l10.labels.some(l => /Potężne uderzenie: dodatkowe surowce/.test(l)));
    assert.ok(r.l10.labels.some(l => /rzadkie materiały/.test(l)));
    assert.ok(!r.base.labels.some(l => /Potężne uderzenie/.test(l)));
    assert.ok(!r.l1.labels.some(l => /rzadkie materiały/.test(l)));
    await g.close();
});

test("Niedźwiedź: odświeżenie (zapis/wczytanie) i zmiana towarzysza nie przyznają nagród; zdolność nie dodaje pól zapisu", async () => {
    const g = await openGame({ seed: 1 });
    const r = await g.evaluate((code) => {
        eval(code);
        const area = window.__area;
        const ids = [...area.basicDrops, ...area.rareDrops].map(d => d.itemId);
        const snap = () => ids.map(id => window.__qty(id)).join(",");
        const before = snap();
        saveGame(); loadGame();
        getCompanionState().activeId = null; getCompanionState().activeId = "bear";
        return { same: snap() === before, keys: Object.keys(player.companionAbilities || {}) };
    }, GIVE(10) + SETUP);
    assert.equal(r.same, true);
    assert.ok(!r.keys.includes("bear"));
    await g.close();
});

test("Niedźwiedź: karta pokazuje Potężne uderzenie i szanse", async () => {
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
    assert.match(r, /Potężne uderzenie/);
    assert.match(r, /dodatkowy surowiec: 15% szansy, rzadki materiał: 5% szansy/);
    await g.close();
});
