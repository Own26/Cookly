// Données du garde-manger : la liste est conservée dans le navigateur (localStorage).
const CLE_ALIMENTS = "cooklyAliments";
const RAYON = 5000;

const FORMULAIRE = document.getElementById("formAliment");
const CHAMP_NOM = document.getElementById("nom");
const CHAMP_QUANTITE = document.getElementById("quantite");
const LISTE_ALIMENTS = document.getElementById("listeAliments");
const VIDE_ALIMENTS = document.getElementById("videAliments");

const BOUTON_LOCALISER = document.getElementById("localiser");
const STATUT = document.getElementById("statut");
const LISTE_MAGASINS = document.getElementById("listeMagasins");


/* Garde-manger : lecture, sauvegarde et mise à jour de la liste */

function lire(cle) {
    try {
        // JSON.parse transforme la chaîne stockée en tableau d'objets JavaScript.
        const donnees = JSON.parse(localStorage.getItem(cle));
        if (donnees) {
            return donnees;
        }
        return [];
    } catch (erreur) {
        console.error("Erreur de lecture :", erreur);
        return [];
    }
}

function sauvegarder(aliments) {
    // JSON.stringify convertit le tableau en chaîne de caractères pour localStorage.
    localStorage.setItem(CLE_ALIMENTS, JSON.stringify(aliments));
}

function afficherAliments() {
    const aliments = lire(CLE_ALIMENTS);

    LISTE_ALIMENTS.innerHTML = "";
    VIDE_ALIMENTS.hidden = aliments.length > 0;

    // Boucle for classique (R308) à la place de forEach().
    for (let i = 0; i < aliments.length; i++) {
        const aliment = aliments[i];

        const li = document.createElement("li");
        li.className = "ligne-aliment";

        const texte = document.createElement("span");
        if (aliment.quantite) {
            texte.textContent = aliment.nom + " — " + aliment.quantite;
        } else {
            texte.textContent = aliment.nom;
        }

        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.className = "btn btn-outline-danger btn-sm";
        bouton.textContent = "Supprimer";
        // setAttribute / getAttribute (R308) remplace dataset.
        bouton.setAttribute("data-supprimer", i);

        li.appendChild(texte);
        li.appendChild(bouton);
        LISTE_ALIMENTS.appendChild(li);
    }
}

FORMULAIRE.addEventListener("submit", function (evenement) {
    evenement.preventDefault();

    const nom = CHAMP_NOM.value.trim();
    if (!nom) {
        return;
    }

    const aliments = lire(CLE_ALIMENTS);
    aliments.push({
        nom: nom,
        quantite: CHAMP_QUANTITE.value.trim()
    });

    sauvegarder(aliments);
    FORMULAIRE.reset();
    afficherAliments();
});

// Délégation d'événement : boucle while sur parentElement à la place de closest().
LISTE_ALIMENTS.addEventListener("click", function (evenement) {
    let element = evenement.target;

    while (element && element !== LISTE_ALIMENTS) {
        if (element.hasAttribute && element.hasAttribute("data-supprimer")) {
            const index = parseInt(element.getAttribute("data-supprimer"), 10);
            const aliments = lire(CLE_ALIMENTS);
            aliments.splice(index, 1);

            sauvegarder(aliments);
            afficherAliments();
            return;
        }
        element = element.parentElement;
    }
});


/* GPS, magasins et carte Leaflet */
// La carte est gardée en mémoire pour éviter de la recréer à chaque recherche.

let carteLeaflet = null;
let calqueMarqueurs = null;

function afficherStatut(message, type) {
    STATUT.textContent = message;
    if (type) {
        STATUT.className = "statut " + type;
    } else {
        STATUT.className = "statut";
    }
}

function afficherCarte(lat, lon, magasins) {
    const divCarte = document.getElementById("carteMagasins");
    if (!divCarte || typeof L === "undefined") {
        return;
    }

    divCarte.style.display = "block";

    // Initialisation de la carte Leaflet si elle n'existe pas encore (TP3 R308).
    if (!carteLeaflet) {
        carteLeaflet = L.map("carteMagasins").setView([lat, lon], 13);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap"
        }).addTo(carteLeaflet);

        calqueMarqueurs = L.layerGroup().addTo(carteLeaflet);
    } else {
        carteLeaflet.setView([lat, lon], 13);
        calqueMarqueurs.clearLayers();
    }

    // Marqueur de la position de l'utilisateur
    L.marker([lat, lon])
        .addTo(calqueMarqueurs)
        .bindPopup("<strong>Vous êtes ici</strong>")
        .openPopup();

    // Marqueurs des magasins trouvés
    for (let i = 0; i < magasins.length; i++) {
        const magasin = magasins[i];
        if (magasin.lat && magasin.lon) {
            const popupHtml = "<strong>" + magasin.nom + "</strong><br>" + magasin.adresse;
            L.marker([magasin.lat, magasin.lon])
                .addTo(calqueMarqueurs)
                .bindPopup(popupHtml);
        }
    }

    // Corrige l'affichage si la div était masquée
    setTimeout(function () {
        carteLeaflet.invalidateSize();
    }, 200);
}

