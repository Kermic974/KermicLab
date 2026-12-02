# Recherche Internet sécurisée — Lia et professeurs

Statut : proposition à implémenter, aucune activation en production.

## Contrat fonctionnel
- Profil : consentement explicite désactivé par défaut, autorisations individuelles, ajout/suppression de sources personnelles soumises à validation.
- Back-office : interrupteur global, autorisation par agent, liste blanche globale et spécialisée, révocation, quotas et audit.
- Skill mutualisé `web-research`, indépendant du fournisseur LLM, utilisé par Lia et les professeurs.
- Autorisation effective : plateforme ET profil ET agent ET autorisation de la chaîne de délégation. Refus prioritaire. Sources : union des listes globales, agent et personnelles validées, moins les interdictions. Les sources personnelles restent propres au profil.
- Sources candidates à qualifier : eduscol.education.fr, lumni.fr, cnrs.fr, bnf.fr, ac-reunion.fr, inserm.fr, mnhn.fr, ign.fr, cnrtl.fr, britishcouncil.org. Aucun domaine activé sans validation.

## Sécurité
Contrôles serveur sur identité et permissions, URL HTTPS, hôtes exacts normalisés, DNS et adresses privées, redirections contrôlées à chaque saut, protection SSRF et DNS rebinding via transport sécurisé, limites de taille et durée, contenu externe non fiable et isolé des instructions, aucune donnée personnelle envoyée au moteur. Recherche restreinte aux domaines autorisés dès la requête ; filtrage des résultats avant lecture et citation. Pas de contournement par délégation, cache ou fournisseur LLM. Révocation effective à chaque appel.

## Lots
- [ ] Auditer les modèles de profil, référentiel agents, orchestration, migrations et conventions du dépôt.
- [ ] Implémenter persistance et API authentifiées, migrations compatibles, interface profil.
- [ ] Implémenter moteur de permissions et skill avec fournisseur configurable et citations URL/date.
- [ ] Intégrer Lia et professeurs, propagation des restrictions aux délégations.
- [ ] Back-office : validation des sources, listes, autorisations, quotas et audit minimisé.
- [ ] Tests unitaires, intégration et UI ; vérifier refus par défaut, agent bloqué, source non validée, révocation, isolation des profils, redirections, SSRF, injection et régression hors ligne.
- [ ] CI complète et revue sécurité avant activation ; aucune fusion automatique.
