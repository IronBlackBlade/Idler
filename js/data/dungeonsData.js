const dungeons = {
    goblinHideout: {
        id: "goblinHideout",
        name: "Kryjówka Rabusiów z Arven",
        description: "Ufortyfikowany posterunek przy starym trakcie w Zielonym Pograniczu. Banda herszta napada na kupców i podróżnych z Arven.",
        icon: "🗝️",
        keyItemId: "goblin_hideout_key",
        recommendedLevel: 10,
        rooms: [
            {
                id: "goblin_watcher",
                roomName: "Zewnętrzna Strażnica",
                image: "assets/locations/dungeon_bandit_watchtower.webp",
                name: "Strażnik Rabusiów",
                hp: 309,
                attack: 25,
                gold: 62,
                exp: 185,
                loot: [
                    { item: "coin_pouch", chance: 35 },
                    { item: "goblin_blade_fragment", chance: 20 }
                ]
            },
            {
                id: "goblin_guard",
                roomName: "Magazyn Łupów",
                image: "assets/locations/dungeon_bandit_treasure_warehouse.webp",
                name: "Rabusiowy Łupieżca",
                hp: 453,
                attack: 32,
                gold: 91,
                exp: 265,
                loot: [
                    { item: "broken_shield", chance: 30 },
                    { item: "coin_pouch", chance: 45 }
                ]
            },
            {
                id: "goblin_shaman",
                roomName: "Koszary",
                image: "assets/locations/dungeon_bandit_barracks.webp",
                name: "Najemnik z Kryjówki",
                hp: 618,
                attack: 39,
                gold: 137,
                exp: 384,
                loot: [
                    { item: "goblin_blade_fragment", chance: 50 },
                    { item: "old_coin", chance: 20 }
                ]
            },
            {
                id: "goblin_brute",
                roomName: "Wewnętrzne Przejście",
                image: "assets/locations/dungeon_bandit_inner_passage.webp",
                name: "Egzekutor Herszta",
                hp: 879,
                attack: 50,
                gold: 199,
                exp: 542,
                loot: [
                    { item: "broken_shield", chance: 50 },
                    { item: "coin_pouch", chance: 65 }
                ]
            },
            {
                id: "goblin_king",
                roomName: "Kryjówka Herszta",
                image: "assets/locations/dungeon_bandit_chieftain_hall.webp",
                name: "Herszt Rabusiów",
                hp: 2637,
                attack: 80,
                gold: 463,
                exp: 1191,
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
            gold: 672,
            exp: 1488,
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
        name: "Gniazdo Głębinowych Pełzaczy",
        description: "Starsza sieć naturalnych tuneli odkryta przez górników pod Kamiennym Pograniczem. Po zaginięciach ekspedycji przejścia zamknięto. W głębi rozciąga się siedlisko agresywnych stworzeń jaskiniowych, które nie tworzą cywilizacji.",
        icon: "🕷️",
        keyItemId: "kobold_tunnels_key",
        recommendedLevel: 20,
        coverImage: "assets/locations/dungeon_deep_crawlers_nest.webp",
        rooms: [
            {
                id: "kobold_scout",
                roomName: "Szczelinowa Nora",
                image: "assets/locations/dungeon_deep_crawlers_crevice_nest.webp",
                name: "Szczelinowy Zwiadowca",
                hp: 631,
                attack: 68,
                gold: 291,
                exp: 793,
                loot: [
                    { item: "kobold_ear", chance: 50 },
                    { item: "cave_crystal", chance: 15 }
                ]
            },
            {
                id: "kobold_sapper",
                roomName: "Skalna Komora",
                image: "assets/locations/dungeon_deep_crawlers_rock_chamber.webp",
                name: "Skalny Pełzacz",
                hp: 947,
                attack: 77,
                gold: 408,
                exp: 1074,
                loot: [
                    { item: "kobold_pickaxe", chance: 45 },
                    { item: "cave_crystal", chance: 25 }
                ]
            },
            {
                id: "kobold_shaman",
                roomName: "Kryształowe Żerowisko",
                image: "assets/locations/dungeon_deep_crawlers_crystal_feeding_ground.webp",
                name: "Kryształowy Żerownik",
                hp: 1313,
                attack: 88,
                gold: 553,
                exp: 1432,
                loot: [
                    { item: "kobold_crown_fragment", chance: 35 },
                    { item: "cave_crystal", chance: 45 }
                ]
            },
            {
                id: "kobold_champion",
                roomName: "Głębinowe Legowisko",
                image: "assets/locations/dungeon_deep_crawlers_deep_lair.webp",
                name: "Głębinowy Łamacz",
                hp: 1789,
                attack: 103,
                gold: 728,
                exp: 1841,
                loot: [
                    { item: "kobold_crown_fragment", chance: 55 },
                    { item: "stone_core", chance: 30 }
                ]
            },
            {
                id: "kobold_tunnel_king",
                roomName: "Komnata Matriarchy",
                image: "assets/locations/dungeon_deep_crawlers_matriarch_chamber.webp",
                name: "Matriarcha Głębin",
                hp: 5367,
                attack: 165,
                gold: 1517,
                exp: 3683,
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
            gold: 2336,
            exp: 4868,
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
        name: "Krypta Ostatniego Przymierza",
        description: "Zamknięty kompleks pochówków dawnych dowódców i obrońców Cytadeli Ostatniego Przymierza. Zabezpieczenia krypty zawodzą, a wśród grobowców pojawiają się ożywione zbroje, nieumarli i duchy. Przyczyna trwania Ostatniego Strażnika pozostaje nieznana.",
        icon: "⚔️",
        keyItemId: "guardian_sanctum_key",
        recommendedLevel: 30,
        coverImage: "assets/locations/dungeon_alliance_crypt_antechamber.webp",
        rooms: [
            {
                id: "runic_sentinel",
                roomName: "Przedsionek Poległych",
                image: "assets/locations/dungeon_alliance_crypt_antechamber.webp",
                name: "Strażnik Grobowca",
                hp: 1247,
                attack: 122,
                gold: 1104,
                exp: 2720,
                loot: [
                    { item: "ancient_rune_fragment", chance: 50 },
                    { item: "spectral_essence", chance: 20 }
                ]
            },
            {
                id: "guardian_phantom",
                roomName: "Sala Grobowców",
                image: "assets/locations/dungeon_alliance_crypt_tomb_hall.webp",
                name: "Zmartwychwstały Żołnierz",
                hp: 1791,
                attack: 138,
                gold: 1524,
                exp: 3721,
                loot: [
                    { item: "spectral_essence", chance: 55 },
                    { item: "guardian_core", chance: 20 }
                ]
            },
            {
                id: "ancient_arbiter",
                roomName: "Galeria Dowódców",
                image: "assets/locations/dungeon_alliance_crypt_commanders_gallery.webp",
                name: "Widmowy Dowódca",
                hp: 2493,
                attack: 155,
                gold: 1997,
                exp: 4892,
                loot: [
                    { item: "guardian_core", chance: 40 },
                    { item: "ancient_rune_fragment", chance: 65 }
                ]
            },
            {
                id: "sanctum_colossus",
                roomName: "Zapieczętowana Krypta",
                image: "assets/locations/dungeon_alliance_crypt_sealed_crypt.webp",
                name: "Rycerz Przymierza",
                hp: 3389,
                attack: 175,
                gold: 2575,
                exp: 6347,
                loot: [
                    { item: "guardian_emblem", chance: 30 },
                    { item: "guardian_core", chance: 55 }
                ]
            },
            {
                id: "eternal_guardian",
                roomName: "Komnata Ostatniego Obrońcy",
                image: "assets/locations/dungeon_alliance_crypt_last_defender_chamber.webp",
                name: "Ostatni Strażnik",
                hp: 10167,
                attack: 280,
                gold: 5518,
                exp: 13600,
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
            gold: 7358,
            exp: 16320,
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
        name: "Opuszczona Strażnica Białych Rubieży",
        description: "Dawna strażnica na skraju Białych Rubieży. Jej brama, koszary i sale dowodzenia zostały opuszczone, a mróz i śnieg przejęły kamienne korytarze. W głębi kompleksu czai się Lodowy Namiestnik.",
        icon: "❄️",
        keyItemId: "frost_citadel_key",
        recommendedLevel: 45,
        coverImage: "assets/locations/dungeon_abandoned_watchtower.webp",
        rooms: [
            {
                id: "ice_warg",
                roomName: "Zamarznięta Brama",
                image: "assets/locations/dungeon_abandoned_watchtower_gate.webp",
                name: "Lodowy Wilkor",
                hp: 2351,
                attack: 194,
                gold: 4333,
                exp: 10268,
                loot: [
                    { item: "ice_wolf_fur", chance: 55 },
                    { item: "frost_essence", chance: 35 }
                ]
            },
            {
                id: "wild_frost_guardian",
                roomName: "Opuszczone Koszary",
                image: "assets/locations/dungeon_abandoned_watchtower_barracks.webp",
                name: "Zdziczały Strażnik",
                hp: 3232,
                attack: 213,
                gold: 5696,
                exp: 13510,
                loot: [
                    { item: "frozen_chain", chance: 50 },
                    { item: "frozen_bone", chance: 35 }
                ]
            },
            {
                id: "frost_crawler",
                roomName: "Lodowe Korytarze",
                image: "assets/locations/dungeon_abandoned_watchtower_ice_corridors.webp",
                name: "Szronowy Pełzacz",
                hp: 4298,
                attack: 237,
                gold: 7583,
                exp: 17686,
                loot: [
                    { item: "frost_essence", chance: 70 },
                    { item: "ice_elemental_core", chance: 35 }
                ]
            },
            {
                id: "frost_knight",
                roomName: "Sala Dowodzenia",
                image: "assets/locations/dungeon_abandoned_watchtower_command_hall.webp",
                name: "Lodowy Rycerz",
                hp: 5799,
                attack: 267,
                gold: 9749,
                exp: 23336,
                loot: [
                    { item: "frozen_chain", chance: 60 },
                    { item: "frost_giant_shard", chance: 50 }
                ]
            },
            {
                id: "ice_regent",
                roomName: "Dziedziniec Lodowego Władcy",
                image: "assets/locations/dungeon_abandoned_watchtower_ice_lord_courtyard.webp",
                name: "Lodowy Namiestnik",
                hp: 17397,
                attack: 427,
                gold: 20616,
                exp: 51339,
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
            gold: 24460,
            exp: 58340,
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
        coverImage: "assets/locations/dungeon_volcano_over_lava.webp",
        rooms: [
            {
                id: "ember_stalker",
                roomName: "Popielny Przedsionek",
                image: "assets/locations/dungeon_volcano_entrance.webp",
                name: "Popielny Skarabeusz",
                hp: 3359,
                attack: 276,
                gold: 15805,
                exp: 37240,
                loot: [
                    { item: "magma_golem_plate", chance: 55 },
                    { item: "ember_essence", chance: 45 }
                ]
            },
            {
                id: "magma_warrior",
                roomName: "Sala Obsydianowych Kolumn",
                image: "assets/locations/dungeon_volcano_ruins.webp",
                name: "Obsydianowy Rozpruwacz",
                hp: 4648,
                attack: 302,
                gold: 20649,
                exp: 48247,
                loot: [
                    { item: "lava_hound_hide", chance: 60 },
                    { item: "obsidian_shard", chance: 35 }
                ]
            },
            {
                id: "obsidian_sage",
                roomName: "Korytarze Magmy",
                image: "assets/locations/dungeon_volcano_hall.webp",
                name: "Lawowy Pełzacz",
                hp: 6144,
                attack: 330,
                gold: 27017,
                exp: 62543,
                loot: [
                    { item: "magma_core", chance: 45 },
                    { item: "volcanic_heart_fragment", chance: 35 }
                ]
            },
            {
                id: "inferno_colossus",
                roomName: "Komnata Płomiennych Pieczęci",
                image: "assets/locations/dungeon_volcano_seal.webp",
                name: "Strażnik Żaru",
                hp: 8290,
                attack: 364,
                gold: 34929,
                exp: 80770,
                loot: [
                    { item: "magma_core", chance: 65 },
                    { item: "obsidian_shard", chance: 60 }
                ]
            },
            {
                id: "flame_tyrant",
                roomName: "Serce Komory",
                image: "assets/locations/dungeon_volcano_boss_arena.webp",
                name: "Władca Magmy",
                hp: 24870,
                attack: 582,
                gold: 71402,
                exp: 167258,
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
            gold: 82788,
            exp: 198708,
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
        name: "Forteca Pękniętej Rzeczywistości",
        description: "Tajemnicza fortyfikacja na obszarze dotkniętym Wielkim Rozdarciem. Fragmenty murów unoszą się nad ziemią, a układ wnętrza nie odpowiada architekturze widocznej z zewnątrz. Nie wiadomo, kto ją zbudował.",
        icon: "🏰",
        coverImage: "assets/locations/dungeon_fractured_fortress.webp",
        keyItemId: "abyss_citadel_key",
        recommendedLevel: 80,

        rooms: [
            {
                id: "memory_keeper",
                roomName: "Pęknięta Brama",
                image: "assets/locations/dungeon_fractured_fortress_broken_gate.webp",
                name: "Rozdarci Wędrowcy",
                hp: 4926,
                attack: 391,
                gold: 45116,
                exp: 76735,
                loot: [
                    { item: "memory_fragment", chance: 65 },
                    { item: "crystallized_thought", chance: 40 }
                ]
            },
            {
                id: "rift_stalker",
                roomName: "Sala Zniekształceń",
                image: "assets/locations/dungeon_fractured_fortress_distortions.webp",
                name: "Przestrzenny Łowca",
                hp: 6328,
                attack: 429,
                gold: 56432,
                exp: 97577,
                loot: [
                    { item: "dimensional_thread", chance: 65 },
                    { item: "spatial_gland", chance: 35 }
                ]
            },
            {
                id: "void_seer",
                roomName: "Rozdarty Dziedziniec",
                image: "assets/locations/dungeon_fractured_fortress_shattered_courtyard.webp",
                name: "Odłamek Strażnika",
                hp: 8194,
                attack: 476,
                gold: 71370,
                exp: 122208,
                loot: [
                    { item: "astral_pupil", chance: 55 },
                    { item: "dark_matter", chance: 40 }
                ]
            },
            {
                id: "chaos_colossus",
                roomName: "Komnata Echa",
                image: "assets/locations/dungeon_fractured_fortress_echo_chamber.webp",
                name: "Zniekształcony Obrońca",
                hp: 11272,
                attack: 535,
                gold: 92042,
                exp: 158681,
                loot: [
                    { item: "rift_core", chance: 60 },
                    { item: "interdimensional_bone", chance: 45 },
                    { item: "chaos_essence", chance: 25 }
                ]
            },
            {
                id: "abyss_citadel_sovereign",
                roomName: "Serce Fortecy",
                image: "assets/locations/dungeon_fractured_fortress_heart.webp",
                name: "Strażnik Rozdarcia",
                hp: 33816,
                attack: 856,
                gold: 181066,
                exp: 316887,
                isBoss: true,
                loot: [
                    { item: "abyss_heart", chance: 100 },
                    { item: "chaos_essence", chance: 80 },
                    { item: "dark_matter", chance: 70 }
                ]
            }
        ],

        completionRewards: {
            chanceItems: [
                { item: "upgrade_protection_stone", quantity: 1, chance: 0.35 }
            ],
            gold: 206717,
            exp: 361886,
            items: [
                { item: "abyss_sovereign_trophy", quantity: 1 }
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
                hp: 4929,
                attack: 390,
                gold: 44946,
                exp: 76789,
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
                hp: 6443,
                attack: 429,
                gold: 56675,
                exp: 97197,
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
                hp: 8335,
                attack: 479,
                gold: 71694,
                exp: 123485,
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
                hp: 11013,
                attack: 534,
                gold: 91645,
                exp: 157729,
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
                hp: 33039,
                attack: 854,
                gold: 175398,
                exp: 304389,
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
            gold: 199515,
            exp: 352815,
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
                hp: 6610,
                attack: 559,
                gold: 229863,
                exp: 167958,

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
                hp: 8301,
                attack: 603,
                gold: 283737,
                exp: 205415,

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
                hp: 10439,
                attack: 655,
                gold: 344794,
                exp: 252891,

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
                hp: 13770,
                attack: 707,
                gold: 425606,
                exp: 312536,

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
                hp: 41310,
                attack: 1131,
                gold: 799133,
                exp: 584513,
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
            gold: 975122,
            exp: 699030,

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
                hp: 8640,
                attack: 618,
                gold: 345600,
                exp: 254035,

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
                hp: 10815,
                attack: 667,
                gold: 426600,
                exp: 309170,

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
                hp: 13574,
                attack: 724,
                gold: 518400,
                exp: 381310,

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
                hp: 17931,
                attack: 782,
                gold: 639000,
                exp: 471485,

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
                hp: 53793,
                attack: 1251,
                gold: 1202400,
                exp: 883712,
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
            gold: 1467000,
            exp: 1056332,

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
                hp: 10500,
                attack: 780,
                gold: 466093,
                exp: 330936,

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
                hp: 13000,
                attack: 840,
                gold: 575867,
                exp: 403328,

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
                hp: 16200,
                attack: 905,
                gold: 700039,
                exp: 496403,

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
                hp: 20000,
                attack: 975,
                gold: 862001,
                exp: 615333,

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
                hp: 60000,
                attack: 1560,
                gold: 1623226,
                exp: 1153104,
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
            gold: 1979544,
            exp: 1370280,

            items: [
                {
                    item: "lightning_citadel_trophy",
                    quantity: 1
                }
            ]
        }
    }

};



