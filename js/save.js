function saveGame() {

    // Nie nadpisuj oryginalnego zapisu, jeśli ostatnie ładowanie było
    // nieudane albo zapis pochodzi z nowszej wersji gry.
    if (window.idlerSaveLoadBlocked === true) {
        return false;
    }

    /* Niezatwierdzone punkty umiejętności nie trafiają do zapisu. */
    if (
        typeof isSkillPlanActive === "function" &&
        isSkillPlanActive()
    ) {
        return withSkillPlanReversed(saveGame);
    }

    if (
        window
            .idlerShouldReloadAfterBackground ===
        true ||
        window
            .idlerIsReloadingAfterBackground ===
        true ||
        (
            document.visibilityState ===
            "hidden" &&
            Number(
                window
                    .idlerBackgroundStartedAt
            ) > 0
        )
    ) {
        return;
    }

    if (
        typeof checkJournalAchievements ===
        "function"
    ) {
        checkJournalAchievements();
    }

    const questProgress = quests.map(quest => {
        return {
            id: quest.id,
            currentKills: quest.currentKills || 0,
            completed: quest.completed === true,
            claimed: quest.claimed === true
        };
    });

    const saveData = {
        saveVersion: SAVE_VERSION,
        currentActivity:
            getCurrentActivityTypeForSave(),

        player: player,
        enemy: enemy,
        quests: questProgress,

        combatLogMessages:
            typeof combatLogMessages !==
                "undefined" &&
                Array.isArray(
                    combatLogMessages
                )
                ? combatLogMessages.slice(-(typeof COMBAT_LOG_MAX_ENTRIES !== "undefined" ? COMBAT_LOG_MAX_ENTRIES : 50))
                : [],

        time: Date.now(),
        // Czas serwera w chwili zapisu (gdy znamy go): pozwala liczyć nieobecność bez zegara systemowego.
        serverTime:
            typeof isGameTimeSynced === "function" && isGameTimeSynced()
                ? Math.round(getGameNow())
                : null,
        isFighting: isFighting
    };

    const serializedSave = JSON.stringify(saveData);

    try {
        const previousSave = localStorage.getItem("idler_save");
        const lastBackupAt = Number(localStorage.getItem("idler_save_backup_at")) || 0;
        if (previousSave && Date.now() - lastBackupAt >= 5 * 60 * 1000) {
            try {
                const parsedPrevious = JSON.parse(previousSave);
                if (parsedPrevious && typeof parsedPrevious === "object" && !Array.isArray(parsedPrevious)) {
                    try {
                        localStorage.setItem("idler_save_auto_backup", previousSave);
                        localStorage.setItem("idler_save_backup_at", String(Date.now()));
                    } catch (backupError) {
                        // Brak miejsca na kopię nie może blokować próby właściwego zapisu.
                        console.warn("Nie udało się odświeżyć kopii bezpieczeństwa zapisu:", backupError);
                    }
                }
            } catch (backupError) {
                // Nie kopiujemy uszkodzonego zapisu do kopii bezpieczeństwa.
            }
        }
        // localStorage.setItem jest atomowe: przy błędzie stary zapis pozostaje.
        localStorage.setItem("idler_save", serializedSave);
        window.idlerLastSaveError = null;
        if (typeof refreshSaveTransferUi === "function") {
            refreshSaveTransferUi();
        }
        console.log("💾 Gra zapisana");
        return true;
    } catch (error) {
        window.idlerLastSaveError = error;
        console.error("Nie udało się zapisać gry. Poprzedni zapis pozostaje nienaruszony:", error);
        if (typeof showNotification === "function") {
            showNotification("Nie udało się zapisać gry. Sprawdź wolne miejsce w przeglądarce.", "error");
        }
        return false;
    }
}

