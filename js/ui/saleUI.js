/* ======================================================
   SPRZEDAŻ: wybór ilości i cofanie ostatnich 5 transakcji
   ====================================================== */

function closeSaleDialog() {
    document.getElementById("sale-dialog-overlay")?.remove();
}

function openSaleDialog(title, bodyHtml) {
    closeSaleDialog();

    const overlay = document.createElement("div");
    overlay.id = "sale-dialog-overlay";
    overlay.className = "sale-dialog-overlay";
    overlay.innerHTML =
        '<div class="sale-dialog" role="dialog" aria-modal="true">' +
        '<div class="sale-dialog-header"><strong>' + title + "</strong>" +
        '<button type="button" class="sale-dialog-close" onclick="closeSaleDialog()">✕</button></div>' +
        bodyHtml +
        "</div>";
    overlay.addEventListener("click", (event) => {
        if (event.target === overlay) {
            closeSaleDialog();
        }
    });
    document.body.appendChild(overlay);

    return overlay;
}

/* ---------- wybór ilości ---------- */

function updateSaleQuantityPreview(itemId) {
    const input = document.getElementById("sale-quantity-input");
    const preview = document.getElementById("sale-quantity-preview");
    const invItem = player.inventory.find((entry) => entry.itemId === itemId);

    if (!input || !preview || !invItem) {
        return;
    }

    const quantity = Math.max(1, Math.min(invItem.quantity, Math.floor(Number(input.value) || 1)));
    const price = getFinalSellPrice(items[itemId], itemId) * quantity;

    preview.textContent = "Cena (bez bonusów): " + price + " 💰";
}

function setSaleQuantity(itemId, quantity) {
    const input = document.getElementById("sale-quantity-input");
    const invItem = player.inventory.find((entry) => entry.itemId === itemId);

    if (!input || !invItem) {
        return;
    }

    input.value = Math.max(1, Math.min(invItem.quantity, Math.floor(quantity)));
    updateSaleQuantityPreview(itemId);
}

function openSellQuantityDialog(itemId) {
    const invItem = player.inventory.find((entry) => entry.itemId === itemId);
    const item = items[itemId];

    if (!invItem || !item) {
        return;
    }

    if (item.canSell === false) {
        showNotification("Tego przedmiotu nie można sprzedać.", "error");
        return;
    }

    const max = invItem.quantity;
    const safeId = String(itemId).replace(/'/g, "");

    openSaleDialog(
        "Sprzedaj: " + item.name,
        '<p class="sale-dialog-info">Masz: ' + max + "</p>" +
        '<input id="sale-quantity-input" class="sale-quantity-input" type="number" min="1" max="' + max +
        '" value="1" inputmode="numeric" oninput="updateSaleQuantityPreview(\'' + safeId + "')\">" +
        '<div class="sale-quantity-presets">' +
        "<button type=\"button\" onclick=\"setSaleQuantity('" + safeId + "', 1)\">1</button>" +
        "<button type=\"button\" onclick=\"setSaleQuantity('" + safeId + "', 10)\">10</button>" +
        "<button type=\"button\" onclick=\"setSaleQuantity('" + safeId + "', " + Math.floor(max / 2) + ')">Połowa</button>' +
        "<button type=\"button\" onclick=\"setSaleQuantity('" + safeId + "', " + max + ')">Maks.</button>' +
        "</div>" +
        '<p id="sale-quantity-preview" class="sale-dialog-info"></p>' +
        '<div class="sale-dialog-actions">' +
        '<button type="button" onclick="closeSaleDialog()">Anuluj</button>' +
        "<button type=\"button\" class=\"sale-confirm\" onclick=\"confirmSellQuantity('" + safeId + "')\">Sprzedaj</button>" +
        "</div>",
    );

    updateSaleQuantityPreview(itemId);
}

function confirmSellQuantity(itemId) {
    const input = document.getElementById("sale-quantity-input");
    const quantity = Math.floor(Number(input?.value) || 0);

    closeSaleDialog();

    if (quantity > 0) {
        sellItem(itemId, quantity);
    }
}

/* ---------- cofanie sprzedaży ---------- */

function formatSaleAge(timestamp) {
    const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));

    if (minutes < 1) {
        return "przed chwilą";
    }

    if (minutes < 60) {
        return minutes + " min temu";
    }

    return Math.floor(minutes / 60) + " godz. temu";
}

function getSaleEntryLabel(entry) {
    const parts = entry.items.slice(0, 2).map((soldItem) => {
        return (items[soldItem.itemId]?.name || soldItem.itemId) + " ×" + soldItem.quantity;
    });

    return parts.join(", ") + (entry.items.length > 2 ? " i " + (entry.items.length - 2) + " inne" : "");
}

function openSaleUndoDialog() {
    const history = ensureSaleHistory();

    const rows = history.length === 0
        ? '<p class="sale-dialog-info">Brak sprzedaży do cofnięcia.</p>'
        : history.map((entry) => {
            return '<div class="sale-undo-row"><div><strong>' + getSaleEntryLabel(entry) + "</strong>" +
                "<span>" + entry.gold + " 💰 · " + formatSaleAge(entry.at) + "</span></div>" +
                "<button type=\"button\" onclick=\"undoSaleFromUI('" + entry.id + "')\">↩️ Cofnij</button></div>";
        }).join("");

    openSaleDialog(
        "Cofnij sprzedaż (ostatnie " + SALE_HISTORY_LIMIT + ")",
        '<p class="sale-dialog-info">Cofnięcie oddaje przedmioty i zabiera otrzymane złoto. ' +
        "Po cofnięciu przez 10 minut sprzedaż nie losuje gorącego towaru.</p>" + rows,
    );
}

function undoSaleFromUI(saleId) {
    if (undoSale(saleId)) {
        openSaleUndoDialog();
        updateSaleUndoButton();
    }
}

function updateSaleUndoButton() {
    const button = document.getElementById("inventory-undo-sale-button");

    if (!button || typeof ensureSaleHistory !== "function") {
        return;
    }

    const count = ensureSaleHistory().length;

    button.textContent = "↩️ Cofnij sprzedaż (" + count + ")";
    button.disabled = count === 0;
}

(function hookSaleUndoButtonUpdates() {
    if (typeof updateInventoryTrashSellButton !== "function") {
        return;
    }

    const original = updateInventoryTrashSellButton;

    updateInventoryTrashSellButton = function () {
        original();
        updateSaleUndoButton();
    };
})();
