const craftingBalance = {
  /*
   * Od tych progów sprzęt i biżuteria biorą więcej półproduktów (quantity),
   * a sam półprodukt z tego poziomu kosztuje mniej złota (gold).
   */
  halfProductScaling: [
    { minLevel: 30, quantity: 2, gold: 1 / 4 },
    { minLevel: 10, quantity: 1.5, gold: 1 / 3 },
  ],

  /*
   * Od 0.5.263: każda część zbroi i biżuterii, a od 0.5.265 też broń, ma własny zestaw składników (tiery 1-12).
   * Liczby to mnożniki ilości z receptury bazowej: monsterA / monsterB - dwa dropy z potworów,
   * plate / leather / cloth - mnożnik półproduktu, ingot - sztabek,
   * own - własnego składnika receptury (klejnot, osełka, głowica, cięciwa, mechanizm, zioło),
   * whetstone - stała liczba kamieni szlifierskich. Brak pola = część tego nie bierze.
   */
  slotRecipes: {
    maxTier: 12,
    // Podstawa dla mnożników plate / leather / cloth.
    halfUnit: 8,
    // Od tego tieru nie więcej sztabek niż baza - wyższy tier nie może brać ich mniej niż niższy.
    ingotCapFromTier: 11,
    parts: {
      armor: { monsterA: 1.6, plate: 0.75, ingot: 4 / 3 },
      helmet: { monsterB: 1.2, plate: 0.5, ingot: 1 },
      shield: { monsterA: 1.2, whetstone: 3, ingot: 1 },
      pants: { monsterB: 1.4, leather: 0.75, cloth: 0.5 },
      boots: { monsterB: 1.0, leather: 0.75 },
      gloves: { monsterA: 0.8, leather: 0.5, cloth: 0.4 },
      amulet: { monsterA: 1.4, own: 1.5, ingot: 0.5 },
      ring: { monsterB: 1.4, own: 1, ingot: 1.5 },
      sword: { monsterA: 1.4, own: 1, ingot: 4 / 3 },
      dagger: { monsterB: 1.4, own: 1, leather: 0.4, ingot: 0.75 },
      mace: { monsterA: 0.7, monsterB: 0.7, own: 1, ingot: 1.5 },
      bow: { monsterA: 1.4, own: 1, ingot: 0.5 },
      crossbow: { monsterB: 1.4, own: 1, ingot: 1.25 },
      staff: { monsterA: 1.4, own: 1, ingot: 0.75 },
      wand: { monsterB: 1.4, own: 1, ingot: 1 },
    },
    // Półprodukt od danego tieru (najwyższy pasujący). Wełna wymaga wytwarzania 3, więc od tieru 2.
    plate: { 1: "chitin_plate", 4: "ancient_chitin_plate", 8: "void_plate", 10: "deep_scale_plate", 12: "prismatic_plate" },
    leather: { 1: "tanned_sheep_leather", 2: "tanned_wolf_leather", 5: "tanned_ice_wolf_leather", 7: "tanned_lava_hound_leather" },
    cloth: { 2: "wool_cloth" },
  },

  experience: {
    base: 300,
    linearPerLevel: 110,
    power: 1.65,
    powerMultiplier: 28,
    // Mnożnik całej krzywej poziomów wytwarzania (0.6 = o 40% mniej EXP na poziom).
    levelCurveMultiplier: 0.6,
    defaultRecipeExp: 10,
    /*
     * Surowy EXP (przed skalą zawodów 0,6) według wymaganego poziomu receptury.
     * Cel: komplet 10 sztuk z danego progu razem z półproduktami, które zużywa,
     * daje ok. 70% drogi do następnego progu; resztę (ok. 100 półproduktów) trzeba dofarmić.
     * Przy zmianie krzywej poziomów te liczby trzeba przeliczyć.
     */
    gearExpByLevel: {
      1: 84, 5: 480, 10: 1000, 15: 2090, 20: 3450, 25: 6400, 30: 21500,
      40: 21500, 45: 28000, 50: 38000, 55: 49200, 60: 73700, 65: 101400,
    },
    halfProductExpByLevel: {
      1: 6, 5: 25, 10: 56, 15: 108, 20: 193, 25: 322, 30: 600,
      35: 600, 45: 962, 50: 1325, 55: 1783, 60: 2350,
    },
    // Stroje i biżuteria zawodów: surowy EXP za sekundę (stopień 1 = min, stopień 10 = max).
    outfitExpPerSecond: { min: 1, max: 3 },
  },

  queue: {
    maxSize: 10,
  },

  timing: {
    defaultDurationSeconds: 10,
    minimumDurationMilliseconds: 1000,
    // Dopracowanie Arcydzieła (ekwipunek): od tieru 1 do tieru 14, w godzinach.
    masterpieceFinishingHours: { min: 1, max: 3 },
  },
  equipmentUpgrade: {
    statRanges: {
      1: {
        main: [2, 4],
        random: [1, 2],
        jewelryRandom: [1, 2],
      },

      5: {
        main: [2, 4],
        random: [1, 2],
        jewelryRandom: [1, 2],
      },

      10: {
        main: [4, 7],
        random: [2, 4],
        jewelryRandom: [2, 3],
      },

      20: {
        main: [7, 11],
        random: [3, 6],
        jewelryRandom: [3, 5],
      },

      25: {
        main: [9, 13],
        random: [4, 7],
        jewelryRandom: [3, 6],
      },

      30: {
        main: [11, 16],
        random: [5, 9],
        jewelryRandom: [4, 7],
      },

      40: {
        main: [16, 22],
        random: [7, 13],
        jewelryRandom: [6, 9],
      },

      50: {
        main: [22, 30],
        random: [9, 17],
        jewelryRandom: [8, 12],
      },

      65: {
        main: [27, 36],
        random: [11, 20],
        jewelryRandom: [9, 14],
      },

      72: {
        main: [29, 39],
        random: [12, 22],
        jewelryRandom: [10, 15],
      },

      80: {
        main: [32, 43],
        random: [13, 24],
        jewelryRandom: [11, 16],
      },

      90: {
        main: [35, 47],
        random: [14, 26],
        jewelryRandom: [12, 18],
      },

      100: {
        main: [38, 52],
        random: [16, 29],
        jewelryRandom: [13, 20],
      },

      110: {
        main: [41, 56],
        random: [17, 31],
        jewelryRandom: [14, 22],
      },

      120: {
        main: [44, 60],
        random: [18, 33],
        jewelryRandom: [15, 24],
      },
    },
  },
  upgradePresentation: {
    1: {
      rank: "basic",
      rankLabel: "Podstawowe ulepszenie",
    },

    10: {
      rank: "improved",
      rankLabel: "Ulepszone uzbrojenie",
    },

    20: {
      rank: "advanced",
      rankLabel: "Zaawansowane ulepszenie",
    },

    40: {
      rank: "expert",
      rankLabel: "Eksperckie ulepszenie",
    },

    50: {
      rank: "master",
      rankLabel: "Mistrzowskie ulepszenie",
    },

    65: {
      rank: "grandmaster",
      rankLabel: "Wielkomistrzowskie ulepszenie",
    },

    72: {
      rank: "grandmaster",
      rankLabel: "Wielkomistrzowskie ulepszenie",
    },

    80: {
      rank: "mythic",
      rankLabel: "Mityczne ulepszenie",
    },

    90: {
      rank: "mythic",
      rankLabel: "Mityczne ulepszenie",
    },

    100: {
      rank: "transcendent",
      rankLabel: "Transcendentne ulepszenie",
    },

    110: {
      rank: "reinforced",
      rankLabel: "Wzmocnienie",
    },

    120: {
      rank: "stormforged",
      rankLabel: "Burzowe hartowanie",
    },
  },
  upgradeStats: {
    randomStatCount: {
      equipment: 2,
      jewelry: 3,
    },
    mainStatByType: {
      weapon: {
        melee: "strength",
        ranged: "dexterity",
        magic: "intelligence",
      },

      shield: "endurance",
      helmet: "endurance",
      armor: "endurance",
      pants: "endurance",
      boots: "endurance",
      gloves: "endurance",

      talisman: "luck",
    },
    all: ["strength", "dexterity", "intelligence", "endurance", "luck"],

    ring: ["strength", "dexterity", "intelligence"],

    amulet: ["endurance", "luck"],
  },
  locationMaterials: {
    // ======================================================
    // FOREST — LOKACJA 1
    // ======================================================
    1: {
      blacksmith: ["wolf_fang", "sharp_tooth"],
      bowyer: ["rat_tail", "beetle_wing"],
      arcanist: ["small_spike", "ram_horn"],
      armorer: ["broken_shield", "wolf_claw"],
      jeweler: ["beetle_wing", "wolf_fang"],
      shaman: ["rat_tail", "small_spike"],
    },

    // ======================================================
    // CAVE — LOKACJA 2
    // ======================================================
    2: {
      blacksmith: ["bat_wing", "rusty_chain"],
      bowyer: ["dark_feather", "spider_venom"],
      arcanist: ["bat_fang", "bone"],
      armorer: ["stone_core", "heavy_rock"],
      jeweler: ["bat_wing", "bone"],
      shaman: ["spider_venom", "rusty_chain"],
    },

    // ======================================================
    // RUINS — LOKACJA 3
    // ======================================================
    3: {
      blacksmith: ["spectral_essence", "ancient_rune_fragment"],
      bowyer: ["spectral_essence", "ancient_rune_fragment"],
      arcanist: ["spectral_essence", "ancient_rune_fragment"],
      armorer: ["torn_guardian_cloth", "rusted_guardian_plate"],
      jeweler: ["ancient_rune_fragment", "torn_guardian_cloth"],
      shaman: ["rusted_guardian_plate", "spectral_essence"],
    },

    // ======================================================
    // ICE — LOKACJA 4
    // ======================================================
    4: {
      blacksmith: ["frost_giant_shard", "frost_crown_fragment"],
      bowyer: ["frost_giant_shard", "frost_crown_fragment"],
      arcanist: ["frost_giant_shard", "frost_crown_fragment"],
      armorer: ["frozen_bone", "frost_essence"],
      jeweler: ["frost_essence", "frost_giant_shard"],
      shaman: ["frozen_bone", "frost_crown_fragment"],
    },

    // ======================================================
    // VOLCANO — LOKACJA 5
    // ======================================================
    5: {
      blacksmith: ["magma_core", "ember_essence"],
      bowyer: ["charred_bone", "volcanic_heart_fragment"],
      arcanist: ["magma_core", "volcanic_heart_fragment"],
      armorer: ["obsidian_shard", "magma_golem_plate"],
      jeweler: ["ember_essence", "magma_core"],
      shaman: ["charred_bone", "obsidian_shard"],
    },

    // ======================================================
    // ABYSS — LOKACJA 6
    // ======================================================
    6: {
      blacksmith: ["crystallized_thought", "herald_blade"],
      bowyer: ["observer_lens", "astral_pupil"],
      arcanist: ["memory_fragment", "weaver_armor_shard"],
      armorer: ["spatial_gland", "interdimensional_bone"],
      jeweler: ["focus_ring", "memory_fragment"],
      shaman: ["weaver_armor_shard", "astral_pupil"],
    },

    // ======================================================
    // SUNKEN KINGDOM — LOKACJA 7
    // ======================================================
    7: {
      blacksmith: ["sea_predator_fang", "rusted_guard_medal"],
      bowyer: ["royal_uniform_scrap", "living_coral_shard"],
      arcanist: ["song_crystal", "soaked_scroll"],
      armorer: ["drowned_bone", "sunken_cult_relic"],
      jeweler: ["sea_predator_fang", "song_crystal"],
      shaman: ["rusted_guard_medal", "living_coral_shard"],
    },

    // ======================================================
    // CRYSTAL PEAKS — LOKACJA 8
    // ======================================================
    8: {
      blacksmith: ["mountain_essence", "geode_fragment"],
      bowyer: ["shimmering_mandible", "crystal_stinger"],
      arcanist: ["unstable_crystal", "refracted_venom"],
      armorer: ["crystal_shell", "spire_armor_fragment"],
      jeweler: ["floating_shard", "geode_heart"],
      shaman: ["shardling_core", "mountain_essence"],
    },
  },
  /*
   * Mnożniki ilości materiałów zależne od elementu pancerza (0.2.60): zbroja kosztuje
   * więcej niż buty czy rękawice, a średnia z kompletu zostaje ok. 1,0. Stały mnożnik
   * w całym łańcuchu ulepszeń elementu, więc niższy tier nigdy nie kosztuje więcej
   * niż wyższy. Pomijane: poprzedni przedmiot, półprodukty z receptur (sztabki, płyty)
   * oraz pozycje poniżej minimum (części bossów po 1-4 sztuki).
   */
  slotQuantityMultipliers: {
    armor: 1.2,
    pants: 1.1,
    shield: 1.0,
    helmet: 0.9,
    boots: 0.8,
    gloves: 0.8,
  },
  slotQuantityMinimum: 5,
  /*
   * Wyrównanie kosztów (0.2.8 zbroje i biżuteria, 0.2.16 broń): gdy w recepturze jeden materiał
   * jest wielokrotnie tańszy w zdobyciu od drugiego (np. 17 przejść lochu
   * kontra 200 zabójstw), tańszy materiał dostaje większą ilość – tyle,
   * żeby koszt się zbliżył, ale najwyżej 3x względem tabeli lokacji.
   * Klucz = id receptury, wartość = { id materiału: nowa ilość }.
   */
  materialQuantityOverrides: {
    // 0.2.61: tier 2 nie może wymagać więcej tego samego materiału niż tier 1 / koszt zbliżony do sąsiadów.
    kobold_armor_recipe: { broken_shield: 11 },
    kobold_helmet_recipe: { broken_shield: 11 },
    kobold_pants_recipe: { broken_shield: 11 },
    kobold_shield_recipe: { broken_shield: 11 },
    kobold_boots_recipe: { broken_shield: 11 },
    kobold_gloves_recipe: { broken_shield: 11 },
    crystal_staff_recipe: { small_spike: 10 },
    crystal_wand_recipe: { small_spike: 10 },
    riftwoven_sword_recipe: { herald_blade: 10 },
    nature_talisman_recipe: { rat_tail: 30 },
    kobold_talisman_recipe: { rat_tail: 30 },
    // Fragment korony mrozu wypada tylko z bossa (jak korona kobolda): 1–2 sztuki na przedmiot.
    commander_talisman_recipe: { frost_crown_fragment: 2 },
    dragon_talisman_recipe: { frost_crown_fragment: 2 },
    commander_sword_recipe: { frost_crown_fragment: 1 },
    shadow_hammer_recipe: { frost_crown_fragment: 1 },
    shadow_bow_recipe: { frost_crown_fragment: 1 },
    shadow_crossbow_recipe: { frost_crown_fragment: 1 },
    shadow_staff_recipe: { frost_crown_fragment: 1 },
    commander_wand_recipe: { frost_crown_fragment: 1 },
    commander_dagger_recipe: { frost_crown_fragment: 1 },
    dragon_blade_recipe: { frost_crown_fragment: 2 },
    dragon_hammer_recipe: { frost_crown_fragment: 2 },
    dragon_bow_recipe: { frost_crown_fragment: 2 },
    dragon_crossbow_recipe: { frost_crown_fragment: 2 },
    volcanic_staff_recipe: { frost_crown_fragment: 2 },
    dragon_wand_recipe: { frost_crown_fragment: 2 },
    dragon_dagger_recipe: { frost_crown_fragment: 2 },
    riftwoven_amulet_recipe: { focus_ring: 10, memory_fragment: 39 },
    riftwoven_ring_recipe: { focus_ring: 10, memory_fragment: 39 },
    riftwoven_talisman_recipe: { astral_pupil: 39 },
    tidecaller_armor_recipe: { spatial_gland: 26, sunken_cult_relic: 10 },
    tidecaller_boots_recipe: { spatial_gland: 26, sunken_cult_relic: 10 },
    tidecaller_gloves_recipe: { spatial_gland: 26, sunken_cult_relic: 10 },
    tidecaller_helmet_recipe: { spatial_gland: 26, sunken_cult_relic: 10 },
    tidecaller_pants_recipe: { spatial_gland: 26, sunken_cult_relic: 10 },
    tidecaller_shield_recipe: { spatial_gland: 26, sunken_cult_relic: 10 },
    tidecaller_talisman_recipe: { living_coral_shard: 10 },
    deepcrown_amulet_recipe: { song_crystal: 30 },
    deepcrown_ring_recipe: { song_crystal: 30 },
    prismforged_amulet_recipe: { geode_heart: 30, dragonsteel_ingot: 4 },
    prismforged_armor_recipe: { spire_armor_fragment: 30, dragonsteel_ingot: 4 },
    prismforged_boots_recipe: { spire_armor_fragment: 30, dragonsteel_ingot: 4 },
    prismforged_gloves_recipe: { spire_armor_fragment: 30, dragonsteel_ingot: 4 },
    prismforged_helmet_recipe: { spire_armor_fragment: 30, dragonsteel_ingot: 4 },
    prismforged_pants_recipe: { spire_armor_fragment: 30, dragonsteel_ingot: 4 },
    prismforged_ring_recipe: { geode_heart: 30, dragonsteel_ingot: 4 },
    prismforged_shield_recipe: { spire_armor_fragment: 30, dragonsteel_ingot: 4 },
    voidforged_dagger_recipe: { magma_core: 36 },
    voidforged_mace_recipe: { magma_core: 36 },
    voidforged_staff_recipe: { magma_core: 36 },
    voidforged_sword_recipe: { magma_core: 36 },
    voidforged_wand_recipe: { magma_core: 36 },
    deepcrown_dagger_recipe: { rusted_guard_medal: 30 },
    deepcrown_mace_recipe: { rusted_guard_medal: 30 },
    deepcrown_sword_recipe: { rusted_guard_medal: 15 },
    prismforged_dagger_recipe: { geode_fragment: 27, dragonsteel_ingot: 4 },
    prismforged_mace_recipe: { geode_fragment: 27, dragonsteel_ingot: 4 },
    prismforged_staff_recipe: { song_crystal: 24, dragonsteel_ingot: 4 },
    prismforged_sword_recipe: { geode_fragment: 27, dragonsteel_ingot: 4 },
    prismforged_wand_recipe: { song_crystal: 24, dragonsteel_ingot: 4 },
    frost_giant_staff_recipe: { gold_ingot: 2 },
    elite_guardian_wand_recipe: { gold_ingot: 2 },
    tidecaller_bow_recipe: { living_coral_shard: 10 },
    tidecaller_crossbow_recipe: { living_coral_shard: 10 },
    tidecaller_staff_recipe: { soaked_scroll: 10 },
    tidecaller_wand_recipe: { soaked_scroll: 10 },
    elite_guardian_amulet_recipe: { gold_ingot: 2 },
    elite_guardian_ring_recipe: { gold_ingot: 2 },
    elite_guardian_talisman_recipe: { gold_ingot: 2 },
    prismforged_bow_recipe: { dragonsteel_ingot: 4 },
    prismforged_crossbow_recipe: { dragonsteel_ingot: 4 },
    prismforged_talisman_recipe: { dragonsteel_ingot: 4 },
  },
  locationMaterialRequirements: {
    1: [
      { location: 1, quantity: 10 },
      { location: 1, quantity: 10 },
    ],
    2: [
      { location: 1, quantity: 12 },
      { location: 2, quantity: 10 },
    ],
    3: [
      { location: 2, quantity: 10 },
      { location: 2, quantity: 10 },
    ],
    4: [
      { location: 2, quantity: 12 },
      { location: 3, quantity: 10 },
    ],
    5: [
      { location: 3, quantity: 15 },
      { location: 3, quantity: 15 },
    ],
    6: [
      { location: 3, quantity: 19 },
      { location: 4, quantity: 16 },
    ],
    7: [
      { location: 4, quantity: 22 },
      { location: 4, quantity: 22 },
    ],
    8: [
      { location: 5, quantity: 12 },
      { location: 6, quantity: 10 },
    ],
    9: [
      { location: 6, quantity: 13 },
      { location: 6, quantity: 13 },
    ],
    10: [
      { location: 6, quantity: 15 },
      { location: 7, quantity: 13 },
    ],
    11: [
      { location: 7, quantity: 10 },
      { location: 7, quantity: 10 },
    ],
    12: [
      { location: 7, quantity: 12 },
      { location: 8, quantity: 10 },
    ],
  },
};
