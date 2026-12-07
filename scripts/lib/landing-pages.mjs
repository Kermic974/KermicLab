import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const fichiers = Object.freeze([
  "index.html", "confirmation.html", "offres.html",
  "repere-agenda.html", "repere-discuter.html", "repere-parcours.html", "repere-atelier.html",
  "style.css", "offres.css", "reperes.css", "offres-cycle.js",
  "assets/agenda.webp", "assets/atelier.webp", "assets/discuter.webp",
  "assets/parcours.webp", "assets/famille.jpg"
]);

export async function publierLandingPages(racine, dist, actif = false, formulaire = "") {
  if (!actif) return false;
  const url = formulaire ? urlFormulaire(formulaire) : "";
  const source = join(racine, "LandingPages");
  const cible = join(dist, "LandingPages");
  await mkdir(join(cible, "assets"), { recursive: true });
  for (const chemin of fichiers) await copyFile(join(source, chemin), join(cible, chemin));
  if (url) await activerFormulaire(join(cible, "index.html"), url);
  return true;
}

function urlFormulaire(brut) {
  const u = new URL(brut);
  // Un lien de formulaire Brevo, jamais une iframe, un lien arbitraire ou un secret.
  if (u.protocol !== "https:" || u.username || u.password || u.port || u.search || u.hash
      || !/^[a-z0-9-]+\.sibforms\.com$/.test(u.hostname)
      || !/^\/(?:v2\/)?serve\/[A-Za-z0-9_-]+={0,2}$/.test(u.pathname)) {
    throw new Error("URL de formulaire du livre blanc invalide.");
  }
  return u.href;
}

async function activerFormulaire(cible, url) {
  const html = await readFile(cible, "utf8");
  const marqueur = /<!-- livre-blanc:inscription -->.*?<!-- \/livre-blanc:inscription -->/s;
  if (!marqueur.test(html)) throw new Error("Zone d’inscription au livre blanc introuvable.");
  const inscription = '<p>Réservé aux adultes. Un email confirme votre demande ; le guide sera envoyé à sa parution.</p>' +
    `<a class="button" rel="noopener noreferrer" href="${url}">Remplir le formulaire du livre blanc</a>`;
  await writeFile(cible, html.replace(marqueur, inscription));
}
