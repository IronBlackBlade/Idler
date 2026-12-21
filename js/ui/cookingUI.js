/* Wybrana liczba porcji przeżywa przerysowanie listy (np. po wytworzeniu przedmiotu). */
const cookingQuantityDrafts = {};

function getCookingQuantityDraft(recipeId) {
    return Math.min(
        9999,
        Math.max(1, Math.floor(Number(cookingQuantityDrafts[recipeId]) || 1))
    );
}

function formatCookingDuration(seconds) {
    const safeSeconds = Math.max(0, Number(seconds) || 0);
    const minutes = Math.floor(safeSeconds / 60);
    return minutes > 0 ? minutes + " min" : safeSeconds + " sek.";
}

function getCookingIngredientHtml(ingredient, quantity) {
    const item = items[ingredient.itemId];
    const owned = getCookingIngredientQuantity(ingredient.itemId);
    const required = ingredient.quantity * quantity;
    const statusClass = owned >= required ? "has-enough" : "not-enough";

    return `
        <span class="cooking-ingredient ${statusClass}">
            ${item?.name || ingredient.itemId}: ${owned}/${required}
        </span>
    `;
}

function updateCookingQuantityPreview(recipeId) {
    const recipe = getCookingRecipe(recipeId);
    if (!recipe) return;

    const quantity = getCookingRequestedQuantity(recipeId);
    cookingQuantityDrafts[recipeId] = quantity;
    const input = document.getElementById("cooking-quantity-" + recipeId);
    if (input) input.value = quantity;

    const ingredients = document.getElementById(
        "cooking-ingredients-" + recipeId
    );
    if (ingredients) {
        ingredients.innerHTML = recipe.ingredients
            .map(ingredient => getCookingIngredientHtml(ingredient, quantity))
            .join("");
    }

    const experience = document.getElementById("cooking-exp-" + recipeId);
    if (experience) {
        experience.textContent = "+" + previewProfessionExp(recipe.cookingExp * quantity) + " EXP · ⏱ " +
            formatCookingDurationShort(getCookingPortionSeconds(recipe) * quantity);
    }

    const button = document.getElementById("cooking-button-" + recipeId);
    if (button) {
        button.disabled = getMaxCookableQuantity(recipe) < quantity;
    }
}

function changeCookingQuantity(
    recipeId,
    change
) {
    const input = document.getElementById(
        "cooking-quantity-" +
        recipeId
    );

    if (!input) return;

    input.value = Math.min(
        9999,
        Math.max(
            1,
            Math.floor(
                Number(input.value) || 1
            ) +
            Math.floor(
                Number(change) || 0
            )
        )
    );

    updateCookingQuantityPreview(
        recipeId
    );
}

