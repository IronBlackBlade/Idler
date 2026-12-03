#!/usr/bin/env node
/*
 * Pomiar czasu startu gry w warunkach zbliżonych do GitHub Pages: HTTP/2, gzip,
 * Cache-Control max-age=600, a do tego ograniczona sieć i procesor (telefon).
 *
 *   npm run perf                 – 3 powtórzenia, wynik: mediana
 *   RUNS=5 npm run perf          – więcej powtórzeń
 *
 * Mierzy trzy wersje: „orig” (tak jak jest: 189 skryptów, 19 arkuszy CSS i ok. 30 importów
 * @import), „css” (tylko CSS sklejony w jeden plik, JS bez zmian) i „bundle” (CSS i JS
 * sklejone i zminifikowane; tylko w pamięci, projektu nie zmienia).
 * Wersje „css” i „bundle” wymagają esbuild: npm i --no-save esbuild.
 * Wymaga też openssl (certyfikat HTTPS na czas pomiaru). Wyniki i wnioski: docs/WYDAJNOSC.md.
 */
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const http2 = require("node:http2");
const zlib = require("node:zlib");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");

let esbuild = null;
try {
    esbuild = require("esbuild");
} catch (error) {
    console.log("Brak esbuild – pomijam wersję „bundle” (npm i --no-save esbuild).");
}

const ROOT = path.resolve(__dirname, "..");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "idler-perf-"));
const KEY = path.join(TMP, "key.pem");
const CERT = path.join(TMP, "cert.pem");
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", KEY, "-out", CERT, "-days", "2",
    "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1"], { stdio: "ignore" });
const SPKI = execFileSync("sh", ["-c", "openssl x509 -in " + CERT + " -pubkey -noout | openssl pkey -pubin -outform der | openssl dgst -sha256 -binary | base64"]).toString().trim();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "build/assets.json"), "utf8"));

/*
 * Skleja arkusze CSS w jeden, wklejając w miejsce reguł @import ich treść (rekurencyjnie, każdy plik
 * raz, w kolejności ładowania). Ścieżki url(...) zostają bez zmian, bo wszystkie pliki leżą w css/.
 */
function inlineCssImports(files) {
    const seen = new Set();
    const visit = file => {
        const key = file.replace(/\?.*$/, "");
        if (seen.has(key)) {
            return "";
        }
        seen.add(key);
        const dir = path.posix.dirname(key);
        return fs.readFileSync(path.join(ROOT, key), "utf8")
            .replace(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?[^;]*;/g, (whole, target) =>
                visit(path.posix.join(dir, target)));
    };
    return files.map(visit).join("\n");
}

