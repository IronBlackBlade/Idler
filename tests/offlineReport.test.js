const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");
const sim = require("../tools/balanceSim");

test.after(closeBrowser);

/* Buduje standardową postać z symulatora balansu i zwraca wiersze sekcji „Polowanie” raportu. */
async function huntingStats(subclassId, classId, signatures) {
    const g = await openGame({ seed: 1 });
    const stats = await g.evaluate(({ src, cfg }) => {
        eval("(" + src + ")")(cfg);
        player.combatCooldownUntil = 0;
        player.locationChangeCooldownUntil = 0;
        player.hp = getDerivedStats().maxHp;
        startFight();
        const summary = simulateOfflineProgress(3600, "combat");
        const hunt = summary.sections.find(section => /Polowanie/.test(section.title));
        return Object.fromEntries(hunt.stats.map(stat => [stat.label, stat.value]));
    }, {
        src: sim.measureInPage.toString(),
        cfg: {
            classId, subclassId, level: 60, signatures,
            mainStat: sim.MAIN_STAT[classId], mainShare: sim.MAIN_SHARE[classId],
            weapon: sim.WEAPON_BY_CLASS[classId], mode: "offline"
        }
    });
    assert.deepEqual(g.pageErrors, []);
    await g.close();
    return stats;
}

test("raport polowania: sygnatura Wojownika pokazuje bonus do zadawanych obrażeń", async () => {
    const withSig = await huntingStats("warrior_berserker", "warrior", true);
    assert.match(withSig["Sygnatury: zadawane obrażenia"], /^\+\d+(\.\d)?%$/);
    assert.ok(parseFloat(withSig["Sygnatury: zadawane obrażenia"]) > 5);

    const without = await huntingStats("warrior_berserker", "warrior", false);
    assert.equal(without["Sygnatury: zadawane obrażenia"], undefined, "bez sygnatur nie ma wiersza");
});

test("raport polowania: sygnatura Strażnika pokazuje mniejsze otrzymywane obrażenia", async () => {
    const stats = await huntingStats("guardian_bastion", "guardian", true);
    assert.match(stats["Sygnatury: otrzymywane obrażenia"], /^-\d+(\.\d)?%$/);
    assert.equal(
        (await huntingStats("guardian_bastion", "guardian", false))["Sygnatury: otrzymywane obrażenia"],
        undefined
    );
});

test("raport polowania: sygnatura Łotrzyka pokazuje leczenie", async () => {
    const stats = await huntingStats("rogue_assassin", "rogue", true);
    assert.ok(stats["Leczenie z sygnatur"] > 0, "leczenie z sygnatur powinno być dodatnie");
});

test("okno raportu: pokazuje czas, sekcje i wartości z prefiksem, a przycisk je zamyka", async () => {
    const g = await openGame({ keepOverlays: true });
    const r = await g.evaluate(() => {
        const summary = {
            durationMilliseconds: 3 * 3600 * 1000 + 25 * 60 * 1000,
            sections: [
                { icon: "⚔️", title: "Polowanie — Las", stats: [{ label: "EXP bohatera", value: 1500, prefix: "+" }, { label: "Poziom bohatera", value: "40 → 41" }], items: [] },
                { icon: "⛏️", title: "Kopanie", stats: [{ label: "Cykle", value: 12 }], items: [] }
            ]
        };
        const shown = showOfflineSummary(summary);
        const overlay = document.getElementById("offline-summary-overlay");
        const out = {
            shown,
            hidden: overlay.hidden,
            duration: document.getElementById("offline-summary-duration").textContent,
            text: document.getElementById("offline-summary-content").textContent,
            bodyClass: document.body.classList.contains("offline-summary-open")
        };
        document.getElementById("offline-summary-continue-button").click();
        out.hiddenAfter = overlay.hidden;
        out.bodyClassAfter = document.body.classList.contains("offline-summary-open");
        return out;
    });
    assert.equal(r.shown, true);
    assert.equal(r.hidden, false);
    assert.equal(r.duration, "Nieobecność: 3 godz. 25 min");
    assert.match(r.text, /Polowanie — Las/);
    assert.match(r.text, /\+1,?5\s?(k|tys)?/i);
    assert.match(r.text, /40 → 41/);
    assert.match(r.text, /Kopanie/);
    assert.equal(r.bodyClass, true);
    assert.equal(r.hiddenAfter, true);
    assert.equal(r.bodyClassAfter, false);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("okno raportu: puste sekcje nie otwierają okna; Escape je zamyka", async () => {
    const g = await openGame({ keepOverlays: true });
    const r = await g.evaluate(() => {
        const empty = showOfflineSummary({ durationMilliseconds: 1e7, sections: [] });
        const nul = showOfflineSummary(null);
        showOfflineSummary({ durationMilliseconds: 1e7, sections: [{ icon: "🌙", title: "Test", stats: [] }] });
        const overlay = document.getElementById("offline-summary-overlay");
        const open = !overlay.hidden;
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        return { empty, nul, open, closed: overlay.hidden };
    });
    assert.equal(r.empty, false);
    assert.equal(r.nul, false);
    assert.equal(r.open, true);
    assert.equal(r.closed, true);
    await g.close();
});

test("czas nieobecności jest formatowany czytelnie", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => [0, 45_000, 60_000, 3_600_000, 90_061_000, -5, "x"].map(formatOfflineSummaryDuration));
    assert.deepEqual(r, ["0 sek.", "45 sek.", "1 min", "1 godz.", "1 d 1 godz. 1 min", "0 sek.", "0 sek."]);
    await g.close();
});

