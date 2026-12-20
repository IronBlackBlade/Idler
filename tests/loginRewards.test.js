const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("nagroda za logowanie: odbiór raz dziennie, seria i skalowanie z poziomem", async () => {
    const g = await openGame({ seed: 3 });
    const r = await g.evaluate(() => {
        const out = {};
        player.level = 1;
        const lowGold = getLoginRewardForDay(1).gold;
        player.level = 40;
        player.expToNextLevel = 5000;
        const highGold = getLoginRewardForDay(1).gold;
        out.scales = highGold > lowGold * 50;
        out.potion40 = getLoginRewardPotionId();
        player.level = 10;
        out.potion10 = getLoginRewardPotionId();

        out.available0 = isLoginRewardAvailable();
        out.day0 = getLoginRewardDayNumber();
        const goldBefore = player.gold;
        out.claim1 = claimLoginReward();
        out.goldGained = player.gold > goldBefore;
        out.claim2 = claimLoginReward();
        out.availableAfter = isLoginRewardAvailable();
        out.streak1 = player.loginRewards.streak;

        // wczoraj odebrane -> kolejny dzień cyklu
        player.loginRewards.lastClaimDay = getDailyQuestPreviousDayKey(getDailyQuestDayKey());
        out.next = getLoginRewardDayNumber();
        // pominięty dzień -> reset serii
        player.loginRewards.lastClaimDay = "2000-01-01";
        out.reset = getLoginRewardDayNumber();
        out.streakReset = player.loginRewards.streak;

        // dzień 3 daje mikstury
        player.level = 20;
        player.loginRewards = { lastClaimDay: getDailyQuestPreviousDayKey(getDailyQuestDayKey()), streak: 2, totalClaims: 2 };
        const before = getInventoryCountForTest("health_potion");
        out.claim3 = claimLoginReward();
        out.potionsAdded = getInventoryCountForTest("health_potion") - before;
        renderLoginRewards();
        out.rendered = document.querySelectorAll("#login-rewards .login-reward-day").length;
        return out;

        function getInventoryCountForTest(id) {
            return (player.inventory || []).filter((x) => x.itemId === id)
                .reduce((s, x) => s + (x.quantity || 0), 0);
        }
    });
    assert.equal(r.scales, true);
    assert.equal(r.potion40, "large_health_potion");
    assert.equal(r.potion10, "small_health_potion");
    assert.equal(r.available0, true);
    assert.equal(r.day0, 1);
    assert.equal(r.claim1, true);
    assert.equal(r.goldGained, true);
    assert.equal(r.claim2, false);
    assert.equal(r.availableAfter, false);
    assert.equal(r.streak1, 1);
    assert.equal(r.next, 2);
    assert.equal(r.reset, 1);
    assert.equal(r.streakReset, 0);
    assert.equal(r.claim3, true);
    assert.equal(r.potionsAdded, 3);
    assert.equal(r.rendered, 7);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("okno nagrody przy starcie: pokazuje się raz, odbiera nagrodę i znika", async () => {
    const g = await openGame({ seed: 4 });
    const r = await g.evaluate(() => {
        const out = {};
        out.shown = showLoginRewardPrompt();
        out.overlay = !!document.getElementById("login-reward-prompt");
        out.shownAgain = showLoginRewardPrompt();
        document.querySelector("[data-login-reward-claim]").click();
        out.closed = !document.getElementById("login-reward-prompt");
        out.claimed = !isLoginRewardAvailable();
        loginRewardPromptShown = false;
        out.noPromptWhenClaimed = showLoginRewardPrompt();
        return out;
    });
    assert.equal(r.shown, true);
    assert.equal(r.overlay, true);
    assert.equal(r.shownAgain, false);
    assert.equal(r.closed, true);
    assert.equal(r.claimed, true);
    assert.equal(r.noPromptWhenClaimed, false);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
