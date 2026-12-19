# Lab Fournaise — code Gemini (test de bout en bout)

Code produit par Gemini (conversation https://gemini.google.com/app/61b8dbbe54093984),
piloté pas à pas par Muse les 18–19 décembre 2026, appliqué tel quel pour le test.

- `fournaise-data.js` — C1, module de données (fonction `validerDonnees` corrigée par Gemini après écart renvoyé par Muse : la validation rejetait le format objet de `echantillon_temoins`).
- `lab-fournaise.html` — C2.1, interface (HTML + CSS).
- `lab-fournaise.js` — C2.2 + C2.3 assemblés au raccord « SUITE C2.3 ».
- `donnees-fournaise-normalisees.json` — livrable A réémis par Gemini (noyau numérique identique au livrable A du 18 déc. ; formulations descriptives régénérées : reperes, groupe, statut_biogeo, nom_commun).

Données : GBIF Occurrence Download https://doi.org/10.15468/dl.fgnh2n (117 490 occurrences, emprise Piton de la Fournaise).

Recette Muse (19 déc. 2026) : syntaxe valide ; `validerDonnees` → ok ; top 3 conforme ; 346 cellules, somme 117 490 ; profil d'altitude de Stoebe passerinoides conforme aux exemples annoncés (total 5 517, tranche 2 000 m = 92,8 %).
