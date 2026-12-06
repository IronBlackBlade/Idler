// Ręcznie utrzymywany balans walki. Zmieniaj tutaj HP i atak potworów.
// HP uwzględnia realne obrażenia podstawowe: broń + 0,8 głównego atrybutu.
// Zwykły potwór ma ginąć w środku docelowego czasu lokacji podstawowym mieczem.
// [id, HP, atak, typ spotkania]
const combatMonsterBalanceRows = [
    // Las: pełny set 20 pancerza; maksymalny hit: około 5 HP.
    ["beetle", 42, 23, "normal"], ["sheep", 49, 24, "normal"], ["rat", 56, 24, "normal"], ["wolf", 63, 25, "normal"], ["goblin", 70, 26, "normal"], ["goblin_chief", 315, 28, "boss"],
    // Jaskinia: pełny set 35 pancerza; maksymalny hit: około 9 HP.
    ["bat", 174, 40, "normal"], ["cave_spider", 203, 41, "normal"], ["skeleton", 232, 42, "normal"], ["kobold", 261, 44, "normal"], ["stone_golem", 290, 45, "normal"], ["kobold_king", 1305, 49, "boss"],
    // Ruiny: atak +24 w 0.2.14 (sprzęt z craftingu ma więcej pancerza niż dawny set kupca); pełny set 50 pancerza; maksymalny hit: około 23 HP.
    ["ruins_scarab", 335, 85, "normal"], ["ruin_scavenger", 419, 88, "normal"], ["animated_armor", 503, 91, "normal"], ["ruin_sentinel", 587, 96, "normal"], ["spectral_knight", 671, 99, "normal"], ["ancient_guardian", 2516, 111, "boss"],
    // Lód (poz. 30): atak +36 w 0.2.14; pełny set 67 pancerza; maksymalny hit: około 34 HP.
    ["frost_wisp", 604, 120, "normal"], ["ice_wolf", 728, 125, "normal"], ["frozen_warrior", 852, 130, "normal"], ["frost_giant", 976, 137, "normal"], ["ice_elemental", 1100, 141, "normal"], ["frost_queen", 3718, 160, "boss"],
    // Wulkan (poz. 45): atak +64 w 0.2.14; pełny set 92 pancerza; maksymalny hit: około 56 HP.
    ["ash_scorpion", 1102, 184, "normal"], ["lava_hound", 1309, 192, "normal"], ["charred_skeleton", 1516, 200, "normal"], ["magma_golem", 1722, 209, "normal"], ["fire_elemental", 1928, 218, "normal"], ["volcanic_dragon", 6199, 249, "boss"],
    // Otchłań (poz. 65): pełny set 121 pancerza; maksymalny hit: około 118 HP.
    ["memory_devourer", 1704, 178, "normal"], ["dimension_weaver", 1988, 197, "normal"], ["nameless_observer", 2273, 216, "normal"], ["void_herald", 2557, 234, "normal"], ["rift_architect", 2841, 252, "normal"], ["abyss_lord", 8528, 317, "boss"],
    // Zatopione Królestwo (poz. 80): pełny set 142 pancerza; maksymalny hit: około 182 HP.
    ["drowned_royal_guard", 2360, 232, "normal"], ["deep_hunter", 2832, 260, "normal"], ["abyss_siren", 3304, 289, "normal"], ["coral_colossus", 3776, 317, "normal"], ["sunken_throne_priest", 4248, 345, "normal"], ["crown_leviathan", 10620, 445, "boss"],
    // Kryształowe Szczyty (poz. 100): pełny set 170 pancerza; maksymalny hit: około 296 HP.
    ["crystal_beetle", 3300, 316, "normal"], ["shardling", 3957, 362, "normal"], ["geode_breaker", 4612, 411, "normal"], ["prismatic_manticore", 5269, 457, "normal"], ["crystal_spire_guardian", 5926, 501, "normal"], ["heart_of_the_mountain", 12629, 664, "boss"],
    // Zapomniane Głębie (poz. 110): pełny set 180 pancerza; wartości pośrednie między Kryształowymi Szczytami a Burzowymi Niebiosami.
    ["cave_crawler", 3950, 363, "normal"], ["rust_golem", 4730, 418, "normal"], ["deep_wraith", 5510, 473, "normal"], ["dwarven_automaton", 6290, 528, "normal"], ["magma_forgemaster", 7070, 583, "normal"], ["forge_titan", 15000, 775, "boss"],
    // Burzowe Niebiosa (poz. 120): pełny set 190 pancerza.
    ["wind_harpy", 4600, 410, "normal"], ["cloud_serpent", 5500, 470, "normal"], ["thunder_roc", 6400, 535, "normal"], ["storm_elemental", 7300, 600, "normal"], ["sky_templar", 8200, 665, "normal"], ["tempest_sovereign", 17400, 885, "boss"],
];

window.idlerMonsterBalance = Object.fromEntries(
    combatMonsterBalanceRows.map(([id, hp, attack, encounterType]) => [
        id,
        { hp, attack, encounterType },
    ])
);
