/*
 * Kropki ostrzegawcze w menu bocznym.
 * - niewydane punkty drzewka zawodu -> kropka przy zawodzie,
 * - niewydane punkty atrybutów / umiejętności -> kropka przy zakładce Bohatera.
 * Kategoria menu dostaje kropkę, gdy ma w sobie przycisk z kropką.
 */
const MENU_ALERT_PROFESSIONS = ["mining", "herbalism", "fishing", "garden", "alchemy", "cooking"];

function getMenuAlerts() {
    const alerts = [];
    if (typeof player === "undefined" || !player) return alerts;
    if (typeof getProfessionSkillPointsAvailable === "function") {
        MENU_ALERT_PROFESSIONS.forEach((treeId) => {
            let points = 0;
            try {
                points = getProfessionSkillPointsAvailable(treeId) || 0;
                // Kropka tylko, gdy da się naprawdę coś rozwinąć (nie, gdy całe drzewko jest wymaksowane).
                if (points > 0 && typeof getProfessionSkillTree === "function" && typeof canLearnProfessionSkill === "function") {
                    const tree = getProfessionSkillTree(treeId);
                    const canSpend = !tree || tree.skills.some((skill) => canLearnProfessionSkill(skill.id).ok);
                    if (!canSpend) points = 0;
                }
            } catch (e) { points = 0; }
            if (points > 0) {
                alerts.push({ selector: `[data-menu-section="${treeId}"]`, text: `Niewydane punkty zawodu: ${points}` });
            }
        });
    }
    try {
        const plots = (player.garden && player.garden.plots) || [];
        const ready = plots.filter((plot) => typeof isGardenPlotReady === "function" && isGardenPlotReady(plot)).length;
        if (ready > 0) {
            alerts.push({ selector: '[data-menu-section="garden"]', text: `Gotowe do zbioru: ${ready}` });
        }
    } catch (e) { /* ogród niedostępny */ }
    try {
        const tavern = player.tavern;
        const texts = [];
        if (tavern && tavern.lastCompletedJob && tavern.lastCompletedJob.claimed !== true) {
            texts.push("Łup do odebrania");
        }
        const orders = (tavern && tavern.kitchen && tavern.kitchen.activeOrders) || [];
        if (typeof canCompleteTavernOrder === "function" && orders.some((order) => canCompleteTavernOrder(order.id))) {
            texts.push("Zamówienie gotowe do oddania");
        }
        if (texts.length) {
            alerts.push({ selector: '[data-menu-section="tavern"]', text: texts.join(", ") });
        }
    } catch (e) { /* karczma niedostępna */ }
    if ((player.attributePoints || 0) > 0) {
        alerts.push({ selector: '[data-hero-menu-tab="attributes"]', text: `Niewydane punkty atrybutów: ${player.attributePoints}` });
    }
    if ((player.skillPoints || 0) > 0) {
        alerts.push({ selector: '[data-hero-menu-tab="skills"]', text: `Niewydane punkty umiejętności: ${player.skillPoints}` });
    }
    return alerts;
}

function updateMenuAlerts() {
    const menu = document.getElementById("menu");
    if (!menu) return;
    const active = new Map();
    getMenuAlerts().forEach((alert) => {
        menu.querySelectorAll(alert.selector).forEach((button) => {
            if (button.closest(".menu-quick-tiles")) return;
            active.set(button, alert.text);
        });
    });
    menu.querySelectorAll(".has-menu-alert").forEach((el) => {
        if (!active.has(el) && !el.classList.contains("menu-category-toggle")) {
            el.classList.remove("has-menu-alert");
            if (el.dataset.menuAlertTitle) { el.removeAttribute("title"); delete el.dataset.menuAlertTitle; }
        }
    });
    active.forEach((text, button) => {
        button.classList.add("has-menu-alert");
        button.title = text;
        button.dataset.menuAlertTitle = "1";
    });
    menu.querySelectorAll(".menu-category").forEach((section) => {
        const toggle = section.querySelector(".menu-category-toggle");
        if (!toggle) return;
        const has = !!section.querySelector(".menu-category-items .has-menu-alert");
        toggle.classList.toggle("has-menu-alert", has);
    });
}

setInterval(updateMenuAlerts, 3000);
// Odświeżenie zaraz po kliknięciu (odebranie łupu, wydanie punktu itp.), bez czekania na zegar.
document.addEventListener("click", () => setTimeout(updateMenuAlerts, 250));
document.addEventListener("DOMContentLoaded", () => setTimeout(updateMenuAlerts, 500));
