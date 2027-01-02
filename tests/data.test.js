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
        const id = Object.keys(skills).find((k) => getSkillPrerequisites(skills[k]).length > 0);
        if (!id) return { id: null };
        player.level = 100;
        player.gold = 1e9;
        player.skillPoints = 50;
        return { id, can: canUpgradeSkill(id) };
    });
    assert.ok(r.id, "w grze jest umiejętność z wymaganiem");
    assert.ok(!(r.can === true || (r.can && r.can.ok)), "wymagana poprzednia gałąź");
    await g.close();
});

test("zadania dzienne: przerzut ograniczony liczbą dozwolonych przerzutów", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        ensureDailyQuestState();
        const entry = () => player.dailyQuests.daily[0];
        const limit = DAILY_REROLL_LIMIT.daily;
        const seen = [entry().type];
        for (let i = 0; i < limit; i++) {
            rerollDailyQuest("daily", 0);
            seen.push(entry().type);
        }
        const last = entry().type;
        rerollDailyQuest("daily", 0);
        return {
            limit, changes: seen.filter((type, i) => i > 0 && type !== seen[i - 1]).length,
            left: getDailyRerollsLeft("daily", entry()), blocked: entry().type === last
        };
    });
    assert.ok(r.limit >= 1);
    assert.equal(r.changes, r.limit, "każdy dozwolony przerzut zmienia zlecenie");
    assert.equal(r.left, 0);
    assert.equal(r.blocked, true, "po wykorzystaniu limitu zlecenie zostaje");
    await g.close();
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

test("ulepszenia narzędzi: młot rzemieślniczy wymaga do wytworzenia tyle, co do używania; reszta połowy", async () => {
    const g = await openGame();
    const rows = await g.evaluate(() => Object.values(recipes)
        .filter(recipe => items[recipe.resultItemId] && items[recipe.resultItemId].type === "profession_tool")
        .map(recipe => ({
            toolType: items[recipe.resultItemId].toolType,
            use: items[recipe.resultItemId].requiredProfessionLevel,
            craft: recipe.requiredCraftingLevel
        })));
    assert.ok(rows.length >= 24, "znaleziono receptury ulepszeń");
    rows.forEach(row => {
        const expected = row.toolType === "craftingHammer" ? row.use : Math.ceil(row.use / 2);
        assert.equal(row.craft, expected, row.toolType + " poz. " + row.use);
    });
    await g.close();
});

/* Wersja 0.2: rzemiosło jest głównym źródłem sprzętu – kupiec sprzedaje tylko bazową broń,
   a każda ranga broni powstaje z poprzedniej rangi (jedna ścieżka rozwoju). */
test("kupiec sprzedaje tylko bronie bazowe (poziom 1)", async () => {
    const g = await openGame();
    const sold = await g.evaluate(() => Object.keys(merchantItems)
        .filter(id => items[id] && items[id].type === "weapon")
        .map(id => ({ id, level: items[id].requiredLevel || 1 })));
    assert.ok(sold.length >= 7, "są bronie bazowe: " + sold.length);
    sold.forEach(item => assert.equal(item.level, 1, item.id + " nie powinien być w sklepie"));
    await g.close();
});

test("ścieżki broni: każda ranga ulepsza poprzednią, a pierwszą jest broń bazowa z kupca", async () => {
    const g = await openGame();
    const problems = await g.evaluate(() => {
        const base = { sword: "old_sword", mace: "club", dagger: "old_dagger", bow: "old_bow", crossbow: "simple_crossbow", staff: "simple_staff", wand: "wooden_wand" };
        const bySub = {};
        Object.values(recipes)
            .filter(r => items[r.resultItemId] && items[r.resultItemId].type === "weapon" && r.tier)
            .forEach(r => { (bySub[r.subcategory] = bySub[r.subcategory] || []).push(r); });
        const out = [];
        Object.entries(bySub).forEach(([sub, list]) => {
            list.sort((a, b) => a.tier - b.tier);
            let previous = base[sub];
            list.forEach(r => {
                if (r.materials[0].itemId !== previous) { out.push(sub + " t" + r.tier + ": " + r.materials[0].itemId + " zamiast " + previous); }
                previous = r.resultItemId;
            });
            if (list.length < 14) { out.push(sub + ": tylko " + list.length + " rang"); }
        });
        return { out, types: Object.keys(bySub).length };
    });
    assert.equal(problems.types, 7, "7 rodzajów broni");
    assert.deepEqual(problems.out, []);
    await g.close();
});

