function getDungeonCardState(dungeonId) {
    const dungeon = getDungeonDefinition(dungeonId);
    const keyProgress =
        player.dungeonKeyProgress?.[dungeonId] ||
        {
            firstKeyGranted: false,
            bossKillsSinceKey: 0
        };

    const keyQuantity =
        typeof getInventoryItemQuantity === "function"
            ? getInventoryItemQuantity(dungeon.keyItemId)
            : 0;

    const progress = ensureDungeonProgress(dungeonId);

    return {
        dungeon,
        progress,
        keyQuantity,
        unlocked:
            keyProgress.firstKeyGranted === true ||
            keyQuantity > 0 ||
            progress.completed === true
    };
}

function renderDungeonCard(dungeonId, index) {
    const state = getDungeonCardState(dungeonId);
    const { dungeon, progress, keyQuantity, unlocked } = state;
    const entryFee =
        typeof getDungeonEntryFee === "function" ? getDungeonEntryFee(dungeon) : 0;
    const hasGold = player.gold >= entryFee;
    const canStart = unlocked && keyQuantity > 0 && hasGold;
    const roomNumber = progress.roomIndex + 1;
    const trophyItem = dungeon.completionRewards?.items?.[0];
    const trophyName = trophyItem && items[trophyItem.item]
        ? items[trophyItem.item].name
        : "specjalne trofeum";

    let statusText = "Nieodkryty";
    let buttonText = "🔒 Pokonaj bossa lokacji";
    let buttonAction = "";
    let buttonDisabled = true;

    const otherDungeonRunning =
        typeof getActiveDungeonId === "function" &&
        getActiveDungeonId() &&
        getActiveDungeonId() !== dungeonId;

    if (otherDungeonRunning) {
        statusText = "Zablokowany";
        buttonText = "🔒 Trwa inna wyprawa";
    } else if (progress.active) {
        statusText = "W trakcie";
        buttonText = "⚔️ Wróć do wyprawy";
        buttonAction = "startDungeonRun('" + dungeonId + "')";
        buttonDisabled = false;
    } else if (canStart) {
        const preparing = typeof getDungeonPreparationId === "function" &&
            getDungeonPreparationId() === dungeonId;

        statusText = preparing ? "Przygotowanie" : "Gotowy";
        buttonText = preparing ? "⚔️ Wróć do przygotowań" : "🚪 Wejdź do lochu";
        buttonAction = "enterDungeonPreparation('" + dungeonId + "')";
        buttonDisabled = false;
    } else if (unlocked && keyQuantity > 0) {
        statusText = "Brak złota";
        buttonText = "💰 Potrzebujesz " + formatCompactNumber(entryFee) + " złota";
    } else if (unlocked) {
        statusText = "Brak klucza";
        buttonText = "🗝️ Potrzebujesz klucza";
    }

    const ordinal = [
        "Pierwszy",
        "Drugi",
        "Trzeci",
        "Czwarty",
        "Piąty",
        "Szósty",
        "Siódmy",
        "Ósmy"
    ][index] || (index + 1) + ".";
    const bossName = dungeon.rooms[dungeon.rooms.length - 1].name;

    const statusClass = progress.active
        ? "active"
        : canStart
            ? "ready"
            : unlocked
                ? "missing"
                : "";
    const roomTotal = dungeon.rooms.length;
    const roomPercent = Math.min(100, Math.round((progress.roomIndex / roomTotal) * 100));

    const progressHtml = progress.active
        ? `
            <div class="dng-progress">
                <div class="dng-progress-row">
                    <span>🚪 Aktualny postęp</span>
                    <strong>Pomieszczenie ${roomNumber}/${roomTotal}</strong>
                </div>
                <div class="dng-bar"><i style="width:${roomPercent}%"></i></div>
            </div>`
        : `
            <div class="dng-progress ${progress.completed ? "done" : ""}">
                <div class="dng-progress-row">
                    <span>🏆 Ukończenia</span>
                    <strong>${progress.completionCount}</strong>
                </div>
            </div>`;

    return `
        <article class="game-card dng-card ${unlocked ? "discovered" : "locked"}">
            <div class="dng-header">
                <span class="dng-icon">${unlocked ? dungeon.icon : "🔒"}</span>

                <div class="dng-title">
                    <strong>${unlocked ? dungeon.name : "???"}</strong>
                    <span>${ordinal} loch</span>
                    <span class="dng-status ${statusClass}">${statusText}</span>
                </div>
            </div>

            ${unlocked && (dungeon.coverImage || dungeon.rooms?.[0]?.image)
                ? `<img class="dng-cover" src="${dungeon.coverImage || dungeon.rooms[0].image}" alt="${dungeon.name}" loading="lazy">`
                : ""}
            <p class="dng-desc">
                ${unlocked
                    ? (dungeon.description || "Przebij się przez kolejne pomieszczenia i pokonaj finałowego bossa. Wejdź do lochu, wybierz zaklęcia i mikstury, a potem rozpocznij walkę. Porażka lub opuszczenie lochu kończy wyprawę.")
                    : "Pokonaj bossa odpowiadającej lokacji, aby zdobyć pierwszy klucz."}
            </p>

            <div class="dng-stats">
                <div class="dng-stat">
                    <span>Zalecany poziom</span>
                    <strong>${dungeon.recommendedLevel}</strong>
                </div>

                <div class="dng-stat">
                    <span>Pomieszczenia</span>
                    <strong>${roomTotal}</strong>
                </div>

                <div class="dng-stat">
                    <span>Koszt wejścia</span>
                    <strong class="${unlocked && !hasGold ? "dng-missing" : ""}">1 klucz + ${formatCompactNumber(entryFee)} 💰</strong>
                </div>

                <div class="dng-stat">
                    <span>Klucze w plecaku</span>
                    <strong class="${unlocked && keyQuantity <= 0 ? "dng-missing" : ""}">${keyQuantity}${typeof DUNGEON_KEY_INVENTORY_LIMIT !== "undefined" ? " / " + DUNGEON_KEY_INVENTORY_LIMIT : ""}</strong>
                </div>
            </div>

            ${progressHtml}

            <p class="dng-boss">
                ${unlocked
                    ? "Finałowy boss: <strong>" + bossName + "</strong><br>Nagroda: " + trophyName
                    : "Finałowy boss: ???"}
            </p>

            <button type="button" class="dng-button" onclick="${buttonAction}" ${buttonDisabled ? "disabled" : ""}>
                ${buttonText}
            </button>
        </article>
    `;
}

function renderDungeons() {
    const container = document.getElementById("dungeons-list");

    if (!container) {
        return;
    }

    const ids = Object.keys(dungeons);
    const states = ids.map(getDungeonCardState);
    const keyLimit = typeof DUNGEON_KEY_INVENTORY_LIMIT !== "undefined" ? DUNGEON_KEY_INVENTORY_LIMIT : 0;
    const keyChips = states
        .filter(state => state.unlocked)
        .map(state => `<span class="dng-keys-chip ${state.keyQuantity <= 0 ? "dng-missing" : ""}">${state.dungeon.name}: <strong>${state.keyQuantity}${keyLimit ? "/" + keyLimit : ""}</strong></span>`)
        .join("");
    const summary = `
        <div class="dng-keys-summary">
            <strong>🗝️ Klucze</strong>
            ${keyChips || "<span>Brak odblokowanych lochów</span>"}
        </div>
    `;

    container.innerHTML = summary + ids
        .map(renderDungeonCard)
        .join("");
}