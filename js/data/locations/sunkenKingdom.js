const sunkenKingdom = {
    id: "sunkenKingdom",
    name: "🌊 Zatopione Dziedzictwo",
    description:
        "Pozostałości dawnego podwodnego królestwa: zatopione pałace, zniszczone dzielnice i monumentalne konstrukcje pokryte koralowcami. Ruiny nie są martwe — nadal zamieszkują je stworzenia głębin, a część budowli służy obecnym mieszkańcom podwodnego świata.",
    recommendedLevel: 80,
    chestGoldMultiplier: 783,
    requiredLevel: 80,
    boss: {
        id: "crown_leviathan",
        name: "👑 Lewiatan Korony",
        hp: 24000,
        attack: 215,
        gold: 28000,
        exp: 29600,
        firstKillReward: {
            gold: 40000,
            exp: 42400,
            items: [
                {
                    item: "leviathan_crown",
                    quantity: 1
                }
            ]
        },
        loot: [
            {
                item: "depth_essence",
                chance: 55
            },
            {
                item: "coral_heart",
                chance: 45
            },
            {
                item: "deep_scale",
                chance: 35
            },
            {
                item: "leviathan_crown",
                chance: 18
            }
        ]
    },
    enemies: [
        {
            id: "drowned_royal_guard",
            name: "Strażnik Zatopionego Dworu",
            hp: 1100,
            attack: 125,
            gold: 14500,
            exp: 14900,
            loot: [
                {
                    item: "royal_uniform_scrap",
                    chance: 36
                },
                {
                    item: "rusted_guard_medal",
                    chance: 16
                },
                {
                    item: "drowned_bone",
                    chance: 6
                }
            ]
        },
        {
            id: "deep_hunter",
            name: "Głębinowy łowca",
            hp: 1280,
            attack: 138,
            gold: 17600,
            exp: 18100,
            loot: [
                {
                    item: "deep_scale",
                    chance: 35
                },
                {
                    item: "sea_predator_fang",
                    chance: 15
                },
                {
                    item: "pressure_gland",
                    chance: 6
                }
            ]
        },
        {
            id: "abyss_siren",
            name: "Syrena głębin",
            hp: 1500,
            attack: 152,
            gold: 21300,
            exp: 22000,
            loot: [
                {
                    item: "siren_scale",
                    chance: 34
                },
                {
                    item: "enchanted_shell",
                    chance: 14
                },
                {
                    item: "song_crystal",
                    chance: 5
                }
            ]
        },
        {
            id: "coral_colossus",
            name: "Koralowy Kolos",
            hp: 1750,
            attack: 166,
            gold: 25800,
            exp: 26600,
            loot: [
                {
                    item: "living_coral_shard",
                    chance: 32
                },
                {
                    item: "petrified_plate",
                    chance: 13
                },
                {
                    item: "coral_heart",
                    chance: 5
                }
            ]
        },
        {
            id: "sunken_throne_priest",
            name: "Kapłan Zatopionego Tronu",
            hp: 2050,
            attack: 182,
            gold: 31200,
            exp: 32200,
            loot: [
                {
                    item: "soaked_scroll",
                    chance: 28
                },
                {
                    item: "sunken_cult_relic",
                    chance: 12
                },
                {
                    item: "depth_essence",
                    chance: 5
                }
            ]
        }
    ]
};