function afficherMagasins(magasins) {
    LISTE_MAGASINS.innerHTML = "";

    if (magasins.length === 0) {
        afficherStatut("Aucun magasin trouvé dans un rayon de 5 km.", "erreur");
        return;
    }

    for (let i = 0; i < magasins.length; i++) {
        const magasin = magasins[i];
        const colonne = document.createElement("div");
        colonne.className = "col-12 col-md-6";

        let adresseHtml = "";
        if (magasin.adresse) {
            adresseHtml = '<p class="card-text small mb-0"><strong>Adresse :</strong> ' + magasin.adresse + "</p>";
        }

        colonne.innerHTML =
            '<article class="card h-100 border rounded-3" style="background-color: #fbfaf6;">' +
            '    <div class="card-body">' +
            '        <h3 class="card-title h6 fw-bold mb-1" style="color: #315b43;">' + magasin.nom + "</h3>" +
            '        <p class="card-text small mb-1"><strong>Type :</strong> ' + magasin.type + "</p>" +
            adresseHtml +
            "    </div>" +
            "</article>";

        LISTE_MAGASINS.appendChild(colonne);
    }
}

// Overpass interroge les données OpenStreetMap dans le rayon défini plus haut.
async function chercherMagasins(lat, lon) {
    if (!navigator.onLine) {
        afficherStatut("Tu es hors ligne : impossible de rechercher les magasins.", "erreur");
        return;
    }

    afficherStatut("Recherche des magasins autour de ta position...");

    const requete =
        "[out:json][timeout:15];" +
        'nwr(around:' + RAYON + "," + lat + "," + lon + ')["shop"="supermarket"];' +
        "out center;";

    try {
        const url = "https://overpass-api.de/api/interpreter?data=" + encodeURIComponent(requete);
        const reponse = await fetch(url);

        if (!reponse.ok) {
            throw new Error("Erreur HTTP : " + reponse.status);
        }

        const donnees = await reponse.json();
        let elements = donnees.elements;
        if (!elements) {
            elements = [];
        }

        // Boucle for + if + push() à la place de map(), filter() et slice(0, 5).
        const magasins = [];

        for (let i = 0; i < elements.length; i++) {
            const el = elements[i];
            let tags = el.tags;
            if (!tags) {
                tags = {};
            }

            let rue = "";
            if (tags["addr:housenumber"]) {
                rue = tags["addr:housenumber"];
            }
            if (tags["addr:street"]) {
                if (rue !== "") {
                    rue = rue + " ";
                }
                rue = rue + tags["addr:street"];
            }

            let adresse = rue;
            if (tags["addr:city"]) {
                if (adresse !== "") {
                    adresse = adresse + ", ";
                }
                adresse = adresse + tags["addr:city"];
            }

            if (adresse !== "") {
                let nomMagasin = "Supermarché";
                if (tags.name) {
                    nomMagasin = tags.name;
                }

                let latitude = null;
                if (el.lat) {
                    latitude = el.lat;
                } else if (el.center) {
                    latitude = el.center.lat;
                }

                let longitude = null;
                if (el.lon) {
                    longitude = el.lon;
                } else if (el.center) {
                    longitude = el.center.lon;
                }

                magasins.push({
                    nom: nomMagasin,
                    type: "Supermarché",
                    adresse: adresse,
                    lat: latitude,
                    lon: longitude
                });

                // On limite à 5 magasins (équivalent de slice(0, 5)).
                if (magasins.length >= 5) {
                    break;
                }
            }
        }

        afficherStatut(magasins.length + " magasin(s) trouvé(s) près de toi.", "ok");
        afficherCarte(lat, lon, magasins);
        afficherMagasins(magasins);
    } catch (erreur) {
        console.error("Erreur API :", erreur);
        afficherStatut("Impossible de charger les magasins pour le moment.", "erreur");
    }
}

// Récupère la position GPS via l'API Geolocation, puis lance la recherche des supermarchés.
function localiser() {
    if (!("geolocation" in navigator)) {
        afficherStatut("La géolocalisation n'est pas disponible sur ce navigateur.", "erreur");
        return;
    }

    BOUTON_LOCALISER.disabled = true;
    LISTE_MAGASINS.innerHTML = "";
    afficherStatut("Récupération de ta position GPS...");

    navigator.geolocation.getCurrentPosition(
        async function (position) {
            await chercherMagasins(position.coords.latitude, position.coords.longitude);
            BOUTON_LOCALISER.disabled = false;
        },
        function (erreur) {
            let message = "Impossible de récupérer ta position.";

            if (erreur.code === erreur.PERMISSION_DENIED) {
                message = "Accès au GPS refusé. Autorise la localisation dans le navigateur.";
            } else if (erreur.code === erreur.POSITION_UNAVAILABLE) {
                message = "Position indisponible pour le moment.";
            } else if (erreur.code === erreur.TIMEOUT) {
                message = "La demande de localisation a expiré.";
            }

            afficherStatut(message, "erreur");
            BOUTON_LOCALISER.disabled = false;
        },
        { enableHighAccuracy: true, timeout: 10000 }
    );
}

BOUTON_LOCALISER.addEventListener("click", localiser);

afficherAliments();
