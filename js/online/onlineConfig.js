/*
 * Konfiguracja kont online (Supabase).
 *
 * Wpisz tu dwie wartości z panelu Supabase: Project Settings → API.
 *   supabaseUrl     – "Project URL", np. https://abcdefgh.supabase.co
 *   supabaseAnonKey – klucz "anon" / "publishable" (jest publiczny, to normalne).
 *
 * NIGDY nie wklejaj tu klucza "service_role" – daje pełny dostęp do bazy.
 *
 * Dopóki oba pola są puste, gra działa normalnie, a karta "Konto" w ustawieniach
 * pokazuje informację, że konta nie są skonfigurowane.
 */
window.IDLER_ONLINE_CONFIG = {
  supabaseUrl: "https://yuwofzaczczjkbggzerf.supabase.co",
  // Klucz publiczny VAPID do powiadomień push (docs/POWIADOMIENIA.md). Pusty = push wyłączony.
  vapidPublicKey: "BKZY4YWZPnNyRqKyKCOjATqmUlAc7jYz5r0eaosUt_cTapqGjJEqxVFMbwEbYIVacy6a4AbvoSQmNkRzkZqiZr4",
  supabaseAnonKey: "sb_publishable_7SJo7bxNmR12UsloRdawww_nVcXjaXW",
};
