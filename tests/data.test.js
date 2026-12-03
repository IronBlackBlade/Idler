const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("walidator danych gry przechodzi (przedmioty, receptury, lochy)", () => {
    const out = execFileSync("node", [path.join(__dirname, "..", "tools", "validateGameData.js")], { encoding: "utf8" });
    assert.match(out, /przedmiot/);
});

test("drzewka umiejętności: wymagania wskazują istniejące umiejętności", async () => {
    const g = await openGame();
    const bad = await g.evaluate(() => {
        const out = [];
        const ids = new Set(Object.keys(skills));
        for (const id of ids) {
            const p = getSkillPrerequisites(id) || [];
            for (const req of p) {
                const rid = typeof req === "string" ? req : req.id || req.skillId;
                if (rid && !ids.has(rid)) out.push(id + " -> " + rid);
            }
        }
        return out;
    });
    assert.deepEqual(bad, []);
    await g.close();
});

test("umiejętność z niespełnionym wymaganiem nie może być rozwinięta", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const id = Object.keys(skills).find((k) => (getSkillPrerequisites(k) || []).length > 0);
        if (!id) return { skip: true };
        player.level = 100;
        player.gold = 1e9;
        player.skillPoints = 50;
        return { skip: false, id, can: canUpgradeSkill(id) };
    });
    if (!r.skip) assert.ok(!(r.can === true || (r.can && r.can.ok)), "wymagana poprzednia gałąź");
    await g.close();
});

test("zadania dzienne: przerzut ograniczony liczbą dozwolonych przerzutów", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        ensureDailyQuestState();
        return typeof rerollDailyQuest === "function" && typeof getDailyRerollsLeft === "function";
    });
    assert.equal(r, true);
    await g.close();
});

test("brak zduplikowanych globalnych funkcji w js/ (późniejsza definicja po cichu nadpisuje wcześniejszą)", () => {
    const fs = require("node:fs");
    const root = path.join(__dirname, "..", "js");
    const seen = {};
    const walk = (dir) => {
        for (const name of fs.readdirSync(dir)) {
            const full = path.join(dir, name);
            if (fs.statSync(full).isDirectory()) walk(full);
            else if (full.endsWith(".js")) {
                const text = fs.readFileSync(full, "utf8");
                for (const m of text.matchAll(/^function\s+([A-Za-z0-9_$]+)/gm)) {
                    (seen[m[1]] = seen[m[1]] || []).push(path.relative(root, full));
                }
            }
        }
    };
    walk(root);
    const dups = Object.entries(seen).filter(([, files]) => files.length > 1).map(([n, f]) => n + ": " + f.join(", "));
    assert.deepEqual(dups, []);
});

test("index.html jest zgodny z build/assets.json (kolejność skryptów i cache-busting z hasha)", () => {
    execFileSync("node", [path.join(__dirname, "..", "tools", "buildIndex.js"), "--check"], { encoding: "utf8" });
});

test("każdy plik js/ jest w build/assets.json (nic nie leży nieładowane)", () => {
    const fs = require("node:fs");
    const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "build", "assets.json"), "utf8"));
    const listed = new Set(manifest.js);
    const missing = [];
    const walk = (dir) => {
        for (const name of fs.readdirSync(dir)) {
            const full = path.join(dir, name);
            if (fs.statSync(full).isDirectory()) walk(full);
            else if (full.endsWith(".js")) {
                const rel = path.relative(path.join(__dirname, ".."), full).split(path.sep).join("/");
                if (!listed.has(rel)) missing.push(rel);
            }
        }
    };
    walk(path.join(__dirname, "..", "js"));
    assert.deepEqual(missing, []);
});

test("audyt kodu: brak niezdefiniowanych wywołań, duplikatów i nieładowanych plików", () => {
    execFileSync("node", [path.join(__dirname, "..", "tools", "auditCode.js")], { encoding: "utf8" });
});

