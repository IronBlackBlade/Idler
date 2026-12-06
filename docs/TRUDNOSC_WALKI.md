# Trudność walki przed i po zmianach 0.2.x (symulacja)

Metoda: dla każdej rangi 1–14 postać Wojownika na poziomie rangi (pół punktów atrybutów w Siłę, pół w Wytrzymałość), w pełnym komplecie sprzętu tej rangi (miecz, tarcza, hełm, pancerz, spodnie, buty, rękawice, pierścień, amulet, talizman), walczy ze zwykłymi wrogami lokacji pasującej do poziomu. Te same funkcje gry (atak, krytyk, odstęp ataków, pancerz płaski + redukcja z Wytrzymałości, uniki) uruchomione na wersji 0.1.68 (przed) i 0.2.13 (po). Wróg atakuje co 1,5 s (założenie).

| Ranga | Poz. | Lokacja | Atak/s przed→po | Pancerz przed→po | Czas zabicia (s) przed→po | % HP gracza na walkę, średnio przed→po (najgorszy wróg) |
|---|---|---|---|---|---|---|
| 1 | 1 | Las | 22→22 | 28→28 | 2,5→2,5 | 2,6→2,6 (3,3→3,3) |
| 2 | 10 | Jaskinia | 65→65 | 47→47 | 3,5→3,5 | 0,7→0,7 (0,9→0,9) |
| 3 | 20 | Ruiny | 132→132 | 80→80 | 3,8→3,8 | 0,3→0,3 (0,5→0,5) |
| 4 | 25 | Ruiny | 159→164 | 82→84 | 3,2→3,1 | 0,3→0,2 (0,4→0,3) |
| 5 | 30 | Lód | 195→201 | 91→95 | 4,4→4,2 | 1,7→1,0 (4,6→2,9) |
| 6 | 40 | Lód | 266→277 | 117→119 | 3,2→3,1 | 0,1→0,1 (0,2→0,2) |
| 7 | 50 | Wulkan | 355→355 | 142→144 | 4,3→4,3 | 0,5→0,4 (1,7→1,5) |
| 8 | 65 | Otchłań | 430→430 | 144→146 | 5,3→5,3 | 9,9→9,7 (17,7→17,4) |
| 9 | 72 | Otchłań | 472→474 | 155→160 | 4,8→4,8 | 6,9→6,3 (12,9→12,2) |
| 10 | 80 | Zatopione Królestwo | 525→526 | 166→174 | 6,3→6,3 | 16,2→15,1 (28,5→27,2) |
| 11 | 90 | Zatopione Królestwo | 592→592 | 181→191 | 5,6→5,6 | 11,1→10,1 (20,4→19,1) |
| 12 | 100 | Kryształowe Szczyty | 642→657 | 187→211 | 7,2→7,0 | 26,0→22,7 (44,5→40,0) |
| 13 | 110 | Zapomniane Głębie | 709→726 | 204→232 | 7,8→7,6 | 30,4→26,7 (52,0→46,9) |
| 14 | 120 | Burzowe Niebiosa | 782→799 | 222→253 | 8,2→8,0 | 33,8→29,9 (57,8→52,5) |

## Wnioski
1. **Zmiany 0.2.x są niewielkie**: do rangi 9 różnice w obrażeniach i pancerzu są poniżej 3%. Największa zmiana to rangi 12–14, gdzie wyższy pancerz zmniejsza obrażenia otrzymane na walkę o ok. 10–13% (np. ranga 12: 26% → 22,7% HP), a atak rośnie o ok. 2%.
2. **Klif trudności między rangami 7 i 8 (to było już przed zmianami)**: rangi 3–7 (lokacje Ruiny, Lód, Wulkan) kosztują 0,1–1,7% HP na walkę, a od rangi 8 (Otchłań) 10–34%. Wykres nie jest rosnący: Lód na poz. 40 jest łatwiejszy niż na poz. 30.
3. **Endgame (rangi 12–14) nadal jest wymagający**: jedna walka zabiera średnio 23–30% HP, a najgorszy wróg ponad 40–50%. Po zmianach jest o ok. 10% łatwiej niż przed.

## Czego symulacja NIE uwzględnia
- bossów i lochów, umiejętności, czarów, mikstur, jedzenia, zestawów (sety pancerza), umiejętności pasywnych;
- gracza w pełnym zestawie sprzętu danej rangi od razu (w grze będzie stopniowo – wyniki są optymistyczne);
- innych klas niż Wojownik; przyjęto stałą kolejność 50/50 Siła/Wytrzymałość;
- zmienności (krytyki jako średnia), odstępu ataków wrogów (założone 1,5 s – jeśli prawdziwy jest inny, zmieniają się wszystkie % proporcjonalnie, ale nie porównanie przed/po).

## Wyrównanie (0.2.14)
Przyczyna łatwości lokacji 3–7: pancerz płaski odejmuje się od ataku wroga, a sprzęt z craftingu miał więcej pancerza (80–144) niż komplet kupca, pod który ustawiono atak wrogów (50–92), więc większość trafień spadała do 1 obrażeń. Podniesiono atak wszystkich wrogów (łącznie z bossem lokacji): Ruiny +24, Lód +36, Wulkan +64 (js/data/combatBalance.js).
Wynik symulacji (% HP gracza na walkę, średnio) przed→po: ranga 3 (Ruiny) 0,3→4,0; ranga 4 (Ruiny) 0,2→1,9; ranga 5 (Lód) 1,0→9,0; ranga 6 (Lód) 0,1→1,5; ranga 7 (Wulkan) 0,4→7,0. Reszta bez zmian (Las 2,6, Jaskinia 0,7, Otchłań 9,7 ...).
Pozostaje „piła”: na początku lokacji (słabszy sprzęt) jest trudniej, a po wytworzeniu następnej rangi łatwiej (np. Lód 9,0% → 1,5%), bo skok pancerza między rangami jest duży. Wzrost ataku wrogów dotyka też graczy ze słabszym sprzętem niż ranga w symulacji (np. poz. 45 w pancerzu rangi 6 w Wulkanie dostaje ok. 65 obrażeń na trafienie zamiast 1). Nagrody (złoto, EXP) wrogów bez zmian.
