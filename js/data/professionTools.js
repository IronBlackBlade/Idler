const PROFESSION_TOOL_MAX_TIER = 5;

const professionToolTierConfig = Object.freeze([
  Object.freeze({
    tier: 1,
    idPrefix: "simple",
    name: "Podstawowe",
    rarity: "common",
    requiredProfessionLevel: 1,
    primaryBonus: 2,
    secondaryBonus: 1,
    value: 50,
    shopPrice: 150,
  }),
  Object.freeze({
    tier: 2,
    idPrefix: "improved",
    name: "Ulepszone",
    rarity: "uncommon",
    requiredProfessionLevel: 25,
    primaryBonus: 4,
    secondaryBonus: 2,
    value: 140,
    shopPrice: 1500,
  }),
  Object.freeze({
    tier: 3,
    idPrefix: "advanced",
    name: "Zaawansowane",
    rarity: "rare",
    requiredProfessionLevel: 50,
    primaryBonus: 7,
    secondaryBonus: 3,
    value: 380,
    shopPrice: 8500,
  }),
  Object.freeze({
    tier: 4,
    idPrefix: "expert",
    name: "Eksperckie",
    rarity: "epic",
    requiredProfessionLevel: 75,
    primaryBonus: 11,
    secondaryBonus: 5,
    value: 1400,
    shopPrice: 30000,
  }),
  Object.freeze({
    tier: 5,
    idPrefix: "master",
    name: "Mistrzowskie",
    rarity: "legendary",
    requiredProfessionLevel: 100,
    primaryBonus: 15,
    secondaryBonus: 7,
    value: 6000,
    shopPrice: 66000,
  }),
]);

const professionToolTypeConfig = Object.freeze([
  Object.freeze({
    toolType: "pickaxe",
    idSuffix: "pickaxe",
    professionName: "Kopalnia",
    icon: "⛏️",
    names: Object.freeze([
      "Prosty kilof",
      "Ulepszony kilof",
      "Zaawansowany kilof",
      "Ekspercki kilof",
      "Mistrzowski kilof",
    ]),
    primaryBonusKey: "miningSpeedPercent",
    secondaryBonusKey: "extraOreChancePercent",
  }),
  Object.freeze({
    toolType: "sickle",
    idSuffix: "sickle",
    professionName: "Zielarstwo",
    icon: "🌿",
    names: Object.freeze([
      "Prosty sierp",
      "Ulepszony sierp",
      "Zaawansowany sierp",
      "Ekspercki sierp",
      "Mistrzowski sierp",
    ]),
    primaryBonusKey: "herbalismSpeedPercent",
    secondaryBonusKey: "extraHerbChancePercent",
  }),
  Object.freeze({
    toolType: "fishingRod",
    idSuffix: "fishing_rod",
    professionName: "Łowienie",
    icon: "🎣",
    names: Object.freeze([
      "Prosta wędka",
      "Ulepszona wędka",
      "Zaawansowana wędka",
      "Ekspercka wędka",
      "Mistrzowska wędka",
    ]),
    primaryBonusKey: "fishingSpeedPercent",
    secondaryBonusKey: "rareFishChancePercent",
  }),
  Object.freeze({
    toolType: "alchemyKit",
    idSuffix: "alchemy_kit",
    professionName: "Alchemia",
    icon: "⚗️",
    names: Object.freeze([
      "Prosty zestaw alchemika",
      "Ulepszony zestaw alchemika",
      "Zaawansowany zestaw alchemika",
      "Ekspercki zestaw alchemika",
      "Mistrzowski zestaw alchemika",
    ]),
    primaryBonusKey: "alchemySpeedPercent",
    secondaryBonusKey: "extraPotionChancePercent",
  }),
  Object.freeze({
    toolType: "cookingTools",
    idSuffix: "cooking_tools",
    professionName: "Gotowanie",
    icon: "🍳",
    names: Object.freeze([
      "Proste przybory kuchenne",
      "Ulepszone przybory kuchenne",
      "Zaawansowane przybory kuchenne",
      "Eksperckie przybory kuchenne",
      "Mistrzowskie przybory kuchenne",
    ]),
    primaryBonusKey: "cookingExpPercent",
    secondaryBonusKey: "extraMealChancePercent",
  }),
  Object.freeze({
    toolType: "craftingHammer",
    idSuffix: "crafting_hammer",
    professionName: "Wytwarzanie",
    icon: "🔨",
    names: Object.freeze([
      "Prosty młot rzemieślniczy",
      "Ulepszony młot rzemieślniczy",
      "Zaawansowany młot rzemieślniczy",
      "Ekspercki młot rzemieślniczy",
      "Mistrzowski młot rzemieślniczy",
    ]),
    primaryBonusKey: "craftingExpPercent",
    secondaryBonusKey: "materialRefundChancePercent",
  }),
]);

