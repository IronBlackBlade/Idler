const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

/* Ranking ma dwie grupy: Bohater i Aktywności (kopalnia, zielarstwo, łowienie, gotowanie, wytwarzanie, alchemia). */
test("ranking: grupa Aktywności pyta serwer o właściwy wskaźnik i pokazuje poziomy", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(async () => {
        const calls = [];
        window.IdlerAccounts = {
            getState: () => ({ status: "signedIn" }),
            getClient: () => ({
                rpc: async (name, args) => {
                    calls.push([name, args.p_metric]);
                    if (name === "idler_get_ranking") {
                        return { data: [{ rank: 1, username: "Kopacz", value: 20, level: 33, is_me: false, avatar_id: null }] };
                    }
                    return { data: [{ rank: 1, value: 20, flagged: false, total_players: 1 }] };
                },
            }),
            subscribe: () => {},
        };
        openRankingScreen();
        await new Promise(r => setTimeout(r, 50));
        const groups = [...document.querySelectorAll(".ranking-group-tabs .ranking-tab")].map(b => b.textContent);
        const heroTabs = [...document.querySelectorAll(".ranking-metric-tabs .ranking-tab")].map(b => b.textContent);
        [...document.querySelectorAll(".ranking-group-tabs .ranking-tab")].find(b => b.textContent.includes("Aktywności")).click();
        await new Promise(r => setTimeout(r, 50));
        const activityTabs = [...document.querySelectorAll(".ranking-metric-tabs .ranking-tab")].map(b => b.textContent);
        [...document.querySelectorAll(".ranking-metric-tabs .ranking-tab")].find(b => b.textContent.includes("Alchemia")).click();
        await new Promise(r => setTimeout(r, 50));
        return {
            groups, heroTabs, activityTabs, calls,
            value: document.querySelector(".ranking-value")?.textContent,
            level: document.querySelector(".ranking-level")?.textContent,
            mine: document.querySelector(".ranking-mine")?.textContent,
        };
    });
    assert.equal(r.groups.length, 2);
    assert.equal(r.heroTabs.length, 3);
    assert.equal(r.activityTabs.length, 6);
    assert.ok(r.calls.some(c => c[1] === "mining"), "pierwszy wskaźnik aktywności to kopalnia");
    assert.ok(r.calls.some(c => c[1] === "alchemy"), "wskaźnik alchemii");
    assert.equal(r.value, "poz. 20");
    assert.equal(r.level, "bohater poz. 33");
    assert.ok(r.mine.includes("poz. 20"));
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("ranking łowienia: ta sama tabela pokazuje największą rybę gracza", async () => {
    const g = await openGame();
    await g.page.setViewportSize({ width: 390, height: 844 });
    const r = await g.evaluate(async () => {
        const fishId = Object.keys(items)[0];
        window.IdlerAccounts = {
            getState: () => ({ status: "signedIn" }),
            getClient: () => ({
                rpc: async (name) => {
                    if (name === "idler_get_ranking") {
                        return { data: [
                            { rank: 1, username: "Wedkarz", value: 20, level: 30, is_me: false, avatar_id: null, detail: fishId + "|63.5" },
                            { rank: 2, username: "Nowy", value: 3, level: 5, is_me: false, avatar_id: null, detail: null }
                        ] };
                    }
                    return { data: [{ rank: 1, value: 20, flagged: false, total_players: 2 }] };
                },
            }),
            subscribe: () => {},
        };
        openRankingScreen();
        await new Promise(r => setTimeout(r, 50));
        [...document.querySelectorAll(".ranking-group-tabs .ranking-tab")].find(b => b.textContent.includes("Aktywności")).click();
        await new Promise(r => setTimeout(r, 50));
        [...document.querySelectorAll(".ranking-metric-tabs .ranking-tab")].find(b => b.textContent.includes("Łowienie")).click();
        await new Promise(r => setTimeout(r, 50));
        const extras = [...document.querySelectorAll(".ranking-extra")].map(e => e.textContent);
        return { extras, fishName: items[fishId].name, value: document.querySelector(".ranking-value")?.textContent };
    });
    assert.equal(r.extras.length, 2);
    assert.ok(r.extras[0].includes(r.fishName));
    assert.match(r.extras[0], /63,5\s*cm/);
    assert.equal(r.extras[1], "🐟 –");
    assert.equal(r.value, "poz. 20");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
