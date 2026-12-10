export function modeComptePilote(url, config) {
  const { hote, mode } = config ?? {};
  return hote && url.hostname === hote && (mode === "preprod" || mode === "recette") ? mode : null;
}

export async function servirComptePilote(requete, url, env, ctx, application, securite, config) {
  const local = "/api/compte-local/";
  const chemin = url.pathname;
  const mode = modeComptePilote(url, config);
  if (!mode) return null;
  const methodes = new Map([
    [local + "etat", "GET"], [local + "inscription", "POST"],
    [local + "connexion", "POST"], [local + "deconnexion", "POST"],
    [local + "moi", "GET"], [local + "souscription", "GET"],
    ["/api/famille/moi", "GET"], ["/recette/session-compte", "GET"],
  ]);
  if (chemin === "/recette/session-compte.js" && requete.method === "GET") {
    return new Response(afficherSessionPilote.toString() + "\nafficherSessionPilote(" + JSON.stringify(mode) + ");", {
      headers: { ...securite, "Content-Type": "application/javascript; charset=utf-8" },
    });
  }
  if (chemin === "/recette/session-compte.css" && requete.method === "GET") {
    return new Response(styleComptePilote(), {
      headers: { ...securite, "Content-Type": "text/css; charset=utf-8" },
    });
  }
  if (!methodes.has(chemin)) return null;
  const entetes = new Headers(securite);
  entetes.set("content-type", "application/json; charset=utf-8");
  entetes.set("cache-control", "no-store");
  const json = (contenu, statut = 200) => new Response(JSON.stringify(contenu), { status: statut, headers: entetes });
  if (requete.method !== methodes.get(chemin)) return json({ erreur: "methode-non-autorisee" }, 405);
  if ((chemin === local + "moi" || chemin === local + "souscription") &&
      !/^Bearer [A-Za-z0-9_-]{43}$/.test(requete.headers.get("authorization") ?? "")) {
    return json({ erreur: "non-connecte" }, 401);
  }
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
  const envCompte = { DB: env.DB, COMPTES_LOCAUX_SECRET: env.COMPTES_LOCAUX_SECRET, ORIGINES_AUTORISEES: url.origin, COMPTE_CONTACT_PILOTE: true };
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
  const [profil, abonnement] = await Promise.all([
    application.fetch(requeteInterne(local + "moi"), envCompte, ctx),
    application.fetch(requeteInterne(local + "souscription"), envCompte, ctx),
  ]);
  if (profil.status === 401) return json({ connecte: false }, 401);
  if (!profil.ok) return json({ erreur: "session-indisponible" }, 503);
  const compte = await profil.json();
  if (typeof compte?.id !== "string") return json({ erreur: "session-indisponible" }, 503);
  const offre = abonnement.ok ? await abonnement.json() : null;
  let roles = Array.isArray(offre?.roles)
    ? offre.roles.map(r => r?.id).filter(r => typeof r === "string")
    : [];
  if (!roles.length && typeof compte.attribution?.role_id === "string") roles = [compte.attribution.role_id];
  const contact = await env.DB.prepare("SELECT courriel FROM comptes_contacts WHERE compte_local_id=? AND source='synthetique' AND verifie_le IS NULL")
    .bind(compte.id).first();
  return json({ connecte: true, id: compte.id, roles, environnement: mode, courriel: contact?.courriel ?? null,
    offre: typeof offre?.actuelle?.libelle === "string" ? offre.actuelle.libelle : null,
    etatOffre: offre ? (offre.actuelle?.libelle ? "disponible" : "absente") : "indisponible" });
}

