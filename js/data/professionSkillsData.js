/*
 * Drzewka umiejętności zawodów (Kopalnia, Zielarstwo, Łowienie, Ogród, Alchemia, Gotowanie).
 * Wszystkie umiejętności są pasywne. Kupuje się je OSOBNYMI punktami zawodu:
 * punkty = poziom zawodu - 1 (zawód rozwija się własnym poziomem, nie poziomem postaci),
 * wydane punkty są wyliczane z poziomów umiejętności, więc reset jest darmowy i niczego nie psuje.
 * Zapis: player.professionSkills = { "<id umiejętności>": poziom }.
 *
 * Skill: { id, name, description, branch, requiredLevel (poziom ZAWODU), maxLevel, costPerLevel,
 *          prerequisite: { skillId, requiredSkillLevel } | null,
 *          effect: { <klucz>: wartość na poziom } }.
 * Klucze efektów (sumowane przez getProfessionSkillBonus):
 *   speedPercent, expPercent, instantCycleChancePercent, extraOreChancePercent (dodatkowy surowiec),
 *   doubleYieldChancePercent, rareChanceBonus (punkty procentowe), exceptionalChanceBonus.
 */
const professionSkillTrees = {
    mining: {
        id: "mining",
        icon: "⛏️",
        name: "Górnictwo",
        intro: "Szybsze kopanie, więcej surowców i większa szansa na rzadkie znaleziska.",
        branches: [
            { id: "core", name: "Podstawy" },
            { id: "pace", name: "⚡ Tempo" },
            { id: "veins", name: "💎 Żyły" },
            { id: "treasures", name: "🔍 Skarby" }
        ],
        skills: [
            {
                id: "mining_fundamentals", name: "Podstawy górnictwa", branch: "core",
                description: "Kopiesz o 1,5% szybciej i zdobywasz o 2% więcej EXP kopania za każdy poziom.",
                requiredLevel: 2, maxLevel: 5, costPerLevel: 1, prerequisite: null,
                effect: { speedPercent: 1.5, expPercent: 2 }
            },

            {
                id: "mining_swing", name: "Mocne uderzenia", branch: "pace",
                description: "Kopiesz o 2% szybciej za każdy poziom.",
                requiredLevel: 5, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "mining_fundamentals", requiredSkillLevel: 3 },
                effect: { speedPercent: 2 }
            },
            {
                id: "mining_rhythm", name: "Rytm kopacza", branch: "pace",
                description: "1,5% szansy za każdy poziom, że cykl kopania zakończy się od razu i dostaniesz dodatkowy cykl.",
                requiredLevel: 12, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "mining_swing", requiredSkillLevel: 3 },
                effect: { instantCycleChancePercent: 1.5 }
            },
            {
                id: "mining_chain", name: "Seria uderzeń", branch: "pace",
                description: "Dodatkowe 1,5% szansy za każdy poziom na natychmiastowy, darmowy cykl kopania.",
                requiredLevel: 22, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "mining_rhythm", requiredSkillLevel: 3 },
                effect: { instantCycleChancePercent: 1.5 }
            },
            {
                id: "mining_pace_capstone", name: "Mistrz kilofa", branch: "pace",
                description: "Kopiesz o dodatkowe 5% szybciej.",
                requiredLevel: 40, maxLevel: 1, costPerLevel: 3,
                prerequisite: { skillId: "mining_chain", requiredSkillLevel: 5 },
                effect: { speedPercent: 5 }
            },

            {
                id: "mining_rich_vein", name: "Bogata żyła", branch: "veins",
                description: "1,5% szansy za każdy poziom na dodatkowy zwykły surowiec z cyklu.",
                requiredLevel: 5, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "mining_fundamentals", requiredSkillLevel: 3 },
                effect: { extraOreChancePercent: 1.5 }
            },
            {
                id: "mining_deep_cut", name: "Głębokie cięcie", branch: "veins",
                description: "1,5% szansy za każdy poziom, że zdobyty surowiec będzie podwójny.",
                requiredLevel: 12, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "mining_rich_vein", requiredSkillLevel: 3 },
                effect: { doubleYieldChancePercent: 1.5 }
            },
            {
                id: "mining_motherlode", name: "Główna żyła", branch: "veins",
                description: "Dodatkowe 1,5% szansy za każdy poziom na dodatkowy zwykły surowiec.",
                requiredLevel: 22, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "mining_deep_cut", requiredSkillLevel: 3 },
                effect: { extraOreChancePercent: 1.5 }
            },
            {
                id: "mining_veins_capstone", name: "Serce góry", branch: "veins",
                description: "Dodatkowe 7,5% szansy, że zdobyty surowiec będzie podwójny.",
                requiredLevel: 40, maxLevel: 1, costPerLevel: 3,
                prerequisite: { skillId: "mining_motherlode", requiredSkillLevel: 5 },
                effect: { doubleYieldChancePercent: 7.5 }
            },

            {
                id: "mining_geologist_eye", name: "Oko geologa", branch: "treasures",
                description: "Szansa na rzadki materiał rośnie o 1 punkt procentowy za każdy poziom.",
                requiredLevel: 5, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "mining_fundamentals", requiredSkillLevel: 3 },
                effect: { rareChanceBonus: 1 }
            },
            {
                id: "mining_gem_sense", name: "Zmysł do kryształów", branch: "treasures",
                description: "Szansa na rzadki materiał rośnie o dodatkowy 1 punkt procentowy za każdy poziom.",
                requiredLevel: 12, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "mining_geologist_eye", requiredSkillLevel: 3 },
                effect: { rareChanceBonus: 1 }
            },
            {
                id: "mining_miners_fortune", name: "Fortuna górnika", branch: "treasures",
                description: "Szansa na wyjątkowy materiał rośnie o 0,3 punktu procentowego za każdy poziom.",
                requiredLevel: 22, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "mining_gem_sense", requiredSkillLevel: 3 },
                effect: { exceptionalChanceBonus: 0.3 }
            },
            {
                id: "mining_treasures_capstone", name: "Skarbiec głębin", branch: "treasures",
                description: "Szansa na wyjątkowy materiał rośnie o dodatkowe 1,5 punktu procentowego.",
                requiredLevel: 40, maxLevel: 1, costPerLevel: 3,
                prerequisite: { skillId: "mining_miners_fortune", requiredSkillLevel: 5 },
                effect: { exceptionalChanceBonus: 1.5 }
            }
        ]
    },
    herbalism: {
        id: "herbalism",
        icon: "🌿",
        name: "Zielarstwo",
        intro: "Szybsze zbieranie, więcej ziół i większa szansa na rzadkie rośliny.",
        branches: [
            { id: "core", name: "Podstawy" },
            { id: "pace", name: "⚡ Tempo" },
            { id: "veins", name: "🍃 Plony" },
            { id: "treasures", name: "🔍 Rzadkie zioła" }
        ],
        skills: [
            {
                id: "herbalism_fundamentals", name: "Podstawy zielarstwa", branch: "core",
                description: "Zbierasz o 1,5% szybciej i zdobywasz o 2% więcej EXP zielarstwa za każdy poziom.",
                requiredLevel: 2, maxLevel: 5, costPerLevel: 1, prerequisite: null,
                effect: { speedPercent: 1.5, expPercent: 2 }
            },

            {
                id: "herbalism_swing", name: "Zwinne dłonie", branch: "pace",
                description: "Zbierasz o 2% szybciej za każdy poziom.",
                requiredLevel: 5, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "herbalism_fundamentals", requiredSkillLevel: 3 },
                effect: { speedPercent: 2 }
            },
            {
                id: "herbalism_rhythm", name: "Rytm zbieracza", branch: "pace",
                description: "1,5% szansy za każdy poziom, że cykl zielarstwa zakończy się od razu i dostaniesz dodatkowy cykl.",
                requiredLevel: 12, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "herbalism_swing", requiredSkillLevel: 3 },
                effect: { instantCycleChancePercent: 1.5 }
            },
            {
                id: "herbalism_chain", name: "Seria cięć", branch: "pace",
                description: "Dodatkowe 1,5% szansy za każdy poziom na natychmiastowy, darmowy cykl zielarstwa.",
                requiredLevel: 22, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "herbalism_rhythm", requiredSkillLevel: 3 },
                effect: { instantCycleChancePercent: 1.5 }
            },
            {
                id: "herbalism_pace_capstone", name: "Mistrz sierpa", branch: "pace",
                description: "Zbierasz o dodatkowe 5% szybciej.",
                requiredLevel: 40, maxLevel: 1, costPerLevel: 3,
                prerequisite: { skillId: "herbalism_chain", requiredSkillLevel: 5 },
                effect: { speedPercent: 5 }
            },

            {
                id: "herbalism_rich_vein", name: "Gęste zarośla", branch: "veins",
                description: "1,5% szansy za każdy poziom na dodatkowe zwykłe zioło z cyklu.",
                requiredLevel: 5, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "herbalism_fundamentals", requiredSkillLevel: 3 },
                effect: { extraOreChancePercent: 1.5 }
            },
            {
                id: "herbalism_deep_cut", name: "Pewne cięcie", branch: "veins",
                description: "1,5% szansy za każdy poziom, że zdobyte zioło będzie podwójne.",
                requiredLevel: 12, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "herbalism_rich_vein", requiredSkillLevel: 3 },
                effect: { doubleYieldChancePercent: 1.5 }
            },
            {
                id: "herbalism_motherlode", name: "Zielona łąka", branch: "veins",
                description: "Dodatkowe 1,5% szansy za każdy poziom na dodatkowe zwykłe zioło.",
                requiredLevel: 22, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "herbalism_deep_cut", requiredSkillLevel: 3 },
                effect: { extraOreChancePercent: 1.5 }
            },
            {
                id: "herbalism_veins_capstone", name: "Serce lasu", branch: "veins",
                description: "Dodatkowe 7,5% szansy, że zdobyte zioło będzie podwójne.",
                requiredLevel: 40, maxLevel: 1, costPerLevel: 3,
                prerequisite: { skillId: "herbalism_motherlode", requiredSkillLevel: 5 },
                effect: { doubleYieldChancePercent: 7.5 }
            },

            {
                id: "herbalism_geologist_eye", name: "Oko zielarza", branch: "treasures",
                description: "Szansa na rzadkie zioło rośnie o 1 punkt procentowy za każdy poziom.",
                requiredLevel: 5, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "herbalism_fundamentals", requiredSkillLevel: 3 },
                effect: { rareChanceBonus: 1 }
            },
            {
                id: "herbalism_gem_sense", name: "Zmysł do rzadkich ziół", branch: "treasures",
                description: "Szansa na rzadkie zioło rośnie o dodatkowy 1 punkt procentowy za każdy poziom.",
                requiredLevel: 12, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "herbalism_geologist_eye", requiredSkillLevel: 3 },
                effect: { rareChanceBonus: 1 }
            },
            {
                id: "herbalism_miners_fortune", name: "Fortuna zielarza", branch: "treasures",
                description: "Szansa na wyjątkowe zioło rośnie o 0,3 punktu procentowego za każdy poziom.",
                requiredLevel: 22, maxLevel: 5, costPerLevel: 1,
                prerequisite: { skillId: "herbalism_gem_sense", requiredSkillLevel: 3 },
                effect: { exceptionalChanceBonus: 0.3 }
            },
            {
                id: "herbalism_treasures_capstone", name: "Sekret druidów", branch: "treasures",
                description: "Szansa na wyjątkowe zioło rośnie o dodatkowe 1,5 punktu procentowego.",
                requiredLevel: 40, maxLevel: 1, costPerLevel: 3,
                prerequisite: { skillId: "herbalism_miners_fortune", requiredSkillLevel: 5 },
                effect: { exceptionalChanceBonus: 1.5 }
            }
        ]
    }
};