/*
 * Materiały narzędzi: najpierw składniki z profesji danego narzędzia
 * (ruda i klejnoty, zioła, ryby, mikstury, potrawy, półprodukty), potem
 * ogólne – sztabki, kamień itp. Klucz to ranga narzędzia (1 = wytworzenie).
 */
const professionToolMaterialConfig = Object.freeze({
  pickaxe: {
    1: { stone: 10, coal: 5, copper_ingot: 3 },
    2: { amethyst: 3, sapphire: 2, iron_ingot: 4, whetstone: 1 },
    3: { ruby: 3, obsidian: 15, steel_ingot: 5, stone: 30 },
    4: { prismatic_gem: 3, runic_stone: 15, platinum_ingot: 5 },
    5: { astral_diamond: 2, titan_stone: 15, titan_core: 1, mithril_ingot: 8 },
  },
  sickle: {
    1: { mint_leaf: 5, nettle: 5, copper_ingot: 3 },
    2: { mountain_sage: 8, blood_flower: 3, iron_ingot: 3, tanned_wolf_leather: 2 },
    3: { moon_leaf: 10, mandrake_root: 3, steel_ingot: 3 },
    4: { dusk_leaf: 10, spirit_bloom: 4, lunar_essence: 1, platinum_ingot: 3 },
    5: { aether_petals: 12, celestial_lotus: 3, life_essence: 1, mithril_ingot: 5 },
  },
  fishingRod: {
    1: { small_carp: 5, river_perch: 3, copper_ingot: 2 },
    2: { stone_eel: 8, crystal_fish: 2, bronze_ingot: 3, spider_silk: 2 },
    3: { azure_tuna: 10, royal_lionfish: 2, gold_ingot: 3 },
    4: { ice_pike: 10, crystal_sturgeon: 3, platinum_ingot: 3 },
    5: { magma_ray: 10, phoenix_koi: 2, mithril_ingot: 5, diamond: 2 },
  },
  alchemyKit: {
    1: { mining_speed_potion: 2, copper_ingot: 3, stone: 8 },
    2: { health_potion: 5, iron_ingot: 3, quartz: 3 },
    3: { large_health_potion: 5, silver_ingot: 3, cave_crystal: 1 },
    4: { renewal_elixir: 5, platinum_ingot: 3, spectral_essence: 2 },
    5: { aether_herbalism_essence: 3, mithril_ingot: 4, diamond: 2 },
  },
  cookingTools: {
    1: { mint_carp_broth: 2, copper_ingot: 3, coal: 5 },
    2: { cave_eel_stew: 5, iron_ingot: 3, coal: 10 },
    3: { sage_tuna_steak: 5, gold_ingot: 3 },
    4: { twilight_cod_plate: 5, platinum_ingot: 3 },
    5: { aether_magma_feast: 5, mithril_ingot: 4, diamond: 2 },
  },
  craftingHammer: {
    1: { whetstone: 2, copper_ingot: 4, stone: 10 },
    2: { obsidian_whetstone: 3, ancient_chitin_plate: 2, iron_ingot: 6 },
    3: { abyssal_whetstone: 3, runic_core: 3, steel_ingot: 6, stone_core: 2 },
    4: { prismatic_plate: 3, prismatic_bowstring: 3, mithril_ingot: 5, guardian_core: 2 },
    5: { prismatic_mace_head: 5, deepsea_whetstone: 5, dragonsteel_ingot: 6, diamond: 2, volcanic_heart_fragment: 1 },
  },
});

function getProfessionToolItemId(toolDefinition, tierDefinition) {
  return tierDefinition.idPrefix + "_" + toolDefinition.idSuffix;
}

function getProfessionToolTierDefinition(toolOrTier) {
  const tier = Math.max(
    1,
    Math.min(
      PROFESSION_TOOL_MAX_TIER,
      Math.floor(
        Number(
          typeof toolOrTier === "object" ? toolOrTier?.toolTier : toolOrTier,
        ) || 1,
      ),
    ),
  );

  return professionToolTierConfig[tier - 1];
}

function getProfessionToolTierLabel(toolOrTier) {
  const tierDefinition = getProfessionToolTierDefinition(toolOrTier);

  return (
    tierDefinition.tier +
    "/" +
    PROFESSION_TOOL_MAX_TIER +
    " · " +
    tierDefinition.name
  );
}

function isProfessionToolUpgradeRecipe(recipe) {
  return recipe?.upgradeType === "profession_tool";
}