function loadGame() {
    window.idlerSaveLoadBlocked = false;
    window.idlerSaveLoadBlockReason = null;
    let savedJson;
    try {
        savedJson = localStorage.getItem("idler_save");
    } catch (error) {
        window.idlerSaveLoadBlocked = true;
        window.idlerSaveLoadBlockReason = "storage-unavailable";
        window.idlerLastSaveError = error;
        console.error("Nie udało się odczytać zapisu z pamięci przeglądarki. Autozapis został zablokowany:", error);
        if (typeof showNotification === "function") {
            showNotification("Nie można odczytać zapisu z pamięci przeglądarki. Nie zamykaj gry ani nie czyść danych witryny.", "error");
        }
        return false;
    }

    if (!savedJson) {
        // Nowa postać: domyślne HP/mana mogą przekraczać maksimum z atrybutów.
        try {
            const d = getDerivedStats();
            player.hp = d.maxHp;
            player.mana = d.maxMana;
        } catch (e) {}
        return true;
    }

    let rawSaveData;
    let saveData;

    try {
        rawSaveData = JSON.parse(savedJson);
        if (!rawSaveData || typeof rawSaveData !== "object" || Array.isArray(rawSaveData)) {
            throw new Error("Nieprawidłowa struktura zapisu.");
        }
        if (typeof isSaveFromNewerVersion === "function" && isSaveFromNewerVersion(rawSaveData)) {
            window.idlerSaveLoadBlocked = true;
            window.idlerSaveLoadBlockReason = "newer-version";
            console.error("Zapis pochodzi z nowszej wersji gry. Zapis został zablokowany, aby nie utracić danych.");
            if (typeof showNotification === "function") {
                showNotification("Ten zapis pochodzi z nowszej wersji Velmory. Zaktualizuj grę; zapis nie został zmieniony.", "error");
            }
            return false;
        }
        if (!rawSaveData.player || typeof rawSaveData.player !== "object" || Array.isArray(rawSaveData.player)) {
            throw new Error("Zapis nie zawiera prawidłowych danych postaci.");
        }
        saveData = migrateSaveData(rawSaveData);
    } catch (error) {
        window.idlerSaveLoadBlocked = true;
        window.idlerSaveLoadBlockReason = "invalid-save";
        console.error("Nie udało się odczytać zapisu gry. Oryginalny zapis został zachowany:", error);
        if (typeof showNotification === "function") {
            showNotification("Zapis gry jest uszkodzony lub niekompletny. Oryginalne dane zostały zachowane; autozapis jest wyłączony.", "error");
        }
        return false;
    }

    Object.assign(player, saveData.player);

    if (typeof refundRemovedOutfitRelic === "function") {
        refundRemovedOutfitRelic();
    }

    // Zapisy sprzed zakładanych strojów: strój działał sam, więc kopiący dalej go nosi.
    if (player.wornOutfit === undefined && player.mining?.isMining && player.outfits?.mining > 0) {
        player.wornOutfit = "mining";
    }

    // Scal historyczne duplikaty stosów i odrzuć nieprawidłowe ilości.
    if (typeof normalizeInventoryStacks === "function") {
        normalizeInventoryStacks();
    }

    // Towarzysze: migracja starego systemu (karmienie/wzrost → Bond EXP) przy wczytaniu.
    if (
        player.companions &&
        typeof normalizeCompanionState === "function"
    ) {
        player.companions = normalizeCompanionState(player.companions);
    }

    if (
        player.customEquipment &&
        typeof player.customEquipment === "object"
    ) {
        Object.entries(
            player.customEquipment
        ).forEach(
            ([itemId, customItem]) => {
                if (customItem) {
                    items[itemId] =
                        customItem;
                }
            }
        );
    }

    const loadedLocation =
        typeof locations !==
            "undefined"
            ? locations[
            player.location
            ]
            : null;

    const loadedPlayerLevel =
        Math.max(
            1,
            Math.floor(
                Number(player.level) ||
                1
            )
        );

    const loadedRequiredLevel =
        Math.max(
            1,
            Number(
                loadedLocation
                    ?.requiredLevel
            ) || 1
        );

    if (
        !loadedLocation ||
        loadedPlayerLevel <
        loadedRequiredLevel
    ) {
        player.location =
            "forest";

        player.isFighting =
            false;

        player.isBossFight =
            false;

        if (saveData.player) {
            saveData.player.location =
                "forest";

            saveData.player.isFighting =
                false;

            saveData.player.isBossFight =
                false;
        }

        saveData.isFighting =
            false;

        if (
            saveData.currentActivity ===
            "combat"
        ) {
            saveData.currentActivity =
                null;
        }
    }

    if (saveData.enemy) {
        Object.assign(enemy, saveData.enemy);
    }

    if (
        typeof combatLogMessages !==
        "undefined" &&
        Array.isArray(
            combatLogMessages
        )
    ) {
        /*
         * Czyścimy obecną tablicę bez
         * tworzenia nowej. Zadziała również,
         * gdy tablica została utworzona
         * przez const.
         */
        combatLogMessages.length = 0;

        if (
            Array.isArray(
                saveData.combatLogMessages
            )
        ) {
            combatLogMessages.push(
                ...saveData
                    .combatLogMessages
                    .slice(-30)
            );
        }
    }

    if (!Array.isArray(player.systemLog)) {
        player.systemLog = [];
    }

    if (!Array.isArray(player.timedEffects)) {
        player.timedEffects = [];
    }

    if (
        typeof removeExpiredTimedEffects ===
        "function"
    ) {
        removeExpiredTimedEffects();
    }

    if (
        typeof ensureMiningState ===
        "function"
    ) {
        ensureMiningState();
    }

    if (
        typeof ensureHerbalismState ===
        "function"
    ) {
        ensureHerbalismState();
    }

    if (
        typeof ensureFishingState ===
        "function"
    ) {
        ensureFishingState();
    }

    if (
        typeof ensureAlchemyState ===
        "function"
    ) {
        ensureAlchemyState();
    }

    if (
        typeof ensureCookingState ===
        "function"
    ) {
        ensureCookingState();
    }

    if (
        typeof ensureGardenState ===
        "function"
    ) {
        ensureGardenState();
    }

    if (
        typeof ensureCraftingState ===
        "function"
    ) {
        ensureCraftingState();
    }

    if (typeof migrateCodexFromLegacySave === "function") {
        migrateCodexFromLegacySave();
    }

    if (
        typeof ensureDungeonState ===
        "function"
    ) {
        ensureDungeonState();
    }
    if (
        typeof ensureJournalState ===
        "function"
    ) {
        ensureJournalState();
    }

    if (
        typeof syncJournalMaterialsFromInventory ===
        "function"
    ) {
        syncJournalMaterialsFromInventory();
    }

    let loadedActivityType =
        resolveLoadedActivityType(
            saveData
        );

    normalizeLoadedActivityState(
        loadedActivityType
    );

    // Przywracanie postępu zadań
    if (Array.isArray(saveData.quests)) {
        saveData.quests.forEach(savedQuest => {
            const currentQuest = quests.find(quest => {
                return quest.id === savedQuest.id;
            });

            if (!currentQuest) {
                return;
            }

            currentQuest.currentKills =
                savedQuest.currentKills || 0;

            currentQuest.completed =
                savedQuest.completed === true;

            currentQuest.claimed =
                savedQuest.claimed === true;

            if (
                currentQuest.currentKills >
                currentQuest.requiredKills
            ) {
                currentQuest.currentKills =
                    currentQuest.requiredKills;
            }
        });
    }

    // Zgodność ze starszymi zapisami

    if (
        !player.professionTools ||
        typeof player.professionTools !==
        "object" ||
        Array.isArray(
            player.professionTools
        )
    ) {
        player.professionTools = {};
    }

    const defaultProfessionTools = {
        pickaxe: null,
        sickle: null,
        fishingRod: null,
        alchemyKit: null,
        cookingTools: null,
        craftingHammer: null
    };

    Object.keys(
        defaultProfessionTools
    ).forEach(toolSlot => {
        if (
            player.professionTools[
            toolSlot
            ] === undefined
        ) {
            player.professionTools[
                toolSlot
            ] =
                defaultProfessionTools[
                toolSlot
                ];
        }
    });

    if (
        typeof ensureEquipmentLoadouts ===
        "function"
    ) {
        ensureEquipmentLoadouts();
    } else if (
        !player.equipmentLoadouts ||
        typeof player.equipmentLoadouts !==
        "object" ||
        Array.isArray(
            player.equipmentLoadouts
        )
    ) {
        player.equipmentLoadouts = {
            combat: null,
            mining: null,
            herbalism: null,
            hunting: null
        };
    }

    if (player.skillPoints === undefined) {
        player.skillPoints = 0;
    }

    if (
        player.skillResetCount ===
        undefined
    ) {
        player.skillResetCount = 0;
    }
    if (
        player.skillGoldSpent ===
        undefined
    ) {
        player.skillGoldSpent = 0;
    }
    if (player.attributePoints === undefined) {
        player.attributePoints = 0;
    }

    if (!player.skills) {
        player.skills = {};
    }

    if (
        player.selectedWarriorCapstone ===
        undefined
    ) {
        const unlockedCapstones = [
            "berserker",
            "hemorrhage",
            "second_wind"
        ].filter(skillId => {
            return (
                Number(
                    player.skills[
                    skillId
                    ]
                ) || 0
            ) > 0;
        });

        player.selectedWarriorCapstone =
            unlockedCapstones.length ===
                1
                ? unlockedCapstones[0]
                : null;
    }

    if (
        ![
            "berserker",
            "hemorrhage",
            "second_wind"
        ].includes(
            player.selectedWarriorCapstone
        ) ||
        (
            Number(
                player.skills[
                player
                    .selectedWarriorCapstone
                ]
            ) || 0
        ) <= 0
    ) {
        player.selectedWarriorCapstone =
            null;
    }

    if (
        player.selectedHunterCapstone ===
        undefined
    ) {
        const unlockedHunterCapstones = [
            "sniper",
            "arrow_storm",
            "tracker"
        ].filter(skillId => {
            return (
                Number(
                    player.skills[
                    skillId
                    ]
                ) || 0
            ) > 0;
        });

        player.selectedHunterCapstone =
            unlockedHunterCapstones.length ===
                1
                ? unlockedHunterCapstones[0]
                : null;
    }

    if (
        ![
            "sniper",
            "arrow_storm",
            "tracker"
        ].includes(
            player.selectedHunterCapstone
        ) ||
        (
            Number(
                player.skills[
                player
                    .selectedHunterCapstone
                ]
            ) || 0
        ) <= 0
    ) {
        player.selectedHunterCapstone =
            null;
    }

    if (
        player.selectedMageCapstone ===
        undefined
    ) {
        const unlockedMageCapstones = [
            "overload",
            "mana_overflow",
            "arcane_rebirth"
        ].filter(skillId => {
            return (
                Number(
                    player.skills[
                    skillId
                    ]
                ) || 0
            ) > 0;
        });

        player.selectedMageCapstone =
            unlockedMageCapstones.length ===
                1
                ? unlockedMageCapstones[0]
                : null;
    }

    if (
        ![
            "overload",
            "mana_overflow",
            "arcane_rebirth"
        ].includes(
            player.selectedMageCapstone
        ) ||
        (
            Number(
                player.skills[
                player
                    .selectedMageCapstone
                ]
            ) || 0
        ) <= 0
    ) {
        player.selectedMageCapstone =
            null;
    }

    if (
        player.selectedGuardianCapstone ===
        undefined
    ) {
        const unlockedGuardianCapstones = [
            "fortress",
            "spiked_bulwark",
            "unyielding"
        ].filter(skillId => {
            return (
                Number(
                    player.skills[
                    skillId
                    ]
                ) || 0
            ) > 0;
        });

        player.selectedGuardianCapstone =
            unlockedGuardianCapstones.length ===
                1
                ? unlockedGuardianCapstones[0]
                : null;
    }

    if (
        ![
            "fortress",
            "spiked_bulwark",
            "unyielding"
        ].includes(
            player.selectedGuardianCapstone
        ) ||
        (
            Number(
                player.skills[
                player
                    .selectedGuardianCapstone
                ]
            ) || 0
        ) <= 0
    ) {
        player.selectedGuardianCapstone =
            null;
    }

    if (
        player.selectedRogueCapstone ===
        undefined
    ) {
        const unlockedRogueCapstones = [
            "executioner",
            "blade_dance",
            "deadly_venom"
        ].filter(skillId => {
            return (
                Number(
                    player.skills[
                    skillId
                    ]
                ) || 0
            ) > 0;
        });

        player.selectedRogueCapstone =
            unlockedRogueCapstones.length ===
                1
                ? unlockedRogueCapstones[0]
                : null;
    }

    if (
        ![
            "executioner",
            "blade_dance",
            "deadly_venom"
        ].includes(
            player.selectedRogueCapstone
        ) ||
        (
            Number(
                player.skills[
                player
                    .selectedRogueCapstone
                ]
            ) || 0
        ) <= 0
    ) {
        player.selectedRogueCapstone =
            null;
    }

    if (!player.selectedSpells) {
        player.selectedSpells = {
            offensive: null,
            defensive: null
        };
    }

    if (!player.spellCooldowns) {
        player.spellCooldowns = {};
    }

    if (!player.activeEffects) {
        player.activeEffects = {
            arcaneBarrierUntil: 0
        };
    }

    if (player.activeEffects.arcaneBarrierUntil === undefined) {
        player.activeEffects.arcaneBarrierUntil = 0;
    }

    if (
        player.activeEffects
            .manaShieldUntil ===
        undefined
    ) {
        player.activeEffects
            .manaShieldUntil = 0;
    }

    if (
        player.activeEffects
            .regenerationUntil ===
        undefined
    ) {
        player.activeEffects
            .regenerationUntil = 0;
    }

    if (
        player.activeEffects
            .regenerationNextTickAt ===
        undefined
    ) {
        player.activeEffects
            .regenerationNextTickAt = 0;
    }

    if (
        player.activeEffects
            .regenerationTickMilliseconds ===
        undefined
    ) {
        player.activeEffects
            .regenerationTickMilliseconds = 1000;
    }

    if (
        player.activeEffects
            .regenerationHealingPerTick ===
        undefined
    ) {
        player.activeEffects
            .regenerationHealingPerTick = 0;
    }

    if (
        player.activeEffects
            .mirrorImageUntil ===
        undefined
    ) {
        player.activeEffects
            .mirrorImageUntil = 0;
    }

    if (
        player.activeEffects
            .mirrorImageCharges ===
        undefined
    ) {
        player.activeEffects
            .mirrorImageCharges = 0;
    }

    if (
        !player.activeEffects.potionEffects ||
        typeof player.activeEffects.potionEffects !==
        "object"
    ) {
        player.activeEffects.potionEffects = {};
    }

    const oldCombatDamageEffect =
        player.activeEffects.potionEffects[
        "combat_damage"
        ];

    if (
        oldCombatDamageEffect &&
        !player.activeEffects.potionEffects[
        "melee_weapon_damage"
        ]
    ) {
        player.activeEffects.potionEffects[
            "melee_weapon_damage"
        ] = oldCombatDamageEffect;
    }

    delete player.activeEffects
        .potionEffects[
        "combat_damage"
    ];

    if (!player.inventory) {
        player.inventory = [];
    }

    if (
        typeof migrateToSingleRingSlot ===
        "function"
    ) {
        migrateToSingleRingSlot();
    }

    if (typeof migrateLegacyClassSkills === "function") {
        migrateLegacyClassSkills();
    }

    if (typeof migrateRemovedGatheringSkills === "function") {
        migrateRemovedGatheringSkills();
    }

    if (typeof sanitizeProfessionSkills === "function") {
        sanitizeProfessionSkills();
    }

    if (typeof migrateMageOnlySpells === "function") {
        migrateMageOnlySpells();
    }

    if (
        !player.lockedInventoryItems ||
        typeof player.lockedInventoryItems !==
        "object" ||
        Array.isArray(
            player.lockedInventoryItems
        )
    ) {
        player.lockedInventoryItems = {};
    }

    if (!player.unlockedRecipes) {
        player.unlockedRecipes = [];
    }

    if (!player.locationProgress) {
        player.locationProgress = {};
    }

    player.level = Math.max(
        1,
        Math.floor(
            player.level || 1
        )
    );

    player.expToNextLevel =
        getExpToNextLevel(
            player.level
        );

    const derived = getDerivedStats();

    if (player.hp === undefined) {
        player.hp = derived.maxHp;
    }

    if (player.hp > derived.maxHp) {
        player.hp = derived.maxHp;
    }

    if (player.mana === undefined) {
        player.mana = derived.maxMana;
    }

    if (player.mana > derived.maxMana) {
        player.mana = derived.maxMana;
    }

    const saveTime =
        saveData.time || Date.now();

    /*
     * Nieobecność: mniejsza z dwóch wartości, gdy znamy czas serwera
     * (przestawienie zegara do przodu nie daje dodatkowych nagród).
     */
    const offlineInfo =
        typeof calculateOfflineSeconds === "function"
            ? calculateOfflineSeconds({
                savedAt: saveTime,
                nowTime: Date.now(),
                savedServerTime: saveData.serverTime,
                serverNow:
                    typeof isGameTimeSynced === "function" && isGameTimeSynced()
                        ? getGameNow()
                        : null
            })
            : {
                seconds: Math.max(0, Math.floor((Date.now() - saveTime) / 1000)),
                source: "clock"
            };

    const offlineSeconds = offlineInfo.seconds;

    let offlineSummary = null;

    let simulatedSeconds = offlineSeconds;
    let simulatedStartedAt =
        // Gdy czas serwera skrócił nieobecność, moduły offline liczą od przesuniętego początku.
        offlineInfo.source === "server"
            ? Date.now() - offlineSeconds * 1000
            : saveTime;

    /*
     * Bohater zginął przed zamknięciem gry: czekanie na odrodzenie trwa dalej.
     * Za czas, gdy leżał, nie ma nagród z walki.
     */
    let pendingRespawn = null;
    const respawnEndsAt = Number(player.respawnEndsAt) || 0;

    if (respawnEndsAt > 0) {
        const diedInDungeon = player.respawnFromDungeon === true;

        if (respawnEndsAt > Date.now()) {
            // Najdłużej tyle, ile wynosi limit czasu odrodzenia.
            pendingRespawn = {
                endsAt: Math.min(respawnEndsAt, Date.now() + 90000),
                diedInDungeon
            };
            player.hp = 0;

            if (loadedActivityType === "combat") {
                simulatedSeconds = 0;
            }
        } else {
            delete player.respawnEndsAt;
            delete player.respawnFromDungeon;
            player.hp = derived.maxHp;
            player.mana = derived.maxMana;

            // Po śmierci w lochu wracamy do aktywności sprzed wyprawy.
            const returnActivity = diedInDungeon
                ? player.dungeonReturnActivity || null
                : null;

            if (diedInDungeon) {
                player.dungeonReturnActivity = null;
            }

            if (returnActivity && !loadedActivityType) {
                loadedActivityType = returnActivity;

                if (typeof restoreActivityStateForOffline === "function") {
                    restoreActivityStateForOffline(returnActivity);
                }
            }

            if (returnActivity || loadedActivityType === "combat") {
                simulatedStartedAt = Math.max(simulatedStartedAt, respawnEndsAt);
                simulatedSeconds = Math.max(
                    0,
                    Math.min(offlineSeconds, Math.floor((Date.now() - simulatedStartedAt) / 1000))
                );
            }
        }
    }

    if (simulatedSeconds > 0) {
        offlineSummary =
            simulateOfflineProgress(
                simulatedSeconds,
                loadedActivityType,
                simulatedStartedAt
            );
    }

    // Loch ukończony offline: wracamy do aktywności sprzed lochu.
    if (window.__offlineResumeActivity) {
        loadedActivityType =
            window.__offlineResumeActivity.type || null;
        window.__offlineResumeActivity = null;
    }

    if (
        typeof checkLevelUp ===
        "function"
    ) {
        checkLevelUp();
    }

    render();

    if (
        typeof renderCombatLog ===
        "function"
    ) {
        renderCombatLog();
    }

    resumeLoadedActivity(
        loadedActivityType
    );

    if (pendingRespawn && typeof resumeRespawnCooldown === "function") {
        resumeRespawnCooldown(pendingRespawn.endsAt, pendingRespawn.diedInDungeon);
    }

    if (offlineSummary) {
        /*
         * Od razu utrwalamy nagrody,
         * aby odświeżenie strony nie
         * naliczyło ich ponownie.
         */
        saveGame();

        if (
            typeof showOfflineSummary ===
            "function" &&
            typeof shouldDisplayOfflineSummary ===
            "function" &&
            shouldDisplayOfflineSummary(
                offlineSummary,
                offlineSeconds
            )
        ) {
            showOfflineSummary(
                offlineSummary
            );
        }
    }

    return true;
}

