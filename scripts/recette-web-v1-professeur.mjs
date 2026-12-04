import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { jouerRecetteProfesseurV1 } from "../tests/helpers/web-v1-professeur-scenario.mjs";

const style = `
:root{color-scheme:light;--papier:#f4f1ea;--encre:#172a2c;--sarcelle:#155c52;--bord:#cbd6d1}
*{box-sizing:border-box}body{margin:0;color:var(--encre);background:var(--papier);font:1rem/1.6 system-ui,sans-serif}
main{width:min(68rem,100%);margin:auto;padding:clamp(1rem,4vw,3rem)}header{background:#123a38;color:#fff;padding:clamp(1rem,4vw,2.5rem);border-radius:1.2rem}
h1,h2,h3,p{margin:0 0 .75rem}h1{font-size:clamp(1.7rem,5vw,3.2rem);line-height:1.08;max-width:22ch}h2{line-height:1.2}
.meta{text-transform:uppercase;letter-spacing:.11em;font-size:.78rem;font-weight:700;color:#c5f0d7}
section{margin-top:1.25rem;background:#fff;padding:clamp(1rem,3vw,1.55rem);border:1px solid var(--bord);border-radius:.85rem}
.grille,.cas{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem}
article{border:1px solid var(--bord);padding:.8rem;border-radius:.55rem}article p:last-child{margin:0}
.tag{color:var(--sarcelle);font-weight:750;font-size:.84rem;letter-spacing:.03em}
.caution{background:#fff4d8;border-left:.3rem solid #a36900;padding:.65rem .85rem}
label{display:flex;align-items:baseline;gap:.45rem;margin:.5rem 0}input{accent-color:var(--sarcelle)}
:focus-visible{outline:3px solid #34706e;outline-offset:3px}code{overflow-wrap:anywhere}li+li{margin-top:.45rem}
footer{margin-top:1.15rem;font-size:.88rem}@media(max-width:40rem){.grille,.cas{grid-template-columns:1fr}}
@media print{body,main,header{background:#fff;color:#111}.meta{color:#111}article{break-inside:avoid}}`.trim();

