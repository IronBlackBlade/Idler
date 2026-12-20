/*
 * Interfejs drzewek umiejętności zawodów (dane: js/data/professionSkillsData.js,
 * logika: js/professionSkills.js). Okno otwiera się przyciskiem na ekranie zawodu
 * oraz kafelkiem w Bohater → Umiejętności.
 */
let openProfessionSkillsTreeId = null;

function closeProfessionSkillsPanel() {
    const overlay = document.getElementById("profession-skills-overlay");
    if (overlay) {
        overlay.remove();
    }
    openProfessionSkillsTreeId = null;
}

function openProfessionSkillsPanel(treeId) {
    if (!getProfessionSkillTree(treeId)) {
        return;
    }
    openProfessionSkillsTreeId = treeId;
    renderProfessionSkillsPanel();
}

function escapeProfessionSkillText(text) {
    return String(text).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
}

function renderProfessionSkillsPanel() {
    const tree = getProfessionSkillTree(openProfessionSkillsTreeId);
    if (!tree) {
        return;
    }

    let overlay = document.getElementById("profession-skills-overlay");
    if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "profession-skills-overlay";
        overlay.className = "profession-skills-overlay";
        overlay.addEventListener("click", event => {
            if (event.target === overlay) {
                closeProfessionSkillsPanel();
            }
        });
        document.body.appendChild(overlay);
    }

    const previousBody = overlay.querySelector(".profession-skills-body");
    const savedScroll = previousBody ? previousBody.scrollTop : 0;

    const level = getProfessionLevel(tree.id);
    const available = getProfessionSkillPointsAvailable(tree.id);
    const earned = getProfessionSkillPointsEarned(tree.id);

    const branchesHtml = tree.branches.map(branch => {
        const skills = tree.skills.filter(skill => skill.branch === branch.id);
        const rows = skills.map(skill => {
            const current = getProfessionSkillLevel(skill.id);
            const check = canLearnProfessionSkill(skill.id);
            const maxed = current >= skill.maxLevel;
            const locked = current === 0 && !check.ok && !maxed;
            const stateClass = maxed ? "is-maxed" : current > 0 ? "is-learned" : locked ? "is-locked" : "";
            const hint = maxed ? "" : check.ok ? "" : check.reason;
            return `
                <div class="profession-skill-row ${stateClass}" data-profession-skill="${skill.id}">
                    <div class="profession-skill-info">
                        <strong>${escapeProfessionSkillText(skill.name)}</strong>
                        <span class="profession-skill-level">${current}/${skill.maxLevel}</span>
                        <p>${escapeProfessionSkillText(skill.description)}</p>
                        ${hint ? `<small class="profession-skill-hint">${escapeProfessionSkillText(hint)}</small>` : ""}
                    </div>
                    <button type="button" class="profession-skill-learn"
                        data-profession-learn="${skill.id}" ${check.ok ? "" : "disabled"}
                        aria-label="Rozwiń: ${escapeProfessionSkillText(skill.name)}">+${skill.costPerLevel}</button>
                </div>`;
        }).join("");
        return `<div class="profession-skill-branch"><h4>${escapeProfessionSkillText(branch.name)}</h4>${rows}</div>`;
    }).join("");

    overlay.innerHTML = `
        <section class="profession-skills-dialog" role="dialog" aria-modal="true">
            <header class="profession-skills-header">
                <div>
                    <h3>${tree.icon} ${escapeProfessionSkillText(tree.name)}</h3>
                    <p>${escapeProfessionSkillText(tree.intro)}</p>
                </div>
                <button type="button" class="profession-skills-close" data-profession-close aria-label="Zamknij">✕</button>
            </header>
            <div class="profession-skills-points">
                <span>Poziom zawodu: <strong>${level}</strong></span>
                <span>Punkty zawodu: <strong data-profession-points>${available}</strong> / ${earned} <small>(kolejny za ${getProfessionLevelsToNextPoint(tree.id)} lvl)</small></span>
            </div>
            <div class="profession-skills-body">${branchesHtml}</div>
            <footer class="profession-skills-footer">
                <small>1 punkt co 3 poziomy zawodu + 1 dodatkowy co 10. Pierwszy reset drzewka jest darmowy, kolejne kosztują złoto.</small>
                <button type="button" class="game-dialog-cancel" data-profession-reset>Resetuj drzewko</button>
            </footer>
        </section>`;

    const newBody = overlay.querySelector(".profession-skills-body");
    if (newBody && savedScroll > 0) {
        newBody.scrollTop = savedScroll;
    }

    overlay.querySelector("[data-profession-close]").onclick = closeProfessionSkillsPanel;
    overlay.querySelectorAll("[data-profession-learn]").forEach(button => {
        button.onclick = () => {
            learnProfessionSkill(button.dataset.professionLearn);
            renderProfessionSkillsPanel();
            renderProfessionSkillsCards();
        };
    });
    overlay.querySelector("[data-profession-reset]").onclick = async () => {
        const cost = getProfessionSkillResetCost(tree.id);
        const ok = typeof showGameConfirm === "function"
            ? await showGameConfirm("Zresetować drzewko „" + tree.name + "”? Wszystkie punkty wrócą do puli.\nKoszt: " + (cost > 0 ? cost.toLocaleString("pl-PL") + " złota." : "za darmo (pierwszy reset tego drzewka)."), { confirmText: "Resetuj" })
            : true;
        if (ok) {
            const result = resetProfessionSkillsWithCost(tree.id);
            if (!result.ok && typeof showNotification === "function") {
                showNotification(result.reason, "error");
            }
            renderProfessionSkillsPanel();
            renderProfessionSkillsCards();
        }
    };
}

/* Kafelki drzewek w Bohater → Umiejętności. */
function renderProfessionSkillsCards() {
    const host = document.getElementById("profession-skills-card-body");
    if (!host || typeof player === "undefined" || !player) {
        return;
    }
    host.innerHTML = Object.values(professionSkillTrees).map(tree => `
        <button type="button" class="profession-skills-open" data-profession-open="${tree.id}">
            <span>${tree.icon} ${escapeProfessionSkillText(tree.name)}</span>
            <small>Punkty: ${getProfessionSkillPointsAvailable(tree.id)}</small>
        </button>`).join("");
    host.querySelectorAll("[data-profession-open]").forEach(button => {
        button.onclick = () => openProfessionSkillsPanel(button.dataset.professionOpen);
    });
}
