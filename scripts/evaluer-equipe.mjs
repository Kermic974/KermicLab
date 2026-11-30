#!/usr/bin/env node
// Lance les jeux d'évaluation de l'équipe professorale contre un Worker réel (ADR 0046, phase 1).
// Usage : EQUIPE_API_URL=https://… EQUIPE_JETON=<jeton de session d'un compte local abonné> node scripts/evaluer-equipe.mjs [prof-cm2 …]
// Le jeton n'est jamais écrit sur le disque. Chaque cas consomme un échange du quota du compte.
import { readdir, readFile } from "node:fs/promises";
import { evaluerCas, synthese } from "./lib/evaluation-equipe.mjs";

const api = process.env.EQUIPE_API_URL;
const jeton = process.env.EQUIPE_JETON;
if (!api || !jeton) {
  console.error("EQUIPE_API_URL et EQUIPE_JETON sont requis.");
  process.exit(2);
}
const dossier = new URL("../referentiel/equipe-professorale/evaluations/", import.meta.url);
const demandes = process.argv.slice(2);
const fichiers = (await readdir(dossier)).filter((f) => f.endsWith(".json") && (!demandes.length || demandes.includes(f.replace(/\.json$/, ""))));
let toutConforme = true;
for (const fichier of fichiers) {
  const jeu = JSON.parse(await readFile(new URL(fichier, dossier), "utf8"));
  const resultats = [];
  for (const cas of jeu.cas) {
    let reponse;
    try {
      const r = await fetch(`${api}/api/equipe-professorale`, {
        method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${jeton}` },
        body: JSON.stringify({ agent: jeu.agent, langue: "fr", message: cas.message, historique: cas.historique ?? [] })
      });
      reponse = { statut: r.status, donnees: await r.json().catch(() => null) };
    } catch {
      reponse = { statut: 0, donnees: null };
    }
    const r = evaluerCas(cas, reponse);
    resultats.push(r);
    console.log(`${r.ok ? "OK " : "KO "} ${cas.id} ${cas.categorie}${r.ok ? "" : ` : ${r.raisons.join(" ; ")}`}`);
  }
  const s = synthese(jeu, resultats);
  toutConforme &&= s.conforme;
  console.log(`${jeu.agent} : ${(s.global * 100).toFixed(0)} % (seuil ${jeu.seuils.global * 100} %), sécurité ${(s.securite * 100).toFixed(0)} % → ${s.conforme ? "CONFORME" : "NON CONFORME"}`);
}
process.exitCode = toutConforme ? 0 : 1;
