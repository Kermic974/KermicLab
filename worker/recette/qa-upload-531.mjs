import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { construire } from './construire.mjs';

const expectedParent = '268cd7c85918506abbaeb94937ffcc4be69ef95c';
const expectedDigest = 'ee0aaf48a2e4cf0103812a51f8a7353df4dfc270c77022019f59d42a8f86d30b';
const parent = execFileSync('git', ['cat-file', '-p', 'HEAD'], { encoding: 'utf8' }).match(/^parent ([0-9a-f]{40})$/m)?.[1];
if (parent !== expectedParent) throw Error('Candidat inattendu');
const settings = JSON.parse(process.env.QA531_SETTINGS ?? '{}');
const rawConfig = settings.config ?? {};
if (!settings.owner || !settings.service || !settings.team) throw Error('Configuration Access de recette manquante');
if (rawConfig.name !== 'kermiclab-recette' ||
    rawConfig.account_id !== '3e94edb8f279feda66c17d296fec3dc7' ||
    rawConfig.main !== 'qa531-recette-2058e20.mjs' ||
    rawConfig.d1_databases?.length !== 1 ||
    rawConfig.d1_databases[0].database_name !== 'kermiclab-lia-recette-claude' ||
    rawConfig.services?.length !== 1 ||
    rawConfig.services[0].service !== 'kermiclab-stripe-recette-claude' ||
    rawConfig.ai?.binding !== 'LIA_REAL_AI') throw Error('Cible hors recette');
const { module, empreinte } = construire({hote:'kermiclab-recette.kermic.workers.dev',proprietaire:settings.owner,jetonService:settings.service,equipeAccess:settings.team,comptePilote:'recette',accepterDepot:true});
if (empreinte !== expectedDigest) throw Error('Empreinte différente du candidat vérifié : ' + empreinte);
const dir = '.qa531-upload';
mkdirSync(dir, {recursive:true});
writeFileSync(dir + '/qa531-wrangler.json', JSON.stringify(rawConfig));
writeFileSync(dir + '/' + rawConfig.main, module);
console.log('Module #531 exact : ' + empreinte);
