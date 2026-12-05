# Wspólny czas gry (serwer czasu)

Cel: wszyscy gracze mają ten sam czas, a przestawienie zegara w systemie nie daje przewagi.

## Jak działa

1. `supabase/server_time.sql` dodaje funkcję `idler_server_time()` (czas serwera w ms). **Trzeba ją raz uruchomić w SQL Editorze Supabase** (albo wkleić `supabase/_wszystko.sql`, który ją zawiera). Funkcję może wołać także gość.
2. `js/gameTime.js` pyta o ten czas zwykłym zapytaniem HTTP (`/rest/v1/rpc/idler_server_time`, bez zalogowania) przy starcie i co 5 minut.
3. `js/core/gameTimeCore.js` zapamiętuje parę (czas serwera, `performance.now()`) i liczy `getGameNow()` = czas serwera + upływ zegara monotonicznego. Połowa opóźnienia zapytania jest uwzględniona. Zegar systemowy nie ma wpływu, dopóki synchronizacja jest aktywna.
4. Bez synchronizacji (brak sieci, brak konfiguracji Supabase, brak funkcji SQL) `getGameNow()` zwraca zegar systemowy, a gra działa jak dotąd.

## Co korzysta ze wspólnego czasu

- **Dzień zadań dziennych, tydzień i kupiec wędrowny:** `getDailyQuestDayKey()`, `getDailyQuestWeekKey()` bez argumentu liczą dzień w strefie **Europe/Warsaw**, więc reset o północy jest w tej samej chwili dla wszystkich. Odliczenie „reset za…” też.
- **Nieobecność offline:** zapis zawiera `serverTime` (czas serwera w chwili zapisu, gdy był znany). Przy starcie nieobecność = **mniejsza** z dwóch wartości: różnicy zegara systemowego i różnicy czasu serwera. Przestawienie zegara do przodu nie daje wtedy nagród, a do tyłu może je tylko zmniejszyć. Dotyczy to wszystkich nagród offline, także towarzyszy.
- **Start gry:** po nieobecności dłuższej niż 5 minut gra czeka na czas serwera (najwyżej 4 s, awaryjnie 6 s), żeby policzyć nagrody. Po krótszej startuje od razu, a synchronizacja idzie w tle.

## Ograniczenia

- Bez internetu lub konfiguracji Supabase nagrody offline liczą się z zegara systemowego. Zapis zrobiony bez synchronizacji nie ma `serverTime`, więc następny start też użyje zegara.
- Zapis lokalny nadal da się edytować w przeglądarce. Wspólny czas chroni przed przestawianiem zegara, nie przed edycją zapisu (od tego jest walidacja `idler_submit_save`).
- Gdy po starcie synchronizacja wykaże inną datę niż zegar gracza, dzień zadań zmieni się na wspólny. Zadania dzienne zareagują jak na normalne przejście doby.
- Wiele innych miejsc w grze nadal używa `Date.now()` (animacje, znaczniki, cooldowny). Nie wpływają one na nagrody offline ani resety i nie zostały zmienione.

## Date.now() jako czas gry (0.1.58)

Po udanej synchronizacji z serwerem (przed startem gry, do 2 s po krótkiej i do 4 s po długiej nieobecności) `Date.now()` w całej grze zwraca czas gry: czas serwera plus zegar monotoniczny (`activateGameTimeAsSystemClock` w `js/gameTime.js`). Dzięki temu timery rzemiosła, alchemii, ogrodu, karczmy, mikstur i zawodów nie dają się przyspieszyć przestawieniem zegara systemowego. Podmiana następuje raz, przed startem, żeby czas nie skakał w trakcie sesji. Bez serwera (offline, brak konfiguracji, błąd) zostaje zegar systemowy. Prawdziwy zegar jest dostępny jako `nativeDateNow`.

Skutki uboczne: zapisane wcześniej znaczniki czasu (np. koniec rzemiosła) przesuwają się jednorazowo o różnicę między zegarem gracza a serwerem (zwykle sekundy). Po uśpieniu komputera zegar monotoniczny może się opóźnić, a kolejna synchronizacja (co 5 min) cofa to do czasu serwera.
