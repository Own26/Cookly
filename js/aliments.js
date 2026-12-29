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


/* Garde-manger */

function lire(cle) {
    try {
        return JSON.parse(localStorage.getItem(cle)) || [];
    } catch (erreur) {
        console.error("Erreur de lecture :", erreur);
        return [];
    }
}

function sauvegarder(aliments) {
    localStorage.setItem(CLE_ALIMENTS, JSON.stringify(aliments));
}

function afficherAliments() {
    const aliments = lire(CLE_ALIMENTS);

    LISTE_ALIMENTS.innerHTML = "";
    VIDE_ALIMENTS.hidden = aliments.length > 0;

    aliments.forEach(function (aliment, index) {
        const li = document.createElement("li");
        li.className = "ligne-aliment";

        const texte = document.createElement("span");
        texte.textContent = aliment.quantite
            ? aliment.nom + " — " + aliment.quantite
            : aliment.nom;

        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.className = "btn btn-outline-danger btn-sm";
        bouton.textContent = "Supprimer";
        bouton.dataset.supprimer = index;

        li.appendChild(texte);
        li.appendChild(bouton);
        LISTE_ALIMENTS.appendChild(li);
    });
}

FORMULAIRE.addEventListener("submit", function (evenement) {
    evenement.preventDefault();

    const nom = CHAMP_NOM.value.trim();
    if (!nom) return;

    const aliments = lire(CLE_ALIMENTS);
    aliments.push({ nom: nom, quantite: CHAMP_QUANTITE.value.trim() });

    sauvegarder(aliments);
    FORMULAIRE.reset();
    afficherAliments();
});

LISTE_ALIMENTS.addEventListener("click", function (evenement) {
    const bouton = evenement.target.closest("[data-supprimer]");
    if (!bouton) return;

    const aliments = lire(CLE_ALIMENTS);
    aliments.splice(Number(bouton.dataset.supprimer), 1);

    sauvegarder(aliments);
    afficherAliments();
});


/* GPS et magasins */

function afficherStatut(message, type) {
    STATUT.textContent = message;
    STATUT.className = "statut" + (type ? " " + type : "");
}

function afficherMagasins(magasins) {
    LISTE_MAGASINS.innerHTML = "";

    if (magasins.length === 0) {
        afficherStatut("Aucun magasin trouvé dans un rayon de 5 km.", "erreur");
        return;
    }

    magasins.forEach(function (magasin) {
        const colonne = document.createElement("div");
        colonne.className = "col-12 col-md-6";

        const adresseHtml = magasin.adresse
            ? `<p class="card-text small mb-0"><strong>Adresse :</strong> ${magasin.adresse}</p>`
            : "";

        colonne.innerHTML = `
            <article class="card h-100 border rounded-3" style="background-color: #fbfaf6;">
                <div class="card-body">
                    <h3 class="card-title h6 fw-bold mb-1" style="color: #315b43;">${magasin.nom}</h3>
                    <p class="card-text small mb-1"><strong>Type :</strong> ${magasin.type}</p>
                    ${adresseHtml}
                </div>
            </article>
        `;

        LISTE_MAGASINS.appendChild(colonne);
    });
}

async function chercherMagasins(lat, lon) {
    if (!navigator.onLine) {
        afficherStatut("Tu es hors ligne : impossible de rechercher les magasins.", "erreur");
        return;
    }

    afficherStatut("Recherche des magasins autour de ta position...");

    const requete = `
        [out:json][timeout:15];
        nwr(around:${RAYON},${lat},${lon})["shop"="supermarket"];
        out center;
    `;

    try {
        const url = "https://overpass-api.de/api/interpreter?data=" + encodeURIComponent(requete);
        const reponse = await fetch(url);

        if (!reponse.ok) {
            throw new Error("Erreur HTTP : " + reponse.status);
        }

        const donnees = await reponse.json();
        const elements = donnees.elements || [];

        const magasins = elements
            .map(function (el) {
                const tags = el.tags || {};

                const rue = [tags["addr:housenumber"], tags["addr:street"]]
                    .filter(Boolean)
                    .join(" ");
                const adresse = [rue, tags["addr:city"]]
                    .filter(Boolean)
                    .join(", ");

                return {
                    nom: tags.name || "Supermarché",
                    type: "Supermarché",
                    adresse: adresse
                };
            })
            .filter(function (magasin) {
                return magasin.adresse !== "";
            })
            .slice(0, 5);

        afficherStatut(magasins.length + " magasin(s) trouvé(s) près de toi.", "ok");
        afficherMagasins(magasins);
    } catch (erreur) {
        console.error("Erreur API :", erreur);
        afficherStatut("Impossible de charger les magasins pour le moment.", "erreur");
    }
}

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