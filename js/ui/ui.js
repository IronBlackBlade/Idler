
function isGameScreenVisible(
    screenId
) {
    const screen =
        document.getElementById(
            screenId
        );

    if (!screen) {
        return false;
    }

    return (
        window.getComputedStyle(
            screen
        ).display !== "none"
    );
}

function refreshShopView() {
    if (
        !isGameScreenVisible(
            "screen-shop"
        )
    ) {
        return;
    }

    if (
        typeof renderShop ===
        "function"
    ) {
        renderShop();
    }
}

let craftingRefreshDeferred = false;

function isCraftingRecipeUnderPointer() {
    const list = document.getElementById("crafting-list");

    if (!list) {
        return false;
    }

    if (list.querySelector(".crafting-item:hover")) {
        return true;
    }

    const active = document.activeElement;

    return Boolean(
        active &&
        list.contains(active) &&
        active.matches &&
        active.matches("input, select, textarea")
    );
}

function refreshCraftingView() {
    if (
        !isGameScreenVisible(
            "screen-crafting"
        )
    ) {
        return;
    }

    /*
     * Gdy gracz trzyma kursor nad kartą receptury (albo wpisuje liczbę),
     * nie przebudowujemy całej listy po każdym wytworzeniu – karty
     * "migałyby" i wyglądało, jakby klikały się same. Liczby materiałów
     * odświeżamy w miejscu, a pełne odświeżenie robimy po zjechaniu kursorem.
     */
    if (isCraftingRecipeUnderPointer()) {
        if (typeof updateCraftingBatchPreview === "function") {
            document
                .querySelectorAll("#crafting-list [data-crafting-recipe-id]")
                .forEach(function (card) {
                    updateCraftingBatchPreview(
                        card.dataset.craftingRecipeId,
                        true
                    );
                });
        }

        if (!craftingRefreshDeferred) {
            craftingRefreshDeferred = true;

            const finishDeferredRefresh = function () {
                if (isCraftingRecipeUnderPointer()) {
                    return;
                }

                document.removeEventListener("mousemove", finishDeferredRefresh);
                craftingRefreshDeferred = false;
                refreshCraftingView();
            };

            document.addEventListener("mousemove", finishDeferredRefresh);
        }

        return;
    }

    if (
        typeof renderCrafting ===
        "function"
    ) {
        renderCrafting();
    }
}

function refreshQuestsView() {
    if (
        !isGameScreenVisible(
            "screen-quests"
        )
    ) {
        return;
    }

    if (
        typeof renderQuests ===
        "function"
    ) {
        renderQuests();
    }
}

const menuCategoryStorageKey =
    "idler_menu_categories";

const defaultMenuCategoryState = {
    activities: true,
    crafting: false,
    town: false,
    community: false,
    character: false
};

function getSavedMenuCategoryState() {
    try {
        const savedState = JSON.parse(
            localStorage.getItem(
                menuCategoryStorageKey
            ) || "{}"
        );

        return {
            ...defaultMenuCategoryState,
            ...savedState
        };
    } catch (error) {
        return {
            ...defaultMenuCategoryState
        };
    }
}

function saveMenuCategoryState() {
    const state = {};

    document.querySelectorAll(
        "#menu [data-menu-category]"
    ).forEach(category => {
        state[
            category.dataset.menuCategory
        ] = !category.classList.contains(
            "is-collapsed"
        );
    });

    localStorage.setItem(
        menuCategoryStorageKey,
        JSON.stringify(state)
    );
}

function setMenuCategoryExpanded(
    categoryId,
    expanded,
    shouldSave = true
) {
    const category = document.querySelector(
        '#menu [data-menu-category="' +
        categoryId +
        '"]'
    );

    if (!category) {
        return;
    }

    const toggle = category.querySelector(
        ".menu-category-toggle"
    );
    const items = category.querySelector(
        ".menu-category-items"
    );

    category.classList.toggle(
        "is-collapsed",
        !expanded
    );

    if (toggle) {
        toggle.setAttribute(
            "aria-expanded",
            String(expanded)
        );
    }

    if (items) {
        items.hidden = !expanded;
    }

    if (shouldSave) {
        saveMenuCategoryState();
    }
}

function toggleMenuCategory(categoryId) {
    const category = document.querySelector(
        '#menu [data-menu-category="' +
        categoryId +
        '"]'
    );

    if (!category) {
        return;
    }

    setMenuCategoryExpanded(
        categoryId,
        category.classList.contains(
            "is-collapsed"
        )
    );
}

