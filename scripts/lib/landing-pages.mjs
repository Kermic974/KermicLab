import { copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

// L'autorisation est explicite. Les guides PDF, leurs sources et la documentation
// de la campagne sont versionnés mais ne font pas partie du site déployable.
const fichiers = Object.freeze([
  "index.html", "histoires.html", "confirmation.html", "offres.html", "bien-demarrer.html",
  "repere-agenda.html", "repere-discuter.html", "repere-parcours.html", "repere-atelier.html",
  "profil-parent.html", "profil-eleve.html", "profil-enseignant.html",
  "profil-parent-enseignant.html", "profil-solo.html", "profil-etablissement.html",
  "style.css", "histoires.css", "offres.css", "reperes.css", "profils.css", "livre.css",
  "offres-cycle.js", "offres-profils.js", "repere-profil.js", "bien-demarrer.js", "confirmation-page.js",
  "assets/agenda.webp", "assets/atelier.webp", "assets/discuter.webp",
  "assets/parcours.webp", "assets/famille.jpg", "assets/profil-bureau.webp",
  "assets/histoires/dimanche-bd-1.webp",
  "assets/histoires/dimanche-bd-2.webp",
  "assets/histoires/dimanche-poster.webp",
  "assets/histoires/pollenrive-accueil.webp",
  "assets/histoires/vitrine-photo-pollenrive-accueil.webp",
  "assets/histoires/pollenrive-film.webp",
  "assets/histoires/vitrine-photo-pollenrive-film.webp",
  "assets/histoires/pollenrive-table.webp",
  "assets/histoires/vitrine-photo-pollenrive-table.webp",
  "assets/histoires/pollenrive-metiers.webp",
  "assets/histoires/vitrine-photo-pollenrive-metiers.webp",
  "assets/histoires/pollenrive-eloi.webp",
  "assets/histoires/vitrine-photo-pollenrive-eloi.webp",
  "assets/histoires/pollenrive-page-06.webp",
  "assets/histoires/pollenrive-page-07.webp",
  "assets/histoires/pollenrive-page-08.webp",
  "assets/histoires/pollenrive-page-10.webp",
  "assets/histoires/pollenrive-page-11.webp",
  "assets/histoires/pollenrive-page-12.webp",
  "assets/histoires/pollenrive-page-17.webp",
  "assets/histoires/pollenrive-page-18.webp",
  "assets/histoires/pollenrive-page-20.webp",
  "assets/histoires/orientation-bd-1.webp",
  "assets/histoires/orientation-poster.webp",
  "assets/histoires/pollinisateurs-bd-1.webp",
  "assets/histoires/pollinisateurs-bd-2.webp",
  "assets/histoires/pollinisateurs-poster.webp",
  "assets/profil-classe.webp", "assets/profil-double-role.webp",
  "assets/profil-etablissement.webp", "assets/profil-famille.webp", "assets/profil-metiers.webp"
]);

export async function publierLandingPages(racine, dist, actif = false) {
  if (!actif) return false;
  const source = join(racine, "LandingPages");
  const cible = join(dist, "LandingPages");
  await mkdir(join(cible, "assets", "histoires"), { recursive: true });
  for (const chemin of fichiers) await copyFile(join(source, chemin), join(cible, chemin));
  return true;
}