export function afficherSessionPilote(mode) {
  if (window.__kermiclabComptePiloteInstalle) return;
  window.__kermiclabComptePiloteInstalle = true;
  const decorerConnexions = () => {
    const barre = document.querySelector("#compte-options-connexion .actions");
    if (!barre || barre.dataset.qaLogos) return;
    barre.dataset.qaLogos = "1";
    const namespace = "http://www.w3.org/2000/svg";
    const logos = {
      Microsoft: { vue: "0 0 24 24", dessin: '<path fill="#f25022" d="M1 1h10v10H1z"/><path fill="#7fba00" d="M13 1h10v10H13z"/><path fill="#00a4ef" d="M1 13h10v10H1z"/><path fill="#ffb900" d="M13 13h10v10H13z"/>' },
      Google: { vue: "0 0 48 48", dessin: '<path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-1.9 4.7-4.1 6.1v5.1h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.7-3.6-11.3-8.4H5.9v5.3A20 20 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.7 27.6a12 12 0 0 1 0-7.2v-5.3H5.9a20 20 0 0 0 0 17.8l6.8-5.3Z"/><path fill="#EA4335" d="M24 12c3 0 5.6 1 7.7 3l5.8-5.8A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.9 15.1l6.8 5.3C14.3 15.6 18.7 12 24 12Z"/>' },
      Apple: { vue: "0 0 24 24", dessin: '<path fill="currentColor" d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.5 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09ZM12.03 7.25C11.88 5.02 13.69 3.18 15.77 3c.29 2.58-2.34 4.5-3.74 4.25Z"/>' },
    };
    const note = document.createElement("p");
    note.className = "qa-provider-note doux petit";
    barre.after(note);
    const rendre = () => {
      note.textContent = /^en/i.test(document.documentElement.lang) ? "External sign-in options are not active yet."
        : "Connexions externes à venir.";
      for (const [nom, logo] of Object.entries(logos)) {
        const bouton = barre.querySelector('[data-i18n="connexion' + nom + '"]');
        if (!bouton || bouton.querySelector(".qa-provider-logo")) continue;
        const texte = bouton.textContent.trim() || nom;
        const svg = document.createElementNS(namespace, "svg");
        svg.setAttribute("class", "qa-provider-logo");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");
        svg.setAttribute("viewBox", logo.vue);
        svg.innerHTML = logo.dessin;
        bouton.setAttribute("aria-label", texte);
        bouton.title = texte;
        bouton.replaceChildren(svg);
      }
    };
    if (typeof MutationObserver === "function") {
      const obs = new MutationObserver(rendre);
      obs.observe(barre, { childList: true, subtree: true });
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    }
    rendre();
  };
  const ajouterCourriel = () => {
    const option = document.getElementById("liaison-creer-d1");
    const form = option?.closest("form");
    const ancre = document.getElementById("compte-identifiant-erreur");
    const panneau = document.getElementById("compte");
    if (!option || !form || !ancre || !panneau || document.getElementById("courriel-compte-technique")) return;
    panneau.classList.add("qa-page-compte");
    const style = document.createElement("link");
    style.rel = "stylesheet";
    style.href = "/recette/session-compte.css";
    document.head.append(style);
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.id = "courriel-compte-technique";
    input.type = "email";
    input.autocomplete = "off";
    input.pattern = "[a-z0-9\\-]+\\.[a-z0-9\\-]+@" + mode + "\\.kermiclab\\.online";
    input.maxLength = 100;
    input.placeholder = "prenom.nom@" + mode + ".kermiclab.online";
    label.htmlFor = input.id;
    label.className = "etiquette-champ";
    input.autocapitalize = "none";
    input.spellcheck = false;
    const aide = document.createElement("p");
    aide.id = "courriel-compte-technique-aide";
    aide.className = "doux petit";
    input.setAttribute("aria-describedby", aide.id);
    const textes = () => {
      const fr = !/^en/i.test(document.documentElement.lang);
      label.textContent = fr ? "Courriel de test" : "Test email";
      aide.textContent = fr ? "Adresse fictive enregistrée avec le compte. Aucun courriel ne sera envoyé."
        : "A synthetic address is saved with the account. No email will be sent.";
    };
    ancre.after(label, input, aide);
    const afficher = () => {
      for (const e of [label, input, aide]) e.hidden = !option.checked;
      input.required = option.checked;
      input.disabled = !option.checked;
    };
    option.addEventListener("change", afficher);
    form.addEventListener("reset", () => queueMicrotask(afficher));
    form.addEventListener("submit", (ev) => {
      if (option.checked && !input.checkValidity()) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        input.reportValidity();
      }
    }, true);
    if (typeof MutationObserver === "function") {
      new MutationObserver(textes).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    }
    textes();
    afficher();
  };
  const pageCompte = /^\/(?:maquette-parcours|new)\/compte\/?$/.test(location.pathname);
  let requeteCourante = 0;
  let vue = null;
  const retirerDemo = (panneau) => {
    for (const enfant of panneau.children) {
      if (!enfant.classList.contains("account-card-head") && enfant.dataset.comptePilote !== "oui") enfant.hidden = true;
    }
  };
  const exposer = (panneau, message) => {
    if (!panneau) return;
    let texte = panneau.querySelector('[data-compte-pilote="oui"]');
    if (!texte) {
      texte = document.createElement("p");
      texte.dataset.comptePilote = "oui";
      texte.setAttribute("role", "status");
      panneau.append(texte);
    }
    if (texte.textContent !== message) texte.textContent = message;
    retirerDemo(panneau);
  };
  const peindre = () => {
    if (!pageCompte || !vue) return;
    exposer(document.getElementById("session-compte"), vue.session);
    exposer(document.getElementById("offre-compte"), vue.offre);
  };
  if (pageCompte && typeof MutationObserver === "function") {
    new MutationObserver(peindre).observe(document.body, { childList: true, subtree: true });
  }
  const lireSession = () => {
    try { return JSON.parse(sessionStorage.getItem("kermiclab:compte-local:session")); } catch { return null; }
  };
  const montrer = async () => {
    const n = ++requeteCourante;
    const ancienne = document.getElementById("compte-technique-commun");
    if (ancienne) ancienne.remove();
    vue = null;
    if (pageCompte) {
      for (const cle of ["session-compte", "offre-compte"]) {
        const panneau = document.getElementById(cle);
        panneau?.querySelector('[data-compte-pilote="oui"]')?.remove();
        for (const enfant of panneau?.children ?? []) enfant.hidden = false;
      }
    }
    const session = lireSession();
    if (!/^test-[a-z0-9][a-z0-9._-]{1,26}$/.test(session?.identifiant ?? "")) return;
    const jeton = session?.serveur?.jeton;
    if (!/^[A-Za-z0-9_-]{43}$/.test(jeton ?? "")) return;
    const fr = !/^en/i.test(document.documentElement.lang);
    const choisir = (ch, en) => fr ? ch : en;
    const erreur = choisir("Informations du compte indisponibles pour le moment.", "Account information is temporarily unavailable.");
    const attendre = choisir("Vérification du compte…", "Checking the account…");
    vue = { session: attendre, offre: attendre };
    peindre();
    try {
      const r = await fetch("/recette/session-compte", {
        headers: { Authorization: "Bearer " + jeton }, credentials: "same-origin", cache: "no-store", redirect: "error",
      });
      if (n !== requeteCourante || lireSession()?.serveur?.jeton !== jeton) return;
      if (r.status === 401) {
        vue = { session: choisir("Session expirée. Reconnecte-toi au compte de recette.", "Session expired. Sign in to your test account again."), offre: erreur };
        peindre();
        return;
      }
      if (!r.ok) throw new Error("session-indisponible");
      const s = await r.json();
      if (n !== requeteCourante || lireSession()?.serveur?.jeton !== jeton || !s.connecte) return;
      const roles = s.roles.length ? s.roles.join(", ") : choisir("non renseignés", "not available");
      const p = document.createElement("p");
      p.id = "compte-technique-commun";
      p.textContent = "Compte technique KermicLab : " + session.identifiant + " · Référence : " + s.id
        + " · Rôles : " + roles + " · Courriel de test : "
        + (s.courriel?.endsWith("@" + mode + ".kermiclab.online") ? s.courriel : "non renseigné");
      if (mode === "preprod") {
        const retour = document.querySelector("#bascule-classique a");
        if (retour) {
          retour.setAttribute("href", "/classique");
          retour.textContent = choisir("Revenir à Classique", "Return to Classic");
        }
      }
      document.body.prepend(p);
      vue = {
        session: choisir("Connecté : ", "Signed in: ") + session.identifiant + choisir(" · Rôles : ", " · Roles: ") + roles,
        offre: s.offre ? choisir("Offre actuelle : ", "Current plan: ") + s.offre
          : s.etatOffre === "absente" ? choisir("Aucune offre n’est renseignée.", "No plan is recorded.") : erreur,
      };
      peindre();
    } catch {
      if (n !== requeteCourante || lireSession()?.serveur?.jeton !== jeton) return;
      vue = { session: erreur, offre: erreur };
      peindre();
    }
  };
  const initialiser = () => { ajouterCourriel(); decorerConnexions(); void montrer(); };
  window.addEventListener("pageshow", initialiser);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialiser, { once: true });
  else initialiser();
}

