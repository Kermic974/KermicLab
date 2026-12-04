import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";
import { jouerRecetteCinqBrave } from "../tests/helpers/lia-cinq-brave.mjs";

const destination = process.argv[2] && resolve(process.argv[2]);
const vers = destination && relative(resolve("dist"), destination);
if (!destination || !destination.endsWith(".html") || (!vers.startsWith(".." + sep) && vers !== "..")) {
  throw new Error("Usage : node scripts/recette-lia-cinq-brave.mjs /tmp/recette-lia-cinq-brave.html (hors dist)");
}
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const style = `
:root{color-scheme:light;--text:#142f34;--muted:#415758;--teal:#08634f;--border:#b8d2ca;--light:#e8f4ee}*{box-sizing:border-box}
body{margin:0;background:#f0f6f5;color:var(--text);font:1rem/1.58 system-ui,sans-serif}
main{width:min(68rem,100%);margin:auto;padding:clamp(1rem,4vw,2.7rem)}
h1,h2,h3,p{margin:0}h1{font-size:clamp(1.9rem,5vw,2.9rem);line-height:1.13;margin:.45rem 0}h2{font-size:1.25rem}
.tag{color:var(--teal);font-weight:750}.muted{color:var(--muted)}p+p{margin-top:.55rem}
section{padding:1rem;margin:1rem 0;background:white;border:1px solid var(--border);border-radius:.9rem}
.grille{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.8rem;margin-top:.7rem}article{min-width:0;background:#f1f6f5;border-radius:.65rem;padding:.75rem}
summary{cursor:pointer;min-height:44px;padding:.45rem 0;font-weight:650}summary:focus-visible{outline:2px solid var(--teal);outline-offset:2px}
table{width:100%;border-collapse:collapse;line-height:1.35;margin-top:.6rem}td,th{border-bottom:1px solid var(--border);padding:.45rem;text-align:left;overflow-wrap:anywhere}
.question{margin:.5rem 0;padding:.6rem .75rem;border-radius:.6rem;background:#eef2fa}
.reponse{overflow-wrap:anywhere;margin-top:.7rem;padding:.65rem .75rem;border-left:4px solid var(--teal);background:var(--light);border-radius:.5rem}
@media(max-width:44rem){.grille{grid-template-columns:minmax(0,1fr)}td,th{font-size:.87rem;padding:.35rem}}
`;
const hash = createHash("sha256").update(style).digest("base64");
const bilan = await jouerRecetteCinqBrave();
const positif = bilan.find((x) => x.id === "accord");
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'sha256-${hash}'; base-uri 'none'; form-action 'none'">
<meta name="robots" content="noindex,nofollow"><title>KermicLab · Lia et Brave V1</title><style>${style}</style></head>
<body><main><header><p class="tag">KermicLab · Suite de la recette à cinq · 4 décembre 2026</p>
<h1>Brave sans attendre Haiku</h1><p>Vraie route Lia et vrai code d’index. Réponses du modèle et du fournisseur Brave simulées. Ce HTML n’envoie aucune requête.</p></header>
<section><h2>Avant vs maintenant</h2><div class="grille"><article><h3>Avant · Haiku pouvait bloquer Brave</h3><p>Lors du pilote réel, la demande explicite est passée en repli avant d’atteindre la recherche Brave.</p></article>
<article><h3>Maintenant · enrichissement contrôlé</h3><p>Mêmes réponses et avis. Pas de Brave pendant la discussion. À la demande explicite sur les fractions, le skill rend les liens sans passer par le modèle. Le complément éditorial V2 reste distinct. Le résumé reprend le fil sans autre recherche.</p></article></div></section>
<section><h2>Parcours complet · huit tours</h2>
${positif.tours.map(({ cas, donnees }, i) => `<details${i===0 ? " open" : ""}><summary>${i+1}. ${esc(cas.discipline)}</summary>
<p class="question"><strong>Élève fictif :</strong> ${esc(cas.question)}</p>
<div class="reponse"><h3>${cas.mode === "web" ? "Skill de recherche Web" : "Lia"}</h3>${(donnees.segments ?? []).map((x)=>`<p>${esc(x.texte)}</p>`).join("")}
${cas.mode === "web" ? "<p>Exécution autonome : aucun appel Haiku pour ce tour.</p>" : ""}</div>
${cas.mode === "web" ? "" : donnees.avis?.length ? `<p class="muted">Avis reçu : ${esc(donnees.avis[0].nom)}.</p>` : `<p class="muted">Résumé de Lia sans nouvelle consultation.</p>`}
${donnees.sourcesWeb?.length ? `<div class="grille"><article><h3>À explorer · Brave V1</h3><p>${donnees.sourcesWeb.length} lien d’essai sur <strong>${esc(donnees.sourcesWeb[0].domaine)}</strong>. Adresse fictive volontairement non cliquable. Ni titre ni extrait fournisseur ne rejoignent la réponse ou sa génération.</p></article>
<article><h3>Complément éditorial · V2</h3><p>${esc(donnees.complementV2.reponse)}</p><p class="muted">${esc(donnees.complementV2.citations[0].titre)} · ${esc(donnees.complementV2.citations[0].editeur)}.</p></article></div>`
: '<p class="muted">Pas de recherche Web sur ce tour.</p>'}</details>`).join("")}</section>
<section><h2>Les contrôles observés</h2><table><thead><tr><th scope="col">Scénario</th><th scope="col">Brave simulé</th><th scope="col">Liens V1</th><th scope="col">Citations V2</th></tr></thead><tbody>
${bilan.map((x)=>`<tr><th scope="row">${esc(x.titre)}</th><td>${x.appels}</td><td>${x.liens}</td><td>${x.corpus}</td></tr>`).join("")}</tbody></table>
<p>Sur chaque scénario, la discussion et le résumé restent inchangés. Le tour Web passe par le skill et ne génère ni réponse ni avis Haiku. Le doublon, le lien hors domaine et le paramètre de suivi sont écartés. Aucun lien ou extrait Brave n’est transmis au modèle ni enregistré dans la base.</p></section>
<section><h2>Validation humaine</h2><ol><li>Vérifier que la relance « Et pourquoi prends-tu la racine carrée ? » reste dans Pythagore et explique le passage de 100 à 10 cm.</li><li>Ouvrir « Demande Web » et vérifier les deux blocs. Sans accord, ou après révocation, ils disparaissent. En cas de panne Brave, le corpus subsiste.</li><li>Ouvrir « Résumé final » : la réponse doit reprendre les quatre matières et l’exemple de Pythagore, sans refaire de recherche ni citer un extrait Brave. Les huit derniers tours Lia sont la borne du résumé, sans envoi de l’archive.</li><li>Ces preuves sont simulées, modèle et Brave. Le test Haiku à 2 500 jetons reste à exécuter. Aucun compte ni réglage pour ce HTML.</li></ol></section>
</main></body></html>\n`;
await mkdir(dirname(destination), { recursive: true });
await writeFile(destination, html);
