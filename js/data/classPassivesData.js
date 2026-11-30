/*
 * Dodatkowe pasywne umiejętności klas (drzewka "Sztuki ...").
 * Każda klasa dostaje ok. 20 umiejętności na starcie
 * (aktywne + pasywne). Wszystkie premie korzystają z istniejących
 * kluczy efektów obsługiwanych w walce, więc działają od razu.
 *
 * Wiersz: [id, nazwa, gałąź, poziom postaci, maks. poziom, klucz efektu, wartość/poziom]
 */
(function () {
    const EFFECTS = {
        meleeDamage: ["meleeDamagePercentPerLevel", "Zwiększa obrażenia bronią białą o"],
        rangedDamage: ["rangedDamagePercentPerLevel", "Zwiększa obrażenia bronią dystansową o"],
        magicDamage: ["magicDamagePercentPerLevel", "Zwiększa obrażenia magiczne o"],
        critChance: ["critChancePercentPerLevel", "Zwiększa szansę na trafienie krytyczne o"],
        critDamage: ["critDamagePercentPerLevel", "Zwiększa obrażenia trafień krytycznych o"],
        rangedCritChance: ["rangedCritChancePercentPerLevel", "Zwiększa szansę na trafienie krytyczne bronią dystansową o"],
        rangedCritDamage: ["rangedCritDamagePercentPerLevel", "Zwiększa obrażenia dystansowych trafień krytycznych o"],
        rangedAttackSpeed: ["rangedAttackSpeedPercentPerLevel", "Zwiększa szybkość ataku bronią dystansową o"],
        rogueAttackSpeed: ["rogueAttackSpeedPercentPerLevel", "Zwiększa szybkość ataku bronią białą o"],
        dodge: ["dodgeChancePercentPerLevel", "Zwiększa szansę na unik o"],
        maxHp: ["maxHpPercentPerLevel", "Zwiększa maksymalne HP o"],
        maxMana: ["maxManaPercentPerLevel", "Zwiększa maksymalną manę o"],
        armor: ["armorPercentPerLevel", "Zwiększa pancerz z wyposażenia o"],
        warriorReduction: ["receivedDamageReductionPercentPerLevel", "Zmniejsza otrzymywane obrażenia o"],
        guardianReduction: ["guardianDamageReductionPercentPerLevel", "Zmniejsza otrzymywane obrażenia o"],
        manaCost: ["spellManaCostReductionPercentPerLevel", "Zmniejsza koszt many czarów o"],
        offensiveSpell: ["offensiveSpellDamagePercentPerLevel", "Zwiększa obrażenia umiejętności ofensywnych o"],
        defensiveSpell: ["defensiveSpellPowerPercentPerLevel", "Zwiększa siłę umiejętności ochronnych i leczących o"]
    };

    /*
     * Efekty sygnaturowe podklas (mechaniki z js/core/signatureCore.js):
     * każdy klucz mechaniki dostaje własny klucz efektu "sig<Nazwa>PerLevel".
     */
    const SIGNATURE_EFFECT_KEYS = {};

    [...Object.values(SUBCLASS_SIGNATURE_ROWS), ...Object.values(CLASS_SIGNATURE_ROWS)].forEach(rows => {
        rows.forEach(row => {
            const effectKey = "sig" + row[5].charAt(0).toUpperCase() + row[5].slice(1) + "PerLevel";

            SIGNATURE_EFFECT_KEYS[row[5]] = effectKey;
            EFFECTS["sig_" + row[5]] = [effectKey, ""];
        });
    });

    const CLASS_TREES = {
        warrior: {
            tree: "warrior_arts",
            rows: [
                ["war_blade_drill", "Musztra ostrza", "offensive_arts", 11, 5, "meleeDamage", 2],
                ["war_brutal_force", "Brutalna siła", "offensive_arts", 14, 3, "meleeDamage", 3],
                ["war_warrior_eye", "Oko wojownika", "offensive_arts", 17, 3, "critChance", 2],
                ["war_crushing_blows", "Druzgocące ciosy", "offensive_arts", 21, 3, "critDamage", 8],
                ["war_art_fury", "Furia sztuk", "offensive_arts", 25, 3, "offensiveSpell", 3],
                ["war_war_chief", "Wódz wojenny", "offensive_arts", 29, 3, "meleeDamage", 3],
                ["war_blade_master", "Mistrz ostrza", "offensive_arts", 33, 3, "critChance", 2],
                ["war_thick_hide", "Gruba skóra", "defensive_arts", 12, 3, "maxHp", 3],
                ["war_hardened_armor", "Hartowany pancerz", "defensive_arts", 16, 3, "armor", 4],
                ["war_iron_will", "Żelazna wola", "defensive_arts", 19, 3, "warriorReduction", 1.5],
                ["war_unbroken_body", "Niezłomne ciało", "defensive_arts", 23, 3, "maxHp", 4],
                ["war_guard_stance", "Postawa obronna", "defensive_arts", 27, 3, "defensiveSpell", 4],
                ["war_steel_resolve", "Stalowa determinacja", "defensive_arts", 31, 3, "warriorReduction", 2]
            ]
        },
        hunter: {
            tree: "hunter_arts",
            rows: [
                ["hun_archer_drill", "Wprawa łucznika", "offensive_arts", 11, 5, "rangedDamage", 2],
                ["hun_steady_hand", "Pewna dłoń", "offensive_arts", 14, 3, "rangedCritChance", 2],
                ["hun_swift_bow", "Szybki łuk", "offensive_arts", 17, 3, "rangedAttackSpeed", 3],
                ["hun_true_shot", "Celny cios", "offensive_arts", 21, 3, "rangedCritDamage", 8],
                ["hun_hunt_power", "Siła polowania", "offensive_arts", 25, 3, "offensiveSpell", 3],
                ["hun_deadly_range", "Zabójczy zasięg", "offensive_arts", 29, 3, "rangedDamage", 3],
                ["hun_arrow_master", "Mistrz strzały", "offensive_arts", 33, 3, "critChance", 2],
                ["hun_forest_agility", "Leśna zwinność", "defensive_arts", 12, 3, "dodge", 2],
                ["hun_leather_armor", "Skórzany pancerz", "defensive_arts", 16, 3, "armor", 4],
                ["hun_vigilance", "Czujność", "defensive_arts", 19, 3, "dodge", 2],
                ["hun_tracker_stamina", "Wytrzymałość tropiciela", "defensive_arts", 23, 3, "maxHp", 3],
                ["hun_survival_instinct", "Instynkt przetrwania", "defensive_arts", 27, 3, "defensiveSpell", 4],
                ["hun_forest_spirit", "Duch lasu", "defensive_arts", 31, 3, "maxHp", 4]
            ]
        },
        mage: {
            tree: "mage_arts",
            /* Mag nie miał jeszcze adeptów i mistrzostw - dostaje je tak jak inne klasy. */
            extra: [
                { id: "mag_offense_adept", name: "Adept żywiołów", branch: "general", level: 10, max: 5, effect: "offensiveSpell", value: 2 },
                { id: "mag_defense_adept", name: "Adept osłon", branch: "general", level: 10, max: 5, effect: "defensiveSpell", value: 2 },
                { id: "mag_offense_mastery", name: "Mistrz żywiołów", branch: "offensive_arts", level: 40, max: 1, effect: "offensiveSpell", value: 20, cost: 3, golds: [300000], prerequisite: { skillId: "mag_energy_surge", requiredSkillLevel: 5 }, text: "Zwiększa końcowe obrażenia wszystkich umiejętności ofensywnych o 20%." },
                { id: "mag_defense_mastery", name: "Mistrz osłon", branch: "defensive_arts", level: 40, max: 1, effect: "defensiveSpell", value: 20, cost: 3, golds: [300000], prerequisite: { skillId: "mag_elemental_power", requiredSkillLevel: 5 }, text: "Zwiększa siłę wszystkich umiejętności ochronnych o 20%." }
            ],
            rows: [
                ["mag_elemental_focus", "Skupienie żywiołów", "offensive_arts", 11, 5, "magicDamage", 2],
                ["mag_spell_power", "Moc zaklęć", "offensive_arts", 14, 3, "magicDamage", 3],
                ["mag_efficient_flow", "Wydajny przepływ", "offensive_arts", 17, 3, "manaCost", 3],
                ["mag_arcane_resonance", "Rezonans arkanów", "offensive_arts", 21, 3, "offensiveSpell", 3],
                ["mag_mana_depth", "Głębia many", "offensive_arts", 25, 3, "maxMana", 4],
                ["mag_spell_precision", "Precyzja czaru", "offensive_arts", 29, 3, "critChance", 2],
                ["mag_storm_mind", "Burzowy umysł", "offensive_arts", 33, 3, "magicDamage", 4],
                ["mag_magic_resistance", "Magiczna odporność", "defensive_arts", 12, 3, "maxHp", 3],
                ["mag_mana_reservoir", "Rezerwuar many", "defensive_arts", 16, 3, "maxMana", 5],
                ["mag_barrier_runes", "Barierowe runy", "defensive_arts", 19, 3, "defensiveSpell", 5],
                ["mag_thrifty_flow", "Oszczędny przepływ", "defensive_arts", 23, 3, "manaCost", 3],
                ["mag_arcane_skin", "Arkaniczna skóra", "defensive_arts", 27, 3, "maxHp", 4],
                ["mag_protective_sigils", "Ochronne sigile", "defensive_arts", 31, 3, "defensiveSpell", 6]
            ]
        },
        guardian: {
            tree: "guardian_arts",
            rows: [
                ["grd_combat_drill", "Ćwiczenia bojowe", "offensive_arts", 11, 5, "meleeDamage", 2],
                ["grd_blow_weight", "Waga ciosu", "offensive_arts", 14, 3, "meleeDamage", 3],
                ["grd_guardian_eye", "Oko obrońcy", "offensive_arts", 17, 3, "critChance", 2],
                ["grd_justice_hammer", "Młot sprawiedliwości", "offensive_arts", 21, 3, "critDamage", 8],
                ["grd_guard_wrath", "Gniew straży", "offensive_arts", 25, 3, "offensiveSpell", 3],
                ["grd_heavy_hand", "Ciężka ręka", "offensive_arts", 29, 3, "meleeDamage", 3],
                ["grd_law_executor", "Egzekutor prawa", "offensive_arts", 33, 3, "meleeDamage", 4],
                ["grd_reinforced_plating", "Wzmocniona płyta", "defensive_arts", 12, 3, "armor", 5],
                ["grd_guardian_vigor", "Hart strażnika", "defensive_arts", 16, 3, "maxHp", 4],
                ["grd_unshaken", "Niewzruszona postawa", "defensive_arts", 19, 3, "guardianReduction", 2],
                ["grd_iron_fortress", "Żelazna cytadela", "defensive_arts", 23, 3, "armor", 5],
                ["grd_faith_shield", "Tarcza wiary", "defensive_arts", 27, 3, "defensiveSpell", 5],
                ["grd_unbroken_wall", "Niezłomny mur", "defensive_arts", 31, 3, "guardianReduction", 2]
            ]
        },
        rogue: {
            tree: "rogue_arts",
            rows: [
                ["rog_skilled_blade", "Wprawne ostrze", "offensive_arts", 11, 5, "meleeDamage", 2],
                ["rog_precise_cut", "Precyzyjne cięcie", "offensive_arts", 14, 3, "critChance", 3],
                ["rog_quick_blades", "Szybkie ostrza", "offensive_arts", 17, 3, "rogueAttackSpeed", 4],
                ["rog_fatal_precision", "Śmiertelna precyzja", "offensive_arts", 21, 3, "critDamage", 10],
                ["rog_shadow_arts", "Mrok sztuk", "offensive_arts", 25, 3, "offensiveSpell", 3],
                ["rog_surprise_strike", "Cios z zaskoczenia", "offensive_arts", 29, 3, "meleeDamage", 3],
                ["rog_knife_master", "Mistrz noża", "offensive_arts", 33, 3, "critChance", 2],
                ["rog_nimble_legs", "Zwinne nogi", "defensive_arts", 12, 3, "dodge", 2],
                ["rog_light_armor", "Lekki pancerz", "defensive_arts", 16, 3, "armor", 4],
                ["rog_shadow_motion", "Cień w ruchu", "defensive_arts", 19, 3, "dodge", 2],
                ["rog_rogue_luck", "Szczęście łotra", "defensive_arts", 23, 3, "maxHp", 3],
                ["rog_dark_veil", "Zasłona mroku", "defensive_arts", 27, 3, "defensiveSpell", 4],
                ["rog_master_dodge", "Unik mistrza", "defensive_arts", 31, 3, "dodge", 2]
            ]
        }
    };

    function goldCosts(level, max) {
        if (max >= 5) return [100, 250, 600, 1500, 4000];
        if (max === 1) return [300000];
        if (level <= 12) return [500, 1500, 4000];
        if (level <= 19) return [1200, 3500, 9000];
        if (level <= 29) return [2500, 6000, 15000];
        return [6000, 14000, 30000];
    }

    function describe(effectName, value) {
        const entry = EFFECTS[effectName];
        return entry[1] + " " + value + "% za każdy poziom.";
    }

    function addSkill(classId, treeId, def) {
        const effect = EFFECTS[def.effect];

        skills[def.id] = {
            id: def.id,
            name: def.name,
            description: def.text || describe(def.effect, def.value),
            tree: treeId,
            branch: def.branch,
            type: "passive",
            requiredClass: classId,
            requiredLevel: def.level,
            maxLevel: def.max,
            costPerLevel: def.cost || 1,
            goldCosts: def.golds || goldCosts(def.level, def.max),
            prerequisite: def.prerequisite || null,
            effect: { [effect[0]]: def.value }
        };

        if (def.signatureKey) {
            skills[def.id].signatureKey = def.signatureKey;
            skills[def.id].icon = (SIGNATURE_DISPLAY[def.signatureKey] || {}).icon;
        }

        if (def.subclass) {
            skills[def.id].requiredSubclass = def.subclass;
            skills[def.id].layoutColumn = def.column;
        }
    }

    /*
     * Podklasy: każda dochodzi do 10 umiejętności.
     * Wiersz: [id, nazwa, kolumna ("offense"/"support"), poziom postaci, maks. poziom, klucz efektu, wartość/poziom]
     */
    const SUBCLASS_TREES = {
        warrior_berserker: { classId: "warrior", rows: [
            ["ber_blood_rage", "Krwawa wściekłość", "offense", 52, 3, "meleeDamage", 3],
            ["ber_savage_blows", "Dzikie ciosy", "offense", 56, 3, "critDamage", 10],
            ["ber_war_call", "Wojenny zew", "offense", 62, 3, "offensiveSpell", 4],
            ["ber_berserk_edge", "Ostrze szału", "offense", 68, 3, "critChance", 2],
            ["ber_thick_blood", "Gęsta krew", "support", 52, 3, "maxHp", 4],
            ["ber_pain_tolerance", "Znoszenie bólu", "support", 58, 3, "warriorReduction", 2],
            ["ber_unstoppable", "Niepowstrzymany", "support", 64, 3, "maxHp", 4]
        ] },
        warrior_slayer: { classId: "warrior", rows: [
            ["sl_monster_hunter", "Łowca potworów", "offense", 52, 3, "meleeDamage", 3],
            ["sl_executioner_eye", "Oko kata", "offense", 58, 3, "critChance", 2],
            ["sl_heavy_blows", "Ciężkie razy", "offense", 64, 3, "critDamage", 10],
            ["sl_steel_will", "Stalowa wola", "support", 54, 3, "warriorReduction", 2],
            ["sl_veteran", "Weteran", "support", 60, 3, "maxHp", 4],
            ["sl_armor_mastery", "Mistrz zbroi", "support", 66, 3, "armor", 5]
        ] },
        hunter_archer: { classId: "hunter", rows: [
            ["arc_keen_sight", "Bystre oko", "offense", 52, 3, "rangedCritChance", 2],
            ["arc_long_range", "Daleki zasięg", "offense", 56, 3, "rangedDamage", 3],
            ["arc_rapid_nock", "Szybkie nakładanie", "offense", 60, 3, "rangedAttackSpeed", 3],
            ["arc_deadly_aim", "Śmiertelny cel", "offense", 66, 3, "rangedCritDamage", 10],
            ["arc_light_step", "Lekki krok", "support", 54, 3, "dodge", 2],
            ["arc_hunter_hide", "Skóra łowcy", "support", 62, 3, "armor", 5],
            ["arc_wind_walker", "Wędrowiec wiatru", "support", 70, 3, "dodge", 2]
        ] },
        hunter_crossbowman: { classId: "hunter", rows: [
            ["cro_bolt_force", "Siła bełtu", "offense", 52, 3, "rangedDamage", 3],
            ["cro_steady_aim", "Stabilny celownik", "offense", 56, 3, "rangedCritChance", 2],
            ["cro_reload_drill", "Szybkie ładowanie", "offense", 60, 3, "rangedAttackSpeed", 3],
            ["cro_piercing_power", "Moc przebicia", "offense", 66, 3, "rangedCritDamage", 10],
            ["cro_plate_armor", "Pancerz kusznika", "support", 54, 3, "armor", 5],
            ["cro_stalwart", "Wytrwałość", "support", 62, 3, "maxHp", 4],
            ["cro_cover_fire", "Ogień osłonowy", "support", 70, 3, "defensiveSpell", 4]
        ] },
        mage_warlock: { classId: "mage", rows: [
            ["wlk_dark_power", "Mroczna moc", "offense", 52, 3, "magicDamage", 3],
            ["wlk_curse_amp", "Wzmocnienie klątw", "offense", 58, 3, "offensiveSpell", 3],
            ["wlk_shadow_focus", "Cień skupienia", "offense", 62, 3, "critChance", 2],
            ["wlk_soul_flame", "Płomień duszy", "offense", 68, 3, "magicDamage", 4],
            ["wlk_void_mana", "Mana pustki", "support", 54, 3, "maxMana", 5],
            ["wlk_dark_efficiency", "Mroczna wydajność", "support", 60, 3, "manaCost", 4],
            ["wlk_life_pact", "Pakt życia", "support", 66, 3, "maxHp", 4]
        ] },
        mage_druid: { classId: "mage", rows: [
            ["dru_wild_power", "Dzika moc", "offense", 52, 3, "magicDamage", 3],
            ["dru_thorn_mastery", "Mistrz cierni", "offense", 60, 3, "offensiveSpell", 3],
            ["dru_spirit_bloom", "Rozkwit ducha", "support", 54, 3, "defensiveSpell", 5],
            ["dru_deep_roots", "Głębokie korzenie", "support", 58, 3, "maxHp", 4],
            ["dru_nature_flow", "Przepływ natury", "support", 64, 3, "manaCost", 4],
            ["dru_grove_wisdom", "Mądrość gaju", "support", 70, 3, "maxMana", 5]
        ] },
        guardian_bastion: { classId: "guardian", rows: [
            ["bas_shield_force", "Siła tarczy", "offense", 52, 3, "meleeDamage", 3],
            ["bas_bash_mastery", "Mistrz zderzeń", "offense", 60, 3, "critDamage", 10],
            ["bas_steel_fist", "Stalowa pięść", "offense", 66, 3, "meleeDamage", 3],
            ["bas_wall_plating", "Płyta muru", "support", 54, 3, "armor", 5],
            ["bas_resolute", "Nieugiętość", "support", 56, 3, "guardianReduction", 2],
            ["bas_stone_body", "Kamienne ciało", "support", 62, 3, "maxHp", 4],
            ["bas_last_stand", "Ostatnia reduta", "support", 68, 3, "guardianReduction", 2]
        ] },
        guardian_light: { classId: "guardian", rows: [
            ["lgt_holy_wrath", "Święty gniew", "offense", 52, 3, "meleeDamage", 3],
            ["lgt_radiance", "Blask", "offense", 58, 3, "offensiveSpell", 3],
            ["lgt_zeal", "Żar wiary", "offense", 64, 3, "critChance", 2],
            ["lgt_prayer", "Modlitwa", "support", 54, 3, "defensiveSpell", 5],
            ["lgt_divine_grace", "Boska łaska", "support", 56, 3, "maxHp", 4],
            ["lgt_halo", "Aureola", "support", 62, 3, "guardianReduction", 2],
            ["lgt_mercy", "Miłosierdzie", "support", 68, 3, "defensiveSpell", 5]
        ] },
        rogue_poisoner: { classId: "rogue", rows: [
            ["poi_sharp_venom", "Ostry jad", "offense", 52, 3, "meleeDamage", 3],
            ["poi_swift_poison", "Szybka trucizna", "offense", 56, 3, "rogueAttackSpeed", 4],
            ["poi_deep_toxin", "Głęboka toksyna", "offense", 62, 3, "critDamage", 10],
            ["poi_lethal_dose", "Śmiertelna dawka", "offense", 68, 3, "critChance", 2],
            ["poi_antidote", "Antidotum", "support", 54, 3, "maxHp", 4],
            ["poi_shadow_steps", "Cienisty krok", "support", 58, 3, "dodge", 2],
            ["poi_fume_mask", "Maska oparów", "support", 64, 3, "armor", 5]
        ] },
        rogue_assassin: { classId: "rogue", rows: [
            ["ass_silent_blade", "Cichy nóż", "offense", 52, 3, "meleeDamage", 3],
            ["ass_vital_points", "Punkty witalne", "offense", 56, 3, "critChance", 3],
            ["ass_killing_edge", "Zabójcze ostrze", "offense", 62, 3, "critDamage", 12],
            ["ass_swift_death", "Szybka śmierć", "offense", 68, 3, "rogueAttackSpeed", 4],
            ["ass_shadow_dodge", "Unik cienia", "support", 54, 3, "dodge", 2],
            ["ass_night_skin", "Nocna skóra", "support", 60, 3, "armor", 5],
            ["ass_survivor", "Przetrwanie", "support", 66, 3, "maxHp", 4]
        ] }
    };

    function subclassGoldCosts(level) {
        if (level < 60) return [6000, 14000, 30000];
        if (level < 70) return [12000, 28000, 60000];
        return [20000, 45000, 95000];
    }

    Object.keys(SUBCLASS_TREES).forEach(treeId => {
        const config = SUBCLASS_TREES[treeId];

        (SUBCLASS_SIGNATURE_ROWS[treeId] || []).forEach(row => {
            addSkill(config.classId, treeId, {
                id: row[0],
                name: row[1],
                branch: treeId.split("_")[1],
                subclass: treeId,
                column: row[2],
                level: row[3],
                max: row[4],
                effect: "sig_" + row[5],
                signatureKey: row[5],
                value: row[6],
                text: row[7],
                cost: 2,
                golds: subclassGoldCosts(row[3])
            });
        });

        config.rows.forEach(row => {
            addSkill(config.classId, treeId, {
                id: row[0],
                name: row[1],
                branch: treeId.split("_")[1],
                subclass: treeId,
                column: row[2],
                level: row[3],
                max: row[4],
                effect: row[5],
                value: row[6],
                golds: subclassGoldCosts(row[3])
            });
        });
    });

    Object.keys(CLASS_TREES).forEach(classId => {
        const config = CLASS_TREES[classId];

        (config.extra || []).forEach(def => addSkill(classId, config.tree, def));

        (CLASS_SIGNATURE_ROWS[classId] || []).forEach(row => {
            addSkill(classId, config.tree, {
                id: row[0],
                name: row[1],
                branch: row[2],
                level: row[3],
                max: row[4],
                effect: "sig_" + row[5],
                signatureKey: row[5],
                value: row[6],
                text: row[7],
                cost: 2,
                golds: [1200, 3500, 9000]
            });

            skills[row[0]].classSignature = true;
        });

        config.rows.forEach(row => {
            addSkill(classId, config.tree, {
                id: row[0],
                name: row[1],
                branch: row[2],
                level: row[3],
                max: row[4],
                effect: row[5],
                value: row[6]
            });
        });
    });

    /*
     * Wymagania w drzewku: kolejna umiejętność w gałęzi odblokowuje się dopiero
     * po rozwinięciu poprzedniej (min. 2 poziomy lub jej maksimum, jeśli niższe).
     * Pierwsza umiejętność gałęzi Sztuk wymaga odpowiedniego adepta (karta główna).
     * Kolejność gałęzi jest taka sama jak w UI: poziom postaci, potem kolejność definicji.
     */
    function chainRequirement(previous) {
        return {
            skillId: previous.id,
            requiredSkillLevel: Math.min(2, previous.maxLevel)
        };
    }

    function addPrerequisite(skill, requirement) {
        const existing = [];

        if (Array.isArray(skill.prerequisites)) {
            existing.push(...skill.prerequisites);
        } else if (skill.prerequisite) {
            existing.push(skill.prerequisite);
        }

        existing.push(requirement);
        skill.prerequisites = existing;
        skill.prerequisite = null;
    }

    function linkChain(list, rootRequirement) {
        const ordered = list
            .map((skill, index) => ({ skill, index }))
            .sort((a, b) =>
                (a.skill.requiredLevel - b.skill.requiredLevel) || (a.index - b.index)
            )
            .map(entry => entry.skill);

        ordered.forEach((skill, index) => {
            if (index > 0) {
                addPrerequisite(skill, chainRequirement(ordered[index - 1]));
            } else if (rootRequirement) {
                addPrerequisite(skill, rootRequirement);
            }
        });
    }

    skillTrees.forEach(tree => {
        const treeSkills = Object.values(skills).filter(skill => skill.tree === tree.id);

        if (/_arts$/.test(tree.id)) {
            const adepts = {
                offensive_arts: treeSkills.find(skill => /offense_adept$/.test(skill.id)),
                defensive_arts: treeSkills.find(skill => /defense_adept$/.test(skill.id))
            };

            ["offensive_arts", "defensive_arts"].forEach(branch => {
                const adept = adepts[branch];

                linkChain(
                    treeSkills.filter(skill => skill.branch === branch && !skill.classSignature),
                    adept ? { skillId: adept.id, requiredSkillLevel: 1 } : null
                );

                /*
                 * Wyróżniająca pasywka klasy nie należy do łańcucha (nie blokuje
                 * dalszych umiejętności) - wymaga tylko adepta gałęzi.
                 */
                treeSkills
                    .filter(skill => skill.branch === branch && skill.classSignature)
                    .forEach(skill => {
                        if (adept) {
                            addPrerequisite(skill, { skillId: adept.id, requiredSkillLevel: 1 });
                        }
                    });
            });
        } else if (tree.requiredSubclass) {
            const isOffense = skill =>
                skill.layoutColumn === "offense" ||
                (!skill.layoutColumn && skill.type === "active" && skill.spellType === "offensive");

            linkChain(treeSkills.filter(isOffense), null);
            linkChain(treeSkills.filter(skill => !isOffense(skill)), null);
        }
    });
})();
