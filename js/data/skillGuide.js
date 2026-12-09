/*
 * Przewodnik po umiejętnościach (dane konfiguracyjne + czysta logika, bez DOM i `player`):
 *  - role umiejętności (po co rozwijać daną gałąź): ⚔ Boss, 🧭 Farmienie, 🌙 Offline,
 *    ⚒️ Crafting, 💰 Handel, 🛡 Przetrwanie,
 *  - warstwy drzewka: Podstawa → Specjalizacja → Finał,
 *  - gotowe podpowiedzi buildów (nic nie kupują automatycznie),
 *  - zasady darmowego resetu na początku gry.
 * Dane są osobno od skillsData.js, więc zmiana opisu roli nie dotyka balansu umiejętności.
 */
(function (root) {
    const SKILL_ROLES = Object.freeze({
        boss: { id: "boss", icon: "⚔", label: "Boss", hint: "Obrażenia i skuteczność w trudnych walkach z bossami." },
        farming: { id: "farming", icon: "🧭", label: "Farmienie", hint: "Szybsze zabijanie, łupy i zbieranie podczas gry." },
        offline: { id: "offline", icon: "🌙", label: "Offline", hint: "Działa także, gdy gry nie ma na ekranie." },
        crafting: { id: "crafting", icon: "⚒️", label: "Crafting", hint: "Wytwarzanie: szybciej, taniej, lepiej." },
        trade: { id: "trade", icon: "💰", label: "Handel", hint: "Lepsze ceny, zlecenia i zarobek ze sprzedaży." },
        survival: { id: "survival", icon: "🛡", label: "Przetrwanie", hint: "HP, pancerz, uniki i leczenie." }
    });

    const SKILL_LAYERS = Object.freeze({
        base: { id: "base", label: "Podstawa", order: 1, hint: "Proste premie dostępne wcześnie. Zacznij tutaj." },
        specialization: { id: "specialization", label: "Specjalizacja", order: 2, hint: "Wybierasz styl gry: w którą gałąź inwestujesz." },
        final: { id: "final", label: "Finał", order: 3, hint: "Najmocniejsza umiejętność gałęzi. Często to jedna ważna decyzja." }
    });

    /* Role wynikające z gałęzi (pierwszy z dwóch to główna rola). */
    const BRANCH_ROLES = {
        general: ["boss"],
        offensive_spells: ["boss", "farming"],
        defensive_spells: ["survival"],
        exploration_core: ["farming"],
        loot: ["farming"],
        gathering: ["farming", "offline"],
        survival: ["survival"],
        melee: ["boss", "farming"], slashing: ["boss", "farming"], blunt: ["boss"],
        ranged: ["boss", "farming"], bow: ["farming", "survival"], crossbow: ["boss"],
        magic_weapon: ["boss", "farming"], wand: ["farming"], staff: ["boss"],
        crafting_core: ["crafting"], crafting_efficiency: ["crafting"], crafting_savings: ["crafting"], crafting_quality: ["crafting"],
        trade_core: ["trade"], trade_buying: ["trade"], trade_selling: ["trade"], trade_orders: ["trade"],
        offensive_arts: ["boss"], defensive_arts: ["survival"],
        berserker: ["boss"], slayer: ["boss"], archer: ["farming", "boss"], crossbowman: ["boss"],
        warlock: ["boss"], druid: ["survival", "farming"], bastion: ["survival"], light: ["survival", "boss"],
        poisoner: ["farming", "boss"], assassin: ["boss"]
    };

    /* Wyjątki od roli gałęzi (pojedyncze umiejętności). */
    const SKILL_ROLE_OVERRIDES = {
        arcane_knowledge: ["boss", "farming"],
        protection_adept: ["survival"],
        swift_return: ["survival", "offline"],
        unyielding_explorer: ["survival"],
        experienced_gatherer: ["farming", "offline"],
        skilled_hands: ["farming", "offline"],
        bountiful_harvest: ["farming", "offline"],
        keen_eye: ["farming", "offline"],
        treasure_hunter: ["farming", "offline"],
        rarity_expert: ["farming", "offline"],
        lucky_find: ["farming"],
        evasive_archery: ["survival"],
        ber_bloodthirst: ["farming", "survival"], ber_reckless_fury: ["boss"], ber_rampage: ["farming"],
        sl_armor_breaker: ["boss"], sl_executioner_blow: ["boss"], sl_iron_bulwark: ["survival"], sl_hardened: ["survival"],
        arc_arrow_rain: ["farming"], arc_piercing_shot: ["boss"], arc_eagle_eye: ["farming", "boss"],
        cro_heavy_bolt: ["boss"], cro_finishing_bolt: ["boss"], cro_precision: ["boss"],
        wlk_shadow_curse: ["boss"], wlk_soul_drain: ["farming", "survival"], wlk_dark_mastery: ["boss"],
        poi_venom_strike: ["farming"], poi_toxic_cloud: ["farming"], poi_toxicology: ["farming"],
        ass_assassinate: ["boss"], ass_deadly_strike: ["boss"], ass_lethality: ["boss"],
        bas_fortress: ["survival"], bas_bulwark: ["survival"], bas_crushing_shield: ["boss"],
        lgt_holy_light: ["survival"], lgt_blessing: ["survival"], lgt_radiant_strike: ["boss"],
        dru_regrowth: ["survival"], dru_barkskin: ["survival"], dru_vitality: ["survival"], dru_thorn_lash: ["boss"],
        hun_evasive_roll: ["survival"], hun_hunters_mark: ["boss"],
        mag_mana_surge: ["farming"], mag_elemental_power: ["boss"],
        rog_shadow_veil: ["survival"], rog_adrenaline: ["boss"],
        war_blood_frenzy: ["boss"], war_defense_adept: ["survival"], war_offense_adept: ["boss"],
        hun_defense_adept: ["survival"], hun_offense_adept: ["boss"],
        grd_defense_adept: ["survival"], grd_offense_adept: ["boss"],
        rog_defense_adept: ["survival"], rog_offense_adept: ["boss"],
        grd_second_wind: ["survival"], grd_stand_firm: ["survival"]
    };

    const ROLE_ORDER = ["boss", "farming", "offline", "crafting", "trade", "survival"];

    /* Role umiejętności (1–2 identyfikatory z SKILL_ROLES, główna rola pierwsza). */
    function getSkillRoleIds(skill) {
        if (!skill) {
            return [];
        }
        const ids = SKILL_ROLE_OVERRIDES[skill.id] || BRANCH_ROLES[skill.branch] || [];
        return ids.filter(id => SKILL_ROLES[id]);
    }

    function getSkillRoles(skill) {
        return getSkillRoleIds(skill).map(id => SKILL_ROLES[id]);
    }

    /* Tekst w stylu „⚔ Boss · 🌙 Offline”. */
    function formatSkillRoles(skill) {
        return getSkillRoles(skill).map(role => role.icon + " " + role.label).join(" · ");
    }

    const CLASS_ARTS_TREE = /^(warrior|hunter|mage|guardian|rogue)_arts$/;
    const CLASS_SUBCLASS_TREE = /^(warrior|hunter|mage|guardian|rogue)_(?!arts$)\w+$/;
    const BASE_BRANCHES = new Set(["general", "melee", "ranged", "magic_weapon"]);

    /* Warstwa drzewka: Podstawa → Specjalizacja → Finał. */
    function getSkillLayerId(skill) {
        if (!skill) {
            return "base";
        }
        const tree = String(skill.tree || "");
        const isFinalShape = Number(skill.maxLevel) === 1 && Number(skill.costPerLevel) > 1;

        if (CLASS_ARTS_TREE.test(tree)) {
            if (skill.branch === "general") { return "base"; }
            return isFinalShape ? "final" : "specialization";
        }
        if (CLASS_SUBCLASS_TREE.test(tree) && !["warrior", "hunter", "mage", "guardian", "rogue"].includes(tree)) {
            return "final"; // wybór podklasy (poziom 50) to jedna ważna decyzja
        }
        if (isFinalShape) {
            return "final";
        }
        if (BASE_BRANCHES.has(skill.branch) || String(skill.branch || "").endsWith("_core")) {
            return "base";
        }
        return "specialization";
    }

    function getSkillLayer(skill) {
        return SKILL_LAYERS[getSkillLayerId(skill)];
    }

    /* Do którego poziomu bohatera reset jest darmowy (nie karzemy za testowanie buildu). */
    const FREE_SKILL_RESET_MAX_LEVEL = 20;

    function isSkillResetFree(heroLevel) {
        return Math.max(0, Number(heroLevel) || 0) <= FREE_SKILL_RESET_MAX_LEVEL;
    }

    /*
     * Podpowiedzi buildów. Każdy build to lista kroków w kolejności zakupu
     * ({ skill, level }), tylko do wglądu: gra niczego nie kupuje sama.
     * classId: null = dla każdej klasy (Rzemiosło, Handel, Eksploracja).
     */
    const step = (skill, level) => ({ skill, level });

    const SKILL_BUILDS = [
        {
            id: "warrior_boss", classId: "warrior", icon: "⚔", name: "Boss", roles: ["boss"],
            summary: "Mocne obrażenia umiejętności i Łamacz pancerzy (Pogromca) na bossów.",
            steps: [step("war_offense_adept", 5), step("war_rend", 5), step("war_offense_mastery", 1), step("sl_armor_breaker", 5)]
        },
        {
            id: "warrior_survival", classId: "warrior", icon: "🛡", name: "Przetrwanie", roles: ["survival"],
            summary: "Okrzyk bojowy, więcej HP z Hartowania i mniejsze obrażenia. Długie, bezpieczne walki.",
            steps: [step("war_defense_adept", 5), step("war_battle_cry", 5), step("war_defense_mastery", 1), step("sl_hardened", 5), step("sl_iron_bulwark", 5)]
        },
        {
            id: "warrior_frenzy", classId: "warrior", icon: "🩸", name: "Szał krwi", roles: ["farming", "survival"],
            summary: "Berserker: rośniesz w siłę przy niskim HP i leczysz się z zadanych obrażeń.",
            steps: [step("war_offense_adept", 5), step("war_blood_frenzy", 5), step("ber_rampage", 5), step("ber_bloodthirst", 5)]
        },
        {
            id: "hunter_farming", classId: "hunter", icon: "🧭", name: "Szybkie farmienie", roles: ["farming"],
            summary: "Szybki strzał i Deszcz strzał (Łucznik): najwięcej zabójstw na godzinę.",
            steps: [step("hun_offense_adept", 5), step("hun_quick_shot", 5), step("hun_offense_mastery", 1), step("arc_arrow_rain", 5)]
        },
        {
            id: "hunter_loot", classId: "hunter", icon: "🎁", name: "Rzadki łup", roles: ["farming", "offline"],
            summary: "Łowca z drzewkiem Eksploracji: więcej przedmiotów, skrzyń i rzadkich łupów.",
            steps: [step("keen_eye", 5), step("treasure_hunter", 5), step("rarity_expert", 5), step("lucky_find", 1)]
        },
        {
            id: "hunter_evasion", classId: "hunter", icon: "💨", name: "Unik", roles: ["survival"],
            summary: "Zwinny unik i Adept zwinności: mniej obrażeń przy każdej walce.",
            steps: [step("hun_defense_adept", 5), step("hun_evasive_roll", 5), step("hun_defense_mastery", 1)]
        },
        {
            id: "hunter_boss", classId: "hunter", icon: "🎯", name: "Krytyk i bossy", roles: ["boss"],
            summary: "Znak łowcy, kusza i krytyki: wysokie obrażenia w jednym celu (Kusznik).",
            steps: [step("hun_offense_adept", 5), step("hun_hunters_mark", 5), step("cro_precision", 5), step("cro_finishing_bolt", 5)]
        },
        {
            id: "mage_damage", classId: "mage", icon: "🔥", name: "Obrażenia czarów", roles: ["boss"],
            summary: "Czary ofensywne, Moc żywiołów i Mroczne mistrzostwo (Czarnoksiężnik).",
            steps: [step("arcane_knowledge", 5), step("protection_adept", 1), step("fireball", 5), step("frost_bolt", 5), step("arcane_missiles", 5), step("ignite", 5), step("meteor", 5), step("mag_elemental_power", 5),
                step("destruction_mastery", 1), step("wlk_dark_mastery", 5)]
        },
        {
            id: "mage_control", classId: "mage", icon: "❄️", name: "Kontrola", roles: ["farming", "survival"],
            summary: "Lodowy pocisk spowalnia przeciwnika, a bariera osłania Cię w trakcie walki.",
            steps: [step("arcane_knowledge", 3), step("protection_adept", 3), step("fireball", 3), step("frost_bolt", 5), step("healing", 3), step("arcane_barrier", 5)]
        },
        {
            id: "mage_mana", classId: "mage", icon: "🔮", name: "Mana", roles: ["farming"],
            summary: "Przypływ many i Wyssanie duszy: czarujesz bez przerw.",
            steps: [step("arcane_knowledge", 3), step("protection_adept", 1), step("fireball", 3), step("mag_mana_surge", 5), step("wlk_soul_drain", 5)]
        },
        {
            id: "guardian_bastion", classId: "guardian", icon: "🛡", name: "Bastion", roles: ["survival"],
            summary: "Niezłomna postawa, Mur obronny i Twierdza: najtwardszy build.",
            steps: [step("grd_defense_adept", 5), step("grd_stand_firm", 5), step("grd_defense_mastery", 1), step("bas_bulwark", 5), step("bas_fortress", 5)]
        },
        {
            id: "guardian_boss", classId: "guardian", icon: "⚔", name: "Bossy", roles: ["boss"],
            summary: "Uderzenie tarczą i Promienny cios (Światło) zadają więcej obrażeń bossom.",
            steps: [step("grd_offense_adept", 5), step("grd_shield_bash", 5), step("grd_offense_mastery", 1), step("lgt_radiant_strike", 5)]
        },
        {
            id: "guardian_healing", classId: "guardian", icon: "❤️", name: "Leczenie", roles: ["survival"],
            summary: "Drugi oddech i Święte światło: wracasz do zdrowia w trakcie walki.",
            steps: [step("grd_defense_adept", 5), step("grd_second_wind", 5), step("lgt_holy_light", 5), step("lgt_blessing", 5)]
        },
        {
            id: "rogue_assassin", classId: "rogue", icon: "🗡️", name: "Egzekutor", roles: ["boss"],
            summary: "Cios w plecy, Śmiertelny cios i krytyki (Zabójca).",
            steps: [step("rog_offense_adept", 5), step("rog_backstab", 5), step("rog_offense_mastery", 1), step("ass_deadly_strike", 5), step("ass_lethality", 5)]
        },
        {
            id: "rogue_evasion", classId: "rogue", icon: "💨", name: "Unik i tempo", roles: ["survival"],
            summary: "Zasłona cienia i Adept uników: mniej obrażeń, więcej zwinności.",
            steps: [step("rog_defense_adept", 5), step("rog_shadow_veil", 5), step("rog_defense_mastery", 1), step("rog_adrenaline", 5)]
        },
        {
            id: "rogue_poison", classId: "rogue", icon: "☠️", name: "Trucizny", roles: ["farming"],
            summary: "Jadowite ostrze, Toksykologia i Trujący obłok (Truciciel): stałe obrażenia na zwykłych wrogach.",
            steps: [step("rog_offense_adept", 3), step("poi_venom_strike", 5), step("poi_toxicology", 5), step("poi_toxic_cloud", 5)]
        },
        {
            id: "craft_mass", classId: null, icon: "⚒️", name: "Masa", roles: ["crafting"],
            summary: "Szybkie wytwarzanie i darmowe cykle. Finał trwale blokuje pozostałe finały Rzemiosła.",
            steps: [step("crafting_fundamentals", 3), step("efficient_workshop", 3), step("batch_production", 5),
                step("automated_line", 5), step("crafting_mass_production_capstone", 1)]
        },
        {
            id: "craft_savings", classId: null, icon: "♻️", name: "Oszczędność", roles: ["crafting"],
            summary: "Tańsze receptury i odzysk materiałów. Finał trwale blokuje pozostałe finały Rzemiosła.",
            steps: [step("crafting_fundamentals", 3), step("efficient_forging", 3), step("material_recovery", 5),
                step("complete_recovery", 5), step("crafting_lossless_workshop_capstone", 1)]
        },
        {
            id: "craft_masterpiece", classId: null, icon: "✨", name: "Arcydzieło", roles: ["crafting"],
            summary: "Dodatkowe sztuki i Arcydzieła ekwipunku. Finał trwale blokuje pozostałe finały Rzemiosła.",
            steps: [step("crafting_fundamentals", 3), step("crafting_practice", 3), step("quality_control", 5),
                step("perfect_batch", 5), step("crafting_masterpiece_capstone", 1)]
        },
        {
            id: "trade_buying", classId: null, icon: "🛒", name: "Zakupy", roles: ["trade"],
            summary: "Tańsze zakupy, hurt i zwrot złota. Finał trwale blokuje pozostałe finały Handlu.",
            steps: [step("trade_fundamentals", 3), step("discount_purchases", 3), step("bulk_purchasing", 3), step("merchant_refund", 5), step("trade_purchase_capstone", 1)]
        },
        {
            id: "trade_selling", classId: null, icon: "💰", name: "Sprzedaż", roles: ["trade"],
            summary: "Wyższe ceny sprzedaży i gorący towar. Finał trwale blokuje pozostałe finały Handlu.",
            steps: [step("trade_fundamentals", 3), step("bargaining", 3), step("expert_appraisal", 3), step("hot_merchandise", 5), step("trade_selling_capstone", 1)]
        },
        {
            id: "trade_orders", classId: null, icon: "📜", name: "Zlecenia", roles: ["trade"],
            summary: "Lepsze nagrody za zlecenia handlowe. Finał trwale blokuje pozostałe finały Handlu.",
            steps: [step("trade_fundamentals", 3), step("merchant_reputation", 3), step("experienced_contractor", 3), step("timely_completion_bonus", 5), step("trade_orders_capstone", 1)]
        },
        {
            id: "explore_gatherer", classId: null, icon: "🌿", name: "Zbieracz (offline)", roles: ["farming", "offline"],
            summary: "Więcej EXP-a i szybsze kopanie, zielarstwo i łowienie, także gdy gry nie ma na ekranie.",
            steps: [step("keen_eye", 3), step("experienced_gatherer", 5), step("skilled_hands", 5), step("bountiful_harvest", 1)]
        },
        {
            id: "explore_survival", classId: null, icon: "🧭", name: "Podróżnik", roles: ["survival", "offline"],
            summary: "Więcej HP i krótsze odrodzenie, przydatne zwłaszcza przy długiej walce offline.",
            steps: [step("keen_eye", 3), step("enduring_traveler", 5), step("swift_return", 5), step("unyielding_explorer", 1)]
        }
    ];

    /* Buildy widoczne dla klasy gracza (null = jeszcze bez klasy: tylko uniwersalne). */
    function getSkillBuildsForClass(classId) {
        return SKILL_BUILDS.filter(build => !build.classId || build.classId === classId);
    }

    function getSkillBuild(id) {
        return SKILL_BUILDS.find(build => build.id === id) || null;
    }

    /*
     * Postęp buildu względem aktualnych poziomów: skills = mapa skillId → poziom.
     * Zwraca { steps: [{ skill, level, current, done }], doneCount, nextStep }.
     */
    function getSkillBuildProgress(build, levels) {
        const rows = (build?.steps || []).map(item => {
            const current = Math.max(0, Math.floor(Number(levels?.[item.skill]) || 0));
            return { skill: item.skill, level: item.level, current, done: current >= item.level, auto: item.auto === true };
        });
        return {
            steps: rows,
            doneCount: rows.filter(row => row.done).length,
            nextStep: rows.find(row => !row.done) || null
        };
    }

    /*
     * Uzupełnia build o wymagane umiejętności (wymagania dodawane są przez grę,
     * więc podajemy funkcję getPrerequisites(skillId) → [{ skillId, requiredSkillLevel }]).
     * Wymagane kroki trafiają przed umiejętność, która ich potrzebuje, i mają auto: true.
     */
    function expandSkillBuildSteps(steps, getPrerequisites) {
        const explicit = new Set((steps || []).map(item => item.skill));
        const need = {};
        const order = [];
        const auto = new Set();
        const guard = new Set();

        function require(skillId, level, isAuto) {
            if ((need[skillId] || 0) >= level) {
                return;
            }
            const key = skillId + ":" + level;
            if (guard.has(key)) {
                return;
            }
            guard.add(key);
            (getPrerequisites(skillId) || []).forEach(prerequisite => {
                require(prerequisite.skillId, Number(prerequisite.requiredSkillLevel) || 1, true);
            });
            if (!(skillId in need)) {
                order.push(skillId);
            }
            need[skillId] = Math.max(need[skillId] || 0, level);
            if (isAuto && !explicit.has(skillId)) {
                auto.add(skillId);
            }
        }

        (steps || []).forEach(item => require(item.skill, item.level, false));
        return order.map(skillId => ({ skill: skillId, level: need[skillId], auto: auto.has(skillId) }));
    }

    const api = {
        expandSkillBuildSteps,
        SKILL_ROLES,
        SKILL_LAYERS,
        SKILL_BUILDS,
        FREE_SKILL_RESET_MAX_LEVEL,
        SKILL_ROLE_ORDER: ROLE_ORDER,
        getSkillRoleIds,
        getSkillRoles,
        formatSkillRoles,
        getSkillLayerId,
        getSkillLayer,
        isSkillResetFree,
        getSkillBuildsForClass,
        getSkillBuild,
        getSkillBuildProgress
    };

    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }

    Object.assign(root, api);
})(typeof globalThis !== "undefined" ? globalThis : this);
