// This wrapper is for the preview Worker only. It delegates sessions and access to its upstream.
export function createPreprodNavigation(original) {

const HOST = "kermiclab-preprod.kermic.workers.dev";
const CHOOSER = "/recette/personas";
const MODERN_CHOOSER = "/maquette-parcours/comptes-recette";
const SCRIPT = "/_preprod/bascule-experience.js";
const BRIDGE = "/_preprod/ouvrir-classique";
const SLUG = "[a-z0-9][a-z0-9-]*";
const CLASSIC = new RegExp("^/classique/(" + SLUG + ")/$");
const CLASSIC_CANONICAL = new RegExp("^/recette/personas/(" + SLUG + ")/$");
const LAUNCH = new RegExp("^(/recette/personas/" + SLUG + "/connexion)\\?maquette=[a-z0-9-]+$");
const modernHtml = /^\/maquette-parcours(?:\/[a-z][a-z0-9-]*\/?|\/?$)$/;
const CLIENT = `(() => {
  const launch = document.getElementById("ouvrir-classique");
  if (launch) { launch.requestSubmit(); return; }
  const box = document.getElementById("bascule-classique");
  if (!box) return;
  let profile = null;
  try { profile = sessionStorage.getItem("kermiclab:maquette:recette"); } catch {}
  if (!profile || !/^[a-z0-9][a-z0-9-]*$/.test(profile)) return;
  const link = box.querySelector("a");
  link.href = "/_preprod/ouvrir-classique?profil=" + encodeURIComponent(profile);
  link.textContent = "Passer à 1 · Classique";
  const tip = document.getElementById("presentation-experiences");
  if (!tip) return;
  const flag = "kermiclab:preprod:intro-experiences:v1:" + profile;
  const step = [...tip.querySelectorAll("[data-step]")];
  const go = n => {
    step.forEach((s,i) => { s.hidden = i !== n; });
  };
  const show = () => { go(0); tip.hidden = false; };
  const close = () => {
    try { localStorage.setItem(flag,"1"); } catch {}
    tip.hidden = true;
  };
  tip.querySelector("[data-next]").addEventListener("click", () => go(1));
  tip.querySelector("[data-back]").addEventListener("click", () => go(0));
  tip.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click",close));
  const classic = tip.querySelector("[data-classique]");
  classic.href = link.getAttribute("href");
  classic.addEventListener("click",close);
  const replay = document.querySelector("[data-revoir-experiences]");
  if(replay) replay.addEventListener("click",show);
  const profileLink = document.querySelector("[data-profil-classique]");
  if(profileLink) profileLink.href = link.getAttribute("href");
  let seen = false;
  try { seen = localStorage.getItem(flag) === "1"; } catch {}
  if (!seen && typeof recetteConnexion !== "undefined" && recetteConnexion.active && recetteConnexion.account === profile) {
    recetteConnexion.request("/api/famille/moi").then(() => {
      if (sessionStorage.getItem("kermiclab:maquette:recette") === profile) show();
    }).catch(() => {});
  }
})();`;

function scoped(request, path) {
  const url = new URL(request.url);
  url.pathname = path;
  return new Request(url, request);
}
function launchForm(action, label) {
  return '<form method="post" action="' + action + '"><button type="submit">' + label + '</button></form>';
}
function switcher(kind, profile) {
  const start = '<nav class="wrap" aria-label="Expériences de préproduction"><a href="/">Tous les profils</a> · ';
  if (kind === "classic") {
    return start + '<span aria-current="page">1 · Classique</span> · ' + (profile ? launchForm("/recette/personas/" + profile + "/connexion?maquette=accueil","Passer à 2 · Parcours") : '<a href="/new">2 · Parcours</a>') + '</nav>';
  }
  return start + '<span aria-current="page">2 · Parcours</span> · <div id="bascule-classique"><a href="/">Choisir un profil pour 1 · Classique</a></div></nav><script defer src="' + SCRIPT + '"></script>';
}
function experienceIntro(isProfile) {
  const panel = '<aside hidden class="wrap" id="presentation-experiences" aria-labelledby="titre-experiences"><h2 id="titre-experiences">Deux façons d’ouvrir KermicLab</h2>'
    + '<div data-step><p>Tu es dans Parcours, la nouvelle expérience. Classique reste accessible avec le même compte de test.</p><button type="button" data-next>Suivant</button> <button type="button" data-close>Passer</button></div>'
    + '<div data-step hidden><p>Retrouve ce choix dans <a href="/new/compte#experience-kermiclab">Mon profil → Expérience KermicLab</a>.</p><a data-classique href="/">Essayer Classique</a> · <button type="button" data-close>Rester dans Parcours</button> · <button type="button" data-back>Précédent</button></div></aside>';
  const account = '<section class="wrap" id="experience-kermiclab"><h2>Expérience KermicLab</h2><p>Tu es dans Parcours. Change d’expérience avec ton compte de test.</p><a data-profil-classique href="/">Ouvrir Classique</a> · <button type="button" data-revoir-experiences>Revoir l’aide</button></section>';
  return (isProfile ? account : '') + panel;
}
function html(response, rewriter) {
  const headers = new Headers(response.headers);
  const enc = (headers.get("content-encoding") || "").toLowerCase();
  if (enc && enc !== "gzip") return response;
  const body = enc === "gzip" ? response.body.pipeThrough(new DecompressionStream("gzip")) : response.body;
  headers.delete("content-encoding");
  headers.delete("content-length");
  headers.delete("etag");
  headers.set("cache-control", "private, no-store");
  return rewriter.transform(new Response(body, { status: response.status, statusText: response.statusText, headers }));
}
function jump(url, response, path) {
  const target = new URL(url);
  target.pathname = path;
  const headers = new Headers(response.headers);
  for (const n of ["content-type","content-encoding","content-length","etag"]) headers.delete(n);
  headers.set("location", target.href);
  headers.set("cache-control", "private, no-store");
  return new Response(null, {status:302, headers});
}
return {
  ...original,
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.hostname !== HOST || request.method !== "GET") return original.fetch(request, env, ctx);
    const path = url.pathname;
    if (path === BRIDGE) {
      const profile = url.searchParams.get("profil") || "";
      if (request.headers.get("sec-fetch-site") !== "same-origin" || !new RegExp("^" + SLUG + "$").test(profile)) {
        return new Response("Ouvrez ce parcours depuis la préproduction.",{status:403});
      }
      const gate = await original.fetch(scoped(request,CHOOSER),env,ctx);
      if (gate.status !== 200 || !gate.headers.get("content-type")?.includes("text/html")) return gate;
      const body = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Ouvrir Classique · KermicLab préprod</title></head><body><main><h1>Ouvrir l’expérience classique</h1><form id="ouvrir-classique" method="post" action="/recette/personas/' + profile + '/connexion"><button type="submit">Continuer avec ce compte de test</button></form><p><a href="/">Tous les profils</a></p></main><script defer src="' + SCRIPT + '"></script></body></html>';
      return new Response(body,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"private,no-store","x-robots-tag":"noindex, nofollow","referrer-policy":"same-origin","content-security-policy":"default-src 'none'; script-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"}});
    }
    if(path === SCRIPT) {
      // The script holds no identities or tokens. Its access follows the existing recipe script.
      const prior = await original.fetch(scoped(request,"/maquette-parcours/connexion.js"),env,ctx);
      if (prior.status !== 200 || !/javascript/.test(prior.headers.get("content-type") || "")) return prior;
      const headers = new Headers(prior.headers);
      for (const n of ["content-encoding","content-length","etag"]) headers.delete(n);
      headers.set("cache-control", "private, no-store");
      return new Response(CLIENT,{headers});
    }
    const chooser = ["/",CHOOSER,MODERN_CHOOSER].includes(path);
    const classic = path === "/classique" || path === "/classique/" || path.startsWith("/classique/");
    const modern = path === "/new" || path === "/new/" || path.startsWith("/new/");
    let source = path;
    if (path === "/") source = CHOOSER;
    else if (path === "/classique" || path === "/classique/") source = "/";
    else if (classic) source = "/recette/personas/" + path.slice("/classique/".length);
    else if (path === "/new" || path === "/new/") source = "/maquette-parcours";
    else if (modern) source = "/maquette-parcours/" + path.slice("/new/".length);
    const response = await original.fetch(source === path ? request : scoped(request,source),env,ctx);
    if (response.status !== 200 || !response.headers.get("content-type")?.includes("text/html") || !response.body) return response;
    const former = CLASSIC_CANONICAL.exec(path);
    if (former) return jump(url,response,"/classique/" + former[1] + "/");
    if (!chooser && modernHtml.test(path)) return jump(url,response,path.replace("/maquette-parcours","/new"));
    if (chooser) {
      return html(response,new HTMLRewriter()
        .on("main > header.intro", { element(el) {
          el.append('<p>Pour chaque compte de test, choisis <b>1 · Classique</b> ou <b>2 · Parcours</b> (expérience cible).</p><nav aria-label="Découvrir sans profil"><a href="/classique">Aperçu classique</a> · <a href="/new">Aperçu Parcours</a></nav>', { html: true });
        } })
        .on("form[method=post]", { element(el) {
          const match = LAUNCH.exec(el.getAttribute("action") || "");
          if (match) el.after(launchForm(match[1],"Ouvrir en 1 · Classique"), { html: true });
        } })
        .on('form[action*="/connexion?maquette="] button', { element(el) {
          el.append(" · 2 Parcours");
          const label = el.getAttribute("aria-label");
          if (label) el.setAttribute("aria-label", label + " · 2 Parcours");
        } }));
    }
    const profile = CLASSIC.exec(path)?.[1];
    if (profile || path==="/classique" || path==="/classique/" || (modern && modernHtml.test(source) && source !== MODERN_CHOOSER)) {
      return html(response,new HTMLRewriter().on("body",{element(el){el.prepend(switcher(classic?"classic":"modern",profile)+(modern?experienceIntro(source==="/maquette-parcours/compte"):""),{html:true});}}));
    }
    return response;
  },
};
}
