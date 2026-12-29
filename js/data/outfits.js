/*
 * Stroje zawodowe. Każdy stopień to osobny wpis; koszt płaci się przy przejściu na ten stopień.
 * Stroje nie są przedmiotami w plecaku: stan to player.outfits[zawód] = numer stopnia.
 * Biżuteria stroju (pieces): player.outfitPieces[zawód][slot] = poziom 1–10, nie wyższy niż stopień stroju.
 */
/* Wspólna część kosztu poziomu biżuterii: [złoto, surowiec, ilość]. Do tego klejnot z listy elementu. */
const OUTFIT_PIECE_BASE_COSTS = [
    [1500, "iron_ore", 60], [4000, "silver_ore", 80], [10000, "gold_ore", 80], [25000, "platinum_ore", 40],
    [50000, "mithril_ore", 80], [100000, "orichalcum_ore", 50], [200000, "dragonsteel_ore", 150],
    [350000, "astral_ore", 200], [600000, "titan_stone", 400], [1000000, "adamantite_ore", 600]
];

const HERB_PIECE_BASE_COSTS = [
    [1500, "calamus_root", 60], [4000, "stone_root", 80], [10000, "moon_leaf", 80], [25000, "toxic_root", 60],
    [50000, "silvervine", 80], [100000, "dream_moss", 100], [200000, "phoenix_herb", 120],
    [350000, "aether_petals", 200], [600000, "worldroot_sprout", 300], [1000000, "ancient_bark", 600]
];

const FISH_PIECE_BASE_COSTS = [
    [1500, "river_perch", 60], [4000, "silver_roach", 80], [10000, "stone_eel", 80], [25000, "shadow_tench", 60],
    [50000, "ruins_bream", 80], [100000, "ice_pike", 100], [200000, "lava_eel", 120],
    [350000, "magma_ray", 200], [600000, "snow_salmon", 300], [1000000, "azure_tuna", 600]
];

function createOutfitPieceTiers(gems, baseCosts = OUTFIT_PIECE_BASE_COSTS) {
    return baseCosts.map(([gold, material, quantity], index) => ({
        gold,
        materials: { [material]: quantity, ...gems[index] }
    }));
}

const OUTFIT_COVERED_SLOTS = Object.freeze(["weapon", "shield", "helmet", "armor", "pants", "boots", "gloves"]);

