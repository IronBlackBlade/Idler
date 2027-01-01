/*
 * Krótki samouczek dla początkujących.
 *
 * - Pokazuje się sam nowej postaci (poziom 1, bez postępu); starych zapisów nie dotyka.
 * - Krok „Pierwsza broń” daje nowej postaci złoto i prowadzi: kup → załóż → poluj.
 * - Każdy krok ma przycisk „Pokaż”, który otwiera odpowiedni ekran gry.
 * - Można go pominąć i otworzyć ponownie w Ustawieniach (openTutorial()).
 * - Stan: player.tutorialDone (zapisuje się razem z postacią).
 */
const TUTORIAL_STEPS = Object.freeze([
    {
        icon: "👋",
        title: "Witaj w Velmorze!",
        text: [
            "Bohater walczy i rozwija się sam, także gdy nie patrzysz. Ty decydujesz, gdzie walczy, czym się wyposaża i jak rozdaje punkty.",
            "Gdy zamkniesz kartę, postęp biegnie dalej, a po powrocie zobaczysz podsumowanie nieobecności."
        ]
    },
    {
        icon: "🗡️",
        title: "Pierwsza broń",
        firstWeapon: true,
        text: [
            "Bez broni bohater bije bardzo słabo. Kup ją u kupca, załóż i ruszaj na pierwsze polowanie."
        ]
    },
    {
        icon: "⚔️",
        title: "Polowanie",
        text: [
            "W zakładce Polowanie wybierasz lokację. Walka z potworami daje EXP, złoto i łupy.",
            "Nowe lokacje odblokowują się wraz z poziomem. Pokonanie bossa lokacji daje wyjątkowe nagrody, a czasem klucz do lochu lub jajo towarzysza."
        ],
        action: { label: "Pokaż Polowanie", run: () => typeof openHuntingScreen === "function" && openHuntingScreen() }
    },
    {
        icon: "🧪",
        title: "Leczenie w walce",
        text: [
            "Na ekranie walki ustawisz automatyczne leczenie: wybierz miksturę i próg HP (od 1 do 99%). Gdy zdrowie spadnie poniżej progu, mikstury pije się same, bez czekania.",
            "Mikstury kupisz u kupca albo uwarzysz w Alchemii. Ratownicze zdolności towarzyszy działają dodatkowo."
        ],
        action: { label: "Pokaż walkę", run: () => typeof showScreen === "function" && showScreen("screen-combat") }
    },
    {
        icon: "💪",
        title: "Punkty atrybutów",
        text: [
            "Za każdy poziom dostajesz punkty atrybutów. Rozdaj je w Bohater → Atrybuty, żeby wzmocnić postać.",
            "Zielona kropka lub liczba przy Bohaterze przypomina o nierozdanych punktach."
        ],
        action: { label: "Pokaż Atrybuty", run: () => typeof openHeroTab === "function" && openHeroTab("attributes") }
    },
    {
        icon: "✨",
        title: "Umiejętności i klasa",
        text: [
            "W Bohater → Umiejętności wybierasz czary używane w walce i rozdajesz punkty umiejętności.",
            "Na poziomie " + (typeof SUBCLASS_UNLOCK_LEVEL !== "undefined" ? SUBCLASS_UNLOCK_LEVEL : 50) + " wybierzesz podklasę, która dodaje nowy styl gry."
        ],
        action: { label: "Pokaż Umiejętności", run: () => typeof openHeroTab === "function" && openHeroTab("skills") }
    },
    {
        icon: "🛡️",
        title: "Wyposażenie i plecak",
        text: [
            "Przedmioty z łupów trafiają do Plecaka. W Wyposażeniu kliknij kafelek slotu (np. Hełm), a wysunie się lista pasujących przedmiotów z porównaniem statystyk i przyciskiem „Załóż”.",
            "Zbędne rzeczy sprzedasz w Sklepie (Miasto), a w Plecaku możesz je wyszukiwać i sortować."
        ],
        action: { label: "Pokaż Wyposażenie", run: () => typeof openHeroTab === "function" && openHeroTab("equipment") }
    },
    {
        icon: "⛏️",
        title: "Zawody i materiały",
        text: [
            "Kopalnia, Zielarstwo, Ogród i Łowienie dają materiały. Przydadzą się w Rzemiośle, Alchemii i Gotowaniu.",
            "Zawody zdobywają własne poziomy, więc warto je rozwijać obok walki. Nie wiesz, skąd wziąć materiał? Sprawdź Dziennik → Materiały."
        ],
        action: { label: "Pokaż Kopalnię", run: () => typeof openMiningScreen === "function" && openMiningScreen() }
    },
    {
        icon: "🔨",
        title: "Rzemiosło i Kuźnia",
        text: [
            "Z materiałów tworzysz lepszy sprzęt w Mieście → Rzemiosło, a w Kuźni ulepszasz posiadane przedmioty.",
            "Ulepszanie kosztuje złoto, więc zbieraj je także na później."
        ],
        action: { label: "Pokaż Rzemiosło", run: () => typeof showScreen === "function" && showScreen("screen-crafting") }
    },
    {
        icon: "⚗️",
        title: "Alchemia i Gotowanie",
        text: [
            "Alchemia warzy mikstury, a Gotowanie przygotowuje potrawy. Oba zawody mają kolejkę: ustawiasz kilka pozycji naraz i czekasz.",
            "Warzenie i gotowanie trwa także wtedy, gdy gra jest zamknięta."
        ],
        action: { label: "Pokaż Alchemię", run: () => typeof openAlchemyScreen === "function" && openAlchemyScreen() }
    },
    {
        icon: "🗝️",
        title: "Lochy",
        text: [
            "Boss lokacji może upuścić klucz do lochu. Wejdź do lochu z panelu Lochy, przygotuj się (czary, mikstury), a dopiero potem rozpocznij wyprawę. Klucz i opłata schodzą dopiero na starcie.",
            "Porażka albo opuszczenie lochu kończy wyprawę, więc wchodź dobrze przygotowany."
        ],
        action: { label: "Pokaż Lochy", run: () => typeof showScreen === "function" && showScreen("screen-dungeons") }
    },
    {
        icon: "🐾",
        title: "Towarzysze",
        text: [
            "Jaja towarzyszy wypadają z bossów i lochów. Z jaja wykluwa się zwierzak, który pomaga w walce lub w zawodach i zdobywa własne poziomy.",
            "Aktywnego towarzysza karmisz przyciskiem „Nakarm”, co daje mu Dobry nastrój i premie."
        ],
        action: { label: "Pokaż Towarzyszy", run: () => typeof showScreen === "function" && showScreen("screen-companions") }
    },
    {
        icon: "🍺",
        title: "Karczma",
        text: [
            "W Mieście → Karczma realizujesz zamówienia gości, budujesz renomę i zlecasz kontrakty specjalistom.",
            "Gdy kontrakt się skończy, odbierz nagrodę w Karczmie."
        ],
        action: { label: "Pokaż Karczmę", run: () => typeof openTavernScreen === "function" && openTavernScreen() }
    },
    {
        icon: "📜",
        title: "Zadania i osiągnięcia",
        text: [
            "Zadania dzienne i tygodniowe dają nagrody. W Dzienniku znajdziesz osiągnięcia, bestiariusz i opisy materiałów.",
            "Osiągnięcia odblokowują tytuły i avatary."
        ],
        action: { label: "Pokaż Dziennik", run: () => typeof openJournal === "function" && openJournal() }
    },
    {
        icon: "🔔",
        title: "Powiadomienia",
        text: [
            "W Ustawieniach → Powiadomienia włączysz alerty o końcu kolejek, kontrakcie z karczmy i nowych wiadomościach, także gdy gra jest zamknięta (wymaga konta online).",
            "Przycisk „Sprawdź powiadomienia” pozwala od razu sprawdzić, czy działają."
        ],
        action: { label: "Pokaż Ustawienia", run: () => typeof showScreen === "function" && showScreen("screen-settings") }
    },
    {
        icon: "💾",
        title: "Zapis, konto i avatar",
        text: [
            "Gra zapisuje się sama w przeglądarce. Przed czyszczeniem danych przeglądarki wyeksportuj zapis w Ustawieniach.",
            "Konto online daje zapis w chmurze, ranking i czat. Avatar zmienisz klikając portret bohatera."
        ],
        action: { label: "Pokaż Ustawienia", run: () => typeof showScreen === "function" && showScreen("screen-settings") }
    },
    {
        icon: "🎉",
        title: "Powodzenia!",
        text: [
            "To wszystko na start. Samouczek możesz otworzyć ponownie w Ustawieniach → Samouczek."
        ]
    }
]);

