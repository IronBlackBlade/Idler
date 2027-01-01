const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

/* Pomocnik: zlicza powiadomienia Bestiariusza po stronie gry. */
const SPY = `(() => {
    window.__notes = [];
    const original = showNotification;
    showNotification = (text, type) => { window.__notes.push(text); return original(text, type); };
    player.codex = { unlocked: true, discovered: {}, seen: {}, bestiary: {} };
    ensureCodexState();
})()`;

test("lore pokrywa wszystkich przeciwników i bossów z gry, bez duplikatów i bez wymyślonych ID", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const gameIds = [];
        const bosses = [];
        Object.values(locations).forEach(l => {
            l.enemies.forEach(e => gameIds.push(e.id));
            gameIds.push(l.boss.id);
            bosses.push(l.boss.id);
        });
        Object.values(dungeons).forEach(d => d.rooms.forEach(room => {
            gameIds.push(room.id);
            if (room.isBoss) bosses.push(room.id);
        }));
        const loreIds = Object.keys(BESTIARY_LORE);
        const categories = BESTIARY_CATEGORIES.map(c => c.id);
        const badType = loreIds.filter(id => !categories.includes(BESTIARY_LORE[id].type));
        const emptyText = loreIds.filter(id => {
            const lore = BESTIARY_LORE[id];
            return [...Object.values(lore.encounter), ...Object.values(lore.defeat).filter(v => v !== null)]
                .some(text => typeof text !== "string" || text.trim().length < 5);
        });
        const bossMismatch = loreIds.filter(id => BESTIARY_LORE[id].isBoss !== bosses.includes(id));
        const badRegion = loreIds.filter(id => BESTIARY_LORE[id].regions.some(region => !locations[region]));
        const statKeys = loreIds.filter(id => /hp|attack|gold|exp|loot/i.test(Object.keys(BESTIARY_LORE[id]).join(",")));
        const missing = gameIds.filter(id => !BESTIARY_LORE[id]);
        const extra = loreIds.filter(id => !gameIds.includes(id));
        return {
            game: gameIds.length,
            unique: new Set(gameIds).size,
            lore: loreIds.length,
            bossCount: loreIds.filter(id => BESTIARY_LORE[id].isBoss).length,
            missing, extra, badType, emptyText, bossMismatch, badRegion, statKeys,
            categoriesUsed: [...new Set(loreIds.map(id => BESTIARY_LORE[id].type))].sort(),
            json: JSON.stringify(BESTIARY_LORE)
        };
    });
    assert.deepEqual(r.missing, []);
    assert.deepEqual(r.extra, []);
    assert.equal(r.game, r.unique, "ID w grze są unikalne");
    assert.equal(r.lore, 110);
    assert.equal(r.bossCount, 20);
    assert.deepEqual(r.badType, []);
    assert.deepEqual(r.emptyText, []);
    assert.deepEqual(r.bossMismatch, []);
    assert.deepEqual(r.badRegion, []);
    assert.deepEqual(r.statKeys, []);
    assert.deepEqual(r.categoriesUsed, ["anomaly", "construct", "flow", "nature", "undead"]);
    assert.doesNotMatch(r.json, /krasnolud/i);
    await g.close();
});

test("pierwsze spotkanie: wpis się odblokowuje, jedno powiadomienie, kolejne spotkania tylko liczą", async () => {
    const g = await openGame();
    const r = await g.evaluate(`(() => {
        ${SPY};
        const enemy = locations.forest.enemies[0];
        recordBestiaryEncounter(enemy, "forest");
        recordBestiaryEncounter(enemy, "forest");
        recordBestiaryEncounter(enemy, "forest");
        return { notes: window.__notes.slice(), record: player.codex.bestiary[enemy.id] };
    })()`);
    assert.deepEqual(r.notes, ["🐾 Nowe odkrycie w Bestiariuszu!"]);
    assert.equal(r.record.status, "encountered");
    assert.equal(r.record.encounters, 3);
    assert.equal(r.record.firstDefeatAt, null);
    await g.close();
});

test("pokonanie po spotkaniu: zbadany, jedno powiadomienie, status nie cofa się", async () => {
    const g = await openGame();
    const r = await g.evaluate(`(() => {
        ${SPY};
        const enemy = locations.forest.enemies[1];
        recordBestiaryEncounter(enemy, "forest");
        recordBestiaryKill(enemy, "normal", "forest");
        recordBestiaryKill(enemy, "normal", "forest");
        recordBestiaryEncounter(enemy, "forest");
        return { notes: window.__notes.slice(), status: getCodexBestiaryStatus(enemy.id) };
    })()`);
    assert.deepEqual(r.notes, ["🐾 Nowe odkrycie w Bestiariuszu!", "🔍 Stworzenie zbadane!"]);
    assert.equal(r.status, "defeated");
    await g.close();
});

