function renderAdventurersTavern() {
    if (typeof ensureTavernState === "function") {
        ensureTavernState();
    }

    const container =
        document.getElementById(
            "tavern-adventurers-panel"
        );

    if (!container) {
        return;
    }

    try {
        if (
            typeof checkTavernJobCompletion === "function"
        ) {
            checkTavernJobCompletion({
                render: false
            });
        }
    } catch (error) {
        console.error(
            "Błąd sprawdzania zlecenia śmiałka:",
            error
        );
    }

    container.innerHTML =
        getTavernDashboardHtml();
}

function getTavernDashboardHtml() {
    return `
        <div class="tavern-dashboard-card">
            <div class="tavern-dashboard-body">
                ${getTavernStatusPanelHtml()}
                ${getTavernAvailableAdventurersHtml()}
            </div>
        </div>
    `;
}

function getTavernDashboardHeaderHtml() {
    const activeJob =
        player.tavern?.activeJob || null;

    const lastCompletedJob =
        player.tavern?.lastCompletedJob || null;

    let message =
        "Realizuj zamówienia gości, zdobywaj renomę i podpisuj kontrakty ze specjalistami. Każdy kontrakt wymaga złota i ugotowanych potraw.";

    if (activeJob) {
        const adventurer =
            getTavernAdventurer(
                activeJob.adventurerId
            );

        const area =
            getTavernArea(
                activeJob.activityType,
                activeJob.areaId
            );

        message =
            (
                adventurer?.name ||
                "Śmiałek"
            ) +
            " jest już w drodze. Obszar: " +
            (
                area?.name ||
                activeJob.areaId
            ) +
            ".";
    } else if (lastCompletedJob) {
        const adventurer =
            getTavernAdventurer(
                lastCompletedJob.adventurerId
            );

        message =
            (
                adventurer?.name ||
                "Śmiałek"
            ) +
            " wrócił z ostatniej wyprawy. Sprawdź, co przyniósł.";
    }

    return `
        <div class="tavern-dashboard-header">
            <div class="tavern-keeper-portrait">
                🍺
            </div>

            <div class="tavern-dashboard-title">
                <span>
                    Karczmarz
                </span>

                <strong>
                    Pod Złotym Kuflem
                </strong>

                <p>
                    ${message}
                </p>
            </div>
        </div>
    `;
}

function getTavernStatusPanelHtml() {
    const activeJob =
        player.tavern?.activeJob || null;

    if (activeJob) {
        return getTavernActiveJobCompactHtml(
            activeJob
        );
    }

    const lastJob =
        player.tavern?.lastCompletedJob || null;

    if (lastJob) {
        return getTavernLastReturnCompactHtml(
            lastJob
        );
    }

    return `
        <section class="tavern-dashboard-section">
            <div class="tavern-section-header">
                <strong>
                    🍺 Aktywny kontrakt
                </strong>
                <span>
                    Brak aktywnego zlecenia
                </span>
            </div>

            <p class="tavern-muted-text">
                Podpisz kontrakt ze specjalistą poniżej.
            </p>
        </section>
    `;
}
function getTavernActiveJobCompactHtml(job) {
    const adventurer =
        getTavernAdventurer(
            job.adventurerId
        );

    const area =
        getTavernArea(
            job.activityType,
            job.areaId
        );

    return `
        <section class="tavern-dashboard-section">
            <div class="tavern-section-header">
                <strong>
                    ${adventurer?.icon || "👣"}
                    Aktywne zlecenie
                </strong>

                <span>
                    ${getTavernActivityLabel(job.activityType)}
                </span>
            </div>

            <div class="tavern-active-compact">
                <div>
                    <strong>
                        ${adventurer?.name || "Śmiałek"}
                    </strong>

                    <span>
                        Obszar:
                        ${area?.name || job.areaId}
                    </span>

                    <span>
                        Skuteczność:
                        ${job.efficiencyPercent}%
                    </span>
                </div>

                <div class="tavern-active-time">
                    Pozostało:
                    <strong id="tavern-active-time-value">
                        ${formatTavernDuration(
        getTavernTimeRemainingSeconds()
    )}
                    </strong>
                </div>

                <button
                    type="button"
                    class="tavern-secondary-button"
                    onclick="confirmCancelTavernJob()"
                >
                    Anuluj
                </button>
            </div>
        </section>
    `;
}