export function integrerComptePilote(colle, mode = "") {
  if (mode === "") return colle;
  if (mode !== "preprod" && mode !== "recette") throw new Error("Mode de compte pilote invalide");
  const config = "{hote:V8,mode:" + JSON.stringify(mode) + "}";
  const garde = 'if(n.pathname==="/admin"||n.pathname.startsWith("/admin/"))';
  const ancre = colle.indexOf(garde);
  if (ancre < 0 || !colle.slice(0, ancre).includes("accesRecetteAutorise(e,t)") || colle.split(garde).length !== 2) {
    throw new Error("Point d’insertion après Access non reconnu");
  }
  const route = 'const comptePilote=await servirComptePilote(e,n,r,t,J2,EE,' + config + '); if(comptePilote)return comptePilote;';
  const statique = "let[a,c]=s;return new Response";
  if (colle.split(statique).length !== 2) throw new Error("Point d’insertion HTML non reconnu");
  return colle.replace(garde, route + garde).replace(statique,
    'let[a,c]=s; const pageComptePilote=servirPageComptePilote(e,n,o,a,c,EE,' + config + '); if(pageComptePilote)return pageComptePilote; return new Response') +
    "\n" + modeComptePilote.toString() + "\n" + servirComptePilote.toString() + "\n" + afficherSessionPilote.toString() + "\n" + servirPageComptePilote.toString() +
    "\n" + styleComptePilote.toString() + "\n";
}

