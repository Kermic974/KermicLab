import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { lireCorpusExperiencesControle } from "./check-experiences.mjs";
import { empreinteDefinitionExperience } from "./lib/experiences-export.mjs";
import { cheminsPublication } from "./lib/experiences-publication-depot.mjs";
import { creerLecteurPreuvesPublication } from "./lib/experiences-publication-preuves.mjs";
import { creerVerificateurCouverturePilote } from "./lib/experiences-publication-couverture.mjs";
import { verifierPropositionPublication } from "./lib/experiences-publication.mjs";
import { releverEvolutionAnnexePilote, verifierPropositionEvolutionAnnexe } from "./preparer-evolution-annexe-pilote-s6.mjs";

const [, , commande, ...surplus] = process.argv;
if (!["--check", "--write"].includes(commande) || surplus.length) {
  throw new Error("Usage : node scripts/preparer-publication-pilote-s6.mjs --check|--write");
}
const cwd = process.cwd(), fichier = join(cwd, cheminsPublication.manifeste);
const { rapport: rapportCorpus, experiences, fermetures } = await lireCorpusExperiencesControle(cwd);
if (rapportCorpus.errors) throw new Error("Corriger les erreurs du corpus S6 avant de préparer la sélection.");
const perimetre = JSON.parse(await readFile(join(cwd, cheminsPublication.perimetre), "utf8"));
const source = { path: "docs/experiences/publication-s6.md", anchor: "selection-proposee-du-pilote" };
const parEntree = new Map();
const comparer = (a, b) => a < b ? -1 : a > b ? 1 : 0;
for (const { objet, location, signature } of experiences.values()) {
  if (!location.startsWith("experiences/objets/pilote/")) continue;
  const slug = objet.provenance?.migration?.slug;
  const sources = perimetre.entries.filter(e => e.id === slug);
  if (sources.length !== 1 || objet.status !== "review") throw new Error("Sélection historique du pilote incompatible : " + objet.id);
  const { kind, id } = sources[0], cle = kind + ":" + id;
  if (!parEntree.has(cle)) parEntree.set(cle, { kind, id, units: [], exclusions: [] });
  parEntree.get(cle).units.push({
    experience: { id: objet.id, version: objet.version },
    mode: "legacy-review",
    definitionSha256: empreinteDefinitionExperience(objet),
    sourceSignature: signature,
    justification: source
  });
}
const entrees = [...parEntree].sort(([a], [b]) => comparer(a, b)).map(([, e]) => e);
for (const e of entrees) e.units.sort((a, b) => comparer(a.experience.id, b.experience.id));
const sourceEvolutionRevision = "65b50b51f742ca9355c33c3109a364ff1e9e0f95";
const manifeste = { formatVersion: 1, sourceRevision: perimetre.sourceRevision, sourceEvolutionRevision,
  adoption: { status: "proposed", source }, entries: entrees };
verifierPropositionPublication({ manifeste, perimetre, experiences, rapportCorpus });
const lecteur = creerLecteurPreuvesPublication(cwd), revisionInventaires = await lecteur.instantane();
const evolution = await lecteur.lireEvolutionAnnexe(sourceEvolutionRevision, revisionInventaires);
verifierPropositionEvolutionAnnexe(evolution, await releverEvolutionAnnexePilote(cwd, { annexeFigee: perimetre, lecteurCourant: lecteur }));
await creerVerificateurCouverturePilote({ lecteur })({ entrees, perimetre, experiences, fermetures, revisionInventaires });
const json = JSON.stringify(manifeste, null, 2) + "\n";
if (commande === "--write") await writeFile(fichier, json, { flag: "wx" });
else if ((await readFile(fichier, "utf8")).replace(/\r\n/g, "\n") !== json) throw new Error("Le manifeste proposé diffère du corpus préparé.");
console.log(`Proposition S6 contrôlée (${entrees.length} entrées, ${entrees.reduce((n, e) => n + e.units.length, 0)} définitions).`);
