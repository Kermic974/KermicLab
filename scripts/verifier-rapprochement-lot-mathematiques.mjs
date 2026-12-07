import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { lstat, readFile, realpath } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { extraireUnitesGabarit } from "./relever-unites-gabarit.mjs";
import { FICHIER_RELEVE_PUBLIC } from "./lib/releve-perimetre-public.mjs";
import { lireFichiersRevision } from "./lib/referentiel-historique.mjs";

const ANNEXE = "experiences/perimetre-migration-v1.json";
export const PROPOSITION_RAPPROCHEMENT = "docs/experiences/rapprochement-lot-mathematiques.proposition.json";
const decoder = new TextDecoder("utf-8", { fatal: true });
const sha256LF = texte => createHash("sha256").update(texte.replace(/\r\n/g, "\n")).digest("hex");
const etats = ["direct-propose", "a-arbitrer", "sans-cible"];

function verifierChamps(objet, champs, ou) {
  assert.deepEqual(Object.keys(objet).sort(), champs.sort(), "Champs inattendus : " + ou);
}

function elementUnique(liste, predicat, ou) {
  const lignes = liste.filter(predicat);
  assert.equal(lignes.length, 1, "Entrée absente ou ambiguë : " + ou);
  return lignes[0];
}

function preuveExercice({ type, question, choix, bonne, explication, reponse, unite, solution }) {
  assert.ok(type === "qcm" || type === "nombre", "Format hors de ce lot.");
  return type === "qcm"
    ? { type, question, choix, bonne, explication }
    : { type, question, reponse, ...(unite === undefined ? {} : { unite }), solution };
}

