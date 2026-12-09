export async function servirComptePilote(requete, url, env, ctx, application, securite) {
  const local = "/api/compte-local/";
  const chemin = url.pathname;
  const mode = url.hostname === "kermiclab-preprod.kermic.workers.dev" ? "preprod"
    : url.hostname === "kermiclab-recette.kermic.workers.dev" ? "recette" : null;
  if (!mode) return null;
  const methodes = new Map([
    [local + "etat", "GET"], [local + "inscription", "POST"],
    [local + "connexion", "POST"], [local + "deconnexion", "POST"],
    ["/api/famille/moi", "GET"], ["/recette/session-compte", "GET"],
  ]);
  if (chemin === "/recette/session-compte.js" && requete.method === "GET") {
    return new Response(afficherSessionPilote.toString() + "\nafficherSessionPilote();", {
      headers: { ...securite, "Content-Type": "application/javascript; charset=utf-8" },
    });
  }
  if (!methodes.has(chemin)) return null;
  const entetes = new Headers(securite);
  entetes.set("content-type", "application/json; charset=utf-8");
  entetes.set("cache-control", "no-store");
  const json = (contenu, statut = 200) => new Response(JSON.stringify(contenu), { status: statut, headers: entetes });
  if (requete.method !== methodes.get(chemin)) return json({ erreur: "methode-non-autorisee" }, 405);
  if (requete.method === "POST" && requete.headers.get("origin") !== url.origin) {
    return json({ erreur: "origine-refusee" }, 403);
  }
  let courrielInscription;
  if (chemin === local + "inscription" || chemin === local + "connexion") {
    const lecteur = requete.clone().body?.getReader();
    if (!lecteur) return json({ erreur: "corps-invalide" }, 400);
    let taille = 0, texte = "";
    const decodeur = new TextDecoder();
    while (true) {
      const { done, value } = await lecteur.read();
      if (done) break;
      taille += value.byteLength;
      if (taille > 4096) { void lecteur.cancel(); return json({ erreur: "corps-trop-long" }, 413); }
      texte += decodeur.decode(value, { stream: true });
    }
    let corps;
    try { corps = JSON.parse(texte + decodeur.decode()); } catch { return json({ erreur: "corps-invalide" }, 400); }
    if (!/^test-[a-z0-9][a-z0-9._-]{1,26}$/.test(corps?.identifiant ?? "")) {
      return json({ erreur: "identifiant-technique-requis" }, 400);
    }
    if (chemin === local + "inscription") {
      courrielInscription = typeof corps.courriel === "string" ? corps.courriel.trim().toLowerCase() : "";
      const [partie, domaine, ...suite] = courrielInscription.split("@");
      if (suite.length || domaine !== mode + ".kermiclab.online" || partie.length > 64 ||
          !/^[a-z0-9-]+\.[a-z0-9-]+$/.test(partie)) {
        return json({ erreur: "courriel-technique-requis" }, 400);
      }
      if (await env.DB.prepare("SELECT 1 FROM comptes_contacts WHERE courriel=?").bind(courrielInscription).first()) {
        return json({ erreur: "courriel-deja-utilise" }, 409);
      }
    }
  }
  // Conserver les protections et le limiteur du service de comptes ; base et secrets du Worker courant uniquement.
  const envCompte = { DB: env.DB, COMPTES_LOCAUX_SECRET: env.COMPTES_LOCAUX_SECRET, ORIGINES_AUTORISEES: url.origin };
  if (chemin !== "/recette/session-compte" && chemin !== local + "inscription") return application.fetch(requete, envCompte, ctx);
  const inscription = chemin === local + "inscription"
    ? await application.fetch(requete, envCompte, ctx) : null;
  if (inscription && !inscription.ok) return inscription;
  const authorization = requete.headers.get("authorization");
  const entree = inscription ? "Bearer " + (await inscription.clone().json()).jeton : authorization;
  if (!/^Bearer [A-Za-z0-9_-]{43}$/.test(entree ?? "")) return json({ connecte: false }, 401);
  const requeteInterne = (path) => new Request(new URL(path, url.origin), { headers: { authorization: entree } });
  if (inscription) {
    const propre = await application.fetch(requeteInterne(local + "moi"), envCompte, ctx);
    if (!propre.ok) return json({ erreur: "contact-indisponible" }, 503);
    const { id } = await propre.json();
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id ?? "")) {
      return json({ erreur: "contact-indisponible" }, 503);
    }
    await env.DB.prepare("INSERT INTO comptes_contacts (compte_local_id,courriel,source,verifie_le) VALUES (?,?,'synthetique',NULL) ON CONFLICT(compte_local_id) DO NOTHING")
      .bind(id, courrielInscription).run();
    return inscription;
  }
  const resultats = await Promise.all([
    application.fetch(requeteInterne(local + "moi"), envCompte, ctx),
    application.fetch(requeteInterne("/api/famille/moi"), envCompte, ctx),
  ]);
  if (resultats.some(r => r.status === 401)) return json({ connecte: false }, 401);
  if (resultats.some(r => !r.ok)) return json({ erreur: "session-indisponible" }, 503);
  const [compte, famille] = await Promise.all(resultats.map(r => r.json()));
  if (typeof compte?.id !== "string" || !Array.isArray(famille?.roles)) return json({ erreur: "session-indisponible" }, 503);
  const contact = await env.DB.prepare("SELECT courriel FROM comptes_contacts WHERE compte_local_id=? AND source='synthetique' AND verifie_le IS NULL")
    .bind(compte.id).first();
  return json({ connecte: true, id: compte.id, roles: famille.roles, environnement: mode, courriel: contact?.courriel ?? null });
}

