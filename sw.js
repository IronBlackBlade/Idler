/*
 * Service worker Idlera: gra działa bez sieci i startuje z pamięci podręcznej.
 *
 * Strategia dopasowana do wdrażania paczek ze zmienionymi plikami:
 *  - index.html (nawigacja): najpierw sieć (maks. 4 s), potem kopia z cache. Dzięki temu po
 *    wgraniu nowej wersji zwykłe odświeżenie od razu ją ładuje, a bez sieci gra się otwiera.
 *  - pliki z ?v=<skrót> (js/css generowane przez tools/buildIndex.js): niezmienne, więc
 *    najpierw cache. Zmiana pliku zmienia skrót, czyli adres, więc stara kopia nie przeszkadza.
 *  - pozostałe pliki tego samego źródła (manifest, ikony): najpierw sieć, potem cache.
 *  - żądania do innych domen (Supabase) nie są przechwytywane.
 * Po każdym świeżym index.html usuwamy z cache pliki ?v=, których nowy index już nie używa.
 * Awaryjnie: otwórz grę z ?nosw=1 (wyrejestrowuje service worker i czyści cache).
 */
const CACHE_PREFIX = "idler-app-";
const CACHE = CACHE_PREFIX + "v1";
const INDEX_URL = new URL("index.html", self.registration.scope).href;
const NETWORK_TIMEOUT_MS = 4000;
const EXTRA_PRECACHE = [
    "manifest.webmanifest",
    "icons/icon-192.png",
    "icons/icon-512.png",
    "icons/icon-maskable-512.png",
    "icons/apple-touch-icon.png"
];

/* Adresy plików gry (js, css) z index.html, jako pełne URL-e z zapytaniem ?v=. */
function listAssetUrls(html) {
    const urls = new Set();
    const pattern = /(?:src|href)="([^"#]+\.(?:js|css)(?:\?[^"]*)?)"/g;
    let match;

    while ((match = pattern.exec(html)) !== null) {
        const url = new URL(match[1], self.registration.scope);
        if (url.origin === self.location.origin) {
            urls.add(url.href);
        }
    }

    return urls;
}

/*
 * Zależności tekstu CSS rozwiązane względem pliku CSS (tylko ten sam origin):
 *  - imports: pliki CSS z reguł @import,
 *  - assets: wszystko z url(...) (czcionki, obrazy); data: i obce domeny pomijamy.
 */