test("pokonanie przed spotkaniem (np. offline) poprawnie obsługuje oba zdarzenia", async () => {
    const g = await openGame();
    const r = await g.evaluate(`(() => {
        ${SPY};
        const enemy = locations.cave.enemies[0];
        recordBestiaryKills(enemy, "normal", 5, "cave");
        recordBestiaryEncounter(enemy, "cave");
        return { notes: window.__notes.slice(), record: player.codex.bestiary[enemy.id] };
    })()`);
    assert.deepEqual(r.notes, ["🔍 Stworzenie zbadane!"]);
    assert.equal(r.record.status, "defeated");
    assert.ok(r.record.firstEncounterAt);
    assert.ok(r.record.firstDefeatAt);
    await g.close();
});

test("bossowie lokacji i lochów mają własne powiadomienia", async () => {
    const g = await openGame();
    const r = await g.evaluate(`(() => {
        ${SPY};
        const boss = locations.forest.boss;
        const dungeonBoss = dungeons.goblinHideout.rooms.find(room => room.isBoss);
        recordBestiaryEncounter(boss, "forest");
        recordBestiaryEncounter(boss, "forest");
        recordBestiaryKill(boss, "boss", "forest");
        recordBestiaryEncounter({ id: dungeonBoss.id, name: dungeonBoss.name }, "forest");
        return { notes: window.__notes.slice() };
    })()`);
    assert.deepEqual(r.notes, [
        "👑 Nowy wpis bossa!",
        "📖 Historia przeciwnika została uzupełniona!",
        "👑 Nowy wpis bossa!"
    ]);
    await g.close();
});

test("przy zablokowanym Kodeksie postęp się zapisuje, ale bez powiadomień", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        window.__notes = [];
        const original = showNotification;
        showNotification = (text, type) => { window.__notes.push(text); return original(text, type); };
        const enemy = locations.forest.enemies[0];
        recordBestiaryEncounter(enemy, "forest");
        return { notes: window.__notes.length, status: getCodexBestiaryStatus(enemy.id), unlocked: isCodexUnlocked() };
    });
    assert.equal(r.unlocked, false);
    assert.equal(r.notes, 0);
    assert.equal(r.status, "encountered");
    await g.close();
});

test("postęp Bestiariusza zachowuje się po zapisie i wczytaniu, bez nowych powiadomień", async () => {
    const g = await openGame();
    const r = await g.evaluate(`(() => {
        ${SPY};
        const enemy = locations.ice.enemies[0];
        recordBestiaryEncounter(enemy, "ice");
        recordBestiaryKill(enemy, "normal", "ice");
        saveGame();
        const before = window.__notes.length;
        loadGame();
        recordBestiaryEncounter(enemy, "ice");
        recordBestiaryKill(enemy, "normal", "ice");
        return { before, after: window.__notes.length, status: getCodexBestiaryStatus(enemy.id),
            saved: JSON.parse(localStorage.getItem("idler_save")).player.codex.bestiary[enemy.id].status };
    })()`);
    assert.equal(r.status, "defeated");
    assert.equal(r.saved, "defeated");
    assert.equal(r.after, r.before);
    await g.close();
});

test("stary zapis: spotkania i pokonania z Dziennika są przeniesione po cichu", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        window.__notes = [];
        const original = showNotification;
        showNotification = (text, type) => { window.__notes.push(text); return original(text, type); };
        const met = locations.cave.enemies[1];
        const beaten = locations.cave.enemies[2];
        recordBestiaryEncounter(met, "cave");
        recordBestiaryKills(beaten, "normal", 3, "cave");
        saveGame();
        const save = JSON.parse(localStorage.getItem("idler_save"));
        delete save.player.codex;
        localStorage.setItem("idler_save", JSON.stringify(save));
        window.__notes = [];
        loadGame();
        return {
            met: getCodexBestiaryStatus(met.id),
            beaten: getCodexBestiaryStatus(beaten.id),
            other: getCodexBestiaryStatus(locations.cave.enemies[3].id),
            notes: window.__notes.length
        };
    });
    assert.equal(r.met, "encountered");
    assert.equal(r.beaten, "defeated");
    assert.equal(r.other, "unknown");
    assert.equal(r.notes, 0);
    await g.close();
});