test("receptury nie mają dwóch wierszy tego samego materiału (koszt jest sumowany w jednym)", async () => {
    const g = await openGame();
    const dups = await g.evaluate(() => recipes
        .filter(r => Array.isArray(r.materials))
        .filter(r => new Set(r.materials.map(m => m.itemId)).size !== r.materials.length)
        .map(r => r.id));
    assert.deepEqual(dups, []);
    await g.close();
});

test("kupiec sprzedaje ze sprzętu tylko poziom 1 (bazowe zbroje i biżuteria też)", async () => {
    const g = await openGame();
    const bad = await g.evaluate(() => Object.keys(merchantItems)
        .filter(id => items[id] && ["weapon", "armor", "helmet", "pants", "shield", "boots", "gloves", "ring", "amulet", "talisman"].includes(items[id].type))
        .filter(id => (items[id].requiredLevel || 1) > 1));
    assert.deepEqual(bad, []);
    await g.close();
});

test("ścieżki zbroi i biżuterii: każda ranga ulepsza poprzednią, a pierwszą jest przedmiot bazowy z kupca", async () => {
    const g = await openGame();
    const problems = await g.evaluate(() => {
        const base = { armor: "simple_armor", helmet: "simple_helmet", pants: "simple_pants", shield: "simple_shield", boots: "simple_boots", gloves: "simple_gloves", amulet: "simple_amulet", ring: "simple_ring", talisman: "simple_talisman" };
        const out = [];
        Object.entries(base).forEach(([sub, start]) => {
            const list = recipes.filter(r => r.subcategory === sub && r.tier && items[r.resultItemId]).sort((a, b) => a.tier - b.tier);
            let previous = start;
            list.forEach(r => {
                if (r.materials[0].itemId !== previous) { out.push(sub + " t" + r.tier + ": " + r.materials[0].itemId + " zamiast " + previous); }
                previous = r.resultItemId;
            });
            if (list.length !== 14) { out.push(sub + ": " + list.length + " rang"); }
        });
        return out;
    });
    assert.deepEqual(problems, []);
    await g.close();
});

test("czasy wytwarzania sprzętu: broń/pancerz 30 s, 2 min, potem 5–20 min, biżuteria jak reszta sprzętu, sety 30–60 min", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const pick = (sub, tier) => recipes.find(x => x.subcategory === sub && x.tier === tier);
        return {
            sword1: pick("sword", 1).craftingTimeSeconds,
            sword2: pick("sword", 2).craftingTimeSeconds,
            sword3: pick("sword", 3).craftingTimeSeconds,
            sword12: pick("sword", 12).craftingTimeSeconds,
            armor6: pick("armor", 6).craftingTimeSeconds,
            ring1: pick("ring", 1).craftingTimeSeconds,
            ring2: pick("ring", 2).craftingTimeSeconds,
            ring12: pick("ring", 12).craftingTimeSeconds,
            amulet6: pick("amulet", 6).craftingTimeSeconds,
            sword13: pick("sword", 13).craftingTimeSeconds,
            sword14: pick("sword", 14).craftingTimeSeconds,
            tool: recipes.filter(x => items[x.resultItemId] && items[x.resultItemId].toolType).every(x => [120, 900, 3600, 14400, 28800].includes(x.craftingTimeSeconds)),
            ms: getRecipeCraftingDurationMs(pick("sword", 12))
        };
    });
    assert.equal(r.sword1, 30);
    assert.equal(r.sword2, 120);
    assert.equal(r.sword3, 300);
    assert.equal(r.sword12, 1200);
    assert.ok(r.armor6 > 300 && r.armor6 < 1200);
    assert.equal(r.ring1, 30);
    assert.equal(r.ring2, 120);
    assert.equal(r.ring12, 1200);
    assert.equal(r.amulet6, r.armor6, "biżuteria ma ten sam czas co pancerz tej samej rangi");
    assert.equal(r.sword13, 1800);
    assert.equal(r.sword14, 3600);
    assert.equal(r.tool, true, "ulepszenia narzędzi: 15 min – 8 h");
    assert.ok(r.ms <= 1200000 && r.ms >= 300000);
    await g.close();
});

