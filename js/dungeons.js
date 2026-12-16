function getDungeonDefinition(dungeonId) {
    return dungeons[dungeonId] || null;
}

function createDungeonProgress() {
    return {
        active: false,
        roomIndex: 0,
        completed: false,
        completionCount: 0,
        failedRuns: 0,
        enteredAt: 0,
        completedAt: 0
    };
}

function ensureDungeonProgress(dungeonId) {
    if (
        !player.dungeons ||
        typeof player.dungeons !== "object" ||
        Array.isArray(player.dungeons)
    ) {
        player.dungeons = {};
    }

    if (
        !player.dungeons[dungeonId] ||
        typeof player.dungeons[dungeonId] !== "object" ||
        Array.isArray(player.dungeons[dungeonId])
    ) {
        player.dungeons[dungeonId] =
            createDungeonProgress();
    }

    const progress = player.dungeons[dungeonId];
    const dungeon = getDungeonDefinition(dungeonId);
    const roomCount = dungeon?.rooms?.length || 1;

    progress.active = progress.active === true;
    progress.completed = progress.completed === true;
    progress.roomIndex = Math.max(
        0,
        Math.min(
            roomCount - 1,
            Math.floor(Number(progress.roomIndex) || 0)
        )
    );
    progress.completionCount = Math.max(
        0,
        Math.floor(Number(progress.completionCount) || 0)
    );
    progress.failedRuns = Math.max(
        0,
        Math.floor(Number(progress.failedRuns) || 0)
    );
    progress.enteredAt = Math.max(
        0,
        Number(progress.enteredAt) || 0
    );
    progress.completedAt = Math.max(
        0,
        Number(progress.completedAt) || 0
    );

    return progress;
}

function ensureDungeonState() {
    Object.keys(dungeons).forEach(dungeonId => {
        ensureDungeonProgress(dungeonId);
    });
}

function getActiveDungeonId() {
    ensureDungeonState();

    return Object.keys(dungeons).find(dungeonId => {
        return ensureDungeonProgress(dungeonId).active;
    }) || null;
}

function isDungeonRunActive() {
    return Boolean(getActiveDungeonId());
}

function getActiveDungeonState() {
    const dungeonId = getActiveDungeonId();

    if (!dungeonId) {
        return null;
    }

    const dungeon = getDungeonDefinition(dungeonId);
    const progress = ensureDungeonProgress(dungeonId);
    const room = dungeon.rooms[progress.roomIndex] || null;

    return {
        dungeonId,
        dungeon,
        progress,
        room,
        roomNumber: progress.roomIndex + 1,
        roomCount: dungeon.rooms.length
    };
}

function prepareDungeonRoom(dungeonId) {
    const state = getActiveDungeonState();

    if (!state || state.dungeonId !== dungeonId || !state.room) {
        return false;
    }

    const room = state.room;

    Object.assign(enemy, {
        id: room.id,
        name: room.name,
        hp: room.hp,
        maxHp: room.hp,
        attack: room.attack,
        gold: room.gold,
        exp: room.exp,
        loot: room.loot || [],
        baseName: room.name,
        encounterType: room.isBoss ? "dungeon_boss" : "dungeon",
        encounterLabel: room.isBoss ? "👑 BOSS LOCHU" : "🗝️ LOCH",
        lootChanceMultiplier: 1,
        eliteModifierId: null,
        eliteModifierLabel: "",
        eliteModifierDescription: "",
        isDungeonEncounter: true,
        dungeonId,
        dungeonRoomIndex: state.progress.roomIndex
    });

    player.isBossFight = false;

    if (typeof recordBestiaryEncounter === "function") {
        recordBestiaryEncounter(enemy, player.location);
    }

    return true;
}

function hasActiveActivityBeforeDungeon() {
    const combatActive =
        typeof isFighting !== "undefined" &&
        isFighting;

    const miningActive =
        player.mining?.isMining === true;

    const herbalismActive =
        player.herbalism?.isGathering === true;

    const fishingActive =
        player.fishing?.isFishing === true;

    const alchemyActive =
        player.alchemy?.isCrafting === true ||
        (
            Array.isArray(player.alchemy?.queue) &&
            player.alchemy.queue.length > 0
        );

    return (
        combatActive ||
        miningActive ||
        herbalismActive ||
        fishingActive ||
        alchemyActive
    );
}

