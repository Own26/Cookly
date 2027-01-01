// Les favoris viennent de la page Découvrir ; les créations ont leur propre clé.
const CLE_FAVORIS = "gardeManger";
const CLE_PERSO = "cooklyRecettesPerso";

const FAVORIS = document.getElementById("favoris");
const CREATION = document.getElementById("creation");
const ONGLET_FAVORIS = document.getElementById("ongletFavoris");
const ONGLET_CREER = document.getElementById("ongletCreer");
const LISTE_FAVORIS = document.getElementById("listeFavoris");
const LISTE_PERSO = document.getElementById("listePerso");

const FORMULAIRE = document.getElementById("form");
const MESSAGE = document.getElementById("message");
const DETAIL = document.getElementById("detail");

const VIDEO = document.getElementById("video");
const CANVAS = document.getElementById("canvas");
const APERCU = document.getElementById("apercu");
const BOUTON_OUVRIR = document.getElementById("ouvrir");
const BOUTON_PHOTO = document.getElementById("photo");
const BOUTON_STOP = document.getElementById("stop");

let flux = null;
let image = "";

const modaleRecette = new bootstrap.Modal(document.getElementById("fenetre"));

/* Onglets */

function changerOnglet(creer) {
    FAVORIS.hidden = creer;
    CREATION.hidden = !creer;
    ONGLET_CREER.classList.toggle("actif", creer);
    ONGLET_FAVORIS.classList.toggle("actif", !creer);
}

ONGLET_FAVORIS.addEventListener("click", function () {
    changerOnglet(false);
});

ONGLET_CREER.addEventListener("click", function () {
    changerOnglet(true);
});


/* Affichage */

// Lecture sécurisée : si le contenu stocké est invalide, on repart sur une liste vide.
function lire(cle) {
    try {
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

function retirer(cle, index) {
    const recettes = lire(cle);
    recettes.splice(index, 1);
    localStorage.setItem(cle, JSON.stringify(recettes));
}

function ajouterColonne(liste, contenu) {
    const colonne = document.createElement("div");
    colonne.className = "col-12 col-sm-6 col-lg-4";
    colonne.innerHTML = contenu;
    liste.appendChild(colonne);
}

// Les cartes sont reconstruites à partir des données enregistrées.
function afficherFavoris() {
    const recettes = lire(CLE_FAVORIS);

    LISTE_FAVORIS.innerHTML = "";
    document.getElementById("videFavoris").hidden = recettes.length > 0;

    for (let i = 0; i < recettes.length; i++) {
        const recette = recettes[i];
        let categorie = "Catégorie";
        if (recette.strCategory) {
            categorie = recette.strCategory;
        }

        const html =
            '<article class="card h-100 shadow-sm border-0 rounded-4 overflow-hidden carte" data-voir="' + i + '" style="cursor: pointer;">' +
            '    <img src="' + recette.strMealThumb + '" class="card-img-top object-fit-cover" style="height: 190px;" alt="Photo de la recette">' +
            '    <div class="card-body d-flex flex-column">' +
            '        <h3 class="card-title h5 fw-bold" style="color: #315b43;">' + recette.strMeal + "</h3>" +
            '        <div class="mb-3">' +
            '            <span class="badge text-bg-light border">' + categorie + "</span>" +
            "        </div>" +
            '        <button class="btn btn-outline-danger btn-sm mt-auto" data-retirer="' + i + '">' +
            "            Retirer des favoris" +
            "        </button>" +
            "    </div>" +
            "</article>";

        ajouterColonne(LISTE_FAVORIS, html);
    }
}

function afficherPerso() {
    const recettes = lire(CLE_PERSO);

    LISTE_PERSO.innerHTML = "";
    document.getElementById("videPerso").hidden = recettes.length > 0;

    for (let i = 0; i < recettes.length; i++) {
        const recette = recettes[i];
        let photo = "";
        if (recette.photo) {
            photo = '<img class="card-img-top object-fit-cover" style="height: 220px;" src="' + recette.photo + '" alt="Photo de ' + recette.nom + '">';
        }

        const html =
            '<article class="card h-100 shadow-sm border-0 rounded-4 overflow-hidden fiche">' +
            photo +
            '    <div class="card-body d-flex flex-column">' +
            '        <h3 class="card-title h5 fw-bold" style="color: #315b43;">' + recette.nom + "</h3>" +
            '        <h5 class="h6 fw-bold mt-2">Ingrédients</h5>' +
            '        <p class="card-text small">' + recette.ingredients + "</p>" +
            '        <h5 class="h6 fw-bold">Préparation</h5>' +
            '        <p class="card-text small">' + recette.instructions + "</p>" +
            '        <button class="btn btn-outline-danger btn-sm mt-auto" data-supprimer="' + i + '">' +
            "            Supprimer" +
            "        </button>" +
            "    </div>" +
            "</article>";

        ajouterColonne(LISTE_PERSO, html);
    }
}

function ouvrirRecette(recette) {
    let ingredients = "";

    for (let i = 1; i <= 20; i++) {
        const nom = recette["strIngredient" + i];
        const quantite = recette["strMeasure" + i];

        if (nom && nom.trim() !== "") {
            let mesure = "";
            if (quantite) {
                mesure = quantite.trim();
            }
            ingredients = ingredients + "<li>" + mesure + " " + nom + "</li>";
        }
    }

    let categorie = "Catégorie non précisée";
    if (recette.strCategory) {
        categorie = recette.strCategory;
    }

    let origine = "Origine non précisée";
    if (recette.strArea) {
        origine = recette.strArea;
    }

    let instructions = "Aucune instruction disponible.";
    if (recette.strInstructions) {
        instructions = recette.strInstructions;
    }

    DETAIL.innerHTML =
        "<h2>" + recette.strMeal + "</h2>" +
        '<img class="grande-image" src="' + recette.strMealThumb + '" alt="Image recette">' +
        '<div class="badges">' +
        '    <span class="badge-info">' + categorie + "</span>" +
        '    <span class="badge-info">' + origine + "</span>" +
        "</div>" +
        "<h3>Ingrédients</h3>" +
        '<ul class="liste-ingredients">' + ingredients + "</ul>" +
        "<h3>Instructions</h3>" +
        '<p class="instructions">' + instructions + "</p>" +
        '<div class="mt-3">' +
        '    <button class="partager btn btn-outline-secondary rounded-pill px-4" type="button">Partager</button>' +
        "</div>";

    DETAIL.querySelector(".partager").addEventListener("click", function () {
        partagerRecette(recette.strMeal, "Découvre la recette : " + recette.strMeal);
    });

    modaleRecette.show();
}


/* Caméra : aperçu vidéo, capture sur canvas puis sauvegarde de l'image */

// Demande l'accès à la caméra arrière via l'API MediaDevices.
async function ouvrirCamera() {
    try {
        flux = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "environment" }
        });

        VIDEO.srcObject = flux;
        VIDEO.hidden = false;

        BOUTON_PHOTO.disabled = false;
        BOUTON_STOP.disabled = false;
        BOUTON_OUVRIR.disabled = true;
    } catch (erreur) {
        alert("Impossible d'ouvrir la caméra : " + erreur.message);
    }
}

