// Symulator balansu: ta sama "standardowa" postać dla każdej klasy i podklasy,
// mierzona modelem walki offline (js/offline/offlineCombat.js) w jej docelowej lokacji.
//
// Uruchomienie:  node tools/balanceSim.js [--levels 20,50,80] [--md docs/BALANS.md] [--json]
//
// Standardowa postać: ekwipunek wg krzywych z js/data/equipmentBalance.js (broń kupca
// i pełny komplet pancerza dla poziomu), atrybuty w 70% w główną statystykę klasy i 30% w
// wytrzymałość, umiejętności kupowane zachłannie wg poziomu wymaganego, bez mikstur.
// Wyniki są porównawcze: pokazują, która budowa odstaje od mediany, nie "prawdziwy" czas gry.
const path = require("node:path");
const fs = require("node:fs");

const { openGame, closeBrowser } = require(path.join(__dirname, "..", "tests", "helpers"));

const SUBCLASS_LEVEL = 50;
const DEFAULT_LEVELS = [20, 35, 50, 65, 80, 100];
// Statystyka zwiększająca obrażenia klasy i jaka część punktów atrybutów w nią idzie
// (reszta w wytrzymałość). Strażnik: cała pula w wytrzymałość (broń obuchowa skaluje się z niej).
const MAIN_STAT = { warrior: "strength", hunter: "dexterity", mage: "intelligence", guardian: "endurance", rogue: "dexterity" };
const MAIN_SHARE = { warrior: 0.7, hunter: 0.7, mage: 0.7, guardian: 1, rogue: 0.7 };
const WEAPON_BY_CLASS = {
    warrior: { weaponType: "melee", weaponClass: "slashing" },
    hunter: { weaponType: "ranged", weaponClass: "bow" },
    mage: { weaponType: "magic", weaponClass: "staff" },
    guardian: { weaponType: "melee", weaponClass: "blunt" },
    rogue: { weaponType: "melee", weaponClass: "dagger" }
};

function parseArgs(argv) {
    const args = { levels: DEFAULT_LEVELS, md: null, json: false, live: 0 };
    for (let i = 0; i < argv.length; i++) {
        if (argv[i] === "--levels") args.levels = argv[++i].split(",").map(Number).filter(Boolean);
        else if (argv[i] === "--md") args.md = argv[++i];
        else if (argv[i] === "--json") args.json = true;
        else if (argv[i] === "--live") args.live = Number(argv[++i]) || 300;
    }
    return args;
}