function stopActivitiesBeforeDungeon() {
    if (typeof prepareActivityStart === "function") {
        prepareActivityStart(ACTIVITY_TYPES.COMBAT);
        return;
    }

    if (
        typeof isFighting !== "undefined" &&
        isFighting &&
        typeof stopFight === "function"
    ) {
        stopFight(false);
    }

    if (
        player.mining?.isMining &&
        typeof stopMining === "function"
    ) {
        stopMining(false);
    }

    if (
        player.herbalism?.isGathering &&
        typeof stopHerbalism === "function"
    ) {
        stopHerbalism(false);
    }

    if (
        player.fishing?.isFishing &&
        typeof stopFishing === "function"
    ) {
        stopFishing(false);
    }

    if (
        (
            player.alchemy?.isCrafting ||
            player.alchemy?.queue?.length > 0
        ) &&
        typeof cancelAlchemyActivity === "function"
    ) {
        cancelAlchemyActivity(true);
    }
}

// Opłata za wejście: ćwierć sumarycznego złota z nagród lochu (pomieszczenia + ukończenie).
const DUNGEON_ENTRY_FEE_RATIO = 0.25;

function getDungeonEntryFee(dungeon) {
    if (!dungeon) {
        return 0;
    }

    const roomGold = (dungeon.rooms || []).reduce(
        (sum, room) => sum + (Number(room.gold) || 0),
        0
    );
    const completionGold = Number(dungeon.completionRewards?.gold) || 0;
    const total = (roomGold + completionGold) * DUNGEON_ENTRY_FEE_RATIO;

    if (total <= 0) {
        return 0;
    }

    const step = total >= 10000 ? 1000 : total >= 1000 ? 100 : 10;

    return Math.max(step, Math.round(total / step) * step);
}

function startDungeonRun(dungeonId) {
    const dungeon = getDungeonDefinition(dungeonId);

    if (!dungeon) {
        return false;
    }

    const progress = ensureDungeonProgress(dungeonId);
    const runningDungeonId = getActiveDungeonId();

    if (runningDungeonId && runningDungeonId !== dungeonId) {
        showNotification(
            "Trwa już wyprawa: " + getDungeonDefinition(runningDungeonId).name +
            ". Skończ ją, zanim wejdziesz do innego lochu.",
            "error"
        );

        return false;
    }

    if (progress.active) {
        showScreen("screen-combat");

        if (!isFighting) {
            player.combatCooldownUntil = 0;
            startFight();
        }

        return true;
    }

    const keyQuantity =
        typeof getInventoryItemQuantity === "function"
            ? getInventoryItemQuantity(dungeon.keyItemId)
            : 0;

    if (keyQuantity <= 0) {
        showNotification(
            "Potrzebujesz klucza do tego lochu.",
            "error"
        );

        return false;
    }

    const entryFee = getDungeonEntryFee(dungeon);

    if (player.gold < entryFee) {
        showNotification(
            "Opłata za wejście: " + formatCompactNumber(entryFee) + " 💰. Brakuje złota.",
            "error"
        );

        return false;
    }

    if (hasActiveActivityBeforeDungeon()) {
        showGameConfirm(
            "Wejście do lochu przerwie aktualne aktywności.\n\n" +
            "Czy na pewno chcesz rozpocząć wyprawę do lochu: " +
            dungeon.name +
            "?",
            { title: "Wejście do lochu", confirmText: "Wchodzę" }
        ).then(shouldEnter => {
            if (shouldEnter) {
                beginDungeonRun(dungeonId, dungeon, progress);
            }
        });

        return false;
    }

    return beginDungeonRun(dungeonId, dungeon, progress);
}

/*
 * Przygotowanie do lochu: gracz "wchodzi" do lochu, widzi panel walki i może wybrać zaklęcia,
 * mikstury i jedzenie. Klucz i opłata są pobierane dopiero przy rozpoczęciu wyprawy.
 */
function getDungeonPreparationId() {
    const dungeonId = player.dungeonPreparationId;

    if (
        typeof dungeonId !== "string" ||
        !getDungeonDefinition(dungeonId) ||
        getActiveDungeonId()
    ) {
        if (dungeonId !== undefined && dungeonId !== null) {
            player.dungeonPreparationId = null;
        }

        return null;
    }

    return dungeonId;
}

