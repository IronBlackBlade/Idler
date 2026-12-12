# Rzemiosło jako główne źródło sprzętu (od 0.2.0)

## Zasady
- Kupiec sprzedaje tylko tani sprzęt bazowy (poziom 1): broń (old_sword, club, old_dagger, old_bow, simple_crossbow, simple_staff, wooden_wand) oraz simple_* zbroje i biżuterię.
- Każda wyższa ranga broni powstaje z poprzedniej: pierwszy materiał receptury to wynik poprzedniej rangi (ścieżka jednego przedmiotu, osobno dla 7 rodzajów broni).
- Testy (tests/data.test.js) pilnują obu reguł.

## Status planu
1. Usunięcie wyższej broni z kupca – zrobione (0.2.0).
2. Zostawienie broni bazowej – zrobione.
3. Pełna ścieżka rang dla broni – zrobione (ciągłość łańcucha).
4. Wybór głównej statystyki broni – zrobione (0.2.1): gracz wybiera ją osobno dla każdego rodzaju broni (miecz, łuk...) na ekranie wytwarzania; po pierwszym wytworzeniu wybór się blokuje i dziedziczą go wyższe rangi. Zapis: player.weaponMainStats / player.weaponMainStatLocked. Zbroje i biżuteria nadal mają stałą główną statystykę (krok 7).
5. Powiązanie rang z materiałami lokacji i rdzeniami bossów – w większości już działało: 2 materiały receptury pochodzą z lokacji danej rangi (craftingBalance.locationMaterialRequirements), a czwarty to rdzeń/fragment bossa z lochu. W 0.2.2 naprawiono błąd: gdy materiał lokacji był zarazem rdzeniem bossa (godło strażnika, fragment korony lodu) receptura miała ten sam materiał w dwóch wierszach (tiery 4–6 wszystkich broni, część biżuterii). Teraz wiersze są łączone w jeden (suma ilości, koszt bez zmian). Do przejrzenia w kroku 6: tier 7 (poz. 50) używa godła strażnika z lochu poz. ~20–30.
6. Sprawdzenie balansu – do zrobienia.
7. Przeniesienie modelu na zbroje i biżuterię (kupiec nadal je sprzedaje) – do zrobienia.
Niezrobione też: czasy/kolejka wytwarzania, mikstury/jedzenie/przynęty u kupca.

## Czasy wytwarzania i kolejka (0.2.5)
Kolejka już istniała (kolejność, anulowanie, rezerwacja materiałów, postęp liczony też offline). Dodano czasy ulepszeń sprzętu (na 1 sztukę, funkcja `getEquipmentUpgradeCraftingSeconds` w js/crafting.js, parametry w `CRAFTING_TIME_RULES`):
- broń i elementy pancerza, rangi 1–12: 5 min → 20 min (liniowo z rangą),
- biżuteria, rangi 1–12: 5 s → 30 s,
- elementy setów: ranga 13 = 30 min, ranga 14 = 60 min,
- narzędzia zawodowe: bez zmian (krótkie czasy),
- półprodukty (sztabki, osełki, skóry, płyty, mechanizmy – receptury zawodu „materials” z wynikiem `processed_material`): od 0.2.15 powstają natychmiast, bez kolejki (`isInstantCraftingRecipe`, `craftRecipeImmediately` w js/crafting.js); w opisie receptury widać „natychmiast”.
Bonusy szybkości wytwarzania i mikstury skracają czas jak dotąd (limit 75%).
Arcydzieło 1–3 h (0.2.27): losowane po zakończeniu zwykłego wytwarzania (więc nie da się go „przelosować” anulowaniem), tylko dla ekwipunku. Trafia do „dopracowania” na 1–3 h (tier 1 = 1 h … tier 14 = 3 h), nie blokuje kolejki, liczy się też offline. Materiały i półprodukty nie dostają już premii z Arcydzieła.

## 0.2.6
- Czasy wytwarzania broni i pancerza: ranga 1 = 30 s, ranga 2 = 2 min, dopiero od rangi 3 skala 5 → 20 min (start nowego gracza nie czeka 5 min na pierwszą sztukę).
- Kupiec: nowa zakładka Profesje → 🧪 Mikstury z dwoma podstawowymi miksturami leczącymi (mała mikstura zdrowia 165, mikstura zdrowia 360; dane w `merchantConsumables`). Buffy, eliksiry i jedzenie nadal tylko z alchemii/gotowania.

## Czary: konkretne liczby (0.2.12)
Opis czaru (drzewko umiejętności i Księga czarów, funkcja `getSpellNumbersLines`) pokazuje teraz: przelicznik (obrażenia magiczne = 0,8 × Inteligencja, bonusy do czarów, mnożnik czaru w %), wynik w obrażeniach na aktualnych statystykach oraz wartość na następnym poziomie. Czary ochronne mają liczby w HP (leczenie, regeneracja), procenty redukcji, uniki. W 0.2.13 liczby dodano też do umiejętności aktywnych wszystkich klas i podklas (Wojownik, Łowca, Strażnik, Łotrzyk, Czarnoksiężnik, Druid): przelicznik od Twojego ataku (atak × mnożnik × trafienia), krwawienie, leczenie z obrażeń, premia na bossach, egzekucja poniżej progu HP, wzmocnienia w % i sekundach, leczenie w HP, przywracanie many. Test sprawdza, że każdy czar aktywny ma liczby.

## EXP za wytwarzanie ekwipunku (0.2.23)

Sztuka ekwipunku (broń, zbroja, biżuteria) to kamień milowy, więc daje 6× EXP receptury (zestawy tier 13+ — 10×). Pojedyncze wytworzenie to teraz ok. 15–60
## EXP za wytwarzanie ekwipunku (0.2.23)

Sztuka ekwipunku (broń, zbroja, biżuteria) to kamień milowy, więc daje 6× EXP receptury (zestawy tier 13+ — 10×). Pojedyncze wytworzenie to teraz ok. 20–45% poziomu rzemiosła zamiast 3–9% (przy niskich poziomach więcej). Mnożniki: `craftingBalance.experience.gearMultiplier` i `setGearMultiplier`. Materiały i półprodukty bez zmian.
