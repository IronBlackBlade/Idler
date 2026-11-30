const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

const SUBCLASSES = [
    "warrior_berserker", "warrior_slayer", "hunter_archer", "hunter_crossbowman", "mage_warlock",
    "mage_druid", "guardian_bastion", "guardian_light", "rogue_poisoner", "rogue_assassin"
];

test("dane: każda podklasa ma 2 sygnaturowe pasywki z unikalną mechaniką i poprawnymi wymaganiami", async () => {
    const g = await openGame();
    const r = await g.evaluate((subclasses) => {
        const out = { bad: [], perSubclass: {}, keys: [] };
        const ids = new Set(Object.keys(skills));
        subclasses.forEach((sub) => {
            const sig = Object.values(skills).filter(
                (s) => s.requiredSubclass === sub && s.effect && Object.keys(s.effect).some((k) => /^sig.+PerLevel$/.test(k))
            );
            out.perSubclass[sub] = sig.length;
            sig.forEach((s) => {
                out.keys.push(Object.keys(s.effect)[0]);
                if (s.requiredClass !== characterSubclasses[sub].classId) out.bad.push(s.id + ": zła klasa");
                if (s.requiredLevel < SUBCLASS_UNLOCK_LEVEL) out.bad.push(s.id + ": poziom poniżej odblokowania podklasy");
                if (!(s.costPerLevel >= 2)) out.bad.push(s.id + ": koszt");
                (s.prerequisites || []).forEach((p) => {
                    if (!ids.has(p.skillId)) out.bad.push(s.id + " -> " + p.skillId);
                });
            });
        });
        return out;
    }, SUBCLASSES);
    assert.deepEqual(r.bad, []);
    SUBCLASSES.forEach((sub) => assert.equal(r.perSubclass[sub], 2, sub));
    assert.equal(new Set(r.keys).size, 20, "20 różnych mechanik");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("bez wybranej podklasy umiejętności sygnaturowe nie działają", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.level = 80;
        player.classId = "warrior";
        player.subclassId = null;
        player.skills = { ber_blood_frenzy: 3 };
        const v = getSignatureValues();
        return Object.values(v).every((x) => x === 0);
    });
    assert.equal(r, true);
    await g.close();
});

test("Berserker: Szał krwi daje więcej obrażeń przy niskim HP", async () => {
    const g = await openGame({ seed: 5 });
    const r = await g.evaluate(() => {
        player.level = 80;
        player.classId = "warrior";
        player.subclassId = "warrior_berserker";
        player.skills = { ber_blood_frenzy: 3 };
        enemy.hp = enemy.maxHp = 1e9;
        resetSignatureCombatState();
        const maxHp = getDerivedStats().maxHp;
        const hit = (fraction) => {
            player.hp = Math.floor(maxHp * fraction);
            return applySignatureAttackModifiers({ damage: 1000, isCritical: false });
        };
        const full = hit(1);
        const half = hit(0.5);
        const low = hit(0.1);
        return { full: full.damage, half: half.damage, low: low.damage, values: getSignatureValues().lowHpDamage };
    });
    assert.equal(r.values, 4.5);
    assert.equal(r.full, 1000);
    assert.ok(r.half > r.full && r.low > r.half, JSON.stringify(r));
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("Krwiożerczość: po zabiciu przeciwnika leczy, a Pęd zabójcy daje premię następnego ataku", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.level = 80;
        player.classId = "warrior";
        player.subclassId = "warrior_berserker";
        player.skills = { ber_bloodlust: 3 };
        const maxHp = getDerivedStats().maxHp;
        player.hp = Math.floor(maxHp * 0.5);
        const before = player.hp;
        const kill = onSignatureEnemyDefeated();
        const healed = player.hp - before;

        player.classId = "rogue";
        player.subclassId = "rogue_assassin";
        player.skills = { as_momentum: 3 };
        resetSignatureCombatState();
        enemy.hp = enemy.maxHp = 1e9;
        onSignatureEnemyDefeated();
        const first = applySignatureAttackModifiers({ damage: 1000, isCritical: false }).damage;
        const second = applySignatureAttackModifiers({ damage: 1000, isCritical: false }).damage;
        return { healed, expected: Math.floor((maxHp * 6) / 100), kill: kill.heal, first, second };
    });
    assert.equal(r.healed, r.expected);
    assert.equal(r.kill, r.expected);
    assert.equal(r.first, 1180);
    assert.equal(r.second, 1000, "premia jest jednorazowa");
    await g.close();
});