function listCssReferences(cssText, baseUrl) {
    const text = cssText.replace(/\/\*[\s\S]*?\*\//g, "");
    const imports = [];
    const assets = [];
    const resolve = (target, list) => {
        if (/^(data:|#)/i.test(target)) {
            return;
        }

        const url = new URL(target, baseUrl);
        url.hash = "";

        if (url.origin === self.location.origin) {
            list.push(url.href);
        }
    };

    const withoutImports = text.replace(
        /@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?[^;]*;/g,
        (whole, target) => {
            resolve(target, imports);
            return "";
        }
    );

    for (const match of withoutImports.matchAll(/url\(\s*["']?([^"')]+?)["']?\s*\)/g)) {
        resolve(match[1], assets);
    }

    return { imports, assets };
}

/*
 * Rozszerza zbiór adresów o to, czego potrzebują arkusze CSS: pliki z @import (rekurencyjnie,
 * np. css/style.css importuje base.css, layout.css…) i zasoby z url(...) (czcionki).
 * Gdy fetchMissing = true, brakujące pobiera do cache; błąd pojedynczego pliku nie przerywa.
 */
async function withCssDependencies(cache, urls, fetchMissing) {
    const all = new Set(urls);
    const queue = [...urls].filter(url => /\.css(\?|$)/.test(new URL(url).pathname + new URL(url).search));

    const ensureCached = async url => {
        if (!fetchMissing || (await cache.match(url))) {
            return;
        }

        try {
            await cache.add(url);
        } catch (error) {
            // Pojedynczy brakujący plik nie może blokować instalacji service workera.
        }
    };

    while (queue.length > 0) {
        const cssUrl = queue.pop();
        await ensureCached(cssUrl);
        const response = await cache.match(cssUrl);

        if (!response) {
            continue;
        }

        const { imports, assets } = listCssReferences(await response.text(), cssUrl);

        for (const imported of imports) {
            if (!all.has(imported)) {
                all.add(imported);
                queue.push(imported);
            }
        }

        for (const asset of assets) {
            if (!all.has(asset)) {
                all.add(asset);
                await ensureCached(asset);
            }
        }
    }

    return all;
}

/*
 * Obrazki podawane w plikach JS (portrety wrogów, tła lochów) nie występują w index.html
 * ani w CSS, więc bez tego nie byłoby ich offline tuż po instalacji.
 */
async function precacheScriptImages(cache, urls) {
    const images = new Set();

    for (const url of urls) {
        if (!new URL(url).pathname.endsWith(".js")) {
            continue;
        }

        const response = await cache.match(url);

        if (!response) {
            continue;
        }

        const pattern = /["'](assets\/[\w\/.-]+\.(?:webp|png|jpg|svg))["']/g;

        for (const match of (await response.text()).matchAll(pattern)) {
            images.add(new URL(match[1], self.registration.scope).href);
        }
    }

    await Promise.all([...images].map(async image => {
        try {
            if (!(await cache.match(image))) {
                await cache.add(image);
            }
        } catch (error) {
            // Brakujący obrazek nie może blokować instalacji service workera.
        }
    }));
}

async function precache() {
    const cache = await caches.open(CACHE);
    const response = await fetch(INDEX_URL, { cache: "reload" });

    if (!response.ok) {
        throw new Error("index.html: " + response.status);
    }

    const html = await response.clone().text();
    await cache.put(INDEX_URL, response);

    const urls = [
        ...listAssetUrls(html),
        ...EXTRA_PRECACHE.map(path => new URL(path, self.registration.scope).href)
    ];

    await Promise.all(urls.map(async url => {
        if (!(await cache.match(url))) {
            await cache.add(url);
        }
    }));

    // Arkusze wciągane przez @import i czcionki z url(...) też muszą być offline od razu.
    await withCssDependencies(cache, urls, true);
    await precacheScriptImages(cache, urls);
}

async function pruneUnused(html) {
    const cache = await caches.open(CACHE);
    const used = await withCssDependencies(cache, listAssetUrls(html), false);

    for (const request of await cache.keys()) {
        const url = new URL(request.url);

        if (url.searchParams.has("v") && !used.has(url.href)) {
            await cache.delete(request);
        }
    }
}

async function handleNavigation(event) {
    const cache = await caches.open(CACHE);

    const refresh = fetch(event.request).then(async response => {
        if (response.ok) {
            const copy = response.clone();
            await cache.put(INDEX_URL, response.clone());
            event.waitUntil(copy.text().then(pruneUnused));
        }

        return response;
    });

    const cached = await cache.match(INDEX_URL);

    if (!cached) {
        return refresh;
    }

    // Wolne łącze: po limicie czasu otwieramy kopię, a pobieranie trwa w tle.
    const timeout = new Promise(resolve => {
        setTimeout(() => resolve(cached), NETWORK_TIMEOUT_MS);
    });

    event.waitUntil(refresh.catch(() => null));

    return Promise.race([refresh.catch(() => cached), timeout]);
}

async function cacheFirst(request) {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);

    if (cached) {
        return cached;
    }

    const response = await fetch(request);

    if (response.ok) {
        await cache.put(request, response.clone());
    }

    return response;
}

async function networkFirst(request) {
    const cache = await caches.open(CACHE);

    try {
        const response = await fetch(request);

        if (response.ok) {
            await cache.put(request, response.clone());
        }

        return response;
    } catch (error) {
        const cached = await cache.match(request);

        if (cached) {
            return cached;
        }

        throw error;
    }
}

self.addEventListener("install", event => {
    self.skipWaiting();
    event.waitUntil(precache());
});

self.addEventListener("activate", event => {
    event.waitUntil((async () => {
        for (const name of await caches.keys()) {
            if (name.startsWith(CACHE_PREFIX) && name !== CACHE) {
                await caches.delete(name);
            }
        }

        await self.clients.claim();
    })());
});

self.addEventListener("fetch", event => {
    const request = event.request;

    if (request.method !== "GET") {
        return;
    }

    const url = new URL(request.url);

    if (url.origin !== self.location.origin) {
        return;
    }

    const isIndex =
        request.mode === "navigate" ||
        url.pathname.endsWith("/") ||
        url.pathname.endsWith("/index.html");

    if (isIndex) {
        event.respondWith(handleNavigation(event));
        return;
    }

    if (url.searchParams.has("v")) {
        event.respondWith(cacheFirst(request));
        return;
    }

    event.respondWith(networkFirst(request));
});

/* ---------- Powiadomienia push ---------- */
self.addEventListener("push", event => {
    let data = {};

    try {
        data = event.data ? event.data.json() : {};
    } catch (error) {
        data = { title: "Velmora", body: event.data ? event.data.text() : "" };
    }

    event.waitUntil(self.registration.showNotification(data.title || "Velmora", {
        body: data.body || "",
        tag: data.tag || undefined,
        icon: "icons/icon-192.png",
        badge: "icons/icon-192.png"
    }));
});

self.addEventListener("notificationclick", event => {
    event.notification.close();

    event.waitUntil((async () => {
        const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });

        for (const client of windows) {
            if ("focus" in client) {
                return client.focus();
            }
        }

        return self.clients.openWindow(self.registration.scope);
    })());
});