test("kupiec sprzedaje podstawowe mikstury leczące w zakładce Mikstury", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        rebuildShopItems();
        const list = shopItems.filter(x => x.subcategory === "consumables");
        return {
            ids: list.map(x => x.itemId).sort(),
            ok: list.every(x => getShopItemCategoryData(x).subcategory === "consumables" && x.price > items[x.itemId].value),
            tab: shopCategories.find(c => c.id === "profession").subcategories.some(s => s.id === "consumables")
        };
    });
    assert.deepEqual(r.ids, ["health_potion", "small_health_potion"]);
    assert.equal(r.ok, true, "cena kupna wyższa od wartości skupu");
    assert.equal(r.tab, true);
    await g.close();
});

test("wyrównanie kosztów: tańszy materiał zbroi/biżuterii ma podniesioną ilość", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const get = (id, item) => recipes.find(x => x.id === id).materials.find(m => m.itemId === item).quantity;
        /* Części z własnym przepisem (slotRecipes) przeliczają te ilości po swojemu. */
        const ids = Object.keys(craftingBalance.materialQuantityOverrides).filter(id => !recipes.find(x => x.id === id).hasSlotRecipe);
        return {
            count: ids.length,
            allApplied: ids.every(id => Object.entries(craftingBalance.materialQuantityOverrides[id]).every(([item, q]) => { const rec = recipes.find(x => x.id === id); const mult = craftingBalance.slotQuantityMultipliers[rec.subcategory] || 1; let expected = q >= craftingBalance.slotQuantityMinimum && mult !== 1 ? Math.round(q * mult) : q; const scale = craftingBalance.halfProductScaling.find(s => (rec.requiredCraftingLevel || 1) >= s.minLevel); if (scale && recipes.some(x => x.category === "materials" && x.resultItemId === item)) expected = Math.ceil(expected * scale.quantity); return get(id, item) === expected; })),
            sample: get(ids[0], Object.keys(craftingBalance.materialQuantityOverrides[ids[0]])[0])
        };
    });
    assert.ok(r.count > 0);
    assert.equal(r.allApplied, true);
    await g.close();
});

test("krzywa obrażeń broni: od rangi 3 każda ranga daje co najmniej +8% obrażeń", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const out = {};
        ["sword", "bow", "staff", "dagger"].forEach(sub => {
            const list = recipes.filter(x => x.subcategory === sub && x.tier && items[x.resultItemId]).sort((a, b) => a.tier - b.tier);
            out[sub] = list.map(x => items[x.resultItemId].damage);
        });
        return out;
    });
    Object.entries(r).forEach(([sub, dmg]) => {
        assert.equal(dmg.length, 14, sub);
        for (let tier = 3; tier < dmg.length; tier++) {
            assert.ok(dmg[tier] / dmg[tier - 1] >= 1.08, sub + " ranga " + (tier + 1) + ": " + dmg[tier - 1] + " -> " + dmg[tier]);
        }
    });
    await g.close();
});

