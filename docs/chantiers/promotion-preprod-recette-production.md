# Promotion des correctifs : préproduction → recette → production

Décision du propriétaire du 7 décembre 2026 :
- Dot teste en préproduction, Claude teste en recette.
- Les résultats sont partagés dans les commentaires de la [PR 507](https://github.com/Kermic974/KermicLab/pull/507).
- Chaque correctif passe de la préproduction à la recette, puis à la production, avec une validation de non-régression à chaque étape.

## Rôles

| Environnement | Worker | Responsable | Ce qui y est validé |
|---|---|---|---|
| Préproduction | `kermiclab-lia-recette` | Dot | Le correctif et ses parcours ; jalons S00 à S04 du cadrage |
| Recette | `kermiclab-lia-recette-claude`, avec `kermiclab-stripe-recette-claude` | Claude | La non-régression, sur une source versionnée dans Git |
| Production | `kermiclab-api` et le site | Claude, sur validation du propriétaire | Le code de l'application et les migrations, depuis `main` |

## 1. Préproduction (Dot)

1. Développer et tester le correctif en préproduction, sur des comptes fictifs, sans appel payant (IA réelle, Brave, voix, Stripe) hors essai approuvé.
2. Annoncer sur la PR 507 chaque version à promouvoir :
   - la version du Worker et l'empreinte SHA-256 du module ;
   - le commit Git, s'il existe ;
   - le jeu de données : état de départ et données créées par les tests ;
   - les résultats par contrôle : déjà vrai, écart ou bloqué par une décision ;
   - les tables ajoutées et les fournisseurs appelés.
3. Ne pas redéployer pendant la campagne de recette d'une version annoncée, sauf correctif bloquant annoncé comme tel.

## 2. Recette (Claude)

1. Importer la version annoncée dans `worker/recette` :
   - vérifier son empreinte et son équivalence avec l'original ;
   - réappliquer les correctifs de recette ;
   - faire un commit par version.
2. Relever la structure de la D1, construire et déployer depuis Git (`worker/recette/deployer.mjs`), puis aligner la D1 de recette sur celle de la préproduction.
3. Rejouer la campagne de non-régression :
   - le cahier PC01 à PC38 ;
   - la cohorte Famille / Enseignement ;
   - le foyer de référence ;
   - les accords parentaux et le consentement IA ;
   - le Défi express et le guide.
4. Publier sur la PR 507 le compte rendu : commit Git, version du Worker, jeu de données, verdict par contrôle, écarts et décisions demandées.
5. Une version est **validée en recette** quand :
   - aucun contrôle P0 n'échoue, sauf sur une décision attendue du propriétaire ;
   - la CI est verte ;
   - aucun conflit avec AGENTS.md n'est ouvert.
6. Signaler à Dot les correctifs faits en recette, pour qu'il les reporte en préproduction. Aujourd'hui : évaluations PC25/PC27, accès par jeton de service, identifiants Stripe en configuration.

## 3. Production (Claude, sur validation du propriétaire)

1. Porter le changement dans le code de l'application (`worker/src`, `web/`) et dans les migrations (`worker/migrations`), selon le [plan du schéma](preprod-claude-et-schema-production.md) et la [fiche de décisions](decisions-mise-en-production-refonte.md).
2. Ouvrir une PR vers `main`, avec la CI, puis rejouer la recette sur le code de l'application, et pas seulement sur le prototype.
3. Déployer après la fusion validée par le propriétaire :
   - avant : noter le signet Time Travel de la D1 de production ;
   - en cas de problème : redéployer le Worker précédent. Comme les migrations ne font qu'ajouter, la base ne revient jamais en arrière.

## Remontée d'un écart

Un écart trouvé en recette ou en production remonte à Dot sur la PR 507, avec le contrôle, la version et le jeu de données. Le correctif repart de la préproduction et refait tout le chemin.

## Format des comptes rendus sur la PR 507

- Titre : « Préprod · <version> » pour Dot, « Recette · <version> » pour Claude.
- Références : commit Git, version du Worker, empreinte, jeu de données.
- Verdicts : un tableau contrôle / verdict / écart.
- Décisions demandées au propriétaire.
