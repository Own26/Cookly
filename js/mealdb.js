// Clés utilisées dans le localStorage et nombre de recettes affichées.
const CLE_RECETTES = "recettesDecouverte";
const CLE_FAVORIS = "gardeManger";
const NOMBRE = 20;

const GRILLE = document.getElementById("grille");
const BOUTON_PLUS = document.getElementById("plus");
const ERREUR = document.getElementById("erreur");
const DETAIL = document.getElementById("detail");

const CARTES = [];

const modaleRecette = new bootstrap.Modal(document.getElementById("fenetre"));

// Création des cartes vides Bootstrap
for (let i = 0; i < NOMBRE; i++) {
    const colonne = document.createElement("div");
    colonne.className = "col";

    const carte = document.createElement("div");
    carte.className = "carte card h-100 shadow-sm border-0 rounded-4 overflow-hidden";

    colonne.appendChild(carte);
    GRILLE.appendChild(colonne);
    CARTES.push(carte);
}

// Remplit les cartes déjà créées avec les recettes reçues de l'API.
function afficher(recettes) {
    // Boucle for classique (R308) à la place de forEach().
    for (let i = 0; i < CARTES.length; i++) {
        const carte = CARTES[i];
        const recette = recettes[i];

        if (!recette) {
            carte.innerHTML = "";
            carte.onclick = null;
        } else {
            let categorie = "Catégorie";
            if (recette.strCategory) {
                categorie = recette.strCategory;
            }

            let origine = "Origine";
            if (recette.strArea) {
                origine = recette.strArea;
            }

            carte.innerHTML =
                '<img src="' + recette.strMealThumb + '" class="card-img-top object-fit-cover" style="height: 180px;" alt="' + recette.strMeal + '">' +
                '<div class="card-body d-flex flex-column p-3">' +
                '    <h3 class="card-title h6 fw-bold mb-2">' + recette.strMeal + "</h3>" +
                '    <div class="d-flex flex-wrap gap-1 mt-auto">' +
                '        <span class="badge text-bg-light border">' + categorie + "</span>" +
                '        <span class="badge text-bg-light border">' + origine + "</span>" +
                "    </div>" +
                "</div>";

            carte.style.cursor = "pointer";
            carte.onclick = function () {
                ouvrirRecette(recette);
            };
        }
    }
}

// Chaque appel à TheMealDB renvoie une recette aléatoire.
// On garde les résultats en localStorage pour les retrouver au prochain affichage.
async function chargerRecettes() {
    ERREUR.textContent = "";

    // Spinner Bootstrap pendant le chargement
    for (let i = 0; i < CARTES.length; i++) {
        const carte = CARTES[i];
        carte.innerHTML =
            '<div class="card-body d-flex justify-content-center align-items-center text-muted gap-2" style="min-height: 220px;">' +
            '    <div class="spinner-border spinner-border-sm text-success" role="status"></div>' +
            "    <span>Chargement...</span>" +
            "</div>";
        carte.onclick = null;
    }

    const recettes = [];

    for (let i = 0; i < NOMBRE; i++) {
        try {
            // Méthode fetch() + async/await + try/catch (R309 TP2).
            const reponse = await fetch("https://www.themealdb.com/api/json/v1/1/random.php");

            if (!reponse.ok) {
                throw new Error("Erreur HTTP : " + reponse.status);
            }

            const donnees = await reponse.json();

            if (donnees.meals) {
                recettes.push(donnees.meals[0]);
            }
        } catch (erreur) {
            console.error("Erreur API :", erreur);
        }
    }

    if (recettes.length > 0) {
        localStorage.setItem(CLE_RECETTES, JSON.stringify(recettes));
        afficher(recettes);
    } else {
        ERREUR.innerHTML = '<div class="alert alert-warning mt-4" role="alert">Impossible de charger les recettes. Réessaie plus tard.</div>';
    }
}

// Prépare le détail de la recette et récupère les ingrédients non vides.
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
        '<img class="grande-image" src="' + recette.strMealThumb + '" alt="' + recette.strMeal + '">' +
        '<div class="badges">' +
        '    <span class="badge-info">' + categorie + "</span>" +
        '    <span class="badge-info">' + origine + "</span>" +
        "</div>" +
        "<h3>Ingrédients</h3>" +
        '<ul class="liste-ingredients">' + ingredients + "</ul>" +
        "<h3>Instructions</h3>" +
        '<p class="instructions">' + instructions + "</p>" +
        '<div class="d-flex flex-wrap gap-2 mt-3">' +
        '    <button class="garder" type="button">Enregistrer dans mes favoris</button>' +
        '    <button class="partager btn btn-outline-secondary rounded-pill px-4" type="button">Partager</button>' +
        "</div>";

    modaleRecette.show();

    DETAIL.querySelector(".garder").addEventListener("click", function () {
        enregistrer(recette);
        modaleRecette.hide();
    });

    DETAIL.querySelector(".partager").addEventListener("click", function () {
        partagerRecette(recette.strMeal, "Découvre la recette : " + recette.strMeal);
    });
}

// Enregistre une copie de la recette dans les favoris du localStorage.
function enregistrer(recette) {
    let favoris = JSON.parse(localStorage.getItem(CLE_FAVORIS));
    if (!favoris) {
        favoris = [];
    }
    favoris.push(recette);
    localStorage.setItem(CLE_FAVORIS, JSON.stringify(favoris));
}

// Le fond change de couleur au survol du bouton
const ZONE_BOUTON = document.querySelector(".bouton");

ZONE_BOUTON.addEventListener("mouseenter", function () {
    document.body.classList.add("fonce");
});

ZONE_BOUTON.addEventListener("mouseleave", function () {
    document.body.classList.remove("fonce");
});

BOUTON_PLUS.addEventListener("click", chargerRecettes);

// Au démarrage : recettes déjà en mémoire, sinon on en charge
let memoire = JSON.parse(localStorage.getItem(CLE_RECETTES));
if (!memoire) {
    memoire = [];
}

if (memoire.length > 0) {
    afficher(memoire);
} else {
    chargerRecettes();
}
