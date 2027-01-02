const tavernAdventurers = [
    {
        id: "tavern_miner",
        name: "Najemny górnik",
        icon: "⛏️",
        activityType: "mining",
        durationMinutes: 60,
        hireCost: 500,
        efficiencyPercent: 6,
        specialLabel: "Geoda",
        description: "Przynosi niewielką ilość rud i minerałów z wybranego szybu. Specjalnie: geoda."
    },
    {
        id: "tavern_herbalist",
        name: "Wędrowny zielarz",
        icon: "🌿",
        activityType: "herbalism",
        durationMinutes: 60,
        hireCost: 500,
        efficiencyPercent: 6,
        specialLabel: "Rzadkie nasiono do ogrodu",
        description: "Zbiera niewielką ilość ziół z wybranego obszaru. Specjalnie: rzadkie nasiono do ogrodu."
    },
    {
        id: "tavern_fisher",
        name: "Cichy rybak",
        icon: "🎣",
        activityType: "fishing",
        durationMinutes: 60,
        hireCost: 500,
        efficiencyPercent: 6,
        specialLabel: "Skarb rybacki",
        description: "Łowi niewielką ilość ryb z wybranego łowiska. Specjalnie: skarb rybacki."
    },
    {
        id: "tavern_hunter",
        name: "Łowca z karczmy",
        icon: "⚔️",
        activityType: "hunting",
        durationMinutes: 60,
        hireCost: 750,
        efficiencyPercent: 6,
        specialLabel: "Trofeum łowcy",
        description: "Wyrusza do wybranej lokacji i przynosi trochę złota oraz łupów z polowania. Specjalnie: trofeum łowcy."
    }
];

/* ======================================================
   KONTRAKTY KARCZMY (0.2.35)
   Jeden aktywny kontrakt naraz. Koszt: złoto + ugotowane potrawy.
   Czas kontraktu odblokowuje renoma karczmy (zamówienia gości).
   ====================================================== */

const tavernContractTiers = [
    {
        id: "short",
        label: "Krótki",
        hours: 2,
        goldCost: 400,
        dishes: 1,
        requiredRenown: 1,
        renownReward: 1,
        efficiencyPercent: 6,
        specialChancePercent: 15
    },
    {
        id: "medium",
        label: "Średni",
        hours: 6,
        goldCost: 1500,
        dishes: 2,
        requiredRenown: 3,
        renownReward: 2,
        efficiencyPercent: 6,
        specialChancePercent: 25
    },
    {
        id: "long",
        label: "Długi",
        hours: 12,
        goldCost: 2500,
        dishes: 3,
        requiredRenown: 7,
        renownReward: 3,
        efficiencyPercent: 6,
        specialChancePercent: 35
    },
    {
        id: "endgame",
        label: "Wyprawa mistrzowska",
        hours: 24,
        goldCost: 6000,
        dishes: 4,
        requiredRenown: 10,
        renownReward: 5,
        efficiencyPercent: 6,
        specialChancePercent: 50,
        specialQuantity: 2
    }
];

/* Od tej renomy nagrody specjalne wypadają częściej. */
const TAVERN_RARE_REWARD_RENOWN = 5;
const TAVERN_RARE_REWARD_BONUS_PERCENT = 10;

items.tavern_geode = {
    id: "tavern_geode",
    name: "Geoda",
    description: "Pęknięta skała pełna kryształów. Cenny skarb górniczy z kontraktu karczmy.",
    rarity: "epic",
    type: "crafting_material",
    value: 450
};

items.hunter_trophy = {
    id: "hunter_trophy",
    name: "Trofeum łowcy",
    description: "Pamiątka z udanego polowania, przyniesiona przez łowcę z karczmy.",
    rarity: "epic",
    type: "crafting_material",
    value: 450
};

items.hunter_trophy_elixir = {
    id: "hunter_trophy_elixir",
    name: "Eliksir trofeów",
    description: "Zwiększa szansę na łup o 25% przez 15 minut.",
    rarity: "epic",
    type: "potion",
    potionEffectId: "hunter_luck",
    effectValue: 25,
    durationSeconds: 900,
    value: 400
};

alchemyRecipes.push({
    id: "recipe_hunter_trophy_elixir",
    category: "hunting",
    name: "Eliksir trofeów",
    description: "Eliksir z trofeum łowcy, mocno zwiększa szansę na łup.",
    requiredAlchemyLevel: 20,
    craftingDurationSeconds: 180,
    alchemyExp: 500,
    resultItemId: "hunter_trophy_elixir",
    resultQuantity: 1,
    ingredients: [
        { itemId: "hunter_trophy", quantity: 1 },
        { itemId: "mint_leaf", quantity: 2 }
    ]
});

items.tavern_geode.description =
    "Pęknięta skała pełna kryształów. W kuźni zwiększa szansę ulepszenia o 10 punktów procentowych.";
items.hunter_trophy.description =
    "Pamiątka z udanego polowania. Składnik Eliksiru trofeów (alchemia).";