function renderTavern() {
    const container = document.getElementById("tavern-panel");
    if (!container) return;

    ensureCookingState();

    const tavern = getTavernKitchen();
    const reputationPercent = Math.min(
        100,
        tavern.reputationToNextLevel > 0
            ? tavern.reputation / tavern.reputationToNextLevel * 100
            : 0
    );
    const tipChance = Math.round(
        Math.min(0.3, 0.14 + tavern.level * 0.02) * 100
    );
    const orderCards = tavern.activeOrders.map(order => {
        const progress = getTavernOrderProgress(order);
        const isReady = progress.every(requirement => requirement.hasEnough);
        const requirementsHtml = progress.map(requirement => {
            const item = items[requirement.itemId];

            return `
                <span class="tavern-order-requirement ${requirement.hasEnough
                    ? "has-enough"
                    : "not-enough"}">
                    ${item?.name || requirement.itemId}
                    <strong>${requirement.owned}/${requirement.required}</strong>
                </span>
            `;
        }).join("");

        return `
            <article class="tavern-order-card ${isReady ? "is-ready" : ""}">
                <header>
                    <span class="tavern-order-icon">${order.icon}</span>
                    <div>
                        <span>Zamówienie gości</span>
                        <h4>${order.name}</h4>
                    </div>
                </header>

                <p>${order.description}</p>

                <div class="tavern-order-requirements">
                    ${requirementsHtml}
                </div>

                <div class="tavern-order-rewards">
                    <span>💰 <strong>+${order.goldReward}</strong> złota</span>
                    <span>🍻 <strong>+${order.reputationReward}</strong> renomy</span>
                </div>

                <button
                    class="tavern-complete-button"
                    onclick="completeTavernOrder('${order.id}')"
                    ${isReady ? "" : "disabled"}
                >
                    ${isReady ? "Podaj zamówienie" : "Brakuje potraw"}
                </button>
            </article>
        `;
    }).join("");

    container.innerHTML = `
        <section class="tavern-card">
            <div class="tavern-header">
                <div class="tavern-title">
                    <span class="tavern-sign">🍻</span>
                    <div>
                        <span class="cooking-eyebrow">Karczma</span>
                        <h3>Pod Złotym Karpem</h3>
                        <p>Realizuj zamówienia gości i zdobywaj złoto oraz renomę.</p>
                    </div>
                </div>

                <div class="tavern-summary">
                    <div>
                        <span>Poziom renomy</span>
                        <strong>${tavern.level}</strong>
                    </div>
                    <div>
                        <span>Wykonane</span>
                        <strong>${tavern.completedOrders}</strong>
                    </div>
                    <div>
                        <span>Szansa na napiwek</span>
                        <strong>${tipChance}%</strong>
                    </div>
                </div>
            </div>

            <div class="tavern-reputation-row">
                <span>Renoma ${tavern.reputation}/${tavern.reputationToNextLevel}</span>
                <small>Wyższa renoma odblokowuje trudniejsze zamówienia i lepsze napiwki.</small>
            </div>
            <div class="tavern-reputation-track">
                <span style="width: ${reputationPercent}%"></span>
            </div>

            <div class="tavern-orders-grid">
                ${orderCards}
            </div>
        </section>
    `;
}

/* Receptury gotowania są zwijane do nagłówka; rozwinięte zostają po przerysowaniu. */
const expandedCookingRecipes = new Set();

document.addEventListener("click", (event) => {
    const header = event.target.closest && event.target.closest("#cooking-recipes-list .cooking-recipe-card > header");
    if (!header) {
        return;
    }
    const card = header.closest(".cooking-recipe-card");
    const id = card && card.dataset.cookingRecipeId;
    if (!id) {
        return;
    }
    if (expandedCookingRecipes.has(id)) {
        expandedCookingRecipes.delete(id);
    } else {
        expandedCookingRecipes.add(id);
    }
    card.classList.toggle("cooking-collapsed", !expandedCookingRecipes.has(id));
});

let cookingRecipeTab = "meals";
try {
    cookingRecipeTab = localStorage.getItem("idler_cooking_recipe_tab") === "pet" ? "pet" : "meals";
} catch (error) {
    cookingRecipeTab = "meals";
}

function setCookingRecipeTab(tab) {
    cookingRecipeTab = tab === "pet" ? "pet" : "meals";
    try {
        localStorage.setItem("idler_cooking_recipe_tab", cookingRecipeTab);
    } catch (error) {
        /* zapamiętanie zakładki jest opcjonalne */
    }
    renderCooking();
}