const professionToolItems = Object.fromEntries(
  professionToolTypeConfig.flatMap((toolDefinition) => {
    return professionToolTierConfig.map((tierDefinition) => {
      const itemId = getProfessionToolItemId(toolDefinition, tierDefinition);

      return [
        itemId,
        {
          id: itemId,
          name: toolDefinition.names[tierDefinition.tier - 1],
          description:
            "Narzędzie profesji: " +
            toolDefinition.professionName +
            ". Ranga: " +
            tierDefinition.name +
            ".",
          rarity: tierDefinition.rarity,
          type: "profession_tool",
          toolType: toolDefinition.toolType,
          toolTier: tierDefinition.tier,
          toolTierName: tierDefinition.name,
          icon: toolDefinition.icon,
          requiredProfessionLevel: tierDefinition.requiredProfessionLevel,
          bonuses: {
            [toolDefinition.primaryBonusKey]: tierDefinition.primaryBonus,
            [toolDefinition.secondaryBonusKey]: tierDefinition.secondaryBonus,
          },
          value: tierDefinition.value,
          shopPrice: tierDefinition.shopPrice,
        },
      ];
    });
  }),
);

/*
 * Pierwszy poziom narzędzia też się wytwarza (kupiec ich nie sprzedaje).
 * Materiały muszą być dostępne od początku gry – zbieranie nie wymaga narzędzia.
 */
const professionToolBaseRecipes = professionToolTypeConfig.map(
  (toolDefinition) => {
    const resultItemId = getProfessionToolItemId(
      toolDefinition,
      professionToolTierConfig[0],
    );

    return {
      id: resultItemId + "_recipe",
      name: toolDefinition.names[0],
      category: "profession_tools",
      subcategory: toolDefinition.toolType,
      upgradeType: "profession_tool",
      targetToolTier: 1,
      resultItemId,
      requiredCraftingLevel: 1,
      craftingExp: 150,
      craftingTimeSeconds: 120,
      requiresScroll: false,
      unlockCost: 0,
      goldCost: 100,
      materials: Object.entries(
        professionToolMaterialConfig[toolDefinition.toolType][1],
      ).map(([itemId, quantity]) => ({ itemId, quantity })),
    };
  },
);

const professionToolTierUpgradeRecipes = professionToolTypeConfig.flatMap(
  (toolDefinition) => {
    return professionToolTierConfig
      .filter((tierDefinition) => {
        return tierDefinition.tier > 1;
      })
      .map((tierDefinition) => {
        const previousTierDefinition =
          professionToolTierConfig[tierDefinition.tier - 2];

        const resultItemId = getProfessionToolItemId(
          toolDefinition,
          tierDefinition,
        );

        const previousItemId = getProfessionToolItemId(
          toolDefinition,
          previousTierDefinition,
        );

        const additionalMaterials = Object.entries(
          professionToolMaterialConfig[toolDefinition.toolType][
            tierDefinition.tier
          ],
        ).map(([itemId, quantity]) => ({ itemId, quantity }));

        const tierIndex = tierDefinition.tier - 2;

        return {
          id: resultItemId + "_recipe",
          name: toolDefinition.names[tierDefinition.tier - 1],
          category: "profession_tools",
          subcategory: toolDefinition.toolType,
          upgradeType: "profession_tool",
          upgradeFromItemId: previousItemId,
          targetToolTier: tierDefinition.tier,
          resultItemId: resultItemId,
          // Ulepszenie narzędzia wymaga połowy poziomu, którego wymaga jego używanie.
          // Wyjątek: młot rzemieślniczy. Jego poziom profesji to właśnie poziom rzemiosła,
          // więc wymóg wytworzenia jest równy wymogowi używania (nie da się go wytworzyć,
          // a potem nie móc używać).
          requiredCraftingLevel:
            toolDefinition.toolType === "craftingHammer"
              ? tierDefinition.requiredProfessionLevel
              : Math.ceil(tierDefinition.requiredProfessionLevel / 2),
          // Czas i EXP w tej samej skali co stroje: 15 min, 1 h, 4 h, 8 h.
          craftingExp: [1300, 6000, 33000, 80000][tierIndex],
          craftingTimeSeconds: [900, 3600, 14400, 28800][tierIndex],
          requiresScroll: false,
          unlockCost: 0,
          goldCost: tierDefinition.shopPrice,
          materials: [
            {
              itemId: previousItemId,
              quantity: 1,
            },
            ...additionalMaterials,
          ],
        };
      });
  },
);

const professionToolUpgradeRecipes = [
  ...professionToolBaseRecipes,
  ...professionToolTierUpgradeRecipes,
];
