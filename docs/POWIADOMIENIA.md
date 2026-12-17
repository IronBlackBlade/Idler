# Powiadomienia (telefon i komputer)

Ustawienia: **Ustawienia → 🔔 Powiadomienia** (osobno na każdym urządzeniu).

## Co działa

| Zdarzenie | Gdzie działa |
|---|---|
| Koniec kolejki alchemii, gotowania, rzemiosła | także przy zamkniętej grze (push z serwera) |
| Kontrakt z karczmy gotowy do odebrania | także przy zamkniętej grze (push z serwera) |
| Nowa wiadomość prywatna (poczta) | także przy zamkniętej grze (push z serwera) |
| Bohater poległ, loch ukończony | tylko gdy karta gry jest w tle (powiadomienie lokalne) |

Push przy zamkniętej grze wymaga konta (karta „Konto”) i konfiguracji serwera z poniższej instrukcji. Bez niej działają tylko powiadomienia lokalne.

Nie ma powiadomień o końcu łowienia, kopania i zbieractwa: te aktywności nie mają z góry znanej godziny końca, a przy zamkniętej grze bohater nie walczy (postęp liczy się dopiero po powrocie).

## Konfiguracja serwera (jednorazowo)

1. **Klucze VAPID** (na komputerze z Node): `npx web-push generate-vapid-keys`. Klucz publiczny wpisz w `js/online/onlineConfig.js` jako `vapidPublicKey`. Klucza prywatnego nie wpisuj do gry.
2. **SQL**: w Supabase → SQL Editor uruchom `supabase/push.sql` (po `dm.sql`).
3. **Sekrety funkcji**: `supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:twoj@mail.pl PUSH_CRON_SECRET=<dowolny_długi_ciąg>`
4. **Wdrożenie funkcji**: `supabase functions deploy idler-push --no-verify-jwt`
5. **Harmonogram** (SQL Editor; włącz rozszerzenia `pg_cron` i `pg_net` w Database → Extensions):

```sql
select cron.schedule('idler-push', '* * * * *', $$
  select net.http_post(
    url := 'https://<TWOJ_PROJEKT>.supabase.co/functions/v1/idler-push',
    headers := jsonb_build_object('x-push-secret', '<TEN_SAM_PUSH_CRON_SECRET>')
  );
$$);
```

Powiadomienia przychodzą z opóźnieniem do ok. minuty.

## iPhone

Push działa tylko w grze dodanej do ekranu głównego (Udostępnij → Dodaj do ekranu początkowego), iOS 16.4 lub nowszy.

## Jak to działa

Gra co ok. 20 s (i przy schowaniu karty) zapisuje na serwerze godzinę końca kolejek i kontraktu (`idler_push_set`). Funkcja `idler-push` co minutę wysyła zaległe powiadomienia. Wiadomości prywatne trafiają do kolejki triggerem na `dm_messages`. Wyłączenie powiadomień usuwa subskrypcję urządzenia.

## Serwer testowy

Środowisko testowe to **osobny projekt Supabase**, więc push trzeba skonfigurować w nim osobno (kroki 2–5 wykonaj w projekcie testowym: własne SQL, sekrety, funkcja i harmonogram z adresem projektu testowego). Plik `supabase/_wszystko.sql` zawiera już `push.sql`, więc nowy projekt testowy dostaje tabele od razu. Klucz VAPID może być ten sam co w zwykłym projekcie (gra przenosi `vapidPublicKey` do środowiska testowego); można też wpisać inny w `js/online/testConfig.js` jako `vapidPublicKey`. Powiadomienia zapisują się na koncie danego projektu, więc subskrypcji z testu nie widać w zwykłym projekcie.

## Test w grze

W karcie powiadomień przycisk **🧪 Sprawdź powiadomienia** wysyła testowe powiadomienie po ok. minucie (z serwera, jeśli jesteś zalogowany i push jest skonfigurowany; inaczej lokalne, wtedy schowaj kartę gry). Wymaga aktualnego `push.sql` i funkcji `idler-push` (rodzaj `test`).
