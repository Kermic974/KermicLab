// Preview Nouvelle : seul ce Worker, cette D1 UE et cet alias de QA sont autorisés.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const sha = '297a1b9198ba7ad4e3bccc3d3a485b944151793f';
const branch = 'dot/preview-eu-ci';
const worker = 'kermiclab-nouvelle-repetition';
const alias = 'qa-eu-297a1b91';
const url = 'https://' + alias + '-' + worker + '.kermic.workers.dev';
const config = 'wrangler.preview-ue.tmp.toml';
const mode = process.argv[2] ?? '--dry-run';
assert.ok(['--dry-run','--upload-qa'].includes(mode), 'Mode invalide');
const git = (...args) => execFileSync('git', args, {encoding:'utf8'}).trim();
if (mode === '--upload-qa') assert.equal(process.env.WORKERS_CI_BRANCH, branch, 'Branche non autorisée');
try { git('cat-file','-e',sha+'^{commit}'); } catch { git('fetch','--depth=1','https://github.com/Kermic974/KermicLab.git',sha); }
const allow = new Set(['scripts/preview-eu-candidat.mjs','.github/workflows/preview-eu-preflight.yml']);
const diff = git('diff','--name-only',sha,'HEAD').split('\n').filter(Boolean);
assert.ok(diff.every(f=>allow.has(f)), 'Le code applicatif diffère du candidat');
const run = (binary,args,env={}) => execFileSync(binary,args,{stdio:'inherit',env:{...process.env,...env}});
run('npm',['run','build'],{KERMICLAB_API_URL:url,KERMICLAB_GA_ID:'',KERMICLAB_EXPERIENCE_NOUVELLE:'1'});
run('npm',['run','check:pages']);
const built = JSON.parse(readFileSync('dist/config.json','utf8'));
assert.equal(built.apiUrl,url);
assert.equal(built.mesureGoogle,'');
assert.equal(built.experienceNouvelleActive,true);

writeFileSync('worker/preprod/entree-preview-eu-tmp.js', `
import application from '../src/index.js';
const origin = '${url}';
const headers = {'cache-control':'no-store','x-robots-tag':'noindex, nofollow'};
export default {
  async fetch(request, env, ctx) {
    const target = new URL(request.url);
    const identity = typeof ctx?.access?.getIdentity === 'function'
      ? await ctx.access.getIdentity().catch(()=>null) : null;
    if (target.origin !== origin || typeof identity?.email !== 'string' || !identity.email)
      return new Response('Accès privé requis.', {status:403,headers});
    if (!env.DB || !env.ASSETS) return new Response('Preview non configurée.', {status:503,headers});
    // Premier lot : lecture statique et santé uniquement. Aucun compte ni paiement.
    if (!['GET','HEAD'].includes(request.method) || target.pathname === '/admin' ||
        target.pathname.startsWith('/admin/') || (target.pathname.startsWith('/api/') &&
        !['/api/sante','/api/llm/status'].includes(target.pathname))) {
      return new Response('Hors du prévol de preview.', {status:403,headers});
    }
    const response = target.pathname.startsWith('/api/')
      ? await application.fetch(request, env, ctx) : await env.ASSETS.fetch(request);
    const resultHeaders = new Headers(response.headers);
    for(const [key,value] of Object.entries(headers)) resultHeaders.set(key,value);
    return new Response(response.body,{status:response.status,statusText:response.statusText,headers:resultHeaders});
  }
};
`);
writeFileSync(config,`
name = "${worker}"
main = "worker/preprod/entree-preview-eu-tmp.js"
compatibility_date = "2026-10-01"
compatibility_flags = ["nodejs_compat"]
workers_dev = false
preview_urls = true
[assets]
directory = "./dist"
binding = "ASSETS"
run_worker_first = true
[observability]
enabled = false
[[d1_databases]]
binding = "DB"
database_name = "kermiclab-nouvelle-repetition-eu"
database_id = "561409cc-7349-4112-9c34-2fae0cc12ee7"
[vars]
LLM_ACTIF = "false"
LIA_IA_ACTIVE = "false"
WEB_RESEARCH_ACTIF = "false"
SOUSCRIPTIONS_LIBRE_CHOIX = "false"
CONTROLE_ACCES_ACTIF = "true"
`);
const cmd = mode==='--upload-qa' 
  ? ['versions','upload','--config',config,'--preview-alias',alias,'--tag',alias,'--message','QA privee UE '+sha]
  : ['deploy','--dry-run','--config',config,'--outdir','paquet-preview'];
run('./node_modules/.bin/wrangler',cmd,{WRANGLER_SEND_METRICS:'false'});