/* Wystarcza na każdą bazową broń od kupca (najdroższa kosztuje 140). */
const TUTORIAL_START_GOLD = 150;

let tutorialStep = 0;
let tutorialNode = null;
let tutorialWatchTimer = null;

function isTutorialOpen() {
    return Boolean(tutorialNode);
}

function getTutorialOwnedWeapon() {
    const entry = (player.inventory || []).find((item) => items[item.itemId]?.type === "weapon");
    return entry ? items[entry.itemId] : null;
}

/* Jednorazowo i tylko dla nowej postaci bez broni. */
function grantTutorialStartGold() {
    if (player.tutorialGoldGiven || !isFreshCharacter() || player.equipment?.weapon || getTutorialOwnedWeapon()) {
        return;
    }
    player.tutorialGoldGiven = true;
    player.gold = (Number(player.gold) || 0) + TUTORIAL_START_GOLD;
    if (typeof showNotification === "function") {
        showNotification("Na start dostajesz " + TUTORIAL_START_GOLD + " złota na broń.", "success");
    }
    if (typeof saveGame === "function") {
        saveGame();
    }
    if (typeof render === "function") {
        render();
    }
}

function getTutorialWeaponState() {
    const equipped = Boolean(player.equipment?.weapon);
    const owned = getTutorialOwnedWeapon();
    const hunting = Boolean(player.isFighting) ||
        (typeof getJournalTotalLocationCounter === "function" && getJournalTotalLocationCounter("totalKills") > 0);
    return { bought: equipped || Boolean(owned), equipped, hunting: equipped && hunting, owned };
}

