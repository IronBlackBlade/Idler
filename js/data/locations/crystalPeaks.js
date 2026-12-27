const crystalPeaks = {
    id: "crystalPeaks",

    name: "💎 Korona Kryształowych Gór",

    description: "Rozległy masyw górski pełen rzadkich minerałów i kryształów. Niektóre kryształy lewitują lub wydają dźwięki na wietrze, a w skałach kryją się komory i nieznane konstrukcje.",
    recommendedLevel: 100,
    chestGoldMultiplier: 2170,
    requiredLevel: 100,

    boss: {
        id: "heart_of_the_mountain",
        name: "💠 Serce Góry",

        hp: 35000,
        attack: 260,
        gold: 210000,
        exp: 93800,

        firstKillReward: {
            gold: 275000,
            exp: 125000,

            items: [
                {
                    item: "mountain_heart",
                    quantity: 1
                }
            ]
        },

        loot: [
            {
                item: "prismatic_core",
                chance: 55
            },
            {
                item: "living_crystal",
                chance: 45
            },
            {
                item: "mountain_essence",
                chance: 35
            },
            {
                item: "mountain_heart",
                chance: 18
            }
        ]
    },

    enemies: [
        {
            id: "crystal_beetle",
            name: "Kryształowy żuk",

            hp: 1500,
            attack: 180,
            gold: 70000,
            exp: 30600,

            loot: [
                {
                    item: "crystal_shell",
                    chance: 36
                },
                {
                    item: "shimmering_mandible",
                    chance: 16
                },
                {
                    item: "crystal_gland",
                    chance: 6
                }
            ]
        },

        {
            id: "shardling",
            name: "Odpryskowiec",

            hp: 1680,
            attack: 195,
            gold: 85000,
            exp: 36900,

            loot: [
                {
                    item: "floating_shard",
                    chance: 35
                },
                {
                    item: "unstable_crystal",
                    chance: 15
                },
                {
                    item: "shardling_core",
                    chance: 6
                }
            ]
        },

        {
            id: "geode_breaker",
            name: "Łamacz geod",

            hp: 1900,
            attack: 210,
            gold: 103000,
            exp: 45300,

            loot: [
                {
                    item: "geode_fragment",
                    chance: 34
                },
                {
                    item: "crystalline_sinew",
                    chance: 14
                },
                {
                    item: "geode_heart",
                    chance: 5
                }
            ]
        },

        {
            id: "prismatic_manticore",
            name: "Pryzmatyczny mantykor",

            hp: 2200,
            attack: 225,
            gold: 125000,
            exp: 54700,

            loot: [
                {
                    item: "prismatic_scale",
                    chance: 32
                },
                {
                    item: "crystal_stinger",
                    chance: 13
                },
                {
                    item: "refracted_venom",
                    chance: 5
                }
            ]
        },

        {
            id: "crystal_spire_guardian",
            name: "Strażnik Kryształowej Iglicy",

            hp: 2500,
            attack: 242,
            gold: 152000,
            exp: 67200,

            loot: [
                {
                    item: "spire_armor_fragment",
                    chance: 28
                },
                {
                    item: "living_crystal",
                    chance: 12
                },
                {
                    item: "prismatic_core",
                    chance: 5
                }
            ]
        }
    ]
};