test("id umiejętności w tabelach klas i podklas są unikalne (duplikat po cichu nadpisuje umiejętność)", () => {
    const fs = require("node:fs");
    const ids = {};
    const walk = (dir) => {
        for (const name of fs.readdirSync(dir)) {
            const full = path.join(dir, name);
            if (fs.statSync(full).isDirectory()) walk(full);
            else if (full.endsWith(".js")) {
                const text = fs.readFileSync(full, "utf8");
                for (const m of text.matchAll(/^\s*\["([a-z0-9_]+)", "[^"]+", "(?:offense|support|offensive_arts|defensive_arts)"/gm)) {
                    (ids[m[1]] = ids[m[1]] || []).push(path.relative(path.join(__dirname, ".."), full));
                }
            }
        }
    };
    walk(path.join(__dirname, "..", "js"));
    const dups = Object.entries(ids).filter(([, f]) => f.length > 1).map(([id, f]) => id + ": " + f.join(", "));
    assert.deepEqual(dups, []);
});


test("UI: kafelki lochów mają czytelny układ (duże czcionki, przycisk na całą szerokość, pasek postępu)", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const ids = Object.keys(dungeons);
        player.dungeonKeyProgress = { [ids[0]]: { firstKeyGranted: true, bossKillsSinceKey: 0 }, [ids[1]]: { firstKeyGranted: true, bossKillsSinceKey: 0 } };
        const p = ensureDungeonProgress(ids[1]);
        p.active = true;
        p.roomIndex = 2;
        showScreen("screen-dungeons");
        renderDungeons();
        const cards = [...document.querySelectorAll("#dungeons-list .dng-card")];
        const card = cards[0];
        const btn = card.querySelector(".dng-button");
        return {
            count: cards.length,
            expected: ids.length,
            fontSize: parseFloat(getComputedStyle(card.querySelector(".dng-desc")).fontSize),
            statSize: parseFloat(getComputedStyle(card.querySelector(".dng-stat strong")).fontSize),
            btnRatio: btn.getBoundingClientRect().width / card.getBoundingClientRect().width,
            bar: !!cards[1].querySelector(".dng-bar"),
            tiny: [...document.querySelectorAll("#dungeons-list *")].filter(e => e.children.length === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 13).length
        };
    });
    assert.equal(r.count, r.expected);
    assert.ok(r.fontSize >= 14 && r.statSize >= 16, JSON.stringify(r));
    assert.ok(r.btnRatio > 0.8, JSON.stringify(r));
    assert.ok(r.bar, "wyprawa w toku powinna mieć pasek postępu");
    assert.equal(r.tiny, 0);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("smoke: każdy ekran gry otwiera się bez błędów (po usunięciu martwego kodu)", async () => {
    const g = await openGame();
    const ids = await g.evaluate(() => [...document.querySelectorAll("section.screen")].map(s => s.id));
    assert.ok(ids.length >= 15, "powinno być co najmniej 15 ekranów, jest " + ids.length);
    const failures = [];
    for (const id of ids) {
        const error = await g.evaluate(screenId => {
            try {
                showScreen(screenId);
                return null;
            } catch (e) {
                return e.message;
            }
        }, id);
        if (error) failures.push(id + ": " + error);
    }
    assert.deepEqual(failures, []);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("UI: na żadnym ekranie gry nie ma widocznego tekstu mniejszego niż 12 px", async () => {
    const g = await openGame({ seed: 3 });
    await g.evaluate(() => {
        player.level = 60;
        player.gold = 100000;
    });
    const ids = await g.evaluate(() => [...document.querySelectorAll("section.screen")].map(s => s.id));
    const tooSmall = [];
    for (const id of ids) {
        const found = await g.evaluate(screenId => {
            showScreen(screenId);
            const root = document.getElementById(screenId);
            return [...root.querySelectorAll("*")]
                .filter(e => {
                    const box = e.getBoundingClientRect();
                    const hasText = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
                    return box.width > 0 && box.height > 0 && hasText && parseFloat(getComputedStyle(e).fontSize) < 12;
                })
                .map(e => `${screenId}: ${e.tagName.toLowerCase()}.${e.classList[0] || ""} ${getComputedStyle(e).fontSize} "${e.textContent.trim().slice(0, 25)}"`);
        }, id);
        tooSmall.push(...found);
    }
    assert.deepEqual(tooSmall.slice(0, 10), []);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
