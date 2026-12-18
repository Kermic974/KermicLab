# Préprod : corriger l’hôte intégré après renommage

La plateforme Access reste liée au Worker. Le Worker actif antérieur au renommage rejetait le nouvel hôte avant la lecture de l’identité. Ne pas assouplir la règle Access, sinon le refus d’hôte persiste de toute façon.

Correction transitoire : retargeter uniquement le module actuellement servi par `kermiclab-preprod`, sans reprendre un module de recette ni toucher à la D1. L’utilitaire `scripts/retarget-preprod-host.mjs` traite l’export multipart ou le module, met à jour l’hôte dans le code et dans les ressources UTF-8 compressées, et refuse les formats inattendus. Les blocs et ressources sans ancien hôte gardent leur contenu à l’identique. Ne jamais versionner l’export du Worker : il contient des paramètres privés.

1. Identifier la version servie à 100 % et vérifier que c’est aussi la dernière version, pour permettre l’héritage strict des liaisons.
2. Préparer une version sans trafic avec le même runtime et les mêmes liaisons. Contrôler dans la version non servie les handlers, les liaisons nommées (D1, IA, services, secret) et leurs cibles sans lire les valeurs secrètes.
3. Ne rien modifier dans Access, ses règles ou ses identités. Utiliser uniquement le Worker de préprod. Rediriger son trafic vers la version contrôlée ; conserver la version antérieure pour le retour arrière.
4. Vérifier la redirection Access sans session, puis connecter le propriétaire via Access et ouvrir le portail ainsi qu’une page de profil de démo sans action d’écriture. Le refus sans session doit être conservé. Si la session du propriétaire n’est pas disponible, distinguer la vérification publique de la connexion de bout en bout.

Test : `node --test tests/unit/retarget-preprod-host.test.mjs`. La reconstruction portable (hôte et paramètres à l’exécution) reste une suite distincte, documentée dans #520.
