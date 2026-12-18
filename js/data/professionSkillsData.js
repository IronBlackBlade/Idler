/*
 * Drzewka umiejętności zawodów (Kopalnia, Zielarstwo, Łowienie, Ogród, Alchemia, Gotowanie).
 * Wszystkie umiejętności są pasywne. Kupuje się je OSOBNYMI punktami zawodu:
 * punkty = 1 za każde 3 poziomy zawodu + 1 za każde 10 (zawód rozwija się własnym poziomem, nie poziomem postaci),
 * wydane punkty są wyliczane z poziomów umiejętności, więc reset jest darmowy i niczego nie psuje.
 * Zapis: player.professionSkills = { "<id umiejętności>": poziom }.
 *
 * Skill: { id, name, description, branch, requiredLevel (poziom ZAWODU), maxLevel, costPerLevel,
 *          prerequisite: { skillId, requiredSkillLevel } | null,
 *          effect: { <klucz>: wartość na poziom } }.
 * Klucze efektów (sumowane przez getProfessionSkillBonus):
 *   speedPercent, expPercent, instantCycleChancePercent, extraOreChancePercent (dodatkowy surowiec),
 *   doubleYieldChancePercent, rareChanceBonus (punkty procentowe), exceptionalChanceBonus,
 *   treasureChanceBonus (Łowienie), baitSaveChancePercent (Łowienie),
 *   extraPotionChancePercent, ingredientSaveChancePercent (Alchemia i Gotowanie),
 *   growthSpeedPercent, regrowSpeedPercent, yieldBonusChancePercent, seedRecoveryChancePercent (Ogród).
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
    },
    fishing: {
        id: "fishing",
        icon: "🎣",
        name: "Łowienie",
        intro: "Szybsze łowienie, więcej ryb, oszczędne przynęty i większa szansa na skarby.",
        branches: [
            {
                id: "core",
                name: "Podstawy"
            },
            {
                id: "pace",
                name: "⚡ Tempo"
            },
            {
                id: "catch",
                name: "🐟 Połów"
            },
            {
                id: "luck",
                name: "🍀 Szczęście"
            }
        ],
        skills: [
            {
                id: "fishing_fundamentals",
                name: "Podstawy wędkarstwa",
                description: "Łowisz o 1,5% szybciej i zdobywasz o 2% więcej EXP łowienia za każdy poziom.",
                branch: "core",
                requiredLevel: 2,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: null,
                effect: {
                    speedPercent: 1.5,
                    expPercent: 2
                }
            },
            {
                id: "fishing_swift_cast",
                name: "Szybki zarzut",
                description: "Łowisz o 2% szybciej za każdy poziom.",
                branch: "pace",
                requiredLevel: 5,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "fishing_fundamentals",
                    requiredSkillLevel: 3
                },
                effect: {
                    speedPercent: 2
                }
            },
            {
                id: "fishing_rhythm",
                name: "Rytm wędkarza",
                description: "1,5% szansy za każdy poziom, że połów zakończy się od razu i dostaniesz dodatkowy połów.",
                branch: "pace",
                requiredLevel: 12,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "fishing_swift_cast",
                    requiredSkillLevel: 3
                },
                effect: {
                    instantCycleChancePercent: 1.5
                }
            },
            {
                id: "fishing_chain",
                name: "Seria brań",
                description: "Dodatkowe 1,5% szansy za każdy poziom na natychmiastowy, darmowy połów.",
                branch: "pace",
                requiredLevel: 22,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "fishing_rhythm",
                    requiredSkillLevel: 3
                },
                effect: {
                    instantCycleChancePercent: 1.5
                }
            },
            {
                id: "fishing_pace_capstone",
                name: "Mistrz wędki",
                description: "Łowisz o dodatkowe 5% szybciej.",
                branch: "pace",
                requiredLevel: 40,
                maxLevel: 1,
                costPerLevel: 3,
                prerequisite: {
                    skillId: "fishing_chain",
                    requiredSkillLevel: 5
                },
                effect: {
                    speedPercent: 5
                }
            },
            {
                id: "fishing_shoal",
                name: "Ławica",
                description: "1,5% szansy za każdy poziom na dodatkową rybę tego samego gatunku.",
                branch: "catch",
                requiredLevel: 5,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "fishing_fundamentals",
                    requiredSkillLevel: 3
                },
                effect: {
                    extraOreChancePercent: 1.5
                }
            },
            {
                id: "fishing_strong_catch",
                name: "Mocne zacięcie",
                description: "1,5% szansy za każdy poziom, że złowiona ryba będzie podwójna.",
                branch: "catch",
                requiredLevel: 12,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "fishing_shoal",
                    requiredSkillLevel: 3
                },
                effect: {
                    doubleYieldChancePercent: 1.5
                }
            },
            {
                id: "fishing_big_shoal",
                name: "Wielka ławica",
                description: "Dodatkowe 1,5% szansy za każdy poziom na dodatkową rybę.",
                branch: "catch",
                requiredLevel: 22,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "fishing_strong_catch",
                    requiredSkillLevel: 3
                },
                effect: {
                    extraOreChancePercent: 1.5
                }
            },
            {
                id: "fishing_catch_capstone",
                name: "Władca głębin",
                description: "Dodatkowe 7,5% szansy, że złowiona ryba będzie podwójna.",
                branch: "catch",
                requiredLevel: 40,
                maxLevel: 1,
                costPerLevel: 3,
                prerequisite: {
                    skillId: "fishing_big_shoal",
                    requiredSkillLevel: 5
                },
                effect: {
                    doubleYieldChancePercent: 7.5
                }
            },
            {
                id: "fishing_keen_eye",
                name: "Oko wędkarza",
                description: "Szansa na rzadką rybę rośnie o 1 punkt procentowy za każdy poziom.",
                branch: "luck",
                requiredLevel: 5,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "fishing_fundamentals",
                    requiredSkillLevel: 3
                },
                effect: {
                    rareChanceBonus: 1
                }
            },
            {
                id: "fishing_frugal",
                name: "Oszczędny wędkarz",
                description: "1,5% szansy za każdy poziom, że przynęta nie zostanie zużyta.",
                branch: "luck",
                requiredLevel: 12,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "fishing_keen_eye",
                    requiredSkillLevel: 3
                },
                effect: {
                    baitSaveChancePercent: 1.5
                }
            },
            {
                id: "fishing_treasure_hunter",
                name: "Łowca skarbów",
                description: "Szansa na skarb rośnie o 0,5 punktu procentowego za każdy poziom.",
                branch: "luck",
                requiredLevel: 22,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "fishing_frugal",
                    requiredSkillLevel: 3
                },
                effect: {
                    treasureChanceBonus: 0.5
                }
            },
            {
                id: "fishing_luck_capstone",
                name: "Szczęście wędkarza",
                description: "Szansa na rzadką rybę rośnie o 5 punktów procentowych, a na skarb o 2.",
                branch: "luck",
                requiredLevel: 40,
                maxLevel: 1,
                costPerLevel: 3,
                prerequisite: {
                    skillId: "fishing_treasure_hunter",
                    requiredSkillLevel: 5
                },
                effect: {
                    rareChanceBonus: 5,
                    treasureChanceBonus: 2
                }
            }
        ]
    },
    garden: {
        id: "garden",
        icon: "🪴",
        name: "Ogród",
        intro: "Szybszy wzrost roślin, większe plony i więcej odzyskanych nasion.",
        branches: [
            {
                id: "core",
                name: "Podstawy"
            },
            {
                id: "growth",
                name: "🌱 Wzrost"
            },
            {
                id: "harvest",
                name: "🥕 Plony"
            },
            {
                id: "seeds",
                name: "🌰 Nasiona"
            }
        ],
        skills: [
            {
                id: "garden_fundamentals",
                name: "Podstawy ogrodnictwa",
                description: "Rośliny rosną o 1,5% szybciej, a Ty zdobywasz o 2% więcej EXP ogrodu za każdy poziom.",
                branch: "core",
                requiredLevel: 2,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: null,
                effect: {
                    growthSpeedPercent: 1.5,
                    expPercent: 2
                }
            },
            {
                id: "garden_green_thumb",
                name: "Zielona ręka",
                description: "Rośliny rosną o 2% szybciej za każdy poziom.",
                branch: "growth",
                requiredLevel: 5,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "garden_fundamentals",
                    requiredSkillLevel: 3
                },
                effect: {
                    growthSpeedPercent: 2
                }
            },
            {
                id: "garden_quick_regrow",
                name: "Szybki odrost",
                description: "Rośliny odrastają po zbiorze o 2% szybciej za każdy poziom.",
                branch: "growth",
                requiredLevel: 12,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "garden_green_thumb",
                    requiredSkillLevel: 3
                },
                effect: {
                    regrowSpeedPercent: 2
                }
            },
            {
                id: "garden_rich_soil",
                name: "Żyzna ziemia",
                description: "Rośliny rosną o dodatkowe 2% szybciej za każdy poziom.",
                branch: "growth",
                requiredLevel: 22,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "garden_quick_regrow",
                    requiredSkillLevel: 3
                },
                effect: {
                    growthSpeedPercent: 2
                }
            },
            {
                id: "garden_growth_capstone",
                name: "Mistrz ogrodu",
                description: "Rośliny rosną o 5% szybciej i odrastają o 5% szybciej.",
                branch: "growth",
                requiredLevel: 40,
                maxLevel: 1,
                costPerLevel: 3,
                prerequisite: {
                    skillId: "garden_rich_soil",
                    requiredSkillLevel: 5
                },
                effect: {
                    growthSpeedPercent: 5,
                    regrowSpeedPercent: 5
                }
            },
            {
                id: "garden_good_harvest",
                name: "Dobre plony",
                description: "3% szansy za każdy poziom na dodatkową sztukę z każdego zbioru.",
                branch: "harvest",
                requiredLevel: 5,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "garden_fundamentals",
                    requiredSkillLevel: 3
                },
                effect: {
                    yieldBonusChancePercent: 3
                }
            },
            {
                id: "garden_fertilizer",
                name: "Nawóz",
                description: "Dodatkowe 3% szansy za każdy poziom na dodatkową sztukę z każdego zbioru.",
                branch: "harvest",
                requiredLevel: 12,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "garden_good_harvest",
                    requiredSkillLevel: 3
                },
                effect: {
                    yieldBonusChancePercent: 3
                }
            },
            {
                id: "garden_abundance",
                name: "Obfitość",
                description: "Dodatkowe 3% szansy za każdy poziom na dodatkową sztukę z każdego zbioru.",
                branch: "harvest",
                requiredLevel: 22,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "garden_fertilizer",
                    requiredSkillLevel: 3
                },
                effect: {
                    yieldBonusChancePercent: 3
                }
            },
            {
                id: "garden_harvest_capstone",
                name: "Rok urodzaju",
                description: "Dodatkowe 15% szansy na dodatkową sztukę z każdego zbioru.",
                branch: "harvest",
                requiredLevel: 40,
                maxLevel: 1,
                costPerLevel: 3,
                prerequisite: {
                    skillId: "garden_abundance",
                    requiredSkillLevel: 5
                },
                effect: {
                    yieldBonusChancePercent: 15
                }
            },
            {
                id: "garden_seed_keeper",
                name: "Strażnik nasion",
                description: "Szansa na odzyskanie nasiona rośnie o 2 punkty procentowe za każdy poziom.",
                branch: "seeds",
                requiredLevel: 5,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "garden_fundamentals",
                    requiredSkillLevel: 3
                },
                effect: {
                    seedRecoveryChancePercent: 2
                }
            },
            {
                id: "garden_botanist",
                name: "Botanik",
                description: "Zdobywasz o 3% więcej EXP ogrodu za każdy poziom.",
                branch: "seeds",
                requiredLevel: 12,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "garden_seed_keeper",
                    requiredSkillLevel: 3
                },
                effect: {
                    expPercent: 3
                }
            },
            {
                id: "garden_seed_bank",
                name: "Bank nasion",
                description: "Szansa na odzyskanie nasiona rośnie o dodatkowe 2 punkty procentowe za każdy poziom.",
                branch: "seeds",
                requiredLevel: 22,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "garden_botanist",
                    requiredSkillLevel: 3
                },
                effect: {
                    seedRecoveryChancePercent: 2
                }
            },
            {
                id: "garden_seeds_capstone",
                name: "Wieczny ogród",
                description: "Szansa na odzyskanie nasiona rośnie o 10 punktów procentowych, a EXP ogrodu o 10%.",
                branch: "seeds",
                requiredLevel: 40,
                maxLevel: 1,
                costPerLevel: 3,
                prerequisite: {
                    skillId: "garden_seed_bank",
                    requiredSkillLevel: 5
                },
                effect: {
                    seedRecoveryChancePercent: 10,
                    expPercent: 10
                }
            }
        ]
    },
    alchemy: {
        id: "alchemy",
        icon: "🧪",
        name: "Alchemia",
        intro: "Szybsze warzenie, więcej mikstur i oszczędność składników.",
        branches: [
            {
                id: "core",
                name: "Podstawy"
            },
            {
                id: "pace",
                name: "⚡ Tempo"
            },
            {
                id: "yield",
                name: "⚗️ Wydajność"
            },
            {
                id: "thrift",
                name: "♻️ Oszczędność"
            }
        ],
        skills: [
            {
                id: "alchemy_fundamentals",
                name: "Podstawy alchemii",
                description: "Warzysz o 1,5% szybciej i zdobywasz o 2% więcej EXP alchemii za każdy poziom.",
                branch: "core",
                requiredLevel: 2,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: null,
                effect: {
                    speedPercent: 1.5,
                    expPercent: 2
                }
            },
            {
                id: "alchemy_steady_hand",
                name: "Pewna ręka",
                description: "Warzysz o 2% szybciej za każdy poziom.",
                branch: "pace",
                requiredLevel: 5,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "alchemy_fundamentals",
                    requiredSkillLevel: 3
                },
                effect: {
                    speedPercent: 2
                }
            },
            {
                id: "alchemy_hot_flame",
                name: "Gorący płomień",
                description: "Warzysz o dodatkowe 2% szybciej za każdy poziom.",
                branch: "pace",
                requiredLevel: 12,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "alchemy_steady_hand",
                    requiredSkillLevel: 3
                },
                effect: {
                    speedPercent: 2
                }
            },
            {
                id: "alchemy_efficient_still",
                name: "Sprawna destylacja",
                description: "Warzysz o dodatkowe 2% szybciej za każdy poziom.",
                branch: "pace",
                requiredLevel: 22,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "alchemy_hot_flame",
                    requiredSkillLevel: 3
                },
                effect: {
                    speedPercent: 2
                }
            },
            {
                id: "alchemy_pace_capstone",
                name: "Mistrz kotła",
                description: "Warzysz o dodatkowe 5% szybciej.",
                branch: "pace",
                requiredLevel: 40,
                maxLevel: 1,
                costPerLevel: 3,
                prerequisite: {
                    skillId: "alchemy_efficient_still",
                    requiredSkillLevel: 5
                },
                effect: {
                    speedPercent: 5
                }
            },
            {
                id: "alchemy_concentrate",
                name: "Koncentrat",
                description: "1,5% szansy za każdy poziom na dodatkową miksturę z warzenia.",
                branch: "yield",
                requiredLevel: 5,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "alchemy_fundamentals",
                    requiredSkillLevel: 3
                },
                effect: {
                    extraPotionChancePercent: 1.5
                }
            },
            {
                id: "alchemy_double_batch",
                name: "Podwójna szarża",
                description: "Dodatkowe 1,5% szansy za każdy poziom na dodatkową miksturę.",
                branch: "yield",
                requiredLevel: 12,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "alchemy_concentrate",
                    requiredSkillLevel: 3
                },
                effect: {
                    extraPotionChancePercent: 1.5
                }
            },
            {
                id: "alchemy_perfect_blend",
                name: "Idealna mieszanka",
                description: "Dodatkowe 1,5% szansy za każdy poziom na dodatkową miksturę.",
                branch: "yield",
                requiredLevel: 22,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "alchemy_double_batch",
                    requiredSkillLevel: 3
                },
                effect: {
                    extraPotionChancePercent: 1.5
                }
            },
            {
                id: "alchemy_yield_capstone",
                name: "Eliksir obfitości",
                description: "Dodatkowe 7,5% szansy na dodatkową miksturę.",
                branch: "yield",
                requiredLevel: 40,
                maxLevel: 1,
                costPerLevel: 3,
                prerequisite: {
                    skillId: "alchemy_perfect_blend",
                    requiredSkillLevel: 5
                },
                effect: {
                    extraPotionChancePercent: 7.5
                }
            },
            {
                id: "alchemy_thrifty",
                name: "Oszczędny alchemik",
                description: "2% szansy za każdy poziom, że po uwarzeniu odzyskasz składniki użyte do mikstury.",
                branch: "thrift",
                requiredLevel: 5,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "alchemy_fundamentals",
                    requiredSkillLevel: 3
                },
                effect: {
                    ingredientSaveChancePercent: 2
                }
            },
            {
                id: "alchemy_scholar",
                name: "Uczony",
                description: "Zdobywasz o 3% więcej EXP alchemii za każdy poziom.",
                branch: "thrift",
                requiredLevel: 12,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "alchemy_thrifty",
                    requiredSkillLevel: 3
                },
                effect: {
                    expPercent: 3
                }
            },
            {
                id: "alchemy_recycler",
                name: "Recykling składników",
                description: "Dodatkowe 2% szansy za każdy poziom na odzyskanie składników.",
                branch: "thrift",
                requiredLevel: 22,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "alchemy_scholar",
                    requiredSkillLevel: 3
                },
                effect: {
                    ingredientSaveChancePercent: 2
                }
            },
            {
                id: "alchemy_thrift_capstone",
                name: "Kamień filozoficzny",
                description: "Szansa na odzyskanie składników rośnie o 10 punktów procentowych, a EXP alchemii o 10%.",
                branch: "thrift",
                requiredLevel: 40,
                maxLevel: 1,
                costPerLevel: 3,
                prerequisite: {
                    skillId: "alchemy_recycler",
                    requiredSkillLevel: 5
                },
                effect: {
                    ingredientSaveChancePercent: 10,
                    expPercent: 10
                }
            }
        ]
    },
    cooking: {
        id: "cooking",
        icon: "🍳",
        name: "Gotowanie",
        intro: "Szybsze gotowanie, więcej potraw i oszczędność składników.",
        branches: [
            {
                id: "core",
                name: "Podstawy"
            },
            {
                id: "pace",
                name: "⚡ Tempo"
            },
            {
                id: "yield",
                name: "🍽️ Porcje"
            },
            {
                id: "thrift",
                name: "♻️ Oszczędność"
            }
        ],
        skills: [
            {
                id: "cooking_fundamentals",
                name: "Podstawy gotowania",
                description: "Gotujesz o 1,5% szybciej i zdobywasz o 2% więcej EXP gotowania za każdy poziom.",
                branch: "core",
                requiredLevel: 2,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: null,
                effect: {
                    speedPercent: 1.5,
                    expPercent: 2
                }
            },
            {
                id: "cooking_sharp_knife",
                name: "Ostry nóż",
                description: "Gotujesz o 2% szybciej za każdy poziom.",
                branch: "pace",
                requiredLevel: 5,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "cooking_fundamentals",
                    requiredSkillLevel: 3
                },
                effect: {
                    speedPercent: 2
                }
            },
            {
                id: "cooking_hot_stove",
                name: "Gorąca kuchnia",
                description: "Gotujesz o dodatkowe 2% szybciej za każdy poziom.",
                branch: "pace",
                requiredLevel: 12,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "cooking_sharp_knife",
                    requiredSkillLevel: 3
                },
                effect: {
                    speedPercent: 2
                }
            },
            {
                id: "cooking_kitchen_rhythm",
                name: "Kuchenny rytm",
                description: "Gotujesz o dodatkowe 2% szybciej za każdy poziom.",
                branch: "pace",
                requiredLevel: 22,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "cooking_hot_stove",
                    requiredSkillLevel: 3
                },
                effect: {
                    speedPercent: 2
                }
            },
            {
                id: "cooking_pace_capstone",
                name: "Szef kuchni",
                description: "Gotujesz o dodatkowe 5% szybciej.",
                branch: "pace",
                requiredLevel: 40,
                maxLevel: 1,
                costPerLevel: 3,
                prerequisite: {
                    skillId: "cooking_kitchen_rhythm",
                    requiredSkillLevel: 5
                },
                effect: {
                    speedPercent: 5
                }
            },
            {
                id: "cooking_big_portions",
                name: "Duże porcje",
                description: "1,5% szansy za każdy poziom na dodatkową potrawę z porcji.",
                branch: "yield",
                requiredLevel: 5,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "cooking_fundamentals",
                    requiredSkillLevel: 3
                },
                effect: {
                    extraPotionChancePercent: 1.5
                }
            },
            {
                id: "cooking_generous_hand",
                name: "Hojna ręka",
                description: "Dodatkowe 1,5% szansy za każdy poziom na dodatkową potrawę.",
                branch: "yield",
                requiredLevel: 12,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "cooking_big_portions",
                    requiredSkillLevel: 3
                },
                effect: {
                    extraPotionChancePercent: 1.5
                }
            },
            {
                id: "cooking_feast",
                name: "Uczta",
                description: "Dodatkowe 1,5% szansy za każdy poziom na dodatkową potrawę.",
                branch: "yield",
                requiredLevel: 22,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "cooking_generous_hand",
                    requiredSkillLevel: 3
                },
                effect: {
                    extraPotionChancePercent: 1.5
                }
            },
            {
                id: "cooking_yield_capstone",
                name: "Bankiet królewski",
                description: "Dodatkowe 7,5% szansy na dodatkową potrawę.",
                branch: "yield",
                requiredLevel: 40,
                maxLevel: 1,
                costPerLevel: 3,
                prerequisite: {
                    skillId: "cooking_feast",
                    requiredSkillLevel: 5
                },
                effect: {
                    extraPotionChancePercent: 7.5
                }
            },
            {
                id: "cooking_thrifty",
                name: "Oszczędna kucharka",
                description: "2% szansy za każdy poziom, że po ugotowaniu odzyskasz składniki użyte do porcji.",
                branch: "thrift",
                requiredLevel: 5,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "cooking_fundamentals",
                    requiredSkillLevel: 3
                },
                effect: {
                    ingredientSaveChancePercent: 2
                }
            },
            {
                id: "cooking_gourmet",
                name: "Smakosz",
                description: "Zdobywasz o 3% więcej EXP gotowania za każdy poziom.",
                branch: "thrift",
                requiredLevel: 12,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "cooking_thrifty",
                    requiredSkillLevel: 3
                },
                effect: {
                    expPercent: 3
                }
            },
            {
                id: "cooking_leftovers",
                name: "Resztki w użyciu",
                description: "Dodatkowe 2% szansy za każdy poziom na odzyskanie składników.",
                branch: "thrift",
                requiredLevel: 22,
                maxLevel: 5,
                costPerLevel: 1,
                prerequisite: {
                    skillId: "cooking_gourmet",
                    requiredSkillLevel: 3
                },
                effect: {
                    ingredientSaveChancePercent: 2
                }
            },
            {
                id: "cooking_thrift_capstone",
                name: "Kuchnia bez odpadów",
                description: "Szansa na odzyskanie składników rośnie o 10 punktów procentowych, a EXP gotowania o 10%.",
                branch: "thrift",
                requiredLevel: 40,
                maxLevel: 1,
                costPerLevel: 3,
                prerequisite: {
                    skillId: "cooking_leftovers",
                    requiredSkillLevel: 5
                },
                effect: {
                    ingredientSaveChancePercent: 10,
                    expPercent: 10
                }
            }
        ]
    }
};
