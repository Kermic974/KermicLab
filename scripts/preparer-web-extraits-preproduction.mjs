// Fabrique un paquet de recette, hors dist/ et sans téléchargement ni identifiants Cloudflare.
// Appeler avec le build public (sans catalogue privé). Le paquet n'est jamais publié par la CI.
import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { basename, extname, join, relative, resolve } from "node:path";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";

const [, , destination] = process.argv;
if (!destination || resolve(destination).startsWith(resolve("dist") + "/") || resolve(destination) === resolve("dist")) {
  throw new Error("Usage : node scripts/preparer-web-extraits-preproduction.mjs /tmp/paquet-recette-03");
}
await mkdir(destination, { recursive: true });

const CHUNK = 32768;
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png" };
const poids = [];
const actifs = {};
const valeurs = [];
function empaqueter(nom, contenu) {
  const zip = gzipSync(contenu, { level: 9 }).toString("base64");
  const prefixe = createHash("sha256").update(nom).digest("hex").slice(0, 20);
  const cles = [];
  for (let i = 0; i < zip.length; i += CHUNK) {
    const cle = `r03-${prefixe}-${i / CHUNK}`;
    cles.push(cle);
    valeurs.push({ key: cle, value: zip.slice(i, i + CHUNK) });
  }
  poids.push([nom, contenu.length, zip.length]);
  return cles;
}
const JSONS = new Set(["agents.json", "equipe-professorale.json", "reperes-nationaux.json", "spheres.json",
  "trophees.json", "labs.json", "positionnement.json", "calendrier-scolaire.json"]);
const chemins = (await readdir("dist", { withFileTypes: true })).filter((f) =>
  f.isFile() && (/\.(?:js|css)$/.test(f.name) || JSONS.has(f.name) || f.name === "index.html"))
  .map(({ name }) => join("dist", name));
for (const sousDir of ["agents", "equipe", "i18n"]) {
  chemins.push(...(await readdir(join("dist", sousDir), { withFileTypes: true }))
    .filter((f) => f.isFile() && types[extname(f.name)]).map((f) => join("dist", sousDir, f.name)));
}
for (const fichier of chemins.sort()) {
  let contenu = await readFile(fichier);
  if (basename(fichier) === "index.html") contenu = Buffer.from(contenu.toString()
    .replace(/^.*static\.cloudflareinsights\.com.*$/m, "").replace(/^.*src="audience\.js".*$/m, ""));
  const cle = "/" + relative("dist", fichier);
  actifs[cle] = [types[extname(fichier)], empaqueter(cle, contenu)];
}

const catalogue = (await import("../worker/src/generated/catalogue.js")).CATALOGUE;
const fiches = new Set(["fractions", "pythagore"]);
const maquettes = catalogue.index.maquettes.filter(({ id }) => fiches.has(id));
if (maquettes.length !== 2) throw new Error("Catalogue public de recette incomplet");
const mini = { index: { ...catalogue.index, maquettes }, pages: Object.fromEntries([...fiches].map((id) => [id, catalogue.pages[id]])) };

const boot = `
import app from "./scripts/lib/web-extraits-preproduction.mjs";
const actifs=${JSON.stringify(actifs)};
export default { fetch(requete, env, ctx) {
  return app.fetch(requete, { ...env, ASSETS: { async fetch(r) {
    const chemin=new URL(r.url).pathname;
    const a=actifs[chemin==="/" ? "/index.html": chemin];
    if(!a)return new Response(null,{status:404});
    const parts=await Promise.all(a[1].map(cle=>env.ACTIFS.get(cle,"text")));
    if(parts.some(x=>x===null))return new Response(null,{status:503});
    const zip=Uint8Array.from(atob(parts.join("")),c=>c.charCodeAt(0));
    const stream=new Blob([zip]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Response(r.method==="HEAD" ? null : stream,{headers:{"content-type":a[0]}});
  } } },ctx);
} };`;
const sorties = await build({
  stdin: { contents: boot, resolveDir: process.cwd(), sourcefile: "recette-03.mjs" },
  write: false, bundle: true, minify: true, platform: "browser", format: "esm",
  plugins: [{ name: "catalogue-public-borne", setup(builder) {
    const filtres = { catalogue: "CATALOGUE", "guide-donnees": "GUIDE_DONNEES", "metiers-agents": "METIERS_AGENTS" };
    builder.onResolve({ filter: /generated\/(catalogue|guide-donnees|metiers-agents)\.js$/ },
      (a) => ({ path: basename(a.path, ".js"), namespace: "recette-03" }));
    builder.onLoad({ filter: /.*/, namespace: "recette-03" },
      (a) => ({ contents: `export const ${filtres[a.path]}=${JSON.stringify(a.path === "catalogue" ? mini : {})};` }));
  } }],
});
const module = Buffer.from(sorties.outputFiles[0].contents);
const clesWorker = empaqueter("worker/interne", module);
const sha256 = createHash("sha256").update(module).digest("hex");
await writeFile(join(destination, "recette-03.worker.mjs"), module);
await writeFile(join(destination, "recette-03.valeurs.ndjson"), valeurs.map((v) => JSON.stringify(v)).join("\n") + "\n");
await writeFile(join(destination, "recette-03.manifeste.json"), JSON.stringify({ sha256, clesWorker, actifs: Object.keys(actifs).length, poids }, null, 2));