/* Działa w przeglądarce (page.evaluate): buduje postać i mierzy godzinę walki offline. */
function measureInPage(config) {
    const { classId, subclassId, level, signatures, mainStat, mainShare, weapon } = config;

    // Czysty stan gracza z początku strony: bez tego postęp poprzednich budów
    // (mistrzostwo lokacji, statystyki, efekty) przecieka do kolejnych pomiarów.
    if (!window.__simPristine) window.__simPristine = JSON.parse(JSON.stringify(player));
    Object.keys(player).forEach(key => { delete player[key]; });
    Object.assign(player, JSON.parse(JSON.stringify(window.__simPristine)));

    // To samo ziarno losowości dla każdej budowy: wynik nie zależy od kolejności pomiarów.
    if (window.__seedRandom) window.__seedRandom(1);

    const resetPlayer = () => {
        player.level = level;
        player.exp = 0;
        player.expToNextLevel = calculateExpToNextLevel(level);
        player.gold = 1e12;
        player.classId = classId;
        player.subclassId = subclassId;
        player.skills = {};
        player.stats = { strength: 5, dexterity: 5, intelligence: 5, endurance: 5, luck: 5 };
        player.equipment = {};
        player.inventory = [];
        player.skillGoldSpent = 0;
        player.selectedWarriorCapstone = null;
        player.selectedHunterCapstone = null;
        player.selectedMageCapstone = null;
        player.selectedGuardianCapstone = null;
        player.selectedRogueCapstone = null;
    };

    resetPlayer();

    let attributePoints = 0;
    let skillPoints = 0;
    for (let l = 2; l <= level; l++) {
        attributePoints += getAttributePointsForLevel(l);
        skillPoints += getSkillPointsForLevel(l);
    }
    const main = Math.round(attributePoints * mainShare);
    player.stats[mainStat] += main;
    player.stats.endurance += attributePoints - main;

    // Ekwipunek według krzywych balansu.
    const armorParts = getArmorDistribution(level);
    const registered = {};
    registered.sim_weapon = {
        id: "sim_weapon", name: "Broń testowa", type: "weapon", rarity: "common", value: 1,
        weaponType: weapon.weaponType, weaponClass: weapon.weaponClass,
        damage: getMerchantWeaponDamageAtLevel(level)
    };
    player.equipment.weapon = "sim_weapon";
    Object.entries(armorParts).forEach(([slot, armor]) => {
        const id = "sim_" + slot;
        registered[id] = { id, name: "Pancerz testowy " + slot, type: slot, rarity: "common", value: 1, armor };
        player.equipment[slot] = id;
    });
    Object.assign(items, registered);

    // Umiejętności klasy i podklasy: zachłannie, wiele przebiegów (łańcuchy wymagań).
    // Z sygnaturami: najpierw sygnatury (maksymalny wkład), potem wg poziomu wymaganego.
    const pool = Object.values(skills)
        .filter(s => s.requiredClass === classId && (signatures || !s.signatureKey))
        .sort((a, b) =>
            (b.signatureKey ? 1 : 0) - (a.signatureKey ? 1 : 0) ||
            a.requiredLevel - b.requiredLevel ||
            a.id.localeCompare(b.id));
    let bought = true;
    while (bought) {
        bought = false;
        for (const skill of pool) {
            player.skillPoints = skillPoints;
            player.gold = 1e12;
            if (!canUpgradeSkill(skill.id)) continue;
            player.skills[skill.id] = (player.skills[skill.id] || 0) + 1;
            skillPoints -= skill.costPerLevel;
            bought = true;
        }
    }
    player.skillPoints = skillPoints;

    // Czary (tylko Mag): model offline liczy czary z drzewka Magii, więc do slotów trafiają
    // najwyższe odblokowane z nich (ofensywny i obronny).
    player.selectedSpells = { offensive: null, defensive: null };
    Object.keys(player.selectedSpells).forEach(slot => {
        const best = Object.values(skills)
            .filter(sk => sk.type === "active" && sk.tree === "magic" && sk.spellType === slot && getSkillLevel(sk.id) > 0 && sk.requiredClass === classId)
            .sort((a, b) => b.requiredLevel - a.requiredLevel)[0];
        if (best) player.selectedSpells[slot] = best.id;
    });

    // Docelowa lokacja: najwyższa dostępna na tym poziomie.
    const place = Object.values(locations)
        .filter(l => (l.requiredLevel || 1) <= level)
        .sort((a, b) => (b.requiredLevel || 1) - (a.requiredLevel || 1))[0];
    player.location = place.id;

    const derived = getDerivedStats();
    player.hp = derived.maxHp;
    player.mana = derived.maxMana;
    player.exp = 0;
    player.expToNextLevel = calculateExpToNextLevel(level);

    // stopFight() samo ustawia cooldown ponownego wejścia, więc zerujemy go po nim.
    player.isBossFight = false;
    if (typeof stopFight === "function") stopFight();
    player.combatCooldownUntil = 0;
    player.locationChangeCooldownUntil = 0;
    startFight();

    if (config.mode === "live") {
        window.__simLive = { exp: getOfflineTotalExperience(), gold: player.gold, deaths: 0, location: place.id };
        return { location: place.id, maxHp: Math.round(derived.maxHp), dps: 0 };
    }

    const now = Date.now();
    const model = calculateOfflineCombatDamage(now - 3600 * 1000, now);

    const expBefore = getOfflineTotalExperience();
    const goldBefore = player.gold = 0;
    simulateOfflineProgress(3600, "combat");
    const expGained = getOfflineTotalExperience() - expBefore;
    const goldGained = player.gold - goldBefore;
    stopFight();

    const spentSkills = Object.values(player.skills).reduce((sum, v) => sum + v, 0);
    const signatureLevels = Object.entries(player.skills)
        .filter(([id]) => skills[id] && skills[id].signatureKey)
        .reduce((sum, [, v]) => sum + v, 0);

    return {
        location: place.id,
        damagePerHour: Math.round(model.damage),
        dps: Math.round(model.damage / 3600 * 10) / 10,
        efficiency: Math.round((Number(model.combatEfficiency) || 0) * 1000) / 1000,
        deaths: Number(model.deathCount) || 0,
        expPerHour: Math.round(expGained),
        goldPerHour: Math.round(goldGained),
        maxHp: Math.round(derived.maxHp),
        skillLevels: spentSkills,
        signatureLevels,
        spells: Object.values(player.selectedSpells).filter(Boolean).join("+")
    };
}

