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
  vapidPublicKey: "BLGz_3v7Np6GQEZYTrhe6nzDtHSXhhxKy1vbVSxIFEy2ccJpy5QoatRqlauK67lQN4xD3LODLS9SQ-vIvXcw3XM",
  supabaseAnonKey: "sb_publishable_7SJo7bxNmR12UsloRdawww_nVcXjaXW",
};