export function afficherSessionPilote() {
  const ajouterCourriel = () => {
    const option = document.getElementById("liaison-creer-d1");
    if (!option || document.getElementById("courriel-compte-technique")) return;
    const zone = document.createElement("p");
    const label = document.createElement("label");
    const input = document.createElement("input");
    const mode = location.hostname === "kermiclab-preprod.kermic.workers.dev" ? "preprod" : "recette";
    input.id = "courriel-compte-technique";
    input.type = "email";
    input.autocomplete = "off";
    input.pattern = "[a-z0-9\\-]+\\.[a-z0-9\\-]+@" + mode + "\\.kermiclab\\.online";
    input.maxLength = 100;
    input.placeholder = "prenom.nom@" + mode + ".kermiclab.online";
    label.htmlFor = input.id;
    label.textContent = "Courriel de test (aucun envoi) ";
    zone.append(label, input);
    option.closest("form")?.querySelector('button[type="submit"]')?.before(zone);
    const afficher = () => {
      zone.hidden = !option.checked;
      input.required = option.checked;
      input.disabled = !option.checked;
    };
    option.addEventListener("change", afficher);
    afficher();
  };
  const montrer = async () => {
    const ancienne = document.getElementById("compte-technique-commun");
    if (ancienne) ancienne.remove();
    let session;
    try { session = JSON.parse(sessionStorage.getItem("kermiclab:compte-local:session")); } catch { return; }
    if (!/^test-[a-z0-9][a-z0-9._-]{1,26}$/.test(session?.identifiant ?? "")) return;
    const jeton = session?.serveur?.jeton;
    if (!/^[A-Za-z0-9_-]{43}$/.test(jeton ?? "")) return;
    try {
      const r = await fetch("/recette/session-compte", {
        headers: { Authorization: "Bearer " + jeton }, credentials: "same-origin", cache: "no-store", redirect: "error",
      });
      if (!r.ok) return;
      const s = await r.json();
      const brute = sessionStorage.getItem("kermiclab:compte-local:session");
      if (JSON.parse(brute)?.serveur?.jeton !== jeton || !s.connecte) return;
      const environnement = s.environnement === "preprod" ? "preprod" : "recette";
      const p = document.createElement("p");
      p.id = "compte-technique-commun";
      p.textContent = "Compte technique KermicLab : " + session.identifiant + " · Référence : " + s.id
        + " · Rôles : " + s.roles.join(", ") + " · Courriel de test : "
        + (s.courriel?.endsWith("@" + environnement + ".kermiclab.online") ? s.courriel : "non renseigné");
      if (environnement === "preprod") {
        const retour = document.querySelector("#bascule-classique a");
        if (retour) retour.setAttribute("href", "/classique");
      }
      document.body.prepend(p);
    } catch { /* Ne pas présenter un compte non vérifié. */ }
  };
  const initialiser = () => { ajouterCourriel(); void montrer(); };
  window.addEventListener("pageshow", initialiser);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialiser, { once: true });
  else initialiser();
}

export function integrerComptePilote(colle) {
  const garde = 'if(n.pathname==="/admin"||n.pathname.startsWith("/admin/"))';
  const ancre = colle.indexOf(garde);
  if (ancre < 0 || !colle.slice(0, ancre).includes("accesRecetteAutorise(e,t)") || colle.split(garde).length !== 2) {
    throw new Error("Point d’insertion après Access non reconnu");
  }
  const route = 'const comptePilote=await servirComptePilote(e,n,r,t,J2,EE); if(comptePilote)return comptePilote;';
  const statique = "let[a,c]=s;return new Response";
  if (colle.split(statique).length !== 2) throw new Error("Point d’insertion HTML non reconnu");
  return colle.replace(garde, route + garde).replace(statique,
    'let[a,c]=s; const pageComptePilote=servirPageComptePilote(e,n,o,a,c,EE); if(pageComptePilote)return pageComptePilote; return new Response') +
    "\n" + servirComptePilote.toString() + "\n" + afficherSessionPilote.toString() + "\n" + servirPageComptePilote.toString() + "\n";
}

export function servirPageComptePilote(requete, url, ressource, type, gzip, securite) {
  if (!["kermiclab-preprod.kermic.workers.dev", "kermiclab-recette.kermic.workers.dev"].includes(url.hostname) ||
      requete.method !== "GET" || !type.startsWith("text/html") ||
      !["/index.html", "/maquette-parcours", "/maquette-parcours/compte"].includes(ressource)) return null;
  const html = new Response(Uint8Array.from(atob(gzip), c => c.charCodeAt(0))).body
    .pipeThrough(new DecompressionStream("gzip"));
  const headers = new Headers(securite);
  headers.set("content-type", type);
  return new HTMLRewriter().on("body", {
    element(el) { el.append('<script defer src="/recette/session-compte.js"></script>', { html: true }); },
  }).transform(new Response(html, { headers }));
}
