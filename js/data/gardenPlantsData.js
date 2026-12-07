/* ======================================================
   ROŚLINY OGRODOWE (0.2.31)
   Trzy linie: lecznicza, bojowa, użytkowa.
   Nasiona wypadają rzadko z zielarstwa (zioła z lokacji
   nadal są podstawą alchemii), a ogród daje z nich
   składniki do dodatkowych mikstur, eliksirów i dań.
   ====================================================== */

const GARDEN_PLANT_SEED_DROP_CHANCE_PERCENT = 4;

const gardenPlantDefinitions = [
    {
        id: "healing_blossom",
        name: "Kwiat leczenia",
        icon: "🌸",
        purpose: "healing",
        seedGroup: "basic",
        harvests: 3,
        usedFor: "mikstur zdrowia",
        rarity: "uncommon"
    },
    {
        id: "warrior_thorn",
        name: "Cierń wojownika",
        icon: "🌵",
        purpose: "combat",
        seedGroup: "rare",
        harvests: 2,
        usedFor: "eliksiru furii ogrodu",
        rarity: "rare"
    },
    {
        id: "guard_herb",
        name: "Zioło ochronne",
        icon: "🍀",
        purpose: "combat",
        seedGroup: "rare",
        harvests: 2,
        usedFor: "eliksiru ochrony ogrodu",
        rarity: "rare"
    },
    {
        id: "garden_spice",
        name: "Przyprawa ogrodowa",
        icon: "🌶️",
        purpose: "utility",
        seedGroup: "basic",
        harvests: 3,
        usedFor: "dań",
        rarity: "uncommon"
    }
];

gardenPlantDefinitions.forEach(plant => {
    items[plant.id] = {
        id: plant.id,
        name: plant.name,
        description:
            "Roślina z ogrodu. Używana do " +
            plant.usedFor + ".",
        rarity: plant.rarity,
        type: "material",
        value: plant.seedGroup === "rare" ? 30 : 12,
        gardenPlant: true
    };

    items[plant.id + "_seed"] = {
        id: plant.id + "_seed",
        name: "Nasiono: " + plant.name,
        description:
            "Nasiono używane do sadzenia. Daje " +
            plant.harvests + " zbiory. Roślina służy do " +
            plant.usedFor + ".",
        rarity: plant.rarity,
        type: "seed",
        sourceItemId: plant.id,
        seedGroup: plant.seedGroup,
        harvests: plant.harvests,
        purpose: plant.purpose,
        usedFor: plant.usedFor,
        gardenPlantSeed: true,
        value: plant.seedGroup === "rare" ? 15 : 6
    };
});

/* Przedmioty końcowe. */
Object.assign(items, {
    blossom_healing_potion: {
        id: "blossom_healing_potion",
        name: "Mikstura z kwiatu leczenia",
        description:
            "Natychmiast przywraca 32% maksymalnego zdrowia.",
        rarity: "rare",
        type: "potion",
        potionEffectId: "instant_healing",
        effectValue: 32,
        healingPercent: 32,
        durationSeconds: 0,
        value: 140
    },

    garden_fury_elixir: {
        id: "garden_fury_elixir",
        name: "Eliksir furii ogrodu",
        description:
            "Zwiększa szybkość ataku o 10% przez 15 minut.",
        rarity: "rare",
        type: "potion",
        potionEffectId: "attack_speed",
        effectValue: 10,
        durationSeconds: 900,
        value: 150
    },

    garden_guard_elixir: {
        id: "garden_guard_elixir",
        name: "Eliksir ochrony ogrodu",
        description:
            "Zmniejsza otrzymywane obrażenia o 8% przez 15 minut.",
        rarity: "rare",
        type: "potion",
        potionEffectId: "combat_defense",
        effectValue: 8,
        durationSeconds: 900,
        value: 150
    },

    spiced_carp_broth: {
        id: "spiced_carp_broth",
        name: "Karp w ogrodowej przyprawie",
        description:
            "Zwiększa maksymalne HP o 12% i regeneruje 1% HP co 5 sekund przez 15 minut. Aktywna może być tylko jedna potrawa.",
        rarity: "uncommon",
        type: "food",
        foodEffectName: "Ogrodowa żywotność",
        foodEffectDescription:
            "+12% maksymalnego HP oraz regeneracja 1% HP co 5 sekund",
        foodIcon: "🌶️",
        durationSeconds: 900,
        foodBonuses: {
            maxHpPercent: 12,
            healthRegenerationPercentPerTick: 1
        },
        value: 55
    }
});

alchemyRecipes.push(
    {
        id: "recipe_blossom_healing_potion",
        category: "hunting",
        name: "Mikstura z kwiatu leczenia",
        description:
            "Mikstura z ogrodowych kwiatów, natychmiast przywraca zdrowie.",
        requiredAlchemyLevel: 10,
        craftingDurationSeconds: 120,
        alchemyExp: 300,
        resultItemId: "blossom_healing_potion",
        resultQuantity: 1,
        ingredients: [
            { itemId: "healing_blossom", quantity: 5 }
        ]
    },
    {
        id: "recipe_garden_fury_elixir",
        category: "hunting",
        name: "Eliksir furii ogrodu",
        description:
            "Eliksir bojowy z ogrodowego ciernia, przyspiesza ataki.",
        requiredAlchemyLevel: 15,
        craftingDurationSeconds: 180,
        alchemyExp: 400,
        resultItemId: "garden_fury_elixir",
        resultQuantity: 1,
        ingredients: [
            { itemId: "warrior_thorn", quantity: 4 }
        ]
    },
    {
        id: "recipe_garden_guard_elixir",
        category: "hunting",
        name: "Eliksir ochrony ogrodu",
        description:
            "Eliksir bojowy z ochronnego ziela, zmniejsza obrażenia.",
        requiredAlchemyLevel: 15,
        craftingDurationSeconds: 180,
        alchemyExp: 400,
        resultItemId: "garden_guard_elixir",
        resultQuantity: 1,
        ingredients: [
            { itemId: "guard_herb", quantity: 3 }
        ]
    }
);

cookingRecipes.push({
    id: "spiced_carp_broth_recipe",
    name: "Karp w ogrodowej przyprawie",
    description:
        "Karp doprawiony ogrodową przyprawą, mocniejszy od miętowego wywaru.",
    icon: "🌶️",
    resultItemId: "spiced_carp_broth",
    requiredCookingLevel: 5,
    cookingExp: 120,
    ingredients: [
        { itemId: "small_carp", quantity: 2 },
        { itemId: "garden_spice", quantity: 3 }
    ]
});
