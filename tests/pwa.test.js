const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".json": "application/json",
    ".webmanifest": "application/manifest+json"
};

/* Prosty serwer plików gry; indexTransform pozwala podmienić index.html (symulacja nowej wersji). */
function startServer() {
    const state = { indexTransform: html => html };
    const server = http.createServer((request, response) => {
        const url = new URL(request.url, "http://localhost");
        let file = decodeURIComponent(url.pathname);
        if (file.endsWith("/")) {
            file += "index.html";
        }
        const full = path.join(ROOT, file);
        if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
            response.writeHead(404);
            response.end("nie ma");
            return;
        }
        let body = fs.readFileSync(full);
        if (file === "/index.html") {
            body = Buffer.from(state.indexTransform(body.toString("utf8")));
        }
        response.writeHead(200, {
            "Content-Type": TYPES[path.extname(full)] || "application/octet-stream",
            "Cache-Control": "no-store"
        });
        response.end(body);
    });

    return new Promise(resolve => {
        server.listen(0, "127.0.0.1", () => {
            resolve({ server, state, origin: "http://127.0.0.1:" + server.address().port });
        });
    });
}

async function openOnServer(browser, origin, query = "?env=prod") {
    const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    // Gra nie wychodzi poza lokalny serwer (np. do Supabase).
    await context.route(url => url.origin !== origin, route => route.abort());
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    await page.goto(origin + "/" + query);
    await page.waitForFunction(() => typeof player !== "undefined" && typeof saveGame === "function");
    return { context, page, pageErrors };
}

const cachedUrls = page => page.evaluate(async () => {
    const names = await caches.keys();
    const urls = [];
    for (const name of names) {
        for (const request of await (await caches.open(name)).keys()) {
            urls.push(request.url);
        }
    }
    return urls;
});

async function waitForActiveWorker(page) {
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.waitForFunction(async () => {
        const registration = await navigator.serviceWorker.getRegistration();
        return Boolean(registration && registration.active && registration.active.state === "activated");
    });
}


