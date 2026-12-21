/*
 * Codzienna nagroda za logowanie.
 *
 * - 7-dniowy cykl, odbiór raz na dzień gry (ten sam reset co zlecenia dzienne).
 * - Pominięty dzień zeruje serię (cykl zaczyna się od dnia 1).
 * - Nagrody skalują się z poziomem bohatera (złoto i EXP tak jak zlecenia dzienne,
 *   mikstury wyższego poziomu przy wyższym poziomie), a kolejne ukończone cykle
 *   dają niewielki stały bonus.
 * Stan: player.loginRewards = { lastClaimDay, streak, totalClaims }.
 */

const LOGIN_REWARD_CYCLE_LENGTH = 7;
const LOGIN_REWARD_CYCLE_BONUS = 0.02;
const LOGIN_REWARD_CYCLE_BONUS_MAX = 0.5;

const LOGIN_REWARD_DAYS = [
    { goldMultiplier: 0.5, expMultiplier: 0, potions: 0 },
    { goldMultiplier: 0, expMultiplier: 1, potions: 0 },
    { goldMultiplier: 1, expMultiplier: 0, potions: 3 },
    { goldMultiplier: 0, expMultiplier: 1.5, potions: 0 },
    { goldMultiplier: 1.5, expMultiplier: 0, potions: 0 },
    { goldMultiplier: 0, expMultiplier: 2, potions: 5 },
    { goldMultiplier: 3, expMultiplier: 3, potions: 6 }
];

function ensureLoginRewardState() {
    if (!player.loginRewards || typeof player.loginRewards !== "object") {
        player.loginRewards = { lastClaimDay: null, streak: 0, totalClaims: 0 };
    }
    const state = player.loginRewards;
    state.streak = Math.max(0, Math.floor(Number(state.streak) || 0));
    state.totalClaims = Math.max(0, Math.floor(Number(state.totalClaims) || 0));

    const today = getDailyQuestDayKey();
    if (
        state.lastClaimDay &&
        state.lastClaimDay !== today &&
        state.lastClaimDay !== getDailyQuestPreviousDayKey(today)
    ) {
        state.streak = 0;
    }
    return state;
}

function isLoginRewardAvailable() {
    return ensureLoginRewardState().lastClaimDay !== getDailyQuestDayKey();
}

/* Numer dnia cyklu (1-7), który jest do odebrania teraz albo był odebrany dziś. */
function getLoginRewardDayNumber() {
    const state = ensureLoginRewardState();
    if (state.lastClaimDay === getDailyQuestDayKey()) {
        return ((state.streak - 1) % LOGIN_REWARD_CYCLE_LENGTH) + 1;
    }
    return (state.streak % LOGIN_REWARD_CYCLE_LENGTH) + 1;
}

function getLoginRewardCycleMultiplier() {
    const cycles = Math.floor(ensureLoginRewardState().totalClaims / LOGIN_REWARD_CYCLE_LENGTH);
    return 1 + Math.min(LOGIN_REWARD_CYCLE_BONUS_MAX, cycles * LOGIN_REWARD_CYCLE_BONUS);
}

function getLoginRewardPotionId() {
    const level = Math.max(1, Number(player.level) || 1);
    if (level >= 35) {
        return "large_health_potion";
    }
    return level >= 15 ? "health_potion" : "small_health_potion";
}

function getLoginRewardForDay(dayNumber) {
    const config = LOGIN_REWARD_DAYS[(dayNumber - 1) % LOGIN_REWARD_CYCLE_LENGTH];
    const multiplier = getLoginRewardCycleMultiplier();
    return {
        gold: config.goldMultiplier > 0
            ? Math.floor(getDailyQuestGoldReward("daily") * config.goldMultiplier * multiplier)
            : 0,
        exp: config.expMultiplier > 0
            ? Math.floor(getDailyQuestHeroExp("daily") * config.expMultiplier * multiplier)
            : 0,
        potionId: config.potions > 0 ? getLoginRewardPotionId() : null,
        potions: config.potions
    };
}

function describeLoginReward(reward) {
    const parts = [];
    if (reward.gold > 0) {
        parts.push("💰 " + reward.gold.toLocaleString("pl-PL"));
    }
    if (reward.exp > 0) {
        parts.push("✨ " + reward.exp.toLocaleString("pl-PL") + " EXP");
    }
    if (reward.potions > 0 && typeof items !== "undefined" && items[reward.potionId]) {
        parts.push("🧪 " + reward.potions + "× " + items[reward.potionId].name);
    }
    return parts;
}

function claimLoginReward() {
    if (!isLoginRewardAvailable()) {
        return false;
    }
    const state = ensureLoginRewardState();
    const dayNumber = getLoginRewardDayNumber();
    const reward = getLoginRewardForDay(dayNumber);

    state.lastClaimDay = getDailyQuestDayKey();
    state.streak += 1;
    state.totalClaims += 1;

    if (reward.gold > 0 || reward.exp > 0) {
        grantDailyQuestReward(reward.gold, reward.exp, "Nagroda za logowanie (dzień " + dayNumber + ")");
    }
    if (reward.potions > 0 && typeof addItemToInventory === "function") {
        addItemToInventory(reward.potionId, reward.potions);
        if (typeof addCombatLog === "function" && items[reward.potionId]) {
            addCombatLog("🎁 Nagroda za logowanie: +" + reward.potions + "× " + items[reward.potionId].name + ".");
        }
    }
    if (typeof showNotification === "function") {
        showNotification("🎁 Odebrano nagrodę za logowanie (dzień " + dayNumber + "/" + LOGIN_REWARD_CYCLE_LENGTH + ")!", "success");
    }
    if (typeof finishDailyQuestAction === "function") {
        finishDailyQuestAction();
    }
    return true;
}