test("ekran Bestiariusza: nieznane są ukryte, spotkane pokazują wygląd, zbadane pełną historię", async () => {
    const g = await openGame();
    const r = await g.evaluate(`(() => {
        ${SPY};
        const met = locations.forest.enemies[0];
        const beaten = locations.forest.enemies[1];
        recordBestiaryEncounter(met, "forest");
        recordBestiaryKill(beaten, "normal", "forest");
        openCodexSection("bestiary");
        showScreen("screen-codex");
        const root = document.getElementById("codex-content");
        const text = root.textContent;
        return {
            cards: root.querySelectorAll(".codex-bestiary-card").length,
            summary: root.querySelector(".codex-bestiary-summary").textContent,
            text,
            metLore: BESTIARY_LORE[met.id], beatenLore: BESTIARY_LORE[beaten.id],
            unknownName: locations.forest.enemies[2].name
        };
    })()`);
    assert.equal(r.cards, 2);
    assert.match(r.summary, /Odkryto 2 z 110, zbadano 1/);
    assert.match(r.text, /Nieznane stworzenia: 108/);
    assert.ok(r.text.includes(r.metLore.encounter.look));
    assert.ok(!r.text.includes(r.metLore.defeat.origin));
    assert.ok(r.text.includes(r.beatenLore.defeat.origin));
    assert.ok(!r.text.includes(r.unknownName));
    await g.close();
});

test("filtry Bestiariusza: kategoria, region i rodzaj", async () => {
    const g = await openGame();
    const r = await g.evaluate(`(() => {
        ${SPY};
        recordBestiaryKill(locations.forest.enemies[0], "normal", "forest");
        recordBestiaryKill(locations.forest.boss, "boss", "forest");
        recordBestiaryKill(locations.cave.enemies[0], "normal", "cave");
        openCodexSection("bestiary");
        showScreen("screen-codex");
        const count = () => document.querySelectorAll("#codex-content .codex-bestiary-card").length;
        const setFilter = (key, value) => {
            const select = document.querySelector('[data-codex-filter="' + key + '"]');
            select.value = value;
            select.dispatchEvent(new Event("change"));
        };
        const all = count();
        setFilter("kind", "boss");
        const bosses = count();
        setFilter("kind", "all");
        setFilter("region", "cave");
        const cave = count();
        setFilter("region", "all");
        setFilter("category", "nature");
        const nature = count();
        setFilter("category", "construct");
        const construct = count();
        return { all, bosses, cave, nature, construct };
    })()`);
    assert.deepEqual(r, { all: 3, bosses: 1, cave: 1, nature: 3, construct: 0 });
    await g.close();
});

test("Bestiariusz na telefonie: bez poziomego przewijania i bez błędów", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 800 });
    const r = await g.evaluate(`(() => {
        ${SPY};
        Object.keys(BESTIARY_LORE).slice(0, 15).forEach(id => {
            player.codex.bestiary[id] = { status: "defeated", encounters: 1, firstEncounterAt: 1, firstDefeatAt: 2 };
        });
        openCodexSection("bestiary");
        showScreen("screen-codex");
        document.querySelectorAll("#codex-content details").forEach(d => (d.open = true));
        return document.documentElement.scrollWidth <= window.innerWidth + 1;
    })()`);
    assert.equal(r, true);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});


test("Kodeks: wszyscy przeciwnicy Kryjówki Rabusiów mają przypisane portrety", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const ids = ["goblin_watcher", "goblin_guard", "goblin_shaman", "goblin_brute", "goblin_king"];
        return ids.map(id => {
            const lore = BESTIARY_LORE[id];
            const card = codexBestiaryCard(id, lore, "encountered", dungeons.goblinHideout.rooms.find(room => room.id === id).name);
            const image = card.querySelector(".codex-bestiary-portrait");
            return {
                id,
                src: image?.getAttribute("src") || null,
                alt: image?.getAttribute("alt") || null,
                boss: lore.isBoss
            };
        });
    });
    assert.deepEqual(r.map(x => x.src), [
        "assets/enemies/bandit_guard.webp",
        "assets/enemies/bandit_looter.webp",
        "assets/enemies/bandit_mercenary.webp",
        "assets/enemies/bandit_enforcer.webp",
        "assets/enemies/bandit_chieftain.webp"
    ]);
    assert.ok(r.every(x => x.alt && x.alt.length > 0));
    assert.equal(r.filter(x => x.boss).length, 1);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
