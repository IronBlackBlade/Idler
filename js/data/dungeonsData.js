const dungeons = {
    goblinHideout: {
        id: "goblinHideout",
        name: "Kryjówka Goblinów",
        icon: "🗝️",
        keyItemId: "goblin_hideout_key",
        recommendedLevel: 10,
        rooms: [
            {
                id: "goblin_watcher",
                name: "Gobliński zwiadowca",
                hp: 580,
                attack: 85,
                gold: 19,
                exp: 28,
                loot: [
                    { item: "coin_pouch", chance: 35 },
                    { item: "goblin_blade_fragment", chance: 20 }
                ]
            },
            {
                id: "goblin_guard",
                name: "Gobliński strażnik",
                hp: 850,
                attack: 108,
                gold: 28,
                exp: 40,
                loot: [
                    { item: "broken_shield", chance: 30 },
                    { item: "coin_pouch", chance: 45 }
                ]
            },
            {
                id: "goblin_shaman",
                name: "Gobliński szaman",
                hp: 1160,
                attack: 131,
                gold: 42,
                exp: 58,
                loot: [
                    { item: "goblin_blade_fragment", chance: 50 },
                    { item: "old_coin", chance: 20 }
                ]
            },
            {
                id: "goblin_brute",
                name: "Gobliński brutal",
                hp: 1650,
                attack: 170,
                gold: 61,
                exp: 82,
                loot: [
                    { item: "broken_shield", chance: 50 },
                    { item: "coin_pouch", chance: 65 }
                ]
            },
            {
                id: "goblin_king",
                name: "Król Goblinów",
                hp: 2770,
                attack: 216,
                gold: 142,
                exp: 180,
                isBoss: true,
                loot: [
                    { item: "goblin_blade_fragment", chance: 100 },
                    { item: "goblin_dagger", chance: 35 }
                ]
            }
        ],
        completionRewards: {
            chanceItems: [
                { item: "upgrade_protection_stone", quantity: 1, chance: 0.15 }
            ],
            gold: 206,
            exp: 225,
            items: [
                {
                    item: "goblin_king_trophy",
                    quantity: 1
                }
            ]
        }
    },

    koboldTunnels: {
        id: "koboldTunnels",
        name: "Tunele Koboldów",
        icon: "⛏️",
        keyItemId: "kobold_tunnels_key",
        recommendedLevel: 20,
        rooms: [
            {
                id: "kobold_scout",
                name: "Kobold zwiadowca",
                hp: 1260,
                attack: 184,
                gold: 217,
                exp: 254,
                loot: [
                    { item: "kobold_ear", chance: 50 },
                    { item: "cave_crystal", chance: 15 }
                ]
            },
            {
                id: "kobold_sapper",
                name: "Kobold miner",
                hp: 1890,
                attack: 210,
                gold: 304,
                exp: 344,
                loot: [
                    { item: "kobold_pickaxe", chance: 45 },
                    { item: "cave_crystal", chance: 25 }
                ]
            },
            {
                id: "kobold_shaman",
                name: "Kobold runiczny",
                hp: 2620,
                attack: 239,
                gold: 412,
                exp: 459,
                loot: [
                    { item: "kobold_crown_fragment", chance: 35 },
                    { item: "cave_crystal", chance: 45 }
                ]
            },
            {
                id: "kobold_champion",
                name: "Czempion koboldów",
                hp: 3570,
                attack: 279,
                gold: 542,
                exp: 590,
                loot: [
                    { item: "kobold_crown_fragment", chance: 55 },
                    { item: "stone_core", chance: 30 }
                ]
            },
            {
                id: "kobold_tunnel_king",
                name: "Władca Podziemi",
                hp: 5680,
                attack: 331,
                gold: 1130,
                exp: 1180,
                isBoss: true,
                loot: [
                    { item: "kobold_crown_fragment", chance: 100 },

                ]
            }
        ],
        completionRewards: {
            chanceItems: [
                { item: "upgrade_protection_stone", quantity: 1, chance: 0.15 }
            ],
            gold: 1740,
            exp: 1560,
            items: [
                {
                    item: "kobold_king_trophy",
                    quantity: 1
                }
            ]
        }
    },

    guardianSanctum: {
        id: "guardianSanctum",
        name: "Sanktuarium Strażnika",
        icon: "🏛️",
        keyItemId: "guardian_sanctum_key",
        recommendedLevel: 30,
        rooms: [
            {
                id: "runic_sentinel",
                name: "Runiczny wartownik",
                hp: 2130,
                attack: 261,
                gold: 840,
                exp: 1440,
                loot: [
                    { item: "ancient_rune_fragment", chance: 50 },
                    { item: "spectral_essence", chance: 20 }
                ]
            },
            {
                id: "guardian_phantom",
                name: "Widmo strażnika",
                hp: 3060,
                attack: 293,
                gold: 1160,
                exp: 1970,
                loot: [
                    { item: "spectral_essence", chance: 55 },
                    { item: "guardian_core", chance: 20 }
                ]
            },
            {
                id: "ancient_arbiter",
                name: "Pradawny arbiter",
                hp: 4260,
                attack: 331,
                gold: 1520,
                exp: 2590,
                loot: [
                    { item: "guardian_core", chance: 40 },
                    { item: "ancient_rune_fragment", chance: 65 }
                ]
            },
            {
                id: "sanctum_colossus",
                name: "Kolos sanktuarium",
                hp: 5790,
                attack: 373,
                gold: 1960,
                exp: 3360,
                loot: [
                    { item: "guardian_emblem", chance: 30 },
                    { item: "guardian_core", chance: 55 }
                ]
            },
            {
                id: "eternal_guardian",
                name: "Wieczny Strażnik",
                hp: 9150,
                attack: 431,
                gold: 4200,
                exp: 7200,
                isBoss: true,
                loot: [
                    { item: "guardian_emblem", chance: 100 },
                    { item: "guardian_core", chance: 70 }
                ]
            }
        ],
        completionRewards: {
            chanceItems: [
                { item: "upgrade_protection_stone", quantity: 1, chance: 0.25 }
            ],
            gold: 5600,
            exp: 8640,
            items: [
                {
                    item: "eternal_guardian_trophy",
                    quantity: 1
                }
            ]
        }
    },

    frostCitadel: {
        id: "frostCitadel",
        name: "Twierdza Szronu",
        icon: "❄️",
        keyItemId: "frost_citadel_key",
        recommendedLevel: 45,
        rooms: [
            {
                id: "frostbound_knight",
                name: "Rycerz skutej lodem straży",
                hp: 3790,
                attack: 401,
                gold: 2480,
                exp: 8360,
                loot: [
                    { item: "frozen_chain", chance: 50 },
                    { item: "frost_essence", chance: 35 }
                ]
            },
            {
                id: "glacial_hunter",
                name: "Lodowcowy łowca",
                hp: 5210,
                attack: 441,
                gold: 3260,
                exp: 11000,
                loot: [
                    { item: "ice_wolf_fur", chance: 55 },
                    { item: "ice_elemental_core", chance: 25 }
                ]
            },
            {
                id: "winter_oracle",
                name: "Wyrocznia zimy",
                hp: 6930,
                attack: 491,
                gold: 4340,
                exp: 14400,
                loot: [
                    { item: "frost_essence", chance: 70 },
                    { item: "frost_crown_fragment", chance: 35 }
                ]
            },
            {
                id: "icebound_colossus",
                name: "Kolos lodowej twierdzy",
                hp: 9350,
                attack: 553,
                gold: 5580,
                exp: 19000,
                loot: [
                    { item: "frost_giant_shard", chance: 60 },
                    { item: "ice_elemental_core", chance: 50 }
                ]
            },
            {
                id: "winter_sovereign",
                name: "Władca Wiecznej Zimy",
                hp: 15750,
                attack: 629,
                gold: 11800,
                exp: 41800,
                isBoss: true,
                loot: [
                    { item: "frost_crown_fragment", chance: 100 },
                    { item: "ice_elemental_core", chance: 80 }
                ]
            }
        ],
        completionRewards: {
            chanceItems: [
                { item: "upgrade_protection_stone", quantity: 1, chance: 0.25 }
            ],
            gold: 14000,
            exp: 47500,
            items: [
                {
                    item: "winter_sovereign_trophy",
                    quantity: 1
                }
            ]
        }
    },

    volcanoHeart: {
        id: "volcanoHeart",
        name: "Serce Wulkanu",
        icon: "🌋",
        keyItemId: "volcano_heart_key",
        recommendedLevel: 65,
        rooms: [
            {
                id: "magma_warrior",
                name: "Wojownik magmy",
                hp: 5680,
                attack: 431,
                gold: 8190,
                exp: 52100,
                loot: [
                    { item: "magma_golem_plate", chance: 55 },
                    { item: "ember_essence", chance: 45 }
                ]
            },
            {
                id: "ember_stalker",
                name: "Łowca żaru",
                hp: 7860,
                attack: 471,
                gold: 10700,
                exp: 67500,
                loot: [
                    { item: "lava_hound_hide", chance: 60 },
                    { item: "obsidian_shard", chance: 35 }
                ]
            },
            {
                id: "obsidian_sage",
                name: "Obsydianowy mędrzec",
                hp: 10390,
                attack: 515,
                gold: 14000,
                exp: 87500,
                loot: [
                    { item: "magma_core", chance: 45 },
                    { item: "volcanic_heart_fragment", chance: 35 }
                ]
            },
            {
                id: "inferno_colossus",
                name: "Kolos inferna",
                hp: 14020,
                attack: 569,
                gold: 18100,
                exp: 113000,
                loot: [
                    { item: "magma_core", chance: 65 },
                    { item: "obsidian_shard", chance: 60 }
                ]
            },
            {
                id: "flame_tyrant",
                name: "Tyran Płomieni",
                hp: 24200,
                attack: 647,
                gold: 37000,
                exp: 234000,
                isBoss: true,
                loot: [
                    { item: "volcanic_heart_fragment", chance: 100 },
                    { item: "magma_core", chance: 85 }
                ]
            }
        ],
        completionRewards: {
            chanceItems: [
                { item: "upgrade_protection_stone", quantity: 1, chance: 0.35 }
            ],
            gold: 42900,
            exp: 278000,
            items: [
                {
                    item: "flame_tyrant_trophy",
                    quantity: 1
                }
            ]
        }
    },
    abyssCitadel: {
        id: "abyssCitadel",
        name: "Cytadela Otchłani",
        icon: "🌌",
        keyItemId: "abyss_citadel_key",
        recommendedLevel: 80,

        rooms: [
            {
                id: "memory_keeper",
                name: "Strażnik wspomnień",
                hp: 8260,
                attack: 577,
                gold: 29900,
                exp: 162000,
                loot: [
                    {
                        item: "memory_fragment",
                        chance: 65
                    },
                    {
                        item: "crystallized_thought",
                        chance: 40
                    }
                ]
            },
            {
                id: "rift_stalker",
                name: "Tropiciel Rozdarcia",
                hp: 10610,
                attack: 633,
                gold: 37400,
                exp: 206000,
                loot: [
                    {
                        item: "dimensional_thread",
                        chance: 65
                    },
                    {
                        item: "spatial_gland",
                        chance: 35
                    }
                ]
            },
            {
                id: "void_seer",
                name: "Wieszcz Pustki",
                hp: 13740,
                attack: 703,
                gold: 47300,
                exp: 258000,
                loot: [
                    {
                        item: "astral_pupil",
                        chance: 55
                    },
                    {
                        item: "dark_matter",
                        chance: 40
                    }
                ]
            },
            {
                id: "chaos_colossus",
                name: "Kolos Chaosu",
                hp: 18900,
                attack: 789,
                gold: 61000,
                exp: 335000,
                loot: [
                    {
                        item: "rift_core",
                        chance: 60
                    },
                    {
                        item: "interdimensional_bone",
                        chance: 45
                    },
                    {
                        item: "chaos_essence",
                        chance: 25
                    }
                ]
            },
            {
                id: "abyss_citadel_sovereign",
                name: "Suweren Otchłani",
                hp: 32940,
                attack: 923,
                gold: 120000,
                exp: 669000,
                isBoss: true,
                loot: [
                    {
                        item: "abyss_heart",
                        chance: 100
                    },
                    {
                        item: "chaos_essence",
                        chance: 80
                    },
                    {
                        item: "dark_matter",
                        chance: 70
                    }
                ]
            }
        ],

        completionRewards: {
            chanceItems: [
                { item: "upgrade_protection_stone", quantity: 1, chance: 0.35 }
            ],
            gold: 137000,
            exp: 764000,
            items: [
                {
                    item: "abyss_sovereign_trophy",
                    quantity: 1
                }
            ]
        }
    },

    deepPalace: {
        id: "deepPalace",
        name: "Pałac Głębin",
        icon: "🏛️",
        keyItemId: "deep_palace_key",
        recommendedLevel: 90,

        rooms: [
            {
                id: "sunken_gate_guardian",
                name: "Strażnik Zatopionej Bramy",
                hp: 9900,
                attack: 698,
                gold: 41000,
                exp: 222000,
                loot: [
                    {
                        item: "rusted_guard_medal",
                        chance: 60
                    },
                    {
                        item: "petrified_plate",
                        chance: 40
                    }
                ]
            },
            {
                id: "court_hydromancer",
                name: "Nadworny Hydromanta",
                hp: 12940,
                attack: 768,
                gold: 51700,
                exp: 281000,
                loot: [
                    {
                        item: "enchanted_shell",
                        chance: 60
                    },
                    {
                        item: "depth_essence",
                        chance: 35
                    }
                ]
            },
            {
                id: "royal_siren",
                name: "Królewska Syrena",
                hp: 16740,
                attack: 858,
                gold: 65400,
                exp: 357000,
                loot: [
                    {
                        item: "song_crystal",
                        chance: 55
                    },
                    {
                        item: "coral_heart",
                        chance: 40
                    }
                ]
            },
            {
                id: "palace_reef_colossus",
                name: "Kolos Pałacowych Raf",
                hp: 22120,
                attack: 956,
                gold: 83600,
                exp: 456000,
                loot: [
                    {
                        item: "living_coral_shard",
                        chance: 70
                    },
                    {
                        item: "coral_heart",
                        chance: 55
                    },
                    {
                        item: "depth_essence",
                        chance: 30
                    }
                ]
            },
            {
                id: "spectral_deep_king",
                name: "Widmowy Król Głębin",
                hp: 36340,
                attack: 1088,
                gold: 160000,
                exp: 880000,
                isBoss: true,
                loot: [
                    {
                        item: "leviathan_crown",
                        chance: 100
                    },
                    {
                        item: "depth_essence",
                        chance: 85
                    },
                    {
                        item: "coral_heart",
                        chance: 70
                    }
                ]
            }
        ],

        completionRewards: {
            chanceItems: [
                { item: "upgrade_protection_stone", quantity: 1, chance: 0.35 }
            ],
            gold: 182000,
            exp: 1020000,
            items: [
                {
                    item:
                        "spectral_deep_king_trophy",
                    quantity: 1
                }
            ]
        }
    },
    prismaticSpire: {
        id: "prismaticSpire",
        name: "Pryzmatyczna Iglica",
        icon: "💎",
        keyItemId: "crystal_spire_key",
        recommendedLevel: 100,

        rooms: [
            {
                id: "spire_crystal_sentinel",
                name: "Kryształowy Wartownik",
                hp: 11530,
                attack: 819,
                gold: 128000,
                exp: 704000,

                loot: [
                    {
                        item: "spire_armor_fragment",
                        chance: 60
                    },
                    {
                        item: "living_crystal",
                        chance: 40
                    }
                ]
            },

            {
                id: "prismatic_channeler",
                name: "Pryzmatyczny Kanałowiec",
                hp: 14480,
                attack: 883,
                gold: 158000,
                exp: 861000,

                loot: [
                    {
                        item: "unstable_crystal",
                        chance: 65
                    },
                    {
                        item: "prismatic_core",
                        chance: 35
                    }
                ]
            },

            {
                id: "geode_titan",
                name: "Tytan Geod",
                hp: 18210,
                attack: 959,
                gold: 192000,
                exp: 1060000,

                loot: [
                    {
                        item: "geode_heart",
                        chance: 55
                    },
                    {
                        item: "crystalline_sinew",
                        chance: 60
                    },
                    {
                        item: "mountain_essence",
                        chance: 30
                    }
                ]
            },

            {
                id: "spire_prismatic_guardian",
                name: "Strażnik Pryzmatycznego Tronu",
                hp: 24020,
                attack: 1035,
                gold: 237000,
                exp: 1310000,

                loot: [
                    {
                        item: "prismatic_scale",
                        chance: 70
                    },
                    {
                        item: "crystal_stinger",
                        chance: 55
                    },
                    {
                        item: "prismatic_core",
                        chance: 45
                    }
                ]
            },

            {
                id: "prismatic_spire_sovereign",
                name: "Władca Pryzmatycznej Iglicy",
                hp: 39750,
                attack: 1131,
                gold: 445000,
                exp: 2450000,
                isBoss: true,

                loot: [
                    {
                        item: "mountain_heart",
                        chance: 100
                    },
                    {
                        item: "prismatic_core",
                        chance: 85
                    },
                    {
                        item: "mountain_essence",
                        chance: 70
                    }
                ]
            }
        ],

        completionRewards: {
            chanceItems: [
                { item: "upgrade_protection_stone", quantity: 1, chance: 0.35 }
            ],
            gold: 543000,
            exp: 2930000,

            items: [
                {
                    item: "prismatic_spire_trophy",
                    quantity: 1
                }
            ]
        }
    },
    titanForge: {
        id: "titanForge",
        name: "Kuźnia Tytana",
        icon: "⚒️",
        keyItemId: "titan_forge_key",
        recommendedLevel: 110,

        rooms: [
            {
                id: "forge_sentry",
                name: "Wartownik Kuźni",
                hp: 13780,
                attack: 946,
                gold: 192000,
                exp: 986000,

                loot: [
                    {
                        item: "rusted_gear",
                        chance: 60
                    },
                    {
                        item: "deep_chitin_plate",
                        chance: 40
                    }
                ]
            },

            {
                id: "clockwork_overseer",
                name: "Nadzorca Mechanizmów",
                hp: 17250,
                attack: 1020,
                gold: 237000,
                exp: 1200000,

                loot: [
                    {
                        item: "clockwork_spring",
                        chance: 65
                    },
                    {
                        item: "dwarven_alloy",
                        chance: 35
                    }
                ]
            },

            {
                id: "slag_behemoth",
                name: "Behemot Żużla",
                hp: 21650,
                attack: 1108,
                gold: 288000,
                exp: 1480000,

                loot: [
                    {
                        item: "golem_slag_core",
                        chance: 55
                    },
                    {
                        item: "runed_plate",
                        chance: 60
                    },
                    {
                        item: "titan_forged_plating",
                        chance: 30
                    }
                ]
            },

            {
                id: "anvil_warden",
                name: "Strażnik Kowadła",
                hp: 28600,
                attack: 1196,
                gold: 355000,
                exp: 1830000,

                loot: [
                    {
                        item: "magma_anvil_shard",
                        chance: 70
                    },
                    {
                        item: "forgemaster_tongs",
                        chance: 55
                    },
                    {
                        item: "forge_ember",
                        chance: 45
                    }
                ]
            },

            {
                id: "ancient_forge_titan",
                name: "Pradawny Tytan Kuźni",
                hp: 47400,
                attack: 1304,
                gold: 668000,
                exp: 3430000,
                isBoss: true,

                loot: [
                    {
                        item: "forge_titan_heart",
                        chance: 100
                    },
                    {
                        item: "titan_forged_plating",
                        chance: 85
                    },
                    {
                        item: "forge_essence",
                        chance: 70
                    }
                ]
            }
        ],

        completionRewards: {
            chanceItems: [
                { item: "upgrade_protection_stone", quantity: 1, chance: 0.35 }
            ],
            gold: 815000,
            exp: 4100000,

            items: [
                {
                    item: "titan_forge_trophy",
                    quantity: 1
                }
            ]
        }
    },
    lightningCitadel: {
        id: "lightningCitadel",
        name: "Błyskawiczna Cytadela",
        icon: "⚡",
        keyItemId: "lightning_citadel_key",
        recommendedLevel: 120,

        rooms: [
            {
                id: "storm_sentinel",
                name: "Wartownik Nawałnicy",
                hp: 16000,
                attack: 1072,
                gold: 259000,
                exp: 1280000,

                loot: [
                    {
                        item: "storm_feather",
                        chance: 60
                    },
                    {
                        item: "sky_steel_rivet",
                        chance: 40
                    }
                ]
            },

            {
                id: "cloud_oracle",
                name: "Wyrocznia Chmur",
                hp: 20050,
                attack: 1158,
                gold: 320000,
                exp: 1560000,

                loot: [
                    {
                        item: "cloud_scale",
                        chance: 65
                    },
                    {
                        item: "vapor_fang",
                        chance: 35
                    }
                ]
            },

            {
                id: "thunder_colossus",
                name: "Kolos Gromów",
                hp: 25150,
                attack: 1256,
                gold: 389000,
                exp: 1920000,

                loot: [
                    {
                        item: "thunder_quill",
                        chance: 55
                    },
                    {
                        item: "static_core",
                        chance: 60
                    },
                    {
                        item: "tempest_shard",
                        chance: 30
                    }
                ]
            },

            {
                id: "gale_templar_captain",
                name: "Kapitan Templariuszy Wichru",
                hp: 33250,
                attack: 1356,
                gold: 479000,
                exp: 2380000,

                loot: [
                    {
                        item: "wind_forged_ingot",
                        chance: 70
                    },
                    {
                        item: "templar_halo",
                        chance: 55
                    },
                    {
                        item: "roc_eggshell",
                        chance: 45
                    }
                ]
            },

            {
                id: "citadel_stormlord",
                name: "Pan Błyskawicznej Cytadeli",
                hp: 55100,
                attack: 1476,
                gold: 902000,
                exp: 4460000,
                isBoss: true,

                loot: [
                    {
                        item: "storm_sovereign_heart",
                        chance: 100
                    },
                    {
                        item: "sovereign_stormplate",
                        chance: 85
                    },
                    {
                        item: "storm_essence",
                        chance: 70
                    }
                ]
            }
        ],

        completionRewards: {
            chanceItems: [
                { item: "upgrade_protection_stone", quantity: 1, chance: 0.35 }
            ],
            gold: 1100000,
            exp: 5300000,

            items: [
                {
                    item: "lightning_citadel_trophy",
                    quantity: 1
                }
            ]
        }
    }

};



