# Raport balansu ścieżki broni (stan: 0.2.2, rodzaj: miecz)

Liczby to oczekiwana liczba zabójstw (zwykły wróg) lub przejść lochu (loch, trzeba na niego klucza z bossa lokacji) potrzebna na materiały z dropu – bez wyrobów przetworzonych (osełki, sztabki). Pozostałe rodzaje broni mają ten sam szkielet (te same ilości z lokacji), ale nie były liczone osobno.

| Ranga | Poz. gracza | Rzem. | Obrażenia | Przyrost | Najdroższy materiał z dropu (≈ zabójstw / przejść lochu) |
|---|---|---|---|---|---|
| 1 | 1 | 1 | 18 | – | wilczy kieł x10 (≈71) |
| 2 | 10 | 5 | 36 | +100% | rdzawy łańcuch x10 (≈100) |
| 3 | 20 | 10 | 76 | +111% | rdzawy łańcuch x10 (≈100) |
| 4 | 25 | 15 | 89 | +17% | godło strażnika x11 (≈11 lochów) |
| 5 | 30 | 20 | 107 | +20% | godło x16 (≈16 lochów), esencja x15 (≈27) |
| 6 | 40 | 25 | 142 | +33% | esencja x19 (≈35), fragm. korony lodu x17 (≈17 lochów) |
| 7 | 50 | 30 | 165 | +16% | odłamek lodowego giganta x33 (≈55 lochów), fragm. korony x33 (≈33) |
| 8 | 65 | 40 | 200 | +21% | ostrze herolda x10 (≈200 zabójstw, 5%) |
| 9 | 72 | 45 | 217 | +8,5% | ostrze herolda x13 (≈260 zabójstw) |
| 10 | 80 | 50 | 237 | +9,2% | kryształ myśli x15 (≈38), medal x13 (≈22) |
| 11 | 90 | 55 | 263 | +11% | kieł drapieżnika x10 (≈67) |
| 12 | 100 | 60 | 275 | +4,6% | kieł drapieżnika x12 (≈80) |

## Wnioski
1. **Ranga 7 to skok kosztu**: ≈55 przejść lochu Twierdzy Szronu (33 fragmenty korony + 33 odłamki) przy 17 lochach na rangę 6. Każde przejście wymaga klucza z bossa, więc to najdroższy punkt ścieżki.
2. **Ostrze herolda (rangi 8–9)**: drop 5% => 200–260 zabójstw, kilka razy więcej niż inne materiały (30–100). Prawdopodobnie za rzadkie albo za duża ilość.
3. **Przyrost obrażeń maleje**, a koszt rośnie: od rangi 9 kolejna ranga daje +5–11% obrażeń (ranga 12: +4,6%) przy kosztach nie mniejszych niż wcześniej. Gracz może uznać późne ulepszenia za nieopłacalne.
4. **Rangi 4–5 mają skok obrażeń dużo mniejszy** (+17%, +20%) niż rangi 2–3 (+100%) – naturalne, ale warto świadomie ustalić krzywą.
5. **Ranga 7**: czwarty materiał (godło strażnika) pochodzi z lochu poz. ~20–30, a nie z rangi 50.
6. Wymagany poziom rzemiosła (5→60) rośnie wolniej niż poziom gracza przy rangach 8–9 (poz. 65–72 a rzem. 40–45) – nie sprawdzałem, czy gracz zdąży go mieć.

## Czego raport NIE mówi
- Nie wiem, ile zabójstw/godzinę robi gracz, więc nie przeliczam na czas.
- Nie liczyłem kosztu osełek i sztabek (to wyroby z innych rzemiosł).
- Dropy to szanse z danych gry, bez bonusów gracza.

## Zmiany w 0.2.3
- Ilości materiałów z lokacji dla rangi 7: 33+33 → 22+22 (tabela wspólna dla broni, zbroi i biżuterii; ranga 7 ≈ 36 przejść lochu zamiast ≈55).
- Ranga 7: czwarty materiał godło strażnika → rdzeń lodowego żywiołaka (z Twierdzy Szronu) we wszystkich recepturach rangi 7 (broń, zbroje, biżuteria).
- Ostrze herolda: drop 5% → 12% (≈85–110 zabójstw na rangi 8–9 zamiast 200–260).
- Krzywa obrażeń późnych rang NIE została zmieniona (dotyka wszystkich rodzajów broni i rang 13–14) – do osobnej decyzji.

## Krzywa obrażeń (0.2.9)
Obrażenia wytwarzanej broni wynikają z wzoru w js/data/equipmentBalance.js (tabela kupca + 55% do następnego progu + „wyprzedzenie” kupca). Po zmianach 0.2.x kupiec nie sprzedaje już wyższej broni, więc „wyprzedzenie” traci sens, a wzór zostawiał luki. Dodano tabelę minimów `craftedWeaponDamageFloorByLevel` (nigdy nie obniża wyniku):
- ranga 4 (poz. 25): 89 → 92, ranga 5 (poz. 30): 107 → 112,
- ranga 12 (poz. 100): 275 → 286; rangi 13 i 14 liczą się od niej (+9%), więc 300 → ok. 312 i 327 → ok. 340.
Krzywa miecza (taka sama dla wszystkich 7 rodzajów): 18, 36, 76, 92, 112, 142, 165, 200, 217, 237, 263, 286, ~312, ~340 (każda ranga od 4 daje co najmniej +8%). Test pilnuje progu +8%.
Nie zmieniono: rang 1–3 i 6–11. Obrażenia już wytworzonych egzemplarzy zostają zapisane w grze – nowe wartości dotyczą broni wytworzonej po aktualizacji.

## Wyrównanie kosztów broni (0.2.16)
Jak przy zbrojach i biżuterii: tam, gdzie jeden materiał receptury broni (rangi 1–12, wszystkie 7 rodzajów) jest ≥2,4x tańszy w zdobyciu od drugiego, tańszy dostaje większą ilość (mnożnik do 3x, tabela `materialQuantityOverrides` w craftingBalance.js, 30 receptur). Przykłady: rangi 3 – skrzydło nietoperza 10 → 30; ranga 4 – godło strażnika 11 → 33; ranga 8 – rdzeń magmy 12 → 36; ranga 9 – skrystalizowana myśl 13 → 39; ranga 11 – medal strażnika 10 → 30; ranga 12 – odłamek geody 10 → 27.
Drop ostrza herolda wrócił z 12% do 5% (podniesienie z 0.2.3 cofnięte, żeby spójnie podnosić wymagania, a nie dropy); wąskie gardło rang 8–9 wynosi więc znów ok. 200–260 zabójstw – ilości herolda nie zostały podniesione, bo to ten droższy materiał.
Uwaga: porównanie traktuje przejście lochu jak zabójstwo, a przejście kosztuje więcej (klucz z bossa), więc przy godle strażnika (33 przejścia na rangę 4) koszt jest realnie wyższy, niż wynika z liczb.
