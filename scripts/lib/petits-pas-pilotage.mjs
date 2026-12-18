const marqueur = "<!-- petits-pas:pilotage-kermiclab -->";

/** Point d’entrée opt-in, sans script, paramètres ni transfert de l'état local. */
export function lierPilotageKermicLab(html, adresse) {
  if (!adresse) return html;
  const url = new URL(adresse);
  const local = url.protocol === "http:" && url.hostname === "127.0.0.1" && !!url.port;
  const heberge = url.protocol === "https:" &&
    (/^kermiclab-pilotage(?:-recette)?\.[a-z0-9-]+\.workers\.dev$/.test(url.hostname) ||
      /^pilotage(?:-recette)?\.kermiclab\.online$/.test(url.hostname)) && !url.port;
  if ((!local && !heberge) || url.username || url.password || url.search || url.hash ||
      url.pathname !== "/" || !html.includes(marqueur)) {
    throw new Error("Point d’entrée du pilotage KermicLab invalide");
  }
  return html.replace(marqueur, `<p><a id="lab-pilotage-kermiclab" href="${url.origin}/" rel="noreferrer">Ouvrir le pilotage KermicLab</a><br><small>Espace projet séparé du carnet personnel.</small></p>`);
}