function initializeMenuCategories() {
    const savedState =
        getSavedMenuCategoryState();

    document.querySelectorAll(
        "#menu [data-menu-category]"
    ).forEach(category => {
        const categoryId =
            category.dataset.menuCategory;

        setMenuCategoryExpanded(
            categoryId,
            savedState[categoryId] !== false,
            false
        );
    });
}

function updateActiveMenuButton(
    screenId
) {
    const screenToMenuSection = {
        "screen-hunting":
            "hunting",

        "screen-combat":
            "hunting",
        "screen-dungeons":
            "dungeons",

        "screen-mining-locations":
            "mining",

        "screen-mining-area":
            "mining",

        "screen-herbalism-locations":
            "herbalism",

        "screen-fishing-locations":
            "fishing",

        "screen-alchemy":
            "alchemy",

        "screen-cooking":
            "cooking",

        "screen-hero":
            "hero",

        "screen-shop":
            "shop",
        "screen-traveling-merchant":
            "traveling-merchant",
        "screen-tavern": "tavern",

        "screen-settlement": "settlement",

        "screen-crafting":
            "crafting",

        "screen-forge":
            "forge",

        "screen-ranking":
            "ranking",

        "screen-bugreport":
            "bugreport",

        "screen-admin":
            "admin",

        "screen-forum":
            "forum",

        "screen-quests":
            "quests",

        "screen-journal":
            "journal",

        "screen-companions":
            "companions",

        "screen-codex":
            "codex",

        "screen-settings":
            "settings"
    };

    const activeSection =
        screenToMenuSection[
        screenId
        ];

    const menuButtons =
        document.querySelectorAll(
            "#menu button[data-menu-section]"
        );

    menuButtons.forEach(
        button => {
            const isActive =
                button.dataset
                    .menuSection ===
                activeSection;

            button.classList.toggle(
                "menu-active",
                isActive
            );

            if (isActive) {
                button.setAttribute(
                    "aria-current",
                    "page"
                );

                const category =
                    button.closest(
                        "[data-menu-category]"
                    );

                if (category) {
                    setMenuCategoryExpanded(
                        category.dataset
                            .menuCategory,
                        true
                    );
                }
            } else {
                button.removeAttribute(
                    "aria-current"
                );
            }
        }
    );

    document
        .querySelectorAll("[data-hero-menu-tab]")
        .forEach(button => {
            button.classList.toggle(
                "menu-active",
                activeSection === "hero" &&
                typeof currentHeroTab !== "undefined" &&
                button.dataset.heroMenuTab === currentHeroTab
            );
        });

    document.querySelectorAll(
        "#menu [data-menu-category]"
    ).forEach(category => {
        category.classList.toggle(
            "has-active-item",
            Boolean(
                category.querySelector(
                    ".menu-active"
                )
            )
        );
    });
}

function showScreen(screenId) {
    if (
        screenId &&
        typeof localStorage !== "undefined"
    ) {
        localStorage.setItem(
            "idler_last_screen",
            screenId
        );
    }
    ``
    const screens = document.querySelectorAll(".screen");

    screens.forEach(screen => {
        screen.style.display = "none";
    });

    const selectedScreen = document.getElementById(screenId);

    if (!selectedScreen) {
        console.error("Nie znaleziono ekranu:", screenId);
        return;
    }

    selectedScreen.style.display = "flex";

    updateActiveMenuButton(
        screenId
    );

    localStorage.setItem(
        "idler_current_screen",
        screenId
    );

    render();

    if (
        screenId ===
        "screen-shop" &&
        typeof renderShop ===
        "function"
    ) {
        renderShop();
    }

    if (
        screenId ===
        "screen-crafting" &&
        typeof renderCrafting ===
        "function"
    ) {
        renderCrafting();
    }

    if (
        screenId === "screen-settlement" &&
        typeof renderSettlementScreen === "function"
    ) {
        renderSettlementScreen();
    }

    if (
        screenId === "screen-traveling-merchant" &&
        typeof renderTravelingMerchant === "function"
    ) {
        renderTravelingMerchant();
    }

    if (
        screenId === "screen-forge" &&
        typeof renderForge === "function"
    ) {
        renderForge();
    }

    if (
        screenId === "screen-settings" &&
        typeof refreshBackupReminderUi === "function"
    ) {
        refreshBackupReminderUi();
    }

    if (
        screenId === "screen-companions" &&
        typeof renderCompanionsScreen === "function"
    ) {
        renderCompanionsScreen();
    }

    if (
        screenId === "screen-hero" &&
        typeof refreshCurrentHeroTab ===
        "function"
    ) {
        refreshCurrentHeroTab();
    }

    if (
        screenId ===
        "screen-quests" &&
        typeof renderQuests ===
        "function"
    ) {
        renderQuests();
    }
    if (
        screenId ===
        "screen-dungeons" &&
        typeof renderDungeons ===
        "function"
    ) {
        renderDungeons();
    }

    if (
        screenId ===
        "screen-journal" &&
        typeof renderJournal ===
        "function"
    ) {
        renderJournal();
    }

    if (
        screenId === "screen-codex" &&
        typeof renderCodex === "function"
    ) {
        renderCodex();
    }

}