function clearDungeonPreparation() {
    if (player.dungeonPreparationId) {
        player.dungeonPreparationId = null;
    }
}

function enterDungeonPreparation(dungeonId) {
    const dungeon = getDungeonDefinition(dungeonId);

    if (!dungeon) {
        return false;
    }

    const progress = ensureDungeonProgress(dungeonId);

    // Wyprawa już trwa: wracamy do niej tak jak dotąd.
    if (progress.active) {
        return startDungeonRun(dungeonId);
    }

    const runningDungeonId = getActiveDungeonId();

    if (runningDungeonId && runningDungeonId !== dungeonId) {
        showNotification(
            "Trwa już wyprawa: " + getDungeonDefinition(runningDungeonId).name +
            ". Skończ ją, zanim wejdziesz do innego lochu.",
            "error"
        );

        return false;
    }

    if (getInventoryItemQuantity(dungeon.keyItemId) <= 0) {
        showNotification("Potrzebujesz klucza do tego lochu.", "error");

        return false;
    }

    const prepare = () => {
        const previousActivity =
            typeof getCurrentActivityTypeForSave === "function"
                ? getCurrentActivityTypeForSave()
                : null;

        if (previousActivity && DUNGEON_RETURN_ACTIVITIES.includes(previousActivity)) {
            player.dungeonReturnActivity = previousActivity;
        }

        stopActivitiesBeforeDungeon();

        // Samo polowanie też musi się zatrzymać, żeby można było spokojnie przygotować ekwipunek.
        if (typeof isFighting !== "undefined" && isFighting && typeof stopFight === "function") {
            stopFight(false);
        }

        player.dungeonPreparationId = dungeonId;
        saveGame();
        showScreen("screen-combat");
        refreshCombatInterface();
        renderDungeons();

        return true;
    };

    if (hasActiveActivityBeforeDungeon()) {
        showGameConfirm(
            "Wejście do lochu przerwie aktualne aktywności.\n\n" +
            "Czy na pewno chcesz wejść do lochu: " + dungeon.name + "?",
            { title: "Wejście do lochu", confirmText: "Wchodzę" }
        ).then(shouldEnter => {
            if (shouldEnter) {
                prepare();
            }
        });

        return false;
    }

    return prepare();
}

const DUNGEON_RETURN_ACTIVITIES = ["combat", "mining", "herbalism", "fishing"];

function beginDungeonRun(dungeonId, dungeon, progress) {
    // Zapamiętujemy aktywność sprzed lochu, żeby po jego zakończeniu do niej wrócić
    // (przy przygotowaniu aktywność była już zapamiętana i zatrzymana).
    if (player.dungeonPreparationId !== dungeonId) {
        const previousActivity =
            typeof getCurrentActivityTypeForSave === "function"
                ? getCurrentActivityTypeForSave()
                : null;

        player.dungeonReturnActivity =
            DUNGEON_RETURN_ACTIVITIES.includes(previousActivity)
                ? previousActivity
                : null;
    }

    clearDungeonPreparation();

    stopActivitiesBeforeDungeon();

    removeItemFromInventory(dungeon.keyItemId, 1);

    const entryFee = getDungeonEntryFee(dungeon);

    if (entryFee > 0) {
        player.gold = Math.max(0, player.gold - entryFee);
        addCombatLog("💰 Opłata za wejście: " + formatCompactNumber(entryFee) + " złota.");
    }

    progress.active = true;
    progress.roomIndex = 0;
    progress.enteredAt = Date.now();

    clearEnemyCombatEffects();
    clearCombatLog();
    prepareDungeonRoom(dungeonId);

    addCombatLog(
        dungeon.icon +
        " Rozpoczynasz wyprawę: " +
        dungeon.name +
        "."
    );

    addCombatLog(
        "🚪 Pomieszczenie 1/" +
        dungeon.rooms.length +
        ": " +
        dungeon.rooms[0].name +
        "."
    );

    if (typeof addSystemLog === "function") {
        addSystemLog(
            dungeon.icon +
            " Rozpoczęto wyprawę do lochu: " +
            dungeon.name +
            ".",
            "dungeon"
        );
    }

    player.combatCooldownUntil = 0;

    saveGame();
    showScreen("screen-combat");
    startFight();

    return true;
}