test("Bastion: blok zmniejsza obrażenia, a Strzał z uniku i Sprawiedliwy odwet są jednorazowe", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        player.level = 80;
        player.classId = "guardian";
        player.subclassId = "guardian_bastion";
        player.skills = { bas_shield_block: 3, bas_final_bulwark: 3 };
        const v = getSignatureValues();
        let blocks = 0;
        for (let i = 0; i < 400; i++) if (applySignatureIncomingDamage(100).blocked) blocks++;

        player.subclassId = "guardian_light";
        player.skills = { lt_retribution: 3, lt_holy_mending: 3 };
        resetSignatureCombatState();
        enemy.hp = enemy.maxHp = 1e9;
        player.hp = Math.floor(getDerivedStats().maxHp / 2);
        const hpBefore = player.hp;
        const hit = onSignaturePlayerHit(100);
        const boosted = applySignatureAttackModifiers({ damage: 1000, isCritical: false }).damage;
        const normal = applySignatureAttackModifiers({ damage: 1000, isCritical: false }).damage;
        return { block: v.blockChance, lowHp: v.lowHpReduction, blocks, heal: hit.heal, healed: player.hp - hpBefore, boosted, normal };
    });
    assert.equal(r.block, 12);
    assert.equal(r.lowHp, 12);
    assert.ok(r.blocks > 20 && r.blocks < 80, "ok. 12% z 400 prób: " + r.blocks);
    assert.equal(r.heal, 18);
    assert.equal(r.healed, 18);
    assert.equal(r.boosted, 1180);
    assert.equal(r.normal, 1000);
    await g.close();
});

test("walka na żywo z sygnaturami nie powoduje błędów (Druid + Truciciel)", async () => {
    const g = await openGame({ seed: 9 });
    for (const [classId, subclassId, sk] of [
        ["mage", "mage_druid", { dr_wild_growth: 3, dr_thorn_bark: 3 }],
        ["rogue", "rogue_poisoner", { po_venom_power: 3, po_weakening_toxin: 3 }],
        ["hunter", "hunter_archer", { arc_focus: 3, arc_evasive_shot: 3 }]
    ]) {
        await g.evaluate(([c, s, k]) => {
            stopFight();
            player.level = 70;
            player.classId = c;
            player.subclassId = s;
            player.skills = k;
            player.hp = getDerivedStats().maxHp;
            startFight();
        }, [classId, subclassId, sk]);
        await g.advance(30000);
    }
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("dane: każda klasa ma jedną wyróżniającą pasywkę od poz. 16, poza łańcuchem, wymagającą tylko adepta", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const out = [];
        ["warrior", "hunter", "mage", "guardian", "rogue"].forEach((classId) => {
            const sig = Object.values(skills).filter((s) => s.requiredClass === classId && s.classSignature);
            if (sig.length !== 1) out.push(classId + ": " + sig.length);
            sig.forEach((s) => {
                if (s.requiredSubclass) out.push(s.id + " nie powinna wymagać podklasy");
                if (s.requiredLevel !== 16) out.push(s.id + " poziom");
                const reqs = s.prerequisites || [];
                if (reqs.length !== 1 || !/(offense|defense)_adept$/.test(reqs[0].skillId)) out.push(s.id + " wymagania: " + JSON.stringify(reqs));
                // żadna inna umiejętność nie może wymagać tej (nie blokuje łańcucha)
                Object.values(skills).forEach((o) => {
                    (o.prerequisites || []).forEach((p) => {
                        if (p.skillId === s.id) out.push(o.id + " wymaga sygnatury " + s.id);
                    });
                });
            });
        });
        return out;
    });
    assert.deepEqual(r, []);
    await g.close();
});