export async function lireRapprochementMathematiques(racine, proposition) {
  const depot = await realpath(racine);
  async function lire(path) {
    const fichier = resolve(depot, path);
    assert.ok(await realpath(fichier) === fichier && (await lstat(fichier)).isFile(), "Fichier régulier requis : " + path);
    return decoder.decode(await readFile(fichier));
  }
  async function lireJSON(path) {
    return JSON.parse(await lire(path));
  }

  const [lot, annexe, releve] = await Promise.all([
    proposition ?? lireJSON(PROPOSITION_RAPPROCHEMENT), lireJSON(ANNEXE), lireJSON(FICHIER_RELEVE_PUBLIC)
  ]);
  verifierChamps(lot, ["formatVersion", "status", "sourceRevision", "fiches"], PROPOSITION_RAPPROCHEMENT);
  assert.equal(lot.formatVersion, 1);
  assert.equal(lot.status, "proposed", "Le lot doit rester une proposition.");
  assert.equal(lot.sourceRevision, annexe.sourceRevision, "Révision de l’annexe différente.");
  assert.equal(releve.formatVersion, 1);
  assert.equal(releve.annexe.fichier, ANNEXE);
  assert.equal(releve.annexe.revision, lot.sourceRevision, "Le build doit utiliser la même annexe.");
  assert.ok(Array.isArray(lot.fiches) && lot.fiches.length > 0, "Fiches requises.");
  assert.equal(new Set(lot.fiches.map(fiche => fiche.id)).size, lot.fiches.length, "Fiche dupliquée.");

  const compteurs = Object.fromEntries(etats.map(etat => [etat, 0]));
  const sourcesAnnexees = [], fiches = [];
  for (const fiche of lot.fiches) {
    const { id, version, source, route, contexteMission, unites } = fiche;
    verifierChamps(fiche, ["id", "version", "source", "route", "contexteMission", "unites"], id);
    assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    const memeFiche = e => e.kind === "fiche" && e.id === id;
    const historique = elementUnique(annexe.entries, memeFiche, id + " dans l’annexe");
    const entree = elementUnique(releve.entrees, memeFiche, id + " dans le build");
    assert.equal(historique.discipline, "mathematiques");
    assert.equal(entree.etat, "inchange", "La fiche du build doit correspondre à l’annexe : " + id);
    assert.equal(historique.version, version);
    assert.equal(entree.construit.version, version);
    assert.equal(entree.construit.discipline, historique.discipline);
    assert.equal(route, `/maquettes/${id}?lang=fr`);
    const page = elementUnique(entree.construit.routes, e => e.langue === "fr" && e.route === route, route);
    assert.match(page.sha256LF, /^[a-f0-9]{64}$/);

    const path = `catalogue/${id}/contenu.json`;
    const fichePath = `catalogue/${id}/fiche.md`;
    const contenu = await lire(path);
    assert.deepEqual(source, { path, sha256LF: sha256LF(contenu) }, "Empreinte source différente : " + path);
    assert.deepEqual(entree.construit.sources, [
      source, { path: fichePath, sha256LF: sha256LF(await lire(fichePath)) }
    ], "Sources du build différentes des fichiers courants : " + id);
    for (const preuve of entree.construit.sources) {
      assert.deepEqual(elementUnique(historique.sources, s => s.path === preuve.path, preuve.path), preuve);
      sourcesAnnexees.push(preuve);
    }

    const donnees = JSON.parse(contenu);
    assert.deepEqual(contexteMission, donnees.situation.histoire, "Contexte de mission différent : " + id);
    const exercices = new Map(extraireUnitesGabarit(donnees, path).filter(u => u.format).map(u => [u.pointeur, u]));
    assert.equal(unites.length, exercices.size, "Couverture incomplète des exercices construits : " + id);
    const unitesObservees = [];
    for (const unite of unites) {
      const { pointeur, evenementV0, statut, cibles, preuve, justification } = unite;
      const ou = path + "#" + pointeur;
      verifierChamps(unite, ["pointeur", "evenementV0", "statut", "cibles", "preuve", "justification"], ou);
      const relevee = exercices.get(pointeur);
      assert.ok(relevee && !relevee.ancreSource && !relevee.legacyEventIdDeclare, "Pointeur absent, répété ou déjà ancré : " + ou);
      exercices.delete(pointeur);
      const exercice = pointeur.slice(1).split("/").reduce((o, cle) => o[cle], donnees);
      const prefixe = relevee.partie === "application.exercice" ? "app" : "defi";
      assert.equal(evenementV0, prefixe + "-" + (Number(pointeur.split("/").at(-1)) + 1));
      assert.deepEqual(preuve, preuveExercice(exercice), "Preuve d’exercice différente de la source : " + ou);
      assert.ok(etats.includes(statut), "État de proposition inconnu : " + ou);
      assert.ok(typeof justification === "string" && justification.trim(), "Justification requise : " + ou);
      assert.ok(Array.isArray(cibles), "Liste de cibles requise : " + ou);
      assert.equal(cibles.length, statut === "sans-cible" ? 0 : 1, "Nombre de cibles incompatible avec la proposition : " + ou);
      for (const cible of cibles) {
        verifierChamps(cible, ["id", "version"], ou);
        assert.match(cible.id, /^microskill\.mathematiques\.[a-z0-9]+(?:-[a-z0-9]+)*$/);
        assert.ok(historique.allowedTargets.includes(cible.id), "Cible hors annexe : " + cible.id);
        const canonique = await lireJSON("referentiel/objets/v0.5/mathematiques/" + cible.id + ".json");
        assert.equal(canonique.type, "microskill");
        assert.equal(canonique.status, "review", "État de la cible à requalifier : " + cible.id);
        assert.deepEqual(cible, { id: canonique.id, version: canonique.version }, "Référence de cible obsolète : " + cible.id);
      }
      compteurs[statut]++;
      unitesObservees.push({ ...unite, exercice });
    }
    fiches.push({ id, version, route, source, sourcesAnnexees: historique.sources,
      ciblesAutorisees: historique.allowedTargets, donnees, unites: unitesObservees });
  }
  const archives = await lireFichiersRevision(depot, lot.sourceRevision, sourcesAnnexees.map(s => s.path));
  for (const { path, sha256LF: attendue } of sourcesAnnexees) {
    assert.equal(sha256LF(decoder.decode(archives.get(path))), attendue, "Archive différente de l’annexe : " + path);
  }
  return { sourceRevision: lot.sourceRevision, compteurs, fiches };
}

export async function verifierRapprochementMathematiques(racine, proposition) {
  return (await lireRapprochementMathematiques(racine, proposition)).compteurs;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const rapport = await verifierRapprochementMathematiques(process.cwd());
    console.log(`Proposition vérifiée — ${rapport["direct-propose"]} rapprochements directs, ${rapport["a-arbitrer"]} arbitrages et ${rapport["sans-cible"]} exercices sans cible.`);
  } catch (e) {
    console.error("Rapprochement du lot mathématiques — " + e.message);
    process.exitCode = 1;
  }
}
