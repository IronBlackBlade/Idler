/*
 * Powiadomienia (telefon i komputer).
 *
 *  - Lokalne: gdy karta gry jest w tle, a bohater polegnie albo ukończysz loch, przeglądarka
 *    pokazuje powiadomienie (działa bez konta i bez serwera).
 *  - Push z serwera (także przy zamkniętej grze): koniec kolejki alchemii/gotowania/rzemiosła,
 *    koniec kontraktu z karczmy i nowa wiadomość prywatna. Wymaga konta, klucza VAPID w
 *    js/online/onlineConfig.js (vapidPublicKey) oraz supabase/push.sql + funkcji idler-push.
 *    Instrukcja: docs/POWIADOMIENIA.md.
 * Ustawienia są zapisywane na urządzeniu (localStorage "idler_notifications"), osobno na telefonie i komputerze.
 */
const IdlerNotifications = (function () {
  const STORAGE_KEY = "idler_notifications";
  const SYNC_INTERVAL_MS = 20000;
  const KINDS = {
    production: "Koniec kolejki alchemii, gotowania i rzemiosła",
    tavern: "Kontrakt z karczmy gotowy do odebrania",
    combat: "Poległ bohater lub ukończony loch (gdy gra jest w tle)",
    dm: "Nowa wiadomość prywatna",
  };

  let settings = loadSettings();
  const lastSynced = {};
  let syncTimer = null;
  let statusText = "";

  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && typeof saved === "object") {
        return {
          enabled: saved.enabled === true,
          kinds: Object.assign({ production: true, tavern: true, combat: true, dm: true }, saved.kinds || {}),
        };
      }
    } catch (error) {
      /* brak dostępu do pamięci przeglądarki */
    }
    return { enabled: false, kinds: { production: true, tavern: true, combat: true, dm: true } };
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (error) {
      /* bez zapisu ustawienia działają do końca sesji */
    }
  }

  function getConfig() {
    return window.IDLER_ONLINE_CONFIG || {};
  }

  function isSupported() {
    return typeof Notification !== "undefined" && "serviceWorker" in navigator && /^https?:$/.test(window.location.protocol);
  }

  function isPushSupported() {
    return isSupported() && "PushManager" in window && Boolean(String(getConfig().vapidPublicKey || "").trim());
  }

  function getPermission() {
    return typeof Notification !== "undefined" ? Notification.permission : "denied";
  }

  function isActive() {
    return settings.enabled && getPermission() === "granted";
  }

  function getClient() {
    return window.IdlerAccounts && IdlerAccounts.getClient ? IdlerAccounts.getClient() : null;
  }

  function isSignedIn() {
    return Boolean(window.IdlerAccounts && IdlerAccounts.getState().status === "signedIn" && getClient());
  }

  function urlBase64ToUint8Array(base64) {
    const padding = "=".repeat((4 - (base64.length % 4)) % 4);
    const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
    const output = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
    return output;
  }

  async function getRegistration() {
    return navigator.serviceWorker.ready;
  }

  function getPrefs() {
    return Object.assign({}, settings.kinds);
  }

  /* ---------- Subskrypcja push ---------- */
  async function registerSubscription() {
    if (!isPushSupported() || !isSignedIn() || !isActive()) {
      return false;
    }

    try {
      const registration = await getRegistration();
      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(String(getConfig().vapidPublicKey).trim()),
        });
      }

      const json = subscription.toJSON();
      const { error } = await getClient().rpc("idler_push_subscribe", {
        p_endpoint: json.endpoint,
        p_p256dh: json.keys.p256dh,
        p_auth: json.keys.auth,
        p_prefs: getPrefs(),
      });

      if (error) {
        statusText = "Nie udało się zapisać subskrypcji na serwerze: " + error.message;
        return false;
      }

      return true;
    } catch (error) {
      statusText = "Nie udało się włączyć powiadomień push: " + (error && error.message ? error.message : error);
      return false;
    }
  }

  async function unregisterSubscription() {
    if (!isSupported() || !("PushManager" in window)) {
      return;
    }

    try {
      const registration = await getRegistration();
      const subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        if (isSignedIn()) {
          await getClient().rpc("idler_push_unsubscribe", { p_endpoint: subscription.endpoint });
        }
        await subscription.unsubscribe();
      }
    } catch (error) {
      /* nic więcej nie da się zrobić */
    }
  }

  async function pushPrefsToServer() {
    if (!isPushSupported() || !isSignedIn()) {
      return;
    }

    try {
      const registration = await getRegistration();
      const subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        await getClient().rpc("idler_push_set_prefs", { p_endpoint: subscription.endpoint, p_prefs: getPrefs() });
      }
    } catch (error) {
      /* ustawienia zsynchronizują się przy następnym włączeniu */
    }
  }

  /* ---------- Zaplanowane powiadomienia (kolejki, karczma) ---------- */
  function readRemainingMs() {
    const result = {};

    try {
      if (typeof getAlchemyTotalQueueRemainingSeconds === "function") {
        result.alchemy = getAlchemyTotalQueueRemainingSeconds() * 1000;
      }
      if (typeof getCookingQueueRemainingMs === "function") {
        result.cooking = getCookingQueueRemainingMs();
      }
      if (typeof getCraftingTotalQueueRemainingSeconds === "function") {
        result.crafting = getCraftingTotalQueueRemainingSeconds() * 1000;
      }
      if (typeof getTavernTimeRemainingSeconds === "function" && player && player.tavern && player.tavern.activeJob) {
        result.tavern = getTavernTimeRemainingSeconds() * 1000;
      }
    } catch (error) {
      /* gra jeszcze się nie załadowała */
    }

    return result;
  }

  const PLANNED = {
    alchemy: { kind: "production", title: "⚗️ Alchemia gotowa", body: "Kolejka warzenia została ukończona." },
    cooking: { kind: "production", title: "🍳 Gotowanie gotowe", body: "Kolejka gotowania została ukończona." },
    crafting: { kind: "production", title: "🔨 Rzemiosło gotowe", body: "Kolejka wytwarzania została ukończona." },
    tavern: { kind: "tavern", title: "🍺 Kontrakt z karczmy", body: "Możesz odebrać nagrody po wypełnieniu kontraktu." },
  };

  async function syncSchedule() {
    if (!isActive() || !isPushSupported() || !isSignedIn()) {
      return;
    }

    const remaining = readRemainingMs();
    const client = getClient();

    for (const tag of Object.keys(PLANNED)) {
      const plan = PLANNED[tag];
      const ms = remaining[tag];
      const wanted = settings.kinds[plan.kind] && Number.isFinite(ms) && ms > 0;
      const fireAt = wanted ? Math.ceil((Date.now() + ms) / 5000) * 5000 : 0;

      if (lastSynced[tag] === fireAt) {
        continue;
      }

      lastSynced[tag] = fireAt;

      try {
        if (wanted) {
          await client.rpc("idler_push_set", {
            p_tag: tag,
            p_kind: plan.kind,
            p_title: plan.title,
            p_body: plan.body,
            p_fire_at: new Date(fireAt).toISOString(),
          });
        } else {
          await client.rpc("idler_push_clear", { p_tag: tag });
        }
      } catch (error) {
        delete lastSynced[tag];
      }
    }
  }

  /* ---------- Powiadomienia lokalne (karta w tle) ---------- */
  async function notifyLocal(kind, title, body) {
    if (!isActive() || !settings.kinds[kind] || !document.hidden) {
      return;
    }

    try {
      const registration = await getRegistration();
      await registration.showNotification(title, {
        body,
        tag: "local-" + kind,
        icon: "icons/icon-192.png",
        badge: "icons/icon-192.png",
      });
    } catch (error) {
      /* przeglądarka nie pozwoliła – trudno */
    }
  }

  function wrapGlobal(name, after) {
    const original = window[name];

    if (typeof original !== "function") {
      return;
    }

    window[name] = function () {
      const result = original.apply(this, arguments);

      try {
        after.apply(this, arguments);
      } catch (error) {
        /* powiadomienie nie może psuć gry */
      }

      return result;
    };
  }

  function installGameHooks() {
    wrapGlobal("startRespawnCooldown", () => {
      notifyLocal("combat", "☠️ Bohater poległ", "Wróć do gry, aby kontynuować walkę.");
    });
    wrapGlobal("completeDungeonRun", () => {
      notifyLocal("combat", "🏰 Loch ukończony", "Wyprawa dobiegła końca – odbierz nagrody.");
    });
  }

  /* ---------- Włączanie / wyłączanie ---------- */
  async function enable() {
    if (!isSupported()) {
      statusText = "Ta przeglądarka nie obsługuje powiadomień (na iPhonie najpierw dodaj grę do ekranu głównego).";
      render();
      return;
    }

    const permission = await Notification.requestPermission();

    if (permission !== "granted") {
      settings.enabled = false;
      saveSettings();
      statusText = "Brak zgody przeglądarki na powiadomienia. Zezwól na nie w ustawieniach witryny.";
      render();
      return;
    }

    settings.enabled = true;
    saveSettings();
    statusText = "";
    await registerSubscription();
    await syncSchedule();
    render();
  }

  async function disable() {
    settings.enabled = false;
    saveSettings();
    await unregisterSubscription();
    statusText = "";
    render();
  }

  async function toggleKind(kind, value) {
    settings.kinds[kind] = Boolean(value);
    saveSettings();
    Object.keys(lastSynced).forEach(tag => delete lastSynced[tag]);
    await pushPrefsToServer();
    await syncSchedule();
    render();
  }

  /* ---------- Test powiadomienia ---------- */
  const TEST_DELAY_MS = 60000;
  let testTimer = null;

  async function sendTest() {
    if (!isActive()) {
      statusText = "Najpierw włącz powiadomienia.";
      render();
      return;
    }

    if (testTimer) {
      return;
    }

    if (isPushSupported() && isSignedIn()) {
      const registered = await registerSubscription();

      if (!registered) {
        render();
        return;
      }

      const { error } = await getClient().rpc("idler_push_set", {
        p_tag: "test",
        p_kind: "test",
        p_title: "🔔 Test Velmory",
        p_body: "Powiadomienia działają!",
        p_fire_at: new Date(Date.now() + TEST_DELAY_MS).toISOString(),
      });

      if (error) {
        statusText = "Nie udało się zaplanować testu: " + error.message + " (czy na serwerze jest aktualny push.sql?)";
        render();
        return;
      }

      statusText = "Test zaplanowany. Za ok. minutę przyjdzie powiadomienie z serwera (możesz zamknąć grę lub schować kartę).";
    } else {
      statusText = "Test lokalny: schowaj kartę gry, powiadomienie pojawi się za minutę. (Push z serwera wymaga konta i konfiguracji, patrz niżej.)";
      testTimer = setTimeout(async () => {
        testTimer = null;
        try {
          const registration = await getRegistration();
          await registration.showNotification("🔔 Test Velmory", {
            body: "Powiadomienia lokalne działają!",
            tag: "local-test",
            icon: "icons/icon-192.png",
            badge: "icons/icon-192.png",
          });
        } catch (error) {
          /* przeglądarka nie pozwoliła */
        }
        render();
      }, TEST_DELAY_MS);
    }

    render();

    setTimeout(() => {
      if (statusText.indexOf("Test") === 0) {
        statusText = "";
        render();
      }
    }, TEST_DELAY_MS + 15000);
  }

  /* ---------- Karta w ustawieniach ---------- */
  function render() {
    const body = document.getElementById("notifications-card-body");

    if (!body) {
      return;
    }

    body.innerHTML = "";
    const addText = (text, className) => {
      const p = document.createElement("p");
      p.className = className || "save-transfer-hint";
      p.textContent = text;
      body.appendChild(p);
    };

    if (!isSupported()) {
      addText("Ta przeglądarka nie obsługuje powiadomień. Na iPhonie dodaj grę do ekranu głównego (Udostępnij → Dodaj do ekranu początkowego) i otwórz ją stamtąd.");
      return;
    }

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.id = "notifications-toggle";
    toggle.textContent = isActive() ? "🔕 Wyłącz powiadomienia" : "🔔 Włącz powiadomienia";
    toggle.onclick = () => (isActive() ? disable() : enable());
    body.appendChild(toggle);

    if (getPermission() === "denied") {
      addText("Powiadomienia są zablokowane w ustawieniach przeglądarki dla tej strony.");
    }

    if (isActive()) {
      Object.keys(KINDS).forEach(kind => {
        const label = document.createElement("label");
        label.className = "backup-reminder-toggle";
        const input = document.createElement("input");
        input.type = "checkbox";
        input.checked = settings.kinds[kind] === true;
        input.onchange = () => toggleKind(kind, input.checked);
        label.appendChild(input);
        label.appendChild(document.createTextNode(" " + KINDS[kind]));
        body.appendChild(label);
      });

      const testButton = document.createElement("button");
      testButton.type = "button";
      testButton.id = "notifications-test";
      testButton.textContent = "🧪 Sprawdź powiadomienia";
      testButton.onclick = () => sendTest();
      body.appendChild(testButton);

      if (!isPushSupported()) {
        addText("Powiadomienia przy zamkniętej grze nie są jeszcze skonfigurowane (brak klucza VAPID). Działają tylko te, gdy gra jest w tle.");
      } else if (!isSignedIn()) {
        addText("Zaloguj się na konto (karta „Konto”), aby dostawać powiadomienia także przy zamkniętej grze.");
      }
    }

    if (statusText) {
      addText(statusText);
    }
  }

  function init() {
    render();
    installGameHooks();

    if (window.IdlerAccounts && IdlerAccounts.subscribe) {
      IdlerAccounts.subscribe(() => {
        Object.keys(lastSynced).forEach(tag => delete lastSynced[tag]);
        registerSubscription().then(syncSchedule).then(render);
      });
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        syncSchedule();
      }
    });
    window.addEventListener("pagehide", () => {
      syncSchedule();
    });

    syncTimer = setInterval(syncSchedule, SYNC_INTERVAL_MS);
  }

  return { init, render, enable, disable, sendTest, notifyLocal, syncSchedule, getSettings: () => settings, isActive };
})();

window.IdlerNotifications = IdlerNotifications;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => IdlerNotifications.init());
} else {
  IdlerNotifications.init();
}
