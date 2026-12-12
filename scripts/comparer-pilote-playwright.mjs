import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const comptes = ['tests', 'suites', 'pass', 'fail', 'cancelled', 'skipped', 'todo'];
const lire = (dossier, nom) => {
  const base = join(dossier, 'pilote-playwright-' + nom, 'preuves');
  const tap = readFileSync(join(base, 'resultats.tap'), 'utf8');
  const duree = Number(readFileSync(join(base, 'duree-ms.txt'), 'utf8').trim());
  const total = Object.fromEntries(comptes.map((cle) => {
    const m = [...tap.matchAll(new RegExp('^# ' + cle + ' (\\d+)\\r?$', 'gm'))];
    if (m.length !== 1) throw Error(nom + ' : compteur TAP absent ou ambigu (' + cle + ')');
    return [cle, Number(m[0][1])];
  }));
  const cas = [...tap.matchAll(/^([ \t]*)(ok|not ok) \d+ - (.+?)\r?$/gm)]
    .map((m) => JSON.stringify([m[1].length, m[2], m[3]]));
  if (!Number.isSafeInteger(duree) || duree < 1 || total.tests < 1 || cas.length < total.tests ||
      total.fail || total.cancelled || total.pass + total.skipped + total.todo !== total.tests) {
    throw Error(nom + ' : résultat incomplet ou échec');
  }
  return { total, cas, duree };
};

const dossier = process.argv[2] ?? 'rapports';
const serie = lire(dossier, 'serie');
const lots = [lire(dossier, 'lot-1'), lire(dossier, 'lot-2')];
for (const cle of comptes) {
  if (lots.reduce((s, lot) => s + lot.total[cle], 0) !== serie.total[cle]) {
    throw Error('Couverture différente : ' + cle);
  }
}
const inventaire = lots.flatMap((lot) => lot.cas).sort();
const temoin = serie.cas.sort();
if (inventaire.length !== temoin.length || inventaire.some((cas, i) => cas !== temoin[i])) {
  throw Error('Les noms ou les résultats TAP des cas diffèrent du témoin en série');
}
const cheminParallele = Math.max(...lots.map((lot) => lot.duree));
const secondes = (ms) => (ms / 1000).toFixed(1) + ' s';
console.log('### Couverture identique : ' + serie.total.tests + ' tests');
console.log('- ' + serie.total.pass + ' réussis, ' + serie.total.skipped + ' ignorés, ' + serie.total.todo + ' TODO.');
console.log('- Série : ' + secondes(serie.duree) + '; lot 1 : ' + secondes(lots[0].duree) + '; lot 2 : ' + secondes(lots[1].duree) + '.');
console.log('- Durée E2E parallèle théorique sur runners simultanés : ' + secondes(cheminParallele) +
  '; gain : ' + ((1 - cheminParallele / serie.duree) * 100).toFixed(1) + ' %.');
console.log('- Temps E2E cumulé des deux runners : ' + secondes(lots[0].duree + lots[1].duree) + '. La file et l’installation ne sont pas incluses.');
