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


function afficher(recettes) {
  CARTES.forEach(function (carte, index) {
    const recette = recettes[index];

    if (!recette) {
      carte.innerHTML = "";
      carte.onclick = null;
      return;
    }

    carte.innerHTML = `
      <img src="${recette.strMealThumb}" class="card-img-top object-fit-cover" style="height: 180px;" alt="${recette.strMeal}" onerror="this.onerror=null; this.src='./img/logoecriture.png';">
      <div class="card-body d-flex flex-column p-3">
        <h3 class="card-title h6 fw-bold mb-2">${recette.strMeal}</h3>
        <div class="d-flex flex-wrap gap-1 mt-auto">
          <span class="badge text-bg-light border">${recette.strCategory || "Catégorie"}</span>
          <span class="badge text-bg-light border">${recette.strArea || "Origine"}</span>
        </div>
      </div>
    `;

    carte.style.cursor = "pointer";
    carte.onclick = function () {
      ouvrirRecette(recette);
    };
  });
}


async function chargerRecettes() {
  ERREUR.textContent = "";

  // Spinner Bootstrap pendant le chargement
  CARTES.forEach(function (carte) {
    carte.innerHTML = `
      <div class="card-body d-flex justify-content-center align-items-center text-muted gap-2" style="min-height: 220px;">
        <div class="spinner-border spinner-border-sm text-success" role="status"></div>
        <span>Chargement...</span>
      </div>
    `;
    carte.onclick = null;
  });

  const recettes = [];

  for (let i = 0; i < NOMBRE; i++) {
    try {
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
    ERREUR.innerHTML = `<div class="alert alert-warning mt-4" role="alert">Impossible de charger les recettes. Réessaie plus tard.</div>`;
  }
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
    <img class="grande-image" src="${recette.strMealThumb}" alt="${recette.strMeal}" onerror="this.onerror=null; this.src='./img/logoecriture.png';">
    <div class="badges">
      <span class="badge-info">${recette.strCategory || "Catégorie non précisée"}</span>
      <span class="badge-info">${recette.strArea || "Origine non précisée"}</span>
    </div>
    <h3>Ingrédients</h3>
    <ul class="liste-ingredients">${ingredients}</ul>
    <h3>Instructions</h3>
    <p class="instructions">${recette.strInstructions || "Aucune instruction disponible."}</p>
    <div class="d-flex flex-wrap gap-2 mt-3">
      <button class="garder" type="button">Enregistrer dans mes favoris</button>
      <button class="partager btn btn-outline-secondary rounded-pill px-4" type="button">Partager</button>
    </div>
  `;

  modaleRecette.show();

  DETAIL.querySelector(".garder").addEventListener("click", function () {
    enregistrer(recette);
    modaleRecette.hide();
  });

  DETAIL.querySelector(".partager").addEventListener("click", function () {
    partagerRecette(recette.strMeal, `Découvre la recette : ${recette.strMeal}`);
  });
}


// Ajoute la recette au garde-manger
function enregistrer(recette) {
  const favoris = JSON.parse(localStorage.getItem(CLE_FAVORIS)) || [];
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
const memoire = JSON.parse(localStorage.getItem(CLE_RECETTES)) || [];

if (memoire.length > 0) {
  afficher(memoire);
} else {
  chargerRecettes();
}