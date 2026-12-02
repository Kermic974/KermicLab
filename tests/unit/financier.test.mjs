import { test } from "node:test";
import assert from "node:assert/strict";
import { FINANCES_PAR_DEFAUT, bilanPortefeuille, coutVariable, estimerSouscription, repartitionFixes, validerFinances } from "../../web/admin/financier.js";
import { CLE_EXPERIENCE_AGENTIQUE, SOUSCRIPTIONS_PAR_DEFAUT, envPourOffre, validerListe, validerSouscription } from "../../worker/src/souscriptions.js";
import { ROLES_SYSTEME } from "../../worker/src/roles.js";
import { lireConfiguration } from "../../worker/src/configuration.js";

// Sous-module financier des souscriptions (ADR 0031) : calculs vérifiés à la main sur des hypothèses rondes.
const finances = {
  devise: "EUR", tauxTva: 20, coutsFixesMensuels: 100, utilisateursEstimes: 100, fraisPaiementPourcent: 0, fraisPaiementFixe: 0,
  modeles: { tuteur: { entree: 1, sortie: 2, ratio: 1 }, defi: { entree: 0, sortie: 0, ratio: 0 }, cahiers: { entree: 0, sortie: 0, ratio: 0 } },
  // Calculs ronds vérifiés à la main : sans le garde-fou d'AI Gateway (testé à part).
  garde: { actif: false }
};
const generation = { defi: 1500, cahiers: 100000 };
const offre = (prix) => ({
  limites: { tokensSession: 1_000_000, tokensAppel: 500, defisJour: 0, cahiersJour: 0 },
  usage: { joursActifsMois: 10, tauxUtilisation: 50 },
  prix: { mode: "prix", prixMensuelHT: 20, margeCible: 0, remiseAnnuelle: 0, ...prix }
});

test("prix fourni → coût de revient, marge, taux, coefficient, TTC, annuel et seuil de rentabilité", () => {
  // 1 M tokens/jour × (2 + 1 × 1) / 1 M = 3 €/jour ; 10 jours = 30 € au plafond, 15 € à 50 % ; + 1 € de coûts fixes.
  const e = estimerSouscription(offre(), finances, generation);
  assert.deepEqual([e.coutVariable.plafond, e.coutVariable.estime, e.partFixe, e.coutRevient], [30, 15, 1, 16]);
  assert.deepEqual([e.prixMensuelHT, e.prixMensuelTTC, e.marge, e.tauxMarge, e.coefficient], [20, 24, 4, 20, 1.25]);
  assert.deepEqual([e.prixAnnuelHT, e.margeAnnuelle, e.seuilRentabilite, e.margeAuPlafond], [240, 48, 20, -11]);
  assert.equal(estimerSouscription(offre({ remiseAnnuelle: 25 }), finances, generation).prixAnnuelHT, 180);
});

test("marge visée → prix calculé (au centime supérieur), frais de paiement compris", () => {
  assert.equal(estimerSouscription(offre({ mode: "marge", margeCible: 20 }), finances, generation).prixMensuelHT, 20);
  const avecFrais = { ...finances, fraisPaiementPourcent: 10, fraisPaiementFixe: 1 };
  const e = estimerSouscription(offre({ mode: "marge", margeCible: 20 }), avecFrais, generation);
  assert.equal(e.prixMensuelHT, 24.29, "(16 + 1) / (1 − 0,20 − 0,10) = 24,2857…");
  assert.ok(e.tauxMarge >= 20, "la marge atteinte n'est jamais inférieure à la marge visée");
  const impossible = estimerSouscription(offre({ mode: "marge", margeCible: 95 }), avecFrais, generation);
  assert.deepEqual([impossible.atteignable, impossible.prixMensuelHT], [false, 0]);
});

test("offre gratuite : marge négative (coût d'acquisition), sans taux ni seuil", () => {
  const e = estimerSouscription(offre({ prixMensuelHT: 0 }), finances, generation);
  assert.deepEqual([e.marge, e.tauxMarge, e.seuilRentabilite, e.fraisPaiement], [-16, null, null, 0]);
});

