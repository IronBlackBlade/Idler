#!/usr/bin/env node
/*
 * Generuje ikony PWA (icons/*.png) z icons/icon.svg przez Chromium z Playwrighta.
 *   node tools/makeIcons.js
 * Ikony „maskable” mają motyw zmniejszony do bezpiecznej strefy (80%), żeby system
 * mógł przyciąć je do koła lub zaokrąglonego kwadratu bez ucinania klepsydry.
 */
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const svg = fs.readFileSync(path.join(root, "icons", "icon.svg"), "utf8");

const TARGETS = [
    { file: "icon-192.png", size: 192, scale: 1 },
    { file: "icon-512.png", size: 512, scale: 1 },
    { file: "icon-maskable-512.png", size: 512, scale: 0.8 },
    { file: "apple-touch-icon.png", size: 180, scale: 1 }
];

async function main() {
    const browser = await chromium.launch();
    for (const target of TARGETS) {
        const page = await browser.newPage({ viewport: { width: target.size, height: target.size } });
        // Maskable: tło (gradient) wypełnia całe płótno, a motyw bez własnego tła jest zmniejszony.
        const source = target.svg || svg;
        const inner = target.scale === 1
            ? source
            : source
                .replace(/<rect width="512" height="512" fill="url\(#bg\)"\/>/, "")
                .replace("<svg ", "<svg style=\"position:absolute;inset:" + ((1 - target.scale) / 2 * 100) + "%;width:" + target.scale * 100 + "%;height:" + target.scale * 100 + "%\" ");
        await page.setContent(
            "<body style=\"margin:0;background:linear-gradient(" + (target.svg ? "#5a2a8a,#2a1245" : "#3a2a1d,#1c120b") + ");position:relative;width:" + target.size + "px;height:" + target.size + "px;overflow:hidden\">" +
            (target.scale === 1 ? "<div style=\"width:100%;height:100%\">" + inner.replace("<svg ", "<svg width=\"100%\" height=\"100%\" ") + "</div>" : inner) +
            "</body>"
        );
        await page.screenshot({ path: path.join(root, "icons", target.file) });
        await page.close();
        console.log("icons/" + target.file);
    }
    await browser.close();
}

main().catch(error => { console.error(error); process.exit(1); });
