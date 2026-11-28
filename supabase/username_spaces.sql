-- Pozwala na pojedyncze spacje w nazwie gracza (np. "Jan Kowalski").
-- Można uruchomić ponownie. Istniejące nazwy pozostają poprawne.
alter table public.player_profiles drop constraint if exists player_profiles_username_format;
alter table public.player_profiles add constraint player_profiles_username_format
  check (username ~ '^[A-Za-z0-9_-]+( [A-Za-z0-9_-]+)*$' and char_length(username) between 3 and 20);