test("krzywa pancerza: od rangi 4 do 12 każdy element rośnie o co najmniej 8% (i +1)", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const out = {};
        ["armor", "helmet", "pants", "shield", "boots", "gloves"].forEach(sub => {
            const list = recipes.filter(x => x.subcategory === sub && x.tier && items[x.resultItemId]).sort((a, b) => a.tier - b.tier);
            out[sub] = list.map(x => items[x.resultItemId].armor);
        });
        return out;
    });
    Object.entries(r).forEach(([sub, values]) => {
        assert.equal(values.length, 14, sub);
        for (let tier = 4; tier <= 12; tier++) {
            const previous = values[tier - 2];
            const current = values[tier - 1];
            assert.ok(current >= previous + 1 && current / previous >= 1.08, sub + " ranga " + tier + ": " + previous + " -> " + current);
        }
        assert.ok(values[12] > values[11] && values[13] > values[12], sub + ": rangi 13–14 rosną");
    });
    await g.close();
});

test("krzywa biżuterii: od rangi 4 do 14 suma statystyk rośnie o co najmniej 8% (i +1)", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const out = {};
        ["ring", "amulet", "talisman"].forEach(sub => {
            const list = recipes.filter(x => x.subcategory === sub && x.tier && items[x.resultItemId]).sort((a, b) => a.tier - b.tier);
            out[sub] = list.map(x => ["strength", "dexterity", "intelligence", "endurance", "luck"].reduce((s, k) => s + (Number(items[x.resultItemId][k]) || 0), 0));
        });
        return out;
    });
    Object.entries(r).forEach(([sub, totals]) => {
        assert.equal(totals.length, 14, sub);
        for (let tier = 4; tier <= 14; tier++) {
            const previous = totals[tier - 2];
            const current = totals[tier - 1];
            assert.ok(current >= previous + 1 && current / previous >= 1.08, sub + " ranga " + tier + ": " + previous + " -> " + current);
        }
    });
    await g.close();
});

test("trudność walki: w Ruinach, Lodzie i Wulkanie pełny komplet sprzętu najlepszej rangi nie sprowadza obrażeń do minimum", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const slotSub = { weapon: "sword", shield: "shield", helmet: "helmet", armor: "armor", pants: "pants", boots: "boots", gloves: "gloves", ring: "ring", amulet: "amulet", talisman: "talisman" };
        const out = {};
        [["ruins", 4], ["ice", 6], ["volcano", 7]].forEach(([locId, tier]) => {
            const level = recipes.find(x => x.subcategory === "sword" && x.tier === tier).requiredPlayerLevel;
            player.classId = "warrior"; player.characterClass = "warrior"; player.level = level;
            let points = 0;
            for (let l = 2; l <= level; l++) points += getAttributePointsForLevel(l);
            player.stats = { strength: Math.ceil(points / 2), dexterity: 0, intelligence: 0, endurance: Math.floor(points / 2), luck: 0 };
            Object.keys(player.equipment).forEach(slot => {
                const rec = recipes.find(x => x.subcategory === slotSub[slot] && x.tier === tier);
                player.equipment[slot] = rec ? rec.resultItemId : null;
            });
            const d = getDerivedStats();
            const hits = locations[locId].enemies.map(e => calculateIncomingDamage(window.idlerMonsterBalance[e.id].attack, d.armor, d.defense));
            out[locId] = hits.reduce((s, x) => s + x, 0) / hits.length;
        });
        return out;
    });
    Object.entries(r).forEach(([loc, avgHit]) => assert.ok(avgHit >= 4, loc + ": średnio " + avgHit + " obrażeń na trafienie"));
    await g.close();
});

