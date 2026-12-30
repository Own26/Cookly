/******************************************************************************/
/* ÉLÉMENTS HTML                                                              */
/******************************************************************************/

const INSTALL_MODAL_EL = document.getElementById("installModal");
const INSTALL_BUTTON = document.getElementById("confirmInstall");
const DECLINE_BUTTON = document.getElementById("declineInstall");
const RELOAD_BUTTON = document.getElementById("reload_button");

const modaleInstall = INSTALL_MODAL_EL
    ? new bootstrap.Modal(INSTALL_MODAL_EL)
    : null;

let beforeInstallPromptEvent = null;

const REFUS_INSTALL_KEY = "cookly-install-refused";

/******************************************************************************/
/* VÉRIFICATION INSTALLATION                                                  */
/******************************************************************************/

function isAppInstalled() {
    return (
        window.matchMedia("(display-mode: standalone)").matches ||
        window.navigator.standalone === true
    );
}

/******************************************************************************/
/* INITIALISATION                                                             */
/******************************************************************************/

function main() {
    console.log("Initialisation PWA Cookly");

    registerServiceWorker();

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    if (INSTALL_BUTTON) {
        INSTALL_BUTTON.addEventListener("click", installPwa);
    }

    if (DECLINE_BUTTON) {
        DECLINE_BUTTON.addEventListener("click", function () {
            sessionStorage.setItem(REFUS_INSTALL_KEY, "true");
        });
    }

    if (INSTALL_MODAL_EL) {
        INSTALL_MODAL_EL.addEventListener("hidden.bs.modal", function () {
            sessionStorage.setItem(REFUS_INSTALL_KEY, "true");
        });
    }

    if (RELOAD_BUTTON) {
        RELOAD_BUTTON.addEventListener("click", reloadPwa);
    }

    if (isAppInstalled()) {
        console.log("Cookly est déjà installée.");
    }
}

/******************************************************************************/
/* ÉVÉNEMENT INSTALLATION CHROME                                              */
/******************************************************************************/

function onBeforeInstallPrompt(event) {
    console.log("Cookly est installable !");

    event.preventDefault();
    beforeInstallPromptEvent = event;

    if (isAppInstalled()) return;
    if (sessionStorage.getItem(REFUS_INSTALL_KEY)) return;

    if (modaleInstall) {
        modaleInstall.show();
    }
}

/******************************************************************************/
/* INSTALLATION APPLICATION                                                   */
/******************************************************************************/

async function installPwa() {
    if (!beforeInstallPromptEvent) {
        console.warn("Événement d'installation indisponible.");
        return;
    }

    try {
        await beforeInstallPromptEvent.prompt();
        const choice = await beforeInstallPromptEvent.userChoice;

        console.log("Résultat installation :", choice.outcome);

        if (choice.outcome === "accepted") {
            sessionStorage.removeItem(REFUS_INSTALL_KEY);
        }
    } catch (error) {
        console.error("Erreur installation :", error);
    } finally {
        beforeInstallPromptEvent = null;
        if (modaleInstall) {
            modaleInstall.hide();
        }
    }
}

/******************************************************************************/
/* APPLICATION INSTALLÉE                                                      */
/******************************************************************************/

function onAppInstalled() {
    console.log("Cookly a été installée !");
    beforeInstallPromptEvent = null;
    sessionStorage.removeItem(REFUS_INSTALL_KEY);

    if (modaleInstall) {
        modaleInstall.hide();
    }
}

/******************************************************************************/
/* ENREGISTREMENT SERVICE WORKER                                              */
/******************************************************************************/

async function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) {
        console.warn("Service Worker non supporté.");
        return;
    }

    try {
        const REGISTRATION = await navigator.serviceWorker.register("./service_worker.js");

        // Vérifie si un nouveau SW est déjà en attente (cas de ton #3394)
        if (REGISTRATION.waiting && navigator.serviceWorker.controller) {
            afficherBoutonMaj();
        }

        REGISTRATION.onupdatefound = onUpdateFound;
        await REGISTRATION.update();
        console.log("Service Worker enregistré :", REGISTRATION.scope);
    } catch (error) {
        console.error("Erreur d'enregistrement du Service Worker :", error);
    }
}

/******************************************************************************/
/* MISE À JOUR SERVICE WORKER                                                 */
/******************************************************************************/

function afficherBoutonMaj() {
    console.log("PWA Updated");
    if (RELOAD_BUTTON) {
        RELOAD_BUTTON.classList.remove("d-none");
        RELOAD_BUTTON.disabled = false;
    }
}

function onUpdateFound(event) {
    console.debug("onUpdateFound()");

    const REGISTRATION = event.target;
    const SERVICE_WORKER = REGISTRATION.installing;
    if (SERVICE_WORKER) {
        SERVICE_WORKER.addEventListener("statechange", onStateChange);
    }
}

function onStateChange(event) {
    const SERVICE_WORKER = event.target;

    console.debug("onStateChange", SERVICE_WORKER.state);

    if (SERVICE_WORKER.state === "installed" && navigator.serviceWorker.controller) {
        afficherBoutonMaj();
    }
}

/******************************************************************************/
/* PARTAGER                                                                   */
/******************************************************************************/

async function partagerRecette(titre, texte, url = window.location.href) {
    if (navigator.share) {
        try {
            await navigator.share({
                title: titre,
                text: texte,
                url: url
            });
        } catch (err) {
            // L'utilisateur a simplement annulé le partage
            console.log("Partage annulé", err);
        }
    } else if (navigator.clipboard) {
        // Fallback PC : copie dans le presse-papiers
        await navigator.clipboard.writeText(`${titre} — ${texte}\n${url}`);
        alert("Lien de la recette copié dans le presse-papiers !");
    }
}

/******************************************************************************/
/* LANCEMENT                                                                  */
/******************************************************************************/

main();