function startAutoSave() {
    if (window.idlerSaveLoadBlocked === true) {
        console.warn("Autozapis wyłączony: nie udało się bezpiecznie wczytać istniejącego zapisu.");
        return null;
    }
    return setInterval(() => {
        saveGame();
    }, 5000);
}


function resetGame() {
    if (typeof stopMining === "function") {
        stopMining(false);
    }

    stopFight(false);

    localStorage.removeItem("idler_save");
    localStorage.removeItem("idler_save_backup");
    localStorage.removeItem("idler_save_backup_at");
    localStorage.removeItem("idler_save_auto_backup");
    window.idlerSaveLoadBlocked = false;
    window.idlerSaveLoadBlockReason = null;
    localStorage.removeItem("idler_current_screen");

    localStorage.removeItem(
        "idler_hero_tab"
    );

    localStorage.removeItem(
        "idler_inventory_filter"
    );

    resetPlayer();

    if (typeof resetSkillsUiState === "function") {
        resetSkillsUiState();
    }

    player.skills = {};
    player.skillGoldSpent = 0;
    player.skillResetCount = 0;

    player.level = 1;
    player.exp = 0;
    player.expToNextLevel =
        getExpToNextLevel(1);
    player.gold = 0;

    if (typeof resetEnemy === "function") {
        resetEnemy();
    }

    if (typeof resetQuests === "function") {
        resetQuests();
    }

    localStorage.setItem("idler_current_screen", "screen-hunting");

    if (
        typeof combatLogMessages !==
        "undefined" &&
        Array.isArray(
            combatLogMessages
        )
    ) {
        combatLogMessages.length = 0;
    }

    if (
        typeof renderCombatLog ===
        "function"
    ) {
        renderCombatLog();
    }

    saveGame();

    render();
    showScreen("screen-hunting");

    console.log("RESET:", {
        level: player.level,
        exp: player.exp,
        expToNextLevel: player.expToNextLevel
    });
}
