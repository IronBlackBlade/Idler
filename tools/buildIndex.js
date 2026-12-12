#!/usr/bin/env node
/*
 * Generuje bloki <link>/<script> w index.html na podstawie build/assets.json.
 * Każdy plik dostaje ?v=<skrót zawartości>, więc cache przeglądarki odświeża się
 * dokładnie wtedy, gdy plik się zmienił – bez ręcznych sufiksów.
 *
 *   node tools/buildIndex.js          – przebudowuje index.html
 *   node tools/buildIndex.js --check  – tylko sprawdza (kod 1, gdy index.html jest nieaktualny)
 */
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const root = path.resolve(__dirname, "..");
const indexPath = path.join(root, "index.html");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "build", "assets.json"), "utf8"));

function validateManifest() {
    for (const kind of ["css", "js"]) {
        if (!Array.isArray(manifest[kind])) {
            throw new Error("build/assets.json: pole " + kind + " musi być tablicą");
        }

        const seen = new Set();
        for (const file of manifest[kind]) {
            if (typeof file !== "string" || !file || path.isAbsolute(file)) {
                throw new Error("Nieprawidłowa ścieżka w build/assets.json: " + file);
            }
            if (seen.has(file)) {
                throw new Error("Powtórzony plik w build/assets.json: " + file);
            }
            seen.add(file);
            if (!fs.existsSync(path.join(root, file))) {
                throw new Error("Brak pliku z build/assets.json: " + file);
            }
        }
    }
}

validateManifest();

function hashOf(file) {
    const full = path.join(root, file);

    if (!fs.existsSync(full)) {
        throw new Error("Brak pliku z build/assets.json: " + file);
    }

    // Jeden hash na Windows (CRLF) i Linuxie (LF).
    const content = fs
        .readFileSync(full, "utf8")
        .replace(/\r\n/g, "\n");

    return crypto
        .createHash("sha1")
        .update(content, "utf8")
        .digest("hex")
        .slice(0, 8);
}

function block(kind, tag) {
    return manifest[kind].map((f) => "    " + tag(f + "?v=" + hashOf(f))).join("\n");
}

function replaceBlock(html, name, content) {
    const re = new RegExp("(<!-- ASSETS:" + name + ":BEGIN -->)[\\s\\S]*?(<!-- ASSETS:" + name + ":END -->)");
    if (!re.test(html)) {
        throw new Error("Brak znaczników ASSETS:" + name + " w index.html");
    }
    return html.replace(re, "$1\n" + content + "\n    $2");
}

/*
 * css/style.css importuje pozostałe arkusze przez @import. Gdy ich adresy się nie zmieniają,
 * przeglądarka i service worker potrafią trzymać stary arkusz (np. nowe style kafelków
 * przy nowym JS - dopiero Ctrl+F5 naprawiał widok). Dlatego każdy import dostaje
 * ?v=<skrót zawartości>, a zmiana importu zmienia też skrót samego style.css.
 */
const styleImportsPath = path.join(root, "css", "style.css");

function getStyleWithImportHashes() {
    const text = fs.readFileSync(styleImportsPath, "utf8");

    return text.replace(/@import url\("([^"?]+)(?:\?[^"]*)?"\);/g, (whole, file) => {
        const target = path.join("css", file);

        if (!fs.existsSync(path.join(root, target))) {
            throw new Error("Brak pliku CSS importowanego przez css/style.css: " + target);
        }

        return '@import url("' + file + "?v=" + hashOf(target) + '");';
    });
}

function build() {
    const styleText = getStyleWithImportHashes();

    if (!process.argv.includes("--check") && styleText !== fs.readFileSync(styleImportsPath, "utf8")) {
        fs.writeFileSync(styleImportsPath, styleText);
    }

    let html = fs.readFileSync(indexPath, "utf8");
    html = replaceBlock(html, "CSS", block("css", (u) => '<link rel="stylesheet" href="' + u + '">'));
    html = replaceBlock(html, "JS", block("js", (u) => '<script src="' + u + '"></script>'));
    return html;
}

const next = build();
const current = fs.readFileSync(indexPath, "utf8");

if (process.argv.includes("--check")) {
    if (getStyleWithImportHashes() !== fs.readFileSync(styleImportsPath, "utf8")) {
        console.error("css/style.css ma nieaktualne skróty @import. Uruchom: node tools/buildIndex.js");
        process.exit(1);
    }

    if (next !== current) {
        console.error("index.html jest nieaktualny względem build/assets.json lub zawartości plików. Uruchom: node tools/buildIndex.js");
        process.exit(1);
    }
    console.log("index.html aktualny (" + manifest.css.length + " CSS, " + manifest.js.length + " JS).");
} else {
    fs.writeFileSync(indexPath, next);
    console.log("index.html zaktualizowany (" + manifest.css.length + " CSS, " + manifest.js.length + " JS).");
}