test("défis et cahiers : volume = générations par jour × taille d'une génération", () => {
  const prix = { ...finances, coutsFixesMensuels: 0, modeles: { tuteur: { entree: 0, sortie: 0, ratio: 0 }, defi: { entree: 0, sortie: 1, ratio: 0 }, cahiers: { entree: 1, sortie: 10, ratio: 0.2 } } };
  const e = estimerSouscription({ ...offre(), limites: { tokensSession: 1000, tokensAppel: 500, defisJour: 2, cahiersJour: 1 } }, prix, generation);
  assert.equal(e.coutVariable.parModule.defi.tokensMoisPlafond, 30000);
  assert.equal(e.coutVariable.parModule.defi.plafond, 0.03);
  assert.equal(e.coutVariable.parModule.cahiers.plafond, 10.2, "10 × 100 000 × (10 + 0,2 × 1) / 1 M");
});

test("cahiers : plafond mensuel (1 par jour, 5 par mois) ; 0 = sans plafond", () => {
  const prix = { ...finances, coutsFixesMensuels: 0, modeles: { tuteur: { entree: 0, sortie: 0, ratio: 0 }, defi: { entree: 0, sortie: 0, ratio: 0 }, cahiers: { entree: 0, sortie: 10, ratio: 0 } } };
  const avec = (cahiersMois, joursActifsMois = 15) => estimerSouscription({ ...offre(), usage: { joursActifsMois, tauxUtilisation: 100 },
    limites: { tokensSession: 1000, tokensAppel: 500, defisJour: 0, cahiersJour: 1, cahiersMois } }, prix, generation).coutVariable.parModule.cahiers;
  assert.deepEqual([avec(5).tokensMoisPlafond, avec(5).plafond], [500000, 5], "15 jours × 1 par jour, ramené à 5 par mois");
  assert.equal(avec(0).tokensMoisPlafond, 1500000, "sans plafond mensuel : 15 cahiers");
  assert.equal(avec(5, 3).tokensMoisPlafond, 300000, "3 jours actifs : 3 cahiers, sous le plafond");
});

test("hypothèses : défauts valides, bornes refusées", () => {
  assert.deepEqual(validerFinances(FINANCES_PAR_DEFAUT), { ok: true, finances: JSON.parse(JSON.stringify(FINANCES_PAR_DEFAUT)) });
  assert.equal(validerFinances({ ...FINANCES_PAR_DEFAUT, utilisateursEstimes: 0 }).code, "hors-bornes:utilisateursEstimes");
  assert.equal(validerFinances({ ...FINANCES_PAR_DEFAUT, fraisPaiementPourcent: "" }).code, "hors-bornes:fraisPaiementPourcent");
  assert.equal(validerFinances({ ...FINANCES_PAR_DEFAUT, modeles: { ...FINANCES_PAR_DEFAUT.modeles, cahiers: { entree: 1, sortie: 1, ratio: 99 } } }).code, "hors-bornes:ratio-cahiers");
});

test("offres pressenties : Gratuit, Solo, Parent, Professeur, toutes valides et rôles existants", () => {
  const roles = Object.keys(ROLES_SYSTEME);
  assert.deepEqual(SOUSCRIPTIONS_PAR_DEFAUT.map((s) => s.id), ["gratuit", "solo", "parent", "professeur", "test"]);
  assert.equal(validerListe(SOUSCRIPTIONS_PAR_DEFAUT, { roles }).ok, true);
  for (const s of SOUSCRIPTIONS_PAR_DEFAUT) {
    // Une offre n'inclut que des fonctionnalités que son rôle permet (sinon elles seraient refusées, contrôle activé).
    assert.deepEqual(s.fonctionnalites.filter((f) => !ROLES_SYSTEME[s.role].permissions.includes(f)), [], s.id);
  }
  assert.equal(validerListe(SOUSCRIPTIONS_PAR_DEFAUT.slice(1), { roles }).ok, false, "« Gratuit » est obligatoire");
  assert.equal(validerSouscription("Solo", SOUSCRIPTIONS_PAR_DEFAUT[1], { roles }).code, "identifiant-invalide");
  assert.equal(validerSouscription("solo", { ...SOUSCRIPTIONS_PAR_DEFAUT[1], statut: "vendue" }, { roles }).code, "statut-invalide");
  assert.equal(validerSouscription("solo", { ...SOUSCRIPTIONS_PAR_DEFAUT[1], prix: { mode: "gratuit" } }, { roles }).code, "mode-prix-invalide");
  assert.equal(validerSouscription("solo", { ...SOUSCRIPTIONS_PAR_DEFAUT[1], limites: { ...SOUSCRIPTIONS_PAR_DEFAUT[1].limites, elevesMax: 50001 } }, { roles }).code, "hors-bornes:elevesMax");
  assert.equal(validerSouscription("solo", { ...SOUSCRIPTIONS_PAR_DEFAUT[1], limites: { ...SOUSCRIPTIONS_PAR_DEFAUT[1].limites, cahiersMois: 7751 } }, { roles }).code, "hors-bornes:cahiersMois");
  const parent = SOUSCRIPTIONS_PAR_DEFAUT.find((x) => x.id === "parent");
  assert.deepEqual([parent.limites.cahiersJour, parent.limites.cahiersMois], [2, 10], "Parent : 2 cahiers IA par jour, 10 par mois");
});