function renderCooking() {
    ensureCookingState();

    const overview = document.getElementById("cooking-overview");
    const list = document.getElementById("cooking-recipes-list");
    if (!overview || !list) return;

    const cooking = player.cooking;
    const progress = Math.min(
        100,
        cooking.expToNextLevel > 0
            ? cooking.exp / cooking.expToNextLevel * 100
            : 0
    );
    const activeFood =
        typeof getActiveFoodEffect === "function"
            ? getActiveFoodEffect()
            : null;

    overview.innerHTML = `
        <div class="cooking-level-card">
            <div>
                <span class="cooking-eyebrow">Poziom gotowania</span>
                <strong>${cooking.level}</strong>
            </div>
            <div class="cooking-progress-copy">
                ${Math.floor(cooking.exp)} / ${cooking.expToNextLevel} EXP
            </div>
            <div class="cooking-progress-track">
                <span style="width: ${progress}%"></span>
            </div>
            <small>Łącznie ugotowano: ${cooking.statistics.totalMealsCooked}</small>
        </div>
        <div
            class="profession-tool-context-slot cooking-tool-context-slot"
            data-profession-tool-panel="cookingTools"
        ></div>
        <div class="cooking-active-meal ${activeFood ? "is-active" : ""}">
            <span class="cooking-eyebrow">Aktywny posiłek</span>
            <strong>${activeFood ? activeFood.icon + " " + activeFood.name : "Brak"}</strong>
            <p>${activeFood ? activeFood.description : "Zjedz potrawę z ekwipunku, aby otrzymać premię."}</p>
        </div>
    `;

    const toolPanel =
        overview.querySelector(
            "[data-profession-tool-panel='cookingTools']"
        );

    if (
        toolPanel &&
        typeof renderProfessionToolContextPanel ===
            "function"
    ) {
        renderProfessionToolContextPanel(
            toolPanel,
            "cookingTools"
        );
    }

    renderTavern();
    renderCookingQueue(true);

    const isPetFoodRecipe = recipe => items[recipe.resultItemId]?.type === "companion_food";
    const petFoodCount = cookingRecipes.filter(isPetFoodRecipe).length;
    const mealCount = cookingRecipes.length - petFoodCount;
    const activeTab = cookingRecipeTab === "pet" ? "pet" : "meals";

    let tabs = document.getElementById("cooking-recipe-tabs");
    if (!tabs) {
        tabs = document.createElement("div");
        tabs.id = "cooking-recipe-tabs";
        tabs.className = "cooking-recipe-tabs";
        list.parentNode.insertBefore(tabs, list);
    }
    tabs.innerHTML = `
        <button type="button" class="cooking-recipe-tab ${activeTab === "meals" ? "active" : ""}" onclick="setCookingRecipeTab('meals')">🍲 Potrawy <small>${mealCount}</small></button>
        <button type="button" class="cooking-recipe-tab ${activeTab === "pet" ? "active" : ""}" onclick="setCookingRecipeTab('pet')">🐾 Karma dla zwierząt <small>${petFoodCount}</small></button>
    `;

    list.innerHTML = cookingRecipes.filter(recipe => isPetFoodRecipe(recipe) === (activeTab === "pet")).map(recipe => {
        const unlocked = isCookingRecipeUnlocked(recipe);
        const meal = items[recipe.resultItemId];
        const maximum = getMaxCookableQuantity(recipe);
        const draftQuantity = getCookingQuantityDraft(recipe.id);

        return `
            <article
                class="cooking-recipe-card ${unlocked ? "" : "is-locked"} ${expandedCookingRecipes.has(recipe.id) ? "" : "cooking-collapsed"}"
                data-cooking-recipe-id="${recipe.id}"
            >
                <header>
                    <span class="cooking-recipe-icon">${recipe.icon}</span>
                    <div>
                        <h3>${recipe.name}</h3>
                        <span>Poziom ${recipe.requiredCookingLevel} · ⏱ ${formatCookingDurationShort(getCookingPortionSeconds(recipe))} / porcja</span>
                    </div>
                </header>
                <p>${recipe.description}</p>
                ${isPetFoodRecipe(recipe) ? "" : `<div class="cooking-effect">
                    <strong>${meal?.foodEffectName || "Efekt posiłku"}</strong>
                    <span>${meal?.foodEffectDescription || ""} · ${formatCookingDuration(meal?.durationSeconds)}</span>
                </div>`}
                <div id="cooking-ingredients-${recipe.id}" class="cooking-ingredients">
                    ${recipe.ingredients.map(ingredient =>
                        getCookingIngredientHtml(ingredient, unlocked ? draftQuantity : 1)
                    ).join("")}
                </div>
                ${unlocked ? `
                    <div class="cooking-batch-row">
                        <div class="cooking-quantity-field">
                            Porcje
                            <span class="cooking-quantity-control">
                                <button
                                    type="button"
                                    aria-label="Zmniejsz liczbę porcji"
                                    onclick="changeCookingQuantity('${recipe.id}', -1)"
                                >−</button>
                                <input
                                    id="cooking-quantity-${recipe.id}"
                                    type="number"
                                    min="1"
                                    max="9999"
                                    value="${draftQuantity}"
                                    inputmode="numeric"
                                    oninput="updateCookingQuantityPreview('${recipe.id}')"
                                >
                                <button
                                    type="button"
                                    aria-label="Zwiększ liczbę porcji"
                                    onclick="changeCookingQuantity('${recipe.id}', 1)"
                                >+</button>
                            </span>
                        </div>
                        <span id="cooking-exp-${recipe.id}">+${previewProfessionExp(recipe.cookingExp * draftQuantity)} EXP · ⏱ ${formatCookingDurationShort(getCookingPortionSeconds(recipe) * draftQuantity)}</span>
                    </div>
                    <div class="cooking-actions">
                        <button
                            id="cooking-button-${recipe.id}"
                            onclick="cookRecipe('${recipe.id}')"
                            ${maximum < draftQuantity ? "disabled" : ""}
                        >🍳 Dodaj do kolejki</button>
                        <button
                            class="secondary"
                            onclick="cookMaxRecipe('${recipe.id}')"
                            ${maximum < 1 ? "disabled" : ""}
                        >Maks. (${maximum})</button>
                    </div>
                ` : `
                    <div class="cooking-locked-message">
                        🔒 Wymaga ${recipe.requiredCookingLevel}. poziomu gotowania
                    </div>
                `}
            </article>
        `;
    }).join("");
}