const professionOutfits = Object.freeze({
    mining: Object.freeze({
        icon: "🦺",
        name: "Strój górnika",
        finalName: "Strój Władcy Głębin",
        stageNames: ["Nauka", "Fach", "Mistrzostwo"],
        tabName: "Górnictwo",
        tabIcon: "⛏️",
        texts: {
            level: "kopania", areas: "szybów", work: "przy kopaniu", exp: "EXP kopania",
            yield: "podwójny surowiec", previous: "szansy na surowiec z poprzedniego szybu",
            exceptional: "wyjątkowy surowiec", speed: "szybkość kopania", rare: "rzadkie surowce",
            doubleFind: "podwójne klejnoty i znaleziska", jewelry: "górnika"
        },
        tiers: [
            { level: 1, expPercent: 1, doubleYieldChancePercent: 1, gold: 500,
                materials: { stone: 60, copper_ore: 40, coal: 40 } },
            { level: 10, expPercent: 2, doubleYieldChancePercent: 2, gold: 2000,
                materials: { iron_ore: 80, tin_ore: 20, amethyst: 8 } },
            { level: 20, expPercent: 3, doubleYieldChancePercent: 3, gold: 6000,
                materials: { silver_ore: 120, gold_ore: 30, sapphire: 15 } },
            { level: 35, expPercent: 4, doubleYieldChancePercent: 4, gold: 15000,
                materials: { gold_ore: 150, obsidian: 150, ruby: 25, platinum_ore: 30 } },
            { level: 50, expPercent: 5, doubleYieldChancePercent: 5, gold: 35000, oreBonusChance: 10,
                materials: { mithril_ore: 100, deep_coal: 150, diamond: 25, burning_crystal: 3 } },
            { level: 65, expPercent: 6, doubleYieldChancePercent: 6, gold: 70000, oreBonusChance: 10,
                materials: { adamantite_ore: 200, runic_stone: 150, orichalcum_ore: 40, prismatic_gem: 30 } },
            { level: 85, expPercent: 7, doubleYieldChancePercent: 8, gold: 150000, oreBonusChance: 10,
                materials: { titan_stone: 250, dragonsteel_ore: 200, sunstone: 40, crystal_heart: 5 } },
            { level: 100, expPercent: 8, doubleYieldChancePercent: 9, gold: 300000, oreBonusChance: 10, masteredAreas: 3,
                materials: { astral_ore: 300, astral_diamond: 50, earth_core_shard: 15, abyss_heart: 3 } },
            { level: 100, expPercent: 9, doubleYieldChancePercent: 10, gold: 600000, oreBonusChance: 10, masteredAreas: 5,
                materials: { titan_stone: 600, astral_diamond: 100, crystal_heart: 15, prismatic_core: 8, mountain_heart: 3 } },
            { level: 100, expPercent: 10, doubleYieldChancePercent: 12, gold: 1200000, oreBonusChance: 20,
                exceptionalChanceBonus: 0.5, masteredAreas: 7,
                materials: { dragonsteel_ore: 800, sunstone: 150, earth_core_shard: 40, crystal_heart: 25, forge_titan_heart: 3 } }
        ],
        pieces: {
            ring: {
                name: "Pierścień górnika", icon: "💍", unlockTier: 2,
                effects: { speedPercent: 1 },
                tiers: createOutfitPieceTiers([
                    { amethyst: 10 }, { sapphire: 10 }, { ruby: 15 }, { ruby: 30 }, { diamond: 20 },
                    { prismatic_gem: 25 }, { sunstone: 30 }, { crystal_heart: 10 }, { prismatic_core: 6 },
                    { mountain_heart: 4, astral_diamond: 60 }
                ])
            },
            amulet: {
                name: "Amulet górnika", icon: "📿", unlockTier: 3,
                effects: { rareChanceBonus: 0.5, exceptionalChanceBonus: 0.1 },
                tiers: createOutfitPieceTiers([
                    { amethyst: 10 }, { mine_amber: 5 }, { pure_crystal: 8 }, { ancient_fossil: 10 },
                    { burning_crystal: 8 }, { prismatic_gem: 25 }, { crystal_heart: 8 }, { astral_diamond: 40 },
                    { mountain_heart: 3 }, { abyss_heart: 6, earth_core_shard: 30 }
                ])
            },
            talisman: {
                name: "Talizman górnika", icon: "🔮", unlockTier: 4,
                effects: { rareDoubleChancePercent: 2 },
                tiers: createOutfitPieceTiers([
                    { mine_amber: 5 }, { sapphire: 12 }, { ancient_fossil: 6 }, { diamond: 15 },
                    { burning_crystal: 8 }, { sunstone: 25 }, { crystal_heart: 8 }, { earth_core_shard: 20 },
                    { prismatic_core: 6 }, { forge_titan_heart: 3, astral_diamond: 60 }
                ])
            }
        }
    }),
    herbalism: Object.freeze({
        icon: "🍀",
        name: "Strój zielarza",
        finalName: "Strój Strażnika Gaju",
        stageNames: ["Nauka", "Fach", "Mistrzostwo"],
        tabName: "Zielarstwo",
        tabIcon: "🌿",
        texts: {
            level: "zielarstwa", areas: "obszarów", work: "przy zbieraniu ziół", exp: "EXP zielarstwa",
            yield: "podwójne zioło", previous: "szansy na zioło z poprzedniego obszaru",
            exceptional: "wyjątkowe zioło", speed: "szybkość zbierania", rare: "rzadkie zioła",
            doubleFind: "podwójne rzadkie i wyjątkowe zioła", jewelry: "zielarza"
        },
        tiers: [
            { level: 1, expPercent: 1, doubleYieldChancePercent: 1, gold: 500,
                materials: { mint_leaf: 60, chamomile: 40, nettle: 40 } },
            { level: 10, expPercent: 2, doubleYieldChancePercent: 2, gold: 2000,
                materials: { swamp_moss: 80, red_mushroom: 40, blood_flower: 8 } },
            { level: 20, expPercent: 3, doubleYieldChancePercent: 3, gold: 6000,
                materials: { mountain_sage: 100, frostbloom: 60, poison_cap: 15 } },
            { level: 35, expPercent: 4, doubleYieldChancePercent: 4, gold: 15000,
                materials: { ancient_bark: 150, glowing_moss: 120, blue_saffron: 25, stone_root: 40 } },
            { level: 50, expPercent: 5, doubleYieldChancePercent: 5, gold: 35000, oreBonusChance: 10,
                materials: { corrupted_thorn: 120, ash_flower: 120, star_flower: 25, swamp_heart: 3 } },
            { level: 65, expPercent: 6, doubleYieldChancePercent: 6, gold: 70000, oreBonusChance: 10,
                materials: { dusk_leaf: 180, dream_moss: 150, shadow_fern: 35, crystal_orchid: 10 } },
            { level: 85, expPercent: 7, doubleYieldChancePercent: 8, gold: 150000, oreBonusChance: 10,
                materials: { aether_petals: 220, phoenix_herb: 180, spirit_bloom: 40, ancient_tree_seed: 5 } },
            { level: 100, expPercent: 8, doubleYieldChancePercent: 9, gold: 300000, oreBonusChance: 10, masteredAreas: 3,
                materials: { worldroot_sprout: 300, celestial_lotus: 50, corruption_essence: 15, lunar_essence: 3 } },
            { level: 100, expPercent: 9, doubleYieldChancePercent: 10, gold: 600000, oreBonusChance: 10, masteredAreas: 5,
                materials: { toxic_root: 600, time_bloom: 100, lunar_essence: 15, life_essence: 3 } },
            { level: 100, expPercent: 10, doubleYieldChancePercent: 12, gold: 1200000, oreBonusChance: 20,
                exceptionalChanceBonus: 0.5, masteredAreas: 7,
                materials: { moon_leaf: 800, witch_root: 150, life_essence: 25, nymph_tear: 30 } }
        ],
        pieces: {
            ring: {
                name: "Pierścień zielarza", icon: "💍", unlockTier: 2,
                effects: { speedPercent: 1 },
                tiers: createOutfitPieceTiers([
                    { blood_flower: 8 }, { silver_leaf: 10 }, { marsh_flower: 12 }, { wind_flower: 20 },
                    { mandrake_root: 20 }, { void_spore: 25 }, { witch_root: 30 }, { time_bloom: 40 },
                    { crystal_orchid: 25 }, { life_essence: 8, celestial_lotus: 60 }
                ], HERB_PIECE_BASE_COSTS)
            },
            amulet: {
                name: "Amulet zielarza", icon: "📿", unlockTier: 3,
                effects: { rareChanceBonus: 0.5, exceptionalChanceBonus: 0.1 },
                tiers: createOutfitPieceTiers([
                    { silver_leaf: 8 }, { nymph_tear: 3 }, { blue_saffron: 12 }, { swamp_heart: 6 },
                    { star_flower: 20 }, { shadow_fern: 25 }, { ancient_tree_seed: 8 }, { celestial_lotus: 40 },
                    { corruption_essence: 15 }, { lunar_essence: 12, life_essence: 6 }
                ], HERB_PIECE_BASE_COSTS)
            },
            talisman: {
                name: "Talizman zielarza", icon: "🔮", unlockTier: 4,
                effects: { rareDoubleChancePercent: 2 },
                tiers: createOutfitPieceTiers([
                    { nymph_tear: 3 }, { marsh_flower: 12 }, { swamp_heart: 4 }, { crystal_orchid: 8 },
                    { mandrake_root: 20 }, { spirit_bloom: 25 }, { ancient_tree_seed: 8 }, { corruption_essence: 12 },
                    { lunar_essence: 8 }, { life_essence: 8, time_bloom: 60 }
                ], HERB_PIECE_BASE_COSTS)
            }
        }
    }),
    fishing: Object.freeze({
        icon: "🧥",
        name: "Strój rybaka",
        finalName: "Strój Pana Toni",
        stageNames: ["Nauka", "Fach", "Mistrzostwo"],
        tabName: "Rybactwo",
        tabIcon: "🎣",
        texts: {
            level: "łowienia", areas: "łowisk", work: "przy łowieniu", exp: "EXP łowienia",
            yield: "podwójny połów", previous: "szansy na rybę z poprzedniego łowiska",
            exceptional: "wyjątkowa ryba", speed: "szybkość łowienia", rare: "rzadkie ryby",
            treasure: "skarby", doubleFind: "podwójne rzadkie ryby", jewelry: "rybaka"
        },
        tiers: [
            { level: 1, expPercent: 1, doubleYieldChancePercent: 1, gold: 500,
                materials: { small_carp: 60, river_perch: 40, silver_roach: 40 } },
            { level: 10, expPercent: 2, doubleYieldChancePercent: 2, gold: 2000,
                materials: { small_carp: 80, river_perch: 60, golden_trout: 10 } },
            { level: 20, expPercent: 3, doubleYieldChancePercent: 3, gold: 6000,
                materials: { blind_cavefish: 90, stone_eel: 60, crystal_fish: 10 } },
            { level: 35, expPercent: 4, doubleYieldChancePercent: 4, gold: 15000,
                materials: { shadow_tench: 120, ruins_bream: 80, crystal_fish: 20, sunken_lockbox: 3 } },
            { level: 50, expPercent: 5, doubleYieldChancePercent: 5, gold: 35000, oreBonusChance: 10,
                materials: { azure_tuna: 150, ancient_eel: 100, royal_lionfish: 20, coral_relic: 3 } },
            { level: 65, expPercent: 6, doubleYieldChancePercent: 6, gold: 70000, oreBonusChance: 10,
                materials: { frost_cod: 150, ice_pike: 120, crystal_sturgeon: 25, coral_relic: 6 } },
            { level: 85, expPercent: 7, doubleYieldChancePercent: 8, gold: 150000, oreBonusChance: 10,
                materials: { emberfish: 200, lava_eel: 150, phoenix_koi: 30, frostbound_chest: 6 } },
            { level: 100, expPercent: 8, doubleYieldChancePercent: 9, gold: 300000, oreBonusChance: 10, masteredAreas: 2,
                materials: { magma_ray: 300, snow_salmon: 200, phoenix_koi: 50, volcanic_cache: 5 } },
            { level: 100, expPercent: 9, doubleYieldChancePercent: 10, gold: 600000, oreBonusChance: 10, masteredAreas: 3,
                materials: { ancient_eel: 500, crystal_sturgeon: 80, volcanic_cache: 10, freshwater_pearl: 30 } },
            { level: 100, expPercent: 10, doubleYieldChancePercent: 12, gold: 1200000, oreBonusChance: 20, treasureChanceBonus: 0.5, masteredAreas: 5,
                materials: { emberfish: 600, phoenix_koi: 150, volcanic_cache: 20, frostbound_chest: 20 } }
        ],
        pieces: {
            ring: {
                name: "Pierścień rybaka", icon: "💍", unlockTier: 2,
                effects: { speedPercent: 1 },
                tiers: createOutfitPieceTiers([
                    { golden_trout: 8 }, { golden_trout: 15 }, { crystal_fish: 10 }, { crystal_fish: 20 },
                    { royal_lionfish: 20 }, { crystal_sturgeon: 20 }, { phoenix_koi: 20 }, { phoenix_koi: 35 },
                    { crystal_sturgeon: 80 }, { volcanic_cache: 10, phoenix_koi: 60 }
                ], FISH_PIECE_BASE_COSTS)
            },
            amulet: {
                name: "Amulet rybaka", icon: "📿", unlockTier: 3,
                effects: { rareChanceBonus: 0.5, treasureChanceBonus: 0.1 },
                tiers: createOutfitPieceTiers([
                    { freshwater_pearl: 2 }, { freshwater_pearl: 4 }, { sunken_lockbox: 2 }, { sunken_lockbox: 4 },
                    { coral_relic: 4 }, { frostbound_chest: 4 }, { volcanic_cache: 4 }, { volcanic_cache: 7 },
                    { coral_relic: 20 }, { volcanic_cache: 12, freshwater_pearl: 30 }
                ], FISH_PIECE_BASE_COSTS)
            },
            talisman: {
                name: "Talizman rybaka", icon: "🔮", unlockTier: 4,
                effects: { rareDoubleChancePercent: 2 },
                tiers: createOutfitPieceTiers([
                    { golden_trout: 10 }, { freshwater_pearl: 5 }, { crystal_fish: 10 }, { sunken_lockbox: 4 },
                    { royal_lionfish: 20 }, { crystal_sturgeon: 25 }, { phoenix_koi: 20 }, { frostbound_chest: 10 },
                    { royal_lionfish: 80 }, { phoenix_koi: 80, volcanic_cache: 10 }
                ], FISH_PIECE_BASE_COSTS)
            }
        }
    })
});
