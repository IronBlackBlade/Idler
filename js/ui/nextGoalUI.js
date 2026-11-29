/*
 * Panel "Następny cel" na HUD-zie. Logika wyboru celu: js/core/goalCore.js.
 * Tutaj tylko zrzut stanu gry (buildNextGoalSnapshot), rysowanie i kliknięcie.
 */
function countOwnedSetPieces(itemIds) {
    const equipped = Object.values(player.equipment || {});
    const inventory = Array.isArray(player.inventory) ? player.inventory : [];

    return itemIds.filter((itemId) => {
        return (
            equipped.includes(itemId) ||
            inventory.some((entry) => entry.itemId === itemId && Number(entry.quantity) > 0)
        );
    });
}

function buildNextGoalSnapshot() {
    const keyConfigs = typeof dungeonKeyDropConfigs !== "undefined" ? dungeonKeyDropConfigs : {};

    return {
        level: player.level,
        exp: player.exp,
        expToNextLevel: player.expToNextLevel,
        classId: player.classId || null,
        classUnlockLevel: Math.min(
            ...Object.values(characterClasses).map((definition) => Number(definition.unlockLevel) || 10)
        ),
        subclassId: player.subclassId || null,
        subclassUnlockLevel: typeof SUBCLASS_UNLOCK_LEVEL !== "undefined" ? SUBCLASS_UNLOCK_LEVEL : 50,
        attributePoints: player.attributePoints,
        skillPoints: player.skillPoints,
        currentLocationId: player.location,
        currentLocationPenaltyPercent:
            typeof getLocationRewardPenalty === "function" ? getLocationRewardPenalty(player.location) * 100 : 0,
        locations: Object.values(locations).map((location) => ({
            id: location.id,
            name: location.name,
            requiredLevel: location.requiredLevel || 1
        })),
        dungeons: Object.keys(dungeons).map((id) => {
            const dungeon = dungeons[id];
            const keyConfig = keyConfigs[id] || {};

            return {
                id,
                name: dungeon.name,
                icon: dungeon.icon,
                recommendedLevel: dungeon.recommendedLevel,
                locationId: keyConfig.locationId || null,
                bossName: keyConfig.bossName || null,
                hasKey:
                    typeof getInventoryItemQuantity === "function" &&
                    getInventoryItemQuantity(dungeon.keyItemId) > 0,
                completed: player.dungeons?.[id]?.completed === true
            };
        }),
        sets: (typeof equipmentSetDefinitions !== "undefined" ? equipmentSetDefinitions : []).map((set) => {
            const owned = countOwnedSetPieces(set.itemIds);

            return {
                id: set.id,
                name: set.name,
                icon: set.icon,
                owned: owned.length,
                total: set.itemIds.length,
                missingNames: set.itemIds
                    .filter((itemId) => !owned.includes(itemId))
                    .map((itemId) => items[itemId]?.name || itemId)
            };
        })
    };
}

function getNextGoal() {
    try {
        return chooseNextGoal(buildNextGoalSnapshot());
    } catch (error) {
        console.warn("Nie udało się wyliczyć następnego celu:", error);
        return null;
    }
}

let lastRenderedGoalKey = null;

function renderNextGoal() {
    const element = document.getElementById("next-goal");

    if (!element) {
        return;
    }

    const goal = getNextGoal();

    if (!goal) {
        element.hidden = true;
        lastRenderedGoalKey = null;
        return;
    }

    const key = [goal.id, goal.title, goal.detail, goal.progress === null ? "" : Math.round(goal.progress * 100)].join("|");

    element.hidden = false;
    element.dataset.goalId = goal.id;
    element.dataset.goalType = goal.type;

    if (key === lastRenderedGoalKey) {
        return;
    }

    lastRenderedGoalKey = key;

    const progressHtml =
        goal.progress === null
            ? ""
            : '<div class="next-goal-progress"><div class="next-goal-progress-fill" style="width:' +
              Math.round(goal.progress * 100) +
              '%"></div></div>';

    element.innerHTML =
        '<span class="next-goal-icon"></span>' +
        '<span class="next-goal-text"><span class="next-goal-label">🎯 Następny cel</span>' +
        '<strong class="next-goal-title"></strong><span class="next-goal-detail"></span></span>' +
        progressHtml;

    element.querySelector(".next-goal-icon").textContent = goal.icon;
    element.querySelector(".next-goal-title").textContent = goal.title;
    element.querySelector(".next-goal-detail").textContent = goal.detail;
}

function openNextGoalAction() {
    const goal = getNextGoal();

    if (!goal || !goal.action) {
        return;
    }

    if (goal.action.kind === "heroTab" && typeof openHeroTab === "function") {
        openHeroTab(goal.action.tab);
    } else if (goal.action.kind === "screen" && typeof showScreen === "function") {
        if (goal.action.screen === "screen-hunting" && typeof showHuntingLocationsScreen === "function") {
            showHuntingLocationsScreen();
        } else {
            showScreen(goal.action.screen);
        }
    }
}

document.addEventListener("click", (event) => {
    if (event.target.closest("#next-goal")) {
        openNextGoalAction();
    }
});

document.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && event.target.closest?.("#next-goal")) {
        event.preventDefault();
        openNextGoalAction();
    }
});

document.addEventListener("DOMContentLoaded", () => {
    renderNextGoal();
    setInterval(renderNextGoal, 2000);
});
