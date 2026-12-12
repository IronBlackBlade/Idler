# Raport balansu: zbroje i biżuteria (stan: 0.2.6)

Dane liczone z gry dla 9 rodzajów: zbroja, hełm, spodnie, tarcza, buty, rękawice, pierścień, amulet, talizman. Liczby „≈N” to oczekiwana liczba zabójstw zwykłego wroga (lub przejść lochu, oznaczone „L”) potrzebna na materiał z dropu; bez wyrobów przetworzonych. Rodzaje z jednej grupy (pancerz / biżuteria) mają te same materiały i ilości, różnią się tylko statystykami.

## Co jest w porządku
- Ilości materiałów z lokacji rosną gładko (10–22 na materiał), czwarty materiał to rdzeń/serce bossa z lochu (x1) na każdej randze 2–12, więc ścieżka bossowa działa tak samo jak przy broni.
- Rangi 13–14 (sety) mają 5 materiałów, kilka rzadkich (≈50 zabójstw) i serce bossa; koszt jest spójny z rangą.
- Statystyki pancerza rosną łagodnie i regularnie (zbroja: 10 → 78).

## Odchylenia (do decyzji)
1. **Zbroje: wilczy pazur x10 ≈125 zabójstw już na randze 1** (miecz: ≈70). Najdroższa pierwsza ranga ze wszystkich.
2. **Zbroje, rangi 10–12: wąskie gardło w dropie.** Kość utopców x10–12 ≈167–200 zabójstw, relikt kultu x13 ≈108 – 3–5 razy więcej niż sąsiednie materiały (20–60).
3. **Biżuteria, rangi 9–10: „pierścień skupienia” x13–15 ≈260–300 zabójstw** (najdroższy materiał w całej ścieżce biżuterii; sąsiednie 20–80).
4. **Talizman, ranga 4 jest słabszy niż ranga 3** (suma statystyk 8 wobec 13): ma tylko Szczęście +8.
5. **Buty i rękawice: dwie rangi bez wzrostu** – ranga 4 = ranga 3 (6 pancerza) oraz ranga 12 = ranga 11 (14). Hełm/spodnie rangi 4: +1 (12 → 13). To zaokrąglenia przy małych wartościach.
6. **Biżuteria, skoki statystyk:** pierścień rang 4 → 5 (suma 9 → 18) i 6 → 7 (22 → 47) podwaja się, a potem rośnie o ok. 5%/rangę; amulet 6 → 7 (inteligencja 12 → 28). Nierówno względem reszty ścieżki.
7. **Ranga 1 biżuterii ma tylko 1–2 statystyki** (pierścień: Inteligencja +2), a od rangi 2 po 3–4.

## Czego raport NIE mówi
- Nie wiem, ile zabójstw na godzinę robi gracz, więc nie przeliczam na czas.
- Nie sprawdzałem, jak statystyki pancerza przekładają się na przeżywalność w walce.
- Dropy to szanse z danych gry, bez bonusów gracza.

## Zmiany w 0.2.7–0.2.8
- 0.2.7 podniosło dropy czterech materiałów – **cofnięte w 0.2.8** (dropy są jak dawniej: wilczy pazur 8%, kość utopców 6%, relikt kultu 12%, pierścień skupienia 5%).
- Talizman stalowego strażnika (ranga 4): Szczęście 8 + Wytrzymałość 4 + Inteligencja 3 (suma 15, wcześniej 8) – zostaje.
- 0.2.8: wyrównanie kosztów w górę. W recepturach zbroi i biżuterii (rangi 1–12), gdzie jeden materiał jest ≥2,4x tańszy w zdobyciu od drugiego, tańszy dostaje większą ilość (mnożnik do 3x; tabela `materialQuantityOverrides` w craftingBalance.js, 35 receptur). Przykłady: zbroje rangi 1 – złamana tarcza 10 → 30; zbroje rangi 12 – fragment pancerza iglicy 10 → 30; pierścienie/amulety rang 9–10 – 13 → 39; talizmany rangi 1, 2, 4, 6, 7, 9, 10 (10–22 → 30–65).
- Ograniczenie: porównanie liczone jest w „zabójstwach lub przejściach lochu” traktowanych jednakowo, a przejście lochu kosztuje więcej (klucz z bossa), więc przy materiałach z lochu koszt rośnie mocniej, niż wynika z tabeli.
- Punkty 5–6 (zaokrąglenia butów/rękawic, skoki statystyk biżuterii) bez zmian.

## Krzywa pancerza (0.2.10)
Funkcja `enforceCraftedArmorMinimumGrowth` (js/data/equipmentBalance.js): dla rang 4–12 każdy element pancerza ma co najmniej +8% i +1 względem poprzedniej rangi (nigdy nie obniża). Rangi 13–14 liczą się później od rangi 12 (+9%).
Wartości po zmianie (rangi 1–14): pancerz 10 14 25 28 31 36 43 53 58 63 69 75 82 89; hełm/spodnie 4 7 12 13 15 17 19 21 23 25 27 30 33 36; tarcza 6 9 14 16 18 21 25 29 32 35 38 42 46 50; buty/rękawice 2 4 6 7 8 9 10 11 12 13 15 17 19 21.
Rozwiązuje to też plateau butów i rękawic (rangi 4 i 12). Zmiany dotyczą rang 9–14 większości elementów oraz małych elementów (buty, rękawice) od rangi 4. Wytworzone wcześniej egzemplarze zachowują stare wartości.

## Krzywa biżuterii (0.2.11)
Funkcja `enforceCraftedJewelryGrowth` (js/data/equipmentBalance.js), uruchamiana na końcu pliku (po zbalansowaniu setów rang 13–14): suma statystyk (Siła, Zręczność, Inteligencja, Wytrzymałość, Szczęście) rangi 4–14 ma wzrosnąć o co najmniej 8% i +1 względem poprzedniej, a rangi 4–6 dochodzą do tabeli minimów `craftedJewelryStatTotalFloor` (trend między rangą 3 i 7). Statystyki są skalowane proporcjonalnie (układ zostaje), nigdy nie maleją.
Sumy statystyk po zmianie (rangi 1–14): pierścień 2 6 9 14 21 32 47 55 60 65 71 77 84 91; amulet 4 7 12 18 27 40 60 70 76 83 90 98 106 115; talizman 5 8 13 19 28 42 62 74 80 87 94 102 111 120.
Usuwa: brak wzrostu rangi 3→4, podwojenia 4→5 i 6→7 oraz słaby talizman rangi 4. Wytworzone wcześniej egzemplarze zachowują stare wartości; losowe statystyki z craftingu (zakresy według poziomu) nie zostały zmienione.
