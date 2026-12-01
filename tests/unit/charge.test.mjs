// Campagne de charge × N (sprint « Lia et l'équipe », lot 8) : web/admin/charge.js et son application par le Worker.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PLAFOND_SORTIE_APPEL, appliquerTranche, csvCampagne, depenseCampagne, etatCampagne, lireTranche, moduleAvecTranche, rapportCampagne, trancheDe
} from "../../web/admin/charge.js";
import { CLE_TRANCHE, lireConfiguration } from "../../worker/src/configuration.js";
import { FINANCES_PAR_DEFAUT } from "../../web/admin/financier.js";

const JOUR = Date.parse("2026-12-10T12:00:00Z");
const conf = (extra = {}) => ({ TEST_CHARGE_MULTIPLICATEUR: 50, TEST_CHARGE_DEBUT: "2026-12-01", TEST_CHARGE_FIN: "2026-12-20", TEST_CHARGE_BUDGET: 100, TEST_CHARGE_PART_TEMOIN: 20, ...extra });

test("état : inactive par défaut, bornée par les dates (30 jours au plus) et le budget", () => {
  assert.equal(etatCampagne(lireConfiguration({}), JOUR).raison, "multiplicateur-1");
  assert.equal(etatCampagne(conf(), JOUR).active, true);
  assert.equal(etatCampagne(conf({ TEST_CHARGE_FIN: "2027-02-01" }), JOUR).raison, "duree-depassee");
  assert.equal(etatCampagne(conf({ TEST_CHARGE_DEBUT: "demain" }), JOUR).raison, "dates-invalides");
  assert.equal(etatCampagne(conf({ TEST_CHARGE_FIN: "2026-12-05" }), JOUR).raison, "terminee", "expire seule, sans action");
  assert.equal(etatCampagne(conf({ TEST_CHARGE_DEBUT: "2026-12-15" }), JOUR).raison, "pas-commencee");
  assert.equal(etatCampagne(conf({ TEST_CHARGE_BUDGET: 0 }), JOUR).raison, "budget-absent");
  assert.equal(etatCampagne(conf(), JOUR, 100).raison, "budget-atteint");
  assert.equal(etatCampagne(conf({ TEST_CHARGE_MULTIPLICATEUR: 500 }), JOUR).multiplicateur, 50);
});

test("tranche : stable par profil, groupe témoin proche de la part demandée, aucune hors campagne", () => {
  const c = etatCampagne(conf(), JOUR);
  assert.equal(trancheDe("profil-a", c), trancheDe("profil-a", c));
  const tranches = Array.from({ length: 2000 }, (_, i) => trancheDe(`profil-${i}`, c));
  const temoins = tranches.filter((t) => t === 1).length / tranches.length;
  assert.ok(temoins > 0.15 && temoins < 0.25, `témoins ${temoins}`);
  assert.ok(tranches.every((t) => t === 1 || t === 50));
  assert.equal(trancheDe("profil-a", etatCampagne(conf({ TEST_CHARGE_MULTIPLICATEUR: 1 }), JOUR)), null);
});

test("application : budgets de tokens multipliés et plafonnés, quotas d'échanges inchangés, via la configuration", () => {
  const base = lireConfiguration({});
  const x50 = lireConfiguration({ [CLE_TRANCHE]: 50 });
  assert.equal(x50.MAX_TOKENS_LIA, base.MAX_TOKENS_LIA * 50);
  assert.equal(x50.MAX_TOKENS_EQUIPE, base.MAX_TOKENS_EQUIPE * 50);
  assert.equal(x50.MAX_TOKENS_CAHIERS, PLAFOND_SORTIE_APPEL, "plafond absolu d'un appel");
  assert.ok(x50.MAX_TOKENS_APPEL <= x50.LIMITE_TOKENS_SESSION);
  for (const cle of ["LIA_ECHANGES_JOUR", "EQUIPE_ECHANGES_JOUR", "DEFI_GENERATIONS_JOUR", "CAHIERS_GENERATIONS_JOUR", "LIMITE_PAR_MINUTE"]) assert.equal(x50[cle], base[cle], cle);
  assert.deepEqual(lireConfiguration({ [CLE_TRANCHE]: 1 }), base);
  assert.deepEqual(appliquerTranche(base, "50"), base, "tranche invalide ignorée");
});

test("télémétrie : modules étiquetés par tranche, dépense, rapport, recommandation et CSV", () => {
  assert.equal(moduleAvecTranche("lia-orchestratrice", 50), "lia-orchestratrice@x50");
  assert.equal(moduleAvecTranche("tuteur", undefined), "tuteur");
  assert.deepEqual(lireTranche("lia@x5"), { module: "lia", tranche: 5 });
  const appels = [
    { module: "lia-orchestratrice@x1", statut: "ok", appels: 100, tokensEntree: 100000, tokensSortie: 30000, dureeMs: 100000 },
    { module: "lia-orchestratrice@x50", statut: "ok", appels: 90, tokensEntree: 100000, tokensSortie: 600000, dureeMs: 300000 },
    { module: "lia-orchestratrice@x50", statut: "tronque", appels: 10, tokensEntree: 10000, tokensSortie: 10000, dureeMs: 30000 },
    { module: "tuteur", statut: "ok", appels: 500, tokensEntree: 1e6, tokensSortie: 1e6, dureeMs: 1 }
  ];
  const depense = depenseCampagne(appels, FINANCES_PAR_DEFAUT);
  assert.ok(depense > 0 && depense < 1, "hors campagne non compté");
  const qualite = [
    { module: "lia@x1-qualite", statut: "valide", n: 90 }, { module: "lia@x1-qualite", statut: "sortie-invalide", n: 10 },
    { module: "lia@x50-qualite", statut: "valide", n: 91 }, { module: "lia@x50-qualite", statut: "sortie-invalide", n: 9 },
    { module: "tuteur-qualite", statut: "valide", n: 99 }
  ];
  const r = rapportCampagne(appels, qualite, FINANCES_PAR_DEFAUT);
  assert.deepEqual(r.lignes.map((l) => [l.module, l.tranche, l.appels]), [["lia-orchestratrice", 1, 100], ["lia-orchestratrice", 50, 100]]);
  assert.equal(r.lignes[1].partTronques, 0.1);
  assert.deepEqual(r.recommandations, [{ module: "lia", tranche: 1, partValides: 0.9, echantillon: 100, meilleure: 0.91 }], "× 1 suffit à 2 points près");
  assert.match(csvCampagne(r), /^module;tranche;appels/);
  assert.equal(csvCampagne(r).trim().split("\n").length, 3);
});