test("półprodukty (sztabki, osełki) powstają natychmiast, bez kolejki; sprzęt nadal wymaga czasu", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const recipe = recipes.find(x => x.id === "copper_ingot_recipe");
        const equipment = recipes.find(x => x.id === "forest_blade_recipe");
        player.gold = 1000000;
        player.level = 100;
        recipe.materials.forEach(m => addItemToInventory(m.itemId, m.quantity * 5));
        if (player.crafting) { player.crafting.level = 100; }
        const before = getInventoryItemQuantity(recipe.resultItemId);
        const queueBefore = getCraftingQueue().length;
        const canCraft = canCraftRecipe(recipe, 3);
        const job = enqueueCraftingJob(recipe, 3);
        return {
            instant: isInstantCraftingRecipe(recipe),
            equipmentInstant: isInstantCraftingRecipe(equipment),
            duration: getRecipeCraftingDurationMs(recipe),
            equipmentDuration: getRecipeCraftingDurationMs(equipment),
            canCraft,
            created: getInventoryItemQuantity(recipe.resultItemId) - before,
            queueGrew: getCraftingQueue().length - queueBefore,
            jobDone: job ? job.completedCraftCount : null
        };
    });
    assert.equal(r.instant, true);
    assert.equal(r.equipmentInstant, false);
    assert.equal(r.duration, 0);
    assert.ok(r.equipmentDuration >= 1000);
    assert.equal(r.canCraft, true, "warunki wytworzenia");
    assert.ok(r.created >= 3, "powstały sztabki: " + r.created);
    assert.equal(r.queueGrew, 0, "bez kolejki");
    assert.equal(r.jobDone, 3);
    await g.close();
});

test("crafting: każda część zbroi, biżuterii i broni ma własny zestaw składników", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const problems = [];
        const key = rc => rc.materials.slice(1).map(m => m.itemId + ":" + m.quantity).join();
        for (let tier = 1; tier <= 12; tier++) {
            [["armor", "helmet", "shield", "pants", "boots", "gloves"], ["amulet", "ring"],
                ["sword", "dagger", "mace"], ["bow", "crossbow"], ["staff", "wand"]].forEach(group => {
                const list = group.map(type => recipes.find(rc => rc.subcategory === type && rc.tier === tier));
                if (new Set(list.map(key)).size !== list.length) problems.push("tier " + tier + " " + group[0]);
                list.forEach(rc => {
                    if (rc.materials.some(m => !items[m.itemId] || !(m.quantity > 0))) problems.push(rc.id);
                    rc.materials.forEach(m => {
                        const half = recipes.find(x => x.category === "materials" && x.resultItemId === m.itemId &&
                            x.subcategory !== "metallurgy");
                        /* Spust kuszy (5) w kuszy z poziomu 1 - stara receptura. */
                        if (half && half.requiredCraftingLevel > rc.requiredCraftingLevel && m.itemId !== "simple_crossbow_trigger") problems.push(rc.id + " " + m.itemId);
                    });
                });
            });
        }
        return problems;
    });
    assert.deepEqual(r, []);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

