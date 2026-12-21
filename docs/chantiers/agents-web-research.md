# Recherche Internet sécurisée — Lia et professeurs

Statut : implémentation fusionnée (PR #479, avec #476 et #482 ; ADR 0051), sans activation en production. La qualification des sources et l’activation restent conditionnées à la revue du fournisseur et de la liaison de service (voir agents-web-knowledge-v2-v3.md).

## Contrat fonctionnel
- Profil : consentement explicite désactivé par défaut, autorisations individuelles, ajout/suppression de sources personnelles soumises à validation.
- Back-office : interrupteur global, autorisation par agent, liste blanche globale et spécialisée, révocation, quotas et audit.
- Skill mutualisé `web-research`, indépendant du fournisseur LLM, utilisé par Lia et les professeurs.
- Autorisation effective : plateforme ET profil ET agent ET autorisation de la chaîne de délégation. Refus prioritaire. Sources : union des listes globales, agent et personnelles validées, moins les interdictions. Les sources personnelles restent propres au profil.
- Sources candidates à qualifier : eduscol.education.fr, lumni.fr, cnrs.fr, bnf.fr, ac-reunion.fr, inserm.fr, mnhn.fr, ign.fr, cnrtl.fr, britishcouncil.org. Aucun domaine activé sans validation.

## Sécurité
Contrôles serveur sur identité et permissions, URL HTTPS, hôtes exacts normalisés, DNS et adresses privées, redirections contrôlées à chaque saut, protection SSRF et DNS rebinding via transport sécurisé, limites de taille et durée, contenu externe non fiable et isolé des instructions, aucune donnée personnelle envoyée au moteur. Recherche restreinte aux domaines autorisés dès la requête ; filtrage des résultats avant lecture et citation. Pas de contournement par délégation, cache ou fournisseur LLM. Révocation effective à chaque appel.

## Lots
- [x] Auditer les modèles de profil, référentiel agents, orchestration, migrations et conventions du dépôt.
- [x] Implémenter persistance et API authentifiées, migrations compatibles, interface profil.
- [x] Implémenter moteur de permissions et skill avec fournisseur configurable et citations URL/date.
- [x] Intégrer Lia et professeurs, propagation des restrictions aux délégations.
- [x] Back-office : validation des sources, listes, autorisations, quotas et audit minimisé.
- [x] Tests unitaires, intégration et UI ; vérifier refus par défaut, agent bloqué, source non validée, révocation, isolation des profils, redirections, SSRF, injection et régression hors ligne.
- [ ] CI complète et revue sécurité avant activation ; aucune fusion automatique.

## Mise en œuvre proposée dans la PR #479

Dans **Mon compte → Recherche Web**, un compte en ligne peut choisir les agents et gérer ses domaines personnels. Une proposition passe en attente jusqu’à décision de l’administration. Le **parent rattaché** accorde ou révoque l’accès dans **Espace famille → Gestion**. L’autorisation requiert son mot de passe et le rôle Parent attribué manuellement dans le back-office. Le retrait de ce rôle coupe l’accès effectif. L’enfant active ensuite l’option depuis son compte. Les comptes sans lien familial restent fermés dans cette première version.

Dans **Administration → Recherche Web**, l’administrateur règle l’interrupteur et le quota par compte, puis autorise séparément Lia et les professeurs. Il valide les domaines par portée, bloque un domaine globalement ou traite les propositions personnelles. L’interdiction globale couvre aussi les sous-domaines. Les listes d’autorisation ne couvrent que les hôtes exacts. L’audit enregistre la nature de l’action et sa portée. L'export d'accès au compte inclut les préférences, les domaines, le consentement familial et les compteurs.

| Route | Autorité | Opération |
| --- | --- | --- |
| `GET /api/compte-local/web-research` | Session locale | Lire le profil et l’état du consentement |
| `PUT /api/compte-local/web-research` | Session locale | Enregistrer `internet` et la carte booléenne `agents` |
| `PUT /api/compte-local/web-research/sources` | Session locale | `proposer` ou `retirer` un `domaine` |
| `PUT /api/famille/enfants/:id/web-research` | Parent lié | Enregistrer `autorise` avec réauthentification à l’octroi |
| `GET /api/admin/web-research` | Clé d’administration | Lire les règles et propositions |
| `PUT /api/admin/web-research` | Clé d’administration | Décisions `agent`, `liste` ou `personnelle` |
| `PUT /api/admin/harness/parametres` | Clé d’administration | Interrupteur `WEB_RESEARCH_ACTIF` et quota `WEB_RESEARCH_APPELS_JOUR` |

Lia et les professeurs utilisent la même politique. Quand un professeur contribue à une réponse de Lia, les domaines utilisables appartiennent à l’intersection des permissions de Lia et des professeurs participants. La recherche complète une réponse normale pour une notion connue du catalogue. Le moteur reçoit uniquement l’identifiant public de la notion, sa langue et des domaines autorisés. Les réponses affichent des liens vers les ressources, datés du jour de recherche. Le modèle reçoit le contexte habituel du catalogue. Les requêtes et résultats Web sont traités en mémoire. La purge quotidienne conserve les compteurs du jour UTC et du jour précédent.

L’adaptateur privé utilise au maximum quatre hôtes sur la liste calculée, dans l’ordre alphabétique, avec une sélection maximale de quatre liens. Les liens contenant une requête ou un fragment sont écartés. Le seul accès réseau serveur cible l’origine fixe de l’API du fournisseur. Les sites retournés restent des liens à ouvrir par l’utilisateur. Le navigateur suit les éventuelles redirections de cette navigation externe. Les protections de lecture de pages, dont l’épinglage DNS et les contrôles d’adresse par saut, restent un prérequis à toute extension qui téléchargerait les documents.

## Validation et activation

Les migrations 0014 à 0016 sont additives. Une préproduction dédiée est nécessaire pour tester le fournisseur réel. Après approbation de son usage, configurer `WEB_RESEARCH_BRAVE_TOKEN` comme secret du Worker décrit dans `worker/wrangler.recherche-web.toml`, vérifier que celui-ci est privé, puis activer la liaison `WEB_RESEARCH_INDEX` dans le Worker principal de préproduction. L’interrupteur dépend d’une écriture D1 dans le back-office. Sa suppression rétablit le refus. Sans liaison utilisable, Lia et les professeurs continuent leur parcours catalogue.

### Pilote Lia limité à Lumni (PR #502)

Le Worker principal et l’index privé déclarent `WEB_RESEARCH_MODE=pilote-lumni`. Ce mode n’ouvre aucun droit : un compte local précis, une session Lia revérifiée, le consentement, les réglages du profil, la délégation et la liste effective doivent tous autoriser `www.lumni.fr` exactement. Aucun autre domaine n’est transmis à l’index, qui refuse lui-même toute liste différente. L’appel est limité à une tentative par jour UTC pour ce compte et à quatre liens. En cas de panne ou de révocation, aucun renvoi automatique et aucun lien si l’autorisation n’est plus valide.

La liaison `WEB_RESEARCH_INDEX` reste commentée. Pour un essai réel **après validation**, configurer la liaison dans un environnement isolé, sans routes publiques sur l’index et avec une base distincte. Placer `WEB_RESEARCH_PILOTE_COMPTE` dans les secrets du Worker principal de cet environnement et `WEB_RESEARCH_BRAVE_TOKEN` uniquement dans les secrets de son index. Utiliser un compte fictif ; ne pas recopier une valeur de compte réelle dans le dépôt, la recette, les logs ou la discussion. Après l’essai, retirer la liaison ou effacer le secret pilote. Voir la [recette 04](recettes/lia-brave-pilote-04.html) pour les vérifications, compteurs et garde-fous.

L’[ADR 0051](../decisions/0051-recherche-web-index.md) porte la décision proposée. Les actions nécessitant le propriétaire sont consignées dans [Actions manuelles](../actions-manuelles.md).

### Recette post-#502 : disponibilité de Lia

En production, un repli « service momentanément indisponible » a été suivi d'un faux
« quota épuisé » alors qu'il restait des échanges. Le compteur et le verrou ont des rôles
distincts : le compteur conserve chaque réservation, le bail de trois minutes protège
un seul échange à la fois et permet de reprendre après une interruption. Une fin tardive
ne peut libérer que son propre bail, sur le jour UTC de départ. Le conflit renvoie
`echange-en-cours`, le quota effectivement atteint renvoie `quota`. Aucun essai automatique
ni réglage de Brave n'est ajouté. Les anciens verrous sans échéance suivent la rotation UTC.

Vérification avant déploiement : migration 0018, cas concurrence/expiration/libération
tardive, fin de journée UTC et absence d'appel supplémentaire. Après déploiement :
confirmer le test de fumée, puis rejouer les sept tours hors Web en un fil neuf
depuis le compte de recette et comparer au N−1. La cause du premier appel lent reste à isoler.