/*
 * Wraca do aktywności, którą gracz miał włączoną przed wejściem do lochu
 * (polowanie, kopanie, zielarstwo, łowienie).
 */
function resumeActivityAfterDungeon() {
    const activityType = player.dungeonReturnActivity || null;

    player.dungeonReturnActivity = null;

    if (!activityType) {
        return null;
    }

    try {
        if (activityType === "combat" && typeof startFight === "function") {
            startFight();
        } else if (activityType === "mining" && typeof startMining === "function") {
            startMining();
        } else if (activityType === "herbalism" && typeof startHerbalism === "function") {
            startHerbalism();
        } else if (activityType === "fishing" && typeof startFishing === "function") {
            startFishing();
        } else {
            return null;
        }
    } catch (error) {
        console.error("Nie udało się wrócić do aktywności po locie:", error);
        return null;
    }

    return activityType;
}

function completeDungeonRun(state, options = {}) {
    const isOffline = options.offline === true;
    const { dungeon, progress } = state;
    const rewards = dungeon.completionRewards || {};

    progress.active = false;
    progress.completed = true;
    progress.completionCount++;
    progress.completedAt = Number(options.completedAt) || Date.now();

    const goldReward = scaleGoldReward(rewards.gold);
    const expReward = scaleExpReward(rewards.exp);

    player.gold += goldReward;
    player.exp += expReward;

    (rewards.items || []).forEach(reward => {
        addItemToInventory(reward.item, reward.quantity || 1);
    });

    (rewards.chanceItems || []).forEach(reward => {
        if (Math.random() < (Number(reward.chance) || 0)) {
            const quantity = reward.quantity || 1;
            addItemToInventory(reward.item, quantity);
            addCombatLog(
                "💎 Znaleziono: " + (items[reward.item]?.name || reward.item) +
                " ×" + quantity + "."
            );
        }
    });

    addCombatLog(
        "🏆 Ukończono loch: " + dungeon.name + "!"
    );
    addCombatLog(
        "⭐ Nagroda za ukończenie: " + expReward +
        " EXP i " + goldReward + " złota."
    );

    if (typeof addSystemLog === "function") {
        addSystemLog(
            "🏆 Ukończono loch " + dungeon.name +
            " (razem: " + progress.completionCount + ").",
            "dungeon"
        );
    }

    if (isOffline) {
        return { goldReward, expReward };
    }

    stopFight(false);
    clearEnemyCombatEffects();
    spawnEnemy();

    const resumedActivity = resumeActivityAfterDungeon();

    if (resumedActivity) {
        addCombatLog("↩️ Wracasz do poprzedniej aktywności.");
    }

    saveGame();
    showScreen("screen-dungeons");
    renderDungeons();

    return { goldReward, expReward };
}

function handleDungeonEnemyDefeat(defeatedEnemy) {
    const state = getActiveDungeonState();

    if (
        !state ||
        defeatedEnemy?.dungeonId !== state.dungeonId ||
        defeatedEnemy?.dungeonRoomIndex !== state.progress.roomIndex
    ) {
        return false;
    }

    if (state.roomNumber >= state.roomCount) {
        completeDungeonRun(state);
        return true;
    }

    state.progress.roomIndex++;
    clearEnemyCombatEffects();
    prepareDungeonRoom(state.dungeonId);

    addCombatLog(
        "🚪 Pomieszczenie " +
        (state.progress.roomIndex + 1) + "/" +
        state.roomCount + ": " + enemy.name + "."
    );

    saveGame();

    if (typeof renderDungeons === "function") {
        renderDungeons();
    }

    return true;
}

function abandonDungeonRun(reason = "Wyprawa została przerwana.") {
    const state = getActiveDungeonState();

    if (!state) {
        return false;
    }

    state.progress.active = false;
    state.progress.roomIndex = 0;
    state.progress.failedRuns++;

    stopFight(false);
    clearEnemyCombatEffects();
    spawnEnemy();

    addCombatLog("💨 " + reason);

    if (typeof addSystemLog === "function") {
        addSystemLog(
            "💨 " + state.dungeon.name + ": " + reason,
            "dungeon"
        );
    }

    saveGame();
    showScreen("screen-dungeons");
    renderDungeons();

    return true;
}