/*
 * Panel kolejki gotowania – ten sam układ co w alchemii: pasek postępu aktywnej
 * porcji, czas do końca, lista zleceń (aktywne + oczekujące) i ostatni wynik.
 */
function getCookingQueueItemsHtml(queue) {
    return queue.map((job, index) => {
        const recipe = getCookingRecipe(job.recipeId);
        const meal = items[recipe?.resultItemId];
        const name = meal?.name || recipe?.name || job.recipeId;
        const remaining = getCookingJobRemainingPortions(job);
        const portionSeconds = getCookingPortionSeconds(recipe);

        if (index === 0) {
            const current = Math.min(job.quantity, (job.completed || 0) + 1);
            return `
                <div class="alchemy-queue-item alchemy-queue-active">
                    <div class="alchemy-queue-number">${recipe?.icon || "🍳"}</div>
                    <div class="alchemy-queue-info">
                        <span>Aktualnie gotowane</span>
                        <strong>${name}${job.quantity > 1 ? " " + current + "/" + job.quantity : ""}</strong>
                    </div>
                    <div class="alchemy-queue-status" data-cooking-job-time>
                        Zlecenie: ${formatCookingDurationShort(Math.ceil(getCookingJobRemainingMs(job, true) / 1000))}
                    </div>
                    <button type="button" class="alchemy-queue-remove-button alchemy-active-cancel-button"
                        onclick="cancelCookingJob('${job.id}')">Anuluj</button>
                </div>
            `;
        }

        return `
            <div class="alchemy-queue-item alchemy-queue-waiting" data-cooking-job-id="${job.id}">
                <button type="button" class="alchemy-queue-drag-handle" data-cooking-drag-handle="true"
                    title="Przytrzymaj i przeciągnij" aria-label="Przeciągnij ${name}">⠿</button>
                <div class="alchemy-queue-number">${index}</div>
                <div class="alchemy-queue-info">
                    <span>Pozycja w kolejce</span>
                    <strong>${name}${job.quantity > 1 ? " x" + job.quantity : ""}</strong>
                </div>
                <div class="alchemy-queue-duration">${formatCookingDurationShort(remaining * portionSeconds)}</div>
                <button type="button" class="alchemy-queue-remove-button"
                    onclick="cancelCookingJob('${job.id}')">Usuń</button>
            </div>
        `;
    }).join("");
}

