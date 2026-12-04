import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";
import { jouerProjetCinqAgents } from "../tests/helpers/lia-cinq-agents.mjs";

const destination = process.argv[2] && resolve(process.argv[2]);
const vers = destination && relative(resolve("dist"), destination);
if (!destination || !destination.endsWith(".html") || (!vers.startsWith(".." + sep) && vers !== "..")) {
  throw new Error("Usage : node scripts/recette-lia-cinq-agents.mjs /tmp/recette-lia-cinq-agents.html (hors dist)");
}
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const style = `
:root{color-scheme:light;--text:#142f34;--muted:#415758;--teal:#08634f;--border:#b8d2ca;--light:#e8f4ee}
*{box-sizing:border-box}body{margin:0;background:#f0f6f5;color:var(--text);font:1rem/1.58 system-ui,sans-serif}
main{width:min(69rem,100%);margin:auto;padding:clamp(1rem,4vw,2.75rem)}
h1,h2,h3,p{margin:0}h1{font-size:clamp(1.9rem,5vw,3rem);line-height:1.13;margin:.45rem 0}h2{font-size:1.25rem;margin-bottom:.5rem}
.tag{color:var(--teal);font-weight:750}.muted{color:var(--muted)}p+p{margin-top:.55rem}
section{padding:1rem;margin:1rem 0;background:white;border:1px solid var(--border);border-radius:.9rem}
.grille{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.8rem}article{min-width:0;background:#f1f6f5;border-radius:.65rem;padding:.75rem}
ol.fil{padding-left:0;list-style:none}li.tour{margin:.85rem 0}details{border-top:1px solid var(--border);padding:.3rem 0}
summary{cursor:pointer;min-height:44px;padding:.45rem 0;font-weight:650}summary:focus-visible{outline:2px solid var(--teal);outline-offset:2px}
.question{margin:.45rem 0 .65rem;padding:.6rem .75rem;border-radius:.6rem;background:#eef2fa}
.reponse{overflow-wrap:anywhere;padding:.6rem .75rem;border-left:4px solid var(--teal);background:var(--light);border-radius:.5rem}
blockquote{border-left:3px solid var(--border);padding-left:.6rem;margin:.5rem 0 .25rem;overflow-wrap:anywhere}sup{color:var(--teal);margin-left:.3em}
@media(max-width:44rem){.grille{grid-template-columns:minmax(0,1fr)}}
`;
const hash = createHash("sha256").update(style).digest("base64");
let reseau = 0;
const fetchInitial = globalThis.fetch;
globalThis.fetch = async () => { reseau++; throw new Error("Réseau interdit"); };
let traces;
try { traces = await jouerProjetCinqAgents(); } finally { globalThis.fetch = fetchInitial; }
if (reseau || traces.length !== 4 || traces.some(({ cas, statut, donnees, schemas }) => statut !== 200 || donnees.notion !== cas.notion ||
      donnees.agent !== "lia" || donnees.destinataires?.consultes?.join() !== cas.id || schemas.join() !== "avis_agent,reponse_lia")) {
  throw new Error("Discussion de recette incohérente");
}
const fil = traces.map(({ cas, donnees }, i) => `<li class="tour"><details${i===0 ? " open" : ""}><summary>${i+1}. ${esc(cas.discipline)}</summary>
<p class="question"><strong>Élève fictif :</strong> ${esc(cas.question)}</p>
<div class="reponse"><h3>Lia · réponse présentée</h3>${donnees.segments.map((s) => `<p>${esc(s.texte)}${s.notes.map((n)=>`<sup aria-label="Source ${n}">[${n}]</sup>`).join("")}</p>`).join("")}</div>
${donnees.avis.map((a) => `<details><summary>Avis effectivement reçu dans ce test : ${esc(a.nom)}</summary><blockquote>${esc(a.texte)}</blockquote><p class="muted">Identifiant validé par le Worker : ${esc(a.agent)}.</p></details>`).join("")}</details></li>`).join("");
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'sha256-${hash}'; base-uri 'none'; form-action 'none'"><meta name="robots" content="noindex,nofollow">
<title>KermicLab · Lia et quatre professeurs</title><style>${style}</style></head>
<body><main><header><p class="tag">KermicLab · Recette complémentaire 04 · Revue humaine</p><h1>Lia et les quatre professeurs</h1>
<p>Une discussion autour d’une affiche sur l’eau. Quatre tours sur la vraie route Lia, avec des réponses de modèle simulées et aucun accès réseau.</p></header>
<section><h2>Pourquoi Lia a nommé « Lina »</h2><div class="grille"><article><h3>Avant · contre-test réel à 2 500</h3>
<p>Sur les fractions, le rapport serveur atteste un seul avis, celui de Maths au collège. La réponse nomme pourtant « Lina, ta professeure de CM2 ». C’est un vrai personnage du catalogue, mais pas un agent consulté sur ce tour.</p>
<p>La formulation figurait exactement comme exemple dans le prompt système de Lia. La validation vérifiait A1, mais ne contrôlait pas le nom écrit en texte libre. Le routage n’est pas à l’origine de ce nom.</p></article>
<article><h3>Après · correctif de recette</h3><p>Le nom-exemple a disparu, et Lia ne reçoit que les identifiants et le texte des avis. Les noms des auteurs sont rendus depuis les identifiants du serveur, à côté des vrais avis, pas à l’intérieur des paragraphes.</p>
<p>Le cas original est testé : une attribution nommée à Lina entraîne le repli catalogue, l’avis Maths reste attribué à Maths. Ce contrôle ciblé n’est pas une garantie contre toute paraphrase inventée.</p></article></div></section>
<section><h2>Un fil, cinq participants</h2><p>Lia reste l’interlocutrice. Les quatre professeurs participent chacun sur une notion de leur matière, un par tour. Aucun changement de quota ni de compétence. Ce n’est pas un débat simultané entre quatre professeurs.</p><ol class="fil">${fil}</ol></section>
<section><h2>Relecture dans cet ordre</h2><ol><li>Lire d’abord la réponse de Lia : deux paragraphes brefs, avec repères de citation à la fin.</li>
<li>Ouvrir chaque avis et vérifier l’accord entre la matière, l’auteur réellement consulté et le propos affiché.</li>
<li>Confirmer « Je valide la recette Lia + 4 professeurs » ou signaler le tour qui pose problème. Aucun compte ni réglage n’est nécessaire pour relire. Le test ne valide pas encore cette discussion avec Haiku ni le cas de reprise « racine carrée ».</li></ol></section>
</main></body></html>\n`;
await mkdir(dirname(destination), { recursive: true });
await writeFile(destination, html);