function getTavernLastReturnCompactHtml(lastJob) {
    const adventurer =
        getTavernAdventurer(
            lastJob.adventurerId
        );

    const area =
        getTavernArea(
            lastJob.activityType,
            lastJob.areaId
        );

    const rewards =
        Array.isArray(lastJob.rewards)
            ? lastJob.rewards
            : [];

    const rewardsHtml =
        rewards.length > 0
            ? rewards
                .map(reward => {
                    if (reward.type === "gold") {
                        return `
                            <div class="tavern-reward-pill">
                                <span>💰 Złoto</span>
                                <strong>x${reward.quantity}</strong>
                            </div>
                        `;
                    }

                    const item =
                        typeof items !== "undefined"
                            ? items[reward.itemId]
                            : null;

                    return `
                        <div class="tavern-reward-pill">
                            <span>
                                ${item?.name || reward.itemId}
                            </span>
                            <strong>
                                x${reward.quantity}
                            </strong>
                        </div>
                    `;
                })
                .join("")
            : `
                <p class="tavern-muted-text">
                    Śmiałek wrócił bez łupów.
                </p>
            `;
    const isClaimed =
        lastJob.claimed === true;

    return `
    <section class="tavern-dashboard-section">
        <div class="tavern-section-header">
            <strong>
                🎒 Ostatni powrót
            </strong>

            <span>
                ${area?.name || lastJob.areaId}
            </span>
        </div>

        <div class="tavern-last-return-compact">
            <div class="tavern-return-summary">
                <strong>
                    ${adventurer?.icon || "👣"}
                    ${adventurer?.name || "Śmiałek"}
                </strong>
            </div>

            <div class="tavern-rewards-grid">
                ${rewardsHtml}
            </div>

            <div class="tavern-return-actions">
                <button
                    type="button"
                    class="tavern-claim-button"
                    onclick="claimTavernLastReturn()"
                    ${isClaimed ? "disabled" : ""}
                >
                    ${isClaimed ? "Odebrano" : "Odbierz łupy"}
                </button>
            </div>
        </div>
    </section>
`;

}

/* Wybrane danie na prowiant (null = automatycznie najtańsze). Tylko ustawienie widoku. */
let tavernPreferredProvisionId = null;

function setTavernPreferredProvision(itemId) {
    tavernPreferredProvisionId = itemId || null;
}

function getTavernProvisionChoiceHtml() {
    const entries = getTavernProvisionEntries();

    if (
        tavernPreferredProvisionId &&
        !entries.some(entry => entry.itemId === tavernPreferredProvisionId)
    ) {
        tavernPreferredProvisionId = null;
    }

    if (entries.length === 0) {
        return "";
    }

    const options = entries.map(entry => {
        const item = items[entry.itemId];
        return `<option value="${entry.itemId}" ${entry.itemId === tavernPreferredProvisionId ? "selected" : ""}>${item.icon || "🍲"} ${item.name} ×${entry.quantity}</option>`;
    }).join("");

    return `
        <label class="tavern-provision-choice">
            <span>Prowiant na kontrakt:</span>
            <select id="tavern-provision-select" onchange="setTavernPreferredProvision(this.value)">
                <option value="" ${tavernPreferredProvisionId ? "" : "selected"}>Automatycznie (najtańsze)</option>
                ${options}
            </select>
        </label>
    `;
}

function getTavernAvailableAdventurersHtml() {
    if (
        typeof tavernAdventurers === "undefined" ||
        !Array.isArray(tavernAdventurers)
    ) {
        return `
            <section class="tavern-dashboard-section">
                <div class="tavern-section-header">
                    <strong>
                        Śmiałkowie
                    </strong>
                </div>

                <p class="tavern-muted-text">
                    Brak danych śmiałków.
                </p>
            </section>
        `;
    }

    const rows =
        tavernAdventurers
            .map(adventurer => {
                return getTavernAdventurerRowHtml(
                    adventurer
                );
            })
            .join("");

    return `
        <section class="tavern-dashboard-section">
            <div class="tavern-section-header">
                <strong>
                    🧭 Dostępne kontrakty
                </strong>

                <span>
                    Prowiant: ${getTavernProvisionCount()} 🍲 • renoma ${getTavernRenownLevel()}
                </span>
            </div>

            ${getTavernProvisionChoiceHtml()}

            <div class="tavern-adventurer-list">
                ${rows}
            </div>
        </section>
    `;
}

function confirmCancelTavernJob() {
    if (
        window.confirm(
            "Anulować kontrakt? Anulowanie nie zwraca złota ani prowiantu, a łupy przepadają."
        )
    ) {
        cancelTavernJob();
    }
}