test("historia raportów: zapisuje wpisy od najnowszego i trzyma najwyżej 20", async () => {
    const g = await openGame({ keepOverlays: true });
    const r = await g.evaluate(() => {
        player.offlineSummaryHistory = [];
        for (let i = 1; i <= 25; i++) {
            showOfflineSummary({ durationMilliseconds: i * 60_000, sections: [{ icon: "🌙", title: "Wpis " + i, stats: [] }] });
        }
        const list = document.getElementById("hero-offline-history-list");
        return {
            length: player.offlineSummaryHistory.length,
            newest: player.offlineSummaryHistory[0].sections[0].title,
            oldest: player.offlineSummaryHistory[19].sections[0].title,
            rendered: list ? list.querySelectorAll("details").length : -1
        };
    });
    assert.equal(r.length, 20);
    assert.equal(r.newest, "Wpis 25");
    assert.equal(r.oldest, "Wpis 6");
    assert.equal(r.rendered, 20);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("start gry po godzinie nieobecności: okno raportu otwiera się samo i trafia do historii", async () => {
    const g0 = await openGame();
    const save = JSON.parse(await g0.evaluate(() => {
        player.level = 10;
        player.hp = getDerivedStats().maxHp;
        startFight();
        saveGame();
        return localStorage.getItem("idler_save");
    }));
    await g0.close();
    save.time = new Date("2026-01-15T11:00:00Z").getTime(); // gra startuje o 12:00
    save.currentActivity = "combat";

    const g = await openGame({ storage: { idler_save: JSON.stringify(save) }, keepOverlays: true });
    const r = await g.evaluate(() => ({
        hidden: document.getElementById("offline-summary-overlay").hidden,
        duration: document.getElementById("offline-summary-duration").textContent,
        text: document.getElementById("offline-summary-content").textContent,
        history: (player.offlineSummaryHistory || []).length
    }));
    assert.equal(r.hidden, false, "okno raportu powinno się otworzyć");
    assert.match(r.duration, /1 godz\./);
    assert.match(r.text, /Polowanie/);
    assert.equal(r.history, 1);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("okno raportu: ukrywa wiersze z zerem, ale nie dane w historii", async () => {
    const g = await openGame({ keepOverlays: true });
    const r = await g.evaluate(() => {
        showOfflineSummary({
            durationMilliseconds: 7200000,
            sections: [{
                icon: "⚔️", title: "Polowanie",
                stats: [
                    { label: "Zaklęcia ofensywne", value: 0 },
                    { label: "Redukcja z bariery", value: "0.0%" },
                    { label: "Opanowanie lokacji", value: "0%" },
                    { label: "Pokonani przeciwnicy", value: 266 },
                    { label: "Silni przeciwnicy", value: "10%" }
                ],
                items: []
            }]
        });
        const rows = [...document.querySelectorAll("#offline-summary-content .offline-summary-stat span")].map(e => e.textContent);
        return { rows, saved: player.offlineSummaryHistory[0].sections[0].stats.length };
    });
    assert.deepEqual(r.rows, ["Pokonani przeciwnicy", "Silni przeciwnicy"]);
    assert.equal(r.saved, 5, "historia trzyma pełne dane");
    await g.close();
});

test("raport offline: czas jest tylko w nagłówku, a „na godzinę” tylko gdy nieobecność różni się od godziny", async () => {
    const labels = async seconds => {
        const g = await openGame();
        const out = await g.evaluate(s => {
            player.level = 10;
            player.hp = getDerivedStats().maxHp;
            startFight();
            return simulateOfflineProgress(s, "combat").sections[0].stats.map(stat => stat.label);
        }, seconds);
        await g.close();
        return out;
    };
    const oneHour = await labels(3600);
    assert.ok(!oneHour.includes("Czas offline"));
    assert.ok(!oneHour.includes("EXP na godzinę"), "przy godzinie powtarzałoby sumę");

    const fourHours = await labels(4 * 3600);
    assert.ok(fourHours.includes("EXP na godzinę"));
    assert.ok(!fourHours.includes("Czas offline"));
});

test("sekcja polowania nie powtarza EXP i poziomu z podsumowania", async () => {
    const g = await openGame();
    const labels = await g.evaluate(() => {
        player.level = 10;
        player.hp = getDerivedStats().maxHp;
        startFight();
        const summary = simulateOfflineProgress(3600, "combat");
        return summary.sections.find(s => /Polowanie/.test(s.title)).stats.map(stat => stat.label);
    });
    assert.ok(!labels.includes("EXP bohatera"));
    assert.ok(!labels.includes("Nowy poziom bohatera"));
    assert.ok(labels.includes("Złoto"));
    await g.close();
});