test("offres pressenties payantes : rentables avec les hypothèses par défaut, au mois comme à l'année", () => {
  const generation = { defi: 1500, cahiers: 100000 };
  // Coûts fixes répartis sur tout le portefeuille, au prorata des abonnés visés (ADR 0036).
  const repartition = repartitionFixes(SOUSCRIPTIONS_PAR_DEFAUT, FINANCES_PAR_DEFAUT);
  // L'offre « test » (ADR 0050 §8) est interne et gratuite : hors du contrôle de rentabilité.
  for (const s of SOUSCRIPTIONS_PAR_DEFAUT.filter((x) => !["gratuit", "test"].includes(x.id))) {
    const e = estimerSouscription(s, FINANCES_PAR_DEFAUT, generation, repartition);
    assert.ok(e.marge > 0, `${s.id} : marge mensuelle ${e.marge}`);
    assert.ok(e.margeAnnuelle > 0, `${s.id} : marge annuelle ${e.margeAnnuelle}`);
  }
});

test("offres : expérience conversationnelle et modèles distincts, validés et appliqués sans muter l'environnement", () => {
  const roles = Object.keys(ROLES_SYSTEME);
  const professeur = SOUSCRIPTIONS_PAR_DEFAUT.find((s) => s.id === "professeur");
  assert.equal(professeur.experience, "premium");
  assert.equal(professeur.modeles.MODELE_LIA, "custom/sonnet-5-5");
  const source = { MODELE_LIA: "custom/haiku", secret: "secret" };
  const derive = envPourOffre(source, professeur);
  assert.equal(derive.MODELE_LIA, "custom/sonnet-5-5");
  assert.equal(derive[CLE_EXPERIENCE_AGENTIQUE], "premium");
  assert.equal(source.MODELE_LIA, "custom/haiku");
  assert.equal(derive.secret, "secret");
  assert.equal(lireConfiguration(derive).LIMITE_TOKENS_SESSION, professeur.limites.tokensSession);
  assert.equal(lireConfiguration(derive).MAX_TOKENS_APPEL, professeur.limites.tokensAppel);
  const invalide = validerSouscription("professeur", { ...professeur, modeles: { ...professeur.modeles, MODELE_LIA: "pas un alias" } }, { roles });
  assert.match(invalide.code, /^modele-invalide:/);
});

// ---------- Coûts affinés (ADR 0034) ----------
import { coutParToken, taillesGeneration } from "../../web/admin/financier.js";

test("coût par token : entrée lue en cache au prix du cache, puis frais de plateforme", () => {
  const base = { entree: 2, sortie: 10, cache: 0.2, ratio: 1, partCache: 0, fraisPlateforme: 0 };
  assert.equal(coutParToken(base) * 1e6, 12);
  assert.equal(Math.round(coutParToken({ ...base, partCache: 50 }) * 1e6 * 1000) / 1000, 11.1, "10 + 1 × (0,5 × 2 + 0,5 × 0,2)");
  assert.equal(Math.round(coutParToken({ ...base, fraisPlateforme: 5 }) * 1e6 * 1000) / 1000, 12.6, "+ 5 % Unified Billing");
  assert.equal(coutParToken({ entree: 1, sortie: 1, ratio: 0 }) * 1e6, 1, "hypothèses anciennes : sans cache ni frais");
});

