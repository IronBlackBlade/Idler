/*
 * Rejestruje service worker (sw.js), dzięki czemu grę można zainstalować na telefonie
 * i otwierać bez sieci. Działa tylko przez http(s); z pliku (file://) nic nie robi.
 * Awaryjnie: ?nosw=1 w adresie wyrejestrowuje service worker i czyści jego cache.
 */
(function registerServiceWorker() {
    if (!("serviceWorker" in navigator) || !/^https?:$/.test(window.location.protocol)) {
        return;
    }

    if (/[?&]nosw=1(&|$)/.test(window.location.search)) {
        navigator.serviceWorker.getRegistrations()
            .then(registrations => Promise.all(registrations.map(registration => registration.unregister())))
            .then(() => (window.caches ? caches.keys() : []))
            .then(names => Promise.all(names.filter(name => name.indexOf("idler-app-") === 0).map(name => caches.delete(name))))
            .catch(() => {});
        return;
    }

    window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js").catch(error => {
            console.warn("Nie udało się zarejestrować service workera:", error);
        });
    });
})();
