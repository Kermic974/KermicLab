# ADR 0051 — Recherche Web par index pour Lia et les professeurs

- Statut proposé, en attente de contre-expertise et de validation du propriétaire.
- Chantier [Recherche Internet sécurisée](../chantiers/agents-web-research.md).
- PR [#479](https://github.com/Kermic974/KermicLab/pull/479), suite de [#476](https://github.com/Kermic974/KermicLab/pull/476).

Le compte local ne vérifie pas l’âge de son titulaire. L’accès initial exige donc un lien actif dans l’Espace famille, une autorisation du parent réauthentifié dont le rôle Parent a été attribué manuellement et le consentement explicite de l’enfant. La révocation coupe le consentement. Un nouveau lien commence sans autorisation et exige un nouvel opt-in. Une évolution pour les adultes devra établir une preuve appropriée.

Le Worker principal vérifie la politique et le quota dans D1. Il appelle seulement la liaison privée `WEB_RESEARCH_INDEX`. Cette liaison permet de remplacer le fournisseur sans modifier Lia ni les professeurs. L’adaptateur proposé interroge Brave Search en mode strict avec des requêtes limitées à un domaine chacune, à partir de l’identifiant d’une notion publique. Le site affiche des liens HTTPS exacts datés du jour de recherche. Aucun document distant ni extrait ne rejoint le modèle. Cette décision borne le périmètre à la découverte de ressources complémentaires au catalogue.

Les URL de résultats ne déclenchent aucun accès serveur. L’adaptateur contacte uniquement l’origine fixe du moteur et refuse les redirections HTTP. Une extension vers la lecture Web nécessiterait un ADR et un transport qui fixe la résolution à une adresse publique vérifiée et contrôle chaque redirection, ainsi qu’une nouvelle revue de traitement du contenu non fiable.

La PR reste en draft pendant la validation. Le fournisseur, ses conditions de traitement des requêtes, les domaines initiaux et le test réel depuis une préproduction doivent être approuvés avant activation. La décision et les validations suivent le [contrat de répartition des rôles IA](../governance/CONTRAT-REPARTITION-ROLES-IA-V0.9.md).

[Documentation du fournisseur](https://api-dashboard.search.brave.com/api-reference/web/search/get) · [Liaisons Cloudflare Workers](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/)
