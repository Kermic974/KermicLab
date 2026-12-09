// Format simple partagé navigateur/Worker. Ni délivrabilité ni propriété ne sont vérifiées.
const LOCAL = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/i;
const DOMAINE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

export function validerCourrielContact(valeur) {
  if (typeof valeur !== "string") return { erreur: valeur == null ? "courriel-requis" : "courriel-format" };
  const texte = valeur.trim();
  if (!texte) return { erreur: "courriel-requis" };
  if (texte.length > 254) return { erreur: "courriel-format" };
  const [local, domaine, ...suite] = texte.split("@");
  if (suite.length || !domaine || local.length > 64 || !LOCAL.test(local) || !DOMAINE.test(domaine)) {
    return { erreur: "courriel-format" };
  }
  return { courriel: local + "@" + domaine.toLowerCase() };
}
