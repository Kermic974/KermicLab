import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { construire } from './construire.mjs';

const expectedParent = '2058e206a4383f705e33052ce6b527390e8ba799';
const expectedDigest = '7a213b7da2cacc535af85903c0c24730911c92c7066cc9955043bef61ffc6261';
const parent = execFileSync('git', ['cat-file', '-p', 'HEAD'], { encoding: 'utf8' }).match(/^parent ([0-9a-f]{40})$/m)?.[1];
if (parent !== expectedParent) throw Error('Candidat inattendu');
const rawConfig = JSON.parse(Buffer.from(process.env.QA531_CONFIG_B64 ?? '', 'base64').toString('utf8'));
if (rawConfig.name !== 'kermiclab-recette' ||
    rawConfig.account_id !== '3e94edb8f279feda66c17d296fec3dc7' ||
    rawConfig.main !== 'qa531-recette-2058e20.mjs' ||
    rawConfig.d1_databases?.length !== 1 ||
    rawConfig.d1_databases[0].database_name !== 'kermiclab-lia-recette-claude' ||
    rawConfig.services?.length !== 1 ||
    rawConfig.services[0].service !== 'kermiclab-stripe-recette-claude' ||
    rawConfig.ai?.binding !== 'LIA_REAL_AI') throw Error('Cible hors recette');
const { module, empreinte } = construire({hote:'kermiclab-recette.kermic.workers.dev',proprietaire:process.env.QA531_PROPRIETAIRE,comptePilote:'recette',accepterDepot:true});
if (empreinte !== expectedDigest) throw Error('Empreinte différente du candidat vérifié : ' + empreinte);
const dir = '.qa531-upload';
mkdirSync(dir, {recursive:true});
writeFileSync(dir + '/qa531-wrangler.json', JSON.stringify(rawConfig));
writeFileSync(dir + '/' + rawConfig.main, module);
console.log('Module #531 exact : ' + empreinte);