function getTutorialWeaponAction(state) {
    if (!state.bought) {
        return {
            label: "Idź do kupca",
            run: () => {
                showScreen("screen-shop");
                setShopCategory("equipment");
            }
        };
    }
    if (!state.equipped) {
        return { label: "Załóż: " + state.owned.name, run: () => equipItem(state.owned.id) };
    }
    if (!state.hunting) {
        return {
            label: "Rozpocznij polowanie",
            run: () => {
                showScreen("screen-combat");
                startFight();
            }
        };
    }
    return null;
}

/* U kupca karta jest niska, żeby nie zasłaniała towarów. */
function isTutorialShopping() {
    return !getTutorialWeaponState().bought && Boolean(document.getElementById("screen-shop")?.offsetParent);
}

function getTutorialStateKey() {
    const state = getTutorialWeaponState();
    return [state.bought, state.equipped, state.hunting, isTutorialShopping()].join();
}

function finishTutorial(markDone) {
    window.clearInterval(tutorialWatchTimer);
    document.body.classList.remove("tutorial-shopping");
    /* Pominięcie samouczka też nie zostawia nowej postaci bez złota na broń. */
    if (markDone && player) {
        grantTutorialStartGold();
    }
    if (tutorialNode) {
        tutorialNode.remove();
        tutorialNode = null;
    }
    if (markDone && player && !player.tutorialDone) {
        player.tutorialDone = true;
        if (typeof saveGame === "function") {
            saveGame();
        }
    }
}

