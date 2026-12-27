/*
 * Stroje zawodowe. Każdy stopień to osobny wpis; koszt płaci się przy przejściu na ten stopień.
 * Stroje nie są przedmiotami w plecaku: stan to player.outfits[zawód] = numer stopnia.
 */
const OUTFIT_COVERED_SLOTS = Object.freeze(["weapon", "shield", "helmet", "armor", "pants", "boots", "gloves"]);

const professionOutfits = Object.freeze({
    mining: Object.freeze({
        icon: "🦺",
        name: "Strój górnika",
        finalName: "Strój Władcy Głębin",
        stageNames: ["Nauka", "Fach", "Mistrzostwo"],
        relicName: "Serce Góry",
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
        relicCost: {
            gold: 1000000,
            materials: { mine_amber: 40, pure_crystal: 35, ancient_fossil: 30, burning_crystal: 25,
                earth_core_shard: 30, crystal_heart: 20 }
        }
    })
});