/* Wszystkie pliki CSS wciągane przez @import (rekurencyjnie) z arkuszy podanych w index.html. */
function importedCssFromDisk() {
    const index = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
    const queue = [...index.matchAll(/<link rel="stylesheet" href="([^"?]+)/g)].map(m => m[1]);
    const found = new Set();
    while (queue.length > 0) {
        const file = queue.pop();
        const text = fs.readFileSync(path.join(ROOT, file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
        for (const match of text.matchAll(/@import\s+(?:url\(\s*)?["']?([^"')\s;?]+)/g)) {
            const imported = path.posix.join(path.posix.dirname(file), match[1]);
            if (!found.has(imported)) {
                found.add(imported);
                queue.push(imported);
            }
        }
    }
    return [...found];
}

function pngSize(file) {
    const buffer = fs.readFileSync(path.join(ROOT, file));
    assert.equal(buffer.subarray(1, 4).toString("ascii"), "PNG", file + " nie jest PNG");
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

let env;
let browser;

test.before(async () => {
    env = await startServer();
    browser = await chromium.launch();
});

test.after(async () => {
    await browser.close();
    env.server.close();
});

test("manifest i ikony: poprawne pola, istniejące pliki PNG we właściwych rozmiarach", () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.webmanifest"), "utf8"));
    assert.equal(manifest.name, "Velmora");
    assert.equal(manifest.display, "standalone");
    assert.ok(manifest.start_url.startsWith("."), "adresy względne działają na GitHub Pages w podkatalogu");
    assert.ok(manifest.icons.some(icon => icon.purpose === "maskable"));
    assert.ok(manifest.icons.some(icon => icon.sizes === "192x192"));
    assert.ok(manifest.icons.some(icon => icon.sizes === "512x512" && icon.purpose === "any"));

    for (const icon of manifest.icons) {
        const [width, height] = icon.sizes.split("x").map(Number);
        assert.deepEqual(pngSize(icon.src), { width, height }, icon.src);
    }
    assert.deepEqual(pngSize("icons/apple-touch-icon.png"), { width: 180, height: 180 });

    const index = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
    assert.match(index, /<link rel="manifest" href="manifest\.webmanifest">/);
    assert.match(index, /rel="apple-touch-icon"/);
});

test("service worker rejestruje się i trzyma w cache index oraz wszystkie pliki gry", async () => {
    const { context, page, pageErrors } = await openOnServer(browser, env.origin);
    await waitForActiveWorker(page);

    const index = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
    const expected = [...index.matchAll(/(?:src|href)="([^"#]+\.(?:js|css)\?v=[^"]+)"/g)].map(m => new URL(m[1], env.origin + "/").href);
    assert.ok(expected.length > 150, "powinno być ponad 150 plików gry");

    const urls = new Set(await cachedUrls(page));
    const missing = expected.filter(url => !urls.has(url));
    assert.deepEqual(missing, [], "wszystkie pliki z index.html są w cache");

    const imports = importedCssFromDisk();
    assert.ok(imports.length > 20, "css/style.css importuje ponad 20 arkuszy (znaleziono " + imports.length + ")");
    const missingImports = imports.filter(file => ![...urls].some(url => new URL(url).pathname === "/" + file));
    assert.deepEqual(missingImports, [], "pliki CSS z @import też są w cache od razu po instalacji");

    const fonts = fs.readdirSync(path.join(ROOT, "css", "fonts")).filter(file => file.endsWith(".woff2"));
    assert.ok(fonts.length > 0);
    const missingFonts = fonts.filter(file => !urls.has(env.origin + "/css/fonts/" + file));
    assert.deepEqual(missingFonts, [], "czcionki z url(...) też są w cache od razu po instalacji");
    assert.ok(urls.has(env.origin + "/index.html"));
    assert.ok(urls.has(env.origin + "/manifest.webmanifest"));
    assert.ok(urls.has(env.origin + "/icons/icon-512.png"));
    assert.deepEqual(pageErrors, []);
    await context.close();
});

test("bez sieci, tuż po instalacji (bez drugiego wejścia), gra otwiera się ze stylami", async () => {
    const { context, page, pageErrors } = await openOnServer(browser, env.origin);
    await waitForActiveWorker(page);

    // Od razu offline: nic nie może zostać dociągnięte „przy okazji”.
    await context.setOffline(true);
    const failed = [];
    page.on("requestfailed", request => failed.push(request.url()));
    await page.reload();
    await page.waitForFunction(() => typeof player !== "undefined" && typeof saveGame === "function");

    const r = await page.evaluate(() => {
        const main = document.styleSheets[0];
        const importRules = [...main.cssRules].filter(rule => rule instanceof CSSImportRule);
        return {
            version: window.IDLER_VERSION,
            controlled: Boolean(navigator.serviceWorker.controller),
            title: document.title,
            imports: importRules.length,
            importsLoaded: importRules.filter(rule => rule.styleSheet && rule.styleSheet.cssRules.length > 0).length
        };
    });
    assert.match(r.version, /^\d+\.\d+\.\d+$/);
    assert.equal(r.controlled, true);
    assert.equal(r.title, "Velmora");
    assert.ok(r.imports > 20);
    assert.equal(r.importsLoaded, r.imports, "wszystkie arkusze z @import załadowane bez sieci");
    // Zapytanie o czas serwera (Supabase) bez sieci zawodzi z założenia – gra wraca do zegara systemowego.
    const ownFailed = failed.filter(url => url.startsWith(env.origin));
    assert.deepEqual(ownFailed, [], "żaden plik gry nie powinien zawieść");
    assert.deepEqual(pageErrors, []);
    await context.close();
});

test("nowa wersja: po wymianie pliku stary adres znika z cache, nowy się pojawia, reszta zostaje", async () => {
    const { context, page } = await openOnServer(browser, env.origin);
    await waitForActiveWorker(page);

    const before = await cachedUrls(page);
    const oldVersionUrl = before.find(url => /\/js\/version\.js\?v=/.test(url));
    assert.ok(oldVersionUrl, "js/version.js jest w cache");
    const keptUrl = before.find(url => /\/js\/save\.js\?v=/.test(url));

    // Serwer zaczyna zwracać index z nowym skrótem version.js (jak po wgraniu nowej wersji).
    env.state.indexTransform = html => html.replace(/js\/version\.js\?v=[0-9a-f]+/, "js/version.js?v=ffffffff");
    try {
        await page.reload();
        await page.waitForFunction(() => typeof player !== "undefined");
        await page.waitForFunction(async () => {
            const cache = await caches.open("idler-app-v1");
            const keys = (await cache.keys()).map(request => request.url);
            return keys.some(url => url.endsWith("js/version.js?v=ffffffff"));
        });
        await page.waitForFunction(async oldUrl => {
            const cache = await caches.open("idler-app-v1");
            return !(await cache.match(oldUrl));
        }, oldVersionUrl);

        const after = await cachedUrls(page);
        assert.ok(after.some(url => url.endsWith("js/version.js?v=ffffffff")));
        assert.ok(!after.includes(oldVersionUrl), "stary adres został posprzątany");
        assert.ok(after.includes(keptUrl), "niezmienione pliki zostają");
        const versionedImport = before.find(url => /\/css\/combat\.css\?v=/.test(url));
        assert.ok(versionedImport, "combat.css (import z ?v=) jest w cache");
        assert.ok(after.includes(versionedImport), "import CSS z ?v= nie jest sprzątany jako nieużywany");
    } finally {
        env.state.indexTransform = html => html;
    }
    await context.close();
});

test("?nosw=1 wyrejestrowuje service worker i czyści cache", async () => {
    const { context, page } = await openOnServer(browser, env.origin);
    await waitForActiveWorker(page);
    assert.ok((await cachedUrls(page)).length > 100);

    await page.goto(env.origin + "/?env=prod&nosw=1");
    await page.waitForFunction(() => typeof player !== "undefined");
    await page.waitForFunction(async () => {
        const registrations = await navigator.serviceWorker.getRegistrations();
        const names = (await caches.keys()).filter(name => name.indexOf("idler-app-") === 0);
        return registrations.length === 0 && names.length === 0;
    });
    await context.close();
});

test("z pliku (file://) service worker się nie rejestruje i nie ma błędów", async () => {
    const context = await browser.newContext();
    await context.route(/^https?:/, route => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("file://" + path.join(ROOT, "index.html") + "?env=prod");
    await page.waitForFunction(() => typeof player !== "undefined");
    // Na file:// getRegistrations() rzuca wyjątek, więc sprawdzamy brak kontrolera strony.
    const controlled = await page.evaluate(() => Boolean(navigator.serviceWorker && navigator.serviceWorker.controller));
    assert.equal(controlled, false);
    assert.deepEqual(errors, []);
    await context.close();
});