/* Wersja „po”: jeden zminifikowany plik JS i CSS (te same skrypty, ta sama kolejność). */
let jsBundle = "";
let cssBundle = "";
if (esbuild) {
    jsBundle = esbuild.transformSync(
        manifest.js.map(f => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n;\n"),
        { minify: true, target: "es2020" }
    ).code;
    cssBundle = esbuild.transformSync(inlineCssImports(manifest.css), { minify: true, loader: "css" }).code;
}
const gz = text => (zlib.gzipSync(text, { level: 6 }).length / 1024).toFixed(0);
const rawSize = list => list.reduce((sum, f) => sum + fs.statSync(path.join(ROOT, f)).size, 0);
console.log("orig   JS:", (rawSize(manifest.js) / 1024).toFixed(0), "KB surowe;  CSS:", (rawSize(manifest.css) / 1024).toFixed(0), "KB surowe");
if (esbuild) {
    console.log("bundle JS:", (jsBundle.length / 1024).toFixed(0), "KB, gzip", gz(jsBundle), "KB;  CSS:", (cssBundle.length / 1024).toFixed(0), "KB, gzip", gz(cssBundle), "KB");
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json", ".json": "application/json" };

function startServer(mode) {
    const key = fs.readFileSync(KEY);
    const cert = fs.readFileSync(CERT);
    const cache = new Map();
    const server = http2.createSecureServer({ key, cert, allowHTTP1: true }, (req, res) => {
        const url = new URL(req.url, "https://localhost");
        let file = decodeURIComponent(url.pathname);
        if (file.endsWith("/")) file += "index.html";
        let body;
        if (mode === "bundle" && file === "/bundle.min.js") body = Buffer.from(jsBundle);
        else if (mode !== "orig" && file === "/css/bundle.min.css") body = Buffer.from(cssBundle);
        else {
            const full = path.join(ROOT, file);
            if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) { res.writeHead(404); res.end(); return; }
            body = fs.readFileSync(full);
            if (mode !== "orig" && file === "/index.html") {
                let html = body.toString("utf8");
                html = html.replace(/(<!-- ASSETS:CSS:BEGIN -->)[\s\S]*?(<!-- ASSETS:CSS:END -->)/, '$1<link rel="stylesheet" href="css/bundle.min.css?v=1">$2');
                if (mode === "bundle") {
                    html = html.replace(/(<!-- ASSETS:JS:BEGIN -->)[\s\S]*?(<!-- ASSETS:JS:END -->)/, '$1<script src="bundle.min.js?v=1"></script>$2');
                }
                body = Buffer.from(html);
            }
        }
        const type = TYPES[path.extname(file)] || "application/octet-stream";
        const compress = /text|javascript|json|manifest|svg/.test(type);
        const ck = file + (compress ? ":gz" : "");
        if (!cache.has(ck)) cache.set(ck, compress ? zlib.gzipSync(body, { level: 6 }) : body);
        const payload = cache.get(ck);
        const etag = '"' + crypto.createHash("sha1").update(payload).digest("hex").slice(0, 16) + '"';
        const headers = { "Content-Type": type, ETag: etag, "Cache-Control": "public, max-age=600" };
        if (compress) headers["Content-Encoding"] = "gzip";
        if (req.headers["if-none-match"] === etag) { res.writeHead(304, headers); res.end(); return; }
        res.writeHead(200, headers);
        res.end(payload);
    });
    return new Promise(resolve => server.listen(0, "127.0.0.1", () => resolve({ server, origin: "https://127.0.0.1:" + server.address().port })));
}

const PROFILES = [
    { name: "Komputer (bez ograniczeń)", latency: 0, down: 0, cpu: 1 },
    { name: "Telefon, dobre 4G (12 Mb/s, 70 ms, CPU 4x wolniej)", latency: 70, down: 12 * 125000, cpu: 4 },
    { name: "Telefon, słabe 4G (1,6 Mb/s, 150 ms, CPU 4x wolniej)", latency: 150, down: 1.6 * 125000, cpu: 4 }
];

async function measure(browser, origin, profile, scenario) {
    const context = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1200, height: 800 } });
    const open = async () => {
        const page = await context.newPage();
        const cdp = await context.newCDPSession(page);
        await cdp.send("Network.enable");
        await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: profile.latency, downloadThroughput: profile.down || -1, uploadThroughput: profile.down || -1 });
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: profile.cpu });
        return page;
    };
    const url = origin + "/?env=prod";
    if (scenario === "warm") {
        const first = await open();
        await first.goto(url, { waitUntil: "load", timeout: 120000 });
        await first.close();
    }
    const page = await open();
    await page.goto(url, { waitUntil: "load", timeout: 120000 });
    await page.waitForFunction(() => typeof player !== "undefined" && typeof saveGame === "function");
    const result = await page.evaluate(() => {
        const nav = performance.getEntriesByType("navigation")[0];
        const fcp = performance.getEntriesByType("paint").find(p => p.name === "first-contentful-paint");
        const resources = performance.getEntriesByType("resource");
        return {
            fcp: fcp ? fcp.startTime : null,
            dcl: nav.domContentLoadedEventEnd,
            load: nav.loadEventEnd,
            requests: resources.length + 1,
            kb: (resources.reduce((a, r) => a + r.transferSize, 0) + nav.transferSize) / 1024
        };
    });
    await context.close();
    return result;
}

const median = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

(async () => {
    const browser = await chromium.launch({ args: ["--ignore-certificate-errors-spki-list=" + SPKI, "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
    const modes = esbuild ? ["orig", "css", "bundle"] : ["orig"];
    const servers = {};
    for (const mode of modes) servers[mode] = await startServer(mode);
    const out = [];
    const RUNS = Number(process.env.RUNS || 3);
    for (const profile of PROFILES) {
        for (const scenario of ["cold", "warm"]) {
            for (const mode of modes) {
                const runs = [];
                for (let i = 0; i < RUNS; i++) runs.push(await measure(browser, servers[mode].origin, profile, scenario));
                const row = { profile: profile.name, scenario, mode };
                for (const k of ["fcp", "dcl", "load", "requests", "kb"]) row[k] = Math.round(median(runs.map(r => r[k])));
                out.push(row);
                console.log(JSON.stringify(row));
            }
        }
    }
    console.log("\nMediana z " + RUNS + " uruchomień, ms (FCP = pierwsze rysowanie, gotowość = koniec wykonywania skryptów):");
    for (const row of out) {
        console.log([row.profile, row.scenario === "cold" ? "pierwsza wizyta" : "ponowna wizyta", row.mode,
            "FCP " + row.fcp, "gotowość " + row.dcl, row.requests + " żądań", row.kb + " KB"].join(" | "));
    }
    await browser.close();
    Object.values(servers).forEach(s => s.server.close());
    fs.rmSync(TMP, { recursive: true, force: true });
    process.exit(0);
})();
