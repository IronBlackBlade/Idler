const items = {



    beetle_shell: {
        id: "beetle_shell",
        name: "Pancerzyk chrząszcza",
        rarity: "common",
        value: 2
    },

    beetle_wing: {
        id: "beetle_wing",
        name: "Skrzydło chrząszcza",
        rarity: "common",
        value: 3
    },

    small_spike: {
        id: "small_spike",
        name: "Mały kolec",
        rarity: "rare",
        value: 12
    },

    wool: {
        id: "wool",
        name: "Wełna",
        rarity: "common",
        value: 2
    },

    sheep_skin: {
        id: "sheep_skin",
        name: "Skóra owcy",
        rarity: "common",
        value: 4
    },

    ram_horn: {
        id: "ram_horn",
        name: "Róg owcy",
        rarity: "rare",
        value: 15
    },

    rat_tail: {
        id: "rat_tail",
        name: "Szczurzy ogon",
        rarity: "common",
        value: 3
    },

    sharp_tooth: {
        id: "sharp_tooth",
        name: "Ostry ząb",
        rarity: "common",
        value: 5
    },

    old_coin: {
        id: "old_coin",
        name: "Stara moneta",
        rarity: "rare",
        type: "vendor_trash",
        value: 20
    },

    wolf_fur: {
        id: "wolf_fur",
        name: "Wilcze futro",
        rarity: "common",
        value: 6
    },

    wolf_fang: {
        id: "wolf_fang",
        name: "Wilczy kieł",
        rarity: "uncommon",
        value: 12
    },

    wolf_claw: {
        id: "wolf_claw",
        name: "Wilczy pazur",
        rarity: "rare",
        value: 25
    },

    goblin_dagger: {
        id: "goblin_dagger",
        name: "Gobliński sztylet",
        rarity: "rare",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        damage: 4,
        dexterity: 1,
        value: 35
    },

    broken_shield: {
        id: "broken_shield",
        name: "Uszkodzona tarcza",
        rarity: "uncommon",

        type: "crafting_material",

        value: 18
    },

    coin_pouch: {
        id: "coin_pouch",
        name: "Sakiewka goblina",
        rarity: "common",

        type: "vendor_trash",

        value: 12
    },




    goblin_blade_fragment: {
        id: "goblin_blade_fragment",
        name: "Fragment gobliniego ostrza",
        rarity: "uncommon",
        type: "crafting_material",
        value: 18
    },

    goblin_hideout_key: {
        id: "goblin_hideout_key",
        name: "Klucz do Kryjówki Rabusiów z Arven",
        rarity: "rare",
        type: "dungeon_key",

        description:
            "Pozwala rozpocząć wyprawę do Kryjówki Rabusiów z Arven.",

        value: 0,
        canSell: false
    },

    goblin_king_trophy: {
        id: "goblin_king_trophy",
        name: "Trofeum Herszta Rabusiów",
        rarity: "epic",
        type: "dungeon_reward",
        description:
            "Dowód ukończenia Kryjówki Rabusiów z Arven.",
        value: 0,
        canSell: false
    },

    recipe_goblin_dagger: {
        id: "recipe_goblin_dagger",
        name: "Receptura: Gobliński sztylet",
        rarity: "rare",
        type: "recipe",
        recipeId: "goblin_dagger_recipe",
        value: 0
    },







    bat_wing: {
        id: "bat_wing",
        name: "Skrzydło nietoperza",
        rarity: "common",
        type: "crafting_material",
        value: 10
    },

    bat_fang: {
        id: "bat_fang",
        name: "Kieł nietoperza",
        rarity: "uncommon",
        type: "crafting_material",
        value: 18
    },

    dark_feather: {
        id: "dark_feather",
        name: "Ciemne pióro",
        rarity: "rare",
        type: "crafting_material",
        value: 35
    },

    spider_leg: {
        id: "spider_leg",
        name: "Noga pająka",
        rarity: "common",
        type: "vendor_trash",
        value: 12
    },

    spider_venom: {
        id: "spider_venom",
        name: "Jad pająka",
        rarity: "uncommon",
        type: "crafting_material",
        value: 24
    },

    spider_silk: {
        id: "spider_silk",
        name: "Pajęczy jedwab",
        rarity: "rare",
        type: "crafting_material",
        value: 40
    },

    bone: {
        id: "bone",
        name: "Kość",
        rarity: "common",
        type: "crafting_material",
        value: 14
    },

    old_skull: {
        id: "old_skull",
        name: "Stara czaszka",
        rarity: "uncommon",
        type: "vendor_trash",
        value: 28
    },

    rusty_chain: {
        id: "rusty_chain",
        name: "Zardzewiały łańcuch",
        rarity: "rare",
        type: "crafting_material",
        value: 45
    },

    kobold_ear: {
        id: "kobold_ear",
        name: "Fragment chitynowego pancerza",
        rarity: "common",
        type: "vendor_trash",
        value: 18
    },

    kobold_pickaxe: {
        id: "kobold_pickaxe",
        name: "Zardzewiały kilof górniczy",
        rarity: "uncommon",
        type: "crafting_material",
        value: 38
    },

    cave_crystal: {
        id: "cave_crystal",
        name: "Kryształ jaskiniowy",
        rarity: "rare",
        type: "crafting_material",
        value: 60
    },

    stone_core: {
        id: "stone_core",
        name: "Kamienne serce",
        rarity: "rare",
        type: "crafting_material",
        value: 70
    },

    heavy_rock: {
        id: "heavy_rock",
        name: "Ciężki kamień",
        rarity: "common",
        type: "crafting_material",
        value: 20
    },

    kobold_crown_fragment: {
        id: "kobold_crown_fragment",
        name: "Odłamek mineralnego pancerza",
        rarity: "epic",
        type: "crafting_material",
        value: 120
    },

    kobold_tunnels_key: {
        id: "kobold_tunnels_key",
        name: "Klucz do Gniazda Głębinowych Pełzaczy",
        rarity: "epic",
        type: "dungeon_key",
        description:
            "Pozwala rozpocząć wyprawę do Gniazda Głębinowych Pełzaczy.",
        value: 0,
        canSell: false
    },

    kobold_king_trophy: {
        id: "kobold_king_trophy",
        name: "Trofeum Matriarchy Głębin",
        rarity: "legendary",
        type: "dungeon_reward",
        description:
            "Dowód pokonania Matriarchy i ukończenia Gniazda Głębinowych Pełzaczy.",
        value: 0,
        canSell: false
    },

    recipe_cave_sword: {
        id: "recipe_cave_sword",
        name: "Receptura: Jaskiniowy miecz",
        rarity: "rare",
        type: "recipe",
        recipeId: "cave_sword_recipe",
        value: 0
    },

    /* ========================================
   MATERIAŁY — ZAPOMNIANE RUINY
======================================== */

    ancient_chitin: {
        id: "ancient_chitin",
        name: "Pradawna chityna",
        rarity: "common",
        type: "crafting_material",
        value: 32
    },

    torn_guardian_cloth: {
        id: "torn_guardian_cloth",
        name: "Strzęp szaty strażnika",
        rarity: "common",
        type: "crafting_material",
        value: 36
    },

    rusted_guardian_plate: {
        id: "rusted_guardian_plate",
        name: "Zardzewiała płyta strażnika",
        rarity: "uncommon",
        type: "crafting_material",
        value: 58
    },

    ancient_rune_fragment: {
        id: "ancient_rune_fragment",
        name: "Fragment pradawnej runy",
        rarity: "uncommon",
        type: "crafting_material",
        value: 70
    },

    spectral_essence: {
        id: "spectral_essence",
        name: "Widmowa esencja",
        rarity: "rare",
        type: "crafting_material",
        value: 110
    },

    guardian_core: {
        id: "guardian_core",
        name: "Rdzeń strażnika",
        rarity: "rare",
        type: "crafting_material",
        value: 145
    },

    guardian_emblem: {
        id: "guardian_emblem",
        name: "Emblemat pradawnego strażnika",
        rarity: "epic",
        type: "crafting_material",
        value: 260
    },

    guardian_sanctum_key: {
        id: "guardian_sanctum_key",
        name: "Klucz do Krypty Ostatniego Przymierza",
        rarity: "legendary",
        type: "dungeon_key",
        description:
            "Pozwala rozpocząć wyprawę do Krypty Ostatniego Przymierza.",
        value: 0,
        canSell: false
    },

    eternal_guardian_trophy: {
        id: "eternal_guardian_trophy",
        name: "Trofeum Ostatniego Strażnika",
        rarity: "legendary",
        type: "dungeon_reward",
        description:
            "Dowód ukończenia Krypty Ostatniego Przymierza.",
        value: 0,
        canSell: false
    },

    /* ========================================
       MATERIAŁY — LODOWA KRAINA
    ======================================== */

    frost_essence: {
        id: "frost_essence",
        name: "Esencja szronu",
        rarity: "common",
        type: "crafting_material",
        value: 55
    },

    ice_wolf_fur: {
        id: "ice_wolf_fur",
        name: "Lodowe futro",
        rarity: "common",
        type: "crafting_material",
        value: 65
    },

    frozen_bone: {
        id: "frozen_bone",
        name: "Zamarznięta kość",
        rarity: "common",
        type: "crafting_material",
        value: 72
    },

    frozen_chain: {
        id: "frozen_chain",
        name: "Oszroniony łańcuch",
        rarity: "uncommon",
        type: "crafting_material",
        value: 95
    },

    frost_giant_shard: {
        id: "frost_giant_shard",
        name: "Odłamek lodowego olbrzyma",
        rarity: "uncommon",
        type: "crafting_material",
        value: 125
    },

    ice_elemental_core: {
        id: "ice_elemental_core",
        name: "Rdzeń lodowego żywiołaka",
        rarity: "rare",
        type: "crafting_material",
        value: 185
    },

    frost_crown_fragment: {
        id: "frost_crown_fragment",
        name: "Fragment korony mrozu",
        rarity: "epic",
        type: "crafting_material",
        value: 350
    },

    volcano_heart_key: {
        id: "volcano_heart_key",
        name: "Klucz do Serca Wulkanu",
        rarity: "legendary",
        type: "dungeon_key",
        description:
            "Pozwala rozpocząć wyprawę do Serca Wulkanu.",
        value: 0,
        canSell: false
    },

    flame_tyrant_trophy: {
        id: "flame_tyrant_trophy",
        name: "Trofeum Tyrana Płomieni",
        rarity: "legendary",
        type: "dungeon_reward",
        description:
            "Dowód ukończenia Serca Wulkanu.",
        value: 0,
        canSell: false
    },

    frost_citadel_key: {
        id: "frost_citadel_key",
        name: "Klucz do Twierdzy Szronu",
        rarity: "legendary",
        type: "dungeon_key",
        description:
            "Pozwala rozpocząć wyprawę do Twierdzy Szronu.",
        value: 0,
        canSell: false
    },

    winter_sovereign_trophy: {
        id: "winter_sovereign_trophy",
        name: "Trofeum Władcy Wiecznej Zimy",
        rarity: "legendary",
        type: "dungeon_reward",
        description:
            "Dowód ukończenia Twierdzy Szronu.",
        value: 0,
        canSell: false
    },

    /* ========================================
       MATERIAŁY — WULKANICZNE PUSTKOWIE
    ======================================== */

    ember_essence: {
        id: "ember_essence",
        name: "Żarząca esencja",
        rarity: "common",
        type: "crafting_material",
        value: 90
    },

    lava_hound_hide: {
        id: "lava_hound_hide",
        name: "Skóra ogara lawy",
        rarity: "common",
        type: "crafting_material",
        value: 105
    },

    charred_bone: {
        id: "charred_bone",
        name: "Zwęglona kość",
        rarity: "common",
        type: "crafting_material",
        value: 110
    },

    obsidian_shard: {
        id: "obsidian_shard",
        name: "Odłamek obsydianu",
        rarity: "uncommon",
        type: "crafting_material",
        value: 155
    },

    magma_golem_plate: {
        id: "magma_golem_plate",
        name: "Płyta magmowego golema",
        rarity: "uncommon",
        type: "crafting_material",
        value: 190
    },

    magma_core: {
        id: "magma_core",
        name: "Rdzeń magmy",
        rarity: "rare",
        type: "crafting_material",
        value: 280
    },

    volcanic_heart_fragment: {
        id: "volcanic_heart_fragment",
        name: "Fragment serca wulkanu",
        rarity: "epic",
        type: "crafting_material",
        value: 500
    },

    /* ========================================
       MATERIAŁY — RUBIEŻE OTCHŁANI
    ======================================== */

    memory_fragment: {
        id: "memory_fragment",
        name: "Strzęp wspomnienia",
        rarity: "common",
        type: "crafting_material",
        value: 145
    },

    crystallized_thought: {
        id: "crystallized_thought",
        name: "Skrystalizowana myśl",
        rarity: "uncommon",
        type: "crafting_material",
        value: 220
    },

    cerebral_membrane: {
        id: "cerebral_membrane",
        name: "Mózgowa błona",
        rarity: "rare",
        type: "crafting_material",
        value: 340
    },

    dimensional_thread: {
        id: "dimensional_thread",
        name: "Nić wymiarowa",
        rarity: "common",
        type: "crafting_material",
        value: 155
    },

    weaver_armor_shard: {
        id: "weaver_armor_shard",
        name: "Odłamek pancerza tkacza",
        rarity: "uncommon",
        type: "crafting_material",
        value: 240
    },

    spatial_gland: {
        id: "spatial_gland",
        name: "Gruczoł przestrzenny",
        rarity: "rare",
        type: "crafting_material",
        value: 370
    },

    observer_lens: {
        id: "observer_lens",
        name: "Soczewka obserwatora",
        rarity: "common",
        type: "crafting_material",
        value: 170
    },

    astral_pupil: {
        id: "astral_pupil",
        name: "Astralna źrenica",
        rarity: "uncommon",
        type: "crafting_material",
        value: 265
    },

    focus_ring: {
        id: "focus_ring",
        name: "Pierścień skupienia",
        rarity: "rare",
        type: "crafting_material",
        value: 410
    },

    void_armor_fragment: {
        id: "void_armor_fragment",
        name: "Fragment pancerza pustki",
        rarity: "uncommon",
        type: "crafting_material",
        value: 290
    },

    dark_matter: {
        id: "dark_matter",
        name: "Ciemna materia",
        rarity: "rare",
        type: "crafting_material",
        value: 450
    },

    herald_blade: {
        id: "herald_blade",
        name: "Ostrze Herolda",
        rarity: "epic",
        type: "crafting_material",
        value: 720
    },

    rift_core: {
        id: "rift_core",
        name: "Rdzeń rozdarcia",
        rarity: "rare",
        type: "crafting_material",
        value: 500
    },

    interdimensional_bone: {
        id: "interdimensional_bone",
        name: "Kość międzywymiarowa",
        rarity: "rare",
        type: "crafting_material",
        value: 540
    },

    chaos_essence: {
        id: "chaos_essence",
        name: "Esencja chaosu",
        rarity: "epic",
        type: "crafting_material",
        value: 850
    },

    abyss_heart: {
        id: "abyss_heart",
        name: "Serce Otchłani",
        rarity: "legendary",
        type: "crafting_material",
        description:
            "Niestabilne serce wyrwane Władcy Otchłani.",
        value: 1500
    },

    abyss_citadel_key: {
        id: "abyss_citadel_key",
        name: "Klucz do Fortecy Pękniętej Rzeczywistości",
        rarity: "legendary",
        type: "dungeon_key",
        description:
            "Pozwala rozpocząć wyprawę do Fortecy Pękniętej Rzeczywistości.",
        value: 0,
        canSell: false
    },

    abyss_sovereign_trophy: {
        id: "abyss_sovereign_trophy",
        name: "Trofeum Strażnika Rozdarcia",
        rarity: "legendary",
        type: "dungeon_reward",
        description:
            "Dowód pokonania Strażnika Rozdarcia w Fortecy Pękniętej Rzeczywistości.",
        value: 0,
        canSell: false
    },

    /* ========================================
   MATERIAŁY — ZATOPIONE KRÓLESTWO
======================================== */

    royal_uniform_scrap: {
        id: "royal_uniform_scrap",
        name: "Strzęp królewskiego munduru",
        rarity: "common",
        type: "crafting_material",
        value: 220
    },

    rusted_guard_medal: {
        id: "rusted_guard_medal",
        name: "Zardzewiały medal gwardii",
        rarity: "uncommon",
        type: "crafting_material",
        value: 340
    },

    drowned_bone: {
        id: "drowned_bone",
        name: "Kość topielca",
        rarity: "rare",
        type: "crafting_material",
        value: 520
    },

    deep_scale: {
        id: "deep_scale",
        name: "Głębinowa łuska",
        rarity: "common",
        type: "crafting_material",
        value: 240
    },

    sea_predator_fang: {
        id: "sea_predator_fang",
        name: "Ząb morskiego drapieżcy",
        rarity: "uncommon",
        type: "crafting_material",
        value: 370
    },

    pressure_gland: {
        id: "pressure_gland",
        name: "Gruczoł ciśnieniowy",
        rarity: "rare",
        type: "crafting_material",
        value: 570
    },

    siren_scale: {
        id: "siren_scale",
        name: "Łuska syreny",
        rarity: "common",
        type: "crafting_material",
        value: 260
    },

    enchanted_shell: {
        id: "enchanted_shell",
        name: "Zaklęta muszla",
        rarity: "uncommon",
        type: "crafting_material",
        value: 410
    },

    song_crystal: {
        id: "song_crystal",
        name: "Kryształ pieśni",
        rarity: "rare",
        type: "crafting_material",
        value: 640
    },

    living_coral_shard: {
        id: "living_coral_shard",
        name: "Odłamek żywego koralu",
        rarity: "uncommon",
        type: "crafting_material",
        value: 450
    },

    petrified_plate: {
        id: "petrified_plate",
        name: "Skamieniała płyta",
        rarity: "rare",
        type: "crafting_material",
        value: 680
    },

    coral_heart: {
        id: "coral_heart",
        name: "Koralowe serce",
        rarity: "epic",
        type: "crafting_material",
        value: 1050
    },

    soaked_scroll: {
        id: "soaked_scroll",
        name: "Przemoczony zwój",
        rarity: "uncommon",
        type: "crafting_material",
        value: 480
    },

    sunken_cult_relic: {
        id: "sunken_cult_relic",
        name: "Relikwia zatopionego kultu",
        rarity: "rare",
        type: "crafting_material",
        value: 760
    },

    depth_essence: {
        id: "depth_essence",
        name: "Esencja głębin",
        rarity: "epic",
        type: "crafting_material",
        value: 1200
    },

    leviathan_crown: {
        id: "leviathan_crown",
        name: "Korona Lewiatana",
        rarity: "legendary",
        type: "crafting_material",
        description:
            "Korona nasycona pradawną mocą władcy głębin.",
        value: 2400
    },

    deep_palace_key: {
        id: "deep_palace_key",
        name: "Klucz do Pałacu Głębin",
        rarity: "legendary",
        type: "dungeon_key",
        description:
            "Pozwala rozpocząć wyprawę do Pałacu Głębin.",
        value: 0,
        canSell: false
    },

    spectral_deep_king_trophy: {
        id: "spectral_deep_king_trophy",
        name: "Trofeum Widmowego Króla Głębin",
        rarity: "legendary",
        type: "dungeon_reward",
        description:
            "Dowód ukończenia Pałacu Głębin.",
        value: 0,
        canSell: false
    },

    /* ========================================
   MATERIAŁY — KRYSZTAŁOWE SZCZYTY
======================================== */

    crystal_shell: {
        id: "crystal_shell",
        name: "Kryształowy pancerzyk",
        rarity: "common",
        type: "crafting_material",
        value: 340
    },

    shimmering_mandible: {
        id: "shimmering_mandible",
        name: "Lśniące żuwaczki",
        rarity: "uncommon",
        type: "crafting_material",
        value: 520
    },

    crystal_gland: {
        id: "crystal_gland",
        name: "Kryształowy gruczoł",
        rarity: "rare",
        type: "crafting_material",
        value: 800
    },

    floating_shard: {
        id: "floating_shard",
        name: "Lewitujący odłamek",
        rarity: "common",
        type: "crafting_material",
        value: 370
    },

    unstable_crystal: {
        id: "unstable_crystal",
        name: "Niestabilny kryształ",
        rarity: "uncommon",
        type: "crafting_material",
        value: 570
    },

    shardling_core: {
        id: "shardling_core",
        name: "Rdzeń odpryskowca",
        rarity: "rare",
        type: "crafting_material",
        value: 870
    },

    geode_fragment: {
        id: "geode_fragment",
        name: "Fragment geody",
        rarity: "common",
        type: "crafting_material",
        value: 400
    },

    crystalline_sinew: {
        id: "crystalline_sinew",
        name: "Krystaliczne ścięgno",
        rarity: "uncommon",
        type: "crafting_material",
        value: 620
    },

    geode_heart: {
        id: "geode_heart",
        name: "Serce geody",
        rarity: "rare",
        type: "crafting_material",
        value: 950
    },

    prismatic_scale: {
        id: "prismatic_scale",
        name: "Pryzmatyczna łuska",
        rarity: "uncommon",
        type: "crafting_material",
        value: 680
    },

    crystal_stinger: {
        id: "crystal_stinger",
        name: "Kryształowe żądło",
        rarity: "rare",
        type: "crafting_material",
        value: 1050
    },

    refracted_venom: {
        id: "refracted_venom",
        name: "Załamany jad",
        rarity: "epic",
        type: "crafting_material",
        value: 1650
    },

    spire_armor_fragment: {
        id: "spire_armor_fragment",
        name: "Fragment pancerza Iglicy",
        rarity: "uncommon",
        type: "crafting_material",
        value: 740
    },

    living_crystal: {
        id: "living_crystal",
        name: "Żywy kryształ",
        rarity: "rare",
        type: "crafting_material",
        value: 1150
    },

    prismatic_core: {
        id: "prismatic_core",
        name: "Pryzmatyczny rdzeń",
        rarity: "epic",
        type: "crafting_material",
        value: 1800
    },

    mountain_essence: {
        id: "mountain_essence",
        name: "Esencja góry",
        rarity: "epic",
        type: "crafting_material",
        value: 2100
    },

    mountain_heart: {
        id: "mountain_heart",
        name: "Serce Góry",
        rarity: "legendary",
        type: "crafting_material",
        description:
            "Żywe serce wypełnione pradawną mocą Kryształowych Szczytów.",
        value: 3600
    },


    deep_chitin_plate: {
        id: "deep_chitin_plate",
        name: "Chitynowa płytka głębin",
        rarity: "common",
        type: "crafting_material",
        value: 520
    },

    blind_pincer: {
        id: "blind_pincer",
        name: "Ślepe szczypce",
        rarity: "uncommon",
        type: "crafting_material",
        value: 1100
    },

    pale_gland: {
        id: "pale_gland",
        name: "Blady gruczoł",
        rarity: "rare",
        type: "crafting_material",
        value: 1700
    },

    rusted_gear: {
        id: "rusted_gear",
        name: "Zardzewiałe koło zębate",
        rarity: "common",
        type: "crafting_material",
        value: 560
    },

    golem_slag_core: {
        id: "golem_slag_core",
        name: "Żużlowy rdzeń golema",
        rarity: "uncommon",
        type: "crafting_material",
        value: 1250
    },

    runed_plate: {
        id: "runed_plate",
        name: "Runiczna płyta",
        rarity: "rare",
        type: "crafting_material",
        value: 1900
    },

    wraith_dust: {
        id: "wraith_dust",
        name: "Pył widma",
        rarity: "common",
        type: "crafting_material",
        value: 600
    },

    cursed_pickaxe_head: {
        id: "cursed_pickaxe_head",
        name: "Przeklęty grot kilofa",
        rarity: "uncommon",
        type: "crafting_material",
        value: 1350
    },

    ghostlight_lantern: {
        id: "ghostlight_lantern",
        name: "Latarnia widmowego światła",
        rarity: "rare",
        type: "crafting_material",
        value: 2100
    },

    clockwork_spring: {
        id: "clockwork_spring",
        name: "Sprężyna mechanizmu",
        rarity: "common",
        type: "crafting_material",
        value: 640
    },

    dwarven_alloy: {
        id: "dwarven_alloy",
        name: "Krasnoludzki stop",
        rarity: "uncommon",
        type: "crafting_material",
        value: 1500
    },

    automaton_heart: {
        id: "automaton_heart",
        name: "Serce automatu",
        rarity: "rare",
        type: "crafting_material",
        value: 2400
    },

    forge_ember: {
        id: "forge_ember",
        name: "Żar kuźni",
        rarity: "common",
        type: "crafting_material",
        value: 700
    },

    magma_anvil_shard: {
        id: "magma_anvil_shard",
        name: "Odłamek magmowego kowadła",
        rarity: "uncommon",
        type: "crafting_material",
        value: 1650
    },

    forgemaster_tongs: {
        id: "forgemaster_tongs",
        name: "Szczypce mistrza kuźni",
        rarity: "rare",
        type: "crafting_material",
        value: 2600
    },

    titan_forged_plating: {
        id: "titan_forged_plating",
        name: "Płyta kuźni Tytana",
        rarity: "epic",
        type: "crafting_material",
        value: 2700
    },

    forge_essence: {
        id: "forge_essence",
        name: "Esencja kuźni",
        rarity: "epic",
        type: "crafting_material",
        value: 3200
    },

    forge_titan_heart: {
        id: "forge_titan_heart",
        name: "Serce Tytana Kuźni",
        rarity: "legendary",
        type: "crafting_material",
        description:
            "Wciąż rozżarzone serce pradawnego Tytana Kuźni z Zapomnianych Głębi.",
        value: 5400
    },

    storm_feather: {
        id: "storm_feather",
        name: "Burzowe pióro",
        rarity: "common",
        type: "crafting_material",
        value: 740
    },

    harpy_talon: {
        id: "harpy_talon",
        name: "Szpon harpii",
        rarity: "uncommon",
        type: "crafting_material",
        value: 980
    },

    gale_pearl: {
        id: "gale_pearl",
        name: "Perła wichru",
        rarity: "rare",
        type: "crafting_material",
        value: 1300
    },

    cloud_scale: {
        id: "cloud_scale",
        name: "Chmurowa łuska",
        rarity: "common",
        type: "crafting_material",
        value: 800
    },

    vapor_fang: {
        id: "vapor_fang",
        name: "Kieł z oparów",
        rarity: "uncommon",
        type: "crafting_material",
        value: 1060
    },

    stratus_gem: {
        id: "stratus_gem",
        name: "Klejnot stratusa",
        rarity: "rare",
        type: "crafting_material",
        value: 1420
    },

    thunder_quill: {
        id: "thunder_quill",
        name: "Grzmiąca lotka",
        rarity: "common",
        type: "crafting_material",
        value: 880
    },

    roc_eggshell: {
        id: "roc_eggshell",
        name: "Skorupa jaja roca",
        rarity: "uncommon",
        type: "crafting_material",
        value: 1160
    },

    stormcaller_beak: {
        id: "stormcaller_beak",
        name: "Dziób burzowołacza",
        rarity: "rare",
        type: "crafting_material",
        value: 1560
    },

    static_core: {
        id: "static_core",
        name: "Statyczny rdzeń",
        rarity: "common",
        type: "crafting_material",
        value: 960
    },

    tempest_shard: {
        id: "tempest_shard",
        name: "Odłamek nawałnicy",
        rarity: "uncommon",
        type: "crafting_material",
        value: 1280
    },

    bottled_lightning: {
        id: "bottled_lightning",
        name: "Błyskawica w butelce",
        rarity: "rare",
        type: "crafting_material",
        value: 1740
    },

    sky_steel_rivet: {
        id: "sky_steel_rivet",
        name: "Nit z nieboskłonu",
        rarity: "common",
        type: "crafting_material",
        value: 1060
    },

    wind_forged_ingot: {
        id: "wind_forged_ingot",
        name: "Sztabka wichrostali",
        rarity: "uncommon",
        type: "crafting_material",
        value: 1400
    },

    templar_halo: {
        id: "templar_halo",
        name: "Aureola templariusza",
        rarity: "rare",
        type: "crafting_material",
        value: 1920
    },

    sovereign_stormplate: {
        id: "sovereign_stormplate",
        name: "Burzowa płyta Suwerena",
        rarity: "epic",
        type: "crafting_material",
        value: 2600
    },

    storm_essence: {
        id: "storm_essence",
        name: "Esencja burzy",
        rarity: "epic",
        type: "crafting_material",
        value: 3600
    },

    storm_sovereign_heart: {
        id: "storm_sovereign_heart",
        name: "Serce Władcy Burzy",
        rarity: "legendary",
        type: "crafting_material",
        description:
            "Wciąż iskrzące serce Władcy Burzy z Burzowych Niebios.",
        value: 7250
    },

    crystal_spire_key: {
        id: "crystal_spire_key",
        name: "Klucz do Pryzmatycznej Iglicy",
        rarity: "legendary",
        type: "dungeon_key",
        description:
            "Pozwala rozpocząć wyprawę do Pryzmatycznej Iglicy.",
        value: 0,
        canSell: false
    },

    prismatic_spire_trophy: {
        id: "prismatic_spire_trophy",
        name: "Trofeum Pryzmatycznej Iglicy",
        rarity: "legendary",
        type: "dungeon_reward",
        description:
            "Dowód ukończenia Pryzmatycznej Iglicy.",
        value: 0,
        canSell: false
    },


    titan_forge_key: {
        id: "titan_forge_key",
        name: "Klucz do Kuźni Tytana",
        rarity: "legendary",
        type: "dungeon_key",
        description:
            "Pozwala rozpocząć wyprawę do Kuźni Tytana.",
        value: 0,
        canSell: false
    },

    titan_forge_trophy: {
        id: "titan_forge_trophy",
        name: "Trofeum Kuźni Tytana",
        rarity: "legendary",
        type: "dungeon_reward",
        description:
            "Dowód ukończenia Kuźni Tytana.",
        value: 0,
        canSell: false
    },

    lightning_citadel_key: {
        id: "lightning_citadel_key",
        name: "Klucz do Błyskawicznej Cytadeli",
        rarity: "legendary",
        type: "dungeon_key",
        description:
            "Pozwala rozpocząć wyprawę do Błyskawicznej Cytadeli.",
        value: 0,
        canSell: false
    },

    lightning_citadel_trophy: {
        id: "lightning_citadel_trophy",
        name: "Trofeum Błyskawicznej Cytadeli",
        rarity: "legendary",
        type: "dungeon_reward",
        description:
            "Dowód ukończenia Błyskawicznej Cytadeli.",
        value: 0,
        canSell: false
    },

    // SUROWCE Z KOPALNI

    stone: {
        id: "stone",
        name: "Kamień",
        rarity: "common",
        type: "crafting_material",
        value: 2
    },

    coal: {
        id: "coal",
        name: "Węgiel",
        rarity: "common",
        type: "crafting_material",
        value: 4
    },

    copper_ore: {
        id: "copper_ore",
        name: "Ruda miedzi",
        rarity: "common",
        type: "crafting_material",
        value: 6
    },

    tin_ore: {
        id: "tin_ore",
        name: "Ruda cyny",
        rarity: "uncommon",
        type: "crafting_material",
        value: 14
    },

    quartz: {
        id: "quartz",
        name: "Kwarc",
        rarity: "rare",
        type: "crafting_material",
        value: 20
    },

    mine_amber: {
        id: "mine_amber",
        name: "Bursztyn kopalniany",
        rarity: "epic",
        type: "crafting_material",
        value: 80
    },

    iron_ore: {
        id: "iron_ore",
        name: "Ruda żelaza",
        rarity: "common",
        type: "crafting_material",
        value: 10
    },

    silver_ore: {
        id: "silver_ore",
        name: "Ruda srebra",
        rarity: "uncommon",
        type: "crafting_material",
        value: 24
    },

    amethyst: {
        id: "amethyst",
        name: "Ametyst",
        rarity: "rare",
        type: "crafting_material",
        value: 38
    },

    pure_crystal: {
        id: "pure_crystal",
        name: "Czysty kryształ",
        rarity: "epic",
        type: "crafting_material",
        value: 120
    },

    gold_ore: {
        id: "gold_ore",
        name: "Ruda złota",
        rarity: "uncommon",
        type: "crafting_material",
        value: 42
    },

    sapphire: {
        id: "sapphire",
        name: "Szafir",
        rarity: "rare",
        type: "crafting_material",
        value: 65
    },

    ancient_fossil: {
        id: "ancient_fossil",
        name: "Starożytna skamielina",
        rarity: "epic",
        type: "crafting_material",
        value: 180
    },

    obsidian: {
        id: "obsidian",
        name: "Obsydian",
        rarity: "uncommon",
        type: "crafting_material",
        value: 55
    },

    ruby: {
        id: "ruby",
        name: "Rubin",
        rarity: "rare",
        type: "crafting_material",
        value: 85
    },

    platinum_ore: {
        id: "platinum_ore",
        name: "Ruda platyny",
        rarity: "rare",
        type: "crafting_material",
        value: 95
    },

    burning_crystal: {
        id: "burning_crystal",
        name: "Płonący kryształ",
        rarity: "epic",
        type: "crafting_material",
        value: 260
    },

    deep_coal: {
        id: "deep_coal",
        name: "Głęboki węgiel",
        rarity: "uncommon",
        type: "crafting_material",
        value: 75
    },

    mithril_ore: {
        id: "mithril_ore",
        name: "Ruda mithrilu",
        rarity: "rare",
        type: "crafting_material",
        value: 160
    },

    diamond: {
        id: "diamond",
        name: "Diament",
        rarity: "epic",
        type: "crafting_material",
        value: 220
    },

    earth_core_shard: {
        id: "earth_core_shard",
        name: "Odłamek rdzenia ziemi",
        rarity: "legendary",
        type: "crafting_material",
        value: 600
    },

    // ========================================
    // KOPALNIA — KRYSZTAŁOWA ROZPADLINA
    // ========================================

    adamantite_ore: {
        id: "adamantite_ore",
        name: "Ruda adamantytu",
        rarity: "uncommon",
        type: "crafting_material",
        value: 120
    },

    runic_stone: {
        id: "runic_stone",
        name: "Kamień runiczny",
        rarity: "uncommon",
        type: "crafting_material",
        value: 140
    },

    crystal_shard: {
        id: "crystal_shard",
        name: "Odłamek kryształu",
        rarity: "rare",
        type: "crafting_material",
        value: 160
    },

    orichalcum_ore: {
        id: "orichalcum_ore",
        name: "Ruda orichalcum",
        rarity: "rare",
        type: "crafting_material",
        value: 300
    },

    prismatic_gem: {
        id: "prismatic_gem",
        name: "Pryzmatyczny klejnot",
        rarity: "epic",
        type: "crafting_material",
        value: 360
    },

    crystal_heart: {
        id: "crystal_heart",
        name: "Kryształowe serce",
        rarity: "legendary",
        type: "crafting_material",
        value: 1000
    },

    // ========================================
    // KOPALNIA — OTCHŁAŃ TYTANÓW
    // ========================================

    titan_stone: {
        id: "titan_stone",
        name: "Tytanowa skała",
        rarity: "rare",
        type: "crafting_material",
        value: 240
    },

    dragonsteel_ore: {
        id: "dragonsteel_ore",
        name: "Ruda smoczej stali",
        rarity: "rare",
        type: "crafting_material",
        value: 280
    },

    astral_ore: {
        id: "astral_ore",
        name: "Ruda astralna",
        rarity: "epic",
        type: "crafting_material",
        value: 320
    },

    sunstone: {
        id: "sunstone",
        name: "Kamień słoneczny",
        rarity: "epic",
        type: "crafting_material",
        value: 600
    },

    astral_diamond: {
        id: "astral_diamond",
        name: "Astralny diament",
        rarity: "legendary",
        type: "crafting_material",
        value: 750
    },

    titan_core: {
        id: "titan_core",
        name: "Rdzeń tytana",
        rarity: "legendary",
        type: "crafting_material",
        value: 2000
    },

    // ========================================
    // MATERIAŁY PRZETWORZONE
    // ========================================

    copper_ingot: {
        id: "copper_ingot",
        name: "Sztabka miedzi",
        rarity: "common",
        type: "processed_material",
        value: 18
    },

    tin_ingot: {
        id: "tin_ingot",
        name: "Sztabka cyny",
        rarity: "uncommon",
        type: "processed_material",
        value: 44
    },

    bronze_ingot: {
        id: "bronze_ingot",
        name: "Sztabka brązu",
        rarity: "uncommon",
        type: "processed_material",
        value: 35
    },

    iron_ingot: {
        id: "iron_ingot",
        name: "Sztabka żelaza",
        rarity: "common",
        type: "processed_material",
        value: 35
    },

    upgrade_protection_stone: {
        id: "upgrade_protection_stone",
        name: "Kamień ochronny",
        description:
            "Chroni przedmiot przed spadkiem poziomu ulepszenia po nieudanej próbie. Zużywany tylko wtedy, gdy spadek by nastąpił.",
        rarity: "epic",
        type: "processed_material",
        value: 4000
    },

    steel_ingot: {
        id: "steel_ingot",
        name: "Sztabka stali",
        description:
            "Żelazo hartowane w węglu. Twardszy stop do solidnych zbroi i broni.",
        rarity: "uncommon",
        type: "processed_material",
        value: 75
    },

    silver_ingot: {
        id: "silver_ingot",
        name: "Sztabka srebra",
        rarity: "uncommon",
        type: "processed_material",
        value: 76
    },

    gold_ingot: {
        id: "gold_ingot",
        name: "Sztabka złota",
        rarity: "uncommon",
        type: "processed_material",
        value: 130
    },

    platinum_ingot: {
        id: "platinum_ingot",
        name: "Sztabka platyny",
        rarity: "rare",
        type: "processed_material",
        value: 330
    },

    mithril_ingot: {
        id: "mithril_ingot",
        name: "Sztabka mithrilu",
        rarity: "rare",
        type: "processed_material",
        value: 580
    },

    adamantite_ingot: {
        id: "adamantite_ingot",
        name: "Sztabka adamantytu",
        description:
            "Wyjątkowo wytrzymały stop wykorzystywany w eksperckich ulepszeniach ekwipunku.",
        rarity: "epic",
        type: "processed_material",
        value: 1250
    },

    dragonsteel_ingot: {
        id: "dragonsteel_ingot",
        name: "Sztabka smoczej stali",
        description:
            "Mityczny stop zdolny utrzymać moc mistrzowskiego uzbrojenia.",
        rarity: "legendary",
        type: "processed_material",
        value: 3200
    },

    whetstone: {
        id: "whetstone",
        name: "Kamień szlifierski",
        rarity: "common",
        type: "processed_material",
        value: 12
    },

    obsidian_whetstone: {
        id: "obsidian_whetstone",
        name: "Obsydianowy kamień szlifierski",
        rarity: "rare",
        type: "processed_material",
        value: 50
    },

    titan_whetstone: {
        id: "titan_whetstone",
        name: "Tytanowy kamień szlifierski",
        rarity: "legendary",
        type: "processed_material",
        value: 100
    },

    prismatic_whetstone: {
        id: "prismatic_whetstone",
        name: "Pryzmatyczny kamień szlifierski",
        rarity: "epic",
        type: "processed_material",
        value: 220
    },

    abyssal_whetstone: {
        id: "abyssal_whetstone",
        name: "Otchłaniowy kamień szlifierski",
        rarity: "legendary",
        type: "processed_material",
        value: 450
    },

    deepsea_whetstone: {
        id: "deepsea_whetstone",
        name: "Głębinowy kamień szlifierski",
        rarity: "legendary",
        type: "processed_material",
        value: 750
    },

    weighted_mace_head: {
        id: "weighted_mace_head",
        name: "Obciążona głowica obuchu",
        rarity: "uncommon",
        type: "processed_material",
        value: 60,
        description: "Ciężka głowica wykonana z kamienia golema i metalu. Używana do wytwarzania młotów, maczug i innych broni obuchowych."
    },

    runic_core: {
        id: "runic_core",
        name: "Runiczny rdzeń",
        rarity: "epic",
        type: "processed_material",
        value: 200
    },

    scorching_mace_head: {
        id: "scorching_mace_head",
        name: "Rozżarzona głowica obuchu",
        rarity: "legendary",
        type: "processed_material",
        value: 420,
        description: "Ciężka głowica obuchu nasycona ciepłem kamienia słonecznego i rdzenia magmy. Używana do wytwarzania potężnych młotów, buław i maczug."
    },

    abyss_mace_head: {
        id: "abyss_mace_head",
        name: "Głowica Otchłani",
        rarity: "epic",
        type: "processed_material",
        value: 1800
    },

    deep_mace_head: {
        id: "deep_mace_head",
        name: "Głowica Głębinowa",
        rarity: "epic",
        type: "processed_material",
        value: 2600
    },

    prismatic_mace_head: {
        id: "prismatic_mace_head",
        name: "Pryzmatyczna głowica",
        rarity: "legendary",
        type: "processed_material",
        value: 3800
    },

    simple_crossbow_trigger: {
        id: "simple_crossbow_trigger",
        name: "Prosty mechanizm spustowy",
        icon: "⚙️",
        rarity: "uncommon",
        type: "processed_material",
        value: 75,
        description: "Podstawowy mechanizm używany do wytwarzania pierwszych kusz."
    },

    reinforced_crossbow_mechanism: {
        id: "reinforced_crossbow_mechanism",
        name: "Wzmocniony mechanizm naciągowy",
        icon: "⚙️",
        rarity: "rare",
        type: "processed_material",
        value: 220,
        description: "Solidny mechanizm naciągowy wzmacniający siłę strzału kuszy."
    },

    crossbow_tension_mechanism: {
        id: "crossbow_tension_mechanism",
        name: "Mechanizm naciągowy kuszy",
        icon: "⚙️",
        rarity: "epic",
        type: "processed_material",
        value: 520,
        description: "Zaawansowany mechanizm naciągowy używany do wytwarzania najlepszych kusz."
    },

    abyss_echo_crossbow_mechanism: {
        id: "abyss_echo_crossbow_mechanism",
        name: "Mechanizm Echa Otchłani",
        description:
            "Mechanizm naciągowo-spustowy nasączony energią Otchłani.",
        rarity: "epic",
        type: "processed_material",
        value: 650
    },

    leviathan_pressure_crossbow_mechanism: {
        id: "leviathan_pressure_crossbow_mechanism",
        name: "Mechanizm Ciśnieniowy Lewiatana",
        description:
            "Wzmocniony mechanizm wykorzystujący ogromne ciśnienie głębin.",
        rarity: "legendary",
        type: "processed_material",
        value: 1100
    },

    prismatic_spectral_crossbow_mechanism: {
        id: "prismatic_spectral_crossbow_mechanism",
        name: "Pryzmatyczny Mechanizm Widmowy",
        description:
            "Precyzyjny mechanizm skupiający pryzmatyczną energię podczas wystrzału.",
        rarity: "legendary",
        type: "processed_material",
        value: 1800
    },


    tanned_sheep_leather: {
        id: "tanned_sheep_leather",
        name: "Garbowana skóra owcza",
        rarity: "common",
        type: "processed_material",
        value: 10
    },

    tanned_wolf_leather: {
        id: "tanned_wolf_leather",
        name: "Garbowana wilcza skóra",
        rarity: "uncommon",
        type: "processed_material",
        value: 16
    },

    tanned_ice_wolf_leather: {
        id: "tanned_ice_wolf_leather",
        name: "Garbowana skóra lodowego wilka",
        rarity: "epic",
        type: "processed_material",
        value: 150
    },

    tanned_lava_hound_leather: {
        id: "tanned_lava_hound_leather",
        name: "Garbowana skóra ogara lawy",
        rarity: "legendary",
        type: "processed_material",
        value: 240
    },

    wool_cloth: {
        id: "wool_cloth",
        name: "Tkanina wełniana",
        rarity: "common",
        type: "processed_material",
        value: 8
    },

    chitin_plate: {
        id: "chitin_plate",
        name: "Płyta chitynowa",
        rarity: "uncommon",
        type: "processed_material",
        value: 9
    },

    ancient_chitin_plate: {
        id: "ancient_chitin_plate",
        name: "Pradawna płyta chitynowa",
        rarity: "rare",
        type: "processed_material",
        value: 75
    },
    void_plate: {
        id: "void_plate",
        name: "Płyta z materii pustki",
        rarity: "epic",
        type: "processed_material",
        value: 1900
    },

    deep_scale_plate: {
        id: "deep_scale_plate",
        name: "Płyta z łusek głębinowców",
        rarity: "epic",
        type: "processed_material",
        value: 2800
    },

    prismatic_plate: {
        id: "prismatic_plate",
        name: "Pryzmatyczna płyta",
        rarity: "legendary",
        type: "processed_material",
        value: 3500
    },

    dimensional_bowstring: {
        id: "dimensional_bowstring",
        name: "Struna Rozdartego Wymiaru",
        rarity: "epic",
        type: "processed_material",
        value: 1700
    },

    deep_bowstring: {
        id: "deep_bowstring",
        name: "Śpiewająca Cięciwa Głębin",
        rarity: "epic",
        type: "processed_material",
        value: 2500
    },

    prismatic_bowstring: {
        id: "prismatic_bowstring",
        name: "Nić Pryzmatycznego Światła",
        rarity: "legendary",
        type: "processed_material",
        value: 3700
    },

    // ========================================
    // ZIELARSTWO — LEŚNA POLANA
    // ========================================

    mint_leaf: {
        id: "mint_leaf",
        name: "Liść mięty",
        rarity: "common",
        type: "herb",
        value: 3
    },

    chamomile: {
        id: "chamomile",
        name: "Rumianek",
        rarity: "common",
        type: "herb",
        value: 4
    },

    nettle: {
        id: "nettle",
        name: "Pokrzywa",
        rarity: "common",
        type: "herb",
        value: 4
    },

    blood_flower: {
        id: "blood_flower",
        name: "Krwawy kwiat",
        rarity: "rare",
        type: "herb",
        value: 15
    },

    silver_leaf: {
        id: "silver_leaf",
        name: "Srebrny liść",
        rarity: "rare",
        type: "herb",
        value: 18
    },

    nymph_tear: {
        id: "nymph_tear",
        name: "Łza leśnej nimfy",
        rarity: "epic",
        type: "herb",
        value: 60
    },

    // ========================================
    // ZIELARSTWO — WILGOTNE MOKRADŁA
    // ========================================

    swamp_moss: {
        id: "swamp_moss",
        name: "Bagienny mech",
        rarity: "common",
        type: "herb",
        value: 6
    },

    red_mushroom: {
        id: "red_mushroom",
        name: "Czerwony grzyb",
        rarity: "common",
        type: "herb",
        value: 7
    },

    calamus_root: {
        id: "calamus_root",
        name: "Korzeń tataraku",
        rarity: "common",
        type: "herb",
        value: 8
    },

    poison_cap: {
        id: "poison_cap",
        name: "Trujący kapelusz",
        rarity: "rare",
        type: "herb",
        value: 24
    },

    marsh_flower: {
        id: "marsh_flower",
        name: "Kwiat moczarów",
        rarity: "rare",
        type: "herb",
        value: 28
    },

    swamp_heart: {
        id: "swamp_heart",
        name: "Serce bagna",
        rarity: "epic",
        type: "herb",
        value: 90
    },

    // ========================================
    // ZIELARSTWO — GÓRSKIE ZBOCZE
    // ========================================

    mountain_sage: {
        id: "mountain_sage",
        name: "Górska szałwia",
        rarity: "common",
        type: "herb",
        value: 10
    },

    frostbloom: {
        id: "frostbloom",
        name: "Mróznik",
        rarity: "common",
        type: "herb",
        value: 11
    },

    stone_root: {
        id: "stone_root",
        name: "Kamienny korzeń",
        rarity: "common",
        type: "herb",
        value: 12
    },

    blue_saffron: {
        id: "blue_saffron",
        name: "Błękitny szafran",
        rarity: "rare",
        type: "herb",
        value: 35
    },

    wind_flower: {
        id: "wind_flower",
        name: "Kwiat wichru",
        rarity: "rare",
        type: "herb",
        value: 40
    },

    crystal_orchid: {
        id: "crystal_orchid",
        name: "Kryształowa orchidea",
        rarity: "epic",
        type: "herb",
        value: 130
    },

    // ========================================
    // ZIELARSTWO — PRADAWNY GAJ
    // ========================================

    ancient_bark: {
        id: "ancient_bark",
        name: "Starożytna kora",
        rarity: "common",
        type: "herb",
        value: 15
    },

    glowing_moss: {
        id: "glowing_moss",
        name: "Świetlisty mech",
        rarity: "common",
        type: "herb",
        value: 17
    },

    moon_leaf: {
        id: "moon_leaf",
        name: "Liść księżycowy",
        rarity: "common",
        type: "herb",
        value: 18
    },

    star_flower: {
        id: "star_flower",
        name: "Gwiezdny kwiat",
        rarity: "rare",
        type: "herb",
        value: 50
    },

    mandrake_root: {
        id: "mandrake_root",
        name: "Korzeń mandragory",
        rarity: "rare",
        type: "herb",
        value: 55
    },

    ancient_tree_seed: {
        id: "ancient_tree_seed",
        name: "Nasiono pradawnego drzewa",
        rarity: "epic",
        type: "herb",
        value: 175
    },

    // ========================================
    // ZIELARSTWO — SKAŻONE PUSTKOWIE
    // ========================================

    corrupted_thorn: {
        id: "corrupted_thorn",
        name: "Skażony cierń",
        rarity: "common",
        type: "herb",
        value: 22
    },

    ash_flower: {
        id: "ash_flower",
        name: "Popielny kwiat",
        rarity: "common",
        type: "herb",
        value: 24
    },

    toxic_root: {
        id: "toxic_root",
        name: "Toksyczny korzeń",
        rarity: "common",
        type: "herb",
        value: 26
    },

    shadow_fern: {
        id: "shadow_fern",
        name: "Cień paproci",
        rarity: "rare",
        type: "herb",
        value: 70
    },

    void_spore: {
        id: "void_spore",
        name: "Zarodnik pustki",
        rarity: "rare",
        type: "herb",
        value: 80
    },

    corruption_essence: {
        id: "corruption_essence",
        name: "Esencja spaczenia",
        rarity: "epic",
        type: "herb",
        value: 250
    },

    // ========================================
    // ZIELARSTWO — OGRÓD ZMIERZCHU
    // ========================================

    dusk_leaf: {
        id: "dusk_leaf",
        name: "Liść zmierzchu",
        rarity: "uncommon",
        type: "herb",
        value: 38
    },

    dream_moss: {
        id: "dream_moss",
        name: "Senny mech",
        rarity: "uncommon",
        type: "herb",
        value: 42
    },

    silvervine: {
        id: "silvervine",
        name: "Srebrne pnącze",
        rarity: "rare",
        type: "herb",
        value: 46
    },

    spirit_bloom: {
        id: "spirit_bloom",
        name: "Kwiat ducha",
        rarity: "rare",
        type: "herb",
        value: 120
    },

    witch_root: {
        id: "witch_root",
        name: "Korzeń wiedźmy",
        rarity: "epic",
        type: "herb",
        value: 140
    },

    lunar_essence: {
        id: "lunar_essence",
        name: "Esencja księżyca",
        rarity: "legendary",
        type: "herb",
        value: 450
    },

    // ========================================
    // ZIELARSTWO — ETERYCZNE SANKTUARIUM
    // ========================================

    aether_petals: {
        id: "aether_petals",
        name: "Eteryczne płatki",
        rarity: "rare",
        type: "herb",
        value: 65
    },

    phoenix_herb: {
        id: "phoenix_herb",
        name: "Ziele feniksa",
        rarity: "rare",
        type: "herb",
        value: 72
    },

    worldroot_sprout: {
        id: "worldroot_sprout",
        name: "Pęd korzenia świata",
        rarity: "epic",
        type: "herb",
        value: 80
    },

    celestial_lotus: {
        id: "celestial_lotus",
        name: "Niebiański lotos",
        rarity: "epic",
        type: "herb",
        value: 220
    },

    time_bloom: {
        id: "time_bloom",
        name: "Kwiat czasu",
        rarity: "legendary",
        type: "herb",
        value: 260
    },

    life_essence: {
        id: "life_essence",
        name: "Esencja życia",
        rarity: "legendary",
        type: "herb",
        value: 850
    },

    // ========================================
    // ALCHEMIA — MIKSTURY
    // ========================================

    mining_speed_potion: {
        id: "mining_speed_potion",
        name: "Mikstura górnika",

        description:
            "Zwiększa szybkość kopania o 10% przez 5 minut.",

        rarity: "uncommon",
        type: "potion",

        potionEffectId: "mining_speed",
        effectValue: 10,
        durationSeconds: 300,

        value: 45
    },

    fishing_speed_potion: {
        id: "fishing_speed_potion",
        name: "Mikstura rybaka",

        description:
            "Zwiększa szybkość łowienia o 15% przez 5 minut.",

        rarity: "uncommon",
        type: "potion",

        potionEffectId: "fishing_speed",
        effectValue: 15,
        durationSeconds: 300,

        value: 60
    },

    crafting_speed_potion: {
        id: "crafting_speed_potion",
        name: "Mikstura rzemieślnika",

        description:
            "Skraca czas wytwarzania przedmiotów o 15% przez 5 minut.",

        rarity: "uncommon",
        type: "potion",

        potionEffectId: "crafting_speed",
        effectValue: 15,
        durationSeconds: 300,

        value: 90
    },

    alchemy_speed_potion: {
        id: "alchemy_speed_potion",
        name: "Mikstura alchemika",

        description:
            "Zwiększa szybkość warzenia mikstur o 15% przez 5 minut.",

        rarity: "uncommon",
        type: "potion",

        potionEffectId: "alchemy_speed",
        effectValue: 15,
        durationSeconds: 300,

        value: 90
    },

    cooking_exp_potion: {
        id: "cooking_exp_potion",
        name: "Mikstura smakosza",

        description:
            "Zwiększa zdobywane doświadczenie gotowania o 25% przez 5 minut.",

        rarity: "uncommon",
        type: "potion",

        potionEffectId: "cooking_exp",
        effectValue: 25,
        durationSeconds: 300,

        value: 80
    },

    crit_chance_potion: {
        id: "crit_chance_potion",
        name: "Mikstura sokolego oka",

        description:
            "Zwiększa szansę na trafienie krytyczne o 8% przez 5 minut.",

        rarity: "rare",
        type: "potion",

        potionEffectId: "crit_chance",
        effectValue: 8,
        durationSeconds: 300,

        value: 110
    },

    attack_speed_potion: {
        id: "attack_speed_potion",
        name: "Mikstura furii",

        description:
            "Zwiększa szybkość ataku o 10% przez 5 minut.",

        rarity: "rare",
        type: "potion",

        potionEffectId: "attack_speed",
        effectValue: 10,
        durationSeconds: 300,

        value: 110
    },

    small_health_potion: {
        id: "small_health_potion",
        name: "Mała mikstura zdrowia",

        description:
            "Natychmiast przywraca 5% maksymalnego zdrowia.",

        rarity: "uncommon",
        type: "potion",

        potionEffectId:
            "instant_healing",

        effectValue: 5,
        healingPercent: 5,

        /*
         * Zero oznacza, że mikstura
         * działa natychmiast.
         */
        durationSeconds: 0,

        value: 55
    },
    health_potion: {
        id: "health_potion",
        name: "Mikstura zdrowia",

        description:
            "Natychmiast przywraca 15% maksymalnego zdrowia.",

        rarity: "rare",
        type: "potion",

        potionEffectId:
            "instant_healing",

        effectValue: 15,
        healingPercent: 15,

        durationSeconds: 0,

        value: 120
    },

    large_health_potion: {
        id: "large_health_potion",
        name: "Duża mikstura zdrowia",

        description:
            "Natychmiast przywraca 20% maksymalnego zdrowia.",

        rarity: "epic",
        type: "potion",

        potionEffectId:
            "instant_healing",

        effectValue: 20,
        healingPercent: 20,

        durationSeconds: 0,

        value: 280
    },

    renewal_elixir: {
        id: "renewal_elixir",
        name: "Eliksir odnowienia",

        description:
            "Natychmiast przywraca 25% maksymalnego zdrowia.",

        rarity: "legendary",
        type: "potion",

        potionEffectId:
            "instant_healing",

        effectValue: 25,
        healingPercent: 25,

        durationSeconds: 0,

        value: 650
    },

    herbalism_speed_potion: {
        id: "herbalism_speed_potion",
        name: "Mikstura zielarza",

        description:
            "Zwiększa szybkość zbierania ziół o 10% przez 5 minut.",

        rarity: "uncommon",
        type: "potion",

        potionEffectId: "herbalism_speed",
        effectValue: 10,
        durationSeconds: 300,

        value: 45
    },

    hunter_potion: {
        id: "hunter_potion",
        name: "Mikstura łowcy",

        description:
            "Zwiększa szansę na zdobycie łupu o 7% przez 5 minut.",

        rarity: "rare",
        type: "potion",

        potionEffectId: "hunter_luck",
        effectValue: 7,
        durationSeconds: 300,

        value: 75
    },

    strength_potion: {
        id: "strength_potion",
        name: "Mikstura siły",

        description:
            "Zwiększa obrażenia broni w zwarciu o 10% przez 5 minut.",

        rarity: "rare",
        type: "potion",

        potionEffectId: "melee_weapon_damage",
        effectValue: 10,
        durationSeconds: 300,

        value: 80
    },

    precision_potion: {
        id: "precision_potion",
        name: "Mikstura precyzji",

        description:
            "Zwiększa obrażenia łuków i kusz o 10% przez 5 minut.",

        rarity: "rare",
        type: "potion",

        potionEffectId: "ranged_weapon_damage",
        effectValue: 10,
        durationSeconds: 300,

        value: 80
    },

    arcane_weapon_potion: {
        id: "arcane_weapon_potion",
        name: "Mikstura arkanicznego oręża",

        description:
            "Zwiększa obrażenia zwykłych ataków różdżkami i kosturami o 10% przez 5 minut.",

        rarity: "rare",
        type: "potion",

        potionEffectId: "magic_weapon_damage",
        effectValue: 10,
        durationSeconds: 300,

        value: 85
    },

    magic_power_potion: {
        id: "magic_power_potion",
        name: "Mikstura mocy magicznej",

        description:
            "Zwiększa obrażenia czarów ofensywnych o 10% przez 5 minut.",

        rarity: "rare",
        type: "potion",

        potionEffectId: "spell_damage",
        effectValue: 10,
        durationSeconds: 300,

        value: 90
    },

    protection_potion: {
        id: "protection_potion",
        name: "Mikstura ochrony",

        description:
            "Zwiększa obronę bohatera o 15% przez 5 minut.",

        rarity: "rare",
        type: "potion",

        potionEffectId: "combat_defense",
        effectValue: 15,
        durationSeconds: 300,

        value: 80
    },

    focus_potion: {
        id: "focus_potion",
        name: "Mikstura skupienia",

        description:
            "Zwiększa regenerację many o 35% przez 5 minut.",

        rarity: "rare",
        type: "potion",

        potionEffectId: "mana_regeneration",
        effectValue: 35,
        durationSeconds: 300,

        value: 85
    },

    ancient_protection_elixir: {
        id: "ancient_protection_elixir",
        name: "Eliksir pradawnej ochrony",

        description:
            "Zmniejsza otrzymywane obrażenia o 25% przez 10 minut.",

        rarity: "epic",
        type: "potion",

        potionEffectId: "combat_defense",
        effectValue: 25,
        durationSeconds: 600,

        value: 280
    },

    corrupted_strength_elixir: {
        id:
            "corrupted_strength_elixir",

        name:
            "Eliksir spaczonej siły",

        description:
            "Zwiększa obrażenia broni w zwarciu o 25% przez 10 minut.",

        rarity: "epic",
        type: "potion",

        potionEffectId:
            "melee_weapon_damage",

        effectValue: 25,
        durationSeconds: 600,

        value: 220
    },

    corrupted_precision_elixir: {
        id:
            "corrupted_precision_elixir",

        name:
            "Eliksir spaczonej precyzji",

        description:
            "Zwiększa obrażenia łuków i kusz o 25% przez 10 minut.",

        rarity: "epic",
        type: "potion",

        potionEffectId:
            "ranged_weapon_damage",

        effectValue: 25,
        durationSeconds: 600,

        value: 320
    },

    corrupted_arcane_elixir: {
        id:
            "corrupted_arcane_elixir",

        name:
            "Eliksir spaczonego oręża",

        description:
            "Zwiększa obrażenia różdżek i kosturów o 25% przez 10 minut.",

        rarity: "epic",
        type: "potion",

        potionEffectId:
            "magic_weapon_damage",

        effectValue: 25,
        durationSeconds: 600,

        value: 380
    },

    void_power_elixir: {
        id:
            "void_power_elixir",

        name:
            "Eliksir mocy pustki",

        description:
            "Zwiększa obrażenia czarów ofensywnych o 30% przez 10 minut.",

        rarity: "legendary",
        type: "potion",

        potionEffectId:
            "spell_damage",

        effectValue: 30,
        durationSeconds: 600,

        value: 520
    },

    prismatic_mining_elixir: {
        id: "prismatic_mining_elixir",
        name: "Eliksir pryzmatycznego górnika",
        description:
            "Zwiększa szybkość kopania o 20% przez 15 minut.",
        rarity: "epic",
        type: "potion",
        potionEffectId: "mining_speed",
        effectValue: 20,
        durationSeconds: 900,
        value: 900
    },

    lunar_herbalism_elixir: {
        id: "lunar_herbalism_elixir",
        name: "Eliksir księżycowego zielarza",
        description:
            "Zwiększa szybkość zielarstwa o 20% przez 15 minut.",
        rarity: "epic",
        type: "potion",
        potionEffectId: "herbalism_speed",
        effectValue: 20,
        durationSeconds: 900,
        value: 900
    },

    titan_mining_essence: {
        id: "titan_mining_essence",
        name: "Esencja tytanicznego wydobycia",
        description:
            "Zwiększa szybkość kopania o 35% przez 30 minut.",
        rarity: "legendary",
        type: "potion",
        potionEffectId: "mining_speed",
        effectValue: 35,
        durationSeconds: 1800,
        value: 2800
    },

    aether_herbalism_essence: {
        id: "aether_herbalism_essence",
        name: "Esencja eterycznych zbiorów",
        description:
            "Zwiększa szybkość zielarstwa o 35% przez 30 minut.",
        rarity: "legendary",
        type: "potion",
        potionEffectId: "herbalism_speed",
        effectValue: 35,
        durationSeconds: 1800,
        value: 2800
    },

    // ========================================
    // ŁOWIENIE — RYBY I SKARBY
    // ========================================

    small_carp: {
        id: "small_carp",
        name: "Mały karp",
        description: "Pospolita ryba z leśnego stawu.",
        rarity: "common",
        type: "fish",
        value: 5
    },

    river_perch: {
        id: "river_perch",
        name: "Rzeczny okoń",
        description: "Niewielki, ale żwawy drapieżnik.",
        rarity: "common",
        type: "fish",
        value: 7
    },

    silver_roach: {
        id: "silver_roach",
        name: "Srebrna płoć",
        description: "Jej łuski błyszczą w świetle jak monety.",
        rarity: "uncommon",
        type: "fish",
        value: 11
    },

    golden_trout: {
        id: "golden_trout",
        name: "Złoty pstrąg",
        description: "Rzadki okaz ceniony przez kolekcjonerów.",
        rarity: "rare",
        type: "fish",
        value: 55
    },

    freshwater_pearl: {
        id: "freshwater_pearl",
        name: "Słodkowodna perła",
        description: "Niezwykły skarb wyłowiony z dna stawu.",
        rarity: "epic",
        type: "fishing_treasure",
        value: 180
    },

    blind_cavefish: {
        id: "blind_cavefish",
        name: "Ślepa jaskinianka",
        description: "Blada ryba przystosowana do życia bez światła.",
        rarity: "common",
        type: "fish",
        value: 18
    },

    stone_eel: {
        id: "stone_eel",
        name: "Kamienny węgorz",
        description: "Jego twarda skóra przypomina skałę.",
        rarity: "uncommon",
        type: "fish",
        value: 24
    },

    shadow_tench: {
        id: "shadow_tench",
        name: "Cieniowy lin",
        description: "Niemal znika w ciemnej wodzie.",
        rarity: "uncommon",
        type: "fish",
        value: 31
    },

    crystal_fish: {
        id: "crystal_fish",
        name: "Kryształowa ryba",
        description: "Przezroczysty okaz o kryształowych płetwach.",
        rarity: "rare",
        type: "fish",
        value: 110
    },

    sunken_lockbox: {
        id: "sunken_lockbox",
        name: "Zatopiona kasetka",
        description: "Ciężka skrzynka pokryta jaskiniowym osadem.",
        rarity: "epic",
        type: "fishing_treasure",
        value: 320
    },

    ruins_bream: {
        id: "ruins_bream",
        name: "Leszcz z ruin",
        description: "Ryba żerująca pośród zatopionych murów.",
        rarity: "uncommon",
        type: "fish",
        value: 42
    },

    azure_tuna: {
        id: "azure_tuna",
        name: "Lazurowy tuńczyk",
        description: "Szybka ryba o intensywnie błękitnych łuskach.",
        rarity: "uncommon",
        type: "fish",
        value: 52
    },

    ancient_eel: {
        id: "ancient_eel",
        name: "Pradawny węgorz",
        description: "Stary drapieżnik zamieszkujący głębiny ruin.",
        rarity: "rare",
        type: "fish",
        value: 68
    },

    royal_lionfish: {
        id: "royal_lionfish",
        name: "Królewska skrzydlica",
        description: "Olśniewający i niezwykle rzadki morski okaz.",
        rarity: "epic",
        type: "fish",
        value: 220
    },

    coral_relic: {
        id: "coral_relic",
        name: "Koralowa relikwia",
        description: "Fragment dawnego artefaktu porośnięty koralem.",
        rarity: "legendary",
        type: "fishing_treasure",
        value: 650
    },

    frost_cod: {
        id: "frost_cod",
        name: "Mroźny dorsz",
        description: "Ryba odporna na niemal całkowite zamarznięcie.",
        rarity: "uncommon",
        type: "fish",
        value: 78
    },

    ice_pike: {
        id: "ice_pike",
        name: "Lodowy szczupak",
        description: "Agresywny drapieżnik spod lodowej tafli.",
        rarity: "rare",
        type: "fish",
        value: 94
    },

    snow_salmon: {
        id: "snow_salmon",
        name: "Śnieżny łosoś",
        description: "Jego białe łuski zlewają się ze śniegiem.",
        rarity: "rare",
        type: "fish",
        value: 118
    },

    crystal_sturgeon: {
        id: "crystal_sturgeon",
        name: "Kryształowy jesiotr",
        description: "Ogromna ryba z pancerzem przypominającym lód.",
        rarity: "epic",
        type: "fish",
        value: 360
    },

    frostbound_chest: {
        id: "frostbound_chest",
        name: "Skrzynia skuta lodem",
        description: "Stara skrzynia zamknięta w wiecznym lodzie.",
        rarity: "legendary",
        type: "fishing_treasure",
        value: 950
    },

    emberfish: {
        id: "emberfish",
        name: "Żarłuska",
        description: "Gorąca w dotyku ryba o świecących łuskach.",
        rarity: "rare",
        type: "fish",
        value: 145
    },

    lava_eel: {
        id: "lava_eel",
        name: "Lawowy węgorz",
        description: "W jego żyłach zdaje się płynąć magma.",
        rarity: "rare",
        type: "fish",
        value: 175
    },

    magma_ray: {
        id: "magma_ray",
        name: "Magmowa płaszczka",
        description: "Unosi się w gorącej wodzie niczym płomień.",
        rarity: "epic",
        type: "fish",
        value: 215
    },

    phoenix_koi: {
        id: "phoenix_koi",
        name: "Koi feniksa",
        description: "Legendarny okaz, który podobno odradza się z popiołu.",
        rarity: "legendary",
        type: "fish",
        value: 680
    },

    volcanic_cache: {
        id: "volcanic_cache",
        name: "Wulkaniczny skarbiec",
        description: "Zapieczętowany pojemnik wyrzucony przez magmę.",
        rarity: "legendary",
        type: "fishing_treasure",
        value: 1600
    },

    // ========================================
    // GOTOWANIE — POTRAWY Z RYB I ZIÓŁ
    // ========================================

    mint_carp_broth: {
        id: "mint_carp_broth",
        name: "Karp w miętowym wywarze",
        description:
            "Zwiększa maksymalne HP o 8% i regeneruje 1% HP co 5 sekund przez 15 minut. Aktywna może być tylko jedna potrawa.",
        rarity: "common",
        type: "food",
        foodEffectName: "Miętowa żywotność",
        foodEffectDescription:
            "+8% maksymalnego HP oraz regeneracja 1% HP co 5 sekund",
        foodIcon: "🍲",
        durationSeconds: 900,
        foodBonuses: {
            maxHpPercent: 8,

            healthRegenerationPercentPerTick:
                1
        },
        value: 30
    },

    cave_eel_stew: {
        id: "cave_eel_stew",
        name: "Gulasz z kamiennego węgorza",
        description:
            "Zwiększa pancerz o 15% i regeneruje 1,25% HP co 5 sekund przez 15 minut. Aktywna może być tylko jedna potrawa.",
        rarity: "uncommon",
        type: "food",
        foodEffectName: "Kamienna skóra",
        foodEffectDescription:
            "+15% pancerza oraz regeneracja 1,25% HP co 5 sekund",
        foodIcon: "🥘",
        durationSeconds: 900,
        foodBonuses: {
            armorPercent: 15,

            healthRegenerationPercentPerTick:
                1.25
        },
        value: 100
    },

    sage_tuna_steak: {
        id: "sage_tuna_steak",
        name: "Stek z lazurowego tuńczyka",
        description:
            "Zwiększa szansę na trafienie krytyczne o 5% i regeneruje 1,5% HP co 5 sekund przez 15 minut.",
        rarity: "rare",
        type: "food",
        foodEffectName: "Wyostrzony instynkt",
        foodEffectDescription:
            "+5% szansy na trafienie krytyczne oraz regeneracja 1,5% HP co 5 sekund",
        foodIcon: "🥩",
        durationSeconds: 900,
        foodBonuses: {
            critChance: 5,

            healthRegenerationPercentPerTick:
                1.5
        },
        value: 220
    },

    frost_salmon_plate: {
        id: "frost_salmon_plate",
        name: "Wędzony śnieżny łosoś",
        description:
            "Zwiększa szansę na unik o 6% i regeneruje 1,75% HP co 5 sekund przez 15 minut.",
        rarity: "epic",
        type: "food",
        foodEffectName: "Lodowa lekkość",
        foodEffectDescription:
            "+6% szansy na unik oraz regeneracja 1,75% HP co 5 sekund",
        foodIcon: "🍣",
        durationSeconds: 900,
        foodBonuses: {
            dodgeChance: 6,

            healthRegenerationPercentPerTick:
                1.75
        },
        value: 420
    },

    phoenix_koi_feast: {
        id: "phoenix_koi_feast",
        name: "Uczta z koi feniksa",
        description:
            "Zwiększa maksymalne HP o 12%, trafienie krytyczne o 6%, unik o 5% i regeneruje 2% HP co 5 sekund przez 20 minut.",
        rarity: "legendary",
        type: "food",
        foodEffectName: "Żar feniksa",
        foodEffectDescription:
            "+12% maksymalnego HP, +6% trafienia krytycznego, +5% uniku oraz regeneracja 2% HP co 5 sekund",
        foodIcon: "🔥",
        durationSeconds: 1200,
        foodBonuses: {
            maxHpPercent: 12,
            critChance: 6,
            dodgeChance: 5,

            healthRegenerationPercentPerTick:
                2
        },
        value: 1500
    },

    twilight_cod_plate: {
        id: "twilight_cod_plate",
        name: "Mroźny dorsz o zmierzchu",
        description:
            "Zwiększa maksymalne HP o 18%, pancerz o 20%, trafienie krytyczne o 8%, unik o 7% i regeneruje 2,5% HP co 5 sekund przez 30 minut.",
        rarity: "epic",
        type: "food",
        foodEffectName: "Zmierzchowy hart",
        foodEffectDescription:
            "+18% maks. HP, +20% pancerza, +8% trafienia krytycznego, +7% uniku oraz regeneracja 2,5% HP co 5 sekund",
        foodIcon: "🌙",
        durationSeconds: 1500,
        foodBonuses: {
            maxHpPercent: 18,
            armorPercent: 20,
            critChance: 8,
            dodgeChance: 7,

            healthRegenerationPercentPerTick:
                2.5
        },
        value: 2200
    },

    aether_magma_feast: {
        id: "aether_magma_feast",
        name: "Eteryczna uczta z magmowej płaszczki",
        description:
            "Zwiększa maksymalne HP o 18%, pancerz o 20%, trafienie krytyczne o 8% i unik o 7% przez 30 minut.",
        rarity: "legendary",
        type: "food",
        foodEffectName: "Eteryczna pełnia",
        foodEffectDescription:
            "+18% maks. HP, +20% pancerza, +8% trafienia krytycznego i +7% uniku",
        foodIcon: "✨",
        durationSeconds: 1800,
        foodBonuses: {
            maxHpPercent: 18,
            armorPercent: 20,
            critChance: 8,
            dodgeChance: 7
        },
        value: 5000
    },

    // ========================================
    // NARZĘDZIA PROFESJI — 5 RANG
    // ========================================

    ...professionToolItems,

    worm_bait: {
        id: "worm_bait",
        name: "Pęk robaków",
        description:
            "Prosta przynęta zwiększająca szansę na rzadką rybę.",
        rarity: "common",
        type: "fishing_bait",
        value: 2
    },

    royal_grub: {
        id: "royal_grub",
        name: "Królewska larwa",
        description:
            "Pożywna przynęta przyciągająca wyjątkowo duże okazy.",
        rarity: "uncommon",
        type: "fishing_bait",
        value: 8
    },

    magnetic_lure: {
        id: "magnetic_lure",
        name: "Magnetyczna błystka",
        description:
            "Jednorazowa błystka ułatwiająca wyławianie zatopionych skarbów.",
        rarity: "rare",
        type: "fishing_bait",
        value: 20
    },
    
      // PIERŚCIENIE

    simple_ring: {
        id: "simple_ring",
        name: "Prosty pierścień",
        rarity: "common",
        type: "ring",
        requiredLevel: 1,
        luck: 1,
        value: 60
    },

    mana_ring: {
        id: "mana_ring",
        name: "Pierścień many",
        rarity: "common",
        type: "ring",
        requiredLevel: 1,
        intelligence: 2,
        value: 90
    },

    lucky_ring: {
        id: "lucky_ring",
        name: "Pierścień szczęścia",
        rarity: "common",
        type: "ring",
        requiredLevel: 10,
        luck: 3,
        dexterity: 1,

        value: 180
    },

    iron_ring: {
        id: "iron_ring",
        name: "Żelazny pierścień",
        rarity: "common",
        type: "ring",
        requiredLevel: 20,
        strength: 1,
        endurance: 1,
        luck: 1,
        value: 220
    },

    steel_ring: {
        id: "steel_ring",
        name: "Stalowy pierścień",
        rarity: "common",
        type: "ring",
        requiredLevel: 35,
        strength: 2,
        endurance: 2,
        luck: 2,
        value: 850
    },

    knight_ring: {
        id: "knight_ring",
        name: "Rycerski pierścień",
        rarity: "common",
        type: "ring",
        requiredLevel: 50,
        strength: 4,
        endurance: 4,
        dexterity: 2,
        luck: 3,
        value: 3600
    },

    magic_ring: {
        id: "magic_ring",
        name: "Magiczny pierścień",
        rarity: "common",
        type: "ring",
        requiredLevel: 75,
        strength: 6,
        endurance: 6,
        dexterity: 4,
        luck: 5,
        value: 15000
    },

    master_ring: {
        id: "master_ring",
        name: "Mistrzowski pierścień",
        rarity: "common",
        type: "ring",
        requiredLevel: 100,
        strength: 8,
        endurance: 8,
        dexterity: 5,
        luck: 6,
        value: 15000
    },




    kobold_ring: {
        id: "kobold_ring",
        name: "Pierścień kobolda",
        rarity: "rare",
        type: "ring",
        requiredLevel: 10,
        strength: 2,
        dexterity: 2,
        luck: 2,

        value: 520
    },


    guardian_ring: {
        id: "guardian_ring",
        name: "Pierścień strażnika",
        rarity: "rare",
        type: "ring",
        requiredLevel: 20,
        strength: 3,
        endurance: 3,
        luck: 3,

        value: 1700
    },


    steel_guardian_ring: {
        id: "steel_guardian_ring",
        name: "Pierścień stalowego strażnika",
        rarity: "common",
        type: "ring",
        requiredLevel: 25,
        strength: 3,
        endurance: 3,
        dexterity: 1,
        luck: 2,
        value: 2200
    },

    elite_guardian_ring: {
        id: "elite_guardian_ring",
        name: "Pierścień elitarnego strażnika",
        rarity: "rare",
        type: "ring",
        requiredLevel: 30,
        strength: 8,
        dexterity: 6,
        endurance: 4,
        value: 5200
    },


    commander_ring: {
        id: "commander_ring",
        name: "Pierścień dowódcy",
        rarity: "epic",
        type: "ring",
        requiredLevel: 40,
        strength: 6,
        endurance: 6,
        dexterity: 4,
        luck: 6,

        value: 7800
    },


    dragon_ring: {
        id: "dragon_ring",
        name: "Smoczy pierścień",
        rarity: "legendary",
        type: "ring",
        requiredLevel: 50,
        strength: 13,
        endurance: 13,
        dexterity: 9,
        luck: 12,

        value: 31000
    },

    // AMULETY

    simple_amulet: {
        id: "simple_amulet",
        name: "Prosty amulet",
        rarity: "common",
        type: "amulet",
        requiredLevel: 1,
        intelligence: 1,
        luck: 1,
        value: 70
    },

    lucky_amulet: {
        id: "lucky_amulet",
        name: "Amulet szczęścia",
        rarity: "common",
        type: "amulet",
        requiredLevel: 10,
        intelligence: 1,
        luck: 1,
        value: 70
    },

    iron_amulet: {
        id: "iron_amulet",
        name: "Żelazny amulet",
        rarity: "common",
        type: "amulet",
        requiredLevel: 20,
        intelligence: 2,
        endurance: 1,
        luck: 1,
        value: 240
    },



    steel_amulet: {
        id: "steel_amulet",
        name: "Stalowy amulet",
        rarity: "common",
        type: "amulet",
        requiredLevel: 35,
        intelligence: 4,
        endurance: 2,
        luck: 2,
        value: 900
    },

    knight_amulet: {
        id: "knight_amulet",
        name: "Rycerski amulet",
        rarity: "common",
        type: "amulet",
        requiredLevel: 50,
        intelligence: 8,
        endurance: 4,
        strength: 2,
        luck: 3,
        value: 3800
    },

    magic_amulet: {
        id: "magic_amulet",
        name: "Magiczny amulet",
        rarity: "common",
        type: "amulet",
        requiredLevel: 75,
        intelligence: 13,
        endurance: 6,
        strength: 4,
        luck: 5,
        value: 15500
    },

    master_amulet: {
        id: "master_amulet",
        name: "Mistrzowski amulet",
        rarity: "common",
        type: "amulet",
        requiredLevel: 100,
        intelligence: 18,
        endurance: 8,
        strength: 5,
        luck: 6,
        value: 15500
    },

    mana_amulet: {
        id: "mana_amulet",
        name: "Amulet many",
        rarity: "uncommon",
        type: "amulet",
        requiredLevel: 1,
        intelligence: 3,
        luck: 1,
        value: 190
    },



    kobold_amulet: {
        id: "kobold_amulet",
        name: "Amulet kobolda",
        rarity: "rare",
        type: "amulet",
        requiredLevel: 10,
        intelligence: 4,
        dexterity: 1,
        luck: 2,
        value: 560
    },



    guardian_amulet: {
        id: "guardian_amulet",
        name: "Amulet strażnika",
        rarity: "rare",
        type: "amulet",
        requiredLevel: 20,
        intelligence: 6,
        endurance: 3,
        luck: 3,
        value: 1800
    },

    steel_guardian_amulet: {
        id: "steel_guardian_amulet",
        name: "Amulet stalowego strażnika",
        rarity: "common",
        type: "amulet",
        requiredLevel: 25,
        intelligence: 6,
        endurance: 3,
        luck: 2,
        value: 2000
    },

    elite_guardian_amulet: {
        id: "elite_guardian_amulet",
        name: "Amulet elitarnego strażnika",
        rarity: "rare",
        type: "amulet",
        requiredLevel: 30,
        intelligence: 9,
        endurance: 6,
        luck: 3,
        value: 4200
    },



    commander_amulet: {
        id: "commander_amulet",
        name: "Amulet dowódcy",
        rarity: "epic",
        type: "amulet",
        requiredLevel: 40,
        intelligence: 12,
        endurance: 6,
        strength: 4,
        luck: 6,
        value: 8200
    },



    dragon_amulet: {
        id: "dragon_amulet",
        name: "Smoczy amulet",
        rarity: "legendary",
        type: "amulet",
        requiredLevel: 50,
        intelligence: 28,
        endurance: 12,
        strength: 8,
        luck: 12,
        value: 33000
    },

    // TALIZMANY

    simple_talisman: {
        id: "simple_talisman",
        name: "Prosty talizman",
        rarity: "common",
        type: "talisman",
        requiredLevel: 1,
        luck: 2,
        value: 80
    },
    lucky_talisman: {
        id: "lucky_talisman",
        name: "Talizman szczęścia",
        rarity: "common",
        type: "talisman",
        requiredLevel: 10,
        luck: 2,
        value: 80
    },

    iron_talisman: {
        id: "iron_talisman",
        name: "Żelazny talizman",
        rarity: "common",
        type: "talisman",
        requiredLevel: 20,
        luck: 2,
        endurance: 2,
        value: 280
    },

    steel_talisman: {
        id: "steel_talisman",
        name: "Stalowy talizman",
        rarity: "common",
        type: "talisman",
        requiredLevel: 35,
        luck: 4,
        endurance: 3,
        value: 1000
    },

    knight_talisman: {
        id: "knight_talisman",
        name: "Rycerski talizman",
        rarity: "common",
        type: "talisman",
        requiredLevel: 50,
        luck: 6,
        strength: 3,
        endurance: 4,
        intelligence: 3,
        value: 4200
    },

    magic_talisman: {
        id: "magic_talisman",
        name: "Magiczny talizman",
        rarity: "common",
        type: "talisman",
        requiredLevel: 75,
        luck: 8,
        strength: 5,
        dexterity: 5,
        intelligence: 6,
        value: 17000
    },

    master_talisman: {
        id: "master_talisman",
        name: "Mistrzowski talizman",
        rarity: "common",
        type: "talisman",
        requiredLevel: 100,
        luck: 10,
        strength: 6,
        dexterity: 6,
        intelligence: 8,
        value: 17000
    },

    nature_talisman: {
        id: "nature_talisman",
        name: "Talizman natury",
        rarity: "uncommon",
        type: "talisman",
        requiredLevel: 1,
        luck: 4,
        intelligence: 1,
        value: 220
    },

    kobold_talisman: {
        id: "kobold_talisman",
        name: "Talizman kobolda",
        rarity: "rare",
        type: "talisman",
        requiredLevel: 10,
        luck: 4,
        dexterity: 2,
        intelligence: 2,
        value: 650
    },


    guardian_talisman: {
        id: "guardian_talisman",
        name: "Talizman strażnika",
        rarity: "rare",
        type: "talisman",
        requiredLevel: 20,
        luck: 6,
        endurance: 4,
        intelligence: 3,
        value: 2000
    },

    steel_guardian_talisman: {
        id: "steel_guardian_talisman",
        name: "Talizman stalowego strażnika",
        rarity: "common",
        type: "talisman",
        requiredLevel: 25,
        luck: 8,
        endurance: 4,
        intelligence: 3,
        value: 2100
    },

    elite_guardian_talisman: {
        id: "elite_guardian_talisman",
        name: "Talizman elitarnego strażnika",
        rarity: "rare",
        type: "talisman",
        requiredLevel: 30,
        luck: 12,
        endurance: 6,
        intelligence: 6,
        value: 4400
    },

    commander_talisman: {
        id: "commander_talisman",
        name: "Talizman dowódcy",
        rarity: "epic",
        type: "talisman",
        requiredLevel: 40,
        luck: 10,
        strength: 5,
        dexterity: 5,
        intelligence: 5,
        value: 9000
    },

    dragon_talisman: {
        id: "dragon_talisman",
        name: "Smoczy talizman",
        rarity: "legendary",
        type: "talisman",
        requiredLevel: 50,
        luck: 20,
        strength: 10,
        dexterity: 10,
        intelligence: 14,
        endurance: 8,
        value: 36000
    },

    // === Wytwarzanie: poziomy 65–100 ===
    voidforged_sword: {
        id: "voidforged_sword",
        name: "Otchłanny miecz",
        rarity: "legendary",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 65,
        damage: 180,
        value: 5600,
    },
    voidforged_mace: {
        id: "voidforged_mace",
        name: "Otchłanny młot",
        rarity: "legendary",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 65,
        damage: 180,
        value: 5600,
    },
    voidforged_bow: {
        id: "voidforged_bow",
        name: "Otchłanny łuk",
        rarity: "legendary",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 65,
        damage: 180,
        value: 5600,
    },
    voidforged_crossbow: {
        id: "voidforged_crossbow",
        name: "Otchłanna kusza",
        rarity: "legendary",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 65,
        damage: 180,
        value: 5600,
    },
    voidforged_staff: {
        id: "voidforged_staff",
        name: "Otchłanny kostur",
        rarity: "legendary",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 65,
        damage: 180,
        value: 5600,
    },
    voidforged_wand: {
        id: "voidforged_wand",
        name: "Otchłanna różdżka",
        rarity: "legendary",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 65,
        damage: 180,
        value: 5600,
    },
    voidforged_armor: {
        id: "voidforged_armor",
        name: "Otchłanny pancerz",
        rarity: "legendary",
        type: "armor",
        requiredLevel: 65,
        armor: 8,
        value: 7600,
    },
    voidforged_helmet: {
        id: "voidforged_helmet",
        name: "Otchłanny hełm",
        rarity: "legendary",
        type: "helmet",
        requiredLevel: 65,
        armor: 8,
        value: 7600,
    },
    voidforged_pants: {
        id: "voidforged_pants",
        name: "Otchłanne spodnie",
        rarity: "legendary",
        type: "pants",
        requiredLevel: 65,
        armor: 8,
        value: 7600,
    },
    voidforged_shield: {
        id: "voidforged_shield",
        name: "Otchłanna tarcza",
        rarity: "legendary",
        type: "shield",
        requiredLevel: 65,
        armor: 8,
        value: 7600,
    },
    voidforged_boots: {
        id: "voidforged_boots",
        name: "Otchłanne buty",
        rarity: "legendary",
        type: "boots",
        requiredLevel: 65,
        armor: 8,
        value: 7600,
    },
    voidforged_gloves: {
        id: "voidforged_gloves",
        name: "Otchłanne rękawice",
        rarity: "legendary",
        type: "gloves",
        requiredLevel: 65,
        armor: 8,
        value: 7600,
    },
    voidforged_amulet: {
        id: "voidforged_amulet",
        name: "Otchłanny amulet",
        rarity: "legendary",
        type: "amulet",
        requiredLevel: 65,
        intelligence: 33,
        endurance: 14,
        strength: 9,
        luck: 14,
        value: 40000
    },
    voidforged_ring: {
        id: "voidforged_ring",
        name: "Otchłanny pierścień",
        rarity: "legendary",
        type: "ring",
        requiredLevel: 65,
        strength: 15,
        endurance: 15,
        dexterity: 11,
        luck: 14,
        value: 40000
    },
    voidforged_talisman: {
        id: "voidforged_talisman",
        name: "Otchłanny talizman",
        rarity: "legendary",
        type: "talisman",
        requiredLevel: 65,
        luck: 24,
        strength: 12,
        dexterity: 12,
        intelligence: 17,
        endurance: 9,
        value: 44000
    },
    riftwoven_sword: {
        id: "riftwoven_sword",
        name: "Wymiarowy miecz",
        rarity: "legendary",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 72,
        damage: 180,
        value: 6700,
    },
    riftwoven_mace: {
        id: "riftwoven_mace",
        name: "Wymiarowy młot",
        rarity: "legendary",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 72,
        damage: 180,
        value: 6700,
    },
    riftwoven_bow: {
        id: "riftwoven_bow",
        name: "Wymiarowy łuk",
        rarity: "legendary",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 72,
        damage: 180,
        value: 6700,
    },
    riftwoven_crossbow: {
        id: "riftwoven_crossbow",
        name: "Wymiarowa kusza",
        rarity: "legendary",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 72,
        damage: 180,
        value: 6700,
    },
    riftwoven_staff: {
        id: "riftwoven_staff",
        name: "Wymiarowy kostur",
        rarity: "legendary",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 72,
        damage: 180,
        value: 6700,
    },
    riftwoven_wand: {
        id: "riftwoven_wand",
        name: "Wymiarowa różdżka",
        rarity: "legendary",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 72,
        damage: 180,
        value: 6700,
    },
    riftwoven_armor: {
        id: "riftwoven_armor",
        name: "Wymiarowy pancerz",
        rarity: "legendary",
        type: "armor",
        requiredLevel: 72,
        armor: 8,
        value: 8600,
    },
    riftwoven_helmet: {
        id: "riftwoven_helmet",
        name: "Wymiarowy hełm",
        rarity: "legendary",
        type: "helmet",
        requiredLevel: 72,
        armor: 8,
        value: 8600,
    },
    riftwoven_pants: {
        id: "riftwoven_pants",
        name: "Wymiarowe spodnie",
        rarity: "legendary",
        type: "pants",
        requiredLevel: 72,
        armor: 8,
        value: 8600,
    },
    riftwoven_shield: {
        id: "riftwoven_shield",
        name: "Wymiarowa tarcza",
        rarity: "legendary",
        type: "shield",
        requiredLevel: 72,
        armor: 8,
        value: 8600,
    },
    riftwoven_boots: {
        id: "riftwoven_boots",
        name: "Wymiarowe buty",
        rarity: "legendary",
        type: "boots",
        requiredLevel: 72,
        armor: 8,
        value: 8600,
    },
    riftwoven_gloves: {
        id: "riftwoven_gloves",
        name: "Wymiarowe rękawice",
        rarity: "legendary",
        type: "gloves",
        requiredLevel: 72,
        armor: 8,
        value: 8600,
    },
    riftwoven_amulet: {
        id: "riftwoven_amulet",
        name: "Wymiarowy amulet",
        rarity: "legendary",
        type: "amulet",
        requiredLevel: 72,
        intelligence: 35,
        endurance: 15,
        strength: 10,
        luck: 15,
        value: 52000
    },
    riftwoven_ring: {
        id: "riftwoven_ring",
        name: "Wymiarowy pierścień",
        rarity: "legendary",
        type: "ring",
        requiredLevel: 72,
        strength: 16,
        endurance: 16,
        dexterity: 11,
        luck: 15,
        value: 52000
    },
    riftwoven_talisman: {
        id: "riftwoven_talisman",
        name: "Wymiarowy talizman",
        rarity: "legendary",
        type: "talisman",
        requiredLevel: 72,
        luck: 25,
        strength: 13,
        dexterity: 13,
        intelligence: 18,
        endurance: 10,
        value: 57200
    },
    tidecaller_sword: {
        id: "tidecaller_sword",
        name: "Głębinowy miecz",
        rarity: "legendary",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 80,
        damage: 180,
        value: 8400,
    },
    tidecaller_mace: {
        id: "tidecaller_mace",
        name: "Głębinowy młot",
        rarity: "legendary",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 80,
        damage: 180,
        value: 8400,
    },
    tidecaller_bow: {
        id: "tidecaller_bow",
        name: "Głębinowy łuk",
        rarity: "legendary",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 80,
        damage: 180,
        value: 8400,
    },
    tidecaller_crossbow: {
        id: "tidecaller_crossbow",
        name: "Głębinowa kusza",
        rarity: "legendary",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 80,
        damage: 180,
        value: 8400,
    },
    tidecaller_staff: {
        id: "tidecaller_staff",
        name: "Głębinowy kostur",
        rarity: "legendary",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 80,
        damage: 180,
        value: 8400,
    },
    tidecaller_wand: {
        id: "tidecaller_wand",
        name: "Głębinowa różdżka",
        rarity: "legendary",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 80,
        damage: 180,
        value: 8400,
    },
    tidecaller_armor: {
        id: "tidecaller_armor",
        name: "Głębinowy pancerz",
        rarity: "legendary",
        type: "armor",
        requiredLevel: 80,
        armor: 8,
        value: 11000,
    },
    tidecaller_helmet: {
        id: "tidecaller_helmet",
        name: "Głębinowy hełm",
        rarity: "legendary",
        type: "helmet",
        requiredLevel: 80,
        armor: 8,
        value: 11000,
    },
    tidecaller_pants: {
        id: "tidecaller_pants",
        name: "Głębinowe spodnie",
        rarity: "legendary",
        type: "pants",
        requiredLevel: 80,
        armor: 8,
        value: 11000,
    },
    tidecaller_shield: {
        id: "tidecaller_shield",
        name: "Głębinowa tarcza",
        rarity: "legendary",
        type: "shield",
        requiredLevel: 80,
        armor: 8,
        value: 11000,
    },
    tidecaller_boots: {
        id: "tidecaller_boots",
        name: "Głębinowe buty",
        rarity: "legendary",
        type: "boots",
        requiredLevel: 80,
        armor: 8,
        value: 11000,
    },
    tidecaller_gloves: {
        id: "tidecaller_gloves",
        name: "Głębinowe rękawice",
        rarity: "legendary",
        type: "gloves",
        requiredLevel: 80,
        armor: 8,
        value: 11000,
    },
    tidecaller_amulet: {
        id: "tidecaller_amulet",
        name: "Głębinowy amulet",
        rarity: "legendary",
        type: "amulet",
        requiredLevel: 80,
        intelligence: 38,
        endurance: 16,
        strength: 11,
        luck: 16,
        value: 64000
    },
    tidecaller_ring: {
        id: "tidecaller_ring",
        name: "Głębinowy pierścień",
        rarity: "legendary",
        type: "ring",
        requiredLevel: 80,
        strength: 18,
        endurance: 18,
        dexterity: 12,
        luck: 16,
        value: 64000
    },
    tidecaller_talisman: {
        id: "tidecaller_talisman",
        name: "Głębinowy talizman",
        rarity: "legendary",
        type: "talisman",
        requiredLevel: 80,
        luck: 27,
        strength: 14,
        dexterity: 14,
        intelligence: 19,
        endurance: 11,
        value: 70400
    },
    deepcrown_sword: {
        id: "deepcrown_sword",
        name: "Królewski miecz",
        rarity: "legendary",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 90,
        damage: 180,
        value: 11000,
    },
    deepcrown_mace: {
        id: "deepcrown_mace",
        name: "Królewski młot",
        rarity: "legendary",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 90,
        damage: 180,
        value: 11000,
    },
    deepcrown_bow: {
        id: "deepcrown_bow",
        name: "Królewski łuk",
        rarity: "legendary",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 90,
        damage: 180,
        value: 11000,
    },
    deepcrown_crossbow: {
        id: "deepcrown_crossbow",
        name: "Królewska kusza",
        rarity: "legendary",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 90,
        damage: 180,
        value: 11000,
    },
    deepcrown_staff: {
        id: "deepcrown_staff",
        name: "Królewski kostur",
        rarity: "legendary",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 90,
        damage: 180,
        value: 11000,
    },
    deepcrown_wand: {
        id: "deepcrown_wand",
        name: "Królewska różdżka",
        rarity: "legendary",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 90,
        damage: 180,
        value: 11000,
    },
    deepcrown_armor: {
        id: "deepcrown_armor",
        name: "Królewski pancerz",
        rarity: "legendary",
        type: "armor",
        requiredLevel: 90,
        armor: 8,
        value: 14000,
    },
    deepcrown_helmet: {
        id: "deepcrown_helmet",
        name: "Królewski hełm",
        rarity: "legendary",
        type: "helmet",
        requiredLevel: 90,
        armor: 8,
        value: 14000,
    },
    deepcrown_pants: {
        id: "deepcrown_pants",
        name: "Królewskie spodnie",
        rarity: "legendary",
        type: "pants",
        requiredLevel: 90,
        armor: 8,
        value: 14000,
    },
    deepcrown_shield: {
        id: "deepcrown_shield",
        name: "Królewska tarcza",
        rarity: "legendary",
        type: "shield",
        requiredLevel: 90,
        armor: 8,
        value: 14000,
    },
    deepcrown_boots: {
        id: "deepcrown_boots",
        name: "Królewskie buty",
        rarity: "legendary",
        type: "boots",
        requiredLevel: 90,
        armor: 8,
        value: 14000,
    },
    deepcrown_gloves: {
        id: "deepcrown_gloves",
        name: "Królewskie rękawice",
        rarity: "legendary",
        type: "gloves",
        requiredLevel: 90,
        armor: 8,
        value: 14000,
    },
    deepcrown_amulet: {
        id: "deepcrown_amulet",
        name: "Królewski amulet",
        rarity: "legendary",
        type: "amulet",
        requiredLevel: 90,
        intelligence: 41,
        endurance: 18,
        strength: 12,
        luck: 18,
        value: 80000
    },
    deepcrown_ring: {
        id: "deepcrown_ring",
        name: "Królewski pierścień",
        rarity: "legendary",
        type: "ring",
        requiredLevel: 90,
        strength: 19,
        endurance: 19,
        dexterity: 13,
        luck: 18,
        value: 80000
    },
    deepcrown_talisman: {
        id: "deepcrown_talisman",
        name: "Królewski talizman",
        rarity: "legendary",
        type: "talisman",
        requiredLevel: 90,
        luck: 30,
        strength: 15,
        dexterity: 15,
        intelligence: 21,
        endurance: 12,
        value: 88000
    },
    prismforged_sword: {
        id: "prismforged_sword",
        name: "Pryzmatyczny miecz",
        rarity: "legendary",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 100,
        damage: 180,
        value: 13000,
    },
    prismforged_mace: {
        id: "prismforged_mace",
        name: "Pryzmatyczny młot",
        rarity: "legendary",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 100,
        damage: 180,
        value: 13000,
    },
    prismforged_bow: {
        id: "prismforged_bow",
        name: "Pryzmatyczny łuk",
        rarity: "legendary",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 100,
        damage: 180,
        value: 13000,
    },
    prismforged_crossbow: {
        id: "prismforged_crossbow",
        name: "Pryzmatyczna kusza",
        rarity: "legendary",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 100,
        damage: 180,
        value: 13000,
    },
    prismforged_staff: {
        id: "prismforged_staff",
        name: "Pryzmatyczny kostur",
        rarity: "legendary",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 100,
        damage: 180,
        value: 13000,
    },
    prismforged_wand: {
        id: "prismforged_wand",
        name: "Pryzmatyczna różdżka",
        rarity: "legendary",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 100,
        damage: 180,
        value: 13000,
    },
    prismforged_armor: {
        id: "prismforged_armor",
        name: "Pryzmatyczny pancerz",
        rarity: "legendary",
        type: "armor",
        requiredLevel: 100,
        armor: 8,
        value: 17000,
    },
    prismforged_helmet: {
        id: "prismforged_helmet",
        name: "Pryzmatyczny hełm",
        rarity: "legendary",
        type: "helmet",
        requiredLevel: 100,
        armor: 8,
        value: 17000,
    },
    prismforged_pants: {
        id: "prismforged_pants",
        name: "Pryzmatyczne spodnie",
        rarity: "legendary",
        type: "pants",
        requiredLevel: 100,
        armor: 8,
        value: 17000,
    },
    prismforged_shield: {
        id: "prismforged_shield",
        name: "Pryzmatyczna tarcza",
        rarity: "legendary",
        type: "shield",
        requiredLevel: 100,
        armor: 8,
        value: 17000,
    },
    prismforged_boots: {
        id: "prismforged_boots",
        name: "Pryzmatyczne buty",
        rarity: "legendary",
        type: "boots",
        requiredLevel: 100,
        armor: 8,
        value: 17000,
    },
    prismforged_gloves: {
        id: "prismforged_gloves",
        name: "Pryzmatyczne rękawice",
        rarity: "legendary",
        type: "gloves",
        requiredLevel: 100,
        armor: 8,
        value: 17000,
    },
    prismforged_amulet: {
        id: "prismforged_amulet",
        name: "Pryzmatyczny amulet",
        rarity: "legendary",
        type: "amulet",
        requiredLevel: 100,
        intelligence: 45,
        endurance: 19,
        strength: 13,
        luck: 19,
        value: 100000
    },
    prismforged_ring: {
        id: "prismforged_ring",
        name: "Pryzmatyczny pierścień",
        rarity: "legendary",
        type: "ring",
        requiredLevel: 100,
        strength: 21,
        endurance: 21,
        dexterity: 14,
        luck: 19,
        value: 100000
    },
    prismforged_talisman: {
        id: "prismforged_talisman",
        name: "Pryzmatyczny talizman",
        rarity: "legendary",
        type: "talisman",
        requiredLevel: 100,
        luck: 32,
        strength: 16,
        dexterity: 16,
        intelligence: 22,
        endurance: 13,
        value: 110000
    },

    

    simple_boots: {
        id: "simple_boots",
        name: "Proste buty",
        rarity: "common",
        type: "boots",
        requiredLevel: 1,
        armor: 1,
        value: 15,
    },

    wolf_boots: {
        id: "wolf_boots",
        name: "Buty wilka",
        rarity: "uncommon",
        type: "boots",
        requiredLevel: 1,
        armor: 1,
        value: 24,
    },

    old_boots: {
        id: "old_boots",
        name: "Stare buty",
        rarity: "common",
        type: "boots",
        requiredLevel: 10,
        armor: 1,
        value: 38,
    },

    kobold_boots: {
        id: "kobold_boots",
        name: "Buty kobolda",
        rarity: "rare",
        type: "boots",
        requiredLevel: 10,
        armor: 1,
        value: 72,
    },

    iron_boots: {
        id: "iron_boots",
        name: "Żelazne buty",
        rarity: "common",
        type: "boots",
        requiredLevel: 20,
        armor: 2,
        value: 110,
    },

    guardian_boots: {
        id: "guardian_boots",
        name: "Buty strażnika",
        rarity: "rare",
        type: "boots",
        requiredLevel: 20,
        armor: 2,
        value: 152,
    },

    steel_guardian_boots: {
        id: "steel_guardian_boots",
        name: "Stalowe buty strażnika",
        rarity: "common",
        type: "boots",
        requiredLevel: 25,
        armor: 3,
        value: 240,
    },

    elite_guardian_boots: {
        id: "elite_guardian_boots",
        name: "Buty elitarnego strażnika",
        rarity: "rare",
        type: "boots",
        requiredLevel: 30,
        armor: 4,
        value: 320,
    },

    steel_boots: {
        id: "steel_boots",
        name: "Stalowe buty",
        rarity: "common",
        type: "boots",
        requiredLevel: 35,
        armor: 3,
        value: 375,
    },

    commander_boots: {
        id: "commander_boots",
        name: "Buty dowódcy",
        rarity: "epic",
        type: "boots",
        requiredLevel: 40,
        armor: 5,
        value: 520,
    },

    knight_boots: {
        id: "knight_boots",
        name: "Rycerskie buty",
        rarity: "common",
        type: "boots",
        requiredLevel: 50,
        armor: 5,
        value: 1650,
    },

    dragon_boots: {
        id: "dragon_boots",
        name: "Smocze buty",
        rarity: "legendary",
        type: "boots",
        requiredLevel: 50,
        armor: 6,
        value: 1440,
    },

    captain_boots: {
        id: "captain_boots",
        name: "Buty kapitana",
        rarity: "common",
        type: "boots",
        requiredLevel: 75,
        armor: 7,
        value: 3250,
    },

    master_boots: {
        id: "master_boots",
        name: "Mistrzowskie buty",
        rarity: "common",
        type: "boots",
        requiredLevel: 100,
        armor: 10,
        value: 6500,
    },

    simple_helmet: {
        id: "simple_helmet",
        name: "Prosty hełm",
        rarity: "common",
        type: "helmet",
        requiredLevel: 1,
        armor: 2,
        value: 20,
    },

    beetle_helmet: {
        id: "beetle_helmet",
        name: "Hełm z pancerza chrząszcza",
        rarity: "uncommon",
        type: "helmet",
        requiredLevel: 1,
        armor: 1,
        value: 28,
    },

    leather_helmet: {
        id: "leather_helmet",
        name: "Skórzany hełm",
        rarity: "common",
        type: "helmet",
        requiredLevel: 10,
        armor: 3,
        value: 60,
    },

    kobold_helmet: {
        id: "kobold_helmet",
        name: "Hełm kobolda",
        rarity: "rare",
        type: "helmet",
        requiredLevel: 10,
        armor: 2,
        value: 88,
    },

    iron_helmet: {
        id: "iron_helmet",
        name: "Żelazny hełm",
        rarity: "common",
        type: "helmet",
        requiredLevel: 20,
        armor: 5,
        value: 160,
    },

    guardian_helmet: {
        id: "guardian_helmet",
        name: "Hełm strażnika",
        rarity: "rare",
        type: "helmet",
        requiredLevel: 20,
        armor: 3,
        value: 180,
    },

    steel_guardian_helmet: {
        id: "steel_guardian_helmet",
        name: "Hełm stalowego strażnika",
        rarity: "common",
        type: "helmet",
        requiredLevel: 25,
        armor: 4,
        value: 280,
    },

    elite_guardian_helmet: {
        id: "elite_guardian_helmet",
        name: "Hełm elitarnego strażnika",
        rarity: "rare",
        type: "helmet",
        requiredLevel: 30,
        armor: 5,
        value: 380,
    },

    steel_helmet: {
        id: "steel_helmet",
        name: "Stalowy hełm",
        rarity: "common",
        type: "helmet",
        requiredLevel: 35,
        armor: 7,
        value: 550,
    },

    commander_helmet: {
        id: "commander_helmet",
        name: "Hełm dowódcy",
        rarity: "epic",
        type: "helmet",
        requiredLevel: 40,
        armor: 6,
        value: 600,
    },

    knight_helmet: {
        id: "knight_helmet",
        name: "Rycerski hełm",
        rarity: "common",
        type: "helmet",
        requiredLevel: 50,
        armor: 10,
        value: 2500,
    },

    dragon_helmet: {
        id: "dragon_helmet",
        name: "Smoczy hełm",
        rarity: "legendary",
        type: "helmet",
        requiredLevel: 50,
        armor: 8,
        value: 2080,
    },

    captain_helmet: {
        id: "captain_helmet",
        name: "Hełm kapitana",
        rarity: "common",
        type: "helmet",
        requiredLevel: 75,
        armor: 15,
        value: 4500,
    },

    master_helmet: {
        id: "master_helmet",
        name: "Mistrzowski hełm",
        rarity: "common",
        type: "helmet",
        requiredLevel: 100,
        armor: 20,
        value: 9000,
    },

    simple_staff: {
        id: "simple_staff",
        name: "Prosty kostur",
        rarity: "common",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 1,
        damage: 10,
        value: 45,
    },

    nature_staff: {
        id: "nature_staff",
        name: "Kostur natury",
        rarity: "uncommon",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 1,
        damage: 10,
        value: 48,
    },

    apprentice_staff: {
        id: "apprentice_staff",
        name: "Kostur ucznia",
        rarity: "common",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 10,
        damage: 30,
        value: 140,
    },

    crystal_staff: {
        id: "crystal_staff",
        name: "Kryształowy kostur",
        rarity: "rare",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 10,
        damage: 30,
        value: 152,
    },

    adept_staff: {
        id: "adept_staff",
        name: "Kostur adepta",
        rarity: "common",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 20,
        damage: 55,
        value: 400,
    },

    guardian_staff: {
        id: "guardian_staff",
        name: "Kostur strażnika",
        rarity: "rare",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 20,
        damage: 55,
        value: 360,
    },

    guardian_arcane_staff: {
        id: "guardian_arcane_staff",
        name: "Kostur arkanicznego strażnika",
        rarity: "common",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 25,
        damage: 70,
        value: 560,
    },

    frost_giant_staff: {
        id: "frost_giant_staff",
        name: "Kostur lodowego giganta",
        rarity: "epic",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 30,
        damage: 90,
        value: 840,
    },

    battle_staff: {
        id: "battle_staff",
        name: "Kostur bojowy",
        rarity: "common",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 35,
        damage: 90,
        value: 1300,
    },

    shadow_staff: {
        id: "shadow_staff",
        name: "Kostur cienia",
        rarity: "epic",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 40,
        damage: 120,
        value: 1720,
    },

    mage_staff: {
        id: "mage_staff",
        name: "Kostur maga",
        rarity: "common",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 50,
        damage: 180,
        value: 3500,
    },

    volcanic_staff: {
        id: "volcanic_staff",
        name: "Wulkaniczny kostur",
        rarity: "legendary",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 50,
        damage: 180,
        value: 3280,
    },

    heavy_battle_staff: {
        id: "heavy_battle_staff",
        name: "Ciężki kostur bojowy",
        rarity: "common",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 75,
        damage: 200,
        value: 7500,
    },

    master_staff: {
        id: "master_staff",
        name: "Mistrzowski kostur",
        rarity: "common",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "staff",
        requiredLevel: 100,
        damage: 240,
        value: 14000,
    },

    simple_crossbow: {
        id: "simple_crossbow",
        name: "Prosta kusza",
        rarity: "common",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 1,
        damage: 10,
        value: 45,
    },

    forest_crossbow: {
        id: "forest_crossbow",
        name: "Leśna kusza",
        rarity: "uncommon",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 1,
        damage: 10,
        value: 60,
    },

    light_crossbow: {
        id: "light_crossbow",
        name: "Lekka kusza",
        rarity: "common",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 10,
        damage: 30,
        value: 130,
    },

    wolf_crossbow: {
        id: "wolf_crossbow",
        name: "Wilcza kusza",
        rarity: "rare",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 10,
        damage: 30,
        value: 180,
    },

    hunting_crossbow: {
        id: "hunting_crossbow",
        name: "Kusza myśliwska",
        rarity: "common",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 20,
        damage: 55,
        value: 425,
    },

    guardian_crossbow: {
        id: "guardian_crossbow",
        name: "Kusza strażnika",
        rarity: "rare",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 20,
        damage: 55,
        value: 420,
    },

    steel_guardian_crossbow: {
        id: "steel_guardian_crossbow",
        name: "Kusza stalowego strażnika",
        rarity: "common",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 25,
        damage: 70,
        value: 640,
    },

    elite_guardian_crossbow: {
        id: "elite_guardian_crossbow",
        name: "Kusza elitarnego strażnika",
        rarity: "rare",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 30,
        damage: 90,
        value: 960,
    },

    steel_crossbow: {
        id: "steel_crossbow",
        name: "Stalowa kusza",
        rarity: "common",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 35,
        damage: 90,
        value: 1400,
    },

    shadow_crossbow: {
        id: "shadow_crossbow",
        name: "Kusza cienia",
        rarity: "epic",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 40,
        damage: 120,
        value: 1800,
    },

    battle_crossbow: {
        id: "battle_crossbow",
        name: "Kusza bojowa",
        rarity: "common",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 50,
        damage: 180,
        value: 3500,
    },

    dragon_crossbow: {
        id: "dragon_crossbow",
        name: "Smocza kusza",
        rarity: "legendary",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 50,
        damage: 180,
        value: 3600,
    },

    heavy_crossbow: {
        id: "heavy_crossbow",
        name: "Ciężka kusza",
        rarity: "common",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 75,
        damage: 200,
        value: 7500,
    },

    master_crossbow: {
        id: "master_crossbow",
        name: "Mistrzowska kusza",
        rarity: "common",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "crossbow",
        requiredLevel: 100,
        damage: 240,
        value: 14000,
    },

    old_sword: {
        id: "old_sword",
        name: "Stary miecz",
        rarity: "common",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 1,
        damage: 10,
        value: 30,
    },

    forest_blade: {
        id: "forest_blade",
        name: "Leśne ostrze",
        rarity: "uncommon",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 1,
        damage: 10,
        value: 48,
    },

    kobold_sword: {
        id: "kobold_sword",
        name: "Miecz kobolda",
        rarity: "common",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 10,
        damage: 30,
        value: 90,
    },

    cave_sword: {
        id: "cave_sword",
        name: "Zabójca Koboldów",
        rarity: "rare",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 10,
        damage: 30,
        value: 152,
    },

    iron_sword: {
        id: "iron_sword",
        name: "Żelazny miecz",
        rarity: "common",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 20,
        damage: 55,
        value: 225,
    },

    guardian_blade: {
        id: "guardian_blade",
        name: "Ostrze strażnika",
        rarity: "rare",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 20,
        damage: 55,
        value: 360,
    },

    steel_guardian_sword: {
        id: "steel_guardian_sword",
        name: "Miecz stalowego strażnika",
        rarity: "common",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 25,
        damage: 70,
        value: 560,
    },

    elite_guardian_blade: {
        id: "elite_guardian_blade",
        name: "Ostrze elitarnego strażnika",
        rarity: "rare",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 30,
        damage: 90,
        value: 840,
    },

    steel_sword: {
        id: "steel_sword",
        name: "Stalowy miecz",
        rarity: "common",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 35,
        damage: 90,
        value: 750,
    },

    commander_sword: {
        id: "commander_sword",
        name: "Miecz dowódcy",
        rarity: "epic",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 40,
        damage: 120,
        value: 1680,
    },

    knight_sword: {
        id: "knight_sword",
        name: "Rycerski miecz",
        rarity: "common",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 50,
        damage: 180,
        value: 2750,
    },

    dragon_blade: {
        id: "dragon_blade",
        name: "Smocze ostrze",
        rarity: "legendary",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 50,
        damage: 180,
        value: 3280,
    },

    war_sword: {
        id: "war_sword",
        name: "Miecz wojenny",
        rarity: "common",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 75,
        damage: 200,
        value: 6000,
    },

    heavy_war_sword: {
        id: "heavy_war_sword",
        name: "Ciężki miecz wojenny",
        rarity: "common",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "slashing",
        requiredLevel: 100,
        damage: 240,
        value: 11000,
    },

    club: {
        id: "club",
        name: "Pałka",
        rarity: "common",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 1,
        damage: 10,
        value: 25,
    },

    forest_club: {
        id: "forest_club",
        name: "Leśna pałka",
        rarity: "uncommon",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 1,
        damage: 10,
        value: 48,
    },

    kobold_mace: {
        id: "kobold_mace",
        name: "Maczuga",
        rarity: "common",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 10,
        damage: 30,
        value: 110,
    },

    kobold_slayer_mace: {
        id: "kobold_slayer_mace",
        name: "Maczuga pogromcy koboldów",
        rarity: "rare",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 10,
        damage: 30,
        value: 160,
    },

    battle_club: {
        id: "battle_club",
        name: "Pałka bojowa",
        rarity: "common",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 20,
        damage: 55,
        value: 350,
    },

    power_club: {
        id: "power_club",
        name: "Maczuga mocy",
        rarity: "rare",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 20,
        damage: 55,
        value: 380,
    },

    steel_guardian_hammer: {
        id: "steel_guardian_hammer",
        name: "Młot stalowego strażnika",
        rarity: "common",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 25,
        damage: 70,
        value: 580,
    },

    elite_guardian_hammer: {
        id: "elite_guardian_hammer",
        name: "Młot elitarnego strażnika",
        rarity: "rare",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 30,
        damage: 90,
        value: 880,
    },

    iron_club: {
        id: "iron_club",
        name: "Żelazna maczuga",
        rarity: "common",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 35,
        damage: 90,
        value: 1100,
    },

    shadow_hammer: {
        id: "shadow_hammer",
        name: "Młot cienia",
        rarity: "epic",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 40,
        damage: 120,
        value: 1680,
    },

    war_hammer: {
        id: "war_hammer",
        name: "Młot wojenny",
        rarity: "common",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 50,
        damage: 180,
        value: 3000,
    },

    dragon_hammer: {
        id: "dragon_hammer",
        name: "Smoczy młot",
        rarity: "legendary",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 50,
        damage: 180,
        value: 3280,
    },

    mace: {
        id: "mace",
        name: "Buława",
        rarity: "common",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 75,
        damage: 200,
        value: 6500,
    },

    heavy_war_hammer: {
        id: "heavy_war_hammer",
        name: "Ciężki młot wojenny",
        rarity: "common",
        type: "weapon",
        weaponType: "melee",
        weaponClass: "blunt",
        requiredLevel: 100,
        damage: 240,
        value: 12000,
    },

    simple_armor: {
        id: "simple_armor",
        name: "Prosty pancerz",
        rarity: "common",
        type: "armor",
        requiredLevel: 1,
        armor: 4,
        value: 35,
    },

    wolf_armor: {
        id: "wolf_armor",
        name: "Pancerz wilka",
        rarity: "uncommon",
        type: "armor",
        requiredLevel: 1,
        armor: 1,
        value: 48,
    },

    leather_armor: {
        id: "leather_armor",
        name: "Skórzany pancerz",
        rarity: "common",
        type: "armor",
        requiredLevel: 10,
        armor: 6,
        value: 90,
    },

    kobold_armor: {
        id: "kobold_armor",
        name: "Pancerz kobolda",
        rarity: "rare",
        type: "armor",
        requiredLevel: 10,
        armor: 3,
        value: 140,
    },

    iron_armor: {
        id: "iron_armor",
        name: "Żelazny pancerz",
        rarity: "common",
        type: "armor",
        requiredLevel: 20,
        armor: 9,
        value: 250,
    },

    guardian_armor: {
        id: "guardian_armor",
        name: "Pancerz strażnika",
        rarity: "rare",
        type: "armor",
        requiredLevel: 20,
        armor: 4,
        value: 300,
    },

    steel_guardian_armor: {
        id: "steel_guardian_armor",
        name: "Pancerz stalowego strażnika",
        rarity: "common",
        type: "armor",
        requiredLevel: 25,
        armor: 5,
        value: 480,
    },

    elite_guardian_armor: {
        id: "elite_guardian_armor",
        name: "Pancerz elitarnego strażnika",
        rarity: "rare",
        type: "armor",
        requiredLevel: 30,
        armor: 6,
        value: 660,
    },

    steel_armor: {
        id: "steel_armor",
        name: "Stalowy pancerz",
        rarity: "common",
        type: "armor",
        requiredLevel: 35,
        armor: 14,
        value: 900,
    },

    commander_armor: {
        id: "commander_armor",
        name: "Pancerz dowódcy",
        rarity: "epic",
        type: "armor",
        requiredLevel: 40,
        armor: 7,
        value: 1080,
    },

    knight_armor: {
        id: "knight_armor",
        name: "Rycerski pancerz",
        rarity: "common",
        type: "armor",
        requiredLevel: 50,
        armor: 20,
        value: 4500,
    },

    dragon_armor: {
        id: "dragon_armor",
        name: "Smoczy pancerz",
        rarity: "legendary",
        type: "armor",
        requiredLevel: 50,
        armor: 8,
        value: 3600,
    },

    captain_armor: {
        id: "captain_armor",
        name: "Pancerz kapitana",
        rarity: "common",
        type: "armor",
        requiredLevel: 75,
        armor: 29,
        value: 7500,
    },

    master_armor: {
        id: "master_armor",
        name: "Mistrzowski pancerz",
        rarity: "common",
        type: "armor",
        requiredLevel: 100,
        armor: 40,
        value: 14000,
    },

    wooden_wand: {
        id: "wooden_wand",
        name: "Drewniana różdżka",
        rarity: "common",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 1,
        damage: 10,
        value: 40,
    },

    nature_wand: {
        id: "nature_wand",
        name: "Różdżka natury",
        rarity: "uncommon",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 1,
        damage: 10,
        value: 48,
    },

    simple_wand: {
        id: "simple_wand",
        name: "Prosta różdżka",
        rarity: "common",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 10,
        damage: 30,
        value: 120,
    },

    crystal_wand: {
        id: "crystal_wand",
        name: "Kryształowa różdżka",
        rarity: "rare",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 10,
        damage: 30,
        value: 152,
    },

    apprentice_wand: {
        id: "apprentice_wand",
        name: "Różdżka ucznia",
        rarity: "common",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 20,
        damage: 55,
        value: 350,
    },

    guardian_wand: {
        id: "guardian_wand",
        name: "Różdżka strażnika",
        rarity: "rare",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 20,
        damage: 55,
        value: 360,
    },

    shadow_wand: {
        id: "shadow_wand",
        name: "Różdżka cienia",
        rarity: "rare",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 25,
        damage: 70,
        value: 560,
    },

    elite_guardian_wand: {
        id: "elite_guardian_wand",
        name: "Różdżka elitarnego strażnika",
        rarity: "rare",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 30,
        damage: 90,
        value: 840,
    },

    arcane_wand: {
        id: "arcane_wand",
        name: "Tajemna różdżka",
        rarity: "common",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 35,
        damage: 90,
        value: 1200,
    },

    commander_wand: {
        id: "commander_wand",
        name: "Różdżka dowódcy",
        rarity: "epic",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 40,
        damage: 120,
        value: 1680,
    },

    magic_wand: {
        id: "magic_wand",
        name: "Różdżka maga",
        rarity: "common",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 50,
        damage: 180,
        value: 3250,
    },

    dragon_wand: {
        id: "dragon_wand",
        name: "Smocza różdżka",
        rarity: "legendary",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 50,
        damage: 180,
        value: 3280,
    },

    master_wand_base: {
        id: "master_wand_base",
        name: "Mistrzowska różdżka",
        rarity: "common",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 75,
        damage: 200,
        value: 7000,
    },

    archmaster_wand: {
        id: "archmaster_wand",
        name: "Arcymistrzowska różdżka",
        rarity: "common",
        type: "weapon",
        weaponType: "magic",
        weaponClass: "wand",
        requiredLevel: 100,
        damage: 240,
        value: 13000,
    },

    simple_gloves: {
        id: "simple_gloves",
        name: "Proste rękawice",
        rarity: "common",
        type: "gloves",
        requiredLevel: 1,
        armor: 1,
        value: 18,
    },

    wolf_gloves: {
        id: "wolf_gloves",
        name: "Rękawice wilka",
        rarity: "uncommon",
        type: "gloves",
        requiredLevel: 1,
        armor: 1,
        value: 24,
    },

    leather_gloves: {
        id: "leather_gloves",
        name: "Skórzane rękawice",
        rarity: "common",
        type: "gloves",
        requiredLevel: 10,
        armor: 2,
        value: 45,
    },

    kobold_gloves: {
        id: "kobold_gloves",
        name: "Rękawice kobolda",
        rarity: "rare",
        type: "gloves",
        requiredLevel: 10,
        armor: 1,
        value: 72,
    },

    iron_gloves: {
        id: "iron_gloves",
        name: "Żelazne rękawice",
        rarity: "common",
        type: "gloves",
        requiredLevel: 20,
        armor: 2,
        value: 110,
    },

    guardian_gloves: {
        id: "guardian_gloves",
        name: "Rękawice strażnika",
        rarity: "rare",
        type: "gloves",
        requiredLevel: 20,
        armor: 2,
        value: 152,
    },

    steel_guardian_gloves: {
        id: "steel_guardian_gloves",
        name: "Stalowe rękawice strażnika",
        rarity: "common",
        type: "gloves",
        requiredLevel: 25,
        armor: 3,
        value: 240,
    },

    elite_guardian_gloves: {
        id: "elite_guardian_gloves",
        name: "Rękawice elitarnego strażnika",
        rarity: "rare",
        type: "gloves",
        requiredLevel: 30,
        armor: 4,
        value: 320,
    },

    steel_gloves: {
        id: "steel_gloves",
        name: "Stalowe rękawice",
        rarity: "common",
        type: "gloves",
        requiredLevel: 35,
        armor: 4,
        value: 400,
    },

    commander_gloves: {
        id: "commander_gloves",
        name: "Rękawice dowódcy",
        rarity: "epic",
        type: "gloves",
        requiredLevel: 40,
        armor: 5,
        value: 520,
    },

    knight_gloves: {
        id: "knight_gloves",
        name: "Rycerskie rękawice",
        rarity: "common",
        type: "gloves",
        requiredLevel: 50,
        armor: 5,
        value: 1750,
    },

    dragon_gloves: {
        id: "dragon_gloves",
        name: "Smocze rękawice",
        rarity: "legendary",
        type: "gloves",
        requiredLevel: 50,
        armor: 6,
        value: 1440,
    },

    captain_gloves: {
        id: "captain_gloves",
        name: "Rękawice kapitana",
        rarity: "common",
        type: "gloves",
        requiredLevel: 75,
        armor: 7,
        value: 3250,
    },

    master_gloves: {
        id: "master_gloves",
        name: "Mistrzowskie rękawice",
        rarity: "common",
        type: "gloves",
        requiredLevel: 100,
        armor: 10,
        value: 6500,
    },

    simple_pants: {
        id: "simple_pants",
        name: "Proste spodnie",
        rarity: "common",
        type: "pants",
        requiredLevel: 1,
        armor: 2,
        value: 22,
    },

    tracker_pants: {
        id: "tracker_pants",
        name: "Spodnie tropiciela",
        rarity: "uncommon",
        type: "pants",
        requiredLevel: 1,
        armor: 1,
        value: 36,
    },

    leather_pants: {
        id: "leather_pants",
        name: "Skórzane spodnie",
        rarity: "common",
        type: "pants",
        requiredLevel: 10,
        armor: 3,
        value: 60,
    },

    kobold_pants: {
        id: "kobold_pants",
        name: "Nogawice kobolda",
        rarity: "rare",
        type: "pants",
        requiredLevel: 10,
        armor: 2,
        value: 104,
    },

    iron_pants: {
        id: "iron_pants",
        name: "Żelazne nogawice",
        rarity: "common",
        type: "pants",
        requiredLevel: 20,
        armor: 5,
        value: 160,
    },

    guardian_pants: {
        id: "guardian_pants",
        name: "Nogawice strażnika",
        rarity: "rare",
        type: "pants",
        requiredLevel: 20,
        armor: 3,
        value: 220,
    },

    steel_guardian_pants: {
        id: "steel_guardian_pants",
        name: "Stalowe spodnie strażnika",
        rarity: "common",
        type: "pants",
        requiredLevel: 25,
        armor: 4,
        value: 340,
    },

    elite_guardian_pants: {
        id: "elite_guardian_pants",
        name: "Spodnie elitarnego strażnika",
        rarity: "rare",
        type: "pants",
        requiredLevel: 30,
        armor: 5,
        value: 460,
    },

    steel_pants: {
        id: "steel_pants",
        name: "Stalowe nogawice",
        rarity: "common",
        type: "pants",
        requiredLevel: 35,
        armor: 7,
        value: 600,
    },

    commander_pants: {
        id: "commander_pants",
        name: "Nogawice dowódcy",
        rarity: "epic",
        type: "pants",
        requiredLevel: 40,
        armor: 6,
        value: 720,
    },

    knight_pants: {
        id: "knight_pants",
        name: "Rycerskie nogawice",
        rarity: "common",
        type: "pants",
        requiredLevel: 50,
        armor: 10,
        value: 2600,
    },

    dragon_pants: {
        id: "dragon_pants",
        name: "Smocze nogawice",
        rarity: "legendary",
        type: "pants",
        requiredLevel: 50,
        armor: 8,
        value: 2080,
    },

    captain_pants: {
        id: "captain_pants",
        name: "Nogawice kapitana",
        rarity: "common",
        type: "pants",
        requiredLevel: 75,
        armor: 15,
        value: 4750,
    },

    master_pants: {
        id: "master_pants",
        name: "Mistrzowskie nogawice",
        rarity: "common",
        type: "pants",
        requiredLevel: 100,
        armor: 20,
        value: 9500,
    },

    simple_shield: {
        id: "simple_shield",
        name: "Prosta tarcza",
        rarity: "common",
        type: "shield",
        requiredLevel: 1,
        armor: 3,
        value: 20,
    },

    bark_shield: {
        id: "bark_shield",
        name: "Tarcza z kory",
        rarity: "uncommon",
        type: "shield",
        requiredLevel: 1,
        armor: 1,
        value: 28,
    },

    wooden_shield: {
        id: "wooden_shield",
        name: "Drewniana tarcza",
        rarity: "common",
        type: "shield",
        requiredLevel: 10,
        armor: 5,
        value: 50,
    },

    kobold_shield: {
        id: "kobold_shield",
        name: "Tarcza koboldów",
        rarity: "rare",
        type: "shield",
        requiredLevel: 10,
        armor: 2,
        value: 88,
    },

    iron_shield: {
        id: "iron_shield",
        name: "Żelazna tarcza",
        rarity: "common",
        type: "shield",
        requiredLevel: 20,
        armor: 7,
        value: 150,
    },

    guardian_shield: {
        id: "guardian_shield",
        name: "Tarcza strażnika",
        rarity: "rare",
        type: "shield",
        requiredLevel: 20,
        armor: 3,
        value: 180,
    },

    steel_guardian_shield: {
        id: "steel_guardian_shield",
        name: "Stalowa tarcza strażnika",
        rarity: "common",
        type: "shield",
        requiredLevel: 25,
        armor: 4,
        value: 280,
    },

    elite_guardian_shield: {
        id: "elite_guardian_shield",
        name: "Tarcza elitarnego strażnika",
        rarity: "rare",
        type: "shield",
        requiredLevel: 30,
        armor: 5,
        value: 380,
    },

    steel_shield: {
        id: "steel_shield",
        name: "Stalowa tarcza",
        rarity: "common",
        type: "shield",
        requiredLevel: 35,
        armor: 10,
        value: 500,
    },

    commander_shield: {
        id: "commander_shield",
        name: "Tarcza dowódcy",
        rarity: "epic",
        type: "shield",
        requiredLevel: 40,
        armor: 6,
        value: 600,
    },

    knight_shield: {
        id: "knight_shield",
        name: "Rycerska tarcza",
        rarity: "common",
        type: "shield",
        requiredLevel: 50,
        armor: 15,
        value: 2400,
    },

    dragon_shield: {
        id: "dragon_shield",
        name: "Smocza tarcza",
        rarity: "legendary",
        type: "shield",
        requiredLevel: 50,
        armor: 8,
        value: 2080,
    },

    captain_shield: {
        id: "captain_shield",
        name: "Tarcza kapitana",
        rarity: "common",
        type: "shield",
        requiredLevel: 75,
        armor: 22,
        value: 4250,
    },

    master_shield: {
        id: "master_shield",
        name: "Mistrzowska tarcza",
        rarity: "common",
        type: "shield",
        requiredLevel: 100,
        armor: 30,
        value: 8500,
    },

    old_bow: {
        id: "old_bow",
        name: "Stary łuk",
        rarity: "common",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 1,
        damage: 10,
        value: 25,
    },

    forest_bow: {
        id: "forest_bow",
        name: "Leśny łuk",
        rarity: "uncommon",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 1,
        damage: 10,
        value: 48,
    },

    hunter_bow: {
        id: "hunter_bow",
        name: "Łuk myśliwski",
        rarity: "common",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 10,
        damage: 30,
        value: 80,
    },

    wolf_bow: {
        id: "wolf_bow",
        name: "Wilczy łuk",
        rarity: "rare",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 10,
        damage: 30,
        value: 152,
    },

    long_bow: {
        id: "long_bow",
        name: "Długi łuk",
        rarity: "common",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 20,
        damage: 55,
        value: 250,
    },

    guardian_bow: {
        id: "guardian_bow",
        name: "Łuk strażnika",
        rarity: "rare",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 20,
        damage: 55,
        value: 360,
    },

    steel_guardian_bow: {
        id: "steel_guardian_bow",
        name: "Łuk stalowego strażnika",
        rarity: "common",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 25,
        damage: 70,
        value: 560,
    },

    elite_guardian_bow: {
        id: "elite_guardian_bow",
        name: "Łuk elitarnego strażnika",
        rarity: "rare",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 30,
        damage: 90,
        value: 840,
    },

    oak_bow: {
        id: "oak_bow",
        name: "Łuk dębowy",
        rarity: "common",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 35,
        damage: 90,
        value: 850,
    },

    shadow_bow: {
        id: "shadow_bow",
        name: "Łuk cienia",
        rarity: "epic",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 40,
        damage: 120,
        value: 1680,
    },

    ranger_bow: {
        id: "ranger_bow",
        name: "Łuk zwiadowcy",
        rarity: "common",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 50,
        damage: 180,
        value: 2900,
    },

    dragon_bow: {
        id: "dragon_bow",
        name: "Smoczy łuk",
        rarity: "legendary",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 50,
        damage: 180,
        value: 3280,
    },

    war_bow: {
        id: "war_bow",
        name: "Łuk wojenny",
        rarity: "common",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 75,
        damage: 200,
        value: 6250,
    },

    master_bow: {
        id: "master_bow",
        name: "Mistrzowski łuk",
        rarity: "common",
        type: "weapon",
        weaponType: "ranged",
        weaponClass: "bow",
        requiredLevel: 100,
        damage: 240,
        value: 11500,
    },

    

};

const rarityNames = {
    common: "Zwykły",
    uncommon: "Niepospolity",
    rare: "Rzadki",
    epic: "Epicki",
    legendary: "Legendarny"
};

function getRarityName(rarity) {
    return rarityNames[rarity] || rarity;
}
