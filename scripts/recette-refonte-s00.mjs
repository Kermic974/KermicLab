import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = 'fe32052bb5c3c8d8a164c3c4f42f71b377e93150';
const suites = ['profil', 'famille-worker', 'professeur-worker', 'configuration', 'financier', 'web-research-profils'];
const appPaths = ['web', 'worker', 'tests', 'scripts', 'package.json', 'package-lock.json', ':(exclude)scripts/recette-refonte-s00.mjs'];
const git = (...args) => spawnSync('git', args, { encoding: 'utf8' });
const head = git('rev-parse', 'HEAD').stdout?.trim();
if (!head) throw new Error('Lancer la recette depuis la racine du dépôt.');
const ancestor = git('merge-base', '--is-ancestor', base, head);
const clean = git('diff', '--quiet', base, '--', ...appPaths);
const untracked = git('ls-files', '--others', '--exclude-standard', '--', ...appPaths);
if (ancestor.status !== 0 || clean.status !== 0 || untracked.status !== 0 || untracked.stdout?.trim()) {
  throw new Error('La référence S00 exige le code, les tests et le lockfile non modifiés du commit ' + base + '.');
}

const env = Object.fromEntries(['PATH', 'Path', 'SystemRoot', 'SYSTEMROOT', 'ComSpec', 'TEMP', 'TMP', 'TMPDIR', 'HOME', 'USERPROFILE', 'LANG'].filter(k => process.env[k] !== undefined).map(k => [k, process.env[k]]));
const run = args => spawnSync(process.execPath, args, { encoding: 'utf8', env, timeout: 120000, maxBuffer: 8 * 1024 * 1024 });
const build = run(['scripts/build.mjs']);
const tests = run(['--test', '--test-reporter=tap', ...suites.map(s => 'tests/unit/' + s + '.test.mjs')]);
const counts = Object.fromEntries(['tests', 'pass', 'fail', 'skipped'].map(k => [k, Number(tests.stdout?.match(new RegExp('^# ' + k + ' (\\d+)$', 'm'))?.[1] ?? 0)]));
const ok = build.status === 0 && tests.status === 0 && counts.pass > 0 && counts.pass === counts.tests && counts.fail === 0 && counts.skipped === 0;
const e = x => String(x ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const steps = [
  ['Parent', 'Ouvrir Famille, sélectionner un enfant fictif et relever la disponibilité des réglages et l’origine de ses droits.'],
  ['Enfant', 'Ouvrir son propre profil. Vérifier ce qui est lisible ou modifiable et si une demande d’accord est possible.'],
  ['Prof', 'Ouvrir Classes et une classe fictive, relever les actions visibles et vérifier la séparation avec Famille.'],
  ['Solo', 'Ouvrir Profil et Offre, relever les limites affichées, leur unité et toute indication de remise à zéro.'],
  ['Admin', 'Lire Apparence, Rôles, Souscriptions et Harness. Noter où se règle chaque valeur et si la valeur appliquée est identifiable. Ne rien enregistrer.'],
];
// Dossier privé à nom imprévisible : un nom fixe dans le dossier temporaire partagé peut être préempté (CodeQL js/insecure-temporary-file).
const target = process.argv[2] ?? join(mkdtempSync(join(tmpdir(), 'kermiclab-s00-')), 'reference.html');
writeFileSync(target, `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KermicLab • S00</title><style>body{font:1rem/1.6 system-ui;color:#17233c;background:#eef3f8;margin:0}main{max-width:56rem;margin:auto;padding:2rem}section{background:white;border:1px solid #c8d3df;border-radius:1rem;padding:1.2rem;margin:1rem 0}code{overflow-wrap:anywhere}li{margin:.65rem 0}small{color:#344767}</style><main><p>KERMICLAB · PR 507 · RECETTE DE RÉFÉRENCE</p><h1>S00 · Point de départ</h1><p>Code de référence : <code>${base}</code><br>Commit du lancement : <code>${e(head)}</code><br>Exécution : ${new Date().toISOString()}</p><section><h2>Vérifications automatisées</h2><p>Build : ${build.status === 0 ? 'réussi' : 'non réussi'}. ${counts.pass}/${counts.tests} tests réussis, ${counts.fail} échecs, ${counts.skipped} ignorés. ${ok ? 'Contrôles automatisés réussis.' : 'Contrôles automatisés non validés.'}</p><p>Suites : ${suites.map(e).join(', ')}.</p></section><section><h2>Revue humaine en préproduction · à exécuter</h2><p>Utiliser uniquement un environnement et des comptes fictifs isolés. Noter pour chaque parcours le réglage visible, sa source et ce que le compte peut réellement faire. Capturer les écrans sans nom, adresse, secret ou conversation.</p><ol>${steps.map(([role, step]) => '<li><strong>' + e(role) + '</strong> : ' + e(step) + ' <small>Non exécuté par ce script.</small></li>').join('')}</ol></section><section><h2>Comparatif</h2><p>S00 constitue le N−1 des jalons suivants. Aucune comparaison ni capture réelle n’est générée par ce contrôle automatisé.</p></section></main></html>\n`);
console.log(JSON.stringify({ base, head, verdictAutomatise: ok ? 'reussi' : 'non-valide', build: build.status, tests: counts, revueConnectee: 'non-executee', rapport: target }));
if (!ok) {
  console.error(build.error?.message ?? build.stderr ?? '');
  console.error(tests.error?.message ?? tests.stderr ?? '');
  process.exitCode = 1;
}
