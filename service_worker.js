/******************************************************************************/
/* CONSTANTES                                                                 */
/******************************************************************************/

// Changer cette version déclenche la création d’un nouveau cache.
const VERSION = "cookly-v27";

const RESSOURCES = [
    "./",
    "./index.html",
    "./aliments.html",
    "./mesrecettes.html",

    // CSS
    "./bootstrap/css/bootstrap.min.css",
    "./style.css",

    // JavaScript
    "./bootstrap/js/bootstrap.bundle.min.js",
    "./js/mealdb.js",
    "./js/aliments.js",
    "./js/mesrecettes.js",
    "./js/pwa.js",

    // Images & Manifest
    "./img/logoecriture.png",
    "./site.webmanifest",
    "./favicon/web-app-manifest-192x192.png",
    "./favicon/web-app-manifest-512x512.png"
];

/******************************************************************************/
/* LISTENERS                                                                  */
/******************************************************************************/

self.addEventListener("install", onInstall);
self.addEventListener("activate", onActivate);
self.addEventListener("fetch", onFetch);

/******************************************************************************/
/* INSTALLATION DU SERVICE WORKER                                             */
/******************************************************************************/

// Prépare le cache dès l’installation pour que les pages principales soient disponibles hors ligne.
function onInstall(event) {
    console.log("Installation de Cookly");

    event.waitUntil(caching());
}

/******************************************************************************/
/* MISE EN CACHE                                                              */
/******************************************************************************/

// Mise en cache des ressources listées plus haut. Une ressource en erreur
// n’empêche pas les autres d’être ajoutées.
async function caching() {
    const CACHE = await caches.open(VERSION);

    for (const ressource of RESSOURCES) {
        try {
            await CACHE.add(new Request(ressource, { cache: "reload" })); console.log("En cache :", ressource);
        } catch (error) {
            console.warn("Ressource ignorée :", ressource, error);
        }
    }
}

/******************************************************************************/
/* ACTIVATION                                                                 */
/******************************************************************************/

// Supprime les anciens caches Cookly pour éviter de garder plusieurs versions.
function onActivate(event) {
    console.log("Activation de Cookly");

    event.waitUntil(
        (async () => {
            const KEYS = await caches.keys();

            await Promise.all(
                KEYS
                    .filter(key => key.startsWith("cookly-") && key !== VERSION)
                    .map(key => caches.delete(key))
            );
        })()
    );
}

/******************************************************************************/
/* FETCH                                                                      */
/******************************************************************************/

// On laisse passer les requêtes non-GET et celles qui partent vers un autre domaine.
function onFetch(event) {
    if (event.request.method !== "GET") return;

    if (new URL(event.request.url).origin !== self.location.origin) {
        return;
    }

    event.respondWith(getResponse(event.request));
}

/******************************************************************************/
/* RÉCUPÉRATION DES RESSOURCES                                                */
/******************************************************************************/

// Stratégie cache-first : le cache est prioritaire, puis le réseau prend le relais.
// Les réponses réseau valides sont ajoutées au cache pour les prochaines visites.
async function getResponse(request) {
    const CACHE = await caches.open(VERSION);
    const RESPONSE = await CACHE.match(request);

    if (RESPONSE) {
        return RESPONSE;
    }

    try {
        const NETWORK_RESPONSE = await fetch(request);

        if (NETWORK_RESPONSE.ok) {
            await CACHE.put(request, NETWORK_RESPONSE.clone());
        }

        return NETWORK_RESPONSE;
    } catch (error) {
        console.log("Connexion indisponible");

        if (request.mode === "navigate") {
            const PAGE = await CACHE.match("./index.html");
            if (PAGE) return PAGE;
        }

        return new Response("Vous êtes hors ligne.", {
            status: 503,
            headers: {
                "Content-Type": "text/plain; charset=utf-8"
            }
        });
    }
}