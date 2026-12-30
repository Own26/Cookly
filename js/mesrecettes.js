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

function lire(cle) {
    try {
        return JSON.parse(localStorage.getItem(cle)) || [];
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

function afficherFavoris() {
    const recettes = lire(CLE_FAVORIS);

    LISTE_FAVORIS.innerHTML = "";
    document.getElementById("videFavoris").hidden = recettes.length > 0;

    recettes.forEach(function (recette, index) {
        ajouterColonne(LISTE_FAVORIS, `
            <article class="card h-100 shadow-sm border-0 rounded-4 overflow-hidden carte" data-voir="${index}" style="cursor: pointer;">
                <img src="${recette.strMealThumb}" class="card-img-top object-fit-cover" style="height: 190px;" alt="Photo de la recette" onerror="this.onerror=null; this.src='./img/logoecriture.png';">
                <div class="card-body d-flex flex-column">
                    <h3 class="card-title h5 fw-bold" style="color: #315b43;">${recette.strMeal}</h3>
                    <div class="mb-3">
                        <span class="badge text-bg-light border">${recette.strCategory || "Catégorie"}</span>
                    </div>
                    <button class="btn btn-outline-danger btn-sm mt-auto" data-retirer="${index}">
                        Retirer des favoris
                    </button>
                </div>
            </article>
        `);
    });
}

function afficherPerso() {
    const recettes = lire(CLE_PERSO);

    LISTE_PERSO.innerHTML = "";
    document.getElementById("videPerso").hidden = recettes.length > 0;

    recettes.forEach(function (recette, index) {
        const photo = recette.photo
            ? `<img class="card-img-top object-fit-cover" style="height: 220px;" src="${recette.photo}" alt="Photo de ${recette.nom}">`
            : "";

        ajouterColonne(LISTE_PERSO, `
            <article class="card h-100 shadow-sm border-0 rounded-4 overflow-hidden fiche">
                ${photo}
                <div class="card-body d-flex flex-column">
                    <h3 class="card-title h5 fw-bold" style="color: #315b43;">${recette.nom}</h3>
                    <h5 class="h6 fw-bold mt-2">Ingrédients</h5>
                    <p class="card-text small">${recette.ingredients}</p>
                    <h5 class="h6 fw-bold">Préparation</h5>
                    <p class="card-text small">${recette.instructions}</p>
                    <button class="btn btn-outline-danger btn-sm mt-auto" data-supprimer="${index}">
                        Supprimer
                    </button>
                </div>
            </article>
        `);
    });
}

function ouvrirRecette(recette) {
    let ingredients = "";

    for (let i = 1; i <= 20; i++) {
        const nom = recette["strIngredient" + i];
        const quantite = recette["strMeasure" + i];

        if (nom && nom.trim() !== "") {
            ingredients += "<li>" + (quantite || "").trim() + " " + nom + "</li>";
        }
    }

    DETAIL.innerHTML = `
        <h2>${recette.strMeal}</h2>
        <img class="grande-image" src="${recette.strMealThumb}" alt="Image recette" onerror="this.onerror=null; this.src='./img/logoecriture.png';">
        <div class="badges">
            <span class="badge-info">${recette.strCategory || "Catégorie non précisée"}</span>
            <span class="badge-info">${recette.strArea || "Origine non précisée"}</span>
        </div>
        <h3>Ingrédients</h3>
        <ul class="liste-ingredients">${ingredients}</ul>
        <h3>Instructions</h3>
        <p class="instructions">${recette.strInstructions || "Aucune instruction disponible."}</p>
        <div class="mt-3">
            <button class="partager btn btn-outline-secondary rounded-pill px-4" type="button">Partager</button>
        </div>
    `;

    DETAIL.querySelector(".partager").addEventListener("click", function () {
        partagerRecette(recette.strMeal, `Découvre la recette : ${recette.strMeal}`);
    });

    modaleRecette.show();
}


/* Caméra */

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

function fermerCamera() {
    if (flux) {
        flux.getTracks().forEach(piste => piste.stop());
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


/* Nouvelle recette */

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


/* Clics sur les cartes */

document.addEventListener("click", function (evenement) {
    const boutonRetirer = evenement.target.closest("[data-retirer]");

    if (boutonRetirer) {
        retirer(CLE_FAVORIS, Number(boutonRetirer.dataset.retirer));
        afficherFavoris();
        return;
    }

    const fiche = evenement.target.closest("[data-voir]");

    if (fiche) {
        ouvrirRecette(lire(CLE_FAVORIS)[Number(fiche.dataset.voir)]);
    }

    const boutonSupprimer = evenement.target.closest("[data-supprimer]");

    if (boutonSupprimer) {
        retirer(CLE_PERSO, Number(boutonSupprimer.dataset.supprimer));
        afficherPerso();
    }
});


afficherFavoris();
afficherPerso();