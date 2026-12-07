const PALIERS = Object.freeze(["S7", "S8", "S9", "S10"]);
const SHA_GIT = /^[0-9a-f]{40}(?![\s\S])/;
const REFERENCE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}(?![\s\S])/;

function objetExact(objet, champs) {
  if (!objet || typeof objet !== "object") return false;
  const prototype = Object.getPrototypeOf(objet);
  return (prototype === Object.prototype || prototype === null) &&
    Object.keys(objet).length === champs.length && champs.every(champ => Object.hasOwn(objet, champ));
}

function correspond(texte, motif) {
  return typeof texte === "string" && motif.test(texte);
}

function lirePalier(objet, nom, { inactif = false } = {}) {
  if (!objetExact(objet, ["sha", "deploiement", "palier"]) || !correspond(objet.sha, SHA_GIT) ||
      !correspond(objet.deploiement, REFERENCE) || (!PALIERS.includes(objet.palier) && !(inactif && objet.palier === null))) {
    throw new Error(`${nom} : SHA, déploiement ou palier invalide.`);
  }
  return PALIERS.indexOf(objet.palier);
}

function verifierPreuve(preuve, { sha, deploiement }, palier) {
  if (!objetExact(preuve, ["sha", "deploiement", "palier", "environnement", "verdict", "reference"]) ||
      !correspond(preuve.reference, REFERENCE)) {
    throw new Error("Une preuve de production référencée est requise pour le palier précédent.");
  }
  if (preuve.sha !== sha || preuve.deploiement !== deploiement || preuve.palier !== palier ||
      preuve.environnement !== "production" || preuve.verdict !== "PASS") {
    throw new Error("La preuve ne qualifie pas le palier précédent sur ce SHA et ce déploiement en production.");
  }
}

/**
 * Évalue une montée proposée sur un état et une preuve observés par l'appelant.
 * L'appelant reste responsable de leur authenticité, de la revue applicable et
 * de toute écriture conditionnelle sur l'état observé. Aucun effet de bord.
 */
export function verifierEnchainementLivraison({ etat, demande, preuvePrecedente = null }) {
  const courant = lirePalier(etat, "État observé", { inactif: true });
  const cible = lirePalier(demande, "Demande");
  if (etat.sha !== demande.sha || etat.deploiement !== demande.deploiement) {
    throw new Error("La demande doit viser le SHA et le déploiement exacts de l'état observé.");
  }
  if (cible < courant) throw new Error("Palier antérieur au palier actif.");
  if (cible > courant + 1) throw new Error("Saut de palier interdit.");

  if (cible === 0) {
    if (preuvePrecedente !== null) throw new Error("S7 n'a pas de palier précédent dans cette chaîne.");
  } else if (cible !== courant || preuvePrecedente !== null) {
    verifierPreuve(preuvePrecedente, etat, PALIERS[cible - 1]);
  }

  return {
    effet: cible === courant ? "aucun" : "montee",
    sha: demande.sha,
    deploiement: demande.deploiement,
    palier: demande.palier
  };
}
