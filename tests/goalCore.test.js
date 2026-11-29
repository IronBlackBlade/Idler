/* Testy wyboru „następnego celu” – samym Node. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { chooseNextGoal } = require("../js/core/goalCore.js");

const locations = [
    { id: "forest", name: "Las", requiredLevel: 1 },
    { id: "cave", name: "Jaskinia", requiredLevel: 10 },
    { id: "ruins", name: "Ruiny", requiredLevel: 20 }
];

const dungeons = [
    { id: "goblin", name: "Kryjówka Goblinów", icon: "🗝️", recommendedLevel: 10, locationId: "forest", bossName: "Herszt", hasKey: false, completed: false },
    { id: "kobold", name: "Tunele Koboldów", icon: "⛏️", recommendedLevel: 20, locationId: "cave", bossName: "Król", hasKey: false, completed: false }
];

const base = (over) => ({
    level: 1,
    exp: 0,
    expToNextLevel: 100,
    classId: null,
    classUnlockLevel: 10,
    subclassId: null,
    subclassUnlockLevel: 50,
    attributePoints: 0,
    skillPoints: 0,
    currentLocationId: "forest",
    currentLocationPenaltyPercent: 0,
    locations,
    dungeons: [],
    sets: [],
    ...over
});

test("brak/zły snapshot → brak celu, bez błędu", () => {
    assert.equal(chooseNextGoal(null), null);
    assert.equal(chooseNextGoal(undefined), null);
    assert.equal(chooseNextGoal("x"), null);
    assert.equal(chooseNextGoal({}), null);
});

test("świeża postać: cel to odblokowanie pierwszej kolejnej lokacji z paskiem postępu", () => {
    const g = chooseNextGoal(base({}));
    assert.equal(g.type, "nextLocation");
    assert.match(g.title, /Jaskinia/);
    assert.match(g.detail, /1 \/ 10/);
    assert.equal(g.progress, 0);
    assert.deepEqual(g.action, { kind: "screen", screen: "screen-hunting" });
});

test("pasek postępu lokacji rośnie z poziomem i EXP, nigdy poza 0..1", () => {
    const p1 = chooseNextGoal(base({ level: 5, exp: 0 })).progress;
    const p2 = chooseNextGoal(base({ level: 5, exp: 50 })).progress;
    const p3 = chooseNextGoal(base({ level: 9, exp: 99 })).progress;
    assert.ok(p2 > p1 && p3 > p2 && p3 <= 1);
    assert.ok(chooseNextGoal(base({ level: 9, exp: 1e9 })).progress <= 1);
});

test("poziom 10 bez klasy: wybór klasy ma pierwszeństwo", () => {
    const g = chooseNextGoal(base({ level: 10, attributePoints: 50 }));
    assert.equal(g.type, "class");
    assert.deepEqual(g.action, { kind: "heroTab", tab: "attributes" });
});

test("klasa wybrana, poziom 50: cel to podklasa; po wyborze znika", () => {
    assert.equal(chooseNextGoal(base({ level: 50, classId: "warrior" })).type, "subclass");
    assert.notEqual(chooseNextGoal(base({ level: 50, classId: "warrior", subclassId: "berserker" }))?.type, "subclass");
    assert.notEqual(chooseNextGoal(base({ level: 49, classId: "warrior" }))?.type, "subclass");
});

test("mamy klucz i poziom: wejście do lochu wygrywa z resztą (poza klasą)", () => {
    const d = dungeons.map((x) => (x.id === "goblin" ? { ...x, hasKey: true } : x));
    const g = chooseNextGoal(base({ level: 12, classId: "warrior", dungeons: d, attributePoints: 20 }));
    assert.equal(g.type, "dungeon");
    assert.match(g.title, /Kryjówka/);
    assert.equal(g.action.screen, "screen-dungeons");
});

test("klucz jest, ale poziom za niski: nie proponujemy wejścia", () => {
    const d = dungeons.map((x) => (x.id === "kobold" ? { ...x, hasKey: true } : x));
    assert.notEqual(chooseNextGoal(base({ level: 12, classId: "warrior", dungeons: d }))?.type, "dungeon");
});

test("ukończony loch nie jest już celem", () => {
    const d = dungeons.map((x) => ({ ...x, hasKey: true, completed: true }));
    assert.notEqual(chooseNextGoal(base({ level: 30, classId: "warrior", dungeons: d }))?.type, "dungeon");
});

test("karana stara lokacja: cel to przejście do najnowszej odblokowanej", () => {
    const g = chooseNextGoal(base({ level: 25, classId: "warrior", currentLocationId: "cave", currentLocationPenaltyPercent: 30 }));
    assert.equal(g.type, "location");
    assert.match(g.title, /Ruiny/);
    assert.match(g.detail, /30%/);
});

test("stara lokacja bez kary nie nagabuje", () => {
    const g = chooseNextGoal(base({ level: 11, classId: "warrior", currentLocationId: "forest", currentLocationPenaltyPercent: 0 }));
    assert.notEqual(g.type, "location");
});

test("nierozdane punkty: progi, a cel kieruje do właściwej zakładki", () => {
    const few = chooseNextGoal(base({ level: 11, classId: "warrior", attributePoints: 4, skillPoints: 1 }));
    assert.notEqual(few.type, "points");
    const attr = chooseNextGoal(base({ level: 11, classId: "warrior", attributePoints: 10 }));
    assert.equal(attr.type, "points");
    assert.equal(attr.action.tab, "attributes");
    const skill = chooseNextGoal(base({ level: 11, classId: "warrior", skillPoints: 3 }));
    assert.equal(skill.action.tab, "skills");
    assert.match(chooseNextGoal(base({ level: 11, classId: "warrior", attributePoints: 5, skillPoints: 2 })).detail, /5 pkt atrybutów i 2 pkt umiejętności/);
});

test("brak klucza do osiągalnego lochu: cel to pokonać bossa w lokacji", () => {
    const g = chooseNextGoal(base({ level: 12, classId: "warrior", dungeons, currentLocationId: "cave" }));
    assert.equal(g.type, "dungeonKey");
    assert.match(g.title, /Kryjówka/);
    assert.match(g.detail, /Herszt/);
    assert.match(g.detail, /Las/);
});

test("zestaw: wybieramy ten najbardziej skompletowany i pokazujemy braki", () => {
    const sets = [
        { id: "a", name: "A", icon: "🌿", owned: 1, total: 6, missingNames: ["x"] },
        { id: "b", name: "B", icon: "👺", owned: 4, total: 6, missingNames: ["Hełm", "Buty", "Rękawice"] },
        { id: "c", name: "C", icon: "❄️", owned: 6, total: 6, missingNames: [] },
        { id: "d", name: "D", icon: "🔥", owned: 0, total: 6, missingNames: ["y"] }
    ];
    const g = chooseNextGoal(base({ level: 100, classId: "warrior", subclassId: "x", locations: [{ id: "forest", name: "Las", requiredLevel: 1 }], sets }));
    assert.equal(g.type, "set");
    assert.match(g.title, /B/);
    assert.match(g.detail, /4 \/ 6.*Hełm, Buty/);
    assert.ok(Math.abs(g.progress - 4 / 6) < 1e-9);
});

test("wszystko zrobione: brak celu", () => {
    const g = chooseNextGoal(base({ level: 100, classId: "warrior", subclassId: "x", locations: [{ id: "forest", name: "Las", requiredLevel: 1 }] }));
    assert.equal(g, null);
});

test("kolejność ważności jest stała: klasa > podklasa > loch > przejście > punkty > klucz > lokacja", () => {
    const d = dungeons.map((x) => (x.id === "goblin" ? { ...x, hasKey: true } : x));
    const full = base({ level: 60, attributePoints: 50, skillPoints: 9, currentLocationId: "cave", currentLocationPenaltyPercent: 40, dungeons: d });
    assert.equal(chooseNextGoal(full).type, "class");
    full.classId = "warrior";
    assert.equal(chooseNextGoal(full).type, "subclass");
    full.subclassId = "x";
    assert.equal(chooseNextGoal(full).type, "dungeon");
    d[0].completed = true;
    assert.equal(chooseNextGoal(full).type, "location");
    full.currentLocationPenaltyPercent = 0;
    assert.equal(chooseNextGoal(full).type, "points");
    full.attributePoints = 0;
    full.skillPoints = 0;
    assert.equal(chooseNextGoal(full).type, "dungeonKey");
});

test("śmieciowe wartości w snapshocie nie rzucają błędów", () => {
    assert.doesNotThrow(() =>
        chooseNextGoal({ level: "x", locations: [{ id: 1, requiredLevel: "abc" }], dungeons: [{}], sets: [{ owned: "a" }], attributePoints: null })
    );
});
