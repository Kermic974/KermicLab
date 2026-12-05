import { readFile } from "node:fs/promises";
import { CATEGORIES_LABOS, LABOS_RETIRES, cleDefiLabo, idLaboValide } from "../../web/labos.js";
import { brancherHtmlLabo } from "../../worker/src/labos-html.js";
import { appliquerCsp } from "./catalogue.mjs";

// Le cercle autonome garde son moteur versionné. Ses boutons d'angles et son retour de jeu sont ses points d'intégration.
const ADAPTATEUR_CERCLE = `
document.addEventListener("DOMContentLoaded", () => {
  const pont = window.KermicLabLabo;
  if (!pont) return;
  document.getElementById("quick").addEventListener("click", (e) => {
    if (e.target.closest('[data-a="90"]')) pont.reussir("angle");
  });
  const feedback = document.getElementById("gFeedback");
  new MutationObserver(() => {
    if (feedback.classList.contains("good")) pont.reussir("jeu");
  }).observe(feedback, { attributes: true, attributeFilter: ["class"] });
}, { once: true });
`;

/** Une entrée publiée commande sa route, sa carte, les liens aux notions et les défis. */
export async function lireLabosPublies(racine) {
  const { labs } = JSON.parse(await readFile(`${racine}referentiel/ressources/labs.json`, "utf8"));
  const ids = new Set();
  const chemins = new Set();
  return labs.map(({ id, source, url, categorie, notions, defis, cle_titre: titre, cle_description: description, cle_niveaux: niveaux }) => {
    const chemin = id === "cercle" ? "cercle/" : url;
    const sourceValide = id === "cercle" ? source === "index.html" && url === "cercle/?mode=explore" :
      [`labs/${id}/`, `labs/experiences/${id}/`].includes(url) &&
      [`Sample/lab/${id}.html`, `Sample/lab/experiences/${id}/index.html`].includes(source);
    if (!idLaboValide(id) || LABOS_RETIRES.includes(id) || ids.has(id) || chemins.has(chemin) ||
        !sourceValide || !CATEGORIES_LABOS.includes(categorie) || !titre || !description ||
        !Array.isArray(notions) || !notions.every(idLaboValide) || !Array.isArray(defis) ||
        !defis.length || !defis.every(idLaboValide) || new Set(defis).size !== defis.length) {
      throw new Error(`Entrée invalide dans referentiel/ressources/labs.json : ${id}`);
    }
    ids.add(id);
    chemins.add(chemin);
    return { id, source, chemin, url, categorie, notions, defis, titre, description, niveaux };
  });
}

export function publierHtmlLabo(html, { cercle = false } = {}) {
  const csp = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'none\'; style-src \'none\'; style-src-attr \'unsafe-inline\'; img-src data: blob:; connect-src \'none\'; base-uri \'none\'; form-action \'none\'">';
  const autonome = cercle && !html.includes('http-equiv="Content-Security-Policy"') ? html.replace("<head>", "<head>\n" + csp) : html;
  const branche = brancherHtmlLabo(autonome, cercle ? ADAPTATEUR_CERCLE : "");
  if (branche === autonome) throw new Error("Intégration du labo impossible : CSP de la page absente.");
  return appliquerCsp(branche, { styles: cercle });
}

export function verifierTextesLabos(labos, textes) {
  for (const [langue, traductions] of Object.entries(textes)) {
    for (const labo of labos) {
      const cles = [labo.titre, labo.description, labo.niveaux, ...labo.defis.map((id) => cleDefiLabo(labo.id, id))].filter(Boolean);
      for (const cle of cles) if (!traductions[cle]) throw new Error(`Labo ${labo.id} : traduction ${langue} manquante pour ${cle}`);
    }
  }
}
