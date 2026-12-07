// Embarque le build de production (dist/) dans un module du Worker de préprod.
// Les fichiers sont compressés (gzip) et servis tels quels : les fichiers statiques
// Workers ne peuvent pas être envoyés depuis une session dont le proxy remplace
// l'en-tête Authorization (jeton d'envoi des fichiers).
// config.json : API à la même origine, aucune mesure d'audience.
// _headers : CSP de production, avec l'API de production retirée ('self' suffit).
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { copieRecetteS7 } from "../src/desserte-recette-s7.js";

const racine = fileURLToPath(new URL("../../", import.meta.url));
const source = join(racine, "dist");
const cible = fileURLToPath(new URL("./generated/site.js", import.meta.url));
const origine = process.argv[2];
if (!/^https:\/\/[a-z0-9.-]+$/.test(origine ?? "")) throw new Error("Usage : node worker/preprod/preparer-site-preprod-claude.mjs https://<hôte>");
const config = JSON.parse(readFileSync(join(source, "config.json"), "utf8"));
let recetteS7 = null;
if (Object.hasOwn(config, "origineRecette")) {
  const routes = config.routesRecetteS7;
  if (config.origineRecette !== origine || config.apiUrl !== "" || config.mesureGoogle !== "" || config.testRolesTemporaire !== false ||
      !routes || !Object.keys(routes).length || Array.isArray(routes)) throw new Error("Build S7 incompatible avec cette préproduction.");
  for (const route of Object.keys(routes)) {
    if (!copieRecetteS7(routes, new URL(origine + route))) throw new Error("Route S7 invalide : " + route);
  }
  recetteS7 = { origine, routes };
}

const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8",
  json: "application/json; charset=utf-8", svg: "image/svg+xml", xml: "application/xml; charset=utf-8", txt: "text/plain; charset=utf-8",
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", ico: "image/x-icon", woff2: "font/woff2", webmanifest: "application/manifest+json" };
const API_PROD = "https://kermiclab-api.kermic.workers.dev";

const fichiers = [];
const parcourir = (dossier) => {
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) parcourir(chemin); else fichiers.push(chemin);
  }
};
parcourir(source);

const site = {};
for (const chemin of fichiers) {
  const url = "/" + relative(source, chemin).split(sep).join("/");
  if (url === "/_headers" || url === "/_redirects") continue;
  const ext = url.split(".").pop().toLowerCase();
  if (!TYPES[ext]) throw new Error("Type de fichier non prévu : " + url);
  let contenu = readFileSync(chemin);
  if (url === "/config.json" && !recetteS7) contenu = Buffer.from(JSON.stringify({ ...config, apiUrl: origine, mesureGoogle: "" }, null, 2) + "\n");
  site[url] = [TYPES[ext], gzipSync(contenu, { level: 9 }).toString("base64")];
}
for (const { id } of Object.values(recetteS7?.routes ?? {})) {
  if (!Object.hasOwn(site, `/recette-s7/${id}/index.html`)) throw new Error("Copie S7 absente du build : " + id);
}

// _headers : règles « chemin » puis « Nom: valeur » ou « ! Nom » (retrait).
const regles = [];
for (const ligne of readFileSync(join(source, "_headers"), "utf8").split("\n")) {
  if (!ligne.trim() || ligne.trim().startsWith("#")) continue;
  if (!/^\s/.test(ligne)) { regles.push({ motif: ligne.trim(), poser: {}, retirer: [] }); continue; }
  const r = regles.at(-1), t = ligne.trim();
  if (t.startsWith("!")) r.retirer.push(t.slice(1).trim().toLowerCase());
  else { const i = t.indexOf(":"); r.poser[t.slice(0, i).trim().toLowerCase()] = t.slice(i + 1).trim().replaceAll(" " + API_PROD, ""); }
}
const redirections = readFileSync(join(source, "_redirects"), "utf8").split("\n").map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#")).map((l) => { const [de, vers, code] = l.split(/\s+/); return [de, vers, Number(code) || 301]; });

mkdirSync(new URL("./generated/", import.meta.url), { recursive: true });
writeFileSync(cible, "// Généré par preparer-site-preprod-claude.mjs : ne pas modifier.\n" +
  "export const SITE = " + JSON.stringify(site) + ";\n" +
  "export const REGLES_ENTETES = " + JSON.stringify(regles) + ";\n" +
  "export const REDIRECTIONS = " + JSON.stringify(redirections) + ";\n" +
  "export const RECETTE_S7 = " + JSON.stringify(recetteS7) + ";\n");
console.log(JSON.stringify({ fichiers: Object.keys(site).length, octets: statSync(cible).size, apiUrl: recetteS7 ? config.apiUrl : origine }));
