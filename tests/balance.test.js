const test = require("node:test");
const assert = require("node:assert/strict");
const { closeBrowser } = require("./helpers");
const sim = require("../tools/balanceSim");

test.after(closeBrowser);

test("balanceSim: mediana i korelacja rang", () => {
    assert.equal(sim.median([3, 1, 2]), 2);
    assert.equal(sim.median([1, 2, 3, 4]), 2.5);
    assert.equal(sim.spearman([1, 2, 3, 4], [10, 20, 30, 40]), 1);
    assert.equal(sim.spearman([1, 2, 3, 4], [40, 30, 20, 10]), -1);
});

test("balanceSim: analiza liczy wskaźnik względem mediany i wpływ sygnatur", () => {
    const row = (build, signatures, expPerHour, dps) => ({ level: 50, build, classId: build.split("_")[0], signatures, expPerHour, dps, deaths: 0 });
    const rows = [
        row("warrior_a", true, 200, 20), row("warrior_a", false, 100, 10),
        row("hunter_a", true, 100, 10), row("hunter_a", false, 100, 10),
        row("mage_a", true, 50, 5), row("mage_a", false, 50, 5)
    ];
    const a = sim.analyse(rows);
    assert.equal(a.medians[50], 100);
    assert.equal(rows.find(r => r.build === "warrior_a" && r.signatures).index, 2);
    const impact = a.signatureImpact.find(r => r.build === "warrior_a");
    assert.equal(impact.expRatio, 2);
    assert.equal(impact.dpsRatio, 2);
});

test("balans: podklasy tej samej klasy nie odstają, a sygnatury nie dominują (poz. 50 i 80)", { timeout: 120000 }, async () => {
    const { rows } = await sim.main({ levels: [50, 80], md: null, json: false, live: 0 });
    const analysis = sim.analyse(rows);

    // 10 podklas x (z sygnaturami, bez) x 2 poziomy
    assert.equal(rows.length, 40);
    rows.forEach(r => {
        assert.ok(Number.isFinite(r.expPerHour) && r.expPerHour > 0, "exp/h: " + JSON.stringify(r));
        assert.ok(Number.isFinite(r.dps) && r.dps > 0, "dps: " + JSON.stringify(r));
    });

    // Rozrzut w obrębie klasy (obecnie najwyżej ok. 1,16) – dwa razy większy oznacza błąd balansu.
    analysis.classSpread.forEach(c => {
        assert.ok(c.ratio <= 1.35, `${c.classId} poz. ${c.level}: rozrzut podklas ${c.ratio}`);
    });

    // Klasy mają zbliżone tempo postępu; poniżej 0,70 lub powyżej 1,35 to regres.
    // Strażnik może być wyżej: rzadziej ginie, a przy długim odrodzeniu (rosnącym z poziomem)
    // daje to dużo więcej czasu na walkę (w symulatorze bez mikstur ok. 1,8–2,0).
    analysis.classIndex.forEach(c => {
        const max = c.classId === "guardian" ? 2.2 : 1.35;
        assert.ok(c.index >= 0.7 && c.index <= max, `${c.classId} poz. ${c.level}: wskaźnik klasy ${c.index}`);
    });

    // Sygnatury to dodatek, nie podstawa budowy (obecnie dps 0,96–1,21).
    analysis.signatureImpact.forEach(r => {
        assert.ok(r.dpsRatio >= 0.9 && r.dpsRatio <= 1.3, `${r.build} poz. ${r.level}: wpływ na dps ${r.dpsRatio}`);
    });
});

test("balans: symulator jest deterministyczny (ten sam wynik przy tym samym ziarnie)", { timeout: 120000 }, async () => {
    const run = () => sim.main({ levels: [50], md: null, json: false, live: 0 }).then(r => JSON.stringify(r.rows));
    assert.equal(await run(), await run());
});
