# Wydajność startu gry

Pomiar: `npm run perf` (`tools/measureLoad.js`). Warunki zbliżone do GitHub Pages: HTTP/2, gzip, `Cache-Control: max-age=600`; do tego ograniczona sieć i procesor (Chromium z Playwrighta). Wersje „sklejone” wymagają `npm i --no-save esbuild` i powstają tylko w pamięci, projektu nie zmieniają. Wyniki to mediana z 3 uruchomień, rozrzut ok. ±0,3 s. To emulacja, nie prawdziwy telefon.

## Stan obecny

- 189 skryptów (3,0 MB surowo, 585 KB po gzip), 19 arkuszy CSS (193 KB, 41 KB po gzip) i ok. 30 dalszych arkuszy wciąganych przez `@import` w `css/style.css`. Razem 243 żądania.
- Skrypty są synchroniczne (bez `defer`) na końcu strony, więc ekran pojawia się dopiero po ich pobraniu i wykonaniu.
- Sam transfer jest mały (ok. 0,9 MB z nagłówkami). Na telefonie dominuje procesor: parsowanie i wykonanie 3 MB JS.

## Wyniki (czas gotowości: koniec wykonywania skryptów, w sekundach)

| Scenariusz | Obecnie | Tylko CSS sklejony | CSS i JS sklejone i zminifikowane |
|---|---|---|---|
| Komputer, pierwsza wizyta | 0,9 | 0,6 | 0,3 |
| Komputer, ponowna wizyta | 0,7 | 0,7 | 0,3 |
| Telefon, dobre 4G (12 Mb/s, 70 ms, CPU 4x wolniej), pierwsza wizyta | 2,4 | 2,1 | 1,8 |
| Telefon, dobre 4G, ponowna wizyta | 2,1 | 2,1 | 1,4 |
| Telefon, słabe 4G (1,6 Mb/s, 150 ms, CPU 4x wolniej), pierwsza wizyta | 6,9 | 7,0 | 4,5 |
| Telefon, słabe 4G, ponowna wizyta | 2,6 | 2,0 | 1,5 |

Pierwsze rysowanie (FCP) przy pierwszej wizycie na słabym 4G: 5,4 s obecnie, 5,2 s po sklejeniu samego CSS, 1,5 s po sklejeniu CSS i JS.

## Wnioski

- Na komputerze i na dobrym łączu start jest szybki (poniżej sekundy, na telefonie ok. 2 s). To nie jest pilny problem.
- Największa strata to pierwsza wizyta na słabej sieci: ponad 5 s pustego ekranu. Sama poprawa CSS tego nie rozwiązuje, bo zatrzymują ją 189 osobnych skryptów. Zysk daje dopiero jeden zminifikowany plik JS (6,9 s → 4,5 s, ekran po 1,5 s zamiast po 5,4 s).
- Ponowne wizyty na telefonie kosztują ok. 2 s procesora niezależnie od sieci; sklejenie obniża to do ok. 1,5 s.
- Instalacja jako aplikacja (PWA, `docs/PWA.md`) usuwa koszt sieci przy kolejnych wejściach, ale nie koszt procesora.

## Koszty sklejenia (nie zrobione)

- Krok budowania: plik `js/bundle.min.js` (ok. 1,6 MB, 356 KB po gzip) trzeba odtwarzać po każdej zmianie JS, a `index.html` wskazywałby na niego zamiast na pojedyncze pliki.
- Każda paczka ze zmianami zawierałaby ten plik (ok. 350 KB w zipie), mimo że zmienia się jeden skrypt.
- Ślady błędów w konsoli odnosiłyby się do zminifikowanego pliku (można dodać mapy źródeł).
- Warianty wyłączające blokowanie: `defer` na skryptach lub ładowanie rzadko używanych danych (np. `items.js`, `skillsData.js`) dopiero w razie potrzeby; nie sprawdzano.