function getCookingLastResultHtml() {
    const last = player.cooking.lastResult;
    const meal = last ? items[last.itemId] : null;

    if (!last || !meal) {
        return `<p class="alchemy-empty-result">Nie ugotowano jeszcze żadnej potrawy.</p>`;
    }

    return `
        <div class="alchemy-result-row">
            <span>${meal.name}</span>
            <strong>x${last.quantity}</strong>
        </div>
        <div class="alchemy-result-exp">
            Zdobyte doświadczenie:
            <strong>+${last.cookingExp} EXP</strong>
        </div>
    `;
}

/* Płynny pasek: odświeżany co klatkę, dopóki ekran gotowania jest widoczny. */
let cookingSmoothProgressRunning = false;

function updateCookingSmoothProgress() {
    const panel = document.getElementById("cooking-queue-panel");

    if (!panel || !player.cooking || !(player.cooking.queue?.length > 0)) {
        return false;
    }

    const hudFill = document.querySelector(
        '.activity-hud-work-row[data-work-type="cooking"] .activity-hud-work-progress-fill'
    );
    const panelVisible = panel.offsetParent !== null;
    const hudVisible = Boolean(hudFill && hudFill.offsetParent !== null);

    if (!panelVisible && !hudVisible) {
        return false;
    }

    const progress = getCookingActiveProgressPercent();

    if (panelVisible) {
        const fill = panel.querySelector("[data-cooking-fill]");
        const percentNode = panel.querySelector("[data-cooking-percent]");

        if (fill) {
            fill.style.width = progress.toFixed(2) + "%";
        }

        if (percentNode) {
            percentNode.textContent = Math.floor(progress) + "%";
        }
    }

    if (hudVisible) {
        hudFill.style.transition = "none";
        hudFill.style.width = progress.toFixed(2) + "%";
    }

    return true;
}

function startCookingSmoothProgress() {
    if (cookingSmoothProgressRunning || typeof requestAnimationFrame !== "function") {
        return;
    }

    cookingSmoothProgressRunning = true;

    const step = () => {
        if (!updateCookingSmoothProgress()) {
            cookingSmoothProgressRunning = false;
            return;
        }

        requestAnimationFrame(step);
    };

    requestAnimationFrame(step);
}

function renderCookingQueue(forceFull) {
    const panel = document.getElementById("cooking-queue-panel");

    if (!panel || !player.cooking) {
        return;
    }

    const queue = player.cooking.queue || [];
    const last = player.cooking.lastResult;
    const signature = queue.map(job => job.id + ":" + (job.completed || 0)).join("|") +
        "#" + (last ? last.cookedAt : 0);

    if (forceFull || panel.dataset.signature !== signature) {
        panel.dataset.signature = signature;

        const totalPortions = queue.reduce((sum, job) => sum + getCookingJobRemainingPortions(job), 0);
        const waiting = Math.max(0, queue.length - 1);
        const active = queue[0] ? getCookingRecipe(queue[0].recipeId) : null;

        panel.innerHTML = `
            <div class="alchemy-crafting-label">
                <span>${active ? "Trwa gotowanie..." : "Kuchnia jest wolna"}</span>
                <strong data-cooking-percent>0%</strong>
            </div>
            <div class="alchemy-crafting-bar">
                <div class="alchemy-crafting-fill" data-cooking-fill style="width: 0%; transition: none"></div>
            </div>
            <div class="alchemy-time-row">
                <span>Pozostały czas</span>
                <strong data-cooking-remaining>—</strong>
            </div>
            <div class="alchemy-queue-section">
                <div class="alchemy-queue-header">
                    <div>
                        <span>Kolejka gotowania</span>
                        <strong>${totalPortions} ${totalPortions === 1 ? "porcja" : "porcji"}</strong>
                    </div>
                    <small>Oczekujące zlecenia: ${waiting}</small>
                </div>
                <div class="alchemy-queue-list">
                    ${queue.length > 0
                        ? getCookingQueueItemsHtml(queue)
                        : '<p class="alchemy-empty-queue">Kolejka jest pusta. Dodaj potrawę poniżej — porcje powstają po kolei, także gdy jesteś offline.</p>'}
                </div>
            </div>
            <div class="alchemy-last-result">
                <h4>Ostatnie gotowanie</h4>
                ${getCookingLastResultHtml()}
            </div>
        `;
    }

    if (queue.length > 0) {
        startCookingSmoothProgress();
    }

    const percent = Math.floor(getCookingActiveProgressPercent());
    const fill = panel.querySelector("[data-cooking-fill]");
    const percentNode = panel.querySelector("[data-cooking-percent]");
    const remainingNode = panel.querySelector("[data-cooking-remaining]");
    const jobTime = panel.querySelector("[data-cooking-job-time]");

    if (fill) {
        fill.style.width = (queue.length > 0 ? getCookingActiveProgressPercent() : 0).toFixed(1) + "%";
    }

    if (percentNode) {
        percentNode.textContent = (queue.length > 0 ? percent : 0) + "%";
    }

    if (remainingNode) {
        remainingNode.textContent = queue.length > 0
            ? formatCookingDurationShort(Math.ceil(getCookingQueueRemainingMs() / 1000))
            : "—";
    }

    if (jobTime && queue[0]) {
        jobTime.textContent = "Zlecenie: " +
            formatCookingDurationShort(Math.ceil(getCookingJobRemainingMs(queue[0], true) / 1000));
    }
}


