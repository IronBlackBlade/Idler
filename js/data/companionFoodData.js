/* ======================================================
   KARMA DLA TOWARZYSZY (0.2.75)
   Towarzyszy karmi się wyłącznie specjalną karmą z Gotowania.
   Każdy towarzysz ma ulubioną grupę (zioła, ryby, ...): ulubiona
   karma daje dłuższy Dobry nastrój (patrz COMPANION_RULES).
   companionFood = grupa karmy = pole favorite z companionCore.
   ====================================================== */

const companionFoodDefinitions = [
    {
        id: "companion_feed_herb",
        group: "herb",
        name: "Karma ziołowa",
        icon: "🌿",
        description: "Pachnąca ziołami karma dla towarzyszy. Daje Dobry nastrój aktywnemu towarzyszowi.",
        ingredients: [
            { itemId: "mint_leaf", quantity: 3 },
            { itemId: "chamomile", quantity: 2 }
        ]
    },
    {
        id: "companion_feed_fish",
        group: "fish",
        name: "Karma rybna",
        icon: "🐟",
        description: "Rybna karma dla towarzyszy. Daje Dobry nastrój aktywnemu towarzyszowi.",
        ingredients: [
            { itemId: "small_carp", quantity: 3 },
            { itemId: "nettle", quantity: 1 }
        ]
    },
    {
        id: "companion_feed_food",
        group: "food",
        name: "Karma pełnoporcjowa",
        icon: "🍖",
        description: "Sycąca porcja na bazie gotowej potrawy. Daje Dobry nastrój aktywnemu towarzyszowi.",
        ingredients: [
            { itemId: "mint_carp_broth", quantity: 1 },
            { itemId: "chamomile", quantity: 1 }
        ]
    },
    {
        id: "companion_feed_ore",
        group: "processed_material",
        name: "Karma mineralna",
        icon: "🪨",
        description: "Karma z domieszką metalu dla towarzyszy. Daje Dobry nastrój aktywnemu towarzyszowi.",
        ingredients: [
            { itemId: "copper_ingot", quantity: 1 },
            { itemId: "nettle", quantity: 2 }
        ]
    },
    {
        id: "companion_feed_craft",
        group: "crafting_material",
        name: "Karma rzemieślnicza",
        icon: "🧵",
        description: "Twarda karma z wełny i kości. Daje Dobry nastrój aktywnemu towarzyszowi.",
        ingredients: [
            { itemId: "wool_cloth", quantity: 1 },
            { itemId: "bone", quantity: 2 }
        ]
    }
];

companionFoodDefinitions.forEach(food => {
    items[food.id] = {
        id: food.id,
        name: food.name,
        description: food.description,
        rarity: "uncommon",
        type: "companion_food",
        companionFood: food.group,
        value: 20
    };

    cookingRecipes.push({
        id: food.id + "_recipe",
        name: food.name,
        description: food.description,
        icon: food.icon,
        resultItemId: food.id,
        requiredCookingLevel: 1,
        cookingExp: 40,
        ingredients: food.ingredients
    });
});