function refreshCombatInterface() {
    renderPlayerHud();
    renderCombat();

    if (
        typeof renderCombatSpellSlots ===
        "function"
    ) {
        renderCombatSpellSlots();
    }

    if (
        typeof renderCombatLog ===
        "function"
    ) {
        renderCombatLog();
    }

    if (
        typeof renderSystemLog ===
        "function"
    ) {
        renderSystemLog();
    }

    if (
        typeof renderActivityHud ===
        "function"
    ) {
        renderActivityHud();
    }
}

function render() {
    renderPlayerHud();
    renderCombat();

    if (
        typeof renderCombatSpellSlots ===
        "function"
    ) {
        renderCombatSpellSlots();
    }

    renderHero();


    if (
        typeof renderCombatLog ===
        "function"
    ) {
        renderCombatLog();
    }


    if (typeof renderSystemLog === "function") {
        renderSystemLog();
    }

    if (
        typeof renderActivityHud ===
        "function"
    ) {
        renderActivityHud();
    }

    if (typeof renderMining === "function") {
        renderMining();
    }

    if (
        typeof renderHerbalism ===
        "function"
    ) {
        renderHerbalism();
    }
    if (typeof renderGarden === "function") {
        renderGarden();
    }

    if (
        typeof renderFishing ===
        "function"
    ) {
        renderFishing();
    }

    if (
        typeof renderAlchemy ===
        "function"
    ) {
        renderAlchemy();
    }

    if (
        typeof renderCooking ===
        "function"
    ) {
        renderCooking();
    }


    if (
        typeof renderProfessionToolContextPanels ===
        "function"
    ) {
        renderProfessionToolContextPanels();
    }

    if (
        typeof updateQuestMenuHighlight ===
        "function"
    ) {
        updateQuestMenuHighlight();
    }

}

function restoreLastOpenedScreen() {
    let savedScreenId = null;
    try {
        savedScreenId = localStorage.getItem("idler_last_screen");
    } catch (error) {
        // Brak dostępu do pamięci nie powinien blokować uruchomienia gry.
    }

    const fallbackScreenId =
        "screen-hunting";

    const screenId =
        savedScreenId &&
            document.getElementById(savedScreenId)
            ? savedScreenId
            : fallbackScreenId;

    if (
        screenId === "screen-admin" &&
        typeof openAdminScreen === "function"
    ) {
        /*
         * Panel admina ładuje dane dopiero po sprawdzeniu konta,
         * więc po F5 najpierw pokazujemy ekran domyślny.
         */
        showScreen(fallbackScreenId);
        openAdminScreen({ restoreFallbackScreenId: fallbackScreenId });
        return;
    }

    if (
        screenId === "screen-tavern" &&
        typeof openTavernScreen === "function"
    ) {
        openTavernScreen();
        return;
    }

    if (
        screenId === "screen-alchemy" &&
        typeof openAlchemyScreen === "function"
    ) {
        openAlchemyScreen();
        return;
    }

    if (
        screenId === "screen-cooking" &&
        typeof openCookingScreen === "function"
    ) {
        openCookingScreen();
        return;
    }

    if (
        screenId === "screen-mining-locations" &&
        typeof openMiningScreen === "function"
    ) {
        openMiningScreen();
        return;
    }

    if (
        screenId === "screen-herbalism-locations" &&
        typeof openHerbalismScreen === "function"
    ) {
        openHerbalismScreen();
        return;
    }

    if (
        screenId === "screen-fishing-locations" &&
        typeof openFishingScreen === "function"
    ) {
        openFishingScreen();
        return;
    }

    if (typeof showScreen === "function") {
        showScreen(screenId);
    }
}
``