/* Przeciąganie oczekujących zleceń (uchwyt ⠿), jak w kolejce alchemii. */
let cookingDragRow = null;
let cookingDragHandle = null;
let cookingDragPointerId = null;

function cookingDragFinish(commit) {
    const row = cookingDragRow;
    const handle = cookingDragHandle;
    const pointerId = cookingDragPointerId;

    cookingDragRow = null;
    cookingDragHandle = null;
    cookingDragPointerId = null;

    if (!row) {
        return;
    }

    row.classList.remove("is-dragging");

    if (handle && pointerId !== null && handle.hasPointerCapture(pointerId)) {
        handle.releasePointerCapture(pointerId);
    }

    const list = row.parentElement;

    if (commit && list) {
        const ids = [...list.querySelectorAll(".alchemy-queue-waiting[data-cooking-job-id]")]
            .map(node => node.dataset.cookingJobId);

        reorderCookingWaitingJobs(ids);
    }

    renderCookingQueue(true);
}

document.addEventListener("pointerdown", event => {
    const handle = event.target.closest?.("[data-cooking-drag-handle]");

    if (!handle || event.button !== 0) {
        return;
    }

    const row = handle.closest("[data-cooking-job-id]");

    if (!row) {
        return;
    }

    event.preventDefault();
    cookingDragRow = row;
    cookingDragHandle = handle;
    cookingDragPointerId = event.pointerId;
    row.classList.add("is-dragging");
    handle.setPointerCapture(event.pointerId);
});

document.addEventListener("pointermove", event => {
    if (!cookingDragRow || event.pointerId !== cookingDragPointerId) {
        return;
    }

    event.preventDefault();

    const list = cookingDragRow.parentElement;
    const others = [...list.querySelectorAll(".alchemy-queue-waiting")]
        .filter(node => node !== cookingDragRow);
    const target = others.find(node => {
        const rect = node.getBoundingClientRect();
        return event.clientY < rect.top + rect.height / 2;
    });

    if (target) {
        list.insertBefore(cookingDragRow, target);
    } else if (others.length > 0) {
        others[others.length - 1].after(cookingDragRow);
    }
});

document.addEventListener("pointerup", event => {
    if (cookingDragRow && event.pointerId === cookingDragPointerId) {
        cookingDragFinish(true);
    }
});

document.addEventListener("pointercancel", event => {
    if (cookingDragRow && event.pointerId === cookingDragPointerId) {
        cookingDragFinish(false);
    }
});
