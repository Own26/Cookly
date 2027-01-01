/******************************************************************************/
/* ÉLÉMENTS HTML                                                              */
/******************************************************************************/

const INSTALL_MODAL_EL = document.getElementById("installModal");
const INSTALL_BUTTON = document.getElementById("confirmInstall");
const DECLINE_BUTTON = document.getElementById("declineInstall");
const RELOAD_BUTTON = document.getElementById("reload_button");

// Initialisation de la modale Bootstrap si l'élément existe sur la page courante.
// (Remplace l'opérateur ternaire ? : par un bloc if vu en R308).
let modaleInstall = null;
if (INSTALL_MODAL_EL) {
    modaleInstall = new bootstrap.Modal(INSTALL_MODAL_EL);
}

// Événement conservé jusqu'au clic de l'utilisateur sur le bouton d'installation.
let beforeInstallPromptEvent = null;

const REFUS_INSTALL_KEY = "cookly-install-refused";

/******************************************************************************/
/* INITIALISATION                                                             */
/******************************************************************************/

main();

// Branche les actions de la fenêtre d'installation et détecte le mode de lancement.
function main() {
    console.debug("main()");

    if (INSTALL_BUTTON) {
        INSTALL_BUTTON.addEventListener("click", installPwa);
    }

    if (DECLINE_BUTTON) {
        DECLINE_BUTTON.addEventListener("click", onDeclineInstall);
    }

    if (INSTALL_MODAL_EL) {
        INSTALL_MODAL_EL.addEventListener("hidden.bs.modal", onDeclineInstall);
    }

    if (RELOAD_BUTTON) {
        RELOAD_BUTTON.addEventListener("click", reloadPwa);
    }

    // || signifie "OU" : on distingue le mode App (PWA) du mode Navigateur (méthode R309).
    if (window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true) {
        console.log("Running as PWA");
        registerServiceWorker();
    } else {
        console.log("Running as Web page");
        window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
        window.addEventListener("appinstalled", onAppInstalled);
    }
}

// Mémorise dans sessionStorage que l'utilisateur a fermé ou refusé la modale.
function onDeclineInstall() {
    sessionStorage.setItem(REFUS_INSTALL_KEY, "true");
}

/******************************************************************************/
/* INSTALL PWA                                                                */
/******************************************************************************/

// Le navigateur fournit cet événement quand l'installation est possible.
// On le met de côté pour déclencher la demande depuis notre propre bouton.
function onBeforeInstallPrompt(event) {
    console.debug("onBeforeInstallPrompt()");

    event.preventDefault();
    beforeInstallPromptEvent = event;

    if (sessionStorage.getItem(REFUS_INSTALL_KEY)) {
        return;
    }

    if (modaleInstall) {
        modaleInstall.show();
    }
}

// Affiche la demande native d'installation et traite le choix de l'utilisateur.
async function installPwa() {
    console.debug("installPwa()");

    // ! inverse la valeur booléenne : si l'événement n'existe pas, on arrête la fonction.
    if (!beforeInstallPromptEvent) {
        return;
    }

    try {
        const RESULT = await beforeInstallPromptEvent.prompt();

        switch (RESULT.outcome) {
            case "accepted":
                console.log("PWA Install accepted");
                sessionStorage.removeItem(REFUS_INSTALL_KEY);
                break;
            case "dismissed":
                console.log("PWA Install dismissed");
                break;
        }
    } finally {
        beforeInstallPromptEvent = null;
        if (modaleInstall) {
            modaleInstall.hide();
        }
    }
}

function onAppInstalled() {
    console.debug("onAppInstalled()");

    beforeInstallPromptEvent = null;
    sessionStorage.removeItem(REFUS_INSTALL_KEY);

    if (modaleInstall) {
        modaleInstall.hide();
    }

    registerServiceWorker();
}

/******************************************************************************/
/* REGISTER SERVICE WORKER                                                    */
/******************************************************************************/

// Enregistrement du Service Worker, nécessaire au fonctionnement hors ligne.
async function registerServiceWorker() {
    console.debug("registerServiceWorker()");

    if ("serviceWorker" in navigator) {
        console.log("Register Service Worker…");

        try {
            const REGISTRATION = await navigator.serviceWorker.register("./service_worker.js");
            REGISTRATION.onupdatefound = onUpdateFound;

            console.log("Service Worker registration successful with scope:", REGISTRATION.scope);
        } catch (error) {
            console.error("Service Worker registration failed:", error);
        }
    } else {
        console.warn("Service Worker not supported…");
    }
}

/******************************************************************************/
/* UPDATE SERVICE WORKER                                                      */
/******************************************************************************/

function onUpdateFound(event) {
    console.debug("onUpdateFound()");

    const REGISTRATION = event.target;
    const SERVICE_WORKER = REGISTRATION.installing;
    if (SERVICE_WORKER) {
        SERVICE_WORKER.addEventListener("statechange", onStateChange);
    }
}

// Si une nouvelle version est installée et qu'une ancienne contrôle la page,
// on affiche le bouton qui permet de recharger sur la nouvelle version.
function onStateChange(event) {
    const SERVICE_WORKER = event.target;

    console.debug("onStateChange", SERVICE_WORKER.state);

    if (SERVICE_WORKER.state == "installed" && navigator.serviceWorker.controller) {
        console.log("PWA Updated");
        if (RELOAD_BUTTON) {
            RELOAD_BUTTON.classList.remove("d-none");
            RELOAD_BUTTON.disabled = false;
        }
    }
}

function reloadPwa() {
    console.debug("reloadPwa()");

    window.location.reload();
}

/******************************************************************************/
/* PARTAGER                                                                   */
/******************************************************************************/

// Utilise l'API Web Share du téléphone, avec copie du lien en solution de repli.
async function partagerRecette(titre, texte, url) {
    // Valeur par défaut si le paramètre url n'est pas fourni à l'appel.
    if (!url) {
        url = window.location.href;
    }

    if (navigator.share) {
        try {
            // Les accolades {} créent un objet avec ses propriétés (clé: valeur).
            await navigator.share({
                title: titre,
                text: texte,
                url: url
            });
        } catch (err) {
            console.log("Partage annulé", err);
        }
    } else if (navigator.clipboard) {
        // Concaténation classique avec + (remplace le template string).
        await navigator.clipboard.writeText(titre + " — " + texte + "\n" + url);
        alert("Lien de la recette copié dans le presse-papiers !");
    }
}