export async function genererRecetteProfesseurV1(revision) {
  if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error("Une révision Git exacte est requise.");
  const bilan = await jouerRecetteProfesseurV1();
  const empreinte = createHash("sha256").update(style).digest("base64");
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; style-src 'sha256-${empreinte}'; base-uri 'none'; form-action 'none'">
<title>Recette 02 · Professeur direct · KermicLab</title><style>${style}</style></head>
<body><main><header>
<p class="meta">KermicLab · Recette 02 · Relecture humaine</p>
<h1>Le professeur direct et les liens Web V1</h1>
<p>Comparatif avec la recette 01 et procédure du pilote réel.</p>
<p><strong>${bilan.length}/${bilan.length} cas hors ligne réussis</strong> · 0 appel réseau réel</p>
</header><section aria-labelledby="comparatif"><h2 id="comparatif">Recette 02 vs Recette 01</h2>
<div class="grille"><article><h3>01 · Rendu des compléments V2 (#489)</h3><p>Vérifiait que Lia et le professeur affichent, avec des données simulées, un complément V2 distinct, éphémère et attribué. Les références V2 n’étaient pas cliquables.</p></article>
<article><h3>02 · Politique des liens V1</h3><p>Vérifie le vrai parcours professeur direct et l’index V1 en local, avec modèle et moteur de recherche simulés. Le Worker renvoie des liens de découverte, pas des citations ni des extraits de pages.</p></article>
<article><h3>Ce qui ne change pas</h3><p>Pas d’activation Web en production ni de nouvelle source envoyée au modèle. Ce lot ne change pas le rendu validé en 01 et ne modifie aucun comportement en production.</p></article>
<article><h3>Ce qui reste à prouver</h3><p>Vrai Brave sur le professeur direct et ouverture des liens côté élève. Le pilote réel précédent (#482) ne couvrait que Lia et son avis Maths : huit cas, trois appels sur Lumni, modèle simulé.</p></article></div>
</section><section aria-labelledby="resultats"><h2 id="resultats">Résultats exécutés hors ligne</h2>
<p>Route <code>/api/equipe-professorale</code> et index V1 du dépôt, base SQLite en mémoire. La réponse pédagogique a été conservée dans chaque cas. Les appels notés ci-dessous sont interceptés ; aucun domaine n’est contacté.</p>
<div class="cas">${bilan.map(({ id, libelle, http, appels, liens }) => `<article data-cas="${id}"><h3>${libelle}</h3><p class="tag">HTTP ${http} · ${appels} appel simulé · ${liens} lien${liens > 1 ? "s" : ""}</p></article>`).join("")}</div>
<p>En cas autorisé, l’index ne reçoit que l’identifiant public de la notion, la langue, l’hôte exact et la limite. Aucun extrait ni URL du fournisseur n’a été transmis au modèle simulé. Le marqueur de conversation et les résultats fournisseur étaient absents de la base.</p>
</section><section aria-labelledby="manuel"><h2 id="manuel">Actions manuelles dans l’ordre</h2>
<p class="caution"><strong>À faire maintenant :</strong> relire les cas puis transmettre le verdict ici. Ne rien modifier dans Cloudflare. La validation du fichier n’autorise pas le pilote Brave.</p>
<ol>
<li><strong>Fusionner la #489 si elle est encore ouverte :</strong> GitHub → Pull requests → #489 → <em>Checks</em> → vérifier que les contrôles requis sont verts. Laisser le CODEOWNER valider si GitHub le demande, puis utiliser le bouton de fusion autorisé par le dépôt. Ne pas fusionner la PR recette 02 tant que sa base pointe vers la branche #489 ; elle sera revalidée contre <code>main</code>.</li>
<li><strong>Décider séparément du pilote :</strong> confirmer <code>www.lumni.fr</code> uniquement, trois appels fournisseur maximum, modèle simulé, comptes fictifs. Vérifier depuis le tableau de bord Brave le plafond et les modalités de conservation du plan, ainsi que l’usage autorisé des liens. Ne partager ni clé ni copie du tableau de bord contenant des secrets.</li>
<li><strong>Attendre le feu vert technique :</strong> je préparerai un Worker de recette avec le parcours professeur, protégé par Cloudflare Access et relié à sa base isolée. Vérifier qu’aucune version de production n’est ciblée. Le secret doit rester sur l’index privé de recette. Ne pas ouvrir l’index sur Internet, ne pas réutiliser de compte élève réel.</li>
<li><strong>Contrôler le rendu élève :</strong> à partir du lien privé que je transmettrai, se connecter via Access, choisir le compte fictif et <em>Maths, collège</em>. Vérifier d’abord qu’un tour sans accord parental donne une réponse sans liens. Après accord, demander une notion fictive de fractions ou de Pythagore selon le compteur affiché. Déplier les liens Web V1, ouvrir un lien en nouvel onglet et noter uniquement le verdict, l’hôte final et l’adéquation au niveau. Ne pas relancer pour fabriquer un nouvel appel.</li>
<li><strong>Clore le pilote :</strong> tester la révocation si le scénario peut être contrôlé sans dépasser le plafond ; sinon noter « non vérifié ». Je retirerai la liaison temporaire, arrêterai l’accès Web de recette et vérifierai le retour à l’état initial. Aucun passage à la recette 03 sans verdict sur la 02 et décision explicite sur ce qui reste non qualifié.</li>
</ol></section><section aria-labelledby="verdict"><h2 id="verdict">Verdict à nous transmettre</h2>
<label><input type="checkbox"> Le comparatif 02/01 est clair et sépare bien V1 de V2.</label>
<label><input type="checkbox"> Les cas d’arrêt, de quota et de révocation ne montrent aucun lien.</label>
<label><input type="checkbox"> J’ai repéré ce qui reste à vérifier avec le vrai fournisseur et dans le navigateur élève.</label>
<p>Répondre « Je valide la partie hors ligne de la recette 02 » ou indiquer le cas à corriger. Décision pilote séparée : « J’autorise le pilote professeur direct sur www.lumni.fr, trois appels maximum » ou « pas de pilote pour l’instant ». Ces cases ne sont ni enregistrées ni envoyées.</p>
</section><footer>Révision : <code>${revision}</code> · Fichier autonome · Aucun lien externe actif</footer></main></body></html>\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , chemin] = process.argv;
  if (!chemin) throw new Error("Usage : node scripts/recette-web-v1-professeur.mjs <fichier.html>");
  const revision = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  await writeFile(chemin, await genererRecetteProfesseurV1(revision));
}