test("taille d'une génération : moyenne saisie, sinon le maximum du registre", () => {
  const f = JSON.parse(JSON.stringify(FINANCES_PAR_DEFAUT));
  assert.deepEqual(taillesGeneration(f, { defi: 1500, cahiers: 100000 }), { defi: 1500, cahiers: 100000, equipe: 0 });
  f.modeles.cahiers.tokensParAppel = 12000;
  assert.deepEqual(taillesGeneration(f, { defi: 1500, cahiers: 100000, equipe: 400 }), { defi: 1500, cahiers: 12000, equipe: 400 });
  const offre = { limites: { tokensSession: 0, tokensAppel: 0, defisJour: 0, cahiersJour: 1, cahiersMois: 0 }, usage: { joursActifsMois: 10, tauxUtilisation: 100 }, prix: { mode: "prix", prixMensuelHT: 0, margeCible: 0, remiseAnnuelle: 0 } };
  assert.equal(estimerSouscription(offre, f, { defi: 1500, cahiers: 100000 }).coutVariable.parModule.cahiers.tokensMoisPlafond, 120000);
});

test("coûts fixes détaillés et hypothèses anciennes reprises sans perte", () => {
  const ancien = { ...JSON.parse(JSON.stringify(FINANCES_PAR_DEFAUT)), coutsFixes: undefined, coutsFixesMensuels: 42, tarifs: undefined };
  for (const m of Object.values(ancien.modeles)) { delete m.cache; delete m.partCache; delete m.fraisPlateforme; delete m.tokensParAppel; delete m.modele; }
  const v = validerFinances(ancien);
  assert.equal(v.ok, true);
  assert.deepEqual(v.finances.coutsFixes, [{ libelle: "Coûts fixes", montant: 42 }]);
  assert.equal(v.finances.modeles.defi.modele, "anthropic/claude-haiku-5.5", "modèle par défaut");
  const postes = validerFinances({ ...FINANCES_PAR_DEFAUT, coutsFixes: [{ libelle: "Workers", montant: 5 }, { libelle: "Domaine", montant: 1.25 }] });
  assert.equal(postes.finances.coutsFixesMensuels, 6.25);
  assert.equal(validerFinances({ ...FINANCES_PAR_DEFAUT, coutsFixes: [{ libelle: "", montant: 5 }] }).code, "libelle-requis:coutsFixes");
  assert.equal(validerFinances({ ...FINANCES_PAR_DEFAUT, modeles: { ...FINANCES_PAR_DEFAUT.modeles, defi: { ...FINANCES_PAR_DEFAUT.modeles.defi, partCache: 120 } } }).code, "hors-bornes:partCache-defi");
  assert.equal(validerFinances({ ...FINANCES_PAR_DEFAUT, modeles: { ...FINANCES_PAR_DEFAUT.modeles, defi: { ...FINANCES_PAR_DEFAUT.modeles.defi, modele: "x y" } } }).code, "modele-invalide:defi");
});

test("prix annuel saisi : remplace la remise, remise effective calculée", () => {
  const offre = { limites: { tokensSession: 0, tokensAppel: 0, defisJour: 0, cahiersJour: 0, cahiersMois: 0 }, usage: { joursActifsMois: 0, tauxUtilisation: 0 }, prix: { mode: "prix", prixMensuelHT: 10, margeCible: 0, remiseAnnuelle: 50, prixAnnuelHT: 96 } };
  const e = estimerSouscription(offre, FINANCES_PAR_DEFAUT, { defi: 0, cahiers: 0 });
  assert.deepEqual([e.prixAnnuelHT, e.prixAnnuelSaisi, e.remiseEffective], [96, true, 20]);
});

// ---------- Répartition des coûts fixes et finance simplifiée (ADR 0036) ----------

const offreCible = (id, prix, abonnes) => ({ ...offre({ prixMensuelHT: prix }), id, libelle: id, usage: { joursActifsMois: 10, tauxUtilisation: 50, utilisateursCibles: abonnes } });