export function styleComptePilote() {
  return `
.qa-page-compte { width:100%; max-width:790px; margin-inline:auto; padding:clamp(16px,4vw,36px); }
.qa-page-compte .note-locale { border-radius:12px; }
.qa-page-compte #compte-options-connexion { padding: clamp(14px,3vw,22px); border:1px solid var(--bord); background:var(--surface-2); border-radius:16px; margin-bottom:22px; }
.qa-page-compte #compte-options-connexion .actions { display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; }
.qa-page-compte #compte-options-connexion .actions button { position:relative; flex:0 0 54px; width:54px; height:54px; min-height:54px; display:inline-grid; place-items:center; padding:0; border-radius:14px; border:1px solid #d5d9e3; background:#fff; color:#111; box-shadow:0 1px 3px #0001; }
.qa-page-compte #compte-options-connexion .actions button:hover { border-color:var(--accent); background:#f6f7fb; }
.qa-page-compte #compte-options-connexion .actions button:focus-visible { outline:2px solid var(--accent); outline-offset:3px; }
.qa-page-compte .qa-provider-logo { width:27px; height:27px; pointer-events:none; }
.qa-page-compte .qa-provider-note { margin-top:10px; }
.qa-page-compte #compte-creation > p:first-child { font-size:1.04rem; color:var(--texte); }
.qa-page-compte .famille-points { margin-block:12px 20px; color:var(--texte-2); }
.qa-page-compte #formulaire-compte-creer, .qa-page-compte #formulaire-compte-connexion { padding:clamp(14px,3vw,24px); border:1px solid var(--bord); background:var(--surface); border-radius:16px; gap:8px; }
.qa-page-compte .formulaire-profil input:is([type=text],[type=email],[type=password]) { width:100%; min-width:0; min-height:48px; font-size:1rem; box-sizing:border-box; }
.qa-page-compte .formulaire-profil input[hidden], .qa-page-compte .formulaire-profil label[hidden], .qa-page-compte .formulaire-profil p[hidden] { display:none !important; }
.qa-page-compte .erreur-champ:empty { display:none; }
.qa-page-compte #liaison-creer, .qa-page-compte #liaison-ouvrir { background:var(--accent-doux); color:var(--texte); padding:12px 14px; border-radius:12px; display:flex; gap:8px; align-items:flex-start; }
.qa-page-compte #liaison-creer input, .qa-page-compte #liaison-ouvrir input { flex:none; margin-top:4px; }
.qa-page-compte .formulaire-profil button[type=submit] { min-height:46px; }
.qa-page-compte #compte-ouvert .compte-bloc { border-block-start:1px solid var(--bord); padding-block-start:16px; margin-block-start:16px; }
`;
}

export function servirPageComptePilote(requete, url, ressource, type, gzip, securite, config) {
  const mode = modeComptePilote(url, config);
  if (!mode ||
      requete.method !== "GET" || !type.startsWith("text/html") ||
      !["/index.html", "/maquette-parcours", "/maquette-parcours/compte"].includes(ressource)) return null;
  const html = new Response(Uint8Array.from(atob(gzip), c => c.charCodeAt(0))).body
    .pipeThrough(new DecompressionStream("gzip"));
  const headers = new Headers(securite);
  headers.set("content-type", type);
  const accueil = ressource === "/index.html" || ressource === "/maquette-parcours";
  const classique = ressource === "/index.html";
  let anglais = false;
  return new HTMLRewriter().on("html", {
    element(el) { anglais = /^en(?:-|$)/i.test(el.getAttribute("lang") ?? ""); },
  }).on("head", {
    element(el) { el.append('<meta name="kermiclab-compte-pilote" content="' + mode + '">', { html: true }); },
  }).on("body", {
    element(el) {
      if (mode === "recette" && accueil) {
        const titre = anglais ? "Choose an experience" : "Choisir une expérience";
        const texte = classique ? (anglais ? "Switch to New" : "Passer à Nouvelle")
          : (anglais ? "Return to Classic" : "Revenir à Classique");
        el.prepend('<nav id="bascule-experience" aria-label="' + titre + '"><a href="'
          + (classique ? "/new" : "/old") + '">' + texte + '</a></nav>', { html: true });
      }
      el.append('<script defer src="/recette/session-compte.js"></script>', { html: true });
    },
  }).transform(new Response(html, { headers }));
}
