const volcano = {
    id: "volcano",

    name: "🌋 Pogranicze Popiołów",

    description:
        "Rozległy obszar wulkaniczny pól zastygłej lawy, jezior magmy i pustkowi pokrytych popiołem. Dawne osady, kopalnie i warsztaty zniknęły pod warstwami żużlu, a rzadkie minerały wciąż przyciągają poszukiwaczy.",

    recommendedLevel: 45,
    chestGoldMultiplier: 117,
    requiredLevel: 45,

    boss: {
        id: "volcanic_dragon",
        name: "🐉 Pradawny Smok Wulkanu",

        hp: 10000,
        attack: 165,

        gold: 9000,
        exp: 13000,
        firstKillReward: {
            gold: 12000,
            exp: 18000,

            items: [
                {
                    item:
                        "volcanic_heart_fragment",

                    quantity: 1
                }
            ]
        },

        loot: [
            {
                item:
                    "volcanic_heart_fragment",

                chance: 55
            },
            {
                item:
                    "magma_core",

                chance: 50
            },
            {
                item:
                    "obsidian_shard",

                chance: 40
            }
        ]
    },

    enemies: [
        {
            id: "ash_scorpion",
            name: "Popielny skorpion",

            hp: 560,
            attack: 60,

            gold: 1300,
            exp: 1850,

            loot: [
                {
                    item:
                        "ember_essence",

                    chance: 36
                },
                {
                    item:
                        "obsidian_shard",

                    chance: 10
                }
            ]
        },

        {
            id: "lava_hound",
            name: "Ogar żużlowy",

            hp: 650,
            attack: 68,

            gold: 1650,
            exp: 2350,

            loot: [
                {
                    item:
                        "lava_hound_hide",

                    chance: 35
                },
                {
                    item:
                        "ember_essence",

                    chance: 15
                }
            ]
        },

        {
            id: "charred_skeleton",
            name: "Zwęglony wojownik",

            hp: 760,
            attack: 76,

            gold: 2100,
            exp: 3000,

            loot: [
                {
                    item:
                        "charred_bone",

                    chance: 34
                },
                {
                    item:
                        "obsidian_shard",

                    chance: 18
                },
                {
                    item:
                        "ember_essence",

                    chance: 8
                }
            ]
        },

        {
            id: "magma_golem",
            name: "Obsydianowy kolos",

            hp: 900,
            attack: 84,

            gold: 2750,
            exp: 3900,

            loot: [
                {
                    item:
                        "magma_golem_plate",

                    chance: 32
                },
                {
                    item:
                        "obsidian_shard",

                    chance: 16
                },
                {
                    item:
                        "magma_core",

                    chance: 6
                }
            ]
        },

        {
            id: "fire_elemental",
            name: "Istota żaru",

            hp: 1050,
            attack: 92,

            gold: 3600,
            exp: 5100,

            loot: [
                {
                    item:
                        "magma_core",

                    chance: 25
                },
                {
                    item:
                        "ember_essence",

                    chance: 30
                },
                {
                    item:
                        "magma_golem_plate",

                    chance: 12
                }
            ]
        }
    ]
};