test("coûts fixes répartis au prorata des abonnés visés : même part par abonné, quelle que soit l'offre", () => {
  const a = offreCible("a", 20, 30), b = offreCible("b", 0, 70);
  const r = repartitionFixes([a, b], finances);
  assert.deepEqual(r, { abonnesTotal: 100, partParAbonne: 1 });
  const ea = estimerSouscription(a, finances, generation, r);
  const eb = estimerSouscription(b, finances, generation, r);
  assert.deepEqual([ea.partFixe, ea.fixesAlloues, eb.fixesAlloues], [1, 30, 70], "100 de coûts fixes : 30 pour A, 70 pour B");
  assert.equal(ea.coutRevient, 16);
  // Sans abonné visé nulle part : repli sur le nombre global d'utilisateurs estimés (hypothèses antérieures).
  assert.deepEqual(repartitionFixes([offre()], finances), { abonnesTotal: 0, partParAbonne: 1 });
  assert.equal(repartitionFixes([], { ...finances, utilisateursEstimes: undefined }).partParAbonne, 100, "jamais de division par zéro");
});

test("prix calculé en mode marge : dépend des abonnés visés de tout le portefeuille", () => {
  const a = { ...offreCible("a", 0, 10), prix: { mode: "marge", prixMensuelHT: 0, margeCible: 20, remiseAnnuelle: 0 } };
  const seul = estimerSouscription(a, finances, generation, repartitionFixes([a], finances));
  const accompagne = estimerSouscription(a, finances, generation, repartitionFixes([a, offreCible("b", 0, 90)], finances));
  assert.deepEqual([seul.partFixe, seul.prixMensuelHT], [10, 31.25], "seule, l'offre porte 100 / 10 : (15 + 10) / 0,8");
  assert.deepEqual([accompagne.partFixe, accompagne.prixMensuelHT], [1, 20], "à 100 abonnés visés : (15 + 1) / 0,8");
});

test("finance simplifiée : compte de résultat par offre, totaux, point mort et projection", () => {
  const b = bilanPortefeuille([offreCible("a", 20, 30), offreCible("b", 0, 5)], finances, generation);
  const [a, g] = b.offres;
  assert.deepEqual([a.revenus, a.variables, a.fixes, a.frais, a.contribution], [600, 450, 85.71, 0, 150]);
  assert.deepEqual([g.revenus, g.variables, g.fixes, g.contribution], [0, 75, 14.29, -75]);
  assert.equal(a.resultat + g.resultat, b.total.resultat);
  assert.deepEqual([b.total.abonnes, b.total.revenus, b.total.couts, b.total.contribution, b.total.resultat], [35, 600, 625, 75, -25]);
  assert.equal(b.total.tauxMarge, -4.2);
  assert.deepEqual(b.pointMort, { facteur: 1.3333, abonnes: 47 }, "35 × 100 / 75 = 46,7 abonnés");
  assert.equal(b.projection.length, 21);
  assert.deepEqual(b.projection[0], { abonnes: 0, resultat: -100 });
  assert.deepEqual(b.projection.at(-1), { abonnes: 70, resultat: 50 });
  // Contribution nulle ou négative : point mort hors d'atteinte.
  assert.equal(bilanPortefeuille([offreCible("b", 0, 70)], finances, generation).pointMort, null);
});

test("offres pressenties : abonnés visés par défaut, et 0 si une offre enregistrée n'en a pas", () => {
  assert.deepEqual(SOUSCRIPTIONS_PAR_DEFAUT.map((x) => x.usage.utilisateursCibles), [150, 25, 20, 5, 0]);
  const roles = Object.keys(ROLES_SYSTEME);
  const { utilisateursCibles, ...ancienUsage } = SOUSCRIPTIONS_PAR_DEFAUT[1].usage;
  assert.equal(validerSouscription("solo", { ...SOUSCRIPTIONS_PAR_DEFAUT[1], usage: ancienUsage }, { roles }).souscription.usage.utilisateursCibles, 25, "repris de l'offre pressentie");
  assert.equal(validerSouscription("ecole", { ...SOUSCRIPTIONS_PAR_DEFAUT[1], usage: ancienUsage }, { roles }).souscription.usage.utilisateursCibles, 0);
  assert.equal(validerSouscription("solo", { ...SOUSCRIPTIONS_PAR_DEFAUT[1], usage: { ...ancienUsage, utilisateursCibles: -1 } }, { roles }).code, "hors-bornes:utilisateursCibles");
});