/* EXP craftingu: komplet z progu daje najwyżej 70% drogi do następnego, resztę dają dodatkowe półprodukty. */
test("crafting: komplet z półproduktami nie wystarcza sam na następny próg, ale daje większość drogi", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const types = ["weapon", "armor", "helmet", "pants", "boots", "gloves", "shield", "ring", "amulet", "talisman"];
        const half = new Map(recipes.filter(isInstantCraftingRecipe).map(rc => [rc.resultItemId, rc]));
        const halfExp = (id, quantity) => {
            const recipe = half.get(id);
            if (!recipe) return 0;
            const crafts = quantity / (recipe.resultQuantity || 1);
            return crafts * getRecipeCraftingExp(recipe) * REWARD_SCALE.professionExp +
                recipe.materials.reduce((sum, m) => sum + halfExp(m.itemId, m.quantity * crafts), 0);
        };
        const gear = recipes.filter(rc => !isProfessionToolUpgradeRecipe(rc) && types.includes(items[rc.resultItemId]?.type));
        const levels = [...new Set(gear.map(rc => rc.requiredCraftingLevel || 1))].sort((a, b) => a - b);
        const total = level => { let sum = 0; for (let l = 1; l < level; l++) sum += getCraftingExpToNextLevel(l); return sum; };
        const tiers = levels.map((level, i) => {
            const ofLevel = gear.filter(rc => (rc.requiredCraftingLevel || 1) === level);
            const set = types.reduce((sum, type) => {
                const list = ofLevel.filter(rc => items[rc.resultItemId].type === type);
                return sum + list.reduce((part, rc) => part + getRecipeCraftingExp(rc) * REWARD_SCALE.professionExp +
                    rc.materials.reduce((h, m) => h + halfExp(m.itemId, m.quantity), 0), 0) / list.length;
            }, 0);
            return { level, share: set / (total(levels[i + 1] || level + 5) - total(level)),
                item: getRecipeCraftingExp(ofLevel[0]) };
        });
        return { tiers, halfByLevel: [...half.values()].map(rc => [getRecipeRequiredCraftingLevel(rc), getRecipeCraftingExp(rc)])
            .sort((a, b) => a[0] - b[0]).map(entry => entry[1]), outfitLevels: professionOutfits.crafting.tiers.map(t => t.level) };
    });
    r.tiers.forEach((tier, i) => {
        assert.ok(tier.share >= 0.57 && tier.share <= 0.7, "próg " + tier.level + ": komplet daje " + tier.share.toFixed(2));
        assert.ok(i === 0 || tier.item >= r.tiers[i - 1].item, "próg " + tier.level + ": nie mniej EXP niż niższy");
    });
    assert.deepEqual(r.halfByLevel, [...r.halfByLevel].sort((a, b) => a - b), "wyższy półprodukt nie daje mniej");
    assert.equal(Math.max(...r.outfitLevels), 65);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

/* Arcydzieło: tylko ekwipunek, losowane na końcu, dopracowanie 1–3 h bez wpływu na plecak od razu. */
test("Arcydzieło: ekwipunek idzie do dopracowania (1–3 h), materiały bez premii", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        ensureCraftingState();
        const gearRecipe = recipes.find(rc => rc.tier === 1 && rc.upgradeFromItemId && rc.equipmentUpgradeRank);
        const lowTierSeconds = getMasterpieceFinishingSeconds(gearRecipe);
        const highTierSeconds = getMasterpieceFinishingSeconds({ tier: 14 });
        const original = getCraftingMasterpieceSuccessCount;
        window.getCraftingMasterpieceSuccessCount = (n) => n;
        window.getCraftingMasterpieceEquipmentStatPercent = () => 10;
        const before = Object.keys(player.inventory || {}).length;
        addCompletedCraftingResults(gearRecipe, 2);
        const finishing = player.crafting.finishing.length;
        const inInventoryNowCheck = () => player.crafting.finishing.map(e => getInventoryItemQuantity(e.itemId)).reduce((a, b) => a + b, 0);
        const inInventoryNow = inInventoryNowCheck();
        const readyAt = player.crafting.finishing[0].readyAt;
        const finishingIds = player.crafting.finishing.map(e => e.itemId);
        const delivered0 = deliverFinishedMasterpieces(Date.now());
        const deliveredLater = deliverFinishedMasterpieces(readyAt + 1);
        const inInventoryAfter = finishingIds.map(id => getInventoryItemQuantity(id)).reduce((a, b) => a + b, 0);
        const material = recipes.find(rc => !rc.tier && !rc.equipmentUpgradeRank && isStackableCraftingResult(rc));
        const qBefore = getInventoryItemQuantity(material.resultItemId);
        addCompletedCraftingResults(material, 3);
        const qGain = getInventoryItemQuantity(material.resultItemId) - qBefore;
        return { lowTierSeconds, highTierSeconds, finishing, inInventoryNow, delivered0, deliveredLater, inInventoryAfter, qGain, expected: getRecipeResultQuantity(material) * 3, stackApi: typeof getCraftingMasterpieceStackBonusQuantity };
    });
    assert.equal(r.lowTierSeconds, 3600, "tier 1 = 1 h");
    assert.equal(r.highTierSeconds, 10800, "tier 14 = 3 h");
    assert.equal(r.finishing, 2, "obie sztuki idą do dopracowania");
    assert.equal(r.inInventoryNow, 0, "nic nie trafia do plecaka od razu");
    assert.equal(r.delivered0, 0, "przed czasem nic nie jest dostarczane");
    assert.equal(r.deliveredLater, 2, "po czasie obie sztuki trafiają do plecaka");
    assert.equal(r.inInventoryAfter, 2, "obie sztuki są w plecaku po dostarczeniu");
    assert.equal(r.qGain, r.expected, "materiały nie dostają premii z Arcydzieła");
    assert.equal(r.stackApi, "undefined", "usunięto bonus dla materiałów");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

