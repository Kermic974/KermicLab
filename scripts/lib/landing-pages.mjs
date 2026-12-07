import { copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const fichiers = Object.freeze([
  "index.html", "confirmation.html", "offres.html",
  "repere-agenda.html", "repere-discuter.html", "repere-parcours.html", "repere-atelier.html",
  "style.css", "offres.css", "reperes.css",
  "assets/agenda.webp", "assets/atelier.webp", "assets/discuter.webp",
  "assets/parcours.webp", "assets/famille.jpg"
]);

export async function publierLandingPages(racine, dist, actif = false) {
  if (!actif) return false;
  const source = join(racine, "LandingPages");
  const cible = join(dist, "LandingPages");
  await mkdir(join(cible, "assets"), { recursive: true });
  for (const chemin of fichiers) await copyFile(join(source, chemin), join(cible, chemin));
  return true;
}