function renderTutorial() {
    if (!tutorialNode) {
        return;
    }
    const step = TUTORIAL_STEPS[tutorialStep];
    const last = tutorialStep === TUTORIAL_STEPS.length - 1;
    tutorialNode.replaceChildren();

    const progress = document.createElement("div");
    progress.className = "tutorial-progress";
    progress.setAttribute("role", "progressbar");
    progress.setAttribute("aria-label", "Postęp samouczka");
    progress.setAttribute("aria-valuemin", "1");
    progress.setAttribute("aria-valuemax", String(TUTORIAL_STEPS.length));
    progress.setAttribute("aria-valuenow", String(tutorialStep + 1));
    const progressFill = document.createElement("span");
    progressFill.className = "tutorial-progress-fill";
    progressFill.style.width = ((tutorialStep + 1) / TUTORIAL_STEPS.length * 100) + "%";
    progress.appendChild(progressFill);
    tutorialNode.appendChild(progress);

    const header = document.createElement("div");
    header.className = "tutorial-header";
    const title = document.createElement("strong");
    title.textContent = step.icon + " " + step.title;
    const counter = document.createElement("span");
    counter.className = "tutorial-counter";
    counter.textContent = (tutorialStep + 1) + " / " + TUTORIAL_STEPS.length;
    header.appendChild(title);
    header.appendChild(counter);
    tutorialNode.appendChild(header);

    step.text.forEach((line) => {
        const paragraph = document.createElement("p");
        paragraph.className = "tutorial-text";
        paragraph.textContent = line;
        tutorialNode.appendChild(paragraph);
    });

    window.clearInterval(tutorialWatchTimer);
    let action = step.action;
    const shopping = Boolean(step.firstWeapon) && isTutorialShopping();
    tutorialNode.classList.toggle("is-compact", shopping);
    document.body.classList.toggle("tutorial-shopping", shopping);

    if (step.firstWeapon) {
        grantTutorialStartGold();
        const state = getTutorialWeaponState();
        const list = document.createElement("ul");
        list.className = "tutorial-checklist";
        [
            [state.bought, "Kup broń u kupca" + (player.tutorialGoldGiven ? " (dostajesz " + TUTORIAL_START_GOLD + " złota)" : "")],
            [state.equipped, "Załóż ją"],
            [state.hunting, "Rozpocznij polowanie"]
        ].forEach(([done, label]) => {
            const row = document.createElement("li");
            row.className = done ? "is-done" : "";
            row.textContent = (done ? "✅ " : "⬜ ") + label;
            list.appendChild(row);
        });
        tutorialNode.appendChild(list);
        action = shopping ? null : getTutorialWeaponAction(state);

        /* Karta odświeża się sama po zakupie, założeniu i starcie walki. */
        const shown = getTutorialStateKey();
        tutorialWatchTimer = window.setInterval(() => {
            if (getTutorialStateKey() !== shown) {
                renderTutorial();
            }
        }, 500);
    }

    const actions = document.createElement("div");
    actions.className = "tutorial-actions";

    if (action) {
        const show = document.createElement("button");
        show.type = "button";
        show.className = "tutorial-show";
        show.textContent = "👉 " + action.label;
        show.addEventListener("click", () => {
            try {
                action.run();
            } catch (error) {
                console.error(error);
            }
        });
        actions.appendChild(show);
    }

    const skip = document.createElement("button");
    skip.type = "button";
    skip.className = "tutorial-skip";
    skip.textContent = last ? "" : "Pomiń";
    skip.hidden = last;
    skip.addEventListener("click", () => finishTutorial(true));

    const back = document.createElement("button");
    back.type = "button";
    back.className = "tutorial-back";
    back.textContent = "Wstecz";
    back.disabled = tutorialStep === 0;
    back.addEventListener("click", () => {
        tutorialStep = Math.max(0, tutorialStep - 1);
        renderTutorial();
    });

    const next = document.createElement("button");
    next.type = "button";
    next.className = "tutorial-next";
    next.textContent = last ? "Zakończ" : "Dalej";
    next.addEventListener("click", () => {
        if (last) {
            finishTutorial(true);
        } else {
            tutorialStep += 1;
            renderTutorial();
        }
    });

    actions.appendChild(skip);
    actions.appendChild(back);
    actions.appendChild(next);
    tutorialNode.appendChild(actions);
}