test("klasowe wyróżniki działają bez podklasy: Rozpęd, Czysty strzał, Zaparcie, Śliskie palce, Przepływ many", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const out = {};
        player.level = 30;
        enemy.hp = enemy.maxHp = 1e9;
        const maxHp = () => getDerivedStats().maxHp;

        player.classId = "warrior";
        player.subclassId = null;
        player.skills = { war_momentum: 3 };
        resetSignatureCombatState();
        player.hp = maxHp();
        onSignatureEnemyDefeated();
        onSignatureEnemyDefeated();
        out.streak = applySignatureAttackModifiers({ damage: 1000, isCritical: false }).damage;

        player.classId = "hunter";
        player.skills = { hun_clear_shot: 3 };
        resetSignatureCombatState();
        player.hp = maxHp();
        out.healthy = applySignatureAttackModifiers({ damage: 1000, isCritical: false }).damage;
        player.hp = Math.floor(maxHp() / 2);
        out.wounded = applySignatureAttackModifiers({ damage: 1000, isCritical: false }).damage;

        player.classId = "guardian";
        player.skills = { grd_bracing: 3 };
        resetSignatureCombatState();
        player.hp = maxHp();
        const first = applySignatureIncomingDamage(100).damage;
        onSignaturePlayerHit(100);
        onSignaturePlayerHit(100);
        const third = applySignatureIncomingDamage(100).damage;
        resetSignatureEnemyState();
        out.brace = [first, third, applySignatureIncomingDamage(100).damage];

        player.classId = "rogue";
        player.skills = { rog_slippery: 3 };
        resetSignatureCombatState();
        player.hp = Math.floor(maxHp() / 2);
        const hp0 = player.hp;
        out.dodgeHeal = [onSignatureDodge(), player.hp - hp0, Math.floor(maxHp() * 0.03)];

        player.classId = "mage";
        player.skills = { mag_mana_flow: 3 };
        player.mana = 0;
        out.mana = [applySignatureCombatRegen().mana, player.mana, Math.floor(getDerivedStats().maxMana * 0.03)];
        return out;
    });
    assert.equal(r.streak, 1120);
    assert.equal(r.healthy, 1120);
    assert.equal(r.wounded, 1000);
    assert.deepEqual(r.brace, [100, 88, 100]);
    assert.equal(r.dodgeHeal[0], r.dodgeHeal[1]);
    assert.equal(r.dodgeHeal[1], r.dodgeHeal[2]);
    assert.equal(r.mana[0], r.mana[1]);
    assert.equal(r.mana[1], r.mana[2]);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("offline: sygnatury zwiększają wyniki walki, a bez nich nic się nie zmienia", async () => {
    const run = async (skills) => {
        const g = await openGame({ seed: 11 });
        const r = await g.evaluate((sk) => {
            player.level = 80;
            player.classId = "warrior";
            player.subclassId = "warrior_berserker";
            player.skills = sk;
            player.hp = getDerivedStats().maxHp;
            startFight();
            const model = getOfflineSignatureModel(100);
            const exp0 = getOfflineTotalExperience();
            simulateOfflineProgress(3600, "combat");
            return { model, exp: getOfflineTotalExperience() - exp0, kills: player.statistics && player.statistics.kills };
        }, skills);
        assert.deepEqual(g.pageErrors, []);
        await g.close();
        return r;
    };
    const none = await run({});
    const sig = await run({ ber_blood_frenzy: 5 });
    assert.equal(none.model.outgoingMultiplier, 1);
    assert.equal(none.model.healingPerSecond, 0);
    assert.ok(sig.model.outgoingMultiplier > 1, JSON.stringify(sig.model));
    assert.ok(sig.exp >= none.exp, `exp ${sig.exp} < ${none.exp}`);
});

test("UI: każda umiejętność sygnaturowa ma ikonę i policzony opis wartości", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const sig = Object.values(skills).filter(s => s.signatureKey);
        return {
            count: sig.length,
            noIcon: sig.filter(s => !s.icon).map(s => s.id),
            noText: sig.filter(s => !formatSignatureDetail(s.signatureKey, 1, 1)).map(s => s.id),
            sample: formatSignatureDetail("lowHpDamage", 1.5, 3),
            html: getSignatureDetailHtml(skills.ber_blood_frenzy, 1).replace(/\s+/g, " ")
        };
    });
    assert.equal(r.count, 25);
    assert.deepEqual(r.noIcon, []);
    assert.deepEqual(r.noText, []);
    assert.equal(r.sample, "+4,5% obrażeń za każde 10% brakującego HP");
    assert.ok(r.html.includes("Teraz") && r.html.includes("Następny poziom"), r.html);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("UI: ikony węzłów – wszystkie umiejętności mają ikonę, a ✨ nie jest już zapasową", async () => {
    const g = await openGame();
    const r = await g.evaluate(() => {
        const all = Object.values(skills);
        const generic = all.filter(s => getSkillNodeIcon(s) === "✨").map(s => s.id);
        return {
            total: all.length,
            empty: all.filter(s => !getSkillNodeIcon(s)).map(s => s.id),
            generic,
            rogueMelee: getSkillNodeIcon(skills.rog_skilled_blade),
            crit: getSkillNodeIcon(skills.war_warrior_eye),
            hp: getSkillNodeIcon(skills.war_thick_hide)
        };
    });
    assert.deepEqual(r.empty, []);
    assert.deepEqual(r.generic, []);
    assert.equal(r.rogueMelee, "🗡️");
    assert.equal(r.crit, "🎯");
    assert.equal(r.hp, "❤️");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
