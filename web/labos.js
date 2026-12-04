// Contrat des cartes, adresses et jalons partagé avec le build et le back-office.
export const CATEGORIES_LABOS = Object.freeze(["sciences", "mathematiques", "economie", "apprentissage"]);
export const ID_LABO = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
export const idLaboValide = (id) => typeof id === "string" && id.length <= 60 && ID_LABO.test(id);
export const LABOS_RETIRES = Object.freeze(["titrage-v4", "titrage-v5"]);
export const MODES_CERCLE = Object.freeze(["explore", "learn", "play"]);
export const TAILLE_MAX_HTML_LABO = 512 * 1024;
export const MESSAGE_LABO = "kermiclab:labo";

export const cleCategorieLabo = (categorie) => `labCategorie_${categorie}`;
export const cleDefiLabo = (lab, defi) => `labDefi_${lab.replaceAll("-", "_")}_${defi.replaceAll("-", "_")}`;
export const cleTropheeLabo = (id) => `lab-${id}`;

export function adresseLabo(id, { mode, activite } = {}) {
  const options = new URLSearchParams();
  if (id === "cercle" && MODES_CERCLE.includes(mode)) options.set("mode", mode);
  if (id === "business-plan" && idLaboValide(activite)) options.set("activite", activite);
  return `#labs/${id}${options.size ? `?${options}` : ""}`;
}

export function lireAdresseLabo(hash) {
  if (!hash.startsWith("#labs/") || hash.length > 200) return null;
  const [id, recherche] = hash.slice(6).split("?", 2);
  if (!idLaboValide(id)) return null;
  const params = new URLSearchParams(recherche);
  return { id, adresse: adresseLabo(id, { mode: params.get("mode"), activite: params.get("activite") }) };
}

export function texteEditoLabo(valeur, max) {
  return typeof valeur === "string" && valeur.trim() && valeur.trim().length <= max ? valeur.trim() : null;
}

export function validerQuizLabo(quiz) {
  if (!quiz || !Array.isArray(quiz.choix) || quiz.choix.length !== 3) return null;
  const question = texteEditoLabo(quiz.question, 240);
  const choix = quiz.choix.map((x) => texteEditoLabo(x, 160));
  const reponse = quiz.reponse;
  if (!question || !choix.every(Boolean) || new Set(choix).size !== 3 || ![0, 1, 2].includes(reponse)) return null;
  return { question, choix, reponse };
}

export function labosImportes(labos) {
  if (!Array.isArray(labos)) return [];
  return labos.flatMap((labo) => {
    if (!idLaboValide(labo?.id) || LABOS_RETIRES.includes(labo.id) || !CATEGORIES_LABOS.includes(labo.categorie)) return [];
    const nom = texteEditoLabo(labo.nom, 120);
    const description = texteEditoLabo(labo.description, 300);
    const quiz = validerQuizLabo(labo.quiz);
    if (!nom || !description || !quiz) return [];
    return [{ id: labo.id, categorie: labo.categorie, nom, description, quiz, notions: [], defis: ["quiz"], importe: true }];
  });
}

export function jalonsReussis(labo, trophee) {
  const etat = trophee?.etat;
  if (trophee?.genre !== "labs" || etat?.v !== 1 || !Array.isArray(etat.jalons)) return [];
  return labo.defis.filter((id) => etat.jalons.includes(id));
}

export function tropheeLabo(labo, avant, jalon, traduire) {
  if (!labo.defis.includes(jalon)) return null;
  const faits = jalonsReussis(labo, avant);
  if (faits.includes(jalon)) return null;
  const jalons = labo.defis.filter((id) => id === jalon || faits.includes(id));
  return {
    genre: "labs", etat: { v: 1, jalons }, etoiles: jalons.length, etoilesTotal: labo.defis.length,
    badges: [{
      id: "mission", nom: traduire("labBadgeMission"), description: traduire("labBadgeMissionDescription"),
      icone: "🏅", actuel: jalons.length, cible: labo.defis.length, obtenu: jalons.length === labo.defis.length
    }]
  };
}

export function lireSignalLabo(evenement, fenetre, origine) {
  if (!fenetre || evenement.source !== fenetre || evenement.origin !== origine) return null;
  const d = evenement.data;
  if (d?.type !== MESSAGE_LABO || d.v !== 1) return null;
  if (d.action === "pret" || d.action === "activite") return { action: d.action };
  if (d.action === "reussite" && idLaboValide(d.jalon)) return { action: d.action, jalon: d.jalon };
  return null;
}