function openTutorial() {
    finishTutorial(false);
    tutorialStep = 0;
    tutorialNode = document.createElement("section");
    tutorialNode.id = "tutorial-card";
    tutorialNode.className = "tutorial-card";
    tutorialNode.setAttribute("role", "dialog");
    tutorialNode.setAttribute("aria-label", "Samouczek");
    document.body.appendChild(tutorialNode);
    renderTutorial();
}

function isFreshCharacter() {
    return (Number(player.level) || 1) <= 1 &&
        !(Number(player.exp) > 0) &&
        !(Number(player.totalKills) > 0) &&
        !(Number(player.stats?.totalKills) > 0);
}

function startTutorialIfNeeded() {
    if (typeof player === "undefined" || !player || player.tutorialDone || isTutorialOpen()) {
        return true;
    }
    if (!isFreshCharacter()) {
        // Stara postać z postępem: samouczek nie pokazuje się sam.
        player.tutorialDone = true;
        return true;
    }
    if (document.querySelector(".game-dialog-overlay")) {
        // Otwarte okno (np. logowanie): spróbujemy ponownie za chwilę.
        return false;
    }
    openTutorial();
    return true;
}

/*
 * Nowe konto online: samouczek uruchamia się automatycznie przy pierwszym
 * zalogowaniu (konto założone przed chwilą), także gdy na urządzeniu jest już
 * jakaś postać. Dla każdego konta tylko raz.
 */
const TUTORIAL_NEW_ACCOUNT_WINDOW_MS = 15 * 60 * 1000;

let pendingTutorialAccount = null;

function tryStartTutorialForAccount(user) {
    if (!user || !user.id) {
        return false;
    }

    const key = "idler_tutorial_account_" + user.id;

    try {
        if (localStorage.getItem(key)) {
            pendingTutorialAccount = null;
            return true;
        }
    } catch (error) {
        // Gdy localStorage jest niedostępny, nie blokujemy uruchomienia samouczka.
    }

    // Nie oznaczamy konta jako obsłużonego, dopóki samouczek faktycznie
    // nie zostanie pokazany. Dzięki temu okno logowania/inny dialog nie
    // powoduje utraty samouczka dla nowego konta.
    if (document.querySelector(".game-dialog-overlay") || isTutorialOpen()) {
        pendingTutorialAccount = user;
        return false;
    }

    openTutorial();
    pendingTutorialAccount = null;

    try {
        localStorage.setItem(key, "1");
    } catch (error) {
        // Samouczek został pokazany; brak localStorage nie powinien go blokować.
    }
    return true;
}

function onTutorialAccountState(state) {
    const user = state && state.status === "signedIn" ? state.user : null;
    const createdAt = user && Date.parse(user.created_at);

    if (!user || !Number.isFinite(createdAt)) {
        return;
    }
    if (Date.now() - createdAt > TUTORIAL_NEW_ACCOUNT_WINDOW_MS) {
        return;
    }

    tryStartTutorialForAccount(user);
}

window.IdlerTutorial = { open: openTutorial, close: () => finishTutorial(true), isOpen: isTutorialOpen };

(function scheduleTutorial() {
    let attempts = 0;
    const timer = window.setInterval(() => {
        attempts += 1;

        // Najpierw ponawiamy start samouczka dla nowego konta. Oczekujący
        // start nie jest kasowany przez aktywne okno dialogowe.
        if (pendingTutorialAccount) {
            tryStartTutorialForAccount(pendingTutorialAccount);
            return;
        }

        if (startTutorialIfNeeded() || attempts >= 120) {
            window.clearInterval(timer);
        }
    }, 2500);

    // Konta ładują się po tym pliku, więc podpinamy się po załadowaniu strony.
    const connectAccounts = () => {
        const accounts = window.IdlerAccounts;

        if (accounts && typeof accounts.subscribe === "function") {
            accounts.subscribe(onTutorialAccountState);
            onTutorialAccountState(accounts.getState?.());
        }
    };

    if (document.readyState === "complete") {
        connectAccounts();
    } else {
        window.addEventListener("load", connectAccounts);
    }
})();