function renderLoginRewards() {
    const container = document.getElementById("login-rewards");
    if (!container) {
        return;
    }
    const state = ensureLoginRewardState();
    const available = isLoginRewardAvailable();
    const current = getLoginRewardDayNumber();
    const bonusPercent = Math.round((getLoginRewardCycleMultiplier() - 1) * 100);

    const days = LOGIN_REWARD_DAYS.map((_, index) => {
        const day = index + 1;
        const claimed = available ? day < current : day <= current;
        const isCurrent = available && day === current;
        const lines = describeLoginReward(getLoginRewardForDay(day))
            .map((line) => "<span>" + line + "</span>")
            .join("");
        return '<div class="login-reward-day' + (claimed ? " claimed" : "") +
            (isCurrent ? " current" : "") + '">' +
            "<strong>Dzień " + day + (claimed ? " ✔" : "") + "</strong>" + lines + "</div>";
    }).join("");

    container.innerHTML =
        '<section class="daily-quests-section login-rewards-section">' +
        "<h3>🎁 Nagroda za logowanie <small>seria: " + state.streak + " dni</small></h3>" +
        (bonusPercent > 0
            ? '<p class="daily-quests-streak">Bonus za ukończone cykle: +' + bonusPercent + "%</p>"
            : "") +
        '<div class="login-reward-grid">' + days + "</div>" +
        '<button class="daily-bonus-button login-reward-button" ' +
        (available ? "" : "disabled ") + 'onclick="claimLoginReward()">' +
        (available ? "🎁 Odbierz nagrodę (dzień " + current + ")" : "✔ Odebrano – wróć jutro") +
        "</button></section>";
}

/*
 * Okno przy starcie gry: gdy czeka nagroda za logowanie, pokazujemy ją raz na sesję.
 * Czekamy, aż zamkną się inne okna na pełnym ekranie (podsumowanie offline, samouczek…).
 */
let loginRewardPromptShown = false;

function isFullScreenOverlayOpen() {
    return Array.from(document.body.children).some((element) => {
        if (element.id === "login-reward-prompt") {
            return false;
        }
        const style = getComputedStyle(element);
        if (style.position !== "fixed" || style.display === "none" || style.visibility === "hidden") {
            return false;
        }
        const rect = element.getBoundingClientRect();
        return rect.width >= window.innerWidth * 0.9 && rect.height >= window.innerHeight * 0.9;
    });
}

function closeLoginRewardPrompt() {
    const overlay = document.getElementById("login-reward-prompt");
    if (overlay) {
        overlay.remove();
    }
}

function showLoginRewardPrompt() {
    if (loginRewardPromptShown || !isLoginRewardAvailable() || document.getElementById("login-reward-prompt")) {
        return false;
    }
    loginRewardPromptShown = true;

    const dayNumber = getLoginRewardDayNumber();
    const lines = describeLoginReward(getLoginRewardForDay(dayNumber))
        .map((line) => "<p>" + line + "</p>")
        .join("");

    const upcoming = [1, 2, 3].map((offset) => {
        const nextDay = ((dayNumber - 1 + offset) % LOGIN_REWARD_CYCLE_LENGTH) + 1;
        return "<li><strong>Dzień " + nextDay + ":</strong> " +
            describeLoginReward(getLoginRewardForDay(nextDay)).join(" · ") + "</li>";
    }).join("");

    const overlay = document.createElement("div");
    overlay.id = "login-reward-prompt";
    overlay.className = "game-dialog-overlay";
    overlay.innerHTML =
        '<section class="game-dialog login-reward-dialog" role="dialog" aria-modal="true">' +
        '<h2 class="game-dialog-title">🎁 Nagroda za logowanie</h2>' +
        '<div class="game-dialog-message"><p>Dzień ' + dayNumber + " z " + LOGIN_REWARD_CYCLE_LENGTH +
        " – seria: " + ensureLoginRewardState().streak + " dni</p>" + lines +
        '<div class="login-reward-upcoming"><span>W następne dni:</span><ul>' + upcoming + "</ul></div></div>" +
        '<div class="game-dialog-actions">' +
        '<button type="button" class="game-dialog-cancel" data-login-reward-later>Później</button>' +
        '<button type="button" class="game-dialog-confirm" data-login-reward-claim>Odbierz</button>' +
        "</div></section>";

    overlay.querySelector("[data-login-reward-later]").addEventListener("click", closeLoginRewardPrompt);
    overlay.querySelector("[data-login-reward-claim]").addEventListener("click", () => {
        closeLoginRewardPrompt();
        claimLoginReward();
    });
    overlay.addEventListener("click", (event) => {
        if (event.target === overlay) {
            closeLoginRewardPrompt();
        }
    });
    document.body.appendChild(overlay);
    return true;
}

function startLoginRewardPrompt() {
    let attempts = 0;
    const timer = setInterval(() => {
        attempts += 1;
        if (loginRewardPromptShown || attempts > 40) {
            clearInterval(timer);
            return;
        }
        if (typeof player === "undefined" || !player || typeof getDailyQuestDayKey !== "function") {
            return;
        }
        if (!isLoginRewardAvailable()) {
            clearInterval(timer);
            return;
        }
        if (!isFullScreenOverlayOpen()) {
            clearInterval(timer);
            showLoginRewardPrompt();
        }
    }, 2000);
}

// Zautomatyzowane przeglądarki (testy) nie dostają okna przy starcie.
if (typeof document !== "undefined" && !(typeof navigator !== "undefined" && navigator.webdriver)) {
    document.addEventListener("DOMContentLoaded", () => setTimeout(startLoginRewardPrompt, 2500));
}