/*
 * Walidacja niezależna od modelu offline: rozgrywa prawdziwą walkę na zegarze testowym
 * (zabójstwa i doświadczenie przez `seconds` s) dla wszystkich podklas na danym poziomie.
 */
async function liveRun(level, seconds) {
    const g = await openGame({ seed: 1 });
    const catalog = await g.evaluate(() =>
        Object.values(characterSubclasses).map(s => ({ id: s.id, classId: s.classId }))
    );
    const out = [];
    for (const sub of catalog) {
        const config = {
            classId: sub.classId, subclassId: sub.id, level, signatures: true,
            mainStat: MAIN_STAT[sub.classId], mainShare: MAIN_SHARE[sub.classId], weapon: WEAPON_BY_CLASS[sub.classId], mode: "live"
        };
        const info = await g.evaluate(measureInPage, config);
        for (let t = 0; t < seconds; t += 30) {
            await g.advance(30 * 1000);
            // Po śmierci gra zatrzymuje walkę: wznawiamy ją (to też jest czas stracony w grze).
            await g.evaluate(() => {
                if (!isFighting) {
                    window.__simLive.deaths++;
                    player.hp = getDerivedStats().maxHp;
                    startFight();
                }
            });
        }
        const result = await g.evaluate(() => ({
            exp: getOfflineTotalExperience() - window.__simLive.exp,
            deaths: window.__simLive.deaths,
            kills: (player.statistics && player.statistics.kills) || 0
        }));
        out.push({ level, build: sub.id, classId: sub.classId, seconds, location: info.location, ...result });
        await g.evaluate(() => { stopFight(); player.combatCooldownUntil = 0; });
    }
    const errors = g.pageErrors.slice(0, 3);
    await g.close();
    return { rows: out, errors };
}

function spearman(a, b) {
    const rank = values => {
        const order = values.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]);
        const ranks = [];
        order.forEach(([, i], position) => { ranks[i] = position + 1; });
        return ranks;
    };
    const ra = rank(a);
    const rb = rank(b);
    const n = a.length;
    const d2 = ra.reduce((sum, r, i) => sum + (r - rb[i]) ** 2, 0);
    return 1 - (6 * d2) / (n * (n * n - 1));
}

async function main(argsIn) {
    const args = argsIn || parseArgs(process.argv.slice(2));
    const rows = [];

    for (const level of args.levels) {
        const g = await openGame({ seed: 1 });
        const catalog = await g.evaluate(() =>
            Object.values(characterSubclasses).map(s => ({ id: s.id, classId: s.classId, name: s.name }))
        );
        const builds = [];
        Object.keys(MAIN_STAT).forEach(classId => {
            if (level < SUBCLASS_LEVEL) builds.push({ classId, subclassId: null, label: classId });
            else catalog.filter(s => s.classId === classId).forEach(s => builds.push({ classId, subclassId: s.id, label: s.id }));
        });

        for (const build of builds) {
            const variants = build.subclassId ? [true, false] : [true];
            for (const signatures of variants) {
                const result = await g.evaluate(measureInPage, {
                    classId: build.classId,
                    subclassId: build.subclassId,
                    level,
                    signatures,
                    mainStat: MAIN_STAT[build.classId],
                    mainShare: MAIN_SHARE[build.classId],
                    weapon: WEAPON_BY_CLASS[build.classId]
                });
                rows.push({ level, build: build.label, classId: build.classId, signatures, ...result });
            }
        }
        if (g.pageErrors.length) console.error("Błędy strony przy poz. " + level + ":", g.pageErrors.slice(0, 3));
        await g.close();
    }

    return { args, rows };
}

