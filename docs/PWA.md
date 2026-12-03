# Instalacja na telefonie i praca bez sieci (PWA)

Gra ma manifest (`manifest.webmanifest`), ikony (`icons/`) i service worker (`sw.js`, rejestrowany przez `js/pwa.js`). Działa to tylko przez http(s), czyli na GitHub Pages; z pliku (`file://`) nic się nie rejestruje, więc lokalne otwieranie `index.html` działa jak dawniej.

## Dla gracza

- Android (Chrome): menu ⋮ → „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”.
- iPhone (Safari): Udostępnij → „Dodaj do ekranu początkowego”.
- Po instalacji gra otwiera się pełnoekranowo, a po pierwszym wejściu uruchamia się też bez sieci (zapis jest w `localStorage`; konta, czat i ranking potrzebują sieci).

## Jak działa cache (`sw.js`)

| Co | Strategia | Dlaczego |
|---|---|---|
| `index.html` | najpierw sieć (do 4 s), potem kopia | nowa wersja wchodzi po zwykłym odświeżeniu |
| pliki `js/css` z `?v=<skrót>` | najpierw cache | skrót zmienia się razem z plikiem, więc kopia jest zawsze aktualna |
| manifest, ikony | najpierw sieć, potem cache | rzadko się zmieniają |
| inne domeny (Supabase) | bez przechwytywania | dane online zawsze z sieci |

Przy instalacji service worker pobiera cały `index.html`, wszystkie pliki, które ten wymienia, oraz to, czego potrzebują arkusze CSS: pliki z `@import` (rekurencyjnie, np. `css/style.css` wciąga ok. 30 arkuszy) i zasoby z `url(...)` (czcionki `woff2`). Dzięki temu gra od razu po instalacji działa offline, z właściwymi stylami i czcionkami. Po każdym świeżym `index.html` usuwa z cache pliki `?v=`, których nowy `index.html` już nie używa, więc cache nie rośnie przy kolejnych wersjach.

**Wdrażanie paczek (zip ze zmienionymi plikami) nie wymaga niczego dodatkowego.** `node tools/buildIndex.js` przelicza skróty, a service worker sam wymienia zmienione pliki. Nowy plik `js/css` dopisujesz do `build/assets.json` jak zawsze; dopisek do listy cache nie jest potrzebny.

## Gdy coś pójdzie źle

Otwórz grę z `?nosw=1` na końcu adresu (np. `https://…/?nosw=1`): wyrejestrowuje service worker i czyści jego cache. Potem wejdź normalnie, a zarejestruje się od nowa.

## Ikony

Źródło: `icons/icon.svg` (klepsydra). Po zmianie uruchom `node tools/makeIcons.js`, które odtworzy PNG (192, 512, maskable 512 i ikonę Apple 180).
