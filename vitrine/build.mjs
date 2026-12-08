import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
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
  await publierLandingPages(depot, dist, true);

  const collection = join(dist, "LandingPages");
  const pages = (await readdir(collection)).filter((nom) => nom.endsWith(".html"));
  if (pages.length !== 15) throw new Error("La collection doit contenir 15 pages, dont les histoires en BD.");
  for (const nom of pages) {
    const chemin = join(collection, nom);
    const html = await readFile(chemin, "utf8");
    // Les liens entre modules restent relatifs et viennent de la même source.
    // Seule la destination du logo change dans la copie destinée à la vitrine.
    let raccorde = html.replace(/(<a\s+class="brand"\s+href=")[^"]*"/i, '$1/"');
    if (!raccorde.includes('class="brand" href="/"')) {
      raccorde = html.replace(/<body\b[^>]*>/i, '$&<header><div class="wrap bar"><a class="brand" href="/">Retour à la vitrine KermicLab</a></div></header>');
    }
    if (!raccorde.includes('class="brand" href="/"')) throw new Error(`Retour vitrine absent : ${nom}`);
    await writeFile(chemin, raccorde);
  }
  console.log(`Vitrine construite dans ${relative(depot, dist)} : accueil et ${pages.length} pages reprises.`);
} catch (error) {
  await rm(dist, { recursive: true, force: true });
  throw error;
}

