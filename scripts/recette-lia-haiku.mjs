// Exécution réelle explicitement choisie, exclusivement sur le relais isolé et déjà borné du pilote.
import assert from "node:assert/strict";
import { jouerSuiteFinaleLia } from "../tests/helpers/lia-suite-finale.mjs";

if (process.argv[2] !== "--reel") throw new Error("Ajouter --reel seulement après validation du budget du pilote.");
const origine = new URL(process.env.HAIKU_PILOTE_URL ?? "https://invalid.invalid");
if (origine.protocol !== "https:" || !/^kermiclab-dialogue-[a-z0-9-]+\.kermic\.workers\.dev$/.test(origine.hostname)
    || origine.pathname !== "/" || origine.port || origine.username || origine.password || origine.search || origine.hash) {
  throw new Error("Un relais KermicLab de recette isolé est requis.");
}
const cle = process.env.HAIKU_PILOTE_CLE;
assert.match(cle ?? "", /^[0-9a-f]{64}$/u);

const BLOCS = new Set(["avis_agent", "reponse_lia"]);
const MAX_APPELS = 13, MAX_SORTIE = 2500, MAX_OCTETS = 16000;
const fetchPilote = globalThis.fetch;
const appel = (chemin, init = {}) => fetchPilote(new URL(chemin, origine), {
  ...init, headers: { ...init.headers, "x-pilot-key": cle }, redirect: "error", signal: AbortSignal.timeout(25000)
});
let slot = 0, incident = null;
const usages = [];
try {
  assert.deepEqual(await (await appel("/meta")).json(), { n: 0, nano: 0 });
  globalThis.fetch = () => { throw new Error("Aucun accès Web autorisé depuis le Worker de recette."); };
  const traces = await jouerSuiteFinaleLia({
    web: false, // Brave est testé séparément ; aucune recherche dans le pilote Haiku.
    appelerModele: async ({ modele, parametres }) => {
      if (incident) throw incident;
      try {
        const { name: schemaName, schema } = parametres.response_format.json_schema;
        assert.ok(modele === "custom/haiku" && BLOCS.has(schemaName) && slot < MAX_APPELS);
        const [system, user] = parametres.messages;
        assert.equal(system.role, "system"); assert.equal(user.role, "user");
        const body = JSON.stringify({ slot: slot + 1, schemaName, schema, system: system.content, message: user.content });
        const octets = Buffer.byteLength(body);
        assert.ok(octets <= MAX_OCTETS);
        slot++;
        const r = await appel("/generer", { method: "POST", headers: { "content-type": "application/json" }, body });
        if (!r.ok) throw new Error(`Haiku indisponible : HTTP ${r.status}`);
        const v = await r.json();
        assert.equal(v.slot, slot);
        assert.equal(v.model, "claude-haiku-5-5");
        assert.ok(v.stop === "end_turn" && typeof v.content === "string" && v.content.trim());
        assert.ok(Number.isInteger(v.usage?.output) && v.usage.output <= MAX_SORTIE);
        assert.ok(Number.isInteger(v.usage?.input) && v.usage.input <= octets + 1024);
        usages.push({ appel: slot, schemaName, entree: v.usage.input, sortie: v.usage.output });
        return { choices: [{ message: { content: v.content }, finish_reason: "stop" }],
          usage: { prompt_tokens: v.usage.input, completion_tokens: v.usage.output } };
      } catch (e) { incident = e; throw e; }
    },
    apresTour({ cas, donnees, statut }) {
      if (incident) throw incident;
      if (cas.mode === "web") {
        assert.ok(statut === 200 && donnees.type === "recherche-web" && !donnees.sourcesWeb?.length);
        return;
      }
      assert.ok(statut === 200 && donnees.type === "lia" && donnees.texte, `réponse inexploitable : ${cas.discipline}`);
      assert.equal(donnees.notion, cas.notion);
      assert.equal(donnees.sourcesWeb, undefined);
      if (cas.mode === "resume") assert.ok(new Set(donnees.sources.map((s) => s.id)).size >= 5, "Résumé à relire sur les cinq thèmes");
    },
  });
  console.log(JSON.stringify({ total: traces.length, usages, tours: traces.map(({ cas, donnees }) =>
    ({ sujet: cas.discipline, notion: donnees.notion, reponse: donnees.texte, avis: donnees.destinataires?.consultes })) }, null, 2));
} catch {
  // Pas d'URL, de texte de prompt ou de jeton dans le diagnostic.
  console.error(`Pilote interrompu après ${slot} appel(s) réservé(s), aucun nouvel essai automatique.`);
  process.exitCode = 1;
} finally { globalThis.fetch = fetchPilote; }