function getTavernAdventurerRowHtml(adventurer) {
    const unlockedAreas =
        getUnlockedTavernAreas(
            adventurer.activityType
        );

    const provisions = getTavernProvisionCount();
    const renown = getTavernRenownLevel();
    const busy = !!player.tavern.activeJob;
    const unclaimed =
        !!player.tavern.lastCompletedJob &&
        player.tavern.lastCompletedJob.claimed !== true;

    const areaOptions =
        unlockedAreas
            .map(area => {
                return `<option value="${area.id}">${area.name}</option>`;
            })
            .join("");

    const tierOptionsHtml =
        tavernContractTiers
            .map(tier => {
                const unlocked = renown >= tier.requiredRenown;

                return `
                <option value="${tier.id}" ${unlocked ? "" : "disabled"}>
                    ${tier.hours} godz. – ${tier.goldCost} 💰 + ${tier.dishes} 🍲 • +${tier.renownReward} renomy${unlocked ? "" : " (renoma " + tier.requiredRenown + ")"}
                </option>
            `;
            })
            .join("");

    const firstTier = tavernContractTiers[0];

    const buttonText =
        busy
            ? "Zajęte"
            : unclaimed
                ? "Odbierz łupy"
                : unlockedAreas.length === 0
                ? "Brak obszarów"
                : provisions < firstTier.dishes
                    ? "Brak prowiantu"
                    : player.gold < firstTier.goldCost
                        ? "Brak złota"
                        : "Podpisz kontrakt";

    const canHire =
        !busy &&
        !unclaimed &&
        unlockedAreas.length > 0 &&
        provisions >= firstTier.dishes &&
        player.gold >= firstTier.goldCost;

    return `
        <div class="tavern-adventurer-row">
            <div class="tavern-adventurer-main">
                <div class="tavern-adventurer-icon">
                    ${adventurer.icon}
                </div>

                <div>
                    <strong>
                        ${adventurer.name}
                    </strong>

                    <span>
                        ${getTavernActivityLabel(adventurer.activityType)}
                        • nagroda specjalna: ${adventurer.specialLabel || "—"}
                    </span>
                </div>
            </div>

<select
    id="tavern-area-${adventurer.id}"
    class="tavern-area-select"
    ${unlockedAreas.length === 0 ? "disabled" : ""}
>
    ${areaOptions}
</select>

<select
    id="tavern-duration-${adventurer.id}"
    class="tavern-duration-select"
    ${unlockedAreas.length === 0 || busy ? "disabled" : ""}
>
    ${tierOptionsHtml}
</select>

<button
    type="button"
    class="tavern-hire-button"
    onclick="hireTavernAdventurerFromUI('${adventurer.id}')"
    ${!canHire ? "disabled" : ""}
>
    ${buttonText}
</button>
        </div>
    `;
}

function hireTavernAdventurerFromUI(
    adventurerId
) {
    const areaSelect =
        document.getElementById(
            "tavern-area-" + adventurerId
        );

    const durationSelect =
        document.getElementById(
            "tavern-duration-" + adventurerId
        );

    if (!areaSelect) {
        return;
    }

    hireTavernAdventurer(
        adventurerId,
        areaSelect.value,
        durationSelect ? durationSelect.value : "short",
        tavernPreferredProvisionId
    );
}

function formatTavernDuration(
    totalSeconds
) {
    const safeSeconds =
        Math.max(
            0,
            Math.ceil(
                Number(totalSeconds) || 0
            )
        );

    const hours =
        Math.floor(
            safeSeconds / 3600
        );

    const minutes =
        Math.floor(
            (
                safeSeconds % 3600
            ) / 60
        );

    const seconds =
        safeSeconds % 60;

    if (hours > 0) {
        return (
            hours +
            " godz. " +
            minutes +
            " min " +
            seconds +
            " s"
        );
    }

    if (minutes > 0) {
        return (
            minutes +
            " min " +
            seconds +
            " s"
        );
    }

    return seconds + " s";
}

function isTavernScreenVisible() {
    const tavernScreen =
        document.getElementById(
            "screen-tavern"
        );

    if (!tavernScreen) {
        return false;
    }

    return window.getComputedStyle(
        tavernScreen
    ).display !== "none";
}

function updateAdventurersTavernTimer() {
    const timeElement =
        document.getElementById(
            "tavern-active-time-value"
        );

    if (!timeElement) {
        return;
    }

    timeElement.textContent =
        formatTavernDuration(
            getTavernTimeRemainingSeconds()
        );
}

setInterval(() => {
    if (!isTavernScreenVisible()) {
        return;
    }

    try {
        const hadActiveJob =
            Boolean(
                player.tavern &&
                player.tavern.activeJob
            );

        if (
            hadActiveJob &&
            typeof checkTavernJobCompletion === "function"
        ) {
            const completed =
                checkTavernJobCompletion({
                    render: false
                });

            if (completed) {
                if (
                    typeof renderAdventurersTavern ===
                    "function"
                ) {
                    renderAdventurersTavern();
                }

                return;
            }
        }

        updateAdventurersTavernTimer();
    } catch (error) {
        console.error(
            "Błąd odświeżania Karczmy:",
            error
        );
    }
}, 1000);