/* Fragment korony mrozu wypada tylko z bossa, więc – jak korona kobolda – wystarczą 1–2 sztuki na przedmiot. */
test("wytwarzanie: fragment korony mrozu wymaga co najwyżej 2 sztuk", async () => {
    const g = await openGame();
    const max = await g.evaluate(() => {
        let highest = 0;
        recipes.forEach(recipe => (recipe.materials || []).forEach(material => {
            if (material.itemId === "frost_crown_fragment") {
                highest = Math.max(highest, material.quantity);
            }
        }));
        return highest;
    });
    assert.ok(max >= 1 && max <= 2, "maks. " + max);
    await g.close();
});

test("crafting: pancerze tier 1 wymagają mniej Uszkodzonej tarczy niż tier 2", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const qty = id => (Object.values(recipes).find(x => x.id === id).materials || Object.values(recipes).find(x => x.id === id).ingredients)
            .find(m => m.itemId === "broken_shield").quantity;
        /* Uszkodzoną tarczę biorą tylko części z pierwszym dropem (slotRecipes). */
        return ["armor", "shield", "gloves"].map(slot => {
            const t1 = { armor: "wolf_armor", helmet: "beetle_helmet", pants: "tracker_pants", shield: "bark_shield", boots: "wolf_boots", gloves: "wolf_gloves" }[slot];
            return { slot, tier1: qty(t1 + "_recipe"), tier2: qty("kobold_" + slot + "_recipe") };
        });
    });
    r.forEach(row => assert.ok(row.tier1 < row.tier2, JSON.stringify(row)));
    await g.close();
});

test("crafting: ten sam materiał nie wymaga więcej w niższym tierze niż w następnym ulepszeniu", async () => {
    const g = await openGame();
    const bad = await g.evaluate(() => {
        const byResult = {};
        recipes.forEach(r => { byResult[r.resultItemId] = r; });
        const problems = [];
        recipes.forEach(next => {
            const prevMaterial = (next.materials || []).find(m => byResult[m.itemId] && m.itemId !== next.resultItemId);
            if (!prevMaterial) { return; }
            const prev = byResult[prevMaterial.itemId];
            (prev.materials || []).forEach(m => {
                if (m.itemId === prevMaterial.itemId) { return; }
                const inNext = (next.materials || []).find(x => x.itemId === m.itemId);
                if (inNext && m.quantity > inNext.quantity) {
                    problems.push(prev.id + " → " + next.id + ": " + m.itemId + " " + m.quantity + " > " + inNext.quantity);
                }
            });
        });
        return problems;
    });
    assert.deepEqual(bad, []);
    await g.close();
});

