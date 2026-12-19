/*
 * Porządkuje konfigurację online po wczytaniu onlineConfig.js (przed accounts.js).
 * Naprawia częsty błąd w adresie projektu: jeśli ktoś wkleił adres z końcówką
 * (np. https://xxxx.supabase.co/rest/v1/), zostaje tylko część główna https://xxxx.supabase.co.
 */
(function () {
  function normalizeUrl(value) {
    const text = String(value || "").trim();

    try {
      const parsed = new URL(text);
      return parsed.origin;
    } catch (error) {
      return text.replace(/\/+$/, "");
    }
  }

  const config = window.IDLER_ONLINE_CONFIG;

  if (config) {
    config.supabaseUrl = config.supabaseUrl ? normalizeUrl(config.supabaseUrl) : "";
    config.supabaseAnonKey = String(config.supabaseAnonKey || "").trim();
  }
})();
