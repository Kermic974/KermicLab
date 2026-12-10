// Garde d'interface : elle ne confère aucun droit. Le Worker authentifie encore chaque requête.
export function sessionPourNouvelle({
  active, api, environnementTest, recettePilote = false, demo, lie, provisoire, identifiant, serveur, synchro, maintenant = Date.now() / 1000
}) {
  const apiValide = environnementTest ? recettePilote === true && api === "" : typeof api === "string" && api.length > 0;
  if (active !== true || !apiValide || demo || !lie || provisoire
      || typeof identifiant !== "string" || !identifiant) return null;
  for (const { jeton, expire } of [serveur ?? {}, { jeton: synchro?.jetonServeur, expire: synchro?.expire }]) {
    if (typeof jeton === "string" && jeton && Number.isFinite(expire) && expire > maintenant) {
      return { identifiant, jeton, expire };
    }
  }
  return null;
}

// Réponse minimale : ne conserve ni le jeton, ni la collection des offres, ni les paramètres privés.
export function vueCompteNouvelle(reponse, origine, courante) {
  if (!courante || !origine || courante.jeton !== origine.jeton
      || courante.identifiant !== origine.identifiant || reponse?.statut !== 200) return null;
  const { actuelle, roles } = reponse.donnees ?? {};
  if (typeof actuelle?.libelle !== "string" || !Array.isArray(roles)
      || roles.some((role) => typeof role?.libelle !== "string")) return null;
  return { identifiant: courante.identifiant, offre: actuelle.libelle, roles: roles.map((role) => role.libelle).join(" + ") };
}
