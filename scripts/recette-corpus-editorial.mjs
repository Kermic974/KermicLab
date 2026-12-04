import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";
import { CORPUS_INTERNE, PREUVE_DROIT_CORPUS } from "./lib/web-extraits-corpus-editorial.mjs";
import { jouerEditorial } from "../tests/helpers/web-extraits-editorial.mjs";
import { preparerScenarioExtraits } from "../tests/helpers/web-extraits-scenario.mjs";

const destination = process.argv[2] && resolve(process.argv[2]);
const cheminDist = destination && relative(resolve("dist"), destination);
if (!destination || !destination.endsWith(".html") || !cheminDist || (!cheminDist.startsWith(".." + sep) && cheminDist !== "..")) {
  throw new Error("Usage : node scripts/recette-corpus-editorial.mjs /tmp/kermiclab-recette-04.html (hors dist)");
}
const STYLE = `
:root{color-scheme:light;--text:#142e31;--muted:#415558;--border:#b8d0ca;--green:#006451;--light:#e6f4ee;--bg:#eff5f5}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:1rem/1.6 system-ui,sans-serif}
main{width:min(70rem,100%);margin:auto;padding:clamp(1rem,4vw,3rem)}header{padding-bottom:1.5rem;border-bottom:1px solid var(--border)}
h1,h2,h3,p{margin:0}h1{font-size:clamp(1.9rem,5vw,3rem);line-height:1.12;margin:.6rem 0}
h2{font-size:1.3rem;margin-bottom:.6rem}h3{font-size:1.02rem}.surtitle{color:var(--green);font-weight:750}
section{padding:1.15rem;margin-top:1rem;border:1px solid var(--border);border-radius:1rem;background:white}
.grille{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
article{min-width:0;background:var(--bg);border-radius:.7rem;padding:.85rem}article p{margin-top:.4rem}
.source{display:block;color:var(--muted);overflow-wrap:anywhere;font-size:.88rem}
blockquote{margin:.5rem 0;padding:.6rem .8rem;border-left:4px solid var(--green);background:var(--light)}
details{padding:.35rem 0;border-top:1px solid var(--border)}summary{cursor:pointer;min-height:44px;padding:.5rem 0;font-weight:650}
summary:focus-visible{outline:3px solid var(--green);outline-offset:2px}.ok{font-weight:750;color:var(--green)}li{margin:.3rem 0}
code{overflow-wrap:anywhere}.repere{color:var(--muted)}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:.45rem;vertical-align:top;border-bottom:1px solid var(--border)}
@media(max-width:44rem){.grille{grid-template-columns:minmax(0,1fr)}td,th{padding:.35rem;font-size:.92em}}@media print{body{background:white}main{padding:0}section,article{break-inside:avoid}}
`;
const echapper = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const casRefus = [
  ["sans-accord", "Sans accord parental"], ["hote-retire", "Domaine retiré de la liste"],
  ["hors-sujet", "Uniquement des passages hors sujet"], ["expire", "Fiche périmée"],
  ["non-approuve", "Passage absent du registre"], ["alteration", "Texte modifié après sélection éditoriale"],
  ["retire", "Passage déjà retiré"], ["retrait-en-cours", "Retrait du passage en cours de restitution"],
  ["revocation", "Accord parental retiré pendant le traitement"], ["fausse-citation", "Identifiant de citation inconnu"],
];
const nomAgent = (lia) => lia ? "Lia avec avis Maths" : "Professeur de maths en direct";
const nomNotion = (notion) => notion === "fractions" ? "Fractions (6e)" : "Pythagore (4e)";
const carte = (titre, reponse, complement) => `<article><h3>${echapper(titre)}</h3>
<p>Réponse de base : ${echapper(reponse)}</p><blockquote>${echapper(complement.reponse)}</blockquote>
${complement.citations.map((c) => `<p><strong>${echapper(c.titre)}</strong><br>${echapper(c.editeur)} · consultation ${echapper(c.consulteeLe.slice(0, 10))}<span class="source">${echapper(c.url)}</span></p>`).join("")}</article>`;
const avant = [];
const apres = [];
const refus = [];
let reseau = 0;
const fetchInitial = globalThis.fetch;
globalThis.fetch = async () => { reseau++; throw new Error("Réseau interdit"); };
try {
  for (const lia of [true, false]) {
    const { db, jouer } = await preparerScenarioExtraits();
    try {
      const r = await jouer({ lia });
      if (r.statut !== 200 || !r.donnees.complementV2) throw new Error("Référence 03 incohérente");
      avant.push(carte(nomAgent(lia), r.donnees.texte ?? r.donnees.reponse, r.donnees.complementV2));
    } finally { db.sqlite.close(); }
    for (const notion of ["fractions", "pythagore"]) {
      const r = await jouerEditorial({ lia, notion });
      if (r.statut !== 200 || r.donnees.complementV2?.reponse !== r.passage.texte) throw new Error("Attribution 04 incohérente");
      apres.push(carte(`${nomAgent(lia)} · ${nomNotion(notion)}`, r.donnees.texte ?? r.donnees.reponse, r.donnees.complementV2));
    }
  }
  for (const [cas, titre] of casRefus) {
    const resultats = [await jouerEditorial({ lia: true, cas }), await jouerEditorial({ lia: false, cas })];
    if (!resultats.every((r) => r.statut === 200 && (r.donnees.texte || r.donnees.reponse) && !r.donnees.complementV2)) throw new Error(`Repli incorrect : ${cas}`);
    refus.push(`<tr><th scope="row">${echapper(titre)}</th><td>${resultats[0].appelsV2.length}</td><td>${resultats[1].appelsV2.length}</td></tr>`);
  }
} finally { globalThis.fetch = fetchInitial; }
if (reseau) throw new Error("Tentative réseau");
const hash = createHash("sha256").update(STYLE).digest("base64");
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'sha256-${hash}'; base-uri 'none'; form-action 'none'">
<meta name="robots" content="noindex,nofollow"><title>KermicLab · Recette 04 vs 03</title><style>${STYLE}</style></head>
<body><main><header><p class="surtitle">KermicLab · Recette humaine · 04 / 07</p><h1>Des passages fictifs aux sources du catalogue</h1>
<p>Comparatif 04 vs 03 · Lia et professeur de maths · lecture hors ligne, sans compte.</p></header>
<section><h2>Ce qui change</h2><table><thead><tr><th scope="col">Point</th><th scope="col">03</th><th scope="col">04</th></tr></thead><tbody>
<tr><th scope="row">Sources</th><td>Fictives</td><td>Deux passages exacts des fiches publiques KermicLab, à une révision Git fixe.</td></tr>
<tr><th scope="row">Notions</th><td>Fractions (6e)</td><td>Fractions (6e) et Pythagore (4e).</td></tr>
<tr><th scope="row">Complément</th><td>Texte fixe du scénario</td><td>Le passage sélectionné est restitué tel quel, sans synthèse générative.</td></tr>
<tr><th scope="row">Dialogue</th><td>Modèle simulé</td><td>Modèle toujours simulé pour la réponse de base : qualité conversationnelle non testée.</td></tr>
<tr><th scope="row">Repli</th><td>Réponse préservée si un contrôle échoue</td><td>Même repli si un passage est expiré, modifié ou retiré du registre éditorial.</td></tr>
</tbody></table></section>
<section><h2>Recette 04 · 4 résultats observés</h2><p class="repere">Exécution locale des deux vraies routes Worker, avec comptes de test et date de recette fixe. Ce sont des traces API mises en page, pas des captures de Discussions.</p><div class="grille">${apres.join("")}</div></section>
<section><h2>Recette 03 · comparaison</h2><details><summary>Afficher les traces de référence sur les fractions</summary>
<p class="repere">Traces de la recette Worker de référence 03, rejouées localement.</p><div class="grille">${avant.join("")}</div></details></section>
<section><h2>Refus · 20 vérifications</h2><p class="ok">Réponse de base conservée, aucun complément ni citation affichable dans les 20 cas.</p>
<details><summary>Voir les traitements locaux par cas</summary><table><thead><tr><th scope="col">Cas</th><th scope="col">Lia</th><th scope="col">Prof.</th></tr></thead><tbody>${refus.join("")}</tbody></table>
<p class="repere">1 = passage reçu par le traitement local avant refus final. Aucun appel Brave, fournisseur de modèle ou téléchargement.</p></details></section>
<section><h2>Validation humaine</h2><ol>
<li>Dans la section 04, vérifier les parts égales en 6e, puis vérifier que Pythagore exige bien un triangle rectangle en 4e. Les deux parcours doivent attribuer le même passage pour un même sujet.</li>
<li>Pour contrôler la provenance, copier l’adresse de chaque fiche affichée sous le passage dans un onglet séparé, puis retrouver le texte dans le JSON source. La licence de la même révision est à l’adresse ci-dessous. Le HTML ne charge rien lui-même.</li>
<li>Vérifier le tableau des refus. Pour l’expiration, les deux fiches ont pour échéance le ${echapper(CORPUS_INTERNE[0].expireLe.slice(0, 10))} (UTC) dans cette recette.</li>
<li>Si ces preuves te conviennent, répondre « Je valide la recette 04 ». Si un passage est à retirer, donner son titre : il ne faut pas élargir le corpus pour compenser.</li>
</ol><p>Preuve éditoriale à revoir, dépôt public KermicLab : <span class="source">${echapper(PREUVE_DROIT_CORPUS)}</span></p>
<p>Aucun compte, clé ou réglage Cloudflare. Pas de source externe ni d’autorisation de mise en service. Un pilote conversationnel avec un vrai modèle exige un accord séparé sur son plafond.</p></section>
</main></body></html>\n`;
await mkdir(dirname(destination), { recursive: true });
await writeFile(destination, html);
