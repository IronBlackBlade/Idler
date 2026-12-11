/* ======================================================
   KODEKS VELMORY - ekran (wersja 0.3.0)
   Działy Kroniki i Atlas. Pozostałe działy (CODEX_SECTIONS z ready:false)
   nie są pokazywane, dopóki nie dostaną własnego interfejsu.
   Tekst wstawiany jest przez textContent (bez innerHTML).
   ====================================================== */

let codexActiveSection = "chronicles";

function codexEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function codexCard(icon, title, bodyBuilder, options = {}) {
    const card = codexEl("details", "codex-card" + (options.locked ? " codex-card-locked" : ""));
    card.dataset.codexEntry = options.entryId || "";
    if (options.open) card.open = true;

    const summary = codexEl("summary", "codex-card-title");
    summary.appendChild(codexEl("span", "codex-card-icon", icon));
    summary.appendChild(codexEl("span", "", title));
    card.appendChild(summary);

    const body = codexEl("div", "codex-card-body");
    bodyBuilder(body);
    card.appendChild(body);
    return card;
}

function codexParagraphs(body, list) {
    list.forEach(text => body.appendChild(codexEl("p", "", text)));
}

function renderCodexChronicles(root) {
    WORLD_LORE.chronicles.forEach(entry => {
        if (!isCodexEntryDiscovered(entry.id)) {
            root.appendChild(codexCard("❓", "Nieznana kronika", body => {
                body.appendChild(codexEl("p", "codex-hint", entry.hint || "Tej wiedzy jeszcze nie posiadasz."));
            }, { locked: true, entryId: entry.id }));
            return;
        }

        root.appendChild(codexCard(entry.icon, entry.title, body => {
            codexParagraphs(body, entry.paragraphs);

            if (entry.kind === "forces") {
                WORLD_LORE.forces.forEach(force => {
                    const row = codexEl("div", "codex-sub");
                    row.appendChild(codexEl("strong", "", force.icon + " " + force.name));
                    row.appendChild(codexEl("p", "", force.text));
                    body.appendChild(row);
                });
            }

            if (entry.kind === "eras") {
                WORLD_LORE.eras.forEach(era => {
                    /* Era Upadku zdradza dopiero wpis o Rozdarciu. */
                    const hidden = era.id === "era_fall" && !isCodexEntryDiscovered("chronicle_rift");
                    const row = codexEl("div", "codex-sub");
                    row.appendChild(codexEl(
                        "strong",
                        "",
                        era.number + ". " + (hidden ? "Era zatarta w pamięci" : era.name) +
                        (era.id === "era_rebuilding" ? " (obecna)" : "")
                    ));
                    row.appendChild(codexEl(
                        "p",
                        "",
                        hidden ? "Kroniki z tego okresu są niekompletne. Szukaj dalszych śladów." : era.text
                    ));
                    body.appendChild(row);
                });
            }
        }, { entryId: entry.id, open: entry.id === "chronicle_world" }));
    });
}

function renderCodexAtlas(root) {
    getCodexRegionKeys().forEach(locationId => {
        const entryId = "region_" + locationId;
        const location = locations[locationId];

        if (!isCodexEntryDiscovered(entryId)) {
            root.appendChild(codexCard("❓", "Nieodkryty region", body => {
                body.appendChild(codexEl(
                    "p",
                    "codex-hint",
                    "Dotrzesz tu na poziomie " + getRegionUnlockLevel(locationId) + "."
                ));
            }, { locked: true, entryId }));
            return;
        }

        const lore = REGION_LORE[locationId];
        const icon = String(location.name || "").split(" ")[0] || "🗺️";

        root.appendChild(codexCard(icon, lore.loreName, body => {
            body.appendChild(codexEl("p", "codex-region-name", "W grze: " + location.name));
            body.appendChild(codexEl("p", "", lore.worldText));
            body.appendChild(codexEl("strong", "", "Historia"));
            body.appendChild(codexEl("p", "", lore.history));

            if (lore.riftConnection) {
                body.appendChild(codexEl("strong", "", "Ślady Rozdarcia"));
                body.appendChild(codexEl(
                    "p",
                    "",
                    isCodexEntryDiscovered("chronicle_rift")
                        ? lore.riftConnection
                        : "Coś tu jest nie tak, ale nie wiesz jeszcze, co to znaczy."
                ));
            }

            body.appendChild(codexEl("p", "codex-atmosphere", "„" + lore.atmosphere + "”"));
        }, { entryId }));
    });
}

function renderCodex() {
    const root = document.getElementById("codex-content");
    if (!root) return;

    root.replaceChildren();

    if (!isCodexUnlocked()) {
        root.appendChild(codexEl(
            "p",
            "codex-hint",
            "Kodeks otworzy się po odebraniu nagrody za pierwsze zadanie."
        ));
        return;
    }

    const readySections = CODEX_SECTIONS.filter(section => section.ready);

    if (!readySections.some(section => section.id === codexActiveSection)) {
        codexActiveSection = readySections[0].id;
    }

    const tabs = codexEl("div", "journal-tabs codex-tabs");
    readySections.forEach(section => {
        const button = codexEl("button", section.id === codexActiveSection ? "active" : "", section.icon + " " + section.name);
        button.type = "button";
        button.dataset.codexTab = section.id;
        button.addEventListener("click", () => openCodexSection(section.id));
        tabs.appendChild(button);
    });
    root.appendChild(tabs);

    const list = codexEl("div", "codex-list");
    if (codexActiveSection === "atlas") renderCodexAtlas(list);
    else renderCodexChronicles(list);
    root.appendChild(list);
}

function openCodexSection(sectionId) {
    codexActiveSection = sectionId;
    renderCodex();
}

function openCodex() {
    showScreen("screen-codex");
}

if (typeof updateCodexMenuVisibility === "function") updateCodexMenuVisibility();