function median(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const round2 = value => Math.round(value * 100) / 100;

/*
 * Wskaźnik = exp/h budowy (z sygnaturami) ÷ mediana exp/h wszystkich budów na tym poziomie.
 * Wpływ sygnatur = wynik z nimi ÷ wynik bez nich (te same punkty, bez sygnatur wydane gdzie indziej).
 */
function analyse(rows) {
    const byLevel = {};
    rows.filter(r => r.signatures).forEach(r => {
        (byLevel[r.level] = byLevel[r.level] || []).push(r);
    });
    const medians = {};
    Object.entries(byLevel).forEach(([level, list]) => {
        medians[level] = median(list.map(r => r.expPerHour));
    });
    rows.forEach(r => {
        r.index = medians[r.level] > 0 ? round2(r.expPerHour / medians[r.level]) : 0;
    });

    const signatureImpact = [];
    rows.filter(r => r.signatures).forEach(on => {
        const off = rows.find(r => !r.signatures && r.level === on.level && r.build === on.build);
        if (!off) return;
        signatureImpact.push({
            level: on.level,
            build: on.build,
            classId: on.classId,
            expRatio: off.expPerHour > 0 ? round2(on.expPerHour / off.expPerHour) : 0,
            dpsRatio: off.dps > 0 ? round2(on.dps / off.dps) : 0,
            deathsOn: on.deaths,
            deathsOff: off.deaths
        });
    });

    /* Rozrzut wewnątrz klasy: najlepsza ÷ najgorsza podklasa (z sygnaturami). */
    const classSpread = [];
    Object.keys(byLevel).forEach(level => {
        const classes = {};
        byLevel[level].filter(r => r.build.includes("_")).forEach(r => {
            (classes[r.classId] = classes[r.classId] || []).push(r.expPerHour);
        });
        Object.entries(classes).forEach(([classId, values]) => {
            if (values.length > 1) {
                classSpread.push({ level: Number(level), classId, ratio: round2(Math.max(...values) / Math.min(...values)) });
            }
        });
    });

    /* Rozrzut między klasami: średni wskaźnik klasy. */
    const classIndex = [];
    Object.keys(byLevel).forEach(level => {
        const perClass = {};
        byLevel[level].forEach(r => {
            (perClass[r.classId] = perClass[r.classId] || []).push(r.index);
        });
        Object.entries(perClass).forEach(([classId, values]) => {
            classIndex.push({ level: Number(level), classId, index: round2(values.reduce((a, b) => a + b, 0) / values.length) });
        });
    });

    return { medians, signatureImpact, classSpread, classIndex };
}

function renderMarkdown({ args, rows }, analysis) {
    const { medians, signatureImpact, classSpread, classIndex } = analysis;
    const lines = [];
    lines.push("# Raport balansu (symulator)");
    lines.push("");
    lines.push("Wygenerowano: `node tools/balanceSim.js`. Model walki offline, godzina walki w docelowej lokacji, standardowy ekwipunek (krzywe z `equipmentBalance.js`), atrybuty 70% w główną statystykę i 30% w wytrzymałość (Strażnik w całości w wytrzymałość), umiejętności kupowane zachłannie (z sygnaturami: sygnatury najpierw), bez mikstur i jedzenia.");
    lines.push("");
    lines.push("Wskaźnik = exp/h budowy ÷ mediana exp/h wszystkich budów na tym poziomie (1,00 = średnio). Wartości służą do **porównań**, nie do przewidywania prawdziwego czasu gry. Model offline jest uśredniony, więc wnioski o balansie walki na żywo wymagają potwierdzenia grą.");
    lines.push("");

    lines.push("## Średni wskaźnik klas");
    lines.push("");
    const levels = args.levels;
    lines.push("| Klasa | " + levels.map(l => "poz. " + l).join(" | ") + " |");
    lines.push("|---|" + levels.map(() => "---:").join("|") + "|");
    Object.keys(MAIN_STAT).forEach(classId => {
        lines.push("| " + classId + " | " + levels.map(l => {
            const found = classIndex.find(c => c.level === l && c.classId === classId);
            return found ? found.index.toFixed(2) : "-";
        }).join(" | ") + " |");
    });
    lines.push("");

    if (classSpread.length) {
        lines.push("## Rozrzut podklas w tej samej klasie (najlepsza ÷ najgorsza, exp/h)");
        lines.push("");
        lines.push("| Klasa | " + levels.filter(l => l >= SUBCLASS_LEVEL).map(l => "poz. " + l).join(" | ") + " |");
        lines.push("|---|" + levels.filter(l => l >= SUBCLASS_LEVEL).map(() => "---:").join("|") + "|");
        Object.keys(MAIN_STAT).forEach(classId => {
            lines.push("| " + classId + " | " + levels.filter(l => l >= SUBCLASS_LEVEL).map(l => {
                const found = classSpread.find(c => c.level === l && c.classId === classId);
                return found ? found.ratio.toFixed(2) : "-";
            }).join(" | ") + " |");
        });
        lines.push("");
    }

    if (signatureImpact.length) {
        lines.push("## Wpływ sygnatur (z sygnaturami ÷ bez nich)");
        lines.push("");
        lines.push("| Poziom | Podklasa | exp/h | dps | zgony z / bez |");
        lines.push("|---:|---|---:|---:|---:|");
        signatureImpact.sort((a, b) => a.level - b.level || a.build.localeCompare(b.build)).forEach(r => {
            lines.push(`| ${r.level} | ${r.build} | ${r.expRatio.toFixed(2)} | ${r.dpsRatio.toFixed(2)} | ${r.deathsOn} / ${r.deathsOff} |`);
        });
        lines.push("");
    }

    const outliers = rows.filter(r => r.signatures && (r.index > 1.5 || r.index < 0.6));
    lines.push("## Budowy odstające od mediany (wskaźnik > 1,50 lub < 0,60)");
    lines.push("");
    if (!outliers.length) lines.push("Brak.");
    else outliers.sort((a, b) => a.level - b.level || b.index - a.index).forEach(r => lines.push(`- poz. ${r.level}: **${r.build}** ${r.index.toFixed(2)}`));
    lines.push("");

    args.levels.forEach(level => {
        const list = rows.filter(r => r.level === level);
        lines.push(`## Poziom ${level} (lokacja: ${list[0] && list[0].location}, mediana exp/h: ${Math.round(medians[level] || 0)})`);
        lines.push("");
        lines.push("| Budowa | Sygn. | exp/h | wskaźnik | dps | złoto/h | zgony | skuteczność | HP | poz. sygn. |");
        lines.push("|---|---|---:|---:|---:|---:|---:|---:|---:|---:|");
        [...list].sort((a, b) => b.index - a.index).forEach(r => {
            lines.push(`| ${r.build} | ${r.signatures ? "tak" : "nie"} | ${r.expPerHour} | ${r.index.toFixed(2)} | ${r.dps} | ${r.goldPerHour} | ${r.deaths} | ${r.efficiency} | ${r.maxHp} | ${r.signatureLevels} |`);
        });
        lines.push("");
    });
    return lines.join("\n");
}

async function liveReport(level, seconds, offlineRows) {
    const live = await liveRun(level, seconds);
    const lines = [];
    lines.push("# Walidacja: walka na żywo vs model offline (poz. " + level + ", " + seconds + " s czasu gry)");
    lines.push("");
    lines.push("| Podklasa | exp na żywo | zgony na żywo | exp/h model offline | ranga żywo | ranga model |");
    lines.push("|---|---:|---:|---:|---:|---:|");
    const model = live.rows.map(r => {
        const m = offlineRows.find(o => o.level === level && o.build === r.build && o.signatures);
        return m ? m.expPerHour : 0;
    });
    const rankOf = (values, i) => values.filter(v => v > values[i]).length + 1;
    const liveExp = live.rows.map(r => r.exp);
    live.rows.forEach((r, i) => {
        lines.push(`| ${r.build} | ${r.exp} | ${r.deaths} | ${model[i]} | ${rankOf(liveExp, i)} | ${rankOf(model, i)} |`);
    });
    const rho = spearman(liveExp, model);
    lines.push("");
    const spread = values => values.length ? Math.max(...values) / Math.min(...values) : 0;
    lines.push("Rozrzut najlepsza ÷ najgorsza podklasa: na żywo **" + spread(liveExp).toFixed(2) + "**, model offline **" + spread(model).toFixed(2) + "**.");
    lines.push("");
    lines.push("Korelacja rang (Spearman): **" + rho.toFixed(2) + "** (1 = identyczny ranking, 0 = brak związku). Gdy klasy są wyrównane, wartości leżą blisko siebie i ranga zależy głównie od szumu krótkiej próby, więc porównuj przede wszystkim rozrzut.");
    if (live.errors.length) lines.push("\nBłędy strony: " + live.errors.join("; "));
    return { text: lines.join("\n"), rho, spreadLive: Math.max(...liveExp) / Math.min(...liveExp), spreadModel: Math.max(...model) / Math.min(...model), rows: live.rows };
}

if (require.main === module) {
    main().then(({ args, rows }) => {
        const analysis = analyse(rows);
        if (args.json) console.log(JSON.stringify({ rows, analysis }, null, 1));
        let md = renderMarkdown({ args, rows }, analysis);
        const finish = async () => {
            if (args.live) {
                const level = args.levels.find(l => l >= SUBCLASS_LEVEL) || SUBCLASS_LEVEL;
                const report = await liveReport(level, args.live, rows);
                md += "\n\n" + report.text;
            }
            if (args.md) fs.writeFileSync(path.resolve(args.md), md + "\n");
            else if (!args.json) console.log(md);
            await closeBrowser();
        };
        return finish();
    }).catch(error => {
        console.error(error);
        process.exit(1);
    });
}

module.exports = { MAIN_SHARE, measureInPage, main, liveRun, spearman, analyse, median, renderMarkdown, MAIN_STAT, WEAPON_BY_CLASS, SUBCLASS_LEVEL };
