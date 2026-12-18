import { cp, mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { publierLandingPages } from "../scripts/lib/landing-pages.mjs";

const dossier = dirname(fileURLToPath(import.meta.url));
const depot = resolve(dossier, "..");
const dist = join(dossier, "dist");
await rm(dist, { recursive: true, force: true });
try {
  await mkdir(dist, { recursive: true });
  await cp(join(dossier, "site"), dist, { recursive: true });
  const showcase = join(dist, "showcase");
  await mkdir(showcase);
  for (const nom of ["index.html", "vitrine.css"]) {
    await cp(join(dossier, "site", nom), join(showcase, nom));
  }
  await publierLandingPages(depot, dist, true);

  const collection = join(dist, "landing");
  await rename(join(dist, "LandingPages"), collection);
  const pages = (await readdir(collection)).filter((nom) => nom.endsWith(".html"));
  if (pages.length !== 15) throw new Error("La collection doit contenir 15 pages, dont les histoires en BD.");
  for (const nom of pages) {
    const chemin = join(collection, nom);
    const html = await readFile(chemin, "utf8");
    // Les liens entre modules restent relatifs et viennent de la même source.
    // Les liens sont relatifs. La copie de préproduction relie le logo à /showcase et l’entrée applicative au sélecteur de préprod.
    let raccorde = html.replace(/(<a\s+class="brand"\s+href=")[^"]*"/i, '$1/showcase/"');
    if (!raccorde.includes('class="brand" href="/showcase/"')) {
      raccorde = html.replace(/<body\b[^>]*>/i, '$&<header><div class="wrap bar"><a class="brand" href="/showcase/">Retour à la vitrine KermicLab</a></div></header>');
    }
    if (!raccorde.includes('class="brand" href="/showcase/"')) throw new Error(`Retour vitrine absent : ${nom}`);
    if (nom === "bien-demarrer.html") {
      const prod = "https://www.kermiclab.online/#compte";
      if (!raccorde.includes(prod)) throw new Error("Lien applicatif source absent.");
      // En production (déploiement Pages), le lien applicatif reste celui de la production ;
      // la copie de préproduction le raccorde au sélecteur de préprod.
      if (process.env.KERMICLAB_VITRINE_PROD !== "1") {
        raccorde = raccorde.replaceAll(prod, "https://kermiclab-preprod.kermic.workers.dev/");
      }
    }
    await writeFile(chemin, raccorde);
  }
  console.log(`Vitrine construite dans ${relative(depot, dist)} : accueil et ${pages.length} pages reprises.`);
} catch (error) {
  await rm(dist, { recursive: true, force: true });
  throw error;
}

