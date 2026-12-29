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

function createOutfitPieceTiers(gems) {
    return OUTFIT_PIECE_BASE_COSTS.map(([gold, ore, quantity], index) => ({
        gold,
        materials: { [ore]: quantity, ...gems[index] }
    }));
}

const OUTFIT_COVERED_SLOTS = Object.freeze(["weapon", "shield", "helmet", "armor", "pants", "boots", "gloves"]);

const professionOutfits = Object.freeze({
    mining: Object.freeze({
        icon: "🦺",
        name: "Strój górnika",
        finalName: "Strój Władcy Głębin",
        stageNames: ["Nauka", "Fach", "Mistrzostwo"],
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
    })
});