test("css/style.css: każdy @import ma skrót zawartości (inaczej stary arkusz zostaje w cache do Ctrl+F5)", () => {
    const fs = require("node:fs");
    const imports = fs.readFileSync(path.join(__dirname, "..", "css", "style.css"), "utf8").match(/@import url\("[^"]+"\);/g) || [];
    assert.ok(imports.length > 20);
    imports.forEach(line => assert.match(line, /\?v=[0-9a-f]{8}"\);/, line));
});

test("mnożniki elementów pancerza: zbroja kosztuje więcej niż buty i rękawice", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const total = (sub, tier) => recipes.find(x => x.subcategory === sub && x.tier === tier).materials.reduce((sum, m) => sum + m.quantity, 0);
        /* Tier 12 pominięty: tańszy drop ma tam dużo większą ilość niż drugi. */
        return [1, 6, 13].map(tier => ({ tier, armor: total("armor", tier), boots: total("boots", tier), gloves: total("gloves", tier) }));
    });
    r.forEach(row => assert.ok(row.armor > row.boots && row.armor > row.gloves, JSON.stringify(row)));
    await g.close();
});

test("ogród: nasiona z zielarstwa na poz. 1 ogrodu są tylko takie, które da się posadzić", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        ensureGardenState();
        player.garden.level = 1;
        const seedIds = gardenPlantDefinitions.map(p => p.id + "_seed");
                for (let i = 0; i < 4000; i++) { completeHerbalismCycle(herbalismAreas[0]); }
        const count = id => getInventoryItemQuantity(id);
        return Object.fromEntries(seedIds.map(id => [id, count(id)]));
    });
    assert.equal(r.warrior_thorn_seed, 0, JSON.stringify(r));
    assert.equal(r.guard_herb_seed, 0, JSON.stringify(r));
    assert.ok(r.healing_blossom_seed + r.garden_spice_seed > 0, JSON.stringify(r));
    await g.close();
});

test("klucze lochów: przy 5 kluczach w plecaku zamiast klucza wypada łup z lokacji", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const [dungeonId, config] = Object.entries(dungeonKeyDropConfigs)[0];
        const boss = { id: config.bossId };
        const progress = ensureDungeonKeyProgress(dungeonId);
        progress.firstKeyGranted = true;
        const realRandom = Math.random;
        Math.random = () => 0;
        let results = [];
        const keysBefore = () => getInventoryItemQuantity(config.keyItemId);
        for (let i = 0; i < 5; i++) { results.push(tryGrantDungeonKey(boss, config.locationId)); }
        const afterFive = keysBefore();
        const capped = tryGrantDungeonKey(boss, config.locationId);
        Math.random = realRandom;
        return { afterFive, keysAfter: keysBefore(), capped, granted: results.map(x => x && x.granted) };
    });
    assert.equal(r.afterFive, 5, JSON.stringify(r));
    assert.equal(r.keysAfter, 5, JSON.stringify(r));
    assert.equal(r.capped.capped, true, JSON.stringify(r));
    assert.ok(r.capped.replacementItemId, JSON.stringify(r));
    await g.close();
});

test("craftingBalance: klucze materialQuantityOverrides nie powtarzają się (ostatni po cichu nadpisuje pierwszy)", () => {
    const fs = require("node:fs");
    const text = fs.readFileSync(require("node:path").join(__dirname, "..", "js", "data", "crafting", "craftingBalance.js"), "utf8");
    const start = text.indexOf("materialQuantityOverrides: {");
    const end = text.indexOf("locationMaterialRequirements");
    const keys = [...text.slice(start, end).matchAll(/^\s{4}(\w+_recipe):/gm)].map(m => m[1]);
    const duplicates = keys.filter((key, index) => keys.indexOf(key) !== index);
    assert.deepEqual(duplicates, []);
});

test("każde zadanie na polowanie wskazuje potwora lub bossa, który istnieje w lokacji", async () => {
    const game = await openGame({ seed: 1 });
    try {
        const missing = await game.evaluate(() => {
            const names = new Set(Object.values(locations).flatMap(l => [l.boss, ...l.enemies]).map(e => e.name));
            return combatQuests.filter(q => !names.has(q.targetEnemyName)).map(q => q.id + ": " + q.targetEnemyName);
        });
        assert.deepEqual(missing, []);
    } finally {
        await game.close();
    }
});