test("un module IA n'est compté que si l'offre inclut sa fonctionnalité", () => {
  const prix = { ...finances, coutsFixesMensuels: 0, modeles: { tuteur: { entree: 0, sortie: 1, ratio: 0 }, defi: { entree: 0, sortie: 1, ratio: 0 }, cahiers: { entree: 0, sortie: 1, ratio: 0 } } };
  const base = { ...offre(), limites: { tokensSession: 1000, tokensAppel: 500, defisJour: 1, cahiersJour: 1 }, usage: { joursActifsMois: 10, tauxUtilisation: 100 } };
  const tous = estimerSouscription(base, prix, generation).coutVariable.parModule;
  assert.deepEqual([tous.tuteur.tokensMoisPlafond, tous.defi.tokensMoisPlafond, tous.cahiers.tokensMoisPlafond], [10000, 15000, 1000000]);
  const sansIa = estimerSouscription({ ...base, fonctionnalites: ["chat", "ia.tuteur", "jeux"] }, prix, generation).coutVariable.parModule;
  assert.deepEqual([sansIa.tuteur.tokensMoisPlafond, sansIa.defi.tokensMoisPlafond, sansIa.cahiers.tokensMoisPlafond], [10000, 0, 0]);
  assert.deepEqual([sansIa.defi.inclus, sansIa.cahiers.inclus], [false, false]);
});

test("équipe professorale (ADR 0047) : échanges par jour × taille d'une réponse, seulement si l'offre inclut « ia.equipe »", () => {
  const offre = (fonctionnalites) => ({
    fonctionnalites, limites: { tokensSession: 0, tokensAppel: 0, defisJour: 0, cahiersJour: 0, cahiersMois: 0, equipeJour: 20 },
    usage: { joursActifsMois: 10, tauxUtilisation: 100 }
  });
  const avec = coutVariable(offre(["ia.equipe"]), FINANCES_PAR_DEFAUT, { defi: 1500, cahiers: 100000, equipe: 400 });
  assert.equal(avec.parModule.equipe.tokensMoisPlafond, 10 * 20 * 400);
  assert.ok(avec.parModule.equipe.plafond > 0);
  assert.equal(coutVariable(offre(["chat"]), FINANCES_PAR_DEFAUT, { equipe: 400 }).parModule.equipe.plafond, 0);
  // Hypothèses enregistrées avant l'équipe : validées avec ses prix par défaut.
  const anciennes = JSON.parse(JSON.stringify(FINANCES_PAR_DEFAUT));
  delete anciennes.modeles.equipe;
  const v = validerFinances(anciennes);
  assert.equal(v.ok, true);
  assert.equal(v.finances.modeles.equipe.modele, "anthropic/claude-haiku-5.5");
});

// ---------- Grille des prix et garde-fou d'AI Gateway (addendum ADR 0034, 2026-12-01) ----------
import { SEUIL_CONTEXTE_LONG, TARIFS_MODELES, tarifDe } from "../../web/admin/tarifs-modeles.js";
import { coutGardeParToken } from "../../web/admin/financier.js";

test("grille des prix : Claude Haiku 5.5 (deux paliers), Sonnet 5.5, Llama Guard ; défauts dérivés de la grille", () => {
  assert.deepEqual(tarifDe("anthropic/claude-haiku-5.5"), { entree: 0.1, cache: 0.01, ecritureCache: 0.125, sortie: 0.5 });
  assert.deepEqual(tarifDe("anthropic/claude-haiku-5.5", 150_000), { entree: 0.5, cache: 0.05, ecritureCache: 0.625, sortie: 2.5 });
  assert.deepEqual(tarifDe("anthropic/claude-sonnet-5.5"), { entree: 2, cache: 0.1, ecritureCache: 2.5, sortie: 10 });
  assert.deepEqual(tarifDe("anthropic/claude-sonnet-5.5", 150_000), tarifDe("anthropic/claude-sonnet-5.5"), "sans palier long : même prix");
  assert.equal(tarifDe("inconnu"), null);
  for (const module of ["defi", "cahiers", "equipe"]) {
    const m = FINANCES_PAR_DEFAUT.modeles[module];
    const t = tarifDe(m.modele);
    assert.ok(TARIFS_MODELES[m.modele], `${module} : modèle présent dans la grille`);
    assert.deepEqual([m.entree, m.sortie, m.cache, m.ecritureCache], [t.entree, t.sortie, t.cache, t.ecritureCache], module);
  }
  assert.equal(FINANCES_PAR_DEFAUT.modeles.cahiers.cache, 0.1, "lecture du cache de Sonnet 5.5 à 0,10 $");
  assert.deepEqual([FINANCES_PAR_DEFAUT.garde.entree, FINANCES_PAR_DEFAUT.garde.sortie, FINANCES_PAR_DEFAUT.garde.partCache], [0.484, 0.03, 28]);
  // Palier long de Haiku : aucune génération de module Haiku n'approche le seuil (prompts du garde-fou ≤ 3 700 tokens).
  const c = lireConfiguration({});
  for (const max of [c.MAX_TOKENS_DEFI, c.MAX_TOKENS_EQUIPE, c.MAX_TOKENS_LIA]) assert.ok(max * 6 + 3_700 < SEUIL_CONTEXTE_LONG);
});

