const cave = {
    id: "cave",
    name: "⛰️ Kamienne Pogranicze",
    description: "Rozległy system naturalnych jaskiń i dawnych wyrobisk górniczych na obrzeżach terytoriów podziemnej cywilizacji. Znajdują się tu opuszczone szyby, podziemne jeziora i zamknięte przejścia prowadzące głębiej.",
    recommendedLevel: 10,
    chestGoldMultiplier: 4.7,
    requiredLevel: 10,

    boss: {
        id: "kobold_king",
        name: "👑 Strażnik Głębokiego Szybu",
        hp: 600,
        attack: 28,
        gold: 360,
        exp: 560,
        firstKillReward: {
            gold: 500,
            exp: 750,

            items: [
                {
                    item:
                        "kobold_crown_fragment",

                    quantity: 1
                }
            ]
        },
        loot: [
            { item: "kobold_crown_fragment", chance: 60 },
            { item: "kobold_ear", chance: 30 },
            { item: "kobold_pickaxe", chance: 24 },
            { item: "cave_crystal", chance: 16 },
        ]
    },

    enemies: [
        {
            id: "bat",
            name: "Nietoperz jaskiniowy",
            hp: 70,
            attack: 8,
            gold: 22,
            exp: 36,
            loot: [
                { item: "bat_wing", chance: 35 },
                { item: "bat_fang", chance: 18 },
                { item: "dark_feather", chance: 8 },
            ]
        },
        {
            id: "cave_spider",
            name: "Pająk skalny",
            hp: 85,
            attack: 10,
            gold: 28,
            exp: 46,
            loot: [
                { item: "spider_leg", chance: 32 },
                { item: "spider_venom", chance: 16 },
                { item: "spider_silk", chance: 10 },
            ]
        },
        {
            id: "skeleton",
            name: "Szkielet górnika",
            hp: 105,
            attack: 12,
            gold: 36,
            exp: 62,
            loot: [
                { item: "bone", chance: 35 },
                { item: "old_skull", chance: 14 },
                { item: "rusty_chain", chance: 10 },
            ]
        },
        {
            id: "kobold",
            name: "Skalny padlinożerca",
            hp: 135,
            attack: 14,
            gold: 48,
            exp: 82,
            loot: [
                { item: "kobold_ear", chance: 30 },
                { item: "kobold_pickaxe", chance: 12 },
                { item: "cave_crystal", chance: 8 },
            ]
        },
        {
            id: "stone_golem",
            name: "Kamienny strażnik",
            hp: 170,
            attack: 17,
            gold: 70,
            exp: 118,
            loot: [
                { item: "stone_core", chance: 28 },
                { item: "heavy_rock", chance: 35 },
                { item: "cave_crystal", chance: 12 },

            ]
        }
    ]
};