// Le canvas sert à redimensionner la photo avant de la convertir en JPEG.
// La qualité est réduite pour limiter la place prise dans le localStorage.
function prendrePhoto() {
    let largeur = VIDEO.videoWidth;
    let hauteur = VIDEO.videoHeight;

    if (largeur > 900) {
        hauteur = hauteur * (900 / largeur);
        largeur = 900;
    }

    CANVAS.width = largeur;
    CANVAS.height = hauteur;
    CANVAS.getContext("2d").drawImage(VIDEO, 0, 0, largeur, hauteur);

    image = CANVAS.toDataURL("image/jpeg", 0.75);
    APERCU.src = image;
    APERCU.hidden = false;

    fermerCamera();
}

// Arrête toutes les pistes vidéo pour libérer réellement la caméra.
function fermerCamera() {
    if (flux) {
        const pistes = flux.getTracks();
        for (let i = 0; i < pistes.length; i++) {
            pistes[i].stop();
        }
        flux = null;
    }

    VIDEO.srcObject = null;
    VIDEO.hidden = true;

    BOUTON_PHOTO.disabled = true;
    BOUTON_STOP.disabled = true;
    BOUTON_OUVRIR.disabled = false;
}

BOUTON_OUVRIR.addEventListener("click", ouvrirCamera);
BOUTON_PHOTO.addEventListener("click", prendrePhoto);
BOUTON_STOP.addEventListener("click", fermerCamera);


/* Nouvelle recette : formulaire et sauvegarde des données personnelles */

FORMULAIRE.addEventListener("submit", function (evenement) {
    evenement.preventDefault();

    const recettes = lire(CLE_PERSO);

    recettes.push({
        nom: document.getElementById("nom").value.trim(),
        ingredients: document.getElementById("ingredients").value.trim(),
        instructions: document.getElementById("etapes").value.trim(),
        photo: image
    });

    try {
        localStorage.setItem(CLE_PERSO, JSON.stringify(recettes));

        FORMULAIRE.reset();
        image = "";
        APERCU.hidden = true;
        APERCU.src = "";
        MESSAGE.textContent = "Ta recette a bien été enregistrée !";

        afficherPerso();
    } catch (erreur) {
        console.error("Erreur de sauvegarde :", erreur);
        MESSAGE.textContent = "Impossible d'enregistrer la recette. Essaie avec une photo plus légère.";
    }
});


/* Clics sur les cartes : délégation pour gérer aussi les cartes recréées */

// Remplace closest() et dataset par une boucle while et getAttribute() (R308).
function trouverElementAvecAttribut(cible, attribut) {
    let element = cible;
    while (element && element !== document) {
        if (element.hasAttribute && element.hasAttribute(attribut)) {
            return element;
        }
        element = element.parentElement;
    }
    return null;
}

document.addEventListener("click", function (evenement) {
    const boutonRetirer = trouverElementAvecAttribut(evenement.target, "data-retirer");
    if (boutonRetirer) {
        retirer(CLE_FAVORIS, parseInt(boutonRetirer.getAttribute("data-retirer"), 10));
        afficherFavoris();
        return;
    }

    const fiche = trouverElementAvecAttribut(evenement.target, "data-voir");
    if (fiche) {
        const index = parseInt(fiche.getAttribute("data-voir"), 10);
        ouvrirRecette(lire(CLE_FAVORIS)[index]);
        return;
    }

    const boutonSupprimer = trouverElementAvecAttribut(evenement.target, "data-supprimer");
    if (boutonSupprimer) {
        retirer(CLE_PERSO, parseInt(boutonSupprimer.getAttribute("data-supprimer"), 10));
        afficherPerso();
    }
});


afficherFavoris();
afficherPerso();