test("garde-fou d'AI Gateway : prompt évalué au prix de Llama Guard, hors cache de la passerelle, sans frais de plateforme", () => {
  const coutMillion = (p, g) => Math.round(coutParToken(p, g) * 1e9) / 1e3;
  const d = FINANCES_PAR_DEFAUT;
  // Coûts mesurés par million de tokens générés, avant → après le garde-fou.
  assert.deepEqual(Object.values(d.modeles).map((p) => [coutMillion(p, null), coutMillion(p, d.garde)]),
    [[3.41, 4.804], [0.6, 0.948], [10.4, 10.47], [1.1, 3.191]]);
  assert.equal(coutGardeParToken(4, { actif: false, entree: 0.484, partCache: 28 }), 0);
  assert.equal(Math.round(coutGardeParToken(1, { actif: true, entree: 1, partCache: 0 }) * 1e6 * 1000) / 1000, 1);
  assert.equal(coutMillion({ entree: 0, sortie: 0, ratio: 1, fraisPlateforme: 50 }, { actif: true, entree: 1, partCache: 0 }), 1, "frais de plateforme non appliqués au garde-fou");
  // Écriture du cache : comptée au prix d'écriture pour sa part, la lecture au prix du cache.
  assert.equal(coutMillion({ entree: 1, sortie: 0, ratio: 1, cache: 0.1, ecritureCache: 1.25, partCache: 50, partEcritureCache: 20 }, null), 0.6,
    "0,3 × 1 + 0,5 × 0,1 + 0,2 × 1,25 = 0,6");
  // Hypothèses enregistrées avant : garde-fou et écriture du cache repris des défauts, sans erreur.
  const { garde, ...anciennes } = JSON.parse(JSON.stringify(FINANCES_PAR_DEFAUT));
  for (const m of Object.values(anciennes.modeles)) { delete m.ecritureCache; delete m.partEcritureCache; }
  const relues = validerFinances(anciennes);
  assert.equal(relues.ok, true);
  assert.deepEqual(relues.finances.garde, FINANCES_PAR_DEFAUT.garde);
  assert.equal(relues.finances.modeles.defi.ecritureCache, relues.finances.modeles.defi.entree);
  assert.equal(validerFinances({ ...FINANCES_PAR_DEFAUT, garde: { ...garde, entree: 500 } }).code, "hors-bornes:prix-garde");
  assert.equal(validerFinances({ ...FINANCES_PAR_DEFAUT, garde: { ...garde, partCache: 120 } }).code, "hors-bornes:partCache-garde");
  assert.equal(validerFinances({ ...FINANCES_PAR_DEFAUT, garde: { ...garde, actif: false } }).finances.garde.actif, false);
  // Le coût variable expose la part du garde-fou par module.
  const cv = coutVariable({ limites: { tokensSession: 1000, defisJour: 1, cahiersJour: 0, equipeJour: 0 }, usage: { joursActifsMois: 10, tauxUtilisation: 100 } }, d, { defi: 1500, cahiers: 0, equipe: 0 });
  assert.equal(cv.parModule.tuteur.garde, 1.3939);
  assert.equal(cv.parModule.tuteur.coutMillion, 4.8039);
});
