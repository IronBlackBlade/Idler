/*
 * Wspólne narzędzia testów: uruchamiają prawdziwą grę (index.html) w Chromium
 * bez dostępu do sieci, z deterministycznym losowaniem i czystym localStorage.
 */
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const GAME_URL = pathToFileURL(path.resolve(process.env.IDLER_ROOT || path.join(__dirname, ".."), "index.html")).href + "?env=prod";

let browserPromise = null;

function getBrowser() {
    if (!browserPromise) {
        browserPromise = chromium.launch();
    }

    return browserPromise;
}

async function closeBrowser() {
    if (browserPromise) {
        const browser = await browserPromise;
        await browser.close();
        browserPromise = null;
    }
}

/*
 * Prosty, powtarzalny generator liczb pseudolosowych (mulberry32),
 * podmieniany za Math.random, żeby testy walki i offline były stabilne.
 */
const SEEDED_RANDOM_SOURCE = `
    (function () {
        let state = 123456789;
        window.__seedRandom = function (seed) {
            state = seed >>> 0;
        };
        Math.random = function () {
            state = (state + 0x6D2B79F5) >>> 0;
            let t = state;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    })();
`;

/*
 * Otwiera nową grę. Opcje:
 *  - storage: obiekt {klucz: wartość} wpisany do localStorage przed startem gry
 *    (np. zapis do testu migracji),
 *  - seed: ziarno losowania,
 *  - keepOverlays: true = nie usuwa okien powitalnych/podsumowań (np. raportu offline).
 */
async function openGame(options = {}) {
    const browser = await getBrowser();
    const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
    const page = await context.newPage();
    const pageErrors = [];

    page.on("pageerror", error => pageErrors.push(error.message));

    // Gra nie może wychodzić do sieci (Supabase) podczas testów.
    await context.route(/^https?:/, route => route.abort());

    // Zegar sterowany z testu: timery i Date.now() zależą od advance(), nie od czasu rzeczywistego.
    await page.clock.install({ time: options.startTime || new Date("2026-01-15T12:00:00Z") });

    await page.addInitScript(SEEDED_RANDOM_SOURCE);
    await page.addInitScript(
        ({ storage }) => {
            try {
                localStorage.clear();
                Object.entries(storage || {}).forEach(([key, value]) => {
                    localStorage.setItem(
                        key,
                        typeof value === "string" ? value : JSON.stringify(value)
                    );
                });
            } catch (error) { /* brak localStorage */ }
        },
        { storage: options.storage || null }
    );

    await page.goto(GAME_URL);
    await page.waitForFunction(() => typeof player !== "undefined" && typeof saveGame === "function");
    await page.evaluate(seed => window.__seedRandom(seed), options.seed || 1);

    // Okna powitalne/samouczek nie są częścią testów logiki.
    if (!options.keepOverlays) {
        await page.evaluate(() => {
            document
                .querySelectorAll("[id*=overlay], .tutorial-overlay, .modal-overlay")
                .forEach(element => element.remove());
        });
    }

    return {
        page,
        context,
        pageErrors,
        evaluate: (fn, arg) => page.evaluate(fn, arg),
        advance: milliseconds => page.clock.runFor(milliseconds),
        close: () => context.close()
    };
}

module.exports = { openGame, closeBrowser, GAME_URL };
