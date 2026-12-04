import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { preparerScenarioExtraits } from "../tests/helpers/web-extraits-scenario.mjs";

const STYLE = `
:root{color-scheme:light;--encre:#192c2c;--secondaire:#435858;--fond:#eef4f1;--papier:#fff;--bord:#cbd8d3;--accent:#0f674f;--doux:#e5f4ec}
*{box-sizing:border-box}
body{margin:0;background:var(--fond);color:var(--encre);font:1rem/1.55 system-ui,sans-serif}
main{width:min(72rem,100%);margin:auto;padding:clamp(1rem,4vw,3rem)}
header{border-bottom:1px solid var(--bord);padding-bottom:1.25rem}
h1,h2,h3,p{margin:0}
h1{font-size:clamp(1.9rem,5vw,3rem);line-height:1.12;margin:.45rem 0 .65rem}
h2{font-size:1.25rem}
header p,.intro,.aide{max-width:65ch;color:var(--secondaire)}
.badge{display:inline-block;background:var(--doux);color:#144f3d;border:1px solid #a9ccbd;border-radius:20rem;padding:.2rem .65rem;font-size:.85rem;font-weight:650}
.intro{margin:1rem 0}
.grille{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;align-items:start}
section{min-width:0;background:var(--papier);border:1px solid var(--bord);border-radius:1rem;padding:1rem}
details{border-top:1px solid var(--bord);margin-top:.7rem}
summary{cursor:pointer;color:var(--encre);font-weight:700;padding:.65rem .15rem;min-height:44px}
summary:focus-visible{outline:3px solid var(--accent);outline-offset:3px;border-radius:.2rem}
.resultat{padding:.15rem .15rem .8rem}
h3{font-size:.875rem;color:var(--secondaire);margin:.1rem 0 .3rem}
.complement{background:var(--doux);border-left:4px solid var(--accent);border-radius:.5rem;padding:.7rem .8rem;margin-top:.7rem}
.complement ul{margin:.5rem 0 0;padding-left:1.2rem}
.provenance{display:block;color:var(--secondaire);font-size:.9rem;overflow-wrap:anywhere}
.absence{border-left:4px solid #8a9b94;padding:.45rem .7rem;margin-top:.7rem;color:var(--secondaire)}
.aide{margin-top:1rem;font-size:.9rem}
@media(max-width:44rem){.grille{grid-template-columns:minmax(0,1fr)}}
`;
const cas = [
  ["autorise", "Consentement accordé"],
  ["refus", "Sans consentement"],
  ["revocation", "Consentement retiré pendant la synthèse"],
];
const echapper = (valeur) => String(valeur).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c]);

async function relever() {
  const traces = [];
  let tentatives = 0;
  const fetchInitial = globalThis.fetch;
  globalThis.fetch = async () => { tentatives++; throw new Error("Réseau interdit pendant la génération de la recette"); };
  try {
    for (const [agent, nom] of [["lia", "Lia · avec avis Maths"], ["professeur", "Professeur de maths · en direct"]]) {
      const parcours = { agent, nom, traces: [] };
      for (const [id, titre] of cas) {
        const { db, jouer, appelsV2 } = await preparerScenarioExtraits();
        try {
          const retirer = () => db.sqlite.exec("UPDATE familles_liens SET recherche_web = 0");
          if (id === "refus") retirer();
          const r = await jouer({ lia: agent === "lia", ...(id === "revocation" ? { incident: retirer } : {}) });
          const reponse = r.donnees.texte ?? r.donnees.reponse;
          const complement = r.donnees.complementV2 ?? null;
          if (r.statut !== 200 || !reponse || (id === "autorise") !== Boolean(complement) ||
              appelsV2.length !== (id === "refus" ? 0 : 1)) {
            throw new Error(`Recette incohérente : ${agent}/${id}`);
          }
          parcours.traces.push({ id, titre, reponse, complement });
        } finally { db.sqlite.close(); }
      }
      traces.push(parcours);
    }
    if (tentatives) throw new Error("La recette a tenté d'ouvrir une connexion");
    return traces;
  } finally { globalThis.fetch = fetchInitial; }
}

function rendreTrace({ id, titre, reponse, complement }) {
  const sources = complement?.citations.map((c) => `<li><strong>${echapper(c.titre)}</strong>
          <span class="provenance">${echapper(c.editeur)} · Consulté le ${echapper(c.consulteeLe.slice(0, 10))}</span>
          <span class="provenance">${echapper(c.url)} (adresse fictive, non cliquable)</span></li>`).join("");
  return `<details data-cas="${id}"${id === "autorise" ? " open" : ""}>
      <summary>${echapper(titre)}</summary>
      <div class="resultat">
        <h3>Réponse de l’agent</h3><p class="reponse">${echapper(reponse)}</p>
        ${sources ? `<div class="complement"><h3>Complément avec citation V2</h3>
        <p>${echapper(complement.reponse)}</p><ul>${sources}</ul></div>`
          : '<p class="absence">Aucune citation externe. La réponse de l’agent reste disponible.</p>'}
      </div>
    </details>`;
}

export async function genererRecetteCitationsV2() {
  const traces = await relever();
  const hash = createHash("sha256").update(STYLE).digest("base64");
  return `<!doctype html>
<html lang="fr"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'sha256-${hash}'; base-uri 'none'; form-action 'none'">
<meta name="robots" content="noindex,nofollow">
<title>Citations V2 · Recette KermicLab</title><style>${STYLE}</style></head>
<body><main>
<header><span class="badge">Recette KermicLab · Données fictives</span>
<h1>Citations Web V2</h1>
<p>Question testée : « Comment comprendre les fractions ? »</p></header>
<p class="intro">Ouvre un scénario pour comparer les réponses de Lia et du professeur. Le complément est séparé de la réponse de l’agent. Après un refus ou un retrait du consentement, il n’apparaît pas.</p>
<div class="grille">${traces.map(({ agent, nom, traces: casAgent }) => `<section aria-labelledby="titre-${agent}" data-agent="${agent}">
<h2 id="titre-${agent}">${echapper(nom)}</h2>
${casAgent.map(rendreTrace).join("\n")}
</section>`).join("\n")}</div>
<p class="aide">Résultats enregistrés depuis les vraies routes du Worker avec modèle simulé. Cette page ne relance aucun agent et ne contacte ni le Web ni Brave.</p>
</main></body></html>\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const sortie = process.argv[2];
  if (!sortie) throw new Error("Indique un fichier de sortie hors du dossier de déploiement.");
  await mkdir(dirname(sortie), { recursive: true });
  await writeFile(sortie, await genererRecetteCitationsV2(), "utf8");
  console.log(sortie);
}
