

// Called only after the parent Worker verifies both hostname and Cloudflare Access identity.
const personasDirectory = "/recette/personas";
const personasPrefix = "/recette/personas/";
const personasApi = "/recette/personas-api/";
const personas = {"enfant":{"id":"448e726d-4c48-450e-ba67-86d5422472a1","name":"Élève recette","role":"visiteur","page":"accueil"},"parent":{"id":"bca2cb70-c7b2-4c05-baf3-e2b39e562a0e","name":"Parent recette","role":"parent","page":"accueil"},"professeur":{"id":"f36a20c0-1cd6-4656-8913-2b5b60449af4","name":"Julien Virelande","role":"prof","page":"accueil"},"solo":{"id":"92b21ab0-7862-4b27-bc28-9a94c1eb5f4b","name":"Solo recette","role":"visiteur","page":"accueil"},"enfant-lina":{"id":"186167bc-db9b-4c3c-946e-6f7b9f272b2c","name":"Lina","role":"visiteur","page":"accueil","niveau":"5e"},"enfant-noe":{"id":"78781334-4646-4494-9948-890dbff4505a","name":"Noé","role":"visiteur","page":"accueil","niveau":"4e"},"prof-soutien":{"id":"c633c59c-943c-4cb0-be7f-d59410a9524f","name":"Lila Rivelune","role":"prof","page":"suivi"},"eleve-cp-1":{"id":"35371b9d-38f6-48ee-a418-865e98f04a27","name":"Anouk","role":"visiteur","page":"accueil","niveau":"CP","classOnly":true,"cohort":"primaire"},"eleve-cp-2":{"id":"c569d648-2e69-4554-ae86-c1e05695a761","name":"Samy","role":"visiteur","page":"accueil","niveau":"CP","classOnly":true,"cohort":"primaire"},"eleve-ce1-1":{"id":"5d063f87-510b-4e0e-a978-819366ec18b4","name":"Iris","role":"visiteur","page":"accueil","niveau":"CE1","classOnly":true,"cohort":"primaire"},"eleve-ce1-2":{"id":"1fd3e5f5-480d-4966-ac60-9552ae5b3489","name":"Nino","role":"visiteur","page":"accueil","niveau":"CE1","classOnly":true,"cohort":"primaire"},"eleve-ce2-1":{"id":"e53b25f2-d9b9-4bd6-a432-76a83ef48c0b","name":"Maya","role":"visiteur","page":"accueil","niveau":"CE2","classOnly":true,"cohort":"primaire"},"eleve-ce2-2":{"id":"661c5d59-5dd8-4962-a278-e75446780961","name":"Elio","role":"visiteur","page":"accueil","niveau":"CE2","classOnly":true,"cohort":"primaire"},"eleve-cm1-1":{"id":"fef32779-179f-4da2-ac27-918f4e3ee0df","name":"Nina","role":"visiteur","page":"accueil","niveau":"CM1","classOnly":true,"cohort":"primaire"},"eleve-cm1-2":{"id":"6084bcbf-df79-4d3b-a096-0c09ed4c956c","name":"Téo","role":"visiteur","page":"accueil","niveau":"CM1","classOnly":true,"cohort":"primaire"},"eleve-cm2-1":{"id":"b9216715-e3aa-4985-a637-c18460cbd4e0","name":"Lola","role":"visiteur","page":"accueil","niveau":"CM2","classOnly":true,"cohort":"primaire"},"eleve-cm2-2":{"id":"81d09c04-4e19-4fc5-a7ae-f987f0b6ecbf","name":"Yanis","role":"visiteur","page":"accueil","niveau":"CM2","classOnly":true,"cohort":"primaire"},"prof-cp":{"id":"37f3a946-0d6b-4470-a4ce-2e9059ddd99b","name":"Ariane Briselac","role":"prof","page":"suivi","niveau":"Primaire","cohort":"primaire","agent":"prof-cp","sujets":["mathematiques","francais"],"niveaux":["CP"]},"prof-ce1":{"id":"a5e68350-79ce-418f-a43b-50a4db7e1d79","name":"Hugo Montbrume","role":"prof","page":"suivi","niveau":"Primaire","cohort":"primaire","agent":"prof-ce1","sujets":["mathematiques","francais"],"niveaux":["CE1"]},"prof-ce2":{"id":"5288a719-d7a3-49f3-a070-2b3e96d9b1de","name":"Clémence Roselière","role":"prof","page":"suivi","niveau":"Primaire","cohort":"primaire","agent":"prof-ce2","sujets":["mathematiques","francais"],"niveaux":["CE2"]},"prof-cm1":{"id":"8c925095-feb6-46db-a10f-e42eb435dfd2","name":"Idriss Ormeval","role":"prof","page":"suivi","niveau":"Primaire","cohort":"primaire","agent":"prof-cm1","sujets":["mathematiques","francais"],"niveaux":["CM1"]},"prof-cm2":{"id":"9f82b517-0bdf-4d28-aed6-3fe22e7abcc4","name":"Anaïs Prismont","role":"prof","page":"suivi","niveau":"Primaire","cohort":"primaire","agent":"prof-cm2","sujets":["mathematiques","francais"],"niveaux":["CM2"]},"prof-college-francais":{"id":"ac8f59f0-7c20-4082-a5cd-e91cefadb20c","name":"Maud Sylverive","role":"prof","page":"suivi","niveau":"Collège","cohort":"college","agent":"prof-college-francais","sujets":["francais"],"niveaux":["5e","4e","3e"]},"prof-college-histoire-geo":{"id":"ce3df472-cfbc-4716-ac1b-991a364dab21","name":"Yan Brumepont","role":"prof","page":"suivi","niveau":"Collège","cohort":"college","agent":"prof-college-histoire-geo","sujets":["histoire","geographie","emc"],"niveaux":["5e","4e","3e"]},"prof-college-anglais":{"id":"03bec928-061c-4a42-aa4f-bbe495e96a1f","name":"Sonia Mervalac","role":"prof","page":"suivi","niveau":"Collège","cohort":"college","agent":"prof-college-anglais","sujets":["anglais"],"niveaux":["5e","4e","3e"]},"prof-college-svt":{"id":"3b54821a-25de-49f2-ae2a-d37d62574a47","name":"Nassim Valétoile","role":"prof","page":"suivi","niveau":"Collège","cohort":"college","agent":"prof-college-svt","sujets":["svt"],"niveaux":["5e","4e","3e"]},"prof-college-physique-chimie":{"id":"005d7d8d-8793-478a-a473-9cf1c52588db","name":"Élise Borélande","role":"prof","page":"suivi","niveau":"Collège","cohort":"college","agent":"prof-college-physique-chimie","sujets":["physique-chimie"],"niveaux":["5e","4e","3e"]},"prof-college-technologie":{"id":"62a38316-6ca9-49d3-a58a-8e125a778902","name":"Éric Cendrelac","role":"prof","page":"suivi","niveau":"Collège","cohort":"college","agent":"prof-college-technologie","sujets":["technologie"],"niveaux":["5e","4e","3e"]},"prof-college-arts":{"id":"b5908499-0a95-4514-aa7b-bae193f8738b","name":"Amina Azurive","role":"prof","page":"suivi","niveau":"Collège","cohort":"college","agent":"prof-college-arts","sujets":["arts-plastiques"],"niveaux":["5e","4e","3e"]},"prof-college-eps":{"id":"a43f1e43-9937-43da-ac77-5f2aa406b6f3","name":"David Orivert","role":"prof","page":"suivi","niveau":"Collège","cohort":"college","agent":"prof-college-eps","sujets":["eps"],"niveaux":["5e","4e","3e"]},"eleve-seconde-1":{"id":"1013ee01-a3cc-457d-ac9d-e846811ddcb8","name":"Aïna","role":"visiteur","page":"accueil","niveau":"Seconde","classOnly":true,"cohort":"lycee"},"eleve-seconde-2":{"id":"c6705bbc-8d1b-42e7-a622-91d04b58cc7c","name":"Malik","role":"visiteur","page":"accueil","niveau":"Seconde","classOnly":true,"cohort":"lycee"},"eleve-premiere-1":{"id":"6d3ec102-bf4e-4bde-a60e-a609673481e0","name":"Sofia","role":"visiteur","page":"accueil","niveau":"Première","classOnly":true,"cohort":"lycee"},"eleve-premiere-2":{"id":"530f1c20-7d1f-4146-a3c9-71885c69f3a9","name":"Noam","role":"visiteur","page":"accueil","niveau":"Première","classOnly":true,"cohort":"lycee"},"eleve-terminale-1":{"id":"10b16324-cb52-45b2-a30f-f6d0efbc1bed","name":"Léa","role":"visiteur","page":"accueil","niveau":"Terminale","classOnly":true,"cohort":"lycee"},"eleve-terminale-2":{"id":"2a424891-eedb-4c76-ad84-d55ea8446d21","name":"Ismaël","role":"visiteur","page":"accueil","niveau":"Terminale","classOnly":true,"cohort":"lycee"},"prof-lycee-maths":{"id":"e161241f-363f-4860-a486-bf9b220e50dd","name":"Amel Sereinval","role":"prof","page":"suivi","niveau":"Lycée","cohort":"lycee","agent":"prof-lycee-maths","sujets":["mathematiques"],"niveaux":["seconde","premiere","terminale"]},"prof-lycee-francais":{"id":"f8e327b1-9ad8-4c36-a4d8-0dba949548a0","name":"Lucien Astrerive","role":"prof","page":"suivi","niveau":"Lycée","cohort":"lycee","agent":"prof-lycee-francais","sujets":["francais"],"niveaux":["seconde","premiere","terminale"]},"prof-lycee-histoire-geo":{"id":"65e0cf16-29f1-4c90-af6e-f0d4d8b76788","name":"Diane Sablemont","role":"prof","page":"suivi","niveau":"Lycée","cohort":"lycee","agent":"prof-lycee-histoire-geo","sujets":["histoire","geographie","emc"],"niveaux":["seconde","premiere","terminale"]},"prof-lycee-anglais":{"id":"b2877bd7-71ec-44de-aece-74e9b931cd36","name":"Paul Aubéryl","role":"prof","page":"suivi","niveau":"Lycée","cohort":"lycee","agent":"prof-lycee-anglais","sujets":["anglais"],"niveaux":["seconde","premiere","terminale"]},"prof-lycee-svt":{"id":"9b8c69a9-b856-4138-a3e6-c351a6dc6d19","name":"Naïma Rivétoile","role":"prof","page":"suivi","niveau":"Lycée","cohort":"lycee","agent":"prof-lycee-svt","sujets":["svt"],"niveaux":["seconde","premiere","terminale"]},"prof-lycee-physique-chimie":{"id":"67a5750d-1603-4aa1-aee8-76394610f8a3","name":"Édouard Verdelac","role":"prof","page":"suivi","niveau":"Lycée","cohort":"lycee","agent":"prof-lycee-physique-chimie","sujets":["physique-chimie"],"niveaux":["seconde","premiere","terminale"]},"prof-lycee-ses":{"id":"490a6ce8-1d9a-4561-a52b-6b965c30260f","name":"Sarah Célérive","role":"prof","page":"suivi","niveau":"Lycée","cohort":"lycee","agent":"prof-lycee-ses","sujets":["ses"],"niveaux":["seconde","premiere","terminale"]},"prof-lycee-philosophie":{"id":"a389f335-ff5b-40e5-a5b9-7208843cbe79","name":"Milan Clairlande","role":"prof","page":"suivi","niveau":"Lycée","cohort":"lycee","agent":"prof-lycee-philosophie","sujets":["philosophie"],"niveaux":["terminale"]},"parent-prof-p":{"id":"e8b4eaf8-c1af-4fe0-ada4-94f4ac09e7ee","role":"parent","roles":["parent","prof"],"name":"Sam Clairvallon","page":"accueil","mix":true},"parent-prof-t":{"id":"e8b4eaf8-c1af-4fe0-ada4-94f4ac09e7ee","role":"prof","roles":["parent","prof"],"name":"Sam Clairvallon","page":"accueil","mix":true},"solo-base":{"id":"6bd72969-06ac-46ea-a77f-fc1c6b74657f","role":"visiteur","name":"Robin · Solo sans IA","page":"accueil","mix":true},"solo-ia":{"id":"cf74d910-85ab-435f-a824-fbc9bc6b52f5","role":"visiteur","name":"Alex · Solo avec IA","page":"accueil","mix":true},"enfant-mix-famille":{"id":"776f122f-0e2e-4b08-acf0-63a6dfb7b758","role":"visiteur","name":"Maë","niveau":"5e","page":"accueil","mix":true},"eleve-mix-classe":{"id":"0e2abbc4-d50f-49df-ae4b-bf216bcfe837","role":"visiteur","name":"Lou","niveau":"4e","page":"accueil","mix":true,"classOnly":true},"eleve-extension-6e-a-1":{"id":"d38f606c-5796-47b4-a088-9649f6114b44","name":"Mina","role":"visiteur","page":"accueil","niveau":"6e","cohort":"college","classOnly":true},"eleve-extension-6e-a-2":{"id":"5263ef8e-3b00-46b8-a3bc-bc81ed276776","name":"Jules","role":"visiteur","page":"accueil","niveau":"6e","cohort":"college","classOnly":true},"eleve-extension-5e-a-1":{"id":"d987e14a-cc7f-4917-a912-c1e2e9ca8bf7","name":"Inès","role":"visiteur","page":"accueil","niveau":"5e","cohort":"college","classOnly":true},"eleve-extension-5e-b-1":{"id":"fe9959fb-4ac2-4f82-ae5e-0355ed292355","name":"Sacha","role":"visiteur","page":"accueil","niveau":"5e","cohort":"college","classOnly":true},"eleve-extension-4e-b-1":{"id":"a0655f76-4ef5-4314-a1e7-7d45bf0d9f11","name":"Yasmine","role":"visiteur","page":"accueil","niveau":"4e","cohort":"college","classOnly":true},"eleve-extension-4e-b-2":{"id":"36598891-a7f6-4020-a442-f971ce8361e2","name":"Eden","role":"visiteur","page":"accueil","niveau":"4e","cohort":"college","classOnly":true},"eleve-extension-3e-a-1":{"id":"f7e831cf-86b1-4682-a5fa-c32b0f01b1f2","name":"Milo","role":"visiteur","page":"accueil","niveau":"3e","cohort":"college","classOnly":true},"eleve-extension-seconde-a-1":{"id":"5c85c7d0-c60e-4262-a702-2a45dc5a823c","name":"Nora","role":"visiteur","page":"accueil","niveau":"Seconde","cohort":"lycee","classOnly":true},"eleve-extension-seconde-a-2":{"id":"ec2ee706-4811-465f-ac3d-af51b31a4c48","name":"Ilyan","role":"visiteur","page":"accueil","niveau":"Seconde","cohort":"lycee","classOnly":true},"eleve-extension-seconde-a-3":{"id":"e7638665-2d64-4c6f-ab21-e8d2ffe99db4","name":"Salomé","role":"visiteur","page":"accueil","niveau":"Seconde","cohort":"lycee","classOnly":true},"eleve-extension-seconde-b-1":{"id":"d8468d1b-0c50-4dd9-a5dd-6956897b19cd","name":"Isaac","role":"visiteur","page":"accueil","niveau":"Seconde","cohort":"lycee","classOnly":true},"eleve-extension-seconde-b-2":{"id":"0504d0e7-5bbd-4209-aed5-4af965f1d2e2","name":"Zoé","role":"visiteur","page":"accueil","niveau":"Seconde","cohort":"lycee","classOnly":true},"eleve-extension-premiere-a-1":{"id":"aadf8ddb-7953-40a2-a4e6-e6dd473b1804","name":"Livia","role":"visiteur","page":"accueil","niveau":"Première","cohort":"lycee","classOnly":true},"eleve-extension-premiere-a-2":{"id":"8041fa9a-9cbf-4b33-ad50-83cfd1ab2c29","name":"Adem","role":"visiteur","page":"accueil","niveau":"Première","cohort":"lycee","classOnly":true},"eleve-extension-premiere-a-3":{"id":"0bde1111-096c-4624-ae4c-1cabad3c4ae5","name":"Axelle","role":"visiteur","page":"accueil","niveau":"Première","cohort":"lycee","classOnly":true},"eleve-extension-premiere-b-1":{"id":"b2c78bbe-6ef8-4463-a01a-b7a48fd3f886","name":"Elias","role":"visiteur","page":"accueil","niveau":"Première","cohort":"lycee","classOnly":true},"eleve-extension-premiere-b-2":{"id":"ad499e9e-7cad-47de-a495-46f53d61a622","name":"Tess","role":"visiteur","page":"accueil","niveau":"Première","cohort":"lycee","classOnly":true},"eleve-extension-terminale-a-1":{"id":"e3bf38d2-e923-48cd-a6af-38edae8cd2be","name":"Maëlle","role":"visiteur","page":"accueil","niveau":"Terminale","cohort":"lycee","classOnly":true},"eleve-extension-terminale-a-2":{"id":"cea581e3-f428-4f80-afc1-43a729333848","name":"Gabriel","role":"visiteur","page":"accueil","niveau":"Terminale","cohort":"lycee","classOnly":true},"eleve-extension-terminale-b-1":{"id":"4a1c074b-ab0f-4e22-a869-83218420bed0","name":"Sara","role":"visiteur","page":"accueil","niveau":"Terminale","cohort":"lycee","classOnly":true},"eleve-extension-terminale-b-2":{"id":"6730545e-8453-4a76-afbc-3a712c55a4eb","name":"Nils","role":"visiteur","page":"accueil","niveau":"Terminale","cohort":"lycee","classOnly":true},"parent-foyer-a":{"id":"c9dd8ea3-909d-44ea-ae43-cc69b42a17b9","name":"Nadia Pollenrive","role":"parent","page":"accueil"},"parent-foyer-b":{"id":"19071998-b5aa-4719-a276-e451732fc487","name":"Thomas Pollenrive","role":"parent","page":"accueil"},"enfant-foyer-elo":{"id":"e378f0b4-9681-4808-aabf-bd0e9d7b73ce","name":"Éloi Pollenrive","role":"visiteur","niveau":"5e","page":"accueil"},"eleve-effectif-2c9060d2-3":{"id":"c8c84136-a012-4334-a5d8-9f73a8e9d15d","name":"Aliya","role":"visiteur","page":"accueil","niveau":"3e","cohort":"college","classOnly":true},"eleve-effectif-2c9060d2-4":{"id":"68ab91ec-08b6-4f55-a8fd-dea5155177e8","name":"Roxane","role":"visiteur","page":"accueil","niveau":"3e","cohort":"college","classOnly":true},"eleve-effectif-2c9060d2-5":{"id":"149b3666-60cf-4264-a179-201614cae23f","name":"Victor","role":"visiteur","page":"accueil","niveau":"3e","cohort":"college","classOnly":true},"eleve-effectif-2c9060d2-6":{"id":"8d0986f7-f8b9-4550-a2fa-89dacc752484","name":"Énora","role":"visiteur","page":"accueil","niveau":"3e","cohort":"college","classOnly":true},"eleve-effectif-2c9060d2-7":{"id":"58b9b475-b9e8-4a89-a333-48f84b81e047","name":"Kayden","role":"visiteur","page":"accueil","niveau":"3e","cohort":"college","classOnly":true},"eleve-effectif-2c9060d2-8":{"id":"06596bf0-2334-4201-a018-569424a2e649","name":"Amandine","role":"visiteur","page":"accueil","niveau":"3e","cohort":"college","classOnly":true},"eleve-effectif-16b8127c-2":{"id":"01adbf79-ca26-4659-a5cb-dfda4716f407","name":"Marius","role":"visiteur","page":"accueil","niveau":"4e","cohort":"college","classOnly":true},"eleve-effectif-16b8127c-3":{"id":"e9570a68-1bfb-4878-aa8e-1c081e10b181","name":"Liyana","role":"visiteur","page":"accueil","niveau":"4e","cohort":"college","classOnly":true},"eleve-effectif-16b8127c-4":{"id":"c033105f-3ebb-4905-a894-25ca64f9e5e5","name":"Tiago","role":"visiteur","page":"accueil","niveau":"4e","cohort":"college","classOnly":true},"eleve-effectif-16b8127c-5":{"id":"0549fa55-a40e-4d6d-a51e-a0ffe2798edf","name":"Océane","role":"visiteur","page":"accueil","niveau":"4e","cohort":"college","classOnly":true},"eleve-effectif-16b8127c-6":{"id":"92c89592-6cd1-49d4-a502-6fe6a7cd330a","name":"Rayan","role":"visiteur","page":"accueil","niveau":"4e","cohort":"college","classOnly":true},"eleve-effectif-16b8127c-7":{"id":"2014afbe-2ca1-46d8-aac2-81d9cc069484","name":"Zélie","role":"visiteur","page":"accueil","niveau":"4e","cohort":"college","classOnly":true},"eleve-effectif-16b8127c-8":{"id":"30c2747b-9252-4225-a60d-aeb5fa3a098f","name":"Bastien","role":"visiteur","page":"accueil","niveau":"4e","cohort":"college","classOnly":true},"eleve-effectif-f749a283-4":{"id":"489fbdfa-cb97-4fd6-adb3-f2ff1e824f0c","name":"Ilona","role":"visiteur","page":"accueil","niveau":"4e","cohort":"college","classOnly":true},"eleve-effectif-f749a283-5":{"id":"e3807d00-148f-46d6-a972-88e0028deb78","name":"Yara","role":"visiteur","page":"accueil","niveau":"4e","cohort":"college","classOnly":true},"eleve-effectif-f749a283-6":{"id":"8c626ad7-a2e4-482c-a2d9-92623a6fbfea","name":"Liam","role":"visiteur","page":"accueil","niveau":"4e","cohort":"college","classOnly":true},"eleve-effectif-f749a283-7":{"id":"c7729328-b9be-49e6-aacf-f10959bb787b","name":"Dahlia","role":"visiteur","page":"accueil","niveau":"4e","cohort":"college","classOnly":true},"eleve-effectif-f749a283-8":{"id":"bec9840a-a8da-44d7-ac32-ecb9ddca374c","name":"Antonin","role":"visiteur","page":"accueil","niveau":"4e","cohort":"college","classOnly":true},"eleve-effectif-5544553d-2":{"id":"74117dd9-8a63-473a-aa89-63f7000356f6","name":"Sélène","role":"visiteur","page":"accueil","niveau":"5e","cohort":"college","classOnly":true},"eleve-effectif-5544553d-3":{"id":"3e5f38f6-5f7a-4417-aed8-4c8092231179","name":"Aurore","role":"visiteur","page":"accueil","niveau":"5e","cohort":"college","classOnly":true},"eleve-effectif-5544553d-4":{"id":"98ce6e24-f4c7-404f-a618-0f734fcbc439","name":"Dorian","role":"visiteur","page":"accueil","niveau":"5e","cohort":"college","classOnly":true},"eleve-effectif-5544553d-5":{"id":"a5affded-05c9-47ac-a4fe-df30ff2ce39d","name":"Léonie","role":"visiteur","page":"accueil","niveau":"5e","cohort":"college","classOnly":true},"eleve-effectif-5544553d-6":{"id":"9180413d-11d5-4f0e-a297-dcba9eb29b3f","name":"Milan","role":"visiteur","page":"accueil","niveau":"5e","cohort":"college","classOnly":true},"eleve-effectif-5544553d-7":{"id":"79bcf7f9-8d4a-4458-a157-d5e28118fc84","name":"Éva","role":"visiteur","page":"accueil","niveau":"5e","cohort":"college","classOnly":true},"eleve-effectif-5544553d-8":{"id":"f5b8d87a-8fcc-48d0-a0fb-736e0e6f0c71","name":"Sami","role":"visiteur","page":"accueil","niveau":"5e","cohort":"college","classOnly":true},"eleve-effectif-a250653e-3":{"id":"963fc66a-2fe6-4843-ad66-dc696f87262e","name":"Manel","role":"visiteur","page":"accueil","niveau":"5e","cohort":"college","classOnly":true},"eleve-effectif-a250653e-4":{"id":"27b3f5ea-6545-4d63-a6c6-78eabe1e1ec0","name":"Ayden","role":"visiteur","page":"accueil","niveau":"5e","cohort":"college","classOnly":true},"eleve-effectif-a250653e-5":{"id":"1cdaacbc-a5d5-4807-a5d3-8ecf0b328a8c","name":"Alix","role":"visiteur","page":"accueil","niveau":"5e","cohort":"college","classOnly":true},"eleve-effectif-a250653e-6":{"id":"ee3d6fdf-745f-495f-ac97-4c355e21cc4d","name":"Saël","role":"visiteur","page":"accueil","niveau":"5e","cohort":"college","classOnly":true},"eleve-effectif-a250653e-7":{"id":"a8969167-6fca-4cda-a0c1-f7c566c5a7f8","name":"Élina","role":"visiteur","page":"accueil","niveau":"5e","cohort":"college","classOnly":true},"eleve-effectif-a250653e-8":{"id":"24b073de-47bd-4cab-a2de-0a8bd17cf944","name":"Lyana","role":"visiteur","page":"accueil","niveau":"5e","cohort":"college","classOnly":true},"eleve-effectif-d4bf2f33-3":{"id":"bbb74d93-9154-4e42-a786-4c10bcd3d175","name":"Corentin","role":"visiteur","page":"accueil","niveau":"6e","cohort":"college","classOnly":true},"eleve-effectif-d4bf2f33-4":{"id":"a5d54e20-5665-45bc-a022-0cefa6ae4c64","name":"Elsa","role":"visiteur","page":"accueil","niveau":"6e","cohort":"college","classOnly":true},"eleve-effectif-d4bf2f33-5":{"id":"7776b121-1758-4b45-a3b3-321d572161d9","name":"Anis","role":"visiteur","page":"accueil","niveau":"6e","cohort":"college","classOnly":true},"eleve-effectif-d4bf2f33-6":{"id":"6c1740df-b334-4c8c-a5a7-732c34f92098","name":"Iris","role":"visiteur","page":"accueil","niveau":"6e","cohort":"college","classOnly":true},"eleve-effectif-d4bf2f33-7":{"id":"a016f2de-986e-445d-afbb-305d4059f88b","name":"Léo","role":"visiteur","page":"accueil","niveau":"6e","cohort":"college","classOnly":true},"eleve-effectif-d4bf2f33-8":{"id":"d60ecf67-3fdb-433c-a783-206b022ee735","name":"Jeanne","role":"visiteur","page":"accueil","niveau":"6e","cohort":"college","classOnly":true},"eleve-effectif-12c91f4c-3":{"id":"8f1bfd8b-3108-4e8d-abe0-4cf845287e15","name":"Alana","role":"visiteur","page":"accueil","niveau":"Première","cohort":"lycee","classOnly":true},"eleve-effectif-12c91f4c-4":{"id":"8f831e0e-9148-4526-afb0-4e9db6607f33","name":"Younes","role":"visiteur","page":"accueil","niveau":"Première","cohort":"lycee","classOnly":true},"eleve-effectif-12c91f4c-5":{"id":"ff541c1d-4858-4a13-ab76-9b7c19f98bda","name":"Aya","role":"visiteur","page":"accueil","niveau":"Première","cohort":"lycee","classOnly":true},"eleve-effectif-12c91f4c-6":{"id":"10977b8d-37da-4572-a8f6-a17e432601e1","name":"Clara","role":"visiteur","page":"accueil","niveau":"Première","cohort":"lycee","classOnly":true},"eleve-effectif-12c91f4c-7":{"id":"511143e8-acc1-4f6e-a636-ab67921edc61","name":"Liv","role":"visiteur","page":"accueil","niveau":"Première","cohort":"lycee","classOnly":true},"eleve-effectif-12c91f4c-8":{"id":"a90ab78c-6a1a-4b96-a1a5-979a2acd103d","name":"Naël","role":"visiteur","page":"accueil","niveau":"Première","cohort":"lycee","classOnly":true},"eleve-effectif-5af11f7a-6":{"id":"f1e53394-a59a-459b-a2ba-1cdb33aeeb10","name":"Élise","role":"visiteur","page":"accueil","niveau":"Première","cohort":"lycee","classOnly":true},"eleve-effectif-5af11f7a-7":{"id":"41d06f51-c694-40fc-a4b9-6a5a8bf6068d","name":"Noémie","role":"visiteur","page":"accueil","niveau":"Première","cohort":"lycee","classOnly":true},"eleve-effectif-5af11f7a-8":{"id":"3a956659-09b7-42af-a7a8-f9ea6a0a0fe4","name":"Paco","role":"visiteur","page":"accueil","niveau":"Première","cohort":"lycee","classOnly":true},"eleve-effectif-606045e5-3":{"id":"b88f8876-ad02-4e4b-a293-8efdfb56fbb6","name":"Elisa","role":"visiteur","page":"accueil","niveau":"Seconde","cohort":"lycee","classOnly":true},"eleve-effectif-606045e5-4":{"id":"56b681fd-0f96-42c9-a2be-ccbfe447b4af","name":"Zayn","role":"visiteur","page":"accueil","niveau":"Seconde","cohort":"lycee","classOnly":true},"eleve-effectif-606045e5-5":{"id":"18beb045-1d8f-4d2e-a125-8d7101d4f3ec","name":"Maya","role":"visiteur","page":"accueil","niveau":"Seconde","cohort":"lycee","classOnly":true},"eleve-effectif-606045e5-6":{"id":"8625c03a-55f8-41cc-a150-0f8439a08fa7","name":"Charlie","role":"visiteur","page":"accueil","niveau":"Seconde","cohort":"lycee","classOnly":true},"eleve-effectif-606045e5-7":{"id":"b3df66bc-8095-498b-ab7e-651b53d7977b","name":"Elsaïm","role":"visiteur","page":"accueil","niveau":"Seconde","cohort":"lycee","classOnly":true},"eleve-effectif-606045e5-8":{"id":"d468dc55-2b87-4942-a706-48d4bc2b5448","name":"Cassandre","role":"visiteur","page":"accueil","niveau":"Seconde","cohort":"lycee","classOnly":true},"eleve-effectif-0f59b9dd-6":{"id":"903bacb7-1ad5-400c-a397-672a37e78b62","name":"Maélys","role":"visiteur","page":"accueil","niveau":"Seconde","cohort":"lycee","classOnly":true},"eleve-effectif-0f59b9dd-7":{"id":"97a2ab8a-2bc9-45db-ac7c-bf91433be1d9","name":"Chloé","role":"visiteur","page":"accueil","niveau":"Seconde","cohort":"lycee","classOnly":true},"eleve-effectif-0f59b9dd-8":{"id":"a17225f5-88bb-4685-a25a-e3635b017ed5","name":"Lino","role":"visiteur","page":"accueil","niveau":"Seconde","cohort":"lycee","classOnly":true},"eleve-effectif-ba67845c-3":{"id":"06b2e451-7696-4905-a7be-0f6ef6a2f65e","name":"Flora","role":"visiteur","page":"accueil","niveau":"Terminale","cohort":"lycee","classOnly":true},"eleve-effectif-ba67845c-4":{"id":"823cb6b2-ac3c-4e9a-a5a6-e496b4a34328","name":"Anaya","role":"visiteur","page":"accueil","niveau":"Terminale","cohort":"lycee","classOnly":true},"eleve-effectif-ba67845c-5":{"id":"fdad5441-1f46-4906-afaa-d61752143805","name":"Séraphin","role":"visiteur","page":"accueil","niveau":"Terminale","cohort":"lycee","classOnly":true},"eleve-effectif-ba67845c-6":{"id":"6781937d-b1fd-403d-a18b-4eb678428604","name":"Iona","role":"visiteur","page":"accueil","niveau":"Terminale","cohort":"lycee","classOnly":true},"eleve-effectif-ba67845c-7":{"id":"33340c98-0ba7-4eb3-ab57-b845ae0089ef","name":"Sevan","role":"visiteur","page":"accueil","niveau":"Terminale","cohort":"lycee","classOnly":true},"eleve-effectif-ba67845c-8":{"id":"abed3889-2e94-4dc0-a86f-86442648eaea","name":"Elya","role":"visiteur","page":"accueil","niveau":"Terminale","cohort":"lycee","classOnly":true},"eleve-effectif-bbf5c178-5":{"id":"54440b16-28f0-4d31-aba2-1633b8b3f398","name":"Lison","role":"visiteur","page":"accueil","niveau":"Terminale","cohort":"lycee","classOnly":true},"eleve-effectif-bbf5c178-6":{"id":"458d2235-9231-428b-a4a2-6851acb5d545","name":"Maé","role":"visiteur","page":"accueil","niveau":"Terminale","cohort":"lycee","classOnly":true},"eleve-effectif-bbf5c178-7":{"id":"7a4454b6-c3b6-48b6-ac56-3e4054093f8b","name":"Malo","role":"visiteur","page":"accueil","niveau":"Terminale","cohort":"lycee","classOnly":true},"eleve-effectif-bbf5c178-8":{"id":"35600aba-514c-4522-ac5c-627a5c73dc90","name":"Lena","role":"visiteur","page":"accueil","niveau":"Terminale","cohort":"lycee","classOnly":true},"solo-gratuit":{"id":"b98798bf-4111-430c-a2cb-2217fb9be8ba","name":"Solo témoin Gratuit","role":"visiteur","page":"accueil","mix":true},"mix-camille-p":{"id":"2a2157e8-8fe0-4be4-a72d-ceedc0de0bc6","name":"Camille Rochesaule","role":"parent","roles":["parent","prof"],"mix":true,"page":"accueil"},"mix-camille-t":{"id":"2a2157e8-8fe0-4be4-a72d-ceedc0de0bc6","name":"Camille Rochesaule","role":"prof","roles":["parent","prof"],"mix":true,"page":"accueil"},"mix-morgan-p":{"id":"b1aeacee-9d32-4b7f-a2d0-e02e18af7d80","name":"Morgan Auberive","role":"parent","roles":["parent","prof"],"mix":true,"page":"accueil"},"mix-morgan-t":{"id":"b1aeacee-9d32-4b7f-a2d0-e02e18af7d80","name":"Morgan Auberive","role":"prof","roles":["parent","prof"],"mix":true,"page":"accueil"},"mix-sacha":{"id":"6b35c3b5-05bc-45e6-a47a-54b2ce0c4eeb","name":"Sacha Boisambre","role":"parent","roles":["parent"],"mix":true,"page":"accueil"},"mix-dorian":{"id":"29a4e97f-4390-4bc4-a378-5eb100105218","name":"Dorian Nacreval","role":"prof","roles":["prof"],"mix":true,"page":"accueil"},"mix-ana":{"id":"c2888cdf-b359-483d-ac19-8c6a1aacf3f2","name":"Ana Rochesaule","role":"visiteur","niveau":"5e","page":"accueil","mix":true},"mix-noa":{"id":"6e3233ab-8026-4b0d-a1f5-b298cfea9acc","name":"Noa Auberive","role":"visiteur","niveau":"5e","page":"accueil","mix":true},"mix-eden":{"id":"4a84dca9-a6a9-4173-a032-d65802582114","name":"Éden Boisambre","role":"visiteur","niveau":"5e","page":"accueil","mix":true},"mix-milo":{"id":"675528ea-329a-4b38-a3bb-ee2bdd60666f","name":"Milo Rochesaule","role":"visiteur","niveau":"5e","page":"accueil","mix":true},"fe-maya-p":{"id":"8561bf85-7dc9-42f1-aa7f-45c836ad8b9b","name":"Maya Rivemer","role":"parent","roles":["parent","prof"],"mix":true,"page":"accueil"},"fe-maya-t":{"id":"8561bf85-7dc9-42f1-aa7f-45c836ad8b9b","name":"Maya Rivemer","role":"prof","roles":["parent","prof"],"mix":true,"page":"accueil"},"fe-salome-p":{"id":"f1a44e88-d8a8-4c07-aa3f-f86771dc29f6","name":"Salomé Passebois","role":"parent","roles":["parent","prof"],"mix":true,"page":"accueil"},"fe-salome-t":{"id":"f1a44e88-d8a8-4c07-aa3f-f86771dc29f6","name":"Salomé Passebois","role":"prof","roles":["parent","prof"],"mix":true,"page":"accueil"},"fe-yanis-p":{"id":"677c59ef-2365-498c-af46-b65bb822c392","name":"Yanis Passebois","role":"parent","roles":["parent","prof"],"mix":true,"page":"accueil"},"fe-yanis-t":{"id":"677c59ef-2365-498c-af46-b65bb822c392","name":"Yanis Passebois","role":"prof","roles":["parent","prof"],"mix":true,"page":"accueil"},"fe-zoe-p":{"id":"e5c4eeed-31ea-4b48-aabf-c51bdf7907de","name":"Zoé Clairorme","role":"parent","roles":["parent","prof"],"mix":true,"page":"accueil"},"fe-zoe-t":{"id":"e5c4eeed-31ea-4b48-aabf-c51bdf7907de","name":"Zoé Clairorme","role":"prof","roles":["parent","prof"],"mix":true,"page":"accueil"},"fe-amir":{"id":"6e6e960b-4c1f-4807-af02-f56bb0c58d25","name":"Amir Clairorme","role":"parent","roles":["parent"],"mix":true,"page":"accueil"},"fe-ilona":{"id":"a0e652dd-8886-4756-a218-8d6ee0a28845","name":"Ilona Ormebrume","role":"prof","roles":["prof"],"mix":true,"page":"accueil"},"fe-nino":{"id":"8c981cbf-6468-4098-a9ae-344640b32718","name":"Nino Rivemer","role":"visiteur","roles":["visiteur"],"mix":true,"page":"accueil","niveau":"5e"},"fe-celia":{"id":"9b0ab0b5-1e85-4b94-a0bd-89ce71ed2133","name":"Célia Vanelune","role":"visiteur","roles":["visiteur"],"mix":true,"page":"accueil","niveau":"5e","classOnly":true},"fe-ilan":{"id":"289e4cd9-e986-44a6-a196-6e5ea03bef6a","name":"Ilan Passebois","role":"visiteur","roles":["visiteur"],"mix":true,"page":"accueil","niveau":"5e"},"fe-eliott":{"id":"00a14865-f9f1-4b2f-a6ee-c8b7645e01b9","name":"Eliott Sablive","role":"visiteur","roles":["visiteur"],"mix":true,"page":"accueil","niveau":"4e","classOnly":true},"fe-lina":{"id":"c8b505c4-5965-41a9-acc0-50444ac0e835","name":"Lina Clairorme","role":"visiteur","roles":["visiteur"],"mix":true,"page":"accueil","niveau":"4e"},"fe-ambre":{"id":"918f8d22-25a6-45e9-a019-fd373aeecb91","name":"Ambre Nérivage","role":"visiteur","roles":["visiteur"],"mix":true,"page":"accueil","niveau":"4e","classOnly":true}};
const cohortMembership={"eleve-cp-1":{"cycle":"primaire","grade":"CP","age":"6–10 ans","kind":"eleve","label":"Anouk"},"eleve-cp-2":{"cycle":"primaire","grade":"CP","age":"6–10 ans","kind":"eleve","label":"Samy"},"eleve-ce1-1":{"cycle":"primaire","grade":"CE1","age":"6–10 ans","kind":"eleve","label":"Iris"},"eleve-ce1-2":{"cycle":"primaire","grade":"CE1","age":"6–10 ans","kind":"eleve","label":"Nino"},"eleve-ce2-1":{"cycle":"primaire","grade":"CE2","age":"6–10 ans","kind":"eleve","label":"Maya"},"eleve-ce2-2":{"cycle":"primaire","grade":"CE2","age":"6–10 ans","kind":"eleve","label":"Elio"},"eleve-cm1-1":{"cycle":"primaire","grade":"CM1","age":"6–10 ans","kind":"eleve","label":"Nina"},"eleve-cm1-2":{"cycle":"primaire","grade":"CM1","age":"6–10 ans","kind":"eleve","label":"Téo"},"eleve-cm2-1":{"cycle":"primaire","grade":"CM2","age":"6–10 ans","kind":"eleve","label":"Lola"},"eleve-cm2-2":{"cycle":"primaire","grade":"CM2","age":"6–10 ans","kind":"eleve","label":"Yanis"},"prof-cp":{"cycle":"primaire","grade":"CP","age":"6–10 ans","kind":"prof","label":"Professeur de CP","agent":"prof-cp"},"prof-ce1":{"cycle":"primaire","grade":"CE1","age":"6–10 ans","kind":"prof","label":"Professeur de CE1","agent":"prof-ce1"},"prof-ce2":{"cycle":"primaire","grade":"CE2","age":"6–10 ans","kind":"prof","label":"Professeur de CE2","agent":"prof-ce2"},"prof-cm1":{"cycle":"primaire","grade":"CM1","age":"6–10 ans","kind":"prof","label":"Professeur de CM1","agent":"prof-cm1"},"prof-cm2":{"cycle":"primaire","grade":"CM2","age":"6–10 ans","kind":"prof","label":"Professeur de CM2","agent":"prof-cm2"},"enfant-lina":{"cycle":"college","grade":"5e","age":"11–14 ans","kind":"eleve","label":"Lina","section":"5e A"},"enfant-noe":{"cycle":"college","grade":"4e","age":"11–14 ans","kind":"eleve","label":"Noé","section":"4e A"},"enfant":{"cycle":"college","grade":"3e","age":"11–14 ans","kind":"eleve","label":"Élève recette","section":"3e A"},"professeur":{"cycle":"college","grade":"","age":"11–14 ans","kind":"prof","label":"Maths · professeur existant","agent":"prof-college-maths"},"prof-college-francais":{"cycle":"college","grade":"","age":"11–14 ans","kind":"prof","label":"Français","agent":"prof-college-francais"},"prof-college-histoire-geo":{"cycle":"college","grade":"","age":"11–14 ans","kind":"prof","label":"Histoire-géo","agent":"prof-college-histoire-geo"},"prof-college-anglais":{"cycle":"college","grade":"","age":"11–14 ans","kind":"prof","label":"Anglais","agent":"prof-college-anglais"},"prof-college-svt":{"cycle":"college","grade":"","age":"11–14 ans","kind":"prof","label":"SVT","agent":"prof-college-svt"},"prof-college-physique-chimie":{"cycle":"college","grade":"","age":"11–14 ans","kind":"prof","label":"Physique-chimie","agent":"prof-college-physique-chimie"},"prof-college-technologie":{"cycle":"college","grade":"","age":"11–14 ans","kind":"prof","label":"Technologie","agent":"prof-college-technologie"},"prof-college-arts":{"cycle":"college","grade":"","age":"11–14 ans","kind":"prof","label":"Arts plastiques","agent":"prof-college-arts"},"prof-college-eps":{"cycle":"college","grade":"","age":"11–14 ans","kind":"prof","label":"EPS","agent":"prof-college-eps"},"eleve-seconde-1":{"cycle":"lycee","grade":"seconde","age":"15–17 ans","kind":"eleve","label":"Aïna","section":"Seconde A"},"eleve-seconde-2":{"cycle":"lycee","grade":"seconde","age":"15–17 ans","kind":"eleve","label":"Malik","section":"Seconde A"},"eleve-premiere-1":{"cycle":"lycee","grade":"premiere","age":"15–17 ans","kind":"eleve","label":"Sofia","section":"Première A"},"eleve-premiere-2":{"cycle":"lycee","grade":"premiere","age":"15–17 ans","kind":"eleve","label":"Noam","section":"Première A"},"eleve-terminale-1":{"cycle":"lycee","grade":"terminale","age":"15–17 ans","kind":"eleve","label":"Léa","section":"Terminale A"},"eleve-terminale-2":{"cycle":"lycee","grade":"terminale","age":"15–17 ans","kind":"eleve","label":"Ismaël","section":"Terminale A"},"prof-lycee-maths":{"cycle":"lycee","grade":"","age":"15–17 ans","kind":"prof","label":"Maths","agent":"prof-lycee-maths"},"prof-lycee-francais":{"cycle":"lycee","grade":"","age":"15–17 ans","kind":"prof","label":"Français","agent":"prof-lycee-francais"},"prof-lycee-histoire-geo":{"cycle":"lycee","grade":"","age":"15–17 ans","kind":"prof","label":"Histoire-géo","agent":"prof-lycee-histoire-geo"},"prof-lycee-anglais":{"cycle":"lycee","grade":"","age":"15–17 ans","kind":"prof","label":"Anglais","agent":"prof-lycee-anglais"},"prof-lycee-svt":{"cycle":"lycee","grade":"","age":"15–17 ans","kind":"prof","label":"SVT","agent":"prof-lycee-svt"},"prof-lycee-physique-chimie":{"cycle":"lycee","grade":"","age":"15–17 ans","kind":"prof","label":"Physique-chimie","agent":"prof-lycee-physique-chimie"},"prof-lycee-ses":{"cycle":"lycee","grade":"","age":"15–17 ans","kind":"prof","label":"SES","agent":"prof-lycee-ses"},"prof-lycee-philosophie":{"cycle":"lycee","grade":"","age":"15–17 ans","kind":"prof","label":"Philosophie","agent":"prof-lycee-philosophie"},"prof-soutien":{"cycle":"outils","grade":"","age":"","kind":"prof","label":"Professeur de soutien"},"eleve-extension-6e-a-1":{"cycle":"college","grade":"6e","age":"11–14 ans","kind":"eleve","label":"Mina","section":"6e A"},"eleve-extension-6e-a-2":{"cycle":"college","grade":"6e","age":"11–14 ans","kind":"eleve","label":"Jules","section":"6e A"},"eleve-extension-5e-a-1":{"cycle":"college","grade":"5e","age":"11–14 ans","kind":"eleve","label":"Inès","section":"5e A"},"eleve-extension-5e-b-1":{"cycle":"college","grade":"5e","age":"11–14 ans","kind":"eleve","label":"Sacha","section":"5e B"},"eleve-extension-4e-b-1":{"cycle":"college","grade":"4e","age":"11–14 ans","kind":"eleve","label":"Yasmine","section":"4e B"},"eleve-extension-4e-b-2":{"cycle":"college","grade":"4e","age":"11–14 ans","kind":"eleve","label":"Eden","section":"4e B"},"eleve-extension-3e-a-1":{"cycle":"college","grade":"3e","age":"11–14 ans","kind":"eleve","label":"Milo","section":"3e A"},"eleve-extension-seconde-a-1":{"cycle":"lycee","grade":"seconde","age":"15–17 ans","kind":"eleve","label":"Nora","section":"Seconde A"},"eleve-extension-seconde-a-2":{"cycle":"lycee","grade":"seconde","age":"15–17 ans","kind":"eleve","label":"Ilyan","section":"Seconde A"},"eleve-extension-seconde-a-3":{"cycle":"lycee","grade":"seconde","age":"15–17 ans","kind":"eleve","label":"Salomé","section":"Seconde A"},"eleve-extension-seconde-b-1":{"cycle":"lycee","grade":"seconde","age":"15–17 ans","kind":"eleve","label":"Isaac","section":"Seconde B"},"eleve-extension-seconde-b-2":{"cycle":"lycee","grade":"seconde","age":"15–17 ans","kind":"eleve","label":"Zoé","section":"Seconde B"},"eleve-extension-premiere-a-1":{"cycle":"lycee","grade":"premiere","age":"15–17 ans","kind":"eleve","label":"Livia","section":"Première A"},"eleve-extension-premiere-a-2":{"cycle":"lycee","grade":"premiere","age":"15–17 ans","kind":"eleve","label":"Adem","section":"Première A"},"eleve-extension-premiere-a-3":{"cycle":"lycee","grade":"premiere","age":"15–17 ans","kind":"eleve","label":"Axelle","section":"Première A"},"eleve-extension-premiere-b-1":{"cycle":"lycee","grade":"premiere","age":"15–17 ans","kind":"eleve","label":"Elias","section":"Première B"},"eleve-extension-premiere-b-2":{"cycle":"lycee","grade":"premiere","age":"15–17 ans","kind":"eleve","label":"Tess","section":"Première B"},"eleve-extension-terminale-a-1":{"cycle":"lycee","grade":"terminale","age":"15–17 ans","kind":"eleve","label":"Maëlle","section":"Terminale A"},"eleve-extension-terminale-a-2":{"cycle":"lycee","grade":"terminale","age":"15–17 ans","kind":"eleve","label":"Gabriel","section":"Terminale A"},"eleve-extension-terminale-b-1":{"cycle":"lycee","grade":"terminale","age":"15–17 ans","kind":"eleve","label":"Sara","section":"Terminale B"},"eleve-extension-terminale-b-2":{"cycle":"lycee","grade":"terminale","age":"15–17 ans","kind":"eleve","label":"Nils","section":"Terminale B"},"eleve-mix-classe":{"cycle":"college","grade":"4e","age":"11–14 ans","kind":"eleve","label":"Lou","section":"4e B"},"eleve-effectif-2c9060d2-3":{"cycle":"college","grade":"3e","age":"11–14 ans","kind":"eleve","label":"Aliya","section":"3e A"},"eleve-effectif-2c9060d2-4":{"cycle":"college","grade":"3e","age":"11–14 ans","kind":"eleve","label":"Roxane","section":"3e A"},"eleve-effectif-2c9060d2-5":{"cycle":"college","grade":"3e","age":"11–14 ans","kind":"eleve","label":"Victor","section":"3e A"},"eleve-effectif-2c9060d2-6":{"cycle":"college","grade":"3e","age":"11–14 ans","kind":"eleve","label":"Énora","section":"3e A"},"eleve-effectif-2c9060d2-7":{"cycle":"college","grade":"3e","age":"11–14 ans","kind":"eleve","label":"Kayden","section":"3e A"},"eleve-effectif-2c9060d2-8":{"cycle":"college","grade":"3e","age":"11–14 ans","kind":"eleve","label":"Amandine","section":"3e A"},"eleve-effectif-16b8127c-2":{"cycle":"college","grade":"4e","age":"11–14 ans","kind":"eleve","label":"Marius","section":"4e A"},"eleve-effectif-16b8127c-3":{"cycle":"college","grade":"4e","age":"11–14 ans","kind":"eleve","label":"Liyana","section":"4e A"},"eleve-effectif-16b8127c-4":{"cycle":"college","grade":"4e","age":"11–14 ans","kind":"eleve","label":"Tiago","section":"4e A"},"eleve-effectif-16b8127c-5":{"cycle":"college","grade":"4e","age":"11–14 ans","kind":"eleve","label":"Océane","section":"4e A"},"eleve-effectif-16b8127c-6":{"cycle":"college","grade":"4e","age":"11–14 ans","kind":"eleve","label":"Rayan","section":"4e A"},"eleve-effectif-16b8127c-7":{"cycle":"college","grade":"4e","age":"11–14 ans","kind":"eleve","label":"Zélie","section":"4e A"},"eleve-effectif-16b8127c-8":{"cycle":"college","grade":"4e","age":"11–14 ans","kind":"eleve","label":"Bastien","section":"4e A"},"eleve-effectif-f749a283-4":{"cycle":"college","grade":"4e","age":"11–14 ans","kind":"eleve","label":"Ilona","section":"4e B"},"eleve-effectif-f749a283-5":{"cycle":"college","grade":"4e","age":"11–14 ans","kind":"eleve","label":"Yara","section":"4e B"},"eleve-effectif-f749a283-6":{"cycle":"college","grade":"4e","age":"11–14 ans","kind":"eleve","label":"Liam","section":"4e B"},"eleve-effectif-f749a283-7":{"cycle":"college","grade":"4e","age":"11–14 ans","kind":"eleve","label":"Dahlia","section":"4e B"},"eleve-effectif-f749a283-8":{"cycle":"college","grade":"4e","age":"11–14 ans","kind":"eleve","label":"Antonin","section":"4e B"},"eleve-effectif-5544553d-2":{"cycle":"college","grade":"5e","age":"11–14 ans","kind":"eleve","label":"Sélène","section":"5e B"},"eleve-effectif-5544553d-3":{"cycle":"college","grade":"5e","age":"11–14 ans","kind":"eleve","label":"Aurore","section":"5e B"},"eleve-effectif-5544553d-4":{"cycle":"college","grade":"5e","age":"11–14 ans","kind":"eleve","label":"Dorian","section":"5e B"},"eleve-effectif-5544553d-5":{"cycle":"college","grade":"5e","age":"11–14 ans","kind":"eleve","label":"Léonie","section":"5e B"},"eleve-effectif-5544553d-6":{"cycle":"college","grade":"5e","age":"11–14 ans","kind":"eleve","label":"Milan","section":"5e B"},"eleve-effectif-5544553d-7":{"cycle":"college","grade":"5e","age":"11–14 ans","kind":"eleve","label":"Éva","section":"5e B"},"eleve-effectif-5544553d-8":{"cycle":"college","grade":"5e","age":"11–14 ans","kind":"eleve","label":"Sami","section":"5e B"},"eleve-effectif-a250653e-3":{"cycle":"college","grade":"5e","age":"11–14 ans","kind":"eleve","label":"Manel","section":"5e A"},"eleve-effectif-a250653e-4":{"cycle":"college","grade":"5e","age":"11–14 ans","kind":"eleve","label":"Ayden","section":"5e A"},"eleve-effectif-a250653e-5":{"cycle":"college","grade":"5e","age":"11–14 ans","kind":"eleve","label":"Alix","section":"5e A"},"eleve-effectif-a250653e-6":{"cycle":"college","grade":"5e","age":"11–14 ans","kind":"eleve","label":"Saël","section":"5e A"},"eleve-effectif-a250653e-7":{"cycle":"college","grade":"5e","age":"11–14 ans","kind":"eleve","label":"Élina","section":"5e A"},"eleve-effectif-a250653e-8":{"cycle":"college","grade":"5e","age":"11–14 ans","kind":"eleve","label":"Lyana","section":"5e A"},"eleve-effectif-d4bf2f33-3":{"cycle":"college","grade":"6e","age":"11–14 ans","kind":"eleve","label":"Corentin","section":"6e A"},"eleve-effectif-d4bf2f33-4":{"cycle":"college","grade":"6e","age":"11–14 ans","kind":"eleve","label":"Elsa","section":"6e A"},"eleve-effectif-d4bf2f33-5":{"cycle":"college","grade":"6e","age":"11–14 ans","kind":"eleve","label":"Anis","section":"6e A"},"eleve-effectif-d4bf2f33-6":{"cycle":"college","grade":"6e","age":"11–14 ans","kind":"eleve","label":"Iris","section":"6e A"},"eleve-effectif-d4bf2f33-7":{"cycle":"college","grade":"6e","age":"11–14 ans","kind":"eleve","label":"Léo","section":"6e A"},"eleve-effectif-d4bf2f33-8":{"cycle":"college","grade":"6e","age":"11–14 ans","kind":"eleve","label":"Jeanne","section":"6e A"},"eleve-effectif-12c91f4c-3":{"cycle":"lycee","grade":"premiere","age":"15–17 ans","kind":"eleve","label":"Alana","section":"Première B"},"eleve-effectif-12c91f4c-4":{"cycle":"lycee","grade":"premiere","age":"15–17 ans","kind":"eleve","label":"Younes","section":"Première B"},"eleve-effectif-12c91f4c-5":{"cycle":"lycee","grade":"premiere","age":"15–17 ans","kind":"eleve","label":"Aya","section":"Première B"},"eleve-effectif-12c91f4c-6":{"cycle":"lycee","grade":"premiere","age":"15–17 ans","kind":"eleve","label":"Clara","section":"Première B"},"eleve-effectif-12c91f4c-7":{"cycle":"lycee","grade":"premiere","age":"15–17 ans","kind":"eleve","label":"Liv","section":"Première B"},"eleve-effectif-12c91f4c-8":{"cycle":"lycee","grade":"premiere","age":"15–17 ans","kind":"eleve","label":"Naël","section":"Première B"},"eleve-effectif-5af11f7a-6":{"cycle":"lycee","grade":"premiere","age":"15–17 ans","kind":"eleve","label":"Élise","section":"Première A"},"eleve-effectif-5af11f7a-7":{"cycle":"lycee","grade":"premiere","age":"15–17 ans","kind":"eleve","label":"Noémie","section":"Première A"},"eleve-effectif-5af11f7a-8":{"cycle":"lycee","grade":"premiere","age":"15–17 ans","kind":"eleve","label":"Paco","section":"Première A"},"eleve-effectif-606045e5-3":{"cycle":"lycee","grade":"seconde","age":"15–17 ans","kind":"eleve","label":"Elisa","section":"Seconde B"},"eleve-effectif-606045e5-4":{"cycle":"lycee","grade":"seconde","age":"15–17 ans","kind":"eleve","label":"Zayn","section":"Seconde B"},"eleve-effectif-606045e5-5":{"cycle":"lycee","grade":"seconde","age":"15–17 ans","kind":"eleve","label":"Maya","section":"Seconde B"},"eleve-effectif-606045e5-6":{"cycle":"lycee","grade":"seconde","age":"15–17 ans","kind":"eleve","label":"Charlie","section":"Seconde B"},"eleve-effectif-606045e5-7":{"cycle":"lycee","grade":"seconde","age":"15–17 ans","kind":"eleve","label":"Elsaïm","section":"Seconde B"},"eleve-effectif-606045e5-8":{"cycle":"lycee","grade":"seconde","age":"15–17 ans","kind":"eleve","label":"Cassandre","section":"Seconde B"},"eleve-effectif-0f59b9dd-6":{"cycle":"lycee","grade":"seconde","age":"15–17 ans","kind":"eleve","label":"Maélys","section":"Seconde A"},"eleve-effectif-0f59b9dd-7":{"cycle":"lycee","grade":"seconde","age":"15–17 ans","kind":"eleve","label":"Chloé","section":"Seconde A"},"eleve-effectif-0f59b9dd-8":{"cycle":"lycee","grade":"seconde","age":"15–17 ans","kind":"eleve","label":"Lino","section":"Seconde A"},"eleve-effectif-ba67845c-3":{"cycle":"lycee","grade":"terminale","age":"15–17 ans","kind":"eleve","label":"Flora","section":"Terminale B"},"eleve-effectif-ba67845c-4":{"cycle":"lycee","grade":"terminale","age":"15–17 ans","kind":"eleve","label":"Anaya","section":"Terminale B"},"eleve-effectif-ba67845c-5":{"cycle":"lycee","grade":"terminale","age":"15–17 ans","kind":"eleve","label":"Séraphin","section":"Terminale B"},"eleve-effectif-ba67845c-6":{"cycle":"lycee","grade":"terminale","age":"15–17 ans","kind":"eleve","label":"Iona","section":"Terminale B"},"eleve-effectif-ba67845c-7":{"cycle":"lycee","grade":"terminale","age":"15–17 ans","kind":"eleve","label":"Sevan","section":"Terminale B"},"eleve-effectif-ba67845c-8":{"cycle":"lycee","grade":"terminale","age":"15–17 ans","kind":"eleve","label":"Elya","section":"Terminale B"},"eleve-effectif-bbf5c178-5":{"cycle":"lycee","grade":"terminale","age":"15–17 ans","kind":"eleve","label":"Lison","section":"Terminale A"},"eleve-effectif-bbf5c178-6":{"cycle":"lycee","grade":"terminale","age":"15–17 ans","kind":"eleve","label":"Maé","section":"Terminale A"},"eleve-effectif-bbf5c178-7":{"cycle":"lycee","grade":"terminale","age":"15–17 ans","kind":"eleve","label":"Malo","section":"Terminale A"},"eleve-effectif-bbf5c178-8":{"cycle":"lycee","grade":"terminale","age":"15–17 ans","kind":"eleve","label":"Lena","section":"Terminale A"}};
const cohortProfScopes={"37f3a946-0d6b-4470-a4ce-2e9059ddd99b":[["mathematiques","francais"],2,["CP"]],"a5e68350-79ce-418f-a43b-50a4db7e1d79":[["mathematiques","francais"],2,["CE1"]],"5288a719-d7a3-49f3-a070-2b3e96d9b1de":[["mathematiques","francais"],2,["CE2"]],"8c925095-feb6-46db-a10f-e42eb435dfd2":[["mathematiques","francais"],2,["CM1"]],"9f82b517-0bdf-4d28-aed6-3fe22e7abcc4":[["mathematiques","francais"],2,["CM2"]],"ac8f59f0-7c20-4082-a5cd-e91cefadb20c":[["francais"],1,["5e","4e","3e"]],"ce3df472-cfbc-4716-ac1b-991a364dab21":[["histoire","geographie","emc"],3,["5e","4e","3e"]],"03bec928-061c-4a42-aa4f-bbe495e96a1f":[["anglais"],1,["5e","4e","3e"]],"3b54821a-25de-49f2-ae2a-d37d62574a47":[["svt"],1,["5e","4e","3e"]],"005d7d8d-8793-478a-a473-9cf1c52588db":[["physique-chimie"],1,["5e","4e","3e"]],"62a38316-6ca9-49d3-a58a-8e125a778902":[["technologie"],1,["5e","4e","3e"]],"b5908499-0a95-4514-aa7b-bae193f8738b":[["arts-plastiques"],1,["5e","4e","3e"]],"a43f1e43-9937-43da-ac77-5f2aa406b6f3":[["eps"],1,["5e","4e","3e"]],"e161241f-363f-4860-a486-bf9b220e50dd":[["mathematiques"],1,["seconde","premiere","terminale"]],"f8e327b1-9ad8-4c36-a4d8-0dba949548a0":[["francais"],1,["seconde","premiere","terminale"]],"65e0cf16-29f1-4c90-af6e-f0d4d8b76788":[["histoire","geographie","emc"],3,["seconde","premiere","terminale"]],"b2877bd7-71ec-44de-aece-74e9b931cd36":[["anglais"],1,["seconde","premiere","terminale"]],"9b8c69a9-b856-4138-a3e6-c351a6dc6d19":[["svt"],1,["seconde","premiere","terminale"]],"67a5750d-1603-4aa1-aee8-76394610f8a3":[["physique-chimie"],1,["seconde","premiere","terminale"]],"490a6ce8-1d9a-4561-a52b-6b965c30260f":[["ses"],1,["seconde","premiere","terminale"]],"a389f335-ff5b-40e5-a5b9-7208843cbe79":[["philosophie"],1,["terminale"]],"e8b4eaf8-c1af-4fe0-ada4-94f4ac09e7ee":[["mathematiques"],1,["4e"]]};
const personaTitles = {enfant:"Enfant-élève", parent:"Parent", professeur:"Professeur", solo:"Solo", "enfant-lina":"Lina · 5e", "enfant-noe":"Noé · 4e", "prof-soutien":"Professeur de soutien"};
const personaDescriptions = {
  enfant:"Rattaché au parent et à la classe de 3e. Retrouve son programme et ses travaux de recette.",
  parent:"Trois enfants fictifs rattachés. Ouvre le tableau de bord de l’espace famille.",
  professeur:"Une classe de maths de 3e avec les travaux du compte Élève historique.",
  solo:"Aucun parent, enfant ou professeur lié.",
 "enfant-lina":"Compte enfant de recette, rattaché à la famille et au professeur de soutien.",
 "enfant-noe":"Compte enfant de recette, rattaché à la famille et au professeur de soutien.",
 "prof-soutien":"Soutien individuel pour les trois enfants, dans toutes les matières du catalogue."
};
const personaMethods = new Set([
  "GET /api/compte-local/moi", "GET /api/compte-local/souscription", "GET /api/compte-local/web-research",
  "POST /api/compte-local/deconnexion",
  "GET /api/famille/moi", "GET /api/famille/tableau", "GET /api/famille/mes-cahiers", "GET /api/famille/mes-activites",
  "PUT /api/famille/bilan", "PUT /api/famille/resultats", "POST /api/famille/activites", "POST /api/famille/cahiers",
  "GET /api/professeur/moi", "GET /api/professeur/mes-professeurs", "GET /api/professeur/mes-activites",
  "GET /api/professeur/classes", "GET /api/professeur/eleves", "GET /api/professeur/activites",
  "PUT /api/professeur/bilan", "PUT /api/professeur/resultats", "PUT /api/professeur/profil",
  "POST /api/professeur/activites", "POST /api/professeur/classes"
]);
const personaPublicRoutes = new Set(["GET /api/catalogue","GET /api/suggestions","GET /api/llm/status","GET /api/status","GET /api/parcours","GET /api/theme","GET /api/labos"]);
const personaEncode = new TextEncoder();
const personaHex = b => Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
const personaHash = async s => personaHex(await crypto.subtle.digest("SHA-256",personaEncode.encode(s)));
const personaRandom = n => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n)))).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
const personaJson = (value,status=200) => Response.json(value,{status,headers:EE});
const personaSafeJson = value => JSON.stringify(value).replaceAll("<","\\u003c");
const personaHtml = (body, nonce = null) => new Response('<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>KermicLab · Recette des profils</title></head><body>'+body+'</body></html>',{
  headers:{...EE,"content-type":"text/html; charset=utf-8","referrer-policy":"same-origin",
    "content-security-policy":"default-src 'none'; style-src 'unsafe-inline'; "+(nonce?"script-src 'nonce-"+nonce+"'; ":"")+"base-uri 'none'; form-action 'self'; frame-ancestors 'none'"}
});
const maquettePlaces=new Set(["progression","accueil","agenda","parcours","programme-3e","bureau","discuter","famille","enseigner","apprendre","suivi","espaces","atelier","metiers","nouveautes","profil","aide","compte","jouer-2048","labo-cercle","labo-atomes","labo-titrage","jouer-sudoku","jouer-belote","jouer-demineur","jouer-echecs","jouer-mots-croises","jouer-mots-fleches","jouer-pendu","jouer-poker-texas-holdem","labo-business-plan","labo-quantique","labo-marche-ses","labo-systeme-solaire","labo-remediation-tdah","feuille-de-route","confidentialite","mentions-legales","boite-a-idees"]);
const maquetteReturn=url=>{
 const destination=url.searchParams.get("maquette");
 return maquettePlaces.has(destination)?destination:null;
};
function portraitRecette(stableId, variant='adulte') {
 let h=2166136261; const k=typeof stableId==='string'?stableId:'';
 for(let i=0;i<k.length;i++)h=Math.imul(h^k.charCodeAt(i),16777619)>>>0;
 const pick=(a,s)=>{let n=h^s;n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return a[((n^(n>>>16))>>>0)%a.length];};
 const [skin,shade]=pick([['#f3c6a6','#a85a40'],['#e4ad85','#945135'],['#c98662','#77432c'],['#ad6f4f','#60351f'],['#8b503b','#48291f'],['#754536','#3e241e']],0xe380a87d);
 const [bg,light,top]=pick([['#deeff5','#f3f9f8','#24516c'],['#f2e7fa','#fff8fb','#624280'],['#e1f1e8','#f4fbef','#24604b'],['#f8e9d8','#fff6e8','#a04e37'],['#e2ebfb','#f3f7ff','#3c598a'],['#f7e4ea','#fff3f4','#914357']],0x9e3779b9);
 const hair=pick(['#27232d','#382924','#533329','#784732','#5d4035','#48363c','#514740'],0x67a06658);
 const [rear,front]=pick([
  ['', 'M17 31c-3-3-4-7-3-11 0-9 7-12 14-11 8-5 21 2 22 11l-2 11-4 1v-8c-6 0-11-3-14-7-4 5-9 7-10 8v7z'],
  ['M15 37c-2-9-3-15 1-22s11-8 16-8c12 0 18 7 18 19l-1 18-9 4-2-16H26l-2 17-9-5z','M17 34v-9c2-9 8-14 17-14 10 0 17 7 16 15l-2 8-3 1-2-9c-7-1-11-4-13-8-3 5-7 9-11 11l-1 5z'],
  ['', 'M15 29v-7c0-9 6-14 16-14s17 5 18 14v8l-3 1-3-6V21H21v7l-4 2z'],
  ['M14 30c-2-3-2-6 0-8-1-3 1-6 4-7 0-4 4-6 7-5 1-4 6-5 9-3 3-2 7 0 8 3 4 0 7 3 7 7 3 2 3 6 2 8l-1 17-12 5H25l-11-6z','M16 28v-6c2-8 9-12 16-12 8 0 14 4 16 12v8l-4 1v-6c-2 1-5 1-7-1-4 2-7 1-9-1-3 1-6 0-8-2v7z'],
  ['', 'M17 32c-2-6-2-11 1-16 2-4 7-6 12-6 5-2 10 0 13 3 5 4 6 9 5 18l-3 1-2-7-1-6c-8 5-15 6-22 6v7z'],
  ['M11 24c-3-3-2-8 1-9 0-5 6-7 10-4 5-5 14-5 20 0 4-3 10-1 10 4 3 2 4 6 1 9 2 7 0 15-3 23l-10 3V26H24v24l-10-3c-3-8-5-16-3-23z','M16 34c-3-6-3-12 0-17 4-4 10-6 16-6s12 2 16 6c3 5 3 11 0 17l-3 1-2-9c-8 0-11-4-11-8-2 5-6 8-12 9l-1 8z']
 ],0x2a879afe);
 const face=pick(['M18 29c0-10 6-16 14-16s14 6 14 16v5c0 11-7 17-14 17s-14-6-14-17z','M17 29c0-10 7-16 15-16s15 6 15 16l-1 6c-1 9-7 16-14 16s-13-7-14-16z','M18 28c0-10 6-16 14-16s14 6 14 16v6c0 8-5 16-14 16s-14-8-14-16z'],0x165667b1);
 const path=(d,c)=>d?'<path d="'+d+'" fill="'+c+'"/>':'';
 const glasses=pick([true,false,false,false],0x85ebca77)?'<path d="M21 29h9v6h-9zm13 0h9v6h-9zm-4 2h4" fill="none" stroke="#382d32" stroke-width="1.25" stroke-linejoin="round"/>':'';
 const collar=variant==='eleve'?'M24 53q8 7 16 0M19 59l-1 5m27-5 1 5':'M23 53l6 6 3-4 3 4 6-6';
 return '<svg class="portrait-recette" width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" rx="14" fill="'+bg+'"/><circle cx="32" cy="30" r="23" fill="'+light+'"/><path d="M4 35a28 28 0 0 1 24-27m11 1a28 28 0 0 1 19 18" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="1.25" stroke-linecap="round"/>'+path(rear,hair)+path('M5 64c2-7 8-10 16-12l5-3v-4h12v4l5 3c8 2 14 5 16 12z',top)+path('M26 44h12v7c-3 4-9 4-12 0z',shade)+path('M19 32c-5-2-5 6 0 7m26-7c5-2 5 6 0 7',skin)+path(face,skin)+path(front,hair)+'<path d="M25 32h.12m13 0h.12" stroke="#2b2228" stroke-linecap="round" stroke-width="2.55"/><path d="M32 34l-1 4h1m-4 4q4 3 8 0" fill="none" stroke="'+shade+'" stroke-width="1.12" stroke-linecap="round" stroke-linejoin="round"/>'+glasses+'<path d="'+collar+'" fill="none" stroke="'+light+'" stroke-opacity=".72" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

const chooserStyles="*{box-sizing:border-box}\nbody{background:#f3f6fb;color:#142646;font:1rem/1.48 system-ui,sans-serif;margin:0}\nmain{max-width:76rem;margin:auto;padding:1rem max(1rem,env(safe-area-inset-left)) 2rem}\na{color:#174c89}h1,h2,h3,h4,p{margin-top:0}\n.intro{background:linear-gradient(115deg,#112f53,#245d77);color:white;border-radius:1.15rem;padding:clamp(.85rem,3vw,1.7rem);margin-bottom:1.3rem}\n.intro p:first-child{font-size:.76rem;letter-spacing:.13em;font-weight:800;color:#dceeff;margin-bottom:.3rem}\n.intro h1{margin-bottom:.3rem;font-size:clamp(1.7rem,5vw,2.7rem);line-height:1.1}\n.intro nav{display:flex;flex-wrap:wrap;gap:.45rem}.intro nav a{padding:.35rem .65rem;background:#fff;color:#12375d;border-radius:.5rem;font-weight:750}\nh2{font-size:clamp(1.22rem,2.7vw,1.65rem);margin-bottom:.6rem}\n.accounts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));gap:.55rem;list-style:none;padding:0;margin:0 0 .85rem}\n.profil{min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:.37rem;background:#fff;border:1px solid #c5d6e8;border-radius:.78rem;padding:.68rem;overflow-wrap:anywhere}\n.identite{display:flex;align-items:center;gap:.53rem;min-width:0}\n.identite svg{width:3.4rem;height:3.4rem;flex:none;border-radius:.71rem}\n.identite h4{margin:0 0 .12rem;font-size:1.02rem;line-height:1.22}\n.badge{display:inline-block;background:#e8f0fa;color:#22486c;border-radius:.47rem;padding:.16rem .43rem;font-size:.81em;font-weight:750}\n.badge.role{background:#e8ecfc;color:#273d76}.badge.ok{background:#e2f4e9;color:#1c523a}.badge.close{background:#f8efd9;color:#5a3d08}\n.profil dl{display:grid;gap:.16rem;margin:0;width:100%}.profil dl div{display:grid;grid-template-columns:minmax(4.4rem,auto) 1fr;gap:.35rem}\n.profil dt{color:#355776;font-size:.83em}.profil dd{margin:0;font-size:.87em;font-weight:700}\n.profil form{width:100%;margin-top:auto}.quota{font-size:.8em;margin:0;color:#31506d}\nbutton{width:100%;font:inherit;font-weight:730;background:#e9f1fb;color:#173c6a;border:1px solid #b1c9e3;border-radius:.55rem;min-height:44px;padding:.42rem .53rem;cursor:pointer;text-align:left;display:flex;justify-content:space-between;gap:.3rem}\nbutton:hover{background:#dceaff} :focus-visible{outline:3px solid #235cb9;outline-offset:3px}\ndetails{margin:.65rem 0;padding:.65rem .85rem;background:#f9fbfe;border:1px solid #c7d7e7;border-radius:.85rem}\nsummary{cursor:pointer;min-height:44px;line-height:2}.level h3{margin:.32rem 0}.classe>h4{margin:.4rem 0}.classe small{margin-left:.3rem;color:#355776;font-weight:600}\nfooter{padding-top:.7rem;font-size:.87em;color:#3b536d}\n.discipline{display:block;color:#365b7a;font-size:.81em;margin-top:.18rem}\n.badge.foyer-type{display:block;width:fit-content;margin-top:.17rem;background:#edf7f1;color:#2c5742;font-size:.73rem}\n";
const chooserNames={"professeur": ["Julien Virelande", "Mathématiques · Collège"], "prof-soutien": ["Lila Rivelune", "Soutien individuel · Toutes matières"], "parent-prof-p": ["Sam Clairvallon", "Vue Famille"], "parent-prof-t": ["Sam Clairvallon", "Mathématiques · Vue Enseigner"], "prof-cp": ["Ariane Briselac", "CP"], "prof-ce1": ["Hugo Montbrume", "CE1"], "prof-ce2": ["Clémence Roselière", "CE2"], "prof-cm1": ["Idriss Ormeval", "CM1"], "prof-cm2": ["Anaïs Prismont", "CM2"], "prof-college-francais": ["Maud Sylverive", "Français · Collège"], "prof-college-histoire-geo": ["Yan Brumepont", "Histoire-géo · Collège"], "prof-college-anglais": ["Sonia Mervalac", "Anglais · Collège"], "prof-college-svt": ["Nassim Valétoile", "SVT · Collège"], "prof-college-physique-chimie": ["Élise Borélande", "Physique-chimie · Collège"], "prof-college-technologie": ["Éric Cendrelac", "Technologie · Collège"], "prof-college-arts": ["Amina Azurive", "Arts plastiques · Collège"], "prof-college-eps": ["David Orivert", "EPS · Collège"], "prof-lycee-maths": ["Amel Sereinval", "Mathématiques · Lycée"], "prof-lycee-francais": ["Lucien Astrerive", "Français · Lycée"], "prof-lycee-histoire-geo": ["Diane Sablemont", "Histoire-géo · Lycée"], "prof-lycee-anglais": ["Paul Aubéryl", "Anglais · Lycée"], "prof-lycee-svt": ["Naïma Rivétoile", "SVT · Lycée"], "prof-lycee-physique-chimie": ["Édouard Verdelac", "Physique-chimie · Lycée"], "prof-lycee-ses": ["Sarah Célérive", "SES · Lycée"], "prof-lycee-philosophie": ["Milan Clairlande", "Philosophie · Lycée"]};
async function chooserFacts(env){
 const ids=[...new Set(Object.values(personas).map(x=>x.id))];
 const q=(sql,...params)=>env.DB.prepare(sql).bind(...params).all().then(r=>r.results||[]);
 const buckets=async(sql)=>{const a=[];for(let i=0;i<ids.length;i+=75){const batch=ids.slice(i,i+75);a.push(...await q(sql(batch.map(()=>"?").join(",")),...batch));}return a;};
 const [plans,classes,studies,links,grants,haiku,parentReal]=await Promise.all([
  buckets(p=>`SELECT compte_id,forfait FROM maquette_offres_recette WHERE compte_id IN (${p})`),
  buckets(p=>`SELECT prof_id,nom,niveau FROM professeurs_classes WHERE prof_id IN (${p}) ORDER BY niveau,nom`),
  buckets(p=>`SELECT e.eleve_id,c.nom,c.niveau FROM professeurs_eleves e JOIN professeurs_classes c ON c.id=e.classe_id AND c.prof_id=e.prof_id WHERE e.eleve_id IN (${p}) AND length(e.accord_version)>0 ORDER BY c.nom`),
  buckets(p=>`SELECT l.enfant_id,l.parent_id,COALESCE(c.ia,0) AS ia FROM maquette_foyers_liens l LEFT JOIN maquette_famille_controles c ON c.parent_id=l.parent_id AND c.enfant_id=l.enfant_id WHERE l.enfant_id IN (${p}) AND length(l.consentement_version)>0`),
  buckets(p=>`SELECT r.enfant_id,r.compte_id,r.perimetre,r.quota FROM maquette_offres_relais r WHERE r.enfant_id IN (${p}) AND ((r.perimetre='parent' AND EXISTS(${mixLinks.parent})) OR (r.perimetre='enseignant' AND EXISTS(${mixLinks.enseignant})))`),
  realLiaReady(env),realLiaPermission(env,"parent")
 ]);
 const direct=new Map(plans.map(x=>[x.compte_id,mixQuote(x.forfait)]));
 const rel=actor=>{
  const result={};
  for(const x of grants){
   if(x.enfant_id!==actor)continue;
   const limit=Math.min(x.quota,mixLimit(direct.get(x.compte_id),x.perimetre));
   if(limit>0)result[x.perimetre]=Math.max(result[x.perimetre]||0,limit);
  }
  return result;
 };
 return {direct,classes,studies,links,rel,haiku,parentReal};
}
async function personaHome(destination=null,env){
 const escape=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const facts=env?await chooserFacts(env).catch(()=>null):null;
 const gradeText={seconde:"Seconde",premiere:"Première",terminale:"Terminale"};
 const htag=(text,tone="")=>'<span class="badge '+tone+'">'+escape(text)+'</span>';
 function option(key){
  const m=cohortMembership[key],who=personas[key],student=familleKid(key),dual=mixDual(key);
  const named=chooserNames[key],label=named?.[0]||m?.label||who.name||personaTitles[key],actor=who.id;
  const role=dual?"Parent + Enseignant":student?"Élève":mixParentRole(key)?"Parent":mixProfRole(key)?"Enseignant":"Solo";
  const suggested=mixDual(key)?(mixCompartment(key)==="parent"?"famille":"enseigner"):key==="parent"?"agenda":foyerLead(key)||foyerSecond(key)?"famille":who.role==="prof"?"enseigner":student?"bureau":"espaces";
  const forced=dual&&["famille","enseigner"].includes(destination)&&destination!==suggested;
  const dest=destination&&!forced&&destination!=="espaces"&&destination!=="famille"?destination:(destination==="famille"&&(mixParentRole(key)||student&&!who.classOnly)?"famille":suggested);
  const plan=facts?(facts.direct.get(actor)||financeQuote("gratuit","mensuel",0)):null;
  const linked=facts?.links.filter(x=>x.enfant_id===actor)||[];
  const labs=student?facts?.studies.filter(c=>c.eleve_id===actor)||[]:mixProfRole(key)?facts?.classes.filter(c=>c.prof_id===actor)||[]:[];
  const classes=[...new Set(labs.map(c=>c.nom))], levels=[...new Set(labs.map(c=>gradeText[c.niveau]||c.niveau))];
  const rel=student?facts?.rel(actor)||{}:{}, quotas=student?rel:plan?.quotas||{};
  const ia=Object.keys(quotas).length>0, allow=student?linked.length>0&&linked.every(x=>x.ia===1):true;
  const real=allow&&ia&&facts?.haiku&&(["solo-ia","solo"].includes(key)&&plan?.id==="solo-ia"||key==="parent"&&facts.parentReal);
  const status=!facts?"Accès IA à vérifier":!ia?"Sans IA":!allow?"IA bloquée · accord parental":real?"Haiku · accès réel de recette":"IA prévue en recette";
  const classText=m?.section&&classes.length?m.section:student?classes[0]||linked.length&&"Accompagnement familial"||"Pas de classe rattachée":classes.length?classes.length+" classe"+(classes.length===1?"":"s")+(levels.length?" · "+levels.join(", "):""):mixParentRole(key)&&facts?facts.links.filter(l=>l.parent_id===actor).length+" enfant(s) rattaché(s)":"Sans classe";
  const quotaText=Object.entries(quotas).map(([p,n])=>n+" "+({parent:student?"foyer":"Parent",enseignant:student?"classe":"Enseignant",solo:"Solo"}[p]||"")).join(" · ");
  const view=mixDual(key)?(mixCompartment(key)==="parent"?"Ouvrir la vue Famille":"Ouvrir la vue Enseigner"):"Ouvrir le compte";
  return '<li class="profil"><div class="identite">'+portraitRecette(actor,student?"eleve":"adulte")+'<div><h4>'+escape(label)+'</h4>'+htag(role,'role')+(foyerKind[key]?htag(foyerKind[key],'foyer-type'):"")+(named?'<small class="discipline">'+escape(named[1])+'</small>':"")+'</div></div>'+
   '<dl><div><dt>'+((student||classes.length)?"Classe":"Rattachement")+'</dt><dd>'+escape(facts?classText:m?.section||"Non vérifié")+'</dd></div><div><dt>Offre</dt><dd>'+escape(plan?.name||"Non vérifiée")+'</dd></div></dl>'+
   htag(status,!ia||!allow?"close":"ok")+(quotaText?'<p class="quota">Plafond mensuel : '+escape(quotaText)+'</p>':'')+
   '<form method="post" action="'+personasPrefix+key+'/connexion?maquette='+dest+'"><button aria-label="'+escape(view+" · "+label)+'">'+view+' <span aria-hidden="true">→</span></button></form></li>';
 }
 const groups=[["primaire","Primaire","6–10 ans"],["college","Collège","11–14 ans"],["lycee","Lycée","15–17 ans"]];
 const order=["CP","CE1","CE2","CM1","CM2","6e","5e","4e","3e","seconde","premiere","terminale"];
 const group=([cycle,label,age])=>{
  const roster=Object.entries(cohortMembership).filter(([,m])=>m.cycle===cycle);
  const professors=roster.filter(([,m])=>m.kind==="prof"), students=roster.filter(([,m])=>m.kind==="eleve");
  const years=order.map(level=>{
   const g=students.filter(([,m])=>m.grade===level);
   if(!g.length)return "";
   const parts=g.reduce((o,row)=>((o[row[1].section||gradeText[level]||level]??=[]).push(row),o),{});
   return '<section class="level"><h3>'+escape(gradeText[level]||level)+'</h3>'+Object.entries(parts).sort(([a],[b])=>a.localeCompare(b,"fr")).map(([name,items])=>'<section class="classe"><h4>'+escape(name)+' <small>'+items.length+' compte'+(items.length>1?'s':'')+'</small></h4><ul class="accounts">'+items.map(([key])=>option(key)).join("")+'</ul></section>').join("")+'</section>';
  }).join("");
  return '<details id="'+cycle+'"'+(cycle==="college"?" open":"")+'><summary><strong>'+label+'</strong> <span>'+age+' · '+students.length+' élèves · '+professors.length+' professeurs</span></summary>'+years+
    (professors.length?'<h3>Professeurs</h3><ul class="accounts">'+professors.map(([key])=>option(key)).join("")+'</ul>':'')+'</details>';
 };
 return personaHtml('<style>'+chooserStyles+'</style><main><header class="intro"><p>RECETTE PRIVÉE · PERSONAS FICTIFS</p><h1>Choisir un profil de recette</h1><p>Ouvre un compte pour tester son parcours. Sam a deux entrées pour un seul compte, avec une vue Famille et une vue Enseigner.</p><nav aria-label="Aller à un groupe"><a href="#double-profil">Famille et Solo</a><a href="#primaire">Primaire</a><a href="#college">Collège</a><a href="#lycee">Lycée</a></nav></header>'+
   (facts?'':'<p role="status">Les offres et rattachements n’ont pas pu être vérifiés. Les comptes restent accessibles.</p>')+
   '<section id="double-profil"><h2>Famille, enseignement et offres individuelles</h2><ul class="accounts">'+["parent","parent-prof-p","parent-prof-t","parent-foyer-a","parent-foyer-b","enfant-foyer-elo","prof-soutien","solo-gratuit","solo-base","solo-ia","solo","enfant-mix-famille"].map(option).join("")+'</ul></section>'+
   '<section id="mix-affectations"><h2>Rôles, offres et rattachements croisés</h2><p>Comptes dédiés aux droits hérités et aux offres partielles. Les autres comptes de recette sont inchangés.</p><ul class="accounts">'+["mix-camille-p","mix-camille-t","mix-morgan-p","mix-morgan-t","mix-sacha","mix-dorian","mix-ana","mix-noa","mix-eden","mix-milo"].map(option).join("")+'</ul></section>'+ '<section id="recette-fe"><h2>Recette Famille et Enseignement · FE01 à FE03</h2><p>Comptes et classes fictifs dédiés aux tests de cloisonnement. Aucun fournisseur réel.</p><ul class="accounts">'+ ["fe-maya-p","fe-maya-t","fe-salome-p","fe-salome-t","fe-yanis-p","fe-yanis-t","fe-zoe-p","fe-zoe-t","fe-amir","fe-ilona","fe-nino","fe-celia","fe-ilan","fe-eliott","fe-lina","fe-ambre"].map(option).join("")+'</ul></section>'+ '<h2>Classes et professeurs</h2>'+groups.map(group).join("")+'<footer><p>Portraits illustrés. Aucun compte de production n’est utilisé. Les quotas affichés sont des plafonds de recette, pas des soldes.</p><a href="/maquette-parcours">Retour à l’accueil de la maquette</a></footer></main>');
}
async function personaStart(request,env,url,key){
  if(request.method!=="POST")return vE(405);
  if(request.headers.get("origin")!==url.origin)return vE(403);
  const fixture=personas[key];
  const row=await env.DB.prepare("SELECT c.id FROM comptes_locaux c JOIN attributions_roles a ON c.id = a.compte_id WHERE c.id = ? AND a.type_compte = 'compte-local' AND a.role_id = ? AND a.niveau IN ('gratuit','recette-maquette') AND a.roles = ? AND c.mdp_provisoire = 0").bind(fixture.id,fixture.roles?.[0]||fixture.role,JSON.stringify(fixture.roles||[fixture.role])).first();
  if(!row)return personaJson({erreur:"compte-recette-absent"},409);
  const serverKey=personaRandom(32), expire=Math.floor(Date.now()/1000)+3600;
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions_locales WHERE compte_id = ? AND expire_a <= ?").bind(row.id,Math.floor(Date.now()/1000)),
    env.DB.prepare("INSERT INTO sessions_locales (jeton_hash,compte_id,expire_a) VALUES (?,?,?)").bind(await personaHash(serverKey),row.id,expire)
  ]);
  const identifiant="recette-"+key;
  const record={v:1,identifiant,sel:personaRandom(18),verificateur:personaRandom(32),iterations:310000,synchro:null,serveur:true};
  const session={identifiant,synchro:null,serveur:{jeton:serverKey,expire}};
  const where=maquetteReturn(url);
  const prefix="kermiclab/personas/"+key+"/", nonce=personaRandom(24);
  const next=where?"/maquette-parcours"+(where==="accueil"?"":"/"+where):personasPrefix+key+"/#"+fixture.page;
  const mode=where?"sessionStorage.setItem('kermiclab:maquette:recette',"+personaSafeJson(key)+");":"";

  const inline="try{sessionStorage.setItem("+personaSafeJson(prefix+"kermiclab:compte-local")+","+personaSafeJson(JSON.stringify(record))+");sessionStorage.setItem("+personaSafeJson(prefix+"kermiclab:compte-local:session")+","+personaSafeJson(JSON.stringify(session))+");sessionStorage.setItem("+personaSafeJson(prefix+"kermiclab:pseudo")+","+personaSafeJson(fixture.name)+");"+mode+"location.replace("+personaSafeJson(next)+");}catch{document.getElementById('echec').hidden=false;}";
  return personaHtml('<main><h1>Ouverture : '+(personaTitles[key]||personas[key].name)+'</h1><p id="echec" hidden>Ce navigateur ne permet pas de garder la session dans cet onglet.</p><noscript>Active JavaScript pour ouvrir cette recette.</noscript><a href="'+(where?'/maquette-parcours/comptes-recette?maquette='+where:personasDirectory)+'">Revenir au choix du profil</a></main><script nonce="'+nonce+'">'+inline+'</script>',nonce);
}
const personaMatchesMutation=(method,endpoint)=>
  method==="POST" && /^\/api\/(?:professeur\/activites|famille\/(?:activites|cahiers))\/[0-9a-f-]{36}\/(?:archiver|supprimer)$/.test(endpoint);
const agendaCategories=new Set(["parcours","atelier","devoir","revision","autre"]);
const agendaInteger=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const agendaDateSlot=/^([0-9]{4}-[0-9]{2}-[0-9]{2}) · (?:[01][0-9]|2[0-3]):[0-5][0-9]$/;
function agendaNormaliser(body){
 if(!body||!agendaInteger(body.revision,0,1000000000)||!agendaInteger(body.objectif,0,2400)||!Array.isArray(body.seances)||body.seances.length>30)return null;
 const seances=[];
 for(const a of body.seances){
  if(!a||typeof a.title!=="string"||!a.title.trim()||a.title.length>90||typeof a.slot!=="string"||typeof a.job!=="string"||a.job.length>60)return null;
  const match=agendaDateSlot.exec(a.slot);const date=match?new Date(match[1]+"T12:00:00Z"):null;
  if(!date||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==match[1])return null;
  if(!agendaCategories.has(a.category)||!agendaInteger(a.duration,1,240)||typeof a.done!=="boolean"||!agendaInteger(a.actual,a.done?1:0,a.done?720:0))return null;
  const notion=a.notion;
  if(notion!==undefined&&(typeof notion!=="string"||!/^[a-z0-9][a-z0-9-]{0,100}$/.test(notion)))return null;
  seances.push({title:a.title.trim(),slot:a.slot,job:a.job,category:a.category,duration:a.duration,done:a.done,actual:a.actual,...(notion?{notion}:{})});
 }
 return {revision:body.revision,objectif:body.objectif,seances};
}
async function agendaRecette(request,db,account){
 if(request.method==="GET"){
  const row=await db.prepare("SELECT document,revision FROM maquette_agendas WHERE compte_id=?").bind(account).first();
  return personaJson(row?{...JSON.parse(row.document),revision:row.revision}:{objectif:90,seances:[],revision:0});
 }
 if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return personaJson({erreur:"json-requis"},415);
 let body;
 try{
  const reader=request.body?.getReader();
  if(!reader)return personaJson({erreur:"donnees-invalides"},400);
  const chunks=[];let total=0;
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   total+=value.byteLength;
   if(total>16384){await reader.cancel();return personaJson({erreur:"trop-volumineux"},413);}
   chunks.push(value);
  }
  const bytes=new Uint8Array(total);let at=0;
  for(const x of chunks){bytes.set(x,at);at+=x.byteLength;}
  body=agendaNormaliser(JSON.parse(new TextDecoder().decode(bytes)));
 }catch{return personaJson({erreur:"donnees-invalides"},400);}
 if(!body)return personaJson({erreur:"donnees-invalides"},400);
 const avant=body.revision>0?await db.prepare("SELECT json_extract(document,'$.objectifLibelle') AS nom FROM maquette_agendas WHERE compte_id=? AND revision=?").bind(account,body.revision).first():null;
 const doc={objectif:body.objectif,seances:body.seances,...(typeof avant?.nom==="string"?{objectifLibelle:avant.nom.slice(0,120)}:{})};
 const revision=body.revision+1;
 const r=body.revision===0?
  await db.prepare("INSERT INTO maquette_agendas (compte_id,revision,document) VALUES (?,1,?) ON CONFLICT(compte_id) DO NOTHING").bind(account,JSON.stringify(doc)).run():
  await db.prepare("UPDATE maquette_agendas SET document=?,revision=?,modifie_le=datetime('now') WHERE compte_id=? AND revision=?").bind(JSON.stringify(doc),revision,account,body.revision).run();
 if(r.meta.changes!==1)return personaJson({erreur:"conflit-agenda"},409);
 return personaJson({...doc,revision});
}
const liensRelecture={
 famille:` FROM familles_activites a
   JOIN familles_resultats r ON r.activite_id=a.id AND r.termine=1
   JOIN familles_liens l ON l.enfant_id=r.enfant_id AND l.parent_id=a.parent_id
   WHERE a.statut='active' AND (a.enfant_id IS NULL OR a.enfant_id=r.enfant_id)`,
 professeur:` FROM professeurs_activites a
   JOIN professeurs_resultats r ON r.activite_id=a.id AND r.termine=1
   JOIN professeurs_eleves l ON l.eleve_id=r.eleve_id AND l.prof_id=a.prof_id
   WHERE a.statut='active' AND (a.eleve_id=r.eleve_id OR (a.classe_id IS NOT NULL AND a.classe_id=l.classe_id))`
};
const axeRelecture={famille:{owner:"a.parent_id",eleve:"r.enfant_id"},professeur:{owner:"a.prof_id",eleve:"r.eleve_id"}};
const idRecette=value=>typeof value==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);
async function lirePetitJson(request,max=2048){
 if(!request.body||!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return null;
 const reader=request.body.getReader(), chunks=[];let total=0;
 for(;;){
  const {done,value}=await reader.read();if(done)break;
  total+=value.byteLength;if(total>max){await reader.cancel();return null;}chunks.push(value);
 }
 const bytes=new Uint8Array(total);let at=0;
 for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.byteLength;}
 try{return JSON.parse(new TextDecoder().decode(bytes));}catch{return null;}
}
async function experiencesMaquette(request,db,account){
 const read=async()=>await db.prepare("SELECT record_2048 AS record,tuile_2048 AS tuile,jalons_cercle AS jalons FROM maquette_experiences WHERE compte_id=?").bind(account).first()||{record:0,tuile:0,jalons:0};
 if(request.method==="GET")return personaJson(await read());
 const body=await lirePetitJson(request,512).catch(()=>null);
 let record=0,tuile=0,jalons=0;
 if(body?.experience==="2048"&&Object.keys(body).length===3&&agendaInteger(body.record,0,1000000000)&&agendaInteger(body.tuile,0,131072)&&(body.tuile===0||body.tuile>=2&&!(body.tuile&(body.tuile-1)))){
  record=body.record;tuile=body.tuile;
 }else if(body?.experience==="cercle"&&Object.keys(body).length===2&&agendaInteger(body.jalons,1,3)){
  jalons=body.jalons;
 }else return personaJson({erreur:"progression-invalide"},400);
 const saved=await db.prepare(`INSERT INTO maquette_experiences(compte_id,record_2048,tuile_2048,jalons_cercle) VALUES(?,?,?,?)
 ON CONFLICT(compte_id) DO UPDATE SET record_2048=MAX(record_2048,excluded.record_2048),tuile_2048=MAX(tuile_2048,excluded.tuile_2048),jalons_cercle=(jalons_cercle | excluded.jalons_cercle)
 RETURNING record_2048 AS record,tuile_2048 AS tuile,jalons_cercle AS jalons`).bind(account,record,tuile,jalons).first();
 return personaJson(saved);
}
async function relecturesMaquette(request,db,key){
 const account=personas[key].id, role=mixParentRole(key)?"famille":mixProfRole(key)?"professeur":null;
 if(request.method==="GET"){
  const scopes=role?[role]:(key==="enfant"||Object.hasOwn(personas[key],"niveau"))?["famille","professeur"]:[];
  const rows=await Promise.all(scopes.map(async origine=>{
   const {owner,eleve}=axeRelecture[origine], scope=role?owner:eleve;
   const query=`SELECT ? AS origine,x.activite_id AS activite,x.eleve_id AS eleve,m.revu_le AS revuLe FROM (`
    +`SELECT a.id AS activite_id,${eleve} AS eleve_id,${owner} AS auteur_id ${liensRelecture[origine]} AND ${scope}=?`
    +") x JOIN maquette_relectures m ON m.origine=? AND m.activite_id=x.activite_id AND m.eleve_id=x.eleve_id AND m.auteur_id=x.auteur_id";
   return (await db.prepare(query).bind(origine,account,origine).all()).results||[];
  }));
  return personaJson({relectures:rows.flat()});
 }
 if(!role)return personaJson({erreur:"role-relecture-requis"},403);
 const body=await lirePetitJson(request).catch(()=>null);
 if(!body||body.origine!==role||!idRecette(body.activite)||!idRecette(body.eleve))return personaJson({erreur:"relecture-invalide"},400);
 const {owner,eleve}=axeRelecture[role];
 const params=[body.activite,account,body.eleve];
 await db.prepare(`INSERT INTO maquette_relectures (origine,activite_id,eleve_id,auteur_id)
   SELECT ?,a.id,${eleve},${owner} ${liensRelecture[role]} AND a.id=? AND ${owner}=? AND ${eleve}=? ON CONFLICT DO NOTHING`)
  .bind(role,...params).run();
 const row=await db.prepare(`SELECT m.revu_le AS revuLe FROM (
   SELECT a.id AS activite_id,${eleve} AS eleve_id,${owner} AS auteur_id ${liensRelecture[role]} AND a.id=? AND ${owner}=? AND ${eleve}=?
  ) x JOIN maquette_relectures m ON m.origine=? AND m.activite_id=x.activite_id AND m.eleve_id=x.eleve_id AND m.auteur_id=x.auteur_id`)
  .bind(...params,role).first();
 if(!row)return personaJson({erreur:"travail-non-remis-ou-hors-perimetre"},404);
 return personaJson({origine:role,activite:body.activite,eleve:body.eleve,revuLe:row.revuLe});
}
async function progressionNotionsMaquette(db,account){
 const [rows,classe]=await Promise.all([
  db.prepare("SELECT notion_id AS id,score FROM maquette_progres_notions WHERE compte_id=? AND niveau='3e' ORDER BY notion_id").bind(account).all(),
  db.prepare("SELECT c.niveau FROM professeurs_eleves e JOIN professeurs_classes c ON c.id=e.classe_id AND c.prof_id=e.prof_id WHERE e.eleve_id=? AND e.prof_id=?").bind(account,personas.professeur.id).first()
 ]);
 const blob=K2["/maquette-parcours/catalogue-recette.json"];
 if(!Array.isArray(blob))return personaJson({erreur:"catalogue-recette-indisponible"},503);
 const zip=Uint8Array.from(atob(blob[1]),c=>c.charCodeAt(0));
 const cat=await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
 const programme=(Array.isArray(cat.notions)?cat.notions:[]).filter(n=>n.type==="notion"&&Array.isArray(n.classes)&&n.classes.includes("3e"));
 const index=new Map(programme.map(n=>[n.id,n]));
 const notes=(rows.results||[]).flatMap(r=>{
  const n=index.get(r.id);
  return n&&Number.isInteger(r.score)&&r.score>=0&&r.score<=100?[{id:r.id,titre:n.titre,matiere:n.matiere,score:r.score}]:[];
 });
 const moyenne=notes.length?Math.round(100*notes.reduce((s,n)=>s+n.score,0)/notes.length)/100:null;
 return personaJson({niveau:classe?.niveau||null,simulation:true,total:programme.length,ouvertes:notes.length,validees:notes.length,moyenne,notions:notes});
}
/* Private, stage-only deterministic curriculum. Included inside the existing authenticated recipe Worker. */
const programme3e={"niveau":"3e","total":62,"limitePreparation":"2026-12-18","debut":"2027-01-04","fin":"2027-02-20","reprise":"2027-02-01","seuil":2,"questionTotal":3,"notions":{"acides-et-bases":{"titre":"Acides, bases et pH","matiere":"Physique-chimie","tuteur":"Professeur numérique · Physique-chimie","guide":"Fais le lien entre le phénomène observé, les grandeurs et leurs unités avant de conclure.","intro":"Une seule page pour toute la notion : ouvre les niveaux dans l'ordre que tu veux, du plus simple au plus avancé.","questions":[{"titre":"pH 3","enonce":"Une solution a un pH de 3. Elle est…","choix":["acide","neutre","basique"],"attendu":0,"type":"qcm","unite":"","tolerance":0,"correction":"pH < 7 : la solution est acide."},{"titre":"pH 12","enonce":"Une solution a un pH de 12. Elle est…","choix":["acide","neutre","basique"],"attendu":2,"type":"qcm","unite":"","tolerance":0,"correction":"pH > 7 : la solution est basique."},{"titre":"Dilution","enonce":"On ajoute beaucoup d'eau à un vinaigre. Son pH…","choix":["diminue","augmente en se rapprochant de 7","dépasse 7"],"attendu":1,"type":"qcm","unite":"","tolerance":0,"correction":"La dilution rapproche le pH de 7 : il augmente, mais reste inférieur à 7."}]},"anglais-3e-c4":{"titre":"Anglais 3e : conditionnel, passif et expression de l'opinion","matiere":"Anglais","tuteur":"Professeur numérique · Anglais","guide":"Repère le contexte et les mots-clés, puis reformule un exemple avant de répondre.","intro":"En 3e, on exprime des hypothèses, on met en valeur l'action (passif) et on donne son opinion.","questions":[{"titre":"Exercice 1","enonce":"« If I ___ rich, I would travel. »","choix":["will be","would be","were","am"],"attendu":2,"type":"qcm","unite":"","tolerance":0,"correction":"Irréel : prétérit."},{"titre":"Exercice 2","enonce":"Quelle phrase est au passif ?","choix":["X will direct the film.","The film was directed by X.","X directed the film.","X is directing the film."],"attendu":1,"type":"qcm","unite":"","tolerance":0,"correction":"be + participe passé."},{"titre":"Exercice 3","enonce":"« I am tired », he said → He said that he…","choix":["was tired","is tired","will be tired","has tired"],"attendu":0,"type":"qcm","unite":"","tolerance":0,"correction":"Recul des temps."}]},"arts-oeuvre-et-engagement-c4":{"titre":"Arts plastiques : art, société et engagement","matiere":"Arts plastiques","tuteur":"Professeur numérique · Arts plastiques","guide":"Observe comment la forme, le matériau et le contexte changent le sens de l’œuvre.","intro":"Beaucoup d'artistes utilisent leurs œuvres pour témoigner, dénoncer ou faire réfléchir.","questions":[{"titre":"Exercice 1","enonce":"Qui a peint Guernica ?","choix":["Léonard de Vinci","Vincent van Gogh","Pablo Picasso","Claude Monet"],"attendu":2,"type":"qcm","unite":"","tolerance":0,"correction":"1937."},{"titre":"Exercice 2","enonce":"Guernica dénonce…","choix":["le sport","les horreurs de la guerre","la beauté des paysages","la richesse des rois"],"attendu":1,"type":"qcm","unite":"","tolerance":0,"correction":"Bombardement."},{"titre":"Exercice 3","enonce":"L'art contemporain peut être…","choix":["toujours un portrait","une installation ou une performance","uniquement un tableau à l'huile","une peinture sur bois"],"attendu":1,"type":"qcm","unite":"","tolerance":0,"correction":"Formes variées."}]},"conception-et-prototypage-c4":{"titre":"Technologie : concevoir, prototyper, tester","matiere":"Technologie","tuteur":"Professeur numérique · Technologie","guide":"Repère le besoin et les contraintes, puis explique le rôle des éléments du système.","intro":"Un projet technique suit des étapes : besoin, cahier des charges, solutions, prototype, test.","questions":[{"titre":"Exercice 1","enonce":"La première étape d'un projet technique est…","choix":["vendre l'objet","identifier le besoin","fabriquer le produit final","peindre la maquette"],"attendu":1,"type":"qcm","unite":"","tolerance":0,"correction":"On part du besoin."},{"titre":"Exercice 2","enonce":"Un prototype sert à…","choix":["vérifier la solution avant de la produire","décorer","remplacer le cahier des charges","éviter tout test"],"attendu":0,"type":"qcm","unite":"","tolerance":0,"correction":"Validation."},{"titre":"Exercice 3","enonce":"Que fait-on après un test insuffisant ?","choix":["on améliore la solution","on abandonne toujours","on masque le résultat","on change de besoin"],"attendu":0,"type":"qcm","unite":"","tolerance":0,"correction":"Itération."}]},"construction-europeenne":{"titre":"La construction européenne","matiere":"Histoire","tuteur":"Professeur numérique · Histoire","guide":"Place les événements dans le temps, puis distingue les causes et les conséquences.","intro":"Suis un projet de coopération qui se construit par étapes : l'Europe géographique, l'Union européenne et la zone euro ne sont pas la même chose.","questions":[{"titre":"Causes","enonce":"Quel objectif motive les débuts de la construction européenne après 1945 ?","choix":["Supprimer immédiatement tous les États","Consolider la paix et reconstruire par la coopération","Organiser une nouvelle guerre entre la France et l'Allemagne"],"attendu":1,"type":"qcm","unite":"","tolerance":0,"correction":"La coopération économique, notamment sur le charbon et l'acier, vise à soutenir la reconstruction et à rendre une nouvelle guerre moins probable."},{"titre":"Acteurs","enonce":"Quel ensemble comprend uniquement des membres fondateurs de la CECA ?","choix":["France, Italie, Belgique","Royaume-Uni, Espagne, Pologne","Norvège, Suisse, Islande"],"attendu":0,"type":"qcm","unite":"","tolerance":0,"correction":"La France, l'Italie et la Belgique sont trois des six fondateurs, avec la RFA, les Pays-Bas et le Luxembourg."},{"titre":"Conséquences institutionnelles","enonce":"Que fait le traité de Maastricht entré en vigueur en 1993 ?","choix":["Il crée la CECA pour la première fois","Il fait sortir le Royaume-Uni de l'Union","Il institue l'Union européenne et une citoyenneté européenne"],"attendu":2,"type":"qcm","unite":"","tolerance":0,"correction":"Maastricht institue l'Union européenne et la citoyenneté européenne ; il pose aussi les bases de l'union économique et monétaire."}]},"eps-endurance-et-sante-c4":{"titre":"EPS : endurance, force et santé au collège","matiere":"EPS","tuteur":"Professeur numérique · EPS","guide":"Lis les indicateurs d’effort de l’exercice et explique comment on compare deux situations.","intro":"L'EPS apprend à connaître son corps, à gérer ses efforts et à construire un entraînement adapté.","questions":[{"titre":"Exercice 1","enonce":"Fréquence cardiaque maximale approximative à 14 ans (220 − âge) ?","choix":[],"attendu":206,"type":"nombre","unite":"bpm","tolerance":0,"correction":"220 − 14 = 206."},{"titre":"Exercice 2","enonce":"Après un effort, on fait…","choix":["rien du tout","un retour au calme","un sprint","un saut maximal"],"attendu":1,"type":"qcm","unite":"","tolerance":0,"correction":"Récupération."},{"titre":"Exercice 3","enonce":"Un projet d'entraînement comprend…","choix":["un seul effort maximal par mois","uniquement des compétitions officielles","un objectif, une fréquence, une progression","aucun suivi des séances réalisées"],"attendu":2,"type":"qcm","unite":"","tolerance":0,"correction":"Progressivité."}]},"forces-et-poids":{"titre":"Forces, poids et gravitation","matiere":"Physique-chimie","tuteur":"Professeur numérique · Physique-chimie","guide":"Fais le lien entre le phénomène observé, les grandeurs et leurs unités avant de conclure.","intro":"Une seule page pour toute la notion : ouvre les niveaux dans l'ordre que tu veux, du plus simple au plus avancé.","questions":[{"titre":"Unité","enonce":"Dans quelle unité s'exprime une force ?","choix":["Le kilogramme (kg)","Le newton (N)","Le joule (J)"],"attendu":1,"type":"qcm","unite":"","tolerance":0,"correction":"Une force (et donc un poids) s'exprime en newtons."},{"titre":"Poids sur Terre","enonce":"Calcule le poids d'un objet de 50 kg sur Terre (g = 9,8 N/kg).","choix":[],"attendu":490,"type":"nombre","unite":"N","tolerance":0,"correction":"50 × 9,8 = 490 N."},{"titre":"Poids sur la Lune","enonce":"Et sur la Lune (g = 1,6 N/kg) ?","choix":[],"attendu":80,"type":"nombre","unite":"N","tolerance":0,"correction":"50 × 1,6 = 80 N."}]},"france-regions":{"titre":"La France et ses régions","matiere":"Géographie","tuteur":"Professeur numérique · Géographie","guide":"Situe le territoire puis explique les relations entre les lieux, les acteurs et les flux.","intro":"Joue au détective des territoires : situe les régions, puis cherche leurs liens, leurs acteurs et leurs défis.","questions":[{"titre":"Retrouver le total","enonce":"Le découpage compte 13 régions en métropole et 5 outre-mer. Combien cela fait-il au total ?","choix":[],"attendu":18,"type":"nombre","unite":"régions","tolerance":0,"correction":"13 + 5 = 18 régions dans le découpage. Les statuts institutionnels de ces territoires ne sont pas tous identiques."},{"titre":"Un piège de localisation","enonce":"Quelle région française se situe sur le continent sud-américain ?","choix":["La Réunion","La Guyane","La Bretagne"],"attendu":1,"type":"qcm","unite":"","tolerance":0,"correction":"La Guyane se situe en Amérique du Sud. La Réunion est une île de l'océan Indien et la Bretagne est en métropole."},{"titre":"Qui intervient ?","enonce":"Quelle mission relève notamment des compétences régionales ?","choix":["La délivrance de tous les passeports","La fixation de toutes les règles mondiales","La gestion des bâtiments et équipements des lycées"],"attendu":2,"type":"qcm","unite":"","tolerance":0,"correction":"Les régions interviennent dans les bâtiments et équipements des lycées. L'enseignement et les programmes relèvent d'autres compétences, notamment de l'État."}]},"grammaire-phrase-complexe":{"titre":"La phrase complexe","matiere":"Français","tuteur":"Professeur numérique · Français","guide":"Repère la construction dans une phrase, explique la règle, puis applique-la à une nouvelle phrase.","intro":"Une phrase complexe assemble plusieurs propositions : apprends à voir comment elles s'articulent.","questions":[{"titre":"Phrase simple ou complexe","enonce":"Combien de propositions dans « Lina ouvre la fenêtre et son frère regarde la pluie » ?","choix":["Une","Deux","Trois"],"attendu":1,"type":"qcm","unite":"","tolerance":0,"correction":"« ouvre » et « regarde » sont deux verbes conjugués : la phrase contient deux propositions."},{"titre":"Juxtaposition","enonce":"Dans « Le vent se lève, les volets claquent », comment les propositions sont-elles reliées ?","choix":["Par juxtaposition","Par coordination avec « et »","Par subordination"],"attendu":0,"type":"qcm","unite":"","tolerance":0,"correction":"La virgule juxtapose les deux propositions indépendantes."},{"titre":"Subordination","enonce":"Quelle partie est subordonnée dans « Je ferme la porte parce que le chien aboie » ?","choix":["Je ferme la porte","parce que le chien aboie","Aucune partie"],"attendu":1,"type":"qcm","unite":"","tolerance":0,"correction":"Introduite par « parce que », cette proposition dépend de « Je ferme la porte »."}]},"musique-creation-et-engagement-c4":{"titre":"Musique : création, engagement et culture","matiere":"Éducation musicale","tuteur":"Professeur numérique · Éducation musicale","guide":"Repère les choix sonores puis relie-les à l’intention du morceau.","intro":"La musique exprime des émotions, porte des messages et fait partie du patrimoine d'un peuple.","questions":[{"titre":"Exercice 1","enonce":"Qu'est-ce que l'harmonie ?","choix":["une suite de notes l'une après l'autre","la vitesse","la hauteur uniquement","des notes jouées en même temps"],"attendu":3,"type":"qcm","unite":"","tolerance":0,"correction":"Accords."},{"titre":"Exercice 2","enonce":"La Marseillaise est…","choix":["une comptine","l'hymne national français","une chanson de Noël","un chant de marin"],"attendu":1,"type":"qcm","unite":"","tolerance":0,"correction":"1792."},{"titre":"Exercice 3","enonce":"Arranger un morceau, c'est…","choix":["le chanter volontairement faux","le copier exactement note pour note","le réécrire pour d'autres instruments","l'effacer pour en composer un autre"],"attendu":2,"type":"qcm","unite":"","tolerance":0,"correction":"Réinterpréter."}]},"numerique-et-donnees-c4":{"titre":"Le numérique : données personnelles, réseaux et droits","matiere":"EMC","tuteur":"Professeur numérique · EMC","guide":"Identifie le droit ou la responsabilité en jeu et justifie ton choix à partir du cas.","intro":"Chaque connexion laisse des traces : il faut comprendre ses droits et protéger sa vie privée.","questions":[{"titre":"Exercice 1","enonce":"Quelle donnée est personnelle ?","choix":["la date du jour","un nombre au hasard","mon adresse","la météo"],"attendu":2,"type":"qcm","unite":"","tolerance":0,"correction":"Elle permet de m'identifier."},{"titre":"Exercice 2","enonce":"Que fait la CNIL ?","choix":["elle veille à la protection des données","elle vend des données","elle fabrique des téléphones","elle juge les élèves"],"attendu":0,"type":"qcm","unite":"","tolerance":0,"correction":"Autorité de protection."},{"titre":"Exercice 3","enonce":"Le cyberharcèlement est…","choix":["un délit puni par la loi","un simple jeu","autorisé entre amis","sans conséquence"],"attendu":0,"type":"qcm","unite":"","tolerance":0,"correction":"Poursuivi."}]},"objets-connectes-et-programmation-c4":{"titre":"Objets connectés, capteurs et programmation","matiere":"Technologie","tuteur":"Professeur numérique · Technologie","guide":"Repère le besoin et les contraintes, puis explique le rôle des éléments du système.","intro":"Un objet connecté mesure, décide et communique grâce à des capteurs, un programme et un réseau.","questions":[{"titre":"Exercice 1","enonce":"Un capteur…","choix":["stocke l'énergie","efface le programme","recueille une information","agit sur l'objet"],"attendu":2,"type":"qcm","unite":"","tolerance":0,"correction":"Mesure."},{"titre":"Exercice 2","enonce":"Dans un programme « si humidité faible alors arroser », arroser est…","choix":["la boucle","l'action","le capteur","la variable"],"attendu":1,"type":"qcm","unite":"","tolerance":0,"correction":"Actionneur déclenché."},{"titre":"Exercice 3","enonce":"Pour protéger un objet connecté, il faut…","choix":["l'enterrer dans le jardin","le laisser tel quel sans rien changer","changer le mot de passe par défaut","le débrancher complètement du secteur"],"attendu":2,"type":"qcm","unite":"","tolerance":0,"correction":"Sécurité."}]},"probabilites":{"titre":"Les probabilités","matiere":"Mathématiques","tuteur":"Professeur numérique · Mathématiques","guide":"Écris la règle, fais un calcul exemple, puis vérifie l’unité ou l’ordre de grandeur.","intro":"Une seule page pour toute la notion : ouvre les niveaux dans l'ordre que tu veux, du plus simple au plus avancé.","questions":[{"titre":"Un dé","enonce":"Quelle est la probabilité d'obtenir 3 avec un dé équilibré ? (Écris une fraction.)","choix":[],"attendu":0.16666666666666666,"type":"nombre","unite":"","tolerance":0.005,"correction":"Une issue favorable sur 6 : P = 1/6 ≈ 0,17."},{"titre":"Une urne","enonce":"Une urne contient 4 boules rouges et 6 boules vertes. Quelle est la probabilité de tirer une boule verte ?","choix":[],"attendu":0.6,"type":"nombre","unite":"","tolerance":0,"correction":"P = 6/10 = 3/5 = 0,6."},{"titre":"Probabilité 1","enonce":"Un événement de probabilité 1 est…","choix":["certain","impossible","une chance sur deux"],"attendu":0,"type":"qcm","unite":"","tolerance":0,"correction":"Une probabilité de 1 signifie que l'événement se produit à coup sûr."}]},"seconde-guerre-mondiale":{"titre":"La Seconde Guerre mondiale","matiere":"Histoire","tuteur":"Professeur numérique · Histoire","guide":"Place les événements dans le temps, puis distingue les causes et les conséquences.","intro":"Repère les étapes d'un conflit mondial, les choix de ses acteurs et ses conséquences. Les violences sont expliquées sans images ni détails choquants.","questions":[{"titre":"Causes","enonce":"Quel facteur contribue au déclenchement de la guerre en Europe ?","choix":["La création de l'ONU en 1945","La politique d'expansion de l'Allemagne nazie","La chute du mur de Berlin en 1989"],"attendu":1,"type":"qcm","unite":"","tolerance":0,"correction":"Les agressions et ambitions territoriales de l'Allemagne nazie contribuent au conflit ; l'invasion de la Pologne en septembre 1939 déclenche la guerre en Europe."},{"titre":"Acteurs","enonce":"Quelle affirmation décrit correctement l'année 1941 ?","choix":["L'URSS combat l'Allemagne après son invasion ; les États-Unis entrent en guerre après Pearl Harbor","Tous les Alliés capitulent","Le Japon quitte l'Axe pour rejoindre l'ONU"],"attendu":0,"type":"qcm","unite":"","tolerance":0,"correction":"L'Allemagne attaque l'URSS en juin 1941 ; le Japon attaque Pearl Harbor en décembre, entraînant l'entrée en guerre des États-Unis."},{"titre":"Responsabilités","enonce":"Quelle description du régime de Vichy est historiquement correcte ?","choix":["Il dirige la France libre","Il reste sans responsabilité dans les persécutions","Il collabore avec l'Allemagne nazie et participe à la persécution des Juifs"],"attendu":2,"type":"qcm","unite":"","tolerance":0,"correction":"Vichy mène une politique de collaboration et prend part aux persécutions et déportations. La France libre et la Résistance combattent l'occupation et ce régime."}]},"statistiques":{"titre":"Les statistiques","matiere":"Mathématiques","tuteur":"Professeur numérique · Mathématiques","guide":"Écris la règle, fais un calcul exemple, puis vérifie l’unité ou l’ordre de grandeur.","intro":"Une seule page pour toute la notion : ouvre les niveaux dans l'ordre que tu veux, du plus simple au plus avancé.","questions":[{"titre":"Moyenne","enonce":"Calcule la moyenne de 4, 9, 11 et 16.","choix":[],"attendu":10,"type":"nombre","unite":"","tolerance":0,"correction":"(4 + 9 + 11 + 16) ÷ 4 = 40 ÷ 4 = 10."},{"titre":"Étendue","enonce":"Calcule l'étendue de la série 13 ; 5 ; 21 ; 8.","choix":[],"attendu":16,"type":"nombre","unite":"","tolerance":0,"correction":"21 − 5 = 16."},{"titre":"Médiane (effectif impair)","enonce":"Trouve la médiane de 2 ; 9 ; 4 ; 7 ; 12.","choix":[],"attendu":7,"type":"nombre","unite":"","tolerance":0,"correction":"Rangée : 2 ; 4 ; 7 ; 9 ; 12. La valeur du milieu (3e sur 5) est 7."}]},"systeme-immunitaire":{"titre":"Le système immunitaire","matiere":"SVT","tuteur":"Professeur numérique · SVT","guide":"Compare les observations et distingue ce que tu constates de ce que tu en déduis.","intro":"Le système immunitaire est un ensemble de cellules, tissus et molécules qui protègent l'organisme contre de nombreux agents infectieux.","questions":[{"titre":"Barrière","enonce":"Quel élément constitue une première barrière contre de nombreux microbes ?","choix":["La peau intacte","Un anticorps dans tous les cas","Un antibiotique pris sans avis"],"attendu":0,"type":"qcm","unite":"","tolerance":0,"correction":"La peau et les muqueuses constituent des barrières physiques et biologiques."},{"titre":"Anticorps","enonce":"Quel est un rôle des anticorps ?","choix":["Se lier à des cibles particulières","Digérer les aliments dans l'estomac","Déplacer les plaques tectoniques"],"attendu":0,"type":"qcm","unite":"","tolerance":0,"correction":"Les anticorps reconnaissent des cibles spécifiques et peuvent contribuer à la défense."},{"titre":"Vaccination","enonce":"À quoi sert principalement la vaccination ?","choix":["Préparer une réponse immunitaire contre une cible","Traiter toutes les infections déjà présentes","Remplacer les cellules de la peau"],"attendu":0,"type":"qcm","unite":"","tolerance":0,"correction":"La vaccination prépare le système immunitaire à reconnaître une cible ; son efficacité dépend du vaccin et de la situation."}]},"union-europeenne":{"titre":"L'Union européenne et ses territoires","matiere":"Géographie","tuteur":"Professeur numérique · Géographie","guide":"Situe le territoire puis explique les relations entre les lieux, les acteurs et les flux.","intro":"Une frontière peut séparer deux États tout en étant traversée chaque jour. Enquête sur les coopérations et les différences entre territoires européens.","questions":[{"titre":"Europe ou UE ?","enonce":"Quelle affirmation est correcte ?","choix":["Tous les pays européens appartiennent à l'UE","L'UE et l'Europe désignent exactement le même ensemble","L'UE regroupe une partie des pays européens"],"attendu":2,"type":"qcm","unite":"","tolerance":0,"correction":"L'UE est une organisation politique et économique ; l'Europe est un ensemble géographique et historique plus large."},{"titre":"La monnaie","enonce":"Que désigne la zone euro ?","choix":["Les États de l'UE ayant adopté l'euro","Tous les pays du monde","Tous les pays traversés par une même rivière"],"attendu":0,"type":"qcm","unite":"","tolerance":0,"correction":"La zone euro concerne l'adoption de l'euro par des États de l'UE. Elle ne se confond pas avec Schengen."},{"titre":"Une frontière","enonce":"La Suisse appartient à Schengen mais pas à l'UE. Que démontre cet exemple ?","choix":["Schengen est une monnaie","Les deux ensembles ne sont pas identiques","Tous les États ont supprimé leurs frontières"],"attendu":1,"type":"qcm","unite":"","tolerance":0,"correction":"Les appartenances à Schengen et à l'UE diffèrent. L'absence habituelle de contrôles ne supprime pas les frontières des États."}]},"vocabulaire-et-orthographe-c4":{"titre":"Vocabulaire, orthographe et accords au collège","matiere":"Français","tuteur":"Professeur numérique · Français","guide":"Repère la construction dans une phrase, explique la règle, puis applique-la à une nouvelle phrase.","intro":"Une orthographe sûre et un vocabulaire riche rendent les écrits plus clairs et plus précis.","questions":[{"titre":"Exercice 1","enonce":"Les lettres que j'ai (écrire) :","choix":["écrits","écrites","écrit","écrite"],"attendu":1,"type":"qcm","unite":"","tolerance":0,"correction":"COD « que » (lettres) placé avant : féminin pluriel."},{"titre":"Exercice 2","enonce":"« Un boulot » est un mot du registre…","choix":["familier","courant","soutenu","littéraire"],"attendu":0,"type":"qcm","unite":"","tolerance":0,"correction":"Familier."},{"titre":"Exercice 3","enonce":"« Chrono » dans « chronologie » signifie…","choix":["la terre","l'eau","la voix","le temps"],"attendu":3,"type":"qcm","unite":"","tolerance":0,"correction":"Du grec khrónos."}]},"volumes":{"titre":"Les volumes","matiere":"Mathématiques","tuteur":"Professeur numérique · Mathématiques","guide":"Écris la règle, fais un calcul exemple, puis vérifie l’unité ou l’ordre de grandeur.","intro":"Une seule page pour toute la notion : ouvre les niveaux dans l'ordre que tu veux, du plus simple au plus avancé.","questions":[{"titre":"Pavé droit","enonce":"Quel est le volume d'un pavé droit de 5 cm × 4 cm × 3 cm ?","choix":[],"attendu":60,"type":"nombre","unite":"cm³","tolerance":0,"correction":"5 × 4 × 3 = 60 cm³."},{"titre":"Cube","enonce":"Quel est le volume d'un cube de 4 cm d'arête ?","choix":[],"attendu":64,"type":"nombre","unite":"cm³","tolerance":0,"correction":"4³ = 64 cm³."},{"titre":"Litres et cm³","enonce":"Combien de cm³ y a-t-il dans 2,5 L ?","choix":[],"attendu":2500,"type":"nombre","unite":"cm³","tolerance":0,"correction":"2,5 × 1 000 = 2 500 cm³."}]}},"blocs":[{"id":"preparer-01","phase":"preparer","date":"2026-12-07","heure":"17:30","minutes":36,"titre":"Mathématiques","notions":["statistiques","probabilites","volumes"],"ia":true},{"id":"preparer-02","phase":"preparer","date":"2026-12-08","heure":"18:00","minutes":24,"titre":"Français","notions":["grammaire-phrase-complexe","vocabulaire-et-orthographe-c4"],"ia":true},{"id":"preparer-03","phase":"preparer","date":"2026-12-09","heure":"17:30","minutes":24,"titre":"Physique-chimie","notions":["acides-et-bases","forces-et-poids"],"ia":true},{"id":"preparer-04","phase":"preparer","date":"2026-12-10","heure":"18:00","minutes":24,"titre":"Technologie","notions":["conception-et-prototypage-c4","objets-connectes-et-programmation-c4"],"ia":true},{"id":"preparer-05","phase":"preparer","date":"2026-12-11","heure":"17:30","minutes":24,"titre":"Histoire","notions":["seconde-guerre-mondiale","construction-europeenne"],"ia":true},{"id":"preparer-06","phase":"preparer","date":"2026-12-14","heure":"17:30","minutes":36,"titre":"Géographie et EMC","notions":["france-regions","union-europeenne","numerique-et-donnees-c4"],"ia":true},{"id":"preparer-07","phase":"preparer","date":"2026-12-16","heure":"17:30","minutes":36,"titre":"SVT, EPS et anglais","notions":["systeme-immunitaire","eps-endurance-et-sante-c4","anglais-3e-c4"],"ia":true},{"id":"preparer-08","phase":"preparer","date":"2026-12-17","heure":"17:30","minutes":24,"titre":"Arts et musique","notions":["arts-oeuvre-et-engagement-c4","musique-creation-et-engagement-c4"],"ia":true},{"id":"valider-01","phase":"valider","date":"2027-01-04","heure":"10:00","minutes":10,"titre":"Mathématiques : statistiques","notions":["statistiques"],"ia":true},{"id":"valider-02","phase":"valider","date":"2027-01-08","heure":"10:00","minutes":20,"titre":"Français","notions":["grammaire-phrase-complexe","vocabulaire-et-orthographe-c4"],"ia":true},{"id":"valider-03","phase":"valider","date":"2027-01-11","heure":"10:00","minutes":20,"titre":"Physique-chimie","notions":["acides-et-bases","forces-et-poids"],"ia":true},{"id":"valider-04","phase":"valider","date":"2027-01-15","heure":"10:00","minutes":20,"titre":"Histoire","notions":["seconde-guerre-mondiale","construction-europeenne"],"ia":true},{"id":"valider-05","phase":"valider","date":"2027-01-18","heure":"10:00","minutes":20,"titre":"Technologie","notions":["conception-et-prototypage-c4","objets-connectes-et-programmation-c4"],"ia":true},{"id":"valider-06","phase":"valider","date":"2027-01-22","heure":"10:00","minutes":20,"titre":"Géographie","notions":["france-regions","union-europeenne"],"ia":true},{"id":"valider-07","phase":"valider","date":"2027-01-25","heure":"11:00","minutes":10,"titre":"SVT","notions":["systeme-immunitaire"],"ia":true},{"id":"valider-08","phase":"valider","date":"2027-01-29","heure":"10:00","minutes":20,"titre":"EPS et anglais","notions":["eps-endurance-et-sante-c4","anglais-3e-c4"],"ia":true},{"id":"valider-09","phase":"valider","date":"2027-02-03","heure":"17:30","minutes":20,"titre":"Mathématiques : probabilités et volumes","notions":["probabilites","volumes"],"ia":true},{"id":"valider-10","phase":"valider","date":"2027-02-06","heure":"10:00","minutes":20,"titre":"Arts et musique","notions":["arts-oeuvre-et-engagement-c4","musique-creation-et-engagement-c4"],"ia":true},{"id":"valider-11","phase":"valider","date":"2027-02-10","heure":"17:30","minutes":10,"titre":"EMC","notions":["numerique-et-donnees-c4"],"ia":true},{"id":"valider-12","phase":"valider","date":"2027-02-15","heure":"17:30","minutes":20,"titre":"Consolidation : reprendre les points fragiles","notions":[],"ia":false},{"id":"valider-13","phase":"valider","date":"2027-02-20","heure":"10:00","minutes":20,"titre":"Bilan de validation des acquis","notions":[],"ia":false}]};
const programmeDay=(time=new Date())=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Indian/Reunion",year:"numeric",month:"2-digit",day:"2-digit"}).format(time);
const programmeClock=(str)=>typeof str==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(str);
const programmeDate=(str)=>{
 if(typeof str!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(str))return false;
 const d=new Date(str+"T12:00:00Z");
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===str;
};
const programmeNumber=(v)=>{
 if(typeof v!=="string")return NaN;
 const t=v.trim().replaceAll(",",".");
 if(/^[-+]?\d+(?:\.\d+)?$/.test(t))return Number(t);
 const m=/^([-+]?\d+)\s*\/\s*(\d+)$/.exec(t);
 return m&&Number(m[2])?Number(m[1])/Number(m[2]):NaN;
};
const programmeNotion=id=>typeof id==="string"&&Object.hasOwn(programme3e.notions,id);
const programmeMinutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
async function programmeAccess(db,key){
 if(!["enfant","parent","professeur"].includes(key))return false;
 const kid=personas.enfant.id;
 const q=await db.prepare("SELECT c.niveau FROM familles_liens f JOIN professeurs_eleves e ON e.eleve_id=f.enfant_id JOIN professeurs_classes c ON c.id=e.classe_id AND c.prof_id=e.prof_id WHERE f.enfant_id=? AND f.parent_id=? AND e.prof_id=? AND length(f.consentement_version)>0 AND length(e.accord_version)>0").bind(kid,personas.parent.id,personas.professeur.id).first();
 return q?.niveau==="3e";
}
async function programmeOffer(db,kid){
 const a=await db.prepare("SELECT niveau FROM attributions_roles WHERE type_compte='compte-local' AND compte_id=?").bind(kid).first();
 if(!a?.niveau||["gratuit","test","recette-maquette"].includes(a.niveau))return false;
 const p=await db.prepare("SELECT vers,paiement FROM souscriptions_changements WHERE type_compte='compte-local' AND compte_id=? ORDER BY id DESC LIMIT 1").bind(kid).first();
 if(p?.paiement!=="paye"||p.vers!==a.niveau)return false;
 const s=await db.prepare("SELECT valeur FROM reglages WHERE cle='souscriptions'").first();
 try{
  const offer=JSON.parse(s?.valeur).find(x=>x.id===a.niveau);
  return Boolean(offer?.statut==="active"&&offer.fonctionnalites?.includes("ia.equipe"));
 }catch{return false;}
}
async function programmeDocs(db,kid){
 const [activites,accords,resultats]=await Promise.all([
  db.prepare("SELECT id,origine,notion,jour,heure,minutes,ia FROM maquette_programme_activites WHERE compte_id=? ORDER BY jour,heure").bind(kid).all(),
  db.prepare("SELECT activite,persona,accord FROM maquette_programme_accords WHERE compte_id=?").bind(kid).all(),
  db.prepare("SELECT notion,prepare,essais,meilleur FROM maquette_programme_resultats WHERE compte_id=?").bind(kid).all()
 ]);
 const extra=activites.results.filter(a=>programmeNotion(a.notion)).map(a=>({
   id:a.id,phase:"renforcer",date:a.jour,heure:a.heure,minutes:a.minutes,
   titre:"Renforcement · "+programme3e.notions[a.notion].titre,
   notions:[a.notion],ia:a.ia===1,origine:a.origine
 }));
 return {blocs:[...programme3e.blocs,...extra].sort((a,b)=>(a.date+" "+a.heure).localeCompare(b.date+" "+b.heure)),accords:accords.results,resultats:resultats.results};
}
function programmeDecision(bloc,accords,paid,available,globalAccord){
 if(!bloc.ia)return {etat:"coupe",peutEnrichir:false};
 const allowed=new Map(accords.filter(a=>a.activite===bloc.id).map(a=>[a.persona,a.accord===1]));
 if(!paid)return {etat:"offre",peutEnrichir:false};
 if(!globalAccord)return {etat:"accord-global",peutEnrichir:false};
 if(allowed.get("parent")!==true||allowed.get("professeur")!==true)return {etat:"accords",peutEnrichir:false};
 if(!available)return {etat:"service",peutEnrichir:false};
 return {etat:"actif",peutEnrichir:true};
}
const programmeContains=(b,id)=>b?.notions.includes(id)||(b?.phase==="valider"&&b.notions.length===0&&programmeNotion(id));
function programmePublic(docs,paid,available,role,today,globalAccord){
 const {blocs,accords,resultats}=docs;
 const {niveau,total,limitePreparation,debut,fin,reprise,seuil,questionTotal}=programme3e;
 const notions=Object.fromEntries(Object.entries(programme3e.notions).map(([id,n])=>[id,{
  titre:n.titre,matiere:n.matiere,tuteur:n.tuteur,guide:n.guide,intro:n.intro,questions:n.questions.map(({titre,enonce,choix,type,unite})=>({titre,enonce,choix,type,unite}))
 }]));
 return {niveau,total,limitePreparation,debut,fin,reprise,seuil,questionTotal,aujourdhui:today,role,notions,resultats,paid,available,blocs:blocs.map(b=>({...b,
  ...(role==="enfant"?{}:{parent:accords.find(a=>a.activite===b.id&&a.persona==="parent")?.accord??null,
      professeur:accords.find(a=>a.activite===b.id&&a.persona==="professeur")?.accord??null}),
  ...programmeDecision(b,accords,paid,available,globalAccord)
 }))};
}
async function programmePayload(request){
 if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")||!request.body)return null;
 try{
  const reader=request.body.getReader(), chunks=[];
  let size=0;
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   size+=value.length;
   if(size>4096){await reader.cancel();return null;}
   chunks.push(value);
  }
  const bytes=new Uint8Array(size);
  let offset=0;for(const x of chunks){bytes.set(x,offset);offset+=x.length;}
  const v=JSON.parse(new TextDecoder().decode(bytes));
  return v&&typeof v==="object"&&!Array.isArray(v)?v:null;
 }catch{return null;}
}
async function programmeHandle(request,env,key){
 const db=env.DB,kid=personas.enfant.id,today=programmeDay(),error=(code,status)=>personaJson({erreur:code},status);
 if(!await programmeAccess(db,key))return error("programme-non-autorise",403);
 const [docs,paid,globalAccord]=await Promise.all([programmeDocs(db,kid),programmeOffer(db,kid),familleIAAccord(db,kid)]);
 const available=!!env.PROGRAMME_AI?.fetch;
 if(request.method==="GET")return personaJson(programmePublic(docs,paid,available,key,today,globalAccord));
 const body=await programmePayload(request);
 if(!body)return error("programme-donnees-invalides",400);
 const bloc=docs.blocs.find(b=>b.id===body.bloc);
 if(body.action==="accord"||body.action==="activite"){
  if(key!=="parent"&&key!=="professeur")return error("programme-non-autorise",403);
  if(body.action==="accord"){
   if(!bloc?.ia||typeof body.accord!=="boolean")return error("programme-accord-invalide",400);
   await db.prepare("INSERT INTO maquette_programme_accords (compte_id,activite,persona,accord) VALUES (?,?,?,?) ON CONFLICT(compte_id,activite,persona) DO UPDATE SET accord=excluded.accord").bind(kid,bloc.id,key,Number(body.accord)).run();
  }else{
   if(!programmeNotion(body.notion)||!programmeDate(body.date)||body.date<today||body.date<"2026-12-07"||body.date>programme3e.fin||
      !programmeClock(body.heure)||!Number.isInteger(body.minutes)||body.minutes<5||body.minutes>45||typeof body.ia!=="boolean"||
      programmeMinutes(body.heure)+body.minutes>1440)return error("programme-activite-invalide",400);
   const id="renfort-"+crypto.randomUUID(), start=programmeMinutes(body.heure), end=start+body.minutes;
   if(docs.blocs.filter(b=>b.origine).length>=20)return error("programme-limite-activites",409);
   const overlaps=(t,min)=>programmeMinutes(t)<end&&programmeMinutes(t)+(min||1)>start;
   const a=await db.prepare("SELECT document FROM maquette_agendas WHERE compte_id=?").bind(kid).first();
   const existing=a?JSON.parse(a.document).seances:[];
   if(docs.blocs.some(b=>b.date===body.date&&overlaps(b.heure,b.minutes))||
      existing.some(s=>s.slot.slice(0,10)===body.date&&overlaps(s.slot.slice(-5),s.duration)))return error("programme-creneau-occupe",409);
   const inserted=await db.prepare("INSERT INTO maquette_programme_activites(id,compte_id,origine,notion,jour,heure,minutes,ia) SELECT ?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM maquette_programme_activites WHERE compte_id=?)<20 AND NOT EXISTS (SELECT 1 FROM maquette_programme_activites WHERE compte_id=? AND jour=? AND CAST(substr(heure,1,2) AS INTEGER)*60+CAST(substr(heure,4,2) AS INTEGER)<? AND CAST(substr(heure,1,2) AS INTEGER)*60+CAST(substr(heure,4,2) AS INTEGER)+minutes>?)").bind(id,kid,key,body.notion,body.date,body.heure,body.minutes,Number(body.ia),kid,kid,body.date,end,start).run();
   if(inserted.meta.changes!==1)return error("programme-creneau-occupe",409);
  }
  return personaJson(programmePublic(await programmeDocs(db,kid),paid,available,key,today,globalAccord));
 }
 if(key!=="enfant")return error("programme-non-autorise",403);
 if(!programmeContains(bloc,body.notion))return error("programme-notion-invalide",400);
 const n=programme3e.notions[body.notion];
 if(body.action==="preparer"){
  if(!["preparer","renforcer"].includes(bloc.phase)||today<bloc.date||today>(bloc.phase==="preparer"?programme3e.limitePreparation:programme3e.fin))return error("programme-date-fermee",409);
  await db.prepare("INSERT INTO maquette_programme_resultats(compte_id,notion,prepare) VALUES (?,?,1) ON CONFLICT(compte_id,notion) DO UPDATE SET prepare=1").bind(kid,body.notion).run();
 }else if(body.action==="valider"){
  if(bloc.phase!=="valider"||today<bloc.date||today>programme3e.fin)return error("programme-date-fermee",409);
  if(!Array.isArray(body.reponses)||body.reponses.length!==n.questions.length||body.reponses.some(x=>typeof x!=="string"||x.length>40))return error("programme-reponses-invalides",400);
  const verdict=n.questions.map((q,i)=>{
   const answer=q.type==="qcm"?(/^\d+$/.test(body.reponses[i])?Number(body.reponses[i]):NaN):programmeNumber(body.reponses[i]);
   return Number.isFinite(answer)&&Math.abs(answer-q.attendu)<=(q.type==="qcm"?0:Math.max(q.tolerance||0,1e-8));
  });
  const points=verdict.filter(Boolean).length;
  const r=await db.prepare("INSERT INTO maquette_programme_resultats(compte_id,notion,essais,meilleur) VALUES (?,?,1,?) ON CONFLICT(compte_id,notion) DO UPDATE SET essais=essais+1,meilleur=MAX(COALESCE(meilleur,0),excluded.meilleur) WHERE essais<20").bind(kid,body.notion,points).run();
  if(r.meta.changes!==1)return error("programme-limite-essais",409);
  return personaJson({points,totalQuestions:n.questions.length,valide:points>=programme3e.seuil,verdict,corrections:n.questions.map(q=>q.correction||(q.type==="qcm"?q.choix[q.attendu]:String(q.attendu)+(q.unite?" "+q.unite:""))),
    ...programmePublic(await programmeDocs(db,kid),paid,available,key,today,globalAccord)});
 }else if(body.action==="enrichir"){
  if(today<bloc.date||today>programme3e.fin||(bloc.phase==="preparer"&&today>programme3e.limitePreparation))return error("programme-date-fermee",409);
  if(!programmeDecision(bloc,docs.accords,paid,available,globalAccord).peutEnrichir)return error("programme-ia-indisponible",403);
  // A single call, only to the dedicated stage binding. No learner identifier, answers, scores or Web data.
  const quota=await db.prepare("INSERT INTO maquette_programme_ia_usage(compte_id,jour,nb) VALUES (?,?,1) ON CONFLICT(compte_id,jour) DO UPDATE SET nb=nb+1 WHERE nb<3").bind(kid,today).run();
  if(quota.meta.changes!==1)return error("programme-ia-quota",429);
  if(!await familleIAMineur(db,kid))return error("programme-ia-indisponible",403);
  const result=await env.PROGRAMME_AI.fetch(new Request("https://programme-interne/enrichir",{method:"POST",headers:{"content-type":"application/json"},
    body:JSON.stringify({notion:body.notion,titre:n.titre,matiere:n.matiere,reference:n.intro,langue:"fr",niveau:"3e",type:"exemple-guide",maxOutputTokens:400,web:false})})).catch(()=>null);
  if(!result?.ok)return error("programme-ia-indisponible",503);
  const raw=await result.text().catch(()=>"");
  if(raw.length>16000)return error("programme-ia-indisponible",503);
  let out;try{out=JSON.parse(raw);}catch{return error("programme-ia-indisponible",503);}
  const [rights,retained,stillLinked,stillAllowed]=await Promise.all([programmeDocs(db,kid),programmeOffer(db,kid),programmeAccess(db,key),familleIAAccord(db,kid)]);
  if(!stillLinked||!programmeDecision(bloc,rights.accords,retained,available,stillAllowed).peutEnrichir)return error("programme-ia-indisponible",403);
  return typeof out?.texte==="string"&&out.texte.trim()?personaJson({texte:out.texte.slice(0,3500)}):error("programme-ia-indisponible",503);
 }else return error("programme-action-invalide",400);
 return personaJson(programmePublic(await programmeDocs(db,kid),paid,available,key,today,globalAccord));
}

const schoolScenarios={"students":{"eleve-cp-1":{"grade":"CP","age":"6–10 ans","total":25,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","svt"],"notions":[{"id":"anglais-bonjour-c2","titre":"Anglais : dire bonjour, compter, les couleurs","matiere":"anglais","etat":"a-decouvrir","score":null},{"id":"arts-couleurs-et-formes-c2","titre":"Arts plastiques : couleurs, formes et œuvres","matiere":"arts-plastiques","etat":"a-consolider","score":58},{"id":"vivre-ensemble-c2","titre":"Vivre ensemble : respect, règles et émotions","matiere":"emc","etat":"en-cours","score":80},{"id":"securite-ecrans-et-environnement-c2","titre":"Sécurité, écrans et protection de la planète","matiere":"emc","etat":"acquis","score":97},{"id":"eps-bouger-et-jouer-c2","titre":"EPS : bouger, jouer et rester en sécurité","matiere":"eps","etat":"acquis","score":94},{"id":"syllabes-et-mots-c2","titre":"Les syllabes et la lecture de mots","matiere":"francais","etat":"a-decouvrir","score":null},{"id":"se-reperer-dans-l-espace-c2","titre":"Se repérer dans l'espace, lire un plan","matiere":"geographie","etat":"a-consolider","score":58},{"id":"se-reperer-dans-le-temps-c2","titre":"Se repérer dans le temps : jours, mois, générations","matiere":"histoire","etat":"en-cours","score":85},{"id":"doubles-et-moities-c2","titre":"Les doubles et les moitiés","matiere":"mathematiques","etat":"acquis","score":94},{"id":"musique-sons-et-chansons-c2","titre":"Musique : les sons, le rythme et les chansons","matiere":"musique","etat":"a-decouvrir","score":null},{"id":"animaux-et-plantes-c2","titre":"Les animaux et les plantes","matiere":"svt","etat":"a-consolider","score":61},{"id":"corps-et-sante-c2","titre":"Mon corps et ma santé","matiere":"svt","etat":"en-cours","score":86}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":10,"titre":"Anglais : dire bonjour, compter, les couleurs","notions":["anglais-bonjour-c2"],"etat":"a-decouvrir"},{"id":"etape-2","jour":"2026-12-11","minutes":10,"titre":"Arts plastiques : couleurs, formes et œuvres","notions":["arts-couleurs-et-formes-c2"],"etat":"a-consolider"},{"id":"etape-3","jour":"2026-12-13","minutes":10,"titre":"Vivre ensemble : respect, règles et émotions","notions":["vivre-ensemble-c2"],"etat":"en-cours"},{"id":"etape-4","jour":"2026-12-16","minutes":10,"titre":"Sécurité, écrans et protection de la planète","notions":["securite-ecrans-et-environnement-c2"],"etat":"acquis"},{"id":"etape-5","jour":"2026-12-18","minutes":10,"titre":"EPS : bouger, jouer et rester en sécurité","notions":["eps-bouger-et-jouer-c2"],"etat":"acquis"},{"id":"etape-6","jour":"2026-12-20","minutes":10,"titre":"Les syllabes et la lecture de mots","notions":["syllabes-et-mots-c2"],"etat":"a-decouvrir"},{"id":"etape-7","jour":"2026-12-22","minutes":10,"titre":"Se repérer dans l'espace, lire un plan","notions":["se-reperer-dans-l-espace-c2"],"etat":"a-consolider"},{"id":"etape-8","jour":"2026-12-24","minutes":10,"titre":"Se repérer dans le temps : jours, mois, générations","notions":["se-reperer-dans-le-temps-c2"],"etat":"en-cours"},{"id":"etape-9","jour":"2026-12-28","minutes":10,"titre":"Les doubles et les moitiés","notions":["doubles-et-moities-c2"],"etat":"acquis"},{"id":"etape-10","jour":"2026-12-30","minutes":10,"titre":"Musique : les sons, le rythme et les chansons","notions":["musique-sons-et-chansons-c2"],"etat":"a-decouvrir"},{"id":"etape-11","jour":"2027-01-02","minutes":10,"titre":"Les animaux et les plantes","notions":["animaux-et-plantes-c2"],"etat":"a-consolider"},{"id":"etape-12","jour":"2027-01-04","minutes":10,"titre":"Mon corps et ma santé","notions":["corps-et-sante-c2"],"etat":"en-cours"}]},"eleve-cp-2":{"grade":"CP","age":"6–10 ans","total":25,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","svt"],"notions":[{"id":"anglais-bonjour-c2","titre":"Anglais : dire bonjour, compter, les couleurs","matiere":"anglais","etat":"a-consolider","score":68},{"id":"arts-couleurs-et-formes-c2","titre":"Arts plastiques : couleurs, formes et œuvres","matiere":"arts-plastiques","etat":"en-cours","score":84},{"id":"vivre-ensemble-c2","titre":"Vivre ensemble : respect, règles et émotions","matiere":"emc","etat":"acquis","score":94},{"id":"eps-bouger-et-jouer-c2","titre":"EPS : bouger, jouer et rester en sécurité","matiere":"eps","etat":"a-decouvrir","score":null},{"id":"lire-et-comprendre-c2","titre":"Lire et comprendre un texte","matiere":"francais","etat":"a-consolider","score":63},{"id":"se-reperer-dans-l-espace-c2","titre":"Se repérer dans l'espace, lire un plan","matiere":"geographie","etat":"en-cours","score":84},{"id":"se-reperer-dans-le-temps-c2","titre":"Se repérer dans le temps : jours, mois, générations","matiere":"histoire","etat":"acquis","score":91},{"id":"heure-et-calendrier-c2","titre":"L'heure, les jours et le calendrier","matiere":"mathematiques","etat":"a-decouvrir","score":null},{"id":"musique-sons-et-chansons-c2","titre":"Musique : les sons, le rythme et les chansons","matiere":"musique","etat":"a-consolider","score":60},{"id":"animaux-et-plantes-c2","titre":"Les animaux et les plantes","matiere":"svt","etat":"en-cours","score":77},{"id":"corps-et-sante-c2","titre":"Mon corps et ma santé","matiere":"svt","etat":"acquis","score":91}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":10,"titre":"Anglais : dire bonjour, compter, les couleurs","notions":["anglais-bonjour-c2"],"etat":"a-consolider"},{"id":"etape-2","jour":"2026-12-11","minutes":10,"titre":"Arts plastiques : couleurs, formes et œuvres","notions":["arts-couleurs-et-formes-c2"],"etat":"en-cours"},{"id":"etape-3","jour":"2026-12-13","minutes":10,"titre":"Vivre ensemble : respect, règles et émotions","notions":["vivre-ensemble-c2"],"etat":"acquis"},{"id":"etape-4","jour":"2026-12-16","minutes":10,"titre":"EPS : bouger, jouer et rester en sécurité","notions":["eps-bouger-et-jouer-c2"],"etat":"a-decouvrir"},{"id":"etape-5","jour":"2026-12-18","minutes":10,"titre":"Lire et comprendre un texte","notions":["lire-et-comprendre-c2"],"etat":"a-consolider"},{"id":"etape-6","jour":"2026-12-20","minutes":10,"titre":"Se repérer dans l'espace, lire un plan","notions":["se-reperer-dans-l-espace-c2"],"etat":"en-cours"},{"id":"etape-7","jour":"2026-12-22","minutes":10,"titre":"Se repérer dans le temps : jours, mois, générations","notions":["se-reperer-dans-le-temps-c2"],"etat":"acquis"},{"id":"etape-8","jour":"2026-12-24","minutes":10,"titre":"L'heure, les jours et le calendrier","notions":["heure-et-calendrier-c2"],"etat":"a-decouvrir"},{"id":"etape-9","jour":"2026-12-28","minutes":10,"titre":"Musique : les sons, le rythme et les chansons","notions":["musique-sons-et-chansons-c2"],"etat":"a-consolider"},{"id":"etape-10","jour":"2026-12-30","minutes":10,"titre":"Les animaux et les plantes","notions":["animaux-et-plantes-c2"],"etat":"en-cours"},{"id":"etape-11","jour":"2027-01-02","minutes":10,"titre":"Mon corps et ma santé","notions":["corps-et-sante-c2"],"etat":"acquis"}]},"eleve-ce1-1":{"grade":"CE1","age":"6–10 ans","total":42,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-bonjour-c2","titre":"Anglais : dire bonjour, compter, les couleurs","matiere":"anglais","etat":"en-cours","score":77},{"id":"arts-couleurs-et-formes-c2","titre":"Arts plastiques : couleurs, formes et œuvres","matiere":"arts-plastiques","etat":"acquis","score":89},{"id":"securite-ecrans-et-environnement-c2","titre":"Sécurité, écrans et protection de la planète","matiere":"emc","etat":"a-decouvrir","score":null},{"id":"eps-bouger-et-jouer-c2","titre":"EPS : bouger, jouer et rester en sécurité","matiere":"eps","etat":"a-consolider","score":75},{"id":"singulier-pluriel-masculin-feminin-c2","titre":"Pluriel, féminin et accords","matiere":"francais","etat":"en-cours","score":85},{"id":"se-reperer-dans-l-espace-c2","titre":"Se repérer dans l'espace, lire un plan","matiere":"geographie","etat":"acquis","score":89},{"id":"se-reperer-dans-le-temps-c2","titre":"Se repérer dans le temps : jours, mois, générations","matiere":"histoire","etat":"a-decouvrir","score":null},{"id":"fractions-simples-c2","titre":"Les fractions simples : moitié, tiers, quart","matiere":"mathematiques","etat":"a-consolider","score":75},{"id":"heure-et-calendrier-c2","titre":"L'heure, les jours et le calendrier","matiere":"mathematiques","etat":"en-cours","score":76},{"id":"musique-sons-et-chansons-c2","titre":"Musique : les sons, le rythme et les chansons","matiere":"musique","etat":"en-cours","score":85},{"id":"eau-air-et-matiere-c2","titre":"L'eau, l'air et les matières","matiere":"physique-chimie","etat":"acquis","score":99},{"id":"besoins-et-vie-c2","titre":"Se nourrir, grandir, se reproduire","matiere":"svt","etat":"a-decouvrir","score":null},{"id":"objets-electriques-et-materiaux-c2","titre":"Les objets : matériaux, électricité et mouvement","matiere":"technologie","etat":"a-consolider","score":59}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":10,"titre":"Anglais : dire bonjour, compter, les couleurs","notions":["anglais-bonjour-c2"],"etat":"en-cours"},{"id":"etape-2","jour":"2026-12-11","minutes":10,"titre":"Arts plastiques : couleurs, formes et œuvres","notions":["arts-couleurs-et-formes-c2"],"etat":"acquis"},{"id":"etape-3","jour":"2026-12-13","minutes":10,"titre":"Sécurité, écrans et protection de la planète","notions":["securite-ecrans-et-environnement-c2"],"etat":"a-decouvrir"},{"id":"etape-4","jour":"2026-12-16","minutes":10,"titre":"EPS : bouger, jouer et rester en sécurité","notions":["eps-bouger-et-jouer-c2"],"etat":"a-consolider"},{"id":"etape-5","jour":"2026-12-18","minutes":10,"titre":"Pluriel, féminin et accords","notions":["singulier-pluriel-masculin-feminin-c2"],"etat":"en-cours"},{"id":"etape-6","jour":"2026-12-20","minutes":10,"titre":"Se repérer dans l'espace, lire un plan","notions":["se-reperer-dans-l-espace-c2"],"etat":"acquis"},{"id":"etape-7","jour":"2026-12-22","minutes":10,"titre":"Se repérer dans le temps : jours, mois, générations","notions":["se-reperer-dans-le-temps-c2"],"etat":"a-decouvrir"},{"id":"etape-8","jour":"2026-12-24","minutes":10,"titre":"Les fractions simples : moitié, tiers, quart","notions":["fractions-simples-c2"],"etat":"a-consolider"},{"id":"etape-9","jour":"2026-12-28","minutes":10,"titre":"L'heure, les jours et le calendrier","notions":["heure-et-calendrier-c2"],"etat":"en-cours"},{"id":"etape-10","jour":"2026-12-30","minutes":10,"titre":"Musique : les sons, le rythme et les chansons","notions":["musique-sons-et-chansons-c2"],"etat":"en-cours"},{"id":"etape-11","jour":"2027-01-02","minutes":10,"titre":"L'eau, l'air et les matières","notions":["eau-air-et-matiere-c2"],"etat":"acquis"},{"id":"etape-12","jour":"2027-01-04","minutes":10,"titre":"Se nourrir, grandir, se reproduire","notions":["besoins-et-vie-c2"],"etat":"a-decouvrir"},{"id":"etape-13","jour":"2027-01-06","minutes":10,"titre":"Les objets : matériaux, électricité et mouvement","notions":["objets-electriques-et-materiaux-c2"],"etat":"a-consolider"}]},"eleve-ce1-2":{"grade":"CE1","age":"6–10 ans","total":42,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-bonjour-c2","titre":"Anglais : dire bonjour, compter, les couleurs","matiere":"anglais","etat":"acquis","score":95},{"id":"arts-couleurs-et-formes-c2","titre":"Arts plastiques : couleurs, formes et œuvres","matiere":"arts-plastiques","etat":"a-decouvrir","score":null},{"id":"republique-et-citoyens-c2","titre":"La République, ses symboles et les droits","matiere":"emc","etat":"a-consolider","score":64},{"id":"securite-ecrans-et-environnement-c2","titre":"Sécurité, écrans et protection de la planète","matiere":"emc","etat":"en-cours","score":88},{"id":"eps-bouger-et-jouer-c2","titre":"EPS : bouger, jouer et rester en sécurité","matiere":"eps","etat":"en-cours","score":84},{"id":"homophones-et-orthographe-c2","titre":"Homophones et mots à connaître","matiere":"francais","etat":"acquis","score":100},{"id":"paysages-et-habiter-c2","titre":"Les paysages et la façon d'habiter","matiere":"geographie","etat":"a-decouvrir","score":null},{"id":"se-reperer-dans-le-temps-c2","titre":"Se repérer dans le temps : jours, mois, générations","matiere":"histoire","etat":"a-consolider","score":56},{"id":"doubles-et-moities-c2","titre":"Les doubles et les moitiés","matiere":"mathematiques","etat":"en-cours","score":86},{"id":"figures-planes-c2","titre":"Les figures planes","matiere":"mathematiques","etat":"acquis","score":99},{"id":"musique-sons-et-chansons-c2","titre":"Musique : les sons, le rythme et les chansons","matiere":"musique","etat":"acquis","score":91},{"id":"eau-air-et-matiere-c2","titre":"L'eau, l'air et les matières","matiere":"physique-chimie","etat":"a-decouvrir","score":null},{"id":"besoins-et-vie-c2","titre":"Se nourrir, grandir, se reproduire","matiere":"svt","etat":"a-consolider","score":75},{"id":"objets-electriques-et-materiaux-c2","titre":"Les objets : matériaux, électricité et mouvement","matiere":"technologie","etat":"en-cours","score":87}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":10,"titre":"Anglais : dire bonjour, compter, les couleurs","notions":["anglais-bonjour-c2"],"etat":"acquis"},{"id":"etape-2","jour":"2026-12-11","minutes":10,"titre":"Arts plastiques : couleurs, formes et œuvres","notions":["arts-couleurs-et-formes-c2"],"etat":"a-decouvrir"},{"id":"etape-3","jour":"2026-12-13","minutes":10,"titre":"La République, ses symboles et les droits","notions":["republique-et-citoyens-c2"],"etat":"a-consolider"},{"id":"etape-4","jour":"2026-12-16","minutes":10,"titre":"Sécurité, écrans et protection de la planète","notions":["securite-ecrans-et-environnement-c2"],"etat":"en-cours"},{"id":"etape-5","jour":"2026-12-18","minutes":10,"titre":"EPS : bouger, jouer et rester en sécurité","notions":["eps-bouger-et-jouer-c2"],"etat":"en-cours"},{"id":"etape-6","jour":"2026-12-20","minutes":10,"titre":"Homophones et mots à connaître","notions":["homophones-et-orthographe-c2"],"etat":"acquis"},{"id":"etape-7","jour":"2026-12-22","minutes":10,"titre":"Les paysages et la façon d'habiter","notions":["paysages-et-habiter-c2"],"etat":"a-decouvrir"},{"id":"etape-8","jour":"2026-12-24","minutes":10,"titre":"Se repérer dans le temps : jours, mois, générations","notions":["se-reperer-dans-le-temps-c2"],"etat":"a-consolider"},{"id":"etape-9","jour":"2026-12-28","minutes":10,"titre":"Les doubles et les moitiés","notions":["doubles-et-moities-c2"],"etat":"en-cours"},{"id":"etape-10","jour":"2026-12-30","minutes":10,"titre":"Les figures planes","notions":["figures-planes-c2"],"etat":"acquis"},{"id":"etape-11","jour":"2027-01-02","minutes":10,"titre":"Musique : les sons, le rythme et les chansons","notions":["musique-sons-et-chansons-c2"],"etat":"acquis"},{"id":"etape-12","jour":"2027-01-04","minutes":10,"titre":"L'eau, l'air et les matières","notions":["eau-air-et-matiere-c2"],"etat":"a-decouvrir"},{"id":"etape-13","jour":"2027-01-06","minutes":10,"titre":"Se nourrir, grandir, se reproduire","notions":["besoins-et-vie-c2"],"etat":"a-consolider"},{"id":"etape-14","jour":"2027-01-09","minutes":10,"titre":"Les objets : matériaux, électricité et mouvement","notions":["objets-electriques-et-materiaux-c2"],"etat":"en-cours"}]},"eleve-ce2-1":{"grade":"CE2","age":"6–10 ans","total":41,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-famille-et-animaux-c2","titre":"Anglais : la famille, les animaux, les objets","matiere":"anglais","etat":"acquis","score":90},{"id":"arts-couleurs-et-formes-c2","titre":"Arts plastiques : couleurs, formes et œuvres","matiere":"arts-plastiques","etat":"a-decouvrir","score":null},{"id":"securite-ecrans-et-environnement-c2","titre":"Sécurité, écrans et protection de la planète","matiere":"emc","etat":"a-consolider","score":53},{"id":"eps-bouger-et-jouer-c2","titre":"EPS : bouger, jouer et rester en sécurité","matiere":"eps","etat":"en-cours","score":88},{"id":"lire-et-comprendre-c2","titre":"Lire et comprendre un texte","matiere":"francais","etat":"acquis","score":94},{"id":"planete-terre-et-cartes-c2","titre":"La planète Terre : continents et océans","matiere":"geographie","etat":"a-decouvrir","score":null},{"id":"grandes-periodes-c2","titre":"Les grandes périodes de l'histoire","matiere":"histoire","etat":"a-consolider","score":67},{"id":"addition-c2","titre":"L'addition","matiere":"mathematiques","etat":"en-cours","score":76},{"id":"heure-et-calendrier-c2","titre":"L'heure, les jours et le calendrier","matiere":"mathematiques","etat":"acquis","score":95},{"id":"musique-sons-et-chansons-c2","titre":"Musique : les sons, le rythme et les chansons","matiere":"musique","etat":"acquis","score":95},{"id":"eau-air-et-matiere-c2","titre":"L'eau, l'air et les matières","matiere":"physique-chimie","etat":"a-decouvrir","score":null},{"id":"besoins-et-vie-c2","titre":"Se nourrir, grandir, se reproduire","matiere":"svt","etat":"a-consolider","score":75},{"id":"milieux-et-saisons-c2","titre":"Les milieux de vie et les saisons","matiere":"svt","etat":"en-cours","score":82},{"id":"objets-electriques-et-materiaux-c2","titre":"Les objets : matériaux, électricité et mouvement","matiere":"technologie","etat":"en-cours","score":78}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":15,"titre":"Anglais : la famille, les animaux, les objets","notions":["anglais-famille-et-animaux-c2"],"etat":"acquis"},{"id":"etape-2","jour":"2026-12-11","minutes":15,"titre":"Arts plastiques : couleurs, formes et œuvres","notions":["arts-couleurs-et-formes-c2"],"etat":"a-decouvrir"},{"id":"etape-3","jour":"2026-12-13","minutes":15,"titre":"Sécurité, écrans et protection de la planète","notions":["securite-ecrans-et-environnement-c2"],"etat":"a-consolider"},{"id":"etape-4","jour":"2026-12-16","minutes":15,"titre":"EPS : bouger, jouer et rester en sécurité","notions":["eps-bouger-et-jouer-c2"],"etat":"en-cours"},{"id":"etape-5","jour":"2026-12-18","minutes":15,"titre":"Lire et comprendre un texte","notions":["lire-et-comprendre-c2"],"etat":"acquis"},{"id":"etape-6","jour":"2026-12-20","minutes":15,"titre":"La planète Terre : continents et océans","notions":["planete-terre-et-cartes-c2"],"etat":"a-decouvrir"},{"id":"etape-7","jour":"2026-12-22","minutes":15,"titre":"Les grandes périodes de l'histoire","notions":["grandes-periodes-c2"],"etat":"a-consolider"},{"id":"etape-8","jour":"2026-12-24","minutes":15,"titre":"L'addition","notions":["addition-c2"],"etat":"en-cours"},{"id":"etape-9","jour":"2026-12-28","minutes":15,"titre":"L'heure, les jours et le calendrier","notions":["heure-et-calendrier-c2"],"etat":"acquis"},{"id":"etape-10","jour":"2026-12-30","minutes":15,"titre":"Musique : les sons, le rythme et les chansons","notions":["musique-sons-et-chansons-c2"],"etat":"acquis"},{"id":"etape-11","jour":"2027-01-02","minutes":15,"titre":"L'eau, l'air et les matières","notions":["eau-air-et-matiere-c2"],"etat":"a-decouvrir"},{"id":"etape-12","jour":"2027-01-04","minutes":15,"titre":"Se nourrir, grandir, se reproduire","notions":["besoins-et-vie-c2"],"etat":"a-consolider"},{"id":"etape-13","jour":"2027-01-06","minutes":15,"titre":"Les milieux de vie et les saisons","notions":["milieux-et-saisons-c2"],"etat":"en-cours"},{"id":"etape-14","jour":"2027-01-09","minutes":15,"titre":"Les objets : matériaux, électricité et mouvement","notions":["objets-electriques-et-materiaux-c2"],"etat":"en-cours"}]},"eleve-ce2-2":{"grade":"CE2","age":"6–10 ans","total":41,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-famille-et-animaux-c2","titre":"Anglais : la famille, les animaux, les objets","matiere":"anglais","etat":"en-cours","score":84},{"id":"arts-couleurs-et-formes-c2","titre":"Arts plastiques : couleurs, formes et œuvres","matiere":"arts-plastiques","etat":"acquis","score":93},{"id":"vivre-ensemble-c2","titre":"Vivre ensemble : respect, règles et émotions","matiere":"emc","etat":"a-decouvrir","score":null},{"id":"eps-bouger-et-jouer-c2","titre":"EPS : bouger, jouer et rester en sécurité","matiere":"eps","etat":"a-consolider","score":59},{"id":"singulier-pluriel-masculin-feminin-c2","titre":"Pluriel, féminin et accords","matiere":"francais","etat":"en-cours","score":88},{"id":"se-reperer-dans-l-espace-c2","titre":"Se repérer dans l'espace, lire un plan","matiere":"geographie","etat":"acquis","score":93},{"id":"planete-terre-et-cartes-c2","titre":"La planète Terre : continents et océans","matiere":"geographie","etat":"a-decouvrir","score":null},{"id":"grandes-periodes-c2","titre":"Les grandes périodes de l'histoire","matiere":"histoire","etat":"a-decouvrir","score":null},{"id":"perimetre-et-calcul-mental-c2","titre":"Périmètre et calcul mental","matiere":"mathematiques","etat":"a-consolider","score":58},{"id":"musique-sons-et-chansons-c2","titre":"Musique : les sons, le rythme et les chansons","matiere":"musique","etat":"en-cours","score":79},{"id":"eau-air-et-matiere-c2","titre":"L'eau, l'air et les matières","matiere":"physique-chimie","etat":"acquis","score":91},{"id":"corps-et-sante-c2","titre":"Mon corps et ma santé","matiere":"svt","etat":"a-decouvrir","score":null},{"id":"besoins-et-vie-c2","titre":"Se nourrir, grandir, se reproduire","matiere":"svt","etat":"a-consolider","score":56},{"id":"objets-electriques-et-materiaux-c2","titre":"Les objets : matériaux, électricité et mouvement","matiere":"technologie","etat":"a-consolider","score":75}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":15,"titre":"Anglais : la famille, les animaux, les objets","notions":["anglais-famille-et-animaux-c2"],"etat":"en-cours"},{"id":"etape-2","jour":"2026-12-11","minutes":15,"titre":"Arts plastiques : couleurs, formes et œuvres","notions":["arts-couleurs-et-formes-c2"],"etat":"acquis"},{"id":"etape-3","jour":"2026-12-13","minutes":15,"titre":"Vivre ensemble : respect, règles et émotions","notions":["vivre-ensemble-c2"],"etat":"a-decouvrir"},{"id":"etape-4","jour":"2026-12-16","minutes":15,"titre":"EPS : bouger, jouer et rester en sécurité","notions":["eps-bouger-et-jouer-c2"],"etat":"a-consolider"},{"id":"etape-5","jour":"2026-12-18","minutes":15,"titre":"Pluriel, féminin et accords","notions":["singulier-pluriel-masculin-feminin-c2"],"etat":"en-cours"},{"id":"etape-6","jour":"2026-12-20","minutes":15,"titre":"Se repérer dans l'espace, lire un plan","notions":["se-reperer-dans-l-espace-c2"],"etat":"acquis"},{"id":"etape-7","jour":"2026-12-22","minutes":15,"titre":"La planète Terre : continents et océans","notions":["planete-terre-et-cartes-c2"],"etat":"a-decouvrir"},{"id":"etape-8","jour":"2026-12-24","minutes":15,"titre":"Les grandes périodes de l'histoire","notions":["grandes-periodes-c2"],"etat":"a-decouvrir"},{"id":"etape-9","jour":"2026-12-28","minutes":15,"titre":"Périmètre et calcul mental","notions":["perimetre-et-calcul-mental-c2"],"etat":"a-consolider"},{"id":"etape-10","jour":"2026-12-30","minutes":15,"titre":"Musique : les sons, le rythme et les chansons","notions":["musique-sons-et-chansons-c2"],"etat":"en-cours"},{"id":"etape-11","jour":"2027-01-02","minutes":15,"titre":"L'eau, l'air et les matières","notions":["eau-air-et-matiere-c2"],"etat":"acquis"},{"id":"etape-12","jour":"2027-01-04","minutes":15,"titre":"Mon corps et ma santé","notions":["corps-et-sante-c2"],"etat":"a-decouvrir"},{"id":"etape-13","jour":"2027-01-06","minutes":15,"titre":"Se nourrir, grandir, se reproduire","notions":["besoins-et-vie-c2"],"etat":"a-consolider"},{"id":"etape-14","jour":"2027-01-09","minutes":15,"titre":"Les objets : matériaux, électricité et mouvement","notions":["objets-electriques-et-materiaux-c2"],"etat":"a-consolider"}]},"eleve-cm1-1":{"grade":"CM1","age":"6–10 ans","total":73,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-vocabulaire-quotidien-cm","titre":"Anglais : couleurs, nombres, famille et objets","matiere":"anglais","etat":"en-cours","score":81},{"id":"anglais-se-presenter-cm","titre":"Anglais : se présenter et saluer","matiere":"anglais","etat":"acquis","score":93},{"id":"arts-couleurs-cm","titre":"Arts plastiques : couleurs et matières","matiere":"arts-plastiques","etat":"acquis","score":93},{"id":"securite-et-prevention-cm","titre":"Sécurité, prévention et premiers secours","matiere":"emc","etat":"a-decouvrir","score":null},{"id":"eps-sante-et-echauffement-cm","titre":"EPS : échauffement, santé et effort","matiere":"eps","etat":"a-consolider","score":63},{"id":"ecrire-un-recit-cm","titre":"Écrire un récit","matiere":"francais","etat":"en-cours","score":76},{"id":"homophones-cm","titre":"Les homophones grammaticaux","matiere":"francais","etat":"acquis","score":94},{"id":"paysages-et-ressources-cm","titre":"Paysages de France et ressources","matiere":"geographie","etat":"acquis","score":92},{"id":"louis-ix-cm","titre":"Louis IX (Saint Louis) et le Moyen Âge chrétien","matiere":"histoire","etat":"a-decouvrir","score":null},{"id":"cercle-compas-cm","titre":"Le cercle et le compas","matiere":"mathematiques","etat":"a-consolider","score":57},{"id":"musique-notes-et-rythme-cm","titre":"Musique : notes, rythme et instruments","matiere":"musique","etat":"en-cours","score":82},{"id":"air-et-matiere-cm","titre":"L'air, un gaz qui occupe de la place","matiere":"physique-chimie","etat":"acquis","score":96},{"id":"energie-et-sources-cm","titre":"L'énergie et ses sources","matiere":"physique-chimie","etat":"a-decouvrir","score":null},{"id":"biodiversite-et-chaines-cm","titre":"Biodiversité et chaînes alimentaires","matiere":"svt","etat":"a-decouvrir","score":null},{"id":"materiaux-et-recyclage-cm","titre":"Matériaux, déchets et recyclage","matiere":"technologie","etat":"a-consolider","score":53}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":15,"titre":"Anglais : couleurs, nombres, famille et objets","notions":["anglais-vocabulaire-quotidien-cm"],"etat":"en-cours"},{"id":"etape-2","jour":"2026-12-11","minutes":15,"titre":"Anglais : se présenter et saluer","notions":["anglais-se-presenter-cm"],"etat":"acquis"},{"id":"etape-3","jour":"2026-12-13","minutes":15,"titre":"Arts plastiques : couleurs et matières","notions":["arts-couleurs-cm"],"etat":"acquis"},{"id":"etape-4","jour":"2026-12-16","minutes":15,"titre":"Sécurité, prévention et premiers secours","notions":["securite-et-prevention-cm"],"etat":"a-decouvrir"},{"id":"etape-5","jour":"2026-12-18","minutes":15,"titre":"EPS : échauffement, santé et effort","notions":["eps-sante-et-echauffement-cm"],"etat":"a-consolider"},{"id":"etape-6","jour":"2026-12-20","minutes":15,"titre":"Écrire un récit","notions":["ecrire-un-recit-cm"],"etat":"en-cours"},{"id":"etape-7","jour":"2026-12-22","minutes":15,"titre":"Les homophones grammaticaux","notions":["homophones-cm"],"etat":"acquis"},{"id":"etape-8","jour":"2026-12-24","minutes":15,"titre":"Paysages de France et ressources","notions":["paysages-et-ressources-cm"],"etat":"acquis"},{"id":"etape-9","jour":"2026-12-28","minutes":15,"titre":"Louis IX (Saint Louis) et le Moyen Âge chrétien","notions":["louis-ix-cm"],"etat":"a-decouvrir"},{"id":"etape-10","jour":"2026-12-30","minutes":15,"titre":"Le cercle et le compas","notions":["cercle-compas-cm"],"etat":"a-consolider"},{"id":"etape-11","jour":"2027-01-02","minutes":15,"titre":"Musique : notes, rythme et instruments","notions":["musique-notes-et-rythme-cm"],"etat":"en-cours"},{"id":"etape-12","jour":"2027-01-04","minutes":15,"titre":"L'air, un gaz qui occupe de la place","notions":["air-et-matiere-cm"],"etat":"acquis"},{"id":"etape-13","jour":"2027-01-06","minutes":15,"titre":"L'énergie et ses sources","notions":["energie-et-sources-cm"],"etat":"a-decouvrir"},{"id":"etape-14","jour":"2027-01-09","minutes":15,"titre":"Biodiversité et chaînes alimentaires","notions":["biodiversite-et-chaines-cm"],"etat":"a-decouvrir"},{"id":"etape-15","jour":"2027-01-12","minutes":15,"titre":"Matériaux, déchets et recyclage","notions":["materiaux-et-recyclage-cm"],"etat":"a-consolider"}]},"eleve-cm1-2":{"grade":"CM1","age":"6–10 ans","total":73,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-se-presenter-cm","titre":"Anglais : se présenter et saluer","matiere":"anglais","etat":"acquis","score":96},{"id":"arts-couleurs-cm","titre":"Arts plastiques : couleurs et matières","matiere":"arts-plastiques","etat":"a-decouvrir","score":null},{"id":"devise-republique-cm","titre":"La devise et les symboles de la République","matiere":"emc","etat":"a-consolider","score":71},{"id":"eps-sante-et-echauffement-cm","titre":"EPS : échauffement, santé et effort","matiere":"eps","etat":"en-cours","score":84},{"id":"vocabulaire-cm","titre":"Le vocabulaire : sens des mots, synonymes, contraires","matiere":"francais","etat":"acquis","score":92},{"id":"ecrire-un-recit-cm","titre":"Écrire un récit","matiere":"francais","etat":"a-decouvrir","score":null},{"id":"lire-une-carte-cm","titre":"Lire une carte et se repérer","matiere":"geographie","etat":"a-decouvrir","score":null},{"id":"francois-ier-cm","titre":"François Ier et la Renaissance","matiere":"histoire","etat":"a-consolider","score":66},{"id":"durees-et-horaires-cm","titre":"Durées et horaires","matiere":"mathematiques","etat":"en-cours","score":88},{"id":"nombres-decimaux-cm","titre":"Les nombres décimaux au CM","matiere":"mathematiques","etat":"acquis","score":90},{"id":"musique-notes-et-rythme-cm","titre":"Musique : notes, rythme et instruments","matiere":"musique","etat":"acquis","score":96},{"id":"air-et-matiere-cm","titre":"L'air, un gaz qui occupe de la place","matiere":"physique-chimie","etat":"a-decouvrir","score":null},{"id":"alimentation-digestion-cm","titre":"L'alimentation et la digestion","matiere":"svt","etat":"a-consolider","score":64},{"id":"biodiversite-et-chaines-cm","titre":"Biodiversité et chaînes alimentaires","matiere":"svt","etat":"en-cours","score":77},{"id":"materiaux-et-recyclage-cm","titre":"Matériaux, déchets et recyclage","matiere":"technologie","etat":"en-cours","score":80}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":15,"titre":"Anglais : se présenter et saluer","notions":["anglais-se-presenter-cm"],"etat":"acquis"},{"id":"etape-2","jour":"2026-12-11","minutes":15,"titre":"Arts plastiques : couleurs et matières","notions":["arts-couleurs-cm"],"etat":"a-decouvrir"},{"id":"etape-3","jour":"2026-12-13","minutes":15,"titre":"La devise et les symboles de la République","notions":["devise-republique-cm"],"etat":"a-consolider"},{"id":"etape-4","jour":"2026-12-16","minutes":15,"titre":"EPS : échauffement, santé et effort","notions":["eps-sante-et-echauffement-cm"],"etat":"en-cours"},{"id":"etape-5","jour":"2026-12-18","minutes":15,"titre":"Le vocabulaire : sens des mots, synonymes, contraires","notions":["vocabulaire-cm"],"etat":"acquis"},{"id":"etape-6","jour":"2026-12-20","minutes":15,"titre":"Écrire un récit","notions":["ecrire-un-recit-cm"],"etat":"a-decouvrir"},{"id":"etape-7","jour":"2026-12-22","minutes":15,"titre":"Lire une carte et se repérer","notions":["lire-une-carte-cm"],"etat":"a-decouvrir"},{"id":"etape-8","jour":"2026-12-24","minutes":15,"titre":"François Ier et la Renaissance","notions":["francois-ier-cm"],"etat":"a-consolider"},{"id":"etape-9","jour":"2026-12-28","minutes":15,"titre":"Durées et horaires","notions":["durees-et-horaires-cm"],"etat":"en-cours"},{"id":"etape-10","jour":"2026-12-30","minutes":15,"titre":"Les nombres décimaux au CM","notions":["nombres-decimaux-cm"],"etat":"acquis"},{"id":"etape-11","jour":"2027-01-02","minutes":15,"titre":"Musique : notes, rythme et instruments","notions":["musique-notes-et-rythme-cm"],"etat":"acquis"},{"id":"etape-12","jour":"2027-01-04","minutes":15,"titre":"L'air, un gaz qui occupe de la place","notions":["air-et-matiere-cm"],"etat":"a-decouvrir"},{"id":"etape-13","jour":"2027-01-06","minutes":15,"titre":"L'alimentation et la digestion","notions":["alimentation-digestion-cm"],"etat":"a-consolider"},{"id":"etape-14","jour":"2027-01-09","minutes":15,"titre":"Biodiversité et chaînes alimentaires","notions":["biodiversite-et-chaines-cm"],"etat":"en-cours"},{"id":"etape-15","jour":"2027-01-12","minutes":15,"titre":"Matériaux, déchets et recyclage","notions":["materiaux-et-recyclage-cm"],"etat":"en-cours"}]},"eleve-cm2-1":{"grade":"CM2","age":"6–10 ans","total":93,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-lieux-et-pays-cm","titre":"Anglais : lieux, pays et directions","matiere":"anglais","etat":"acquis","score":90},{"id":"arts-couleurs-cm","titre":"Arts plastiques : couleurs et matières","matiere":"arts-plastiques","etat":"a-decouvrir","score":null},{"id":"regles-et-justice-cm","titre":"Règles, lois et justice","matiere":"emc","etat":"a-consolider","score":72},{"id":"eps-sante-et-echauffement-cm","titre":"EPS : échauffement, santé et effort","matiere":"eps","etat":"en-cours","score":84},{"id":"eps-jeux-collectifs-et-athletisme-cm","titre":"EPS : jeux collectifs, athlétisme et natation","matiere":"eps","etat":"acquis","score":100},{"id":"fonctions-dans-la-phrase-cm","titre":"Les fonctions dans la phrase","matiere":"francais","etat":"acquis","score":95},{"id":"accords-cm","titre":"Les accords : sujet-verbe, groupe nominal, participe passé","matiere":"francais","etat":"a-decouvrir","score":null},{"id":"france-europe-monde-cm","titre":"La France, l'Europe et le monde","matiere":"geographie","etat":"a-decouvrir","score":null},{"id":"mieux-habiter-cm","titre":"Mieux habiter : ville durable et risques","matiere":"geographie","etat":"a-consolider","score":60},{"id":"guerres-mondiales-cm","titre":"Les deux guerres mondiales","matiere":"histoire","etat":"a-consolider","score":74},{"id":"france-europe-depuis-1945-cm","titre":"La France depuis 1945 et la construction européenne","matiere":"histoire","etat":"en-cours","score":76},{"id":"multiples-et-diviseurs-cm","titre":"Multiples, diviseurs et critères de divisibilité","matiere":"mathematiques","etat":"en-cours","score":82},{"id":"musique-notes-et-rythme-cm","titre":"Musique : notes, rythme et instruments","matiere":"musique","etat":"acquis","score":92},{"id":"melanges-et-solutions-cm","titre":"Mélanges, dissolution et séparation","matiere":"physique-chimie","etat":"a-decouvrir","score":null},{"id":"air-et-matiere-cm","titre":"L'air, un gaz qui occupe de la place","matiere":"physique-chimie","etat":"a-consolider","score":56},{"id":"terre-et-systeme-solaire-cm","titre":"La Terre, la Lune et le système solaire","matiere":"svt","etat":"a-consolider","score":61},{"id":"materiaux-et-recyclage-cm","titre":"Matériaux, déchets et recyclage","matiere":"technologie","etat":"en-cours","score":88}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":15,"titre":"Anglais : lieux, pays et directions","notions":["anglais-lieux-et-pays-cm"],"etat":"acquis"},{"id":"etape-2","jour":"2026-12-11","minutes":15,"titre":"Arts plastiques : couleurs et matières","notions":["arts-couleurs-cm"],"etat":"a-decouvrir"},{"id":"etape-3","jour":"2026-12-13","minutes":15,"titre":"Règles, lois et justice","notions":["regles-et-justice-cm"],"etat":"a-consolider"},{"id":"etape-4","jour":"2026-12-16","minutes":15,"titre":"EPS : échauffement, santé et effort","notions":["eps-sante-et-echauffement-cm"],"etat":"en-cours"},{"id":"etape-5","jour":"2026-12-18","minutes":15,"titre":"EPS : jeux collectifs, athlétisme et natation","notions":["eps-jeux-collectifs-et-athletisme-cm"],"etat":"acquis"},{"id":"etape-6","jour":"2026-12-20","minutes":15,"titre":"Les fonctions dans la phrase","notions":["fonctions-dans-la-phrase-cm"],"etat":"acquis"},{"id":"etape-7","jour":"2026-12-22","minutes":15,"titre":"Les accords : sujet-verbe, groupe nominal, participe passé","notions":["accords-cm"],"etat":"a-decouvrir"},{"id":"etape-8","jour":"2026-12-24","minutes":15,"titre":"La France, l'Europe et le monde","notions":["france-europe-monde-cm"],"etat":"a-decouvrir"},{"id":"etape-9","jour":"2026-12-28","minutes":15,"titre":"Mieux habiter : ville durable et risques","notions":["mieux-habiter-cm"],"etat":"a-consolider"},{"id":"etape-10","jour":"2026-12-30","minutes":15,"titre":"Les deux guerres mondiales","notions":["guerres-mondiales-cm"],"etat":"a-consolider"},{"id":"etape-11","jour":"2027-01-02","minutes":15,"titre":"La France depuis 1945 et la construction européenne","notions":["france-europe-depuis-1945-cm"],"etat":"en-cours"},{"id":"etape-12","jour":"2027-01-04","minutes":15,"titre":"Multiples, diviseurs et critères de divisibilité","notions":["multiples-et-diviseurs-cm"],"etat":"en-cours"},{"id":"etape-13","jour":"2027-01-06","minutes":15,"titre":"Musique : notes, rythme et instruments","notions":["musique-notes-et-rythme-cm"],"etat":"acquis"},{"id":"etape-14","jour":"2027-01-09","minutes":15,"titre":"Mélanges, dissolution et séparation","notions":["melanges-et-solutions-cm"],"etat":"a-decouvrir"},{"id":"etape-15","jour":"2027-01-12","minutes":15,"titre":"L'air, un gaz qui occupe de la place","notions":["air-et-matiere-cm"],"etat":"a-consolider"},{"id":"etape-16","jour":"2027-01-15","minutes":15,"titre":"La Terre, la Lune et le système solaire","notions":["terre-et-systeme-solaire-cm"],"etat":"a-consolider"},{"id":"etape-17","jour":"2027-01-17","minutes":15,"titre":"Matériaux, déchets et recyclage","notions":["materiaux-et-recyclage-cm"],"etat":"en-cours"}]},"eleve-cm2-2":{"grade":"CM2","age":"6–10 ans","total":93,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-gouts-et-actions-cm","titre":"Anglais : goûts, nourriture et actions du quotidien","matiere":"anglais","etat":"en-cours","score":87},{"id":"arts-formes-et-composition-cm","titre":"Arts plastiques : lignes, formes, perspective et artistes","matiere":"arts-plastiques","etat":"acquis","score":94},{"id":"securite-et-prevention-cm","titre":"Sécurité, prévention et premiers secours","matiere":"emc","etat":"a-decouvrir","score":null},{"id":"droits-de-l-enfant-cm","titre":"Les droits de l'enfant","matiere":"emc","etat":"a-consolider","score":68},{"id":"eps-jeux-collectifs-et-athletisme-cm","titre":"EPS : jeux collectifs, athlétisme et natation","matiere":"eps","etat":"a-consolider","score":66},{"id":"types-et-formes-de-phrases-cm","titre":"Types et formes de phrases","matiere":"francais","etat":"en-cours","score":80},{"id":"monde-en-villes-cm","titre":"La Terre : continents, océans et villes du monde","matiere":"geographie","etat":"acquis","score":97},{"id":"france-europe-depuis-1945-cm","titre":"La France depuis 1945 et la construction européenne","matiere":"histoire","etat":"a-decouvrir","score":null},{"id":"republique-ecole-cm","titre":"La République, l'école et les libertés","matiere":"histoire","etat":"a-consolider","score":64},{"id":"fractions-operations-cm","titre":"Fractions : décimales, sommes et comparaisons","matiere":"mathematiques","etat":"a-consolider","score":57},{"id":"moyenne-et-proportions-cm","titre":"Moyenne, pourcentages et comparaison de données","matiere":"mathematiques","etat":"en-cours","score":86},{"id":"musique-notes-et-rythme-cm","titre":"Musique : notes, rythme et instruments","matiere":"musique","etat":"en-cours","score":87},{"id":"lumiere-et-ombres-cm","titre":"Lumière, ombres et son","matiere":"physique-chimie","etat":"acquis","score":98},{"id":"classification-du-vivant-cm","titre":"Classer les êtres vivants","matiere":"svt","etat":"a-decouvrir","score":null},{"id":"objets-techniques-cm","titre":"Les objets techniques : besoin, fonction, matériaux","matiere":"technologie","etat":"a-consolider","score":52}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":15,"titre":"Anglais : goûts, nourriture et actions du quotidien","notions":["anglais-gouts-et-actions-cm"],"etat":"en-cours"},{"id":"etape-2","jour":"2026-12-11","minutes":15,"titre":"Arts plastiques : lignes, formes, perspective et artistes","notions":["arts-formes-et-composition-cm"],"etat":"acquis"},{"id":"etape-3","jour":"2026-12-13","minutes":15,"titre":"Sécurité, prévention et premiers secours","notions":["securite-et-prevention-cm"],"etat":"a-decouvrir"},{"id":"etape-4","jour":"2026-12-16","minutes":15,"titre":"Les droits de l'enfant","notions":["droits-de-l-enfant-cm"],"etat":"a-consolider"},{"id":"etape-5","jour":"2026-12-18","minutes":15,"titre":"EPS : jeux collectifs, athlétisme et natation","notions":["eps-jeux-collectifs-et-athletisme-cm"],"etat":"a-consolider"},{"id":"etape-6","jour":"2026-12-20","minutes":15,"titre":"Types et formes de phrases","notions":["types-et-formes-de-phrases-cm"],"etat":"en-cours"},{"id":"etape-7","jour":"2026-12-22","minutes":15,"titre":"La Terre : continents, océans et villes du monde","notions":["monde-en-villes-cm"],"etat":"acquis"},{"id":"etape-8","jour":"2026-12-24","minutes":15,"titre":"La France depuis 1945 et la construction européenne","notions":["france-europe-depuis-1945-cm"],"etat":"a-decouvrir"},{"id":"etape-9","jour":"2026-12-28","minutes":15,"titre":"La République, l'école et les libertés","notions":["republique-ecole-cm"],"etat":"a-consolider"},{"id":"etape-10","jour":"2026-12-30","minutes":15,"titre":"Fractions : décimales, sommes et comparaisons","notions":["fractions-operations-cm"],"etat":"a-consolider"},{"id":"etape-11","jour":"2027-01-02","minutes":15,"titre":"Moyenne, pourcentages et comparaison de données","notions":["moyenne-et-proportions-cm"],"etat":"en-cours"},{"id":"etape-12","jour":"2027-01-04","minutes":15,"titre":"Musique : notes, rythme et instruments","notions":["musique-notes-et-rythme-cm"],"etat":"en-cours"},{"id":"etape-13","jour":"2027-01-06","minutes":15,"titre":"Lumière, ombres et son","notions":["lumiere-et-ombres-cm"],"etat":"acquis"},{"id":"etape-14","jour":"2027-01-09","minutes":15,"titre":"Classer les êtres vivants","notions":["classification-du-vivant-cm"],"etat":"a-decouvrir"},{"id":"etape-15","jour":"2027-01-12","minutes":15,"titre":"Les objets techniques : besoin, fonction, matériaux","notions":["objets-techniques-cm"],"etat":"a-consolider"}]},"enfant-lina":{"grade":"5e","age":"11–14 ans","total":56,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-5e-c4","titre":"Anglais 5e : passé, comparaison et vie quotidienne","matiere":"anglais","etat":"en-cours","score":82},{"id":"arts-image-et-representation-c4","titre":"Arts plastiques : l'image, la représentation et les dispositifs","matiere":"arts-plastiques","etat":"acquis","score":93},{"id":"egalite","titre":"L'égalité","matiere":"emc","etat":"a-decouvrir","score":null},{"id":"fraternite","titre":"La fraternité","matiere":"emc","etat":"a-consolider","score":58},{"id":"eps-endurance-et-sante-c4","titre":"EPS : endurance, force et santé au collège","matiere":"eps","etat":"a-consolider","score":70},{"id":"ecrire-et-reecrire-c4","titre":"Écrire, argumenter et réécrire au collège","matiere":"francais","etat":"en-cours","score":88},{"id":"vocabulaire-et-orthographe-c4","titre":"Vocabulaire, orthographe et accords au collège","matiere":"francais","etat":"acquis","score":98},{"id":"changement-climatique","titre":"Le changement climatique","matiere":"geographie","etat":"acquis","score":98},{"id":"renaissance","titre":"La Renaissance","matiere":"histoire","etat":"a-decouvrir","score":null},{"id":"chretientes-et-islam-c4","titre":"Chrétientés et islam (VIe-XIIIe siècles)","matiere":"histoire","etat":"a-consolider","score":75},{"id":"algorithmique-et-scratch-c4","titre":"Algorithmique et programmation","matiere":"mathematiques","etat":"a-consolider","score":72},{"id":"musique-genres-et-formes-c4","titre":"Musique : genres, formes et écoute","matiere":"musique","etat":"en-cours","score":81},{"id":"etats-de-la-matiere","titre":"Les états de la matière","matiere":"physique-chimie","etat":"acquis","score":92},{"id":"ecosystemes-et-biodiversite","titre":"Écosystèmes et biodiversité","matiere":"svt","etat":"a-decouvrir","score":null},{"id":"energie-et-materiaux-c4","titre":"Énergie, matériaux et développement durable","matiere":"technologie","etat":"a-consolider","score":54}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":20,"titre":"Anglais 5e : passé, comparaison et vie quotidienne","notions":["anglais-5e-c4"],"etat":"en-cours"},{"id":"etape-2","jour":"2026-12-11","minutes":20,"titre":"Arts plastiques : l'image, la représentation et les dispositifs","notions":["arts-image-et-representation-c4"],"etat":"acquis"},{"id":"etape-3","jour":"2026-12-13","minutes":20,"titre":"L'égalité","notions":["egalite"],"etat":"a-decouvrir"},{"id":"etape-4","jour":"2026-12-16","minutes":20,"titre":"La fraternité","notions":["fraternite"],"etat":"a-consolider"},{"id":"etape-5","jour":"2026-12-18","minutes":20,"titre":"EPS : endurance, force et santé au collège","notions":["eps-endurance-et-sante-c4"],"etat":"a-consolider"},{"id":"etape-6","jour":"2026-12-20","minutes":20,"titre":"Écrire, argumenter et réécrire au collège","notions":["ecrire-et-reecrire-c4"],"etat":"en-cours"},{"id":"etape-7","jour":"2026-12-22","minutes":20,"titre":"Vocabulaire, orthographe et accords au collège","notions":["vocabulaire-et-orthographe-c4"],"etat":"acquis"},{"id":"etape-8","jour":"2026-12-24","minutes":20,"titre":"Le changement climatique","notions":["changement-climatique"],"etat":"acquis"},{"id":"etape-9","jour":"2026-12-28","minutes":20,"titre":"La Renaissance","notions":["renaissance"],"etat":"a-decouvrir"},{"id":"etape-10","jour":"2026-12-30","minutes":20,"titre":"Chrétientés et islam (VIe-XIIIe siècles)","notions":["chretientes-et-islam-c4"],"etat":"a-consolider"},{"id":"etape-11","jour":"2027-01-02","minutes":20,"titre":"Algorithmique et programmation","notions":["algorithmique-et-scratch-c4"],"etat":"a-consolider"},{"id":"etape-12","jour":"2027-01-04","minutes":20,"titre":"Musique : genres, formes et écoute","notions":["musique-genres-et-formes-c4"],"etat":"en-cours"},{"id":"etape-13","jour":"2027-01-06","minutes":20,"titre":"Les états de la matière","notions":["etats-de-la-matiere"],"etat":"acquis"},{"id":"etape-14","jour":"2027-01-09","minutes":20,"titre":"Écosystèmes et biodiversité","notions":["ecosystemes-et-biodiversite"],"etat":"a-decouvrir"},{"id":"etape-15","jour":"2027-01-12","minutes":20,"titre":"Énergie, matériaux et développement durable","notions":["energie-et-materiaux-c4"],"etat":"a-consolider"}]},"enfant-noe":{"grade":"4e","age":"11–14 ans","total":69,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-4e-c4","titre":"Anglais 4e : present perfect, futur et modaux","matiere":"anglais","etat":"en-cours","score":81},{"id":"arts-image-et-representation-c4","titre":"Arts plastiques : l'image, la représentation et les dispositifs","matiere":"arts-plastiques","etat":"acquis","score":93},{"id":"esprit-critique-et-medias-c4","titre":"Esprit critique, médias et information","matiere":"emc","etat":"a-decouvrir","score":null},{"id":"eps-endurance-et-sante-c4","titre":"EPS : endurance, force et santé au collège","matiere":"eps","etat":"a-consolider","score":62},{"id":"eps-sports-collectifs-et-arbitrage-c4","titre":"EPS : sports collectifs, tactique et arbitrage","matiere":"eps","etat":"en-cours","score":87},{"id":"grammaire-phrase-complexe","titre":"La phrase complexe","matiere":"francais","etat":"en-cours","score":81},{"id":"croquis-et-cartes-c4","titre":"Lire des cartes, réaliser un croquis","matiere":"geographie","etat":"acquis","score":100},{"id":"napoleon","titre":"Napoléon : du Consulat à l'Empire","matiere":"histoire","etat":"a-decouvrir","score":null},{"id":"puissances","titre":"Les puissances","matiere":"mathematiques","etat":"a-consolider","score":54},{"id":"musique-genres-et-formes-c4","titre":"Musique : genres, formes et écoute","matiere":"musique","etat":"en-cours","score":87},{"id":"atomes-et-molecules","titre":"Atomes, molécules et transformations chimiques","matiere":"physique-chimie","etat":"acquis","score":96},{"id":"meteo-et-climat-c4","titre":"Météorologie et climat","matiere":"svt","etat":"a-decouvrir","score":null},{"id":"conception-et-prototypage-c4","titre":"Technologie : concevoir, prototyper, tester","matiere":"technologie","etat":"a-consolider","score":67},{"id":"objets-connectes-et-programmation-c4","titre":"Objets connectés, capteurs et programmation","matiere":"technologie","etat":"en-cours","score":76}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":20,"titre":"Anglais 4e : present perfect, futur et modaux","notions":["anglais-4e-c4"],"etat":"en-cours"},{"id":"etape-2","jour":"2026-12-11","minutes":20,"titre":"Arts plastiques : l'image, la représentation et les dispositifs","notions":["arts-image-et-representation-c4"],"etat":"acquis"},{"id":"etape-3","jour":"2026-12-13","minutes":20,"titre":"Esprit critique, médias et information","notions":["esprit-critique-et-medias-c4"],"etat":"a-decouvrir"},{"id":"etape-4","jour":"2026-12-16","minutes":20,"titre":"EPS : endurance, force et santé au collège","notions":["eps-endurance-et-sante-c4"],"etat":"a-consolider"},{"id":"etape-5","jour":"2026-12-18","minutes":20,"titre":"EPS : sports collectifs, tactique et arbitrage","notions":["eps-sports-collectifs-et-arbitrage-c4"],"etat":"en-cours"},{"id":"etape-6","jour":"2026-12-20","minutes":20,"titre":"La phrase complexe","notions":["grammaire-phrase-complexe"],"etat":"en-cours"},{"id":"etape-7","jour":"2026-12-22","minutes":20,"titre":"Lire des cartes, réaliser un croquis","notions":["croquis-et-cartes-c4"],"etat":"acquis"},{"id":"etape-8","jour":"2026-12-24","minutes":20,"titre":"Napoléon : du Consulat à l'Empire","notions":["napoleon"],"etat":"a-decouvrir"},{"id":"etape-9","jour":"2026-12-28","minutes":20,"titre":"Les puissances","notions":["puissances"],"etat":"a-consolider"},{"id":"etape-10","jour":"2026-12-30","minutes":20,"titre":"Musique : genres, formes et écoute","notions":["musique-genres-et-formes-c4"],"etat":"en-cours"},{"id":"etape-11","jour":"2027-01-02","minutes":20,"titre":"Atomes, molécules et transformations chimiques","notions":["atomes-et-molecules"],"etat":"acquis"},{"id":"etape-12","jour":"2027-01-04","minutes":20,"titre":"Météorologie et climat","notions":["meteo-et-climat-c4"],"etat":"a-decouvrir"},{"id":"etape-13","jour":"2027-01-06","minutes":20,"titre":"Technologie : concevoir, prototyper, tester","notions":["conception-et-prototypage-c4"],"etat":"a-consolider"},{"id":"etape-14","jour":"2027-01-09","minutes":20,"titre":"Objets connectés, capteurs et programmation","notions":["objets-connectes-et-programmation-c4"],"etat":"en-cours"}]},"enfant":{"grade":"3e","age":"11–14 ans","total":62,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-3e-c4","titre":"Anglais 3e : conditionnel, passif et expression de l'opinion","matiere":"anglais","etat":"a-consolider","score":53},{"id":"arts-oeuvre-et-engagement-c4","titre":"Arts plastiques : art, société et engagement","matiere":"arts-plastiques","etat":"en-cours","score":77},{"id":"defense-et-paix-c4","titre":"Défense, paix et sécurité collective","matiere":"emc","etat":"acquis","score":97},{"id":"citoyennete","titre":"La citoyenneté","matiere":"emc","etat":"a-decouvrir","score":null},{"id":"eps-sports-collectifs-et-arbitrage-c4","titre":"EPS : sports collectifs, tactique et arbitrage","matiere":"eps","etat":"a-decouvrir","score":null},{"id":"theatre","titre":"Le théâtre","matiere":"francais","etat":"a-consolider","score":64},{"id":"espaces-productifs","titre":"Les espaces productifs","matiere":"geographie","etat":"en-cours","score":87},{"id":"decolonisation","titre":"La décolonisation","matiere":"histoire","etat":"acquis","score":99},{"id":"notion-de-fonction-c4","titre":"La notion de fonction","matiere":"mathematiques","etat":"a-decouvrir","score":null},{"id":"fonctions-affines","titre":"Les fonctions affines et linéaires","matiere":"mathematiques","etat":"a-consolider","score":69},{"id":"musique-creation-et-engagement-c4","titre":"Musique : création, engagement et culture","matiere":"musique","etat":"a-consolider","score":68},{"id":"energie","titre":"L'énergie et ses conversions","matiere":"physique-chimie","etat":"en-cours","score":86},{"id":"systeme-immunitaire","titre":"Le système immunitaire","matiere":"svt","etat":"acquis","score":91},{"id":"genetique-et-heredite","titre":"Génétique et hérédité","matiere":"svt","etat":"a-decouvrir","score":null},{"id":"energie-et-materiaux-c4","titre":"Énergie, matériaux et développement durable","matiere":"technologie","etat":"a-decouvrir","score":null}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":20,"titre":"Anglais 3e : conditionnel, passif et expression de l'opinion","notions":["anglais-3e-c4"],"etat":"a-consolider"},{"id":"etape-2","jour":"2026-12-11","minutes":20,"titre":"Arts plastiques : art, société et engagement","notions":["arts-oeuvre-et-engagement-c4"],"etat":"en-cours"},{"id":"etape-3","jour":"2026-12-13","minutes":20,"titre":"Défense, paix et sécurité collective","notions":["defense-et-paix-c4"],"etat":"acquis"},{"id":"etape-4","jour":"2026-12-16","minutes":20,"titre":"La citoyenneté","notions":["citoyennete"],"etat":"a-decouvrir"},{"id":"etape-5","jour":"2026-12-18","minutes":20,"titre":"EPS : sports collectifs, tactique et arbitrage","notions":["eps-sports-collectifs-et-arbitrage-c4"],"etat":"a-decouvrir"},{"id":"etape-6","jour":"2026-12-20","minutes":20,"titre":"Le théâtre","notions":["theatre"],"etat":"a-consolider"},{"id":"etape-7","jour":"2026-12-22","minutes":20,"titre":"Les espaces productifs","notions":["espaces-productifs"],"etat":"en-cours"},{"id":"etape-8","jour":"2026-12-24","minutes":20,"titre":"La décolonisation","notions":["decolonisation"],"etat":"acquis"},{"id":"etape-9","jour":"2026-12-28","minutes":20,"titre":"La notion de fonction","notions":["notion-de-fonction-c4"],"etat":"a-decouvrir"},{"id":"etape-10","jour":"2026-12-30","minutes":20,"titre":"Les fonctions affines et linéaires","notions":["fonctions-affines"],"etat":"a-consolider"},{"id":"etape-11","jour":"2027-01-02","minutes":20,"titre":"Musique : création, engagement et culture","notions":["musique-creation-et-engagement-c4"],"etat":"a-consolider"},{"id":"etape-12","jour":"2027-01-04","minutes":20,"titre":"L'énergie et ses conversions","notions":["energie"],"etat":"en-cours"},{"id":"etape-13","jour":"2027-01-06","minutes":20,"titre":"Le système immunitaire","notions":["systeme-immunitaire"],"etat":"acquis"},{"id":"etape-14","jour":"2027-01-09","minutes":20,"titre":"Génétique et hérédité","notions":["genetique-et-heredite"],"etat":"a-decouvrir"},{"id":"etape-15","jour":"2027-01-12","minutes":20,"titre":"Énergie, matériaux et développement durable","notions":["energie-et-materiaux-c4"],"etat":"a-decouvrir"}]},"eleve-seconde-1":{"grade":"seconde","age":"15–17 ans","total":50,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","ses","svt","technologie"],"notions":[{"id":"anglais-grammaire-et-temps-l","titre":"Anglais : temps, modaux et structures","matiere":"anglais","etat":"en-cours","score":80},{"id":"arts-plastiques-creation-et-engagement-l","titre":"Arts plastiques : création, œuvre et regard","matiere":"arts-plastiques","etat":"acquis","score":96},{"id":"emc-numerique-et-citoyennete-l","titre":"Citoyenneté et numérique : informations, données et responsabilité","matiere":"emc","etat":"a-decouvrir","score":null},{"id":"eps-sante-et-performance-l","titre":"EPS : santé, entraînement et projet de pratique","matiere":"eps","etat":"a-consolider","score":52},{"id":"roman-et-recit-l","titre":"Le roman et le récit du XVIIIe au XXIe siècle","matiere":"francais","etat":"en-cours","score":86},{"id":"societes-et-environnement-l","titre":"Sociétés et environnement : risques, ressources et développement durable","matiere":"geographie","etat":"acquis","score":90},{"id":"mediterranee-medievale-l","titre":"La Méditerranée médiévale : échanges et affrontements","matiere":"histoire","etat":"a-decouvrir","score":null},{"id":"algorithmique-python-l","titre":"Algorithmique et programmation en Python","matiere":"mathematiques","etat":"a-consolider","score":53},{"id":"musique-ecoute-creation-et-histoire-l","titre":"Musique : écoute, création et histoire des styles","matiere":"musique","etat":"en-cours","score":78},{"id":"tableau-periodique","titre":"L'atome et le tableau périodique","matiere":"physique-chimie","etat":"acquis","score":95},{"id":"ses-marches-et-prix-l","titre":"Marché, prix et défaillances","matiere":"ses","etat":"a-decouvrir","score":null},{"id":"microbiote-et-sante-l","titre":"Microbiote, santé et alimentation","matiere":"svt","etat":"a-consolider","score":66},{"id":"biodiversite-et-ecosystemes-l","titre":"Biodiversité et écosystèmes","matiere":"svt","etat":"en-cours","score":88},{"id":"snt-donnees-et-web-l","titre":"Web, données et réseaux sociaux","matiere":"technologie","etat":"en-cours","score":80},{"id":"snt-internet-et-reseaux-l","titre":"Internet, réseaux et protocoles","matiere":"technologie","etat":"acquis","score":93}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":20,"titre":"Anglais : temps, modaux et structures","notions":["anglais-grammaire-et-temps-l"],"etat":"en-cours"},{"id":"etape-2","jour":"2026-12-11","minutes":20,"titre":"Arts plastiques : création, œuvre et regard","notions":["arts-plastiques-creation-et-engagement-l"],"etat":"acquis"},{"id":"etape-3","jour":"2026-12-13","minutes":20,"titre":"Citoyenneté et numérique : informations, données et responsabilité","notions":["emc-numerique-et-citoyennete-l"],"etat":"a-decouvrir"},{"id":"etape-4","jour":"2026-12-16","minutes":20,"titre":"EPS : santé, entraînement et projet de pratique","notions":["eps-sante-et-performance-l"],"etat":"a-consolider"},{"id":"etape-5","jour":"2026-12-18","minutes":20,"titre":"Le roman et le récit du XVIIIe au XXIe siècle","notions":["roman-et-recit-l"],"etat":"en-cours"},{"id":"etape-6","jour":"2026-12-20","minutes":20,"titre":"Sociétés et environnement : risques, ressources et développement durable","notions":["societes-et-environnement-l"],"etat":"acquis"},{"id":"etape-7","jour":"2026-12-22","minutes":20,"titre":"La Méditerranée médiévale : échanges et affrontements","notions":["mediterranee-medievale-l"],"etat":"a-decouvrir"},{"id":"etape-8","jour":"2026-12-24","minutes":20,"titre":"Algorithmique et programmation en Python","notions":["algorithmique-python-l"],"etat":"a-consolider"},{"id":"etape-9","jour":"2026-12-28","minutes":20,"titre":"Musique : écoute, création et histoire des styles","notions":["musique-ecoute-creation-et-histoire-l"],"etat":"en-cours"},{"id":"etape-10","jour":"2026-12-30","minutes":20,"titre":"L'atome et le tableau périodique","notions":["tableau-periodique"],"etat":"acquis"},{"id":"etape-11","jour":"2027-01-02","minutes":20,"titre":"Marché, prix et défaillances","notions":["ses-marches-et-prix-l"],"etat":"a-decouvrir"},{"id":"etape-12","jour":"2027-01-04","minutes":20,"titre":"Microbiote, santé et alimentation","notions":["microbiote-et-sante-l"],"etat":"a-consolider"},{"id":"etape-13","jour":"2027-01-06","minutes":20,"titre":"Biodiversité et écosystèmes","notions":["biodiversite-et-ecosystemes-l"],"etat":"en-cours"},{"id":"etape-14","jour":"2027-01-09","minutes":20,"titre":"Web, données et réseaux sociaux","notions":["snt-donnees-et-web-l"],"etat":"en-cours"},{"id":"etape-15","jour":"2027-01-12","minutes":20,"titre":"Internet, réseaux et protocoles","notions":["snt-internet-et-reseaux-l"],"etat":"acquis"}]},"eleve-seconde-2":{"grade":"seconde","age":"15–17 ans","total":50,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","ses","svt","technologie"],"notions":[{"id":"anglais-grammaire-et-temps-l","titre":"Anglais : temps, modaux et structures","matiere":"anglais","etat":"acquis","score":100},{"id":"arts-plastiques-creation-et-engagement-l","titre":"Arts plastiques : création, œuvre et regard","matiere":"arts-plastiques","etat":"a-decouvrir","score":null},{"id":"emc-libertes-et-droits-l","titre":"Libertés fondamentales, droits et limites","matiere":"emc","etat":"a-consolider","score":54},{"id":"eps-sante-et-performance-l","titre":"EPS : santé, entraînement et projet de pratique","matiere":"eps","etat":"en-cours","score":86},{"id":"poesie-et-lyrisme-l","titre":"La poésie du Moyen Âge au XXIe siècle","matiere":"francais","etat":"acquis","score":96},{"id":"societes-et-environnement-l","titre":"Sociétés et environnement : risques, ressources et développement durable","matiere":"geographie","etat":"a-decouvrir","score":null},{"id":"antiquite-democratie-et-empire-l","titre":"Citoyenneté et empire dans l'Antiquité (Athènes, Rome)","matiere":"histoire","etat":"a-consolider","score":67},{"id":"droites-et-systemes","titre":"Droites et systèmes d'équations","matiere":"mathematiques","etat":"en-cours","score":81},{"id":"musique-ecoute-creation-et-histoire-l","titre":"Musique : écoute, création et histoire des styles","matiere":"musique","etat":"acquis","score":98},{"id":"quantite-de-matiere","titre":"La quantité de matière (la mole)","matiere":"physique-chimie","etat":"a-decouvrir","score":null},{"id":"ses-marches-et-prix-l","titre":"Marché, prix et défaillances","matiere":"ses","etat":"a-consolider","score":53},{"id":"metabolisme-et-enzymes","titre":"Métabolisme et enzymes","matiere":"svt","etat":"en-cours","score":76},{"id":"microbiote-et-sante-l","titre":"Microbiote, santé et alimentation","matiere":"svt","etat":"acquis","score":90},{"id":"snt-internet-et-reseaux-l","titre":"Internet, réseaux et protocoles","matiere":"technologie","etat":"acquis","score":96}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":20,"titre":"Anglais : temps, modaux et structures","notions":["anglais-grammaire-et-temps-l"],"etat":"acquis"},{"id":"etape-2","jour":"2026-12-11","minutes":20,"titre":"Arts plastiques : création, œuvre et regard","notions":["arts-plastiques-creation-et-engagement-l"],"etat":"a-decouvrir"},{"id":"etape-3","jour":"2026-12-13","minutes":20,"titre":"Libertés fondamentales, droits et limites","notions":["emc-libertes-et-droits-l"],"etat":"a-consolider"},{"id":"etape-4","jour":"2026-12-16","minutes":20,"titre":"EPS : santé, entraînement et projet de pratique","notions":["eps-sante-et-performance-l"],"etat":"en-cours"},{"id":"etape-5","jour":"2026-12-18","minutes":20,"titre":"La poésie du Moyen Âge au XXIe siècle","notions":["poesie-et-lyrisme-l"],"etat":"acquis"},{"id":"etape-6","jour":"2026-12-20","minutes":20,"titre":"Sociétés et environnement : risques, ressources et développement durable","notions":["societes-et-environnement-l"],"etat":"a-decouvrir"},{"id":"etape-7","jour":"2026-12-22","minutes":20,"titre":"Citoyenneté et empire dans l'Antiquité (Athènes, Rome)","notions":["antiquite-democratie-et-empire-l"],"etat":"a-consolider"},{"id":"etape-8","jour":"2026-12-24","minutes":20,"titre":"Droites et systèmes d'équations","notions":["droites-et-systemes"],"etat":"en-cours"},{"id":"etape-9","jour":"2026-12-28","minutes":20,"titre":"Musique : écoute, création et histoire des styles","notions":["musique-ecoute-creation-et-histoire-l"],"etat":"acquis"},{"id":"etape-10","jour":"2026-12-30","minutes":20,"titre":"La quantité de matière (la mole)","notions":["quantite-de-matiere"],"etat":"a-decouvrir"},{"id":"etape-11","jour":"2027-01-02","minutes":20,"titre":"Marché, prix et défaillances","notions":["ses-marches-et-prix-l"],"etat":"a-consolider"},{"id":"etape-12","jour":"2027-01-04","minutes":20,"titre":"Métabolisme et enzymes","notions":["metabolisme-et-enzymes"],"etat":"en-cours"},{"id":"etape-13","jour":"2027-01-06","minutes":20,"titre":"Microbiote, santé et alimentation","notions":["microbiote-et-sante-l"],"etat":"acquis"},{"id":"etape-14","jour":"2027-01-09","minutes":20,"titre":"Internet, réseaux et protocoles","notions":["snt-internet-et-reseaux-l"],"etat":"acquis"}]},"eleve-premiere-1":{"grade":"premiere","age":"15–17 ans","total":40,"matieres":["anglais","emc","francais","geographie","histoire","mathematiques","philosophie","physique-chimie","ses","svt","technologie"],"notions":[{"id":"anglais-expression-orale-et-ecrite-l","titre":"Anglais : s'exprimer, argumenter et écrire","matiere":"anglais","etat":"a-decouvrir","score":null},{"id":"emc-justice-et-securite-l","titre":"Justice, sécurité et état de droit","matiere":"emc","etat":"a-consolider","score":73},{"id":"litterature-didees","titre":"La littérature d'idées","matiere":"francais","etat":"en-cours","score":82},{"id":"oral-et-eaf-l","titre":"L'oral du baccalauréat de français : lecture et entretien","matiere":"francais","etat":"acquis","score":99},{"id":"france-et-europe-dans-la-mondialisation-l","titre":"La France et l'Europe dans la mondialisation","matiere":"geographie","etat":"acquis","score":93},{"id":"revolutions-et-nations-xix-l","titre":"Révolutions, nations et libertés au XIXe siècle","matiere":"histoire","etat":"a-decouvrir","score":null},{"id":"produit-scalaire","titre":"Le produit scalaire","matiere":"mathematiques","etat":"a-consolider","score":64},{"id":"hlp-humanites-litterature-et-philosophie-l","titre":"HLP : humanités, littérature et philosophie","matiere":"philosophie","etat":"en-cours","score":76},{"id":"soleil-et-energie-terrestre-l","titre":"Le Soleil, la Terre et le climat : bilan radiatif","matiere":"physique-chimie","etat":"acquis","score":89},{"id":"opinion-publique","titre":"L'opinion publique","matiere":"ses","etat":"a-decouvrir","score":null},{"id":"structure-de-la-terre","titre":"La structure interne de la Terre","matiere":"svt","etat":"a-consolider","score":62},{"id":"adn-et-division-cellulaire","titre":"L'ADN, sa réplication et la mitose","matiere":"svt","etat":"en-cours","score":77},{"id":"nsi-bases-de-donnees-et-systemes-l","titre":"NSI : bases de données, SQL et systèmes","matiere":"technologie","etat":"en-cours","score":77},{"id":"nsi-algorithmes-et-donnees-l","titre":"NSI : structures de données et algorithmes","matiere":"technologie","etat":"acquis","score":93}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":20,"titre":"Anglais : s'exprimer, argumenter et écrire","notions":["anglais-expression-orale-et-ecrite-l"],"etat":"a-decouvrir"},{"id":"etape-2","jour":"2026-12-11","minutes":20,"titre":"Justice, sécurité et état de droit","notions":["emc-justice-et-securite-l"],"etat":"a-consolider"},{"id":"etape-3","jour":"2026-12-13","minutes":20,"titre":"La littérature d'idées","notions":["litterature-didees"],"etat":"en-cours"},{"id":"etape-4","jour":"2026-12-16","minutes":20,"titre":"L'oral du baccalauréat de français : lecture et entretien","notions":["oral-et-eaf-l"],"etat":"acquis"},{"id":"etape-5","jour":"2026-12-18","minutes":20,"titre":"La France et l'Europe dans la mondialisation","notions":["france-et-europe-dans-la-mondialisation-l"],"etat":"acquis"},{"id":"etape-6","jour":"2026-12-20","minutes":20,"titre":"Révolutions, nations et libertés au XIXe siècle","notions":["revolutions-et-nations-xix-l"],"etat":"a-decouvrir"},{"id":"etape-7","jour":"2026-12-22","minutes":20,"titre":"Le produit scalaire","notions":["produit-scalaire"],"etat":"a-consolider"},{"id":"etape-8","jour":"2026-12-24","minutes":20,"titre":"HLP : humanités, littérature et philosophie","notions":["hlp-humanites-litterature-et-philosophie-l"],"etat":"en-cours"},{"id":"etape-9","jour":"2026-12-28","minutes":20,"titre":"Le Soleil, la Terre et le climat : bilan radiatif","notions":["soleil-et-energie-terrestre-l"],"etat":"acquis"},{"id":"etape-10","jour":"2026-12-30","minutes":20,"titre":"L'opinion publique","notions":["opinion-publique"],"etat":"a-decouvrir"},{"id":"etape-11","jour":"2027-01-02","minutes":20,"titre":"La structure interne de la Terre","notions":["structure-de-la-terre"],"etat":"a-consolider"},{"id":"etape-12","jour":"2027-01-04","minutes":20,"titre":"L'ADN, sa réplication et la mitose","notions":["adn-et-division-cellulaire"],"etat":"en-cours"},{"id":"etape-13","jour":"2027-01-06","minutes":20,"titre":"NSI : bases de données, SQL et systèmes","notions":["nsi-bases-de-donnees-et-systemes-l"],"etat":"en-cours"},{"id":"etape-14","jour":"2027-01-09","minutes":20,"titre":"NSI : structures de données et algorithmes","notions":["nsi-algorithmes-et-donnees-l"],"etat":"acquis"}]},"eleve-premiere-2":{"grade":"premiere","age":"15–17 ans","total":40,"matieres":["anglais","emc","francais","geographie","histoire","mathematiques","philosophie","physique-chimie","ses","svt","technologie"],"notions":[{"id":"anglais-expression-orale-et-ecrite-l","titre":"Anglais : s'exprimer, argumenter et écrire","matiere":"anglais","etat":"a-consolider","score":65},{"id":"emc-justice-et-securite-l","titre":"Justice, sécurité et état de droit","matiere":"emc","etat":"en-cours","score":87},{"id":"oral-et-eaf-l","titre":"L'oral du baccalauréat de français : lecture et entretien","matiere":"francais","etat":"acquis","score":98},{"id":"litterature-didees","titre":"La littérature d'idées","matiere":"francais","etat":"a-decouvrir","score":null},{"id":"france-et-europe-dans-la-mondialisation-l","titre":"La France et l'Europe dans la mondialisation","matiere":"geographie","etat":"a-decouvrir","score":null},{"id":"revolutions-et-nations-xix-l","titre":"Révolutions, nations et libertés au XIXe siècle","matiere":"histoire","etat":"a-consolider","score":67},{"id":"variables-aleatoires-l","titre":"Variables aléatoires : espérance, variance et écart type","matiere":"mathematiques","etat":"en-cours","score":76},{"id":"exponentielle","titre":"La fonction exponentielle","matiere":"mathematiques","etat":"acquis","score":96},{"id":"hlp-humanites-litterature-et-philosophie-l","titre":"HLP : humanités, littérature et philosophie","matiere":"philosophie","etat":"acquis","score":99},{"id":"oxydoreduction","titre":"L'oxydoréduction","matiere":"physique-chimie","etat":"a-decouvrir","score":null},{"id":"ses-structure-sociale-et-sociologie-l","titre":"Structure sociale, socialisation et inégalités","matiere":"ses","etat":"a-consolider","score":68},{"id":"adn-et-division-cellulaire","titre":"L'ADN, sa réplication et la mitose","matiere":"svt","etat":"en-cours","score":88},{"id":"si-conception-et-modelisation-l","titre":"Sciences de l'ingénieur : conception, performances et simulation","matiere":"technologie","etat":"acquis","score":93}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":20,"titre":"Anglais : s'exprimer, argumenter et écrire","notions":["anglais-expression-orale-et-ecrite-l"],"etat":"a-consolider"},{"id":"etape-2","jour":"2026-12-11","minutes":20,"titre":"Justice, sécurité et état de droit","notions":["emc-justice-et-securite-l"],"etat":"en-cours"},{"id":"etape-3","jour":"2026-12-13","minutes":20,"titre":"L'oral du baccalauréat de français : lecture et entretien","notions":["oral-et-eaf-l"],"etat":"acquis"},{"id":"etape-4","jour":"2026-12-16","minutes":20,"titre":"La littérature d'idées","notions":["litterature-didees"],"etat":"a-decouvrir"},{"id":"etape-5","jour":"2026-12-18","minutes":20,"titre":"La France et l'Europe dans la mondialisation","notions":["france-et-europe-dans-la-mondialisation-l"],"etat":"a-decouvrir"},{"id":"etape-6","jour":"2026-12-20","minutes":20,"titre":"Révolutions, nations et libertés au XIXe siècle","notions":["revolutions-et-nations-xix-l"],"etat":"a-consolider"},{"id":"etape-7","jour":"2026-12-22","minutes":20,"titre":"Variables aléatoires : espérance, variance et écart type","notions":["variables-aleatoires-l"],"etat":"en-cours"},{"id":"etape-8","jour":"2026-12-24","minutes":20,"titre":"La fonction exponentielle","notions":["exponentielle"],"etat":"acquis"},{"id":"etape-9","jour":"2026-12-28","minutes":20,"titre":"HLP : humanités, littérature et philosophie","notions":["hlp-humanites-litterature-et-philosophie-l"],"etat":"acquis"},{"id":"etape-10","jour":"2026-12-30","minutes":20,"titre":"L'oxydoréduction","notions":["oxydoreduction"],"etat":"a-decouvrir"},{"id":"etape-11","jour":"2027-01-02","minutes":20,"titre":"Structure sociale, socialisation et inégalités","notions":["ses-structure-sociale-et-sociologie-l"],"etat":"a-consolider"},{"id":"etape-12","jour":"2027-01-04","minutes":20,"titre":"L'ADN, sa réplication et la mitose","notions":["adn-et-division-cellulaire"],"etat":"en-cours"},{"id":"etape-13","jour":"2027-01-06","minutes":20,"titre":"Sciences de l'ingénieur : conception, performances et simulation","notions":["si-conception-et-modelisation-l"],"etat":"acquis"}]},"eleve-terminale-1":{"grade":"terminale","age":"15–17 ans","total":53,"matieres":["geographie","histoire","mathematiques","philosophie","physique-chimie","ses","svt"],"notions":[{"id":"dynamiques-regionales-et-developpement-l","titre":"Régions du monde : inégalités de développement et mutations","matiere":"geographie","etat":"en-cours","score":83},{"id":"guerre-froide-et-decolonisation-l","titre":"Guerre froide, décolonisation et nouveaux conflits","matiere":"histoire","etat":"acquis","score":92},{"id":"orthogonalite-et-espace-l","titre":"Géométrie dans l'espace : orthogonalité, droites et plans","matiere":"mathematiques","etat":"a-decouvrir","score":null},{"id":"integrales","titre":"Primitives et intégrales","matiere":"mathematiques","etat":"a-consolider","score":62},{"id":"nature","titre":"La nature","matiere":"philosophie","etat":"a-consolider","score":57},{"id":"radioactivite","titre":"La radioactivité","matiere":"physique-chimie","etat":"en-cours","score":84},{"id":"justice-sociale","titre":"La justice sociale","matiere":"ses","etat":"acquis","score":93},{"id":"domestication-et-selection-l","titre":"Domestication, sélection et agriculture","matiere":"svt","etat":"a-decouvrir","score":null}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":20,"titre":"Régions du monde : inégalités de développement et mutations","notions":["dynamiques-regionales-et-developpement-l"],"etat":"en-cours"},{"id":"etape-2","jour":"2026-12-11","minutes":20,"titre":"Guerre froide, décolonisation et nouveaux conflits","notions":["guerre-froide-et-decolonisation-l"],"etat":"acquis"},{"id":"etape-3","jour":"2026-12-13","minutes":20,"titre":"Géométrie dans l'espace : orthogonalité, droites et plans","notions":["orthogonalite-et-espace-l"],"etat":"a-decouvrir"},{"id":"etape-4","jour":"2026-12-16","minutes":20,"titre":"Primitives et intégrales","notions":["integrales"],"etat":"a-consolider"},{"id":"etape-5","jour":"2026-12-18","minutes":20,"titre":"La nature","notions":["nature"],"etat":"a-consolider"},{"id":"etape-6","jour":"2026-12-20","minutes":20,"titre":"La radioactivité","notions":["radioactivite"],"etat":"en-cours"},{"id":"etape-7","jour":"2026-12-22","minutes":20,"titre":"La justice sociale","notions":["justice-sociale"],"etat":"acquis"},{"id":"etape-8","jour":"2026-12-24","minutes":20,"titre":"Domestication, sélection et agriculture","notions":["domestication-et-selection-l"],"etat":"a-decouvrir"}]},"eleve-terminale-2":{"grade":"terminale","age":"15–17 ans","total":53,"matieres":["geographie","histoire","mathematiques","philosophie","physique-chimie","ses","svt"],"notions":[{"id":"espaces-et-puissances-mondiales-l","titre":"Espaces, puissances et conflits dans le monde","matiere":"geographie","etat":"acquis","score":89},{"id":"dynamiques-regionales-et-developpement-l","titre":"Régions du monde : inégalités de développement et mutations","matiere":"geographie","etat":"a-decouvrir","score":null},{"id":"guerre-froide-et-decolonisation-l","titre":"Guerre froide, décolonisation et nouveaux conflits","matiere":"histoire","etat":"a-decouvrir","score":null},{"id":"orthogonalite-et-espace-l","titre":"Géométrie dans l'espace : orthogonalité, droites et plans","matiere":"mathematiques","etat":"a-consolider","score":59},{"id":"temps","titre":"Le temps","matiere":"philosophie","etat":"en-cours","score":78},{"id":"lois-de-newton","titre":"Les lois de Newton","matiere":"physique-chimie","etat":"acquis","score":99},{"id":"justice-sociale","titre":"La justice sociale","matiere":"ses","etat":"a-decouvrir","score":null},{"id":"climat-et-effet-de-serre","titre":"Climat et effet de serre","matiere":"svt","etat":"a-consolider","score":58},{"id":"immunite-adaptative","titre":"L'immunité adaptative","matiere":"svt","etat":"en-cours","score":83}],"programme":[{"id":"etape-1","jour":"2026-12-09","minutes":20,"titre":"Espaces, puissances et conflits dans le monde","notions":["espaces-et-puissances-mondiales-l"],"etat":"acquis"},{"id":"etape-2","jour":"2026-12-11","minutes":20,"titre":"Régions du monde : inégalités de développement et mutations","notions":["dynamiques-regionales-et-developpement-l"],"etat":"a-decouvrir"},{"id":"etape-3","jour":"2026-12-13","minutes":20,"titre":"Guerre froide, décolonisation et nouveaux conflits","notions":["guerre-froide-et-decolonisation-l"],"etat":"a-decouvrir"},{"id":"etape-4","jour":"2026-12-16","minutes":20,"titre":"Géométrie dans l'espace : orthogonalité, droites et plans","notions":["orthogonalite-et-espace-l"],"etat":"a-consolider"},{"id":"etape-5","jour":"2026-12-18","minutes":20,"titre":"Le temps","notions":["temps"],"etat":"en-cours"},{"id":"etape-6","jour":"2026-12-20","minutes":20,"titre":"Les lois de Newton","notions":["lois-de-newton"],"etat":"acquis"},{"id":"etape-7","jour":"2026-12-22","minutes":20,"titre":"La justice sociale","notions":["justice-sociale"],"etat":"a-decouvrir"},{"id":"etape-8","jour":"2026-12-24","minutes":20,"titre":"Climat et effet de serre","notions":["climat-et-effet-de-serre"],"etat":"a-consolider"},{"id":"etape-9","jour":"2026-12-28","minutes":20,"titre":"L'immunité adaptative","notions":["immunite-adaptative"],"etat":"en-cours"}]}},"supportKeys":["eleve-ce2-1","eleve-cm1-2","eleve-cm2-1","eleve-cm2-2","eleve-seconde-1","eleve-premiere-1","eleve-terminale-2"]};
schoolScenarios.students["enfant-mix-famille"]={...schoolScenarios.students["enfant-lina"]};
schoolScenarios.students["eleve-mix-classe"]={...schoolScenarios.students["enfant-noe"]};
Object.assign(schoolScenarios.students,{"eleve-extension-6e-a-1":{"grade":"6e","age":"11–14 ans","total":63,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-routine-et-habiletes-6e","titre":"Anglais 6e : routine quotidienne, goûts et capacités","matiere":"anglais","etat":"en-cours","score":76},{"id":"arts-representation-et-espace-6e","titre":"Arts plastiques 6e : représenter l'espace, la matière et la couleur","matiere":"arts-plastiques","etat":"acquis","score":92},{"id":"engagement-et-solidarite-6e","titre":"S'engager : solidarité, délégués et vie du collège","matiere":"emc","etat":"a-decouvrir","score":null},{"id":"eps-endurance-et-sports-collectifs-6e","titre":"EPS 6e : endurance, santé et sports collectifs","matiere":"eps","etat":"a-consolider","score":62},{"id":"vocabulaire-et-etymologie-6e","titre":"Vocabulaire, étymologie et familles de mots en 6e","matiere":"francais","etat":"en-cours","score":88},{"id":"habiter-la-terre-6e","titre":"Habiter la Terre : répartition et inégalités","matiere":"geographie","etat":"acquis","score":96},{"id":"premieres-civilisations-6e","titre":"Mésopotamie et Égypte : les premiers États","matiere":"histoire","etat":"a-decouvrir","score":null},{"id":"proportionnalite","titre":"Proportionnalité et pourcentages","matiere":"mathematiques","etat":"a-consolider","score":53},{"id":"reperage-et-donnees-6e","titre":"Repérage, tableaux et graphiques en 6e","matiere":"mathematiques","etat":"en-cours","score":87},{"id":"musique-lire-et-chanter-6e","titre":"Musique 6e : rythme, mélodie et écoute","matiere":"musique","etat":"en-cours","score":81},{"id":"masse-et-volume-6e","titre":"Masse, volume et mélanges en 6e","matiere":"physique-chimie","etat":"acquis","score":97},{"id":"photosynthese","titre":"La photosynthèse et les besoins des plantes","matiere":"svt","etat":"a-decouvrir","score":null},{"id":"materiaux-et-environnement-6e","titre":"Matériaux, impact environnemental et recyclage en 6e","matiere":"technologie","etat":"a-consolider","score":56}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":20,"titre":"Anglais 6e : routine quotidienne, goûts et capacités","notions":["anglais-routine-et-habiletes-6e"],"etat":"en-cours"},{"id":"etape-2","jour":"2026-12-10","minutes":20,"titre":"Arts plastiques 6e : représenter l'espace, la matière et la couleur","notions":["arts-representation-et-espace-6e"],"etat":"acquis"},{"id":"etape-3","jour":"2026-12-13","minutes":20,"titre":"S'engager : solidarité, délégués et vie du collège","notions":["engagement-et-solidarite-6e"],"etat":"a-decouvrir"},{"id":"etape-4","jour":"2026-12-16","minutes":20,"titre":"EPS 6e : endurance, santé et sports collectifs","notions":["eps-endurance-et-sports-collectifs-6e"],"etat":"a-consolider"},{"id":"etape-5","jour":"2026-12-18","minutes":20,"titre":"Vocabulaire, étymologie et familles de mots en 6e","notions":["vocabulaire-et-etymologie-6e"],"etat":"en-cours"},{"id":"etape-6","jour":"2026-12-21","minutes":20,"titre":"Habiter la Terre : répartition et inégalités","notions":["habiter-la-terre-6e"],"etat":"acquis"},{"id":"etape-7","jour":"2026-12-24","minutes":20,"titre":"Mésopotamie et Égypte : les premiers États","notions":["premieres-civilisations-6e"],"etat":"a-decouvrir"},{"id":"etape-8","jour":"2026-12-26","minutes":20,"titre":"Proportionnalité et pourcentages","notions":["proportionnalite"],"etat":"a-consolider"},{"id":"etape-9","jour":"2026-12-29","minutes":20,"titre":"Repérage, tableaux et graphiques en 6e","notions":["reperage-et-donnees-6e"],"etat":"en-cours"},{"id":"etape-10","jour":"2027-01-01","minutes":20,"titre":"Musique 6e : rythme, mélodie et écoute","notions":["musique-lire-et-chanter-6e"],"etat":"en-cours"},{"id":"etape-11","jour":"2027-01-04","minutes":20,"titre":"Masse, volume et mélanges en 6e","notions":["masse-et-volume-6e"],"etat":"acquis"},{"id":"etape-12","jour":"2027-01-06","minutes":20,"titre":"La photosynthèse et les besoins des plantes","notions":["photosynthese"],"etat":"a-decouvrir"},{"id":"etape-13","jour":"2027-01-09","minutes":20,"titre":"Matériaux, impact environnemental et recyclage en 6e","notions":["materiaux-et-environnement-6e"],"etat":"a-consolider"}],"classe":"6e A","classeId":"d4bf2f33-8eb1-4770-aed0-14c0d76715bc"},"eleve-extension-6e-a-2":{"grade":"6e","age":"11–14 ans","total":63,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-se-presenter-6e","titre":"Anglais 6e : se présenter, famille et école","matiere":"anglais","etat":"en-cours","score":85},{"id":"arts-representation-et-espace-6e","titre":"Arts plastiques 6e : représenter l'espace, la matière et la couleur","matiere":"arts-plastiques","etat":"acquis","score":94},{"id":"droit-et-regle-6e","titre":"Le droit et la règle : lois, règlement, justice","matiere":"emc","etat":"a-decouvrir","score":null},{"id":"eps-endurance-et-sports-collectifs-6e","titre":"EPS 6e : endurance, santé et sports collectifs","matiere":"eps","etat":"a-consolider","score":69},{"id":"poesie-6e","titre":"Le monde poétique en 6e","matiere":"francais","etat":"en-cours","score":76},{"id":"habiter-le-littoral-6e","titre":"Habiter le littoral","matiere":"geographie","etat":"acquis","score":100},{"id":"antiquite","titre":"L'Antiquité : Grèce et Rome","matiere":"histoire","etat":"a-decouvrir","score":null},{"id":"volumes","titre":"Les volumes","matiere":"mathematiques","etat":"a-consolider","score":75},{"id":"musique-lire-et-chanter-6e","titre":"Musique 6e : rythme, mélodie et écoute","matiere":"musique","etat":"en-cours","score":84},{"id":"etats-matiere-et-melanges-6e","titre":"États de la matière, mélanges et masse en 6e","matiere":"physique-chimie","etat":"acquis","score":89},{"id":"ecosystemes-et-biodiversite","titre":"Écosystèmes et biodiversité","matiere":"svt","etat":"a-decouvrir","score":null},{"id":"programmation-et-robots-6e","titre":"Programmer un objet : capteurs, algorithmes et robots","matiere":"technologie","etat":"a-consolider","score":61},{"id":"objets-techniques-6e","titre":"Objets techniques, matériaux et programmation en 6e","matiere":"technologie","etat":"en-cours","score":85}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":20,"titre":"Anglais 6e : se présenter, famille et école","notions":["anglais-se-presenter-6e"],"etat":"en-cours"},{"id":"etape-2","jour":"2026-12-10","minutes":20,"titre":"Arts plastiques 6e : représenter l'espace, la matière et la couleur","notions":["arts-representation-et-espace-6e"],"etat":"acquis"},{"id":"etape-3","jour":"2026-12-13","minutes":20,"titre":"Le droit et la règle : lois, règlement, justice","notions":["droit-et-regle-6e"],"etat":"a-decouvrir"},{"id":"etape-4","jour":"2026-12-16","minutes":20,"titre":"EPS 6e : endurance, santé et sports collectifs","notions":["eps-endurance-et-sports-collectifs-6e"],"etat":"a-consolider"},{"id":"etape-5","jour":"2026-12-18","minutes":20,"titre":"Le monde poétique en 6e","notions":["poesie-6e"],"etat":"en-cours"},{"id":"etape-6","jour":"2026-12-21","minutes":20,"titre":"Habiter le littoral","notions":["habiter-le-littoral-6e"],"etat":"acquis"},{"id":"etape-7","jour":"2026-12-24","minutes":20,"titre":"L'Antiquité : Grèce et Rome","notions":["antiquite"],"etat":"a-decouvrir"},{"id":"etape-8","jour":"2026-12-26","minutes":20,"titre":"Les volumes","notions":["volumes"],"etat":"a-consolider"},{"id":"etape-9","jour":"2026-12-29","minutes":20,"titre":"Musique 6e : rythme, mélodie et écoute","notions":["musique-lire-et-chanter-6e"],"etat":"en-cours"},{"id":"etape-10","jour":"2027-01-01","minutes":20,"titre":"États de la matière, mélanges et masse en 6e","notions":["etats-matiere-et-melanges-6e"],"etat":"acquis"},{"id":"etape-11","jour":"2027-01-04","minutes":20,"titre":"Écosystèmes et biodiversité","notions":["ecosystemes-et-biodiversite"],"etat":"a-decouvrir"},{"id":"etape-12","jour":"2027-01-06","minutes":20,"titre":"Programmer un objet : capteurs, algorithmes et robots","notions":["programmation-et-robots-6e"],"etat":"a-consolider"},{"id":"etape-13","jour":"2027-01-09","minutes":20,"titre":"Objets techniques, matériaux et programmation en 6e","notions":["objets-techniques-6e"],"etat":"en-cours"}],"classe":"6e A","classeId":"d4bf2f33-8eb1-4770-aed0-14c0d76715bc"},"eleve-extension-5e-a-1":{"grade":"5e","age":"11–14 ans","total":56,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-5e-c4","titre":"Anglais 5e : passé, comparaison et vie quotidienne","matiere":"anglais","etat":"a-decouvrir","score":null},{"id":"arts-image-et-representation-c4","titre":"Arts plastiques : l'image, la représentation et les dispositifs","matiere":"arts-plastiques","etat":"a-consolider","score":53},{"id":"discrimination","titre":"La discrimination","matiere":"emc","etat":"en-cours","score":82},{"id":"fraternite","titre":"La fraternité","matiere":"emc","etat":"acquis","score":89},{"id":"eps-endurance-et-sante-c4","titre":"EPS : endurance, force et santé au collège","matiere":"eps","etat":"acquis","score":89},{"id":"figures-de-style","titre":"Les figures de style","matiere":"francais","etat":"a-decouvrir","score":null},{"id":"ressources","titre":"Les ressources et leur gestion","matiere":"geographie","etat":"a-consolider","score":69},{"id":"changement-climatique","titre":"Le changement climatique","matiere":"geographie","etat":"en-cours","score":82},{"id":"renaissance","titre":"La Renaissance","matiere":"histoire","etat":"en-cours","score":77},{"id":"arithmetique","titre":"Diviseurs, multiples et nombres premiers","matiere":"mathematiques","etat":"acquis","score":96},{"id":"musique-genres-et-formes-c4","titre":"Musique : genres, formes et écoute","matiere":"musique","etat":"a-decouvrir","score":null},{"id":"electricite","titre":"Circuits électriques et loi d'Ohm","matiere":"physique-chimie","etat":"a-consolider","score":63},{"id":"nutrition-et-digestion","titre":"Nutrition et digestion","matiere":"svt","etat":"en-cours","score":80},{"id":"energie-et-materiaux-c4","titre":"Énergie, matériaux et développement durable","matiere":"technologie","etat":"acquis","score":92}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":20,"titre":"Anglais 5e : passé, comparaison et vie quotidienne","notions":["anglais-5e-c4"],"etat":"a-decouvrir"},{"id":"etape-2","jour":"2026-12-10","minutes":20,"titre":"Arts plastiques : l'image, la représentation et les dispositifs","notions":["arts-image-et-representation-c4"],"etat":"a-consolider"},{"id":"etape-3","jour":"2026-12-13","minutes":20,"titre":"La discrimination","notions":["discrimination"],"etat":"en-cours"},{"id":"etape-4","jour":"2026-12-16","minutes":20,"titre":"La fraternité","notions":["fraternite"],"etat":"acquis"},{"id":"etape-5","jour":"2026-12-18","minutes":20,"titre":"EPS : endurance, force et santé au collège","notions":["eps-endurance-et-sante-c4"],"etat":"acquis"},{"id":"etape-6","jour":"2026-12-21","minutes":20,"titre":"Les figures de style","notions":["figures-de-style"],"etat":"a-decouvrir"},{"id":"etape-7","jour":"2026-12-24","minutes":20,"titre":"Les ressources et leur gestion","notions":["ressources"],"etat":"a-consolider"},{"id":"etape-8","jour":"2026-12-26","minutes":20,"titre":"Le changement climatique","notions":["changement-climatique"],"etat":"en-cours"},{"id":"etape-9","jour":"2026-12-29","minutes":20,"titre":"La Renaissance","notions":["renaissance"],"etat":"en-cours"},{"id":"etape-10","jour":"2027-01-01","minutes":20,"titre":"Diviseurs, multiples et nombres premiers","notions":["arithmetique"],"etat":"acquis"},{"id":"etape-11","jour":"2027-01-04","minutes":20,"titre":"Musique : genres, formes et écoute","notions":["musique-genres-et-formes-c4"],"etat":"a-decouvrir"},{"id":"etape-12","jour":"2027-01-06","minutes":20,"titre":"Circuits électriques et loi d'Ohm","notions":["electricite"],"etat":"a-consolider"},{"id":"etape-13","jour":"2027-01-09","minutes":20,"titre":"Nutrition et digestion","notions":["nutrition-et-digestion"],"etat":"en-cours"},{"id":"etape-14","jour":"2027-01-12","minutes":20,"titre":"Énergie, matériaux et développement durable","notions":["energie-et-materiaux-c4"],"etat":"acquis"}],"classe":"5e A","classeId":"a250653e-7db9-4348-ac2c-1750564bab00"},"eleve-extension-5e-b-1":{"grade":"5e","age":"11–14 ans","total":56,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-5e-c4","titre":"Anglais 5e : passé, comparaison et vie quotidienne","matiere":"anglais","etat":"a-consolider","score":63},{"id":"arts-image-et-representation-c4","titre":"Arts plastiques : l'image, la représentation et les dispositifs","matiere":"arts-plastiques","etat":"en-cours","score":87},{"id":"egalite","titre":"L'égalité","matiere":"emc","etat":"acquis","score":99},{"id":"fraternite","titre":"La fraternité","matiere":"emc","etat":"a-decouvrir","score":null},{"id":"eps-sports-collectifs-et-arbitrage-c4","titre":"EPS : sports collectifs, tactique et arbitrage","matiere":"eps","etat":"a-decouvrir","score":null},{"id":"conjugaison-temps","titre":"Les temps de la conjugaison","matiere":"francais","etat":"a-consolider","score":57},{"id":"theatre","titre":"Le théâtre","matiere":"francais","etat":"en-cours","score":82},{"id":"question-demographique-c4","titre":"La question démographique et l'inégal accès aux ressources","matiere":"geographie","etat":"en-cours","score":79},{"id":"feodalite-eglise-et-pouvoirs-c4","titre":"Seigneurs, paysans, Église et pouvoir royal","matiere":"histoire","etat":"acquis","score":96},{"id":"moyen-age","titre":"Le Moyen Âge","matiere":"histoire","etat":"a-decouvrir","score":null},{"id":"algorithmique-et-scratch-c4","titre":"Algorithmique et programmation","matiere":"mathematiques","etat":"a-decouvrir","score":null},{"id":"musique-genres-et-formes-c4","titre":"Musique : genres, formes et écoute","matiere":"musique","etat":"a-consolider","score":55},{"id":"electricite","titre":"Circuits électriques et loi d'Ohm","matiere":"physique-chimie","etat":"en-cours","score":88},{"id":"respiration-et-circulation","titre":"Respiration et circulation sanguine","matiere":"svt","etat":"acquis","score":95},{"id":"conception-et-prototypage-c4","titre":"Technologie : concevoir, prototyper, tester","matiere":"technologie","etat":"a-decouvrir","score":null}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":20,"titre":"Anglais 5e : passé, comparaison et vie quotidienne","notions":["anglais-5e-c4"],"etat":"a-consolider"},{"id":"etape-2","jour":"2026-12-10","minutes":20,"titre":"Arts plastiques : l'image, la représentation et les dispositifs","notions":["arts-image-et-representation-c4"],"etat":"en-cours"},{"id":"etape-3","jour":"2026-12-13","minutes":20,"titre":"L'égalité","notions":["egalite"],"etat":"acquis"},{"id":"etape-4","jour":"2026-12-16","minutes":20,"titre":"La fraternité","notions":["fraternite"],"etat":"a-decouvrir"},{"id":"etape-5","jour":"2026-12-18","minutes":20,"titre":"EPS : sports collectifs, tactique et arbitrage","notions":["eps-sports-collectifs-et-arbitrage-c4"],"etat":"a-decouvrir"},{"id":"etape-6","jour":"2026-12-21","minutes":20,"titre":"Les temps de la conjugaison","notions":["conjugaison-temps"],"etat":"a-consolider"},{"id":"etape-7","jour":"2026-12-24","minutes":20,"titre":"Le théâtre","notions":["theatre"],"etat":"en-cours"},{"id":"etape-8","jour":"2026-12-26","minutes":20,"titre":"La question démographique et l'inégal accès aux ressources","notions":["question-demographique-c4"],"etat":"en-cours"},{"id":"etape-9","jour":"2026-12-29","minutes":20,"titre":"Seigneurs, paysans, Église et pouvoir royal","notions":["feodalite-eglise-et-pouvoirs-c4"],"etat":"acquis"},{"id":"etape-10","jour":"2027-01-01","minutes":20,"titre":"Le Moyen Âge","notions":["moyen-age"],"etat":"a-decouvrir"},{"id":"etape-11","jour":"2027-01-04","minutes":20,"titre":"Algorithmique et programmation","notions":["algorithmique-et-scratch-c4"],"etat":"a-decouvrir"},{"id":"etape-12","jour":"2027-01-06","minutes":20,"titre":"Musique : genres, formes et écoute","notions":["musique-genres-et-formes-c4"],"etat":"a-consolider"},{"id":"etape-13","jour":"2027-01-09","minutes":20,"titre":"Circuits électriques et loi d'Ohm","notions":["electricite"],"etat":"en-cours"},{"id":"etape-14","jour":"2027-01-12","minutes":20,"titre":"Respiration et circulation sanguine","notions":["respiration-et-circulation"],"etat":"acquis"},{"id":"etape-15","jour":"2027-01-14","minutes":20,"titre":"Technologie : concevoir, prototyper, tester","notions":["conception-et-prototypage-c4"],"etat":"a-decouvrir"}],"classe":"5e B","classeId":"5544553d-f992-481a-a2e9-ffdc50becb15"},"eleve-extension-4e-b-1":{"grade":"4e","age":"11–14 ans","total":69,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-4e-c4","titre":"Anglais 4e : present perfect, futur et modaux","matiere":"anglais","etat":"a-consolider","score":71},{"id":"arts-image-et-representation-c4","titre":"Arts plastiques : l'image, la représentation et les dispositifs","matiere":"arts-plastiques","etat":"en-cours","score":85},{"id":"liberte","titre":"La liberté","matiere":"emc","etat":"acquis","score":90},{"id":"eps-endurance-et-sante-c4","titre":"EPS : endurance, force et santé au collège","matiere":"eps","etat":"a-decouvrir","score":null},{"id":"eps-sports-collectifs-et-arbitrage-c4","titre":"EPS : sports collectifs, tactique et arbitrage","matiere":"eps","etat":"a-consolider","score":75},{"id":"argumentation","titre":"L'argumentation","matiere":"francais","etat":"a-consolider","score":55},{"id":"mondialisation","titre":"La mondialisation","matiere":"geographie","etat":"en-cours","score":81},{"id":"revolution-francaise","titre":"La Révolution française","matiere":"histoire","etat":"acquis","score":94},{"id":"algorithmique-et-scratch-c4","titre":"Algorithmique et programmation","matiere":"mathematiques","etat":"a-decouvrir","score":null},{"id":"musique-genres-et-formes-c4","titre":"Musique : genres, formes et écoute","matiere":"musique","etat":"a-consolider","score":55},{"id":"electricite","titre":"Circuits électriques et loi d'Ohm","matiere":"physique-chimie","etat":"en-cours","score":80},{"id":"seismes-et-volcans","titre":"Séismes, volcans et tectonique des plaques","matiere":"svt","etat":"acquis","score":90},{"id":"reproduction-humaine","titre":"La reproduction humaine","matiere":"svt","etat":"a-decouvrir","score":null},{"id":"conception-et-prototypage-c4","titre":"Technologie : concevoir, prototyper, tester","matiere":"technologie","etat":"a-decouvrir","score":null}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":20,"titre":"Anglais 4e : present perfect, futur et modaux","notions":["anglais-4e-c4"],"etat":"a-consolider"},{"id":"etape-2","jour":"2026-12-10","minutes":20,"titre":"Arts plastiques : l'image, la représentation et les dispositifs","notions":["arts-image-et-representation-c4"],"etat":"en-cours"},{"id":"etape-3","jour":"2026-12-13","minutes":20,"titre":"La liberté","notions":["liberte"],"etat":"acquis"},{"id":"etape-4","jour":"2026-12-16","minutes":20,"titre":"EPS : endurance, force et santé au collège","notions":["eps-endurance-et-sante-c4"],"etat":"a-decouvrir"},{"id":"etape-5","jour":"2026-12-18","minutes":20,"titre":"EPS : sports collectifs, tactique et arbitrage","notions":["eps-sports-collectifs-et-arbitrage-c4"],"etat":"a-consolider"},{"id":"etape-6","jour":"2026-12-21","minutes":20,"titre":"L'argumentation","notions":["argumentation"],"etat":"a-consolider"},{"id":"etape-7","jour":"2026-12-24","minutes":20,"titre":"La mondialisation","notions":["mondialisation"],"etat":"en-cours"},{"id":"etape-8","jour":"2026-12-26","minutes":20,"titre":"La Révolution française","notions":["revolution-francaise"],"etat":"acquis"},{"id":"etape-9","jour":"2026-12-29","minutes":20,"titre":"Algorithmique et programmation","notions":["algorithmique-et-scratch-c4"],"etat":"a-decouvrir"},{"id":"etape-10","jour":"2027-01-01","minutes":20,"titre":"Musique : genres, formes et écoute","notions":["musique-genres-et-formes-c4"],"etat":"a-consolider"},{"id":"etape-11","jour":"2027-01-04","minutes":20,"titre":"Circuits électriques et loi d'Ohm","notions":["electricite"],"etat":"en-cours"},{"id":"etape-12","jour":"2027-01-06","minutes":20,"titre":"Séismes, volcans et tectonique des plaques","notions":["seismes-et-volcans"],"etat":"acquis"},{"id":"etape-13","jour":"2027-01-09","minutes":20,"titre":"La reproduction humaine","notions":["reproduction-humaine"],"etat":"a-decouvrir"},{"id":"etape-14","jour":"2027-01-12","minutes":20,"titre":"Technologie : concevoir, prototyper, tester","notions":["conception-et-prototypage-c4"],"etat":"a-decouvrir"}],"classe":"4e B","classeId":"f749a283-e537-46ef-a170-0ebd236af204"},"eleve-extension-4e-b-2":{"grade":"4e","age":"11–14 ans","total":69,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-4e-c4","titre":"Anglais 4e : present perfect, futur et modaux","matiere":"anglais","etat":"a-decouvrir","score":null},{"id":"arts-image-et-representation-c4","titre":"Arts plastiques : l'image, la représentation et les dispositifs","matiere":"arts-plastiques","etat":"a-consolider","score":57},{"id":"esprit-critique-et-medias-c4","titre":"Esprit critique, médias et information","matiere":"emc","etat":"en-cours","score":85},{"id":"eps-endurance-et-sante-c4","titre":"EPS : endurance, force et santé au collège","matiere":"eps","etat":"acquis","score":91},{"id":"vocabulaire-et-orthographe-c4","titre":"Vocabulaire, orthographe et accords au collège","matiere":"francais","etat":"a-decouvrir","score":null},{"id":"urbanisation","titre":"L'urbanisation","matiere":"geographie","etat":"a-consolider","score":71},{"id":"revolution-francaise","titre":"La Révolution française","matiere":"histoire","etat":"en-cours","score":80},{"id":"proportionnalite","titre":"Proportionnalité et pourcentages","matiere":"mathematiques","etat":"acquis","score":99},{"id":"musique-genres-et-formes-c4","titre":"Musique : genres, formes et écoute","matiere":"musique","etat":"a-decouvrir","score":null},{"id":"atomes-et-molecules","titre":"Atomes, molécules et transformations chimiques","matiere":"physique-chimie","etat":"a-consolider","score":58},{"id":"reproduction-humaine","titre":"La reproduction humaine","matiere":"svt","etat":"en-cours","score":87},{"id":"energie-et-materiaux-c4","titre":"Énergie, matériaux et développement durable","matiere":"technologie","etat":"acquis","score":94}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":20,"titre":"Anglais 4e : present perfect, futur et modaux","notions":["anglais-4e-c4"],"etat":"a-decouvrir"},{"id":"etape-2","jour":"2026-12-10","minutes":20,"titre":"Arts plastiques : l'image, la représentation et les dispositifs","notions":["arts-image-et-representation-c4"],"etat":"a-consolider"},{"id":"etape-3","jour":"2026-12-13","minutes":20,"titre":"Esprit critique, médias et information","notions":["esprit-critique-et-medias-c4"],"etat":"en-cours"},{"id":"etape-4","jour":"2026-12-16","minutes":20,"titre":"EPS : endurance, force et santé au collège","notions":["eps-endurance-et-sante-c4"],"etat":"acquis"},{"id":"etape-5","jour":"2026-12-18","minutes":20,"titre":"Vocabulaire, orthographe et accords au collège","notions":["vocabulaire-et-orthographe-c4"],"etat":"a-decouvrir"},{"id":"etape-6","jour":"2026-12-21","minutes":20,"titre":"L'urbanisation","notions":["urbanisation"],"etat":"a-consolider"},{"id":"etape-7","jour":"2026-12-24","minutes":20,"titre":"La Révolution française","notions":["revolution-francaise"],"etat":"en-cours"},{"id":"etape-8","jour":"2026-12-26","minutes":20,"titre":"Proportionnalité et pourcentages","notions":["proportionnalite"],"etat":"acquis"},{"id":"etape-9","jour":"2026-12-29","minutes":20,"titre":"Musique : genres, formes et écoute","notions":["musique-genres-et-formes-c4"],"etat":"a-decouvrir"},{"id":"etape-10","jour":"2027-01-01","minutes":20,"titre":"Atomes, molécules et transformations chimiques","notions":["atomes-et-molecules"],"etat":"a-consolider"},{"id":"etape-11","jour":"2027-01-04","minutes":20,"titre":"La reproduction humaine","notions":["reproduction-humaine"],"etat":"en-cours"},{"id":"etape-12","jour":"2027-01-06","minutes":20,"titre":"Énergie, matériaux et développement durable","notions":["energie-et-materiaux-c4"],"etat":"acquis"}],"classe":"4e B","classeId":"f749a283-e537-46ef-a170-0ebd236af204"},"eleve-extension-3e-a-1":{"grade":"3e","age":"11–14 ans","total":62,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","svt","technologie"],"notions":[{"id":"anglais-3e-c4","titre":"Anglais 3e : conditionnel, passif et expression de l'opinion","matiere":"anglais","etat":"a-decouvrir","score":null},{"id":"arts-oeuvre-et-engagement-c4","titre":"Arts plastiques : art, société et engagement","matiere":"arts-plastiques","etat":"a-consolider","score":52},{"id":"interet-general","titre":"L'intérêt général","matiere":"emc","etat":"en-cours","score":80},{"id":"eps-endurance-et-sante-c4","titre":"EPS : endurance, force et santé au collège","matiere":"eps","etat":"acquis","score":98},{"id":"roman","titre":"Le roman","matiere":"francais","etat":"a-decouvrir","score":null},{"id":"france-territoires","titre":"La France et ses territoires","matiere":"geographie","etat":"a-consolider","score":52},{"id":"construction-europeenne","titre":"La construction européenne","matiere":"histoire","etat":"en-cours","score":76},{"id":"racines-carrees-c4","titre":"Les racines carrées","matiere":"mathematiques","etat":"acquis","score":90},{"id":"volumes","titre":"Les volumes","matiere":"mathematiques","etat":"a-decouvrir","score":null},{"id":"musique-creation-et-engagement-c4","titre":"Musique : création, engagement et culture","matiere":"musique","etat":"a-decouvrir","score":null},{"id":"energie","titre":"L'énergie et ses conversions","matiere":"physique-chimie","etat":"a-consolider","score":52},{"id":"genetique-et-heredite","titre":"Génétique et hérédité","matiere":"svt","etat":"en-cours","score":78},{"id":"sante-et-prevention-c4","titre":"Santé : sommeil, addictions et prévention","matiere":"svt","etat":"acquis","score":97},{"id":"energie-et-materiaux-c4","titre":"Énergie, matériaux et développement durable","matiere":"technologie","etat":"acquis","score":91}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":20,"titre":"Anglais 3e : conditionnel, passif et expression de l'opinion","notions":["anglais-3e-c4"],"etat":"a-decouvrir"},{"id":"etape-2","jour":"2026-12-10","minutes":20,"titre":"Arts plastiques : art, société et engagement","notions":["arts-oeuvre-et-engagement-c4"],"etat":"a-consolider"},{"id":"etape-3","jour":"2026-12-13","minutes":20,"titre":"L'intérêt général","notions":["interet-general"],"etat":"en-cours"},{"id":"etape-4","jour":"2026-12-16","minutes":20,"titre":"EPS : endurance, force et santé au collège","notions":["eps-endurance-et-sante-c4"],"etat":"acquis"},{"id":"etape-5","jour":"2026-12-18","minutes":20,"titre":"Le roman","notions":["roman"],"etat":"a-decouvrir"},{"id":"etape-6","jour":"2026-12-21","minutes":20,"titre":"La France et ses territoires","notions":["france-territoires"],"etat":"a-consolider"},{"id":"etape-7","jour":"2026-12-24","minutes":20,"titre":"La construction européenne","notions":["construction-europeenne"],"etat":"en-cours"},{"id":"etape-8","jour":"2026-12-26","minutes":20,"titre":"Les racines carrées","notions":["racines-carrees-c4"],"etat":"acquis"},{"id":"etape-9","jour":"2026-12-29","minutes":20,"titre":"Les volumes","notions":["volumes"],"etat":"a-decouvrir"},{"id":"etape-10","jour":"2027-01-01","minutes":20,"titre":"Musique : création, engagement et culture","notions":["musique-creation-et-engagement-c4"],"etat":"a-decouvrir"},{"id":"etape-11","jour":"2027-01-04","minutes":20,"titre":"L'énergie et ses conversions","notions":["energie"],"etat":"a-consolider"},{"id":"etape-12","jour":"2027-01-06","minutes":20,"titre":"Génétique et hérédité","notions":["genetique-et-heredite"],"etat":"en-cours"},{"id":"etape-13","jour":"2027-01-09","minutes":20,"titre":"Santé : sommeil, addictions et prévention","notions":["sante-et-prevention-c4"],"etat":"acquis"},{"id":"etape-14","jour":"2027-01-12","minutes":20,"titre":"Énergie, matériaux et développement durable","notions":["energie-et-materiaux-c4"],"etat":"acquis"}],"classe":"3e A","classeId":"2c9060d2-8b10-42e5-bb8f-eae92cb72d6d"},"eleve-extension-seconde-a-1":{"grade":"seconde","age":"15–17 ans","total":50,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","ses","svt","technologie"],"notions":[{"id":"anglais-culture-et-civilisation-l","titre":"Anglais : cultures, sociétés et mondes anglophones","matiere":"anglais","etat":"a-consolider","score":59},{"id":"arts-plastiques-creation-et-engagement-l","titre":"Arts plastiques : création, œuvre et regard","matiere":"arts-plastiques","etat":"en-cours","score":77},{"id":"emc-libertes-et-droits-l","titre":"Libertés fondamentales, droits et limites","matiere":"emc","etat":"acquis","score":90},{"id":"emc-engagement-et-defense-l","titre":"Engagement, défense et solidarité","matiere":"emc","etat":"a-decouvrir","score":null},{"id":"eps-sante-et-performance-l","titre":"EPS : santé, entraînement et projet de pratique","matiere":"eps","etat":"a-decouvrir","score":null},{"id":"langue-et-style-l","titre":"Étude de la langue : syntaxe, énonciation et registres","matiere":"francais","etat":"a-consolider","score":73},{"id":"societes-et-environnement-l","titre":"Sociétés et environnement : risques, ressources et développement durable","matiere":"geographie","etat":"en-cours","score":76},{"id":"antiquite-democratie-et-empire-l","titre":"Citoyenneté et empire dans l'Antiquité (Athènes, Rome)","matiere":"histoire","etat":"acquis","score":100},{"id":"geometrie-repere-l","titre":"Géométrie repérée : distances, milieux et équations de droites","matiere":"mathematiques","etat":"a-decouvrir","score":null},{"id":"musique-ecoute-creation-et-histoire-l","titre":"Musique : écoute, création et histoire des styles","matiere":"musique","etat":"a-consolider","score":60},{"id":"structure-electronique-et-liaisons-l","titre":"Structure électronique, ions et liaisons covalentes","matiere":"physique-chimie","etat":"en-cours","score":85},{"id":"quantite-de-matiere","titre":"La quantité de matière (la mole)","matiere":"physique-chimie","etat":"acquis","score":94},{"id":"croissance-economique","titre":"La croissance économique","matiere":"ses","etat":"acquis","score":96},{"id":"agrosystemes-et-sols","titre":"Agrosystèmes et sols","matiere":"svt","etat":"a-decouvrir","score":null},{"id":"snt-internet-et-reseaux-l","titre":"Internet, réseaux et protocoles","matiere":"technologie","etat":"a-consolider","score":56}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":25,"titre":"Anglais : cultures, sociétés et mondes anglophones","notions":["anglais-culture-et-civilisation-l"],"etat":"a-consolider"},{"id":"etape-2","jour":"2026-12-10","minutes":25,"titre":"Arts plastiques : création, œuvre et regard","notions":["arts-plastiques-creation-et-engagement-l"],"etat":"en-cours"},{"id":"etape-3","jour":"2026-12-13","minutes":25,"titre":"Libertés fondamentales, droits et limites","notions":["emc-libertes-et-droits-l"],"etat":"acquis"},{"id":"etape-4","jour":"2026-12-16","minutes":25,"titre":"Engagement, défense et solidarité","notions":["emc-engagement-et-defense-l"],"etat":"a-decouvrir"},{"id":"etape-5","jour":"2026-12-18","minutes":25,"titre":"EPS : santé, entraînement et projet de pratique","notions":["eps-sante-et-performance-l"],"etat":"a-decouvrir"},{"id":"etape-6","jour":"2026-12-21","minutes":25,"titre":"Étude de la langue : syntaxe, énonciation et registres","notions":["langue-et-style-l"],"etat":"a-consolider"},{"id":"etape-7","jour":"2026-12-24","minutes":25,"titre":"Sociétés et environnement : risques, ressources et développement durable","notions":["societes-et-environnement-l"],"etat":"en-cours"},{"id":"etape-8","jour":"2026-12-26","minutes":25,"titre":"Citoyenneté et empire dans l'Antiquité (Athènes, Rome)","notions":["antiquite-democratie-et-empire-l"],"etat":"acquis"},{"id":"etape-9","jour":"2026-12-29","minutes":25,"titre":"Géométrie repérée : distances, milieux et équations de droites","notions":["geometrie-repere-l"],"etat":"a-decouvrir"},{"id":"etape-10","jour":"2027-01-01","minutes":25,"titre":"Musique : écoute, création et histoire des styles","notions":["musique-ecoute-creation-et-histoire-l"],"etat":"a-consolider"},{"id":"etape-11","jour":"2027-01-04","minutes":25,"titre":"Structure électronique, ions et liaisons covalentes","notions":["structure-electronique-et-liaisons-l"],"etat":"en-cours"},{"id":"etape-12","jour":"2027-01-06","minutes":25,"titre":"La quantité de matière (la mole)","notions":["quantite-de-matiere"],"etat":"acquis"},{"id":"etape-13","jour":"2027-01-09","minutes":25,"titre":"La croissance économique","notions":["croissance-economique"],"etat":"acquis"},{"id":"etape-14","jour":"2027-01-12","minutes":25,"titre":"Agrosystèmes et sols","notions":["agrosystemes-et-sols"],"etat":"a-decouvrir"},{"id":"etape-15","jour":"2027-01-14","minutes":25,"titre":"Internet, réseaux et protocoles","notions":["snt-internet-et-reseaux-l"],"etat":"a-consolider"}],"classe":"Seconde A","classeId":"0f59b9dd-590f-46cb-ab94-a23e4e66bb51"},"eleve-extension-seconde-a-2":{"grade":"seconde","age":"15–17 ans","total":50,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","ses","svt","technologie"],"notions":[{"id":"anglais-culture-et-civilisation-l","titre":"Anglais : cultures, sociétés et mondes anglophones","matiere":"anglais","etat":"acquis","score":91},{"id":"anglais-grammaire-et-temps-l","titre":"Anglais : temps, modaux et structures","matiere":"anglais","etat":"a-decouvrir","score":null},{"id":"arts-plastiques-creation-et-engagement-l","titre":"Arts plastiques : création, œuvre et regard","matiere":"arts-plastiques","etat":"a-decouvrir","score":null},{"id":"emc-numerique-et-citoyennete-l","titre":"Citoyenneté et numérique : informations, données et responsabilité","matiere":"emc","etat":"a-consolider","score":62},{"id":"emc-democratie-et-institutions-l","titre":"Démocratie, institutions et participation","matiere":"emc","etat":"en-cours","score":81},{"id":"eps-sante-et-performance-l","titre":"EPS : santé, entraînement et projet de pratique","matiere":"eps","etat":"en-cours","score":88},{"id":"poesie-et-lyrisme-l","titre":"La poésie du Moyen Âge au XXIe siècle","matiere":"francais","etat":"acquis","score":94},{"id":"territoires-urbains-et-ruraux-l","titre":"Territoires urbains et ruraux : villes, périphéries et réseaux","matiere":"geographie","etat":"a-decouvrir","score":null},{"id":"antiquite-democratie-et-empire-l","titre":"Citoyenneté et empire dans l'Antiquité (Athènes, Rome)","matiere":"histoire","etat":"a-consolider","score":75},{"id":"algorithmique-python-l","titre":"Algorithmique et programmation en Python","matiere":"mathematiques","etat":"en-cours","score":82},{"id":"fonctions-de-reference-et-transformations-l","titre":"Fonctions : transformations de courbes et variations","matiere":"mathematiques","etat":"acquis","score":90},{"id":"musique-ecoute-creation-et-histoire-l","titre":"Musique : écoute, création et histoire des styles","matiere":"musique","etat":"acquis","score":96},{"id":"structure-electronique-et-liaisons-l","titre":"Structure électronique, ions et liaisons covalentes","matiere":"physique-chimie","etat":"a-decouvrir","score":null},{"id":"tableau-periodique","titre":"L'atome et le tableau périodique","matiere":"physique-chimie","etat":"a-consolider","score":59},{"id":"inegalites","titre":"Les inégalités économiques et sociales","matiere":"ses","etat":"a-consolider","score":59},{"id":"metabolisme-et-enzymes","titre":"Métabolisme et enzymes","matiere":"svt","etat":"en-cours","score":81},{"id":"snt-internet-et-reseaux-l","titre":"Internet, réseaux et protocoles","matiere":"technologie","etat":"acquis","score":100},{"id":"snt-donnees-et-web-l","titre":"Web, données et réseaux sociaux","matiere":"technologie","etat":"a-decouvrir","score":null}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":25,"titre":"Anglais : cultures, sociétés et mondes anglophones","notions":["anglais-culture-et-civilisation-l"],"etat":"acquis"},{"id":"etape-2","jour":"2026-12-10","minutes":25,"titre":"Anglais : temps, modaux et structures","notions":["anglais-grammaire-et-temps-l"],"etat":"a-decouvrir"},{"id":"etape-3","jour":"2026-12-13","minutes":25,"titre":"Arts plastiques : création, œuvre et regard","notions":["arts-plastiques-creation-et-engagement-l"],"etat":"a-decouvrir"},{"id":"etape-4","jour":"2026-12-16","minutes":25,"titre":"Citoyenneté et numérique : informations, données et responsabilité","notions":["emc-numerique-et-citoyennete-l"],"etat":"a-consolider"},{"id":"etape-5","jour":"2026-12-18","minutes":25,"titre":"Démocratie, institutions et participation","notions":["emc-democratie-et-institutions-l"],"etat":"en-cours"},{"id":"etape-6","jour":"2026-12-21","minutes":25,"titre":"EPS : santé, entraînement et projet de pratique","notions":["eps-sante-et-performance-l"],"etat":"en-cours"},{"id":"etape-7","jour":"2026-12-24","minutes":25,"titre":"La poésie du Moyen Âge au XXIe siècle","notions":["poesie-et-lyrisme-l"],"etat":"acquis"},{"id":"etape-8","jour":"2026-12-26","minutes":25,"titre":"Territoires urbains et ruraux : villes, périphéries et réseaux","notions":["territoires-urbains-et-ruraux-l"],"etat":"a-decouvrir"},{"id":"etape-9","jour":"2026-12-29","minutes":25,"titre":"Citoyenneté et empire dans l'Antiquité (Athènes, Rome)","notions":["antiquite-democratie-et-empire-l"],"etat":"a-consolider"},{"id":"etape-10","jour":"2027-01-01","minutes":25,"titre":"Algorithmique et programmation en Python","notions":["algorithmique-python-l"],"etat":"en-cours"},{"id":"etape-11","jour":"2027-01-04","minutes":25,"titre":"Fonctions : transformations de courbes et variations","notions":["fonctions-de-reference-et-transformations-l"],"etat":"acquis"},{"id":"etape-12","jour":"2027-01-06","minutes":25,"titre":"Musique : écoute, création et histoire des styles","notions":["musique-ecoute-creation-et-histoire-l"],"etat":"acquis"},{"id":"etape-13","jour":"2027-01-09","minutes":25,"titre":"Structure électronique, ions et liaisons covalentes","notions":["structure-electronique-et-liaisons-l"],"etat":"a-decouvrir"},{"id":"etape-14","jour":"2027-01-12","minutes":25,"titre":"L'atome et le tableau périodique","notions":["tableau-periodique"],"etat":"a-consolider"},{"id":"etape-15","jour":"2027-01-14","minutes":25,"titre":"Les inégalités économiques et sociales","notions":["inegalites"],"etat":"a-consolider"},{"id":"etape-16","jour":"2027-01-17","minutes":25,"titre":"Métabolisme et enzymes","notions":["metabolisme-et-enzymes"],"etat":"en-cours"},{"id":"etape-17","jour":"2027-01-20","minutes":25,"titre":"Internet, réseaux et protocoles","notions":["snt-internet-et-reseaux-l"],"etat":"acquis"},{"id":"etape-18","jour":"2027-01-22","minutes":25,"titre":"Web, données et réseaux sociaux","notions":["snt-donnees-et-web-l"],"etat":"a-decouvrir"}],"classe":"Seconde A","classeId":"0f59b9dd-590f-46cb-ab94-a23e4e66bb51"},"eleve-extension-seconde-a-3":{"grade":"seconde","age":"15–17 ans","total":50,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","ses","svt","technologie"],"notions":[{"id":"anglais-culture-et-civilisation-l","titre":"Anglais : cultures, sociétés et mondes anglophones","matiere":"anglais","etat":"a-consolider","score":52},{"id":"anglais-grammaire-et-temps-l","titre":"Anglais : temps, modaux et structures","matiere":"anglais","etat":"en-cours","score":76},{"id":"arts-plastiques-creation-et-engagement-l","titre":"Arts plastiques : création, œuvre et regard","matiere":"arts-plastiques","etat":"en-cours","score":82},{"id":"emc-democratie-et-institutions-l","titre":"Démocratie, institutions et participation","matiere":"emc","etat":"acquis","score":94},{"id":"emc-engagement-et-defense-l","titre":"Engagement, défense et solidarité","matiere":"emc","etat":"a-decouvrir","score":null},{"id":"eps-sante-et-performance-l","titre":"EPS : santé, entraînement et projet de pratique","matiere":"eps","etat":"a-decouvrir","score":null},{"id":"roman-et-recit-l","titre":"Le roman et le récit du XVIIIe au XXIe siècle","matiere":"francais","etat":"a-consolider","score":64},{"id":"societes-et-environnement-l","titre":"Sociétés et environnement : risques, ressources et développement durable","matiere":"geographie","etat":"en-cours","score":80},{"id":"antiquite-democratie-et-empire-l","titre":"Citoyenneté et empire dans l'Antiquité (Athènes, Rome)","matiere":"histoire","etat":"acquis","score":97},{"id":"ensembles-et-logique-l","titre":"Ensembles, intervalles et raisonnement logique","matiere":"mathematiques","etat":"a-decouvrir","score":null},{"id":"musique-ecoute-creation-et-histoire-l","titre":"Musique : écoute, création et histoire des styles","matiere":"musique","etat":"a-consolider","score":70},{"id":"refraction-et-lentilles","titre":"Réfraction et lentilles","matiere":"physique-chimie","etat":"en-cours","score":78},{"id":"marche-concurrentiel","titre":"Le marché concurrentiel","matiere":"ses","etat":"acquis","score":91},{"id":"agrosystemes-et-sols","titre":"Agrosystèmes et sols","matiere":"svt","etat":"a-decouvrir","score":null},{"id":"snt-donnees-et-web-l","titre":"Web, données et réseaux sociaux","matiere":"technologie","etat":"a-consolider","score":55},{"id":"snt-internet-et-reseaux-l","titre":"Internet, réseaux et protocoles","matiere":"technologie","etat":"en-cours","score":84}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":25,"titre":"Anglais : cultures, sociétés et mondes anglophones","notions":["anglais-culture-et-civilisation-l"],"etat":"a-consolider"},{"id":"etape-2","jour":"2026-12-10","minutes":25,"titre":"Anglais : temps, modaux et structures","notions":["anglais-grammaire-et-temps-l"],"etat":"en-cours"},{"id":"etape-3","jour":"2026-12-13","minutes":25,"titre":"Arts plastiques : création, œuvre et regard","notions":["arts-plastiques-creation-et-engagement-l"],"etat":"en-cours"},{"id":"etape-4","jour":"2026-12-16","minutes":25,"titre":"Démocratie, institutions et participation","notions":["emc-democratie-et-institutions-l"],"etat":"acquis"},{"id":"etape-5","jour":"2026-12-18","minutes":25,"titre":"Engagement, défense et solidarité","notions":["emc-engagement-et-defense-l"],"etat":"a-decouvrir"},{"id":"etape-6","jour":"2026-12-21","minutes":25,"titre":"EPS : santé, entraînement et projet de pratique","notions":["eps-sante-et-performance-l"],"etat":"a-decouvrir"},{"id":"etape-7","jour":"2026-12-24","minutes":25,"titre":"Le roman et le récit du XVIIIe au XXIe siècle","notions":["roman-et-recit-l"],"etat":"a-consolider"},{"id":"etape-8","jour":"2026-12-26","minutes":25,"titre":"Sociétés et environnement : risques, ressources et développement durable","notions":["societes-et-environnement-l"],"etat":"en-cours"},{"id":"etape-9","jour":"2026-12-29","minutes":25,"titre":"Citoyenneté et empire dans l'Antiquité (Athènes, Rome)","notions":["antiquite-democratie-et-empire-l"],"etat":"acquis"},{"id":"etape-10","jour":"2027-01-01","minutes":25,"titre":"Ensembles, intervalles et raisonnement logique","notions":["ensembles-et-logique-l"],"etat":"a-decouvrir"},{"id":"etape-11","jour":"2027-01-04","minutes":25,"titre":"Musique : écoute, création et histoire des styles","notions":["musique-ecoute-creation-et-histoire-l"],"etat":"a-consolider"},{"id":"etape-12","jour":"2027-01-06","minutes":25,"titre":"Réfraction et lentilles","notions":["refraction-et-lentilles"],"etat":"en-cours"},{"id":"etape-13","jour":"2027-01-09","minutes":25,"titre":"Le marché concurrentiel","notions":["marche-concurrentiel"],"etat":"acquis"},{"id":"etape-14","jour":"2027-01-12","minutes":25,"titre":"Agrosystèmes et sols","notions":["agrosystemes-et-sols"],"etat":"a-decouvrir"},{"id":"etape-15","jour":"2027-01-14","minutes":25,"titre":"Web, données et réseaux sociaux","notions":["snt-donnees-et-web-l"],"etat":"a-consolider"},{"id":"etape-16","jour":"2027-01-17","minutes":25,"titre":"Internet, réseaux et protocoles","notions":["snt-internet-et-reseaux-l"],"etat":"en-cours"}],"classe":"Seconde A","classeId":"0f59b9dd-590f-46cb-ab94-a23e4e66bb51"},"eleve-extension-seconde-b-1":{"grade":"seconde","age":"15–17 ans","total":50,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","ses","svt","technologie"],"notions":[{"id":"anglais-culture-et-civilisation-l","titre":"Anglais : cultures, sociétés et mondes anglophones","matiere":"anglais","etat":"a-decouvrir","score":null},{"id":"anglais-grammaire-et-temps-l","titre":"Anglais : temps, modaux et structures","matiere":"anglais","etat":"a-consolider","score":57},{"id":"arts-plastiques-creation-et-engagement-l","titre":"Arts plastiques : création, œuvre et regard","matiere":"arts-plastiques","etat":"a-consolider","score":63},{"id":"emc-libertes-et-droits-l","titre":"Libertés fondamentales, droits et limites","matiere":"emc","etat":"en-cours","score":78},{"id":"eps-sante-et-performance-l","titre":"EPS : santé, entraînement et projet de pratique","matiere":"eps","etat":"acquis","score":96},{"id":"theatre-et-representation-l","titre":"Le théâtre : tragédie, comédie et mise en scène","matiere":"francais","etat":"a-decouvrir","score":null},{"id":"societes-et-environnement-l","titre":"Sociétés et environnement : risques, ressources et développement durable","matiere":"geographie","etat":"a-consolider","score":68},{"id":"mediterranee-medievale-l","titre":"La Méditerranée médiévale : échanges et affrontements","matiere":"histoire","etat":"en-cours","score":86},{"id":"fonctions-de-reference-et-transformations-l","titre":"Fonctions : transformations de courbes et variations","matiere":"mathematiques","etat":"acquis","score":89},{"id":"musique-ecoute-creation-et-histoire-l","titre":"Musique : écoute, création et histoire des styles","matiere":"musique","etat":"a-decouvrir","score":null},{"id":"lois-de-l-electricite-l","titre":"Circuits électriques : loi d'Ohm, puissance et énergie","matiere":"physique-chimie","etat":"a-consolider","score":54},{"id":"inegalites","titre":"Les inégalités économiques et sociales","matiere":"ses","etat":"en-cours","score":82},{"id":"biodiversite-et-ecosystemes-l","titre":"Biodiversité et écosystèmes","matiere":"svt","etat":"acquis","score":100},{"id":"metabolisme-et-enzymes","titre":"Métabolisme et enzymes","matiere":"svt","etat":"a-decouvrir","score":null},{"id":"snt-internet-et-reseaux-l","titre":"Internet, réseaux et protocoles","matiere":"technologie","etat":"a-decouvrir","score":null}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":25,"titre":"Anglais : cultures, sociétés et mondes anglophones","notions":["anglais-culture-et-civilisation-l"],"etat":"a-decouvrir"},{"id":"etape-2","jour":"2026-12-10","minutes":25,"titre":"Anglais : temps, modaux et structures","notions":["anglais-grammaire-et-temps-l"],"etat":"a-consolider"},{"id":"etape-3","jour":"2026-12-13","minutes":25,"titre":"Arts plastiques : création, œuvre et regard","notions":["arts-plastiques-creation-et-engagement-l"],"etat":"a-consolider"},{"id":"etape-4","jour":"2026-12-16","minutes":25,"titre":"Libertés fondamentales, droits et limites","notions":["emc-libertes-et-droits-l"],"etat":"en-cours"},{"id":"etape-5","jour":"2026-12-18","minutes":25,"titre":"EPS : santé, entraînement et projet de pratique","notions":["eps-sante-et-performance-l"],"etat":"acquis"},{"id":"etape-6","jour":"2026-12-21","minutes":25,"titre":"Le théâtre : tragédie, comédie et mise en scène","notions":["theatre-et-representation-l"],"etat":"a-decouvrir"},{"id":"etape-7","jour":"2026-12-24","minutes":25,"titre":"Sociétés et environnement : risques, ressources et développement durable","notions":["societes-et-environnement-l"],"etat":"a-consolider"},{"id":"etape-8","jour":"2026-12-26","minutes":25,"titre":"La Méditerranée médiévale : échanges et affrontements","notions":["mediterranee-medievale-l"],"etat":"en-cours"},{"id":"etape-9","jour":"2026-12-29","minutes":25,"titre":"Fonctions : transformations de courbes et variations","notions":["fonctions-de-reference-et-transformations-l"],"etat":"acquis"},{"id":"etape-10","jour":"2027-01-01","minutes":25,"titre":"Musique : écoute, création et histoire des styles","notions":["musique-ecoute-creation-et-histoire-l"],"etat":"a-decouvrir"},{"id":"etape-11","jour":"2027-01-04","minutes":25,"titre":"Circuits électriques : loi d'Ohm, puissance et énergie","notions":["lois-de-l-electricite-l"],"etat":"a-consolider"},{"id":"etape-12","jour":"2027-01-06","minutes":25,"titre":"Les inégalités économiques et sociales","notions":["inegalites"],"etat":"en-cours"},{"id":"etape-13","jour":"2027-01-09","minutes":25,"titre":"Biodiversité et écosystèmes","notions":["biodiversite-et-ecosystemes-l"],"etat":"acquis"},{"id":"etape-14","jour":"2027-01-12","minutes":25,"titre":"Métabolisme et enzymes","notions":["metabolisme-et-enzymes"],"etat":"a-decouvrir"},{"id":"etape-15","jour":"2027-01-14","minutes":25,"titre":"Internet, réseaux et protocoles","notions":["snt-internet-et-reseaux-l"],"etat":"a-decouvrir"}],"classe":"Seconde B","classeId":"606045e5-44f3-463b-acee-617273c0882c"},"eleve-extension-seconde-b-2":{"grade":"seconde","age":"15–17 ans","total":50,"matieres":["anglais","arts-plastiques","emc","eps","francais","geographie","histoire","mathematiques","musique","physique-chimie","ses","svt","technologie"],"notions":[{"id":"anglais-grammaire-et-temps-l","titre":"Anglais : temps, modaux et structures","matiere":"anglais","etat":"en-cours","score":79},{"id":"anglais-culture-et-civilisation-l","titre":"Anglais : cultures, sociétés et mondes anglophones","matiere":"anglais","etat":"acquis","score":96},{"id":"arts-plastiques-creation-et-engagement-l","titre":"Arts plastiques : création, œuvre et regard","matiere":"arts-plastiques","etat":"acquis","score":96},{"id":"emc-democratie-et-institutions-l","titre":"Démocratie, institutions et participation","matiere":"emc","etat":"a-decouvrir","score":null},{"id":"eps-sante-et-performance-l","titre":"EPS : santé, entraînement et projet de pratique","matiere":"eps","etat":"a-consolider","score":56},{"id":"poesie-et-lyrisme-l","titre":"La poésie du Moyen Âge au XXIe siècle","matiere":"francais","etat":"en-cours","score":81},{"id":"societes-et-environnement-l","titre":"Sociétés et environnement : risques, ressources et développement durable","matiere":"geographie","etat":"acquis","score":93},{"id":"renaissance-reforme-et-etat-l","titre":"Renaissance, Réforme et construction de l'État moderne","matiere":"histoire","etat":"a-decouvrir","score":null},{"id":"fonctions-de-reference","titre":"Les fonctions de référence","matiere":"mathematiques","etat":"a-consolider","score":63},{"id":"musique-ecoute-creation-et-histoire-l","titre":"Musique : écoute, création et histoire des styles","matiere":"musique","etat":"en-cours","score":79},{"id":"mouvement-et-interactions-l","titre":"Mouvement et interactions : vecteur vitesse, inertie et forces","matiere":"physique-chimie","etat":"acquis","score":96},{"id":"socialisation","titre":"La socialisation","matiere":"ses","etat":"a-decouvrir","score":null},{"id":"biodiversite-et-ecosystemes-l","titre":"Biodiversité et écosystèmes","matiere":"svt","etat":"a-consolider","score":58},{"id":"agrosystemes-et-sols","titre":"Agrosystèmes et sols","matiere":"svt","etat":"en-cours","score":77},{"id":"snt-internet-et-reseaux-l","titre":"Internet, réseaux et protocoles","matiere":"technologie","etat":"en-cours","score":80}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":25,"titre":"Anglais : temps, modaux et structures","notions":["anglais-grammaire-et-temps-l"],"etat":"en-cours"},{"id":"etape-2","jour":"2026-12-10","minutes":25,"titre":"Anglais : cultures, sociétés et mondes anglophones","notions":["anglais-culture-et-civilisation-l"],"etat":"acquis"},{"id":"etape-3","jour":"2026-12-13","minutes":25,"titre":"Arts plastiques : création, œuvre et regard","notions":["arts-plastiques-creation-et-engagement-l"],"etat":"acquis"},{"id":"etape-4","jour":"2026-12-16","minutes":25,"titre":"Démocratie, institutions et participation","notions":["emc-democratie-et-institutions-l"],"etat":"a-decouvrir"},{"id":"etape-5","jour":"2026-12-18","minutes":25,"titre":"EPS : santé, entraînement et projet de pratique","notions":["eps-sante-et-performance-l"],"etat":"a-consolider"},{"id":"etape-6","jour":"2026-12-21","minutes":25,"titre":"La poésie du Moyen Âge au XXIe siècle","notions":["poesie-et-lyrisme-l"],"etat":"en-cours"},{"id":"etape-7","jour":"2026-12-24","minutes":25,"titre":"Sociétés et environnement : risques, ressources et développement durable","notions":["societes-et-environnement-l"],"etat":"acquis"},{"id":"etape-8","jour":"2026-12-26","minutes":25,"titre":"Renaissance, Réforme et construction de l'État moderne","notions":["renaissance-reforme-et-etat-l"],"etat":"a-decouvrir"},{"id":"etape-9","jour":"2026-12-29","minutes":25,"titre":"Les fonctions de référence","notions":["fonctions-de-reference"],"etat":"a-consolider"},{"id":"etape-10","jour":"2027-01-01","minutes":25,"titre":"Musique : écoute, création et histoire des styles","notions":["musique-ecoute-creation-et-histoire-l"],"etat":"en-cours"},{"id":"etape-11","jour":"2027-01-04","minutes":25,"titre":"Mouvement et interactions : vecteur vitesse, inertie et forces","notions":["mouvement-et-interactions-l"],"etat":"acquis"},{"id":"etape-12","jour":"2027-01-06","minutes":25,"titre":"La socialisation","notions":["socialisation"],"etat":"a-decouvrir"},{"id":"etape-13","jour":"2027-01-09","minutes":25,"titre":"Biodiversité et écosystèmes","notions":["biodiversite-et-ecosystemes-l"],"etat":"a-consolider"},{"id":"etape-14","jour":"2027-01-12","minutes":25,"titre":"Agrosystèmes et sols","notions":["agrosystemes-et-sols"],"etat":"en-cours"},{"id":"etape-15","jour":"2027-01-14","minutes":25,"titre":"Internet, réseaux et protocoles","notions":["snt-internet-et-reseaux-l"],"etat":"en-cours"}],"classe":"Seconde B","classeId":"606045e5-44f3-463b-acee-617273c0882c"},"eleve-extension-premiere-a-1":{"grade":"premiere","age":"15–17 ans","total":40,"matieres":["anglais","emc","francais","geographie","histoire","mathematiques","philosophie","physique-chimie","ses","svt","technologie"],"notions":[{"id":"anglais-expression-orale-et-ecrite-l","titre":"Anglais : s'exprimer, argumenter et écrire","matiere":"anglais","etat":"a-consolider","score":61},{"id":"emc-justice-et-securite-l","titre":"Justice, sécurité et état de droit","matiere":"emc","etat":"en-cours","score":86},{"id":"litterature-didees","titre":"La littérature d'idées","matiere":"francais","etat":"acquis","score":95},{"id":"france-et-europe-dans-la-mondialisation-l","titre":"La France et l'Europe dans la mondialisation","matiere":"geographie","etat":"a-decouvrir","score":null},{"id":"hggsp-puissance-et-frontieres-l","titre":"HGGSP : puissance, frontières et conflits","matiere":"histoire","etat":"a-consolider","score":54},{"id":"revolutions-et-nations-xix-l","titre":"Révolutions, nations et libertés au XIXe siècle","matiere":"histoire","etat":"en-cours","score":86},{"id":"suites","titre":"Les suites numériques","matiere":"mathematiques","etat":"en-cours","score":80},{"id":"hlp-humanites-litterature-et-philosophie-l","titre":"HLP : humanités, littérature et philosophie","matiere":"philosophie","etat":"acquis","score":94},{"id":"oxydoreduction","titre":"L'oxydoréduction","matiere":"physique-chimie","etat":"a-decouvrir","score":null},{"id":"opinion-publique","titre":"L'opinion publique","matiere":"ses","etat":"a-consolider","score":74},{"id":"systeme-nerveux","titre":"Le système nerveux et les réflexes","matiere":"svt","etat":"en-cours","score":76},{"id":"nsi-algorithmes-et-donnees-l","titre":"NSI : structures de données et algorithmes","matiere":"technologie","etat":"acquis","score":91}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":25,"titre":"Anglais : s'exprimer, argumenter et écrire","notions":["anglais-expression-orale-et-ecrite-l"],"etat":"a-consolider"},{"id":"etape-2","jour":"2026-12-10","minutes":25,"titre":"Justice, sécurité et état de droit","notions":["emc-justice-et-securite-l"],"etat":"en-cours"},{"id":"etape-3","jour":"2026-12-13","minutes":25,"titre":"La littérature d'idées","notions":["litterature-didees"],"etat":"acquis"},{"id":"etape-4","jour":"2026-12-16","minutes":25,"titre":"La France et l'Europe dans la mondialisation","notions":["france-et-europe-dans-la-mondialisation-l"],"etat":"a-decouvrir"},{"id":"etape-5","jour":"2026-12-18","minutes":25,"titre":"HGGSP : puissance, frontières et conflits","notions":["hggsp-puissance-et-frontieres-l"],"etat":"a-consolider"},{"id":"etape-6","jour":"2026-12-21","minutes":25,"titre":"Révolutions, nations et libertés au XIXe siècle","notions":["revolutions-et-nations-xix-l"],"etat":"en-cours"},{"id":"etape-7","jour":"2026-12-24","minutes":25,"titre":"Les suites numériques","notions":["suites"],"etat":"en-cours"},{"id":"etape-8","jour":"2026-12-26","minutes":25,"titre":"HLP : humanités, littérature et philosophie","notions":["hlp-humanites-litterature-et-philosophie-l"],"etat":"acquis"},{"id":"etape-9","jour":"2026-12-29","minutes":25,"titre":"L'oxydoréduction","notions":["oxydoreduction"],"etat":"a-decouvrir"},{"id":"etape-10","jour":"2027-01-01","minutes":25,"titre":"L'opinion publique","notions":["opinion-publique"],"etat":"a-consolider"},{"id":"etape-11","jour":"2027-01-04","minutes":25,"titre":"Le système nerveux et les réflexes","notions":["systeme-nerveux"],"etat":"en-cours"},{"id":"etape-12","jour":"2027-01-06","minutes":25,"titre":"NSI : structures de données et algorithmes","notions":["nsi-algorithmes-et-donnees-l"],"etat":"acquis"}],"classe":"Première A","classeId":"5af11f7a-b6df-4634-a358-588fff4d86fc"},"eleve-extension-premiere-a-2":{"grade":"premiere","age":"15–17 ans","total":40,"matieres":["anglais","emc","francais","geographie","histoire","mathematiques","philosophie","physique-chimie","ses","svt","technologie"],"notions":[{"id":"anglais-expression-orale-et-ecrite-l","titre":"Anglais : s'exprimer, argumenter et écrire","matiere":"anglais","etat":"a-consolider","score":62},{"id":"emc-justice-et-securite-l","titre":"Justice, sécurité et état de droit","matiere":"emc","etat":"en-cours","score":78},{"id":"oral-et-eaf-l","titre":"L'oral du baccalauréat de français : lecture et entretien","matiere":"francais","etat":"acquis","score":89},{"id":"france-et-europe-dans-la-mondialisation-l","titre":"La France et l'Europe dans la mondialisation","matiere":"geographie","etat":"a-decouvrir","score":null},{"id":"revolutions-et-nations-xix-l","titre":"Révolutions, nations et libertés au XIXe siècle","matiere":"histoire","etat":"a-consolider","score":58},{"id":"hggsp-puissance-et-frontieres-l","titre":"HGGSP : puissance, frontières et conflits","matiere":"histoire","etat":"en-cours","score":88},{"id":"probabilites-conditionnelles","titre":"Probabilités conditionnelles","matiere":"mathematiques","etat":"en-cours","score":76},{"id":"hlp-humanites-litterature-et-philosophie-l","titre":"HLP : humanités, littérature et philosophie","matiere":"philosophie","etat":"acquis","score":92},{"id":"ondes","titre":"Les ondes mécaniques","matiere":"physique-chimie","etat":"a-decouvrir","score":null},{"id":"opinion-publique","titre":"L'opinion publique","matiere":"ses","etat":"a-consolider","score":57},{"id":"photosynthese-et-productivite-l","titre":"Photosynthèse, production végétale et cycle du carbone","matiere":"svt","etat":"en-cours","score":82},{"id":"adn-et-division-cellulaire","titre":"L'ADN, sa réplication et la mitose","matiere":"svt","etat":"acquis","score":91},{"id":"nsi-algorithmes-et-donnees-l","titre":"NSI : structures de données et algorithmes","matiere":"technologie","etat":"acquis","score":93}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":25,"titre":"Anglais : s'exprimer, argumenter et écrire","notions":["anglais-expression-orale-et-ecrite-l"],"etat":"a-consolider"},{"id":"etape-2","jour":"2026-12-10","minutes":25,"titre":"Justice, sécurité et état de droit","notions":["emc-justice-et-securite-l"],"etat":"en-cours"},{"id":"etape-3","jour":"2026-12-13","minutes":25,"titre":"L'oral du baccalauréat de français : lecture et entretien","notions":["oral-et-eaf-l"],"etat":"acquis"},{"id":"etape-4","jour":"2026-12-16","minutes":25,"titre":"La France et l'Europe dans la mondialisation","notions":["france-et-europe-dans-la-mondialisation-l"],"etat":"a-decouvrir"},{"id":"etape-5","jour":"2026-12-18","minutes":25,"titre":"Révolutions, nations et libertés au XIXe siècle","notions":["revolutions-et-nations-xix-l"],"etat":"a-consolider"},{"id":"etape-6","jour":"2026-12-21","minutes":25,"titre":"HGGSP : puissance, frontières et conflits","notions":["hggsp-puissance-et-frontieres-l"],"etat":"en-cours"},{"id":"etape-7","jour":"2026-12-24","minutes":25,"titre":"Probabilités conditionnelles","notions":["probabilites-conditionnelles"],"etat":"en-cours"},{"id":"etape-8","jour":"2026-12-26","minutes":25,"titre":"HLP : humanités, littérature et philosophie","notions":["hlp-humanites-litterature-et-philosophie-l"],"etat":"acquis"},{"id":"etape-9","jour":"2026-12-29","minutes":25,"titre":"Les ondes mécaniques","notions":["ondes"],"etat":"a-decouvrir"},{"id":"etape-10","jour":"2027-01-01","minutes":25,"titre":"L'opinion publique","notions":["opinion-publique"],"etat":"a-consolider"},{"id":"etape-11","jour":"2027-01-04","minutes":25,"titre":"Photosynthèse, production végétale et cycle du carbone","notions":["photosynthese-et-productivite-l"],"etat":"en-cours"},{"id":"etape-12","jour":"2027-01-06","minutes":25,"titre":"L'ADN, sa réplication et la mitose","notions":["adn-et-division-cellulaire"],"etat":"acquis"},{"id":"etape-13","jour":"2027-01-09","minutes":25,"titre":"NSI : structures de données et algorithmes","notions":["nsi-algorithmes-et-donnees-l"],"etat":"acquis"}],"classe":"Première A","classeId":"5af11f7a-b6df-4634-a358-588fff4d86fc"},"eleve-extension-premiere-a-3":{"grade":"premiere","age":"15–17 ans","total":40,"matieres":["anglais","emc","francais","geographie","histoire","mathematiques","philosophie","physique-chimie","ses","svt","technologie"],"notions":[{"id":"anglais-expression-orale-et-ecrite-l","titre":"Anglais : s'exprimer, argumenter et écrire","matiere":"anglais","etat":"en-cours","score":76},{"id":"emc-justice-et-securite-l","titre":"Justice, sécurité et état de droit","matiere":"emc","etat":"acquis","score":99},{"id":"litterature-didees","titre":"La littérature d'idées","matiere":"francais","etat":"a-decouvrir","score":null},{"id":"france-et-europe-dans-la-mondialisation-l","titre":"La France et l'Europe dans la mondialisation","matiere":"geographie","etat":"a-consolider","score":57},{"id":"hggsp-savoirs-et-memoires-l","titre":"HGGSP : savoirs, mémoires et enjeux","matiere":"histoire","etat":"en-cours","score":83},{"id":"revolutions-et-nations-xix-l","titre":"Révolutions, nations et libertés au XIXe siècle","matiere":"histoire","etat":"acquis","score":97},{"id":"produit-scalaire","titre":"Le produit scalaire","matiere":"mathematiques","etat":"acquis","score":96},{"id":"hlp-humanites-litterature-et-philosophie-l","titre":"HLP : humanités, littérature et philosophie","matiere":"philosophie","etat":"a-decouvrir","score":null},{"id":"ondes","titre":"Les ondes mécaniques","matiere":"physique-chimie","etat":"a-consolider","score":62},{"id":"conversions-d-energie-l","titre":"Conversions d'énergie, rendement et bilan","matiere":"physique-chimie","etat":"en-cours","score":87},{"id":"opinion-publique","titre":"L'opinion publique","matiere":"ses","etat":"en-cours","score":85},{"id":"systeme-nerveux","titre":"Le système nerveux et les réflexes","matiere":"svt","etat":"acquis","score":92},{"id":"si-conception-et-modelisation-l","titre":"Sciences de l'ingénieur : conception, performances et simulation","matiere":"technologie","etat":"a-decouvrir","score":null},{"id":"nsi-bases-de-donnees-et-systemes-l","titre":"NSI : bases de données, SQL et systèmes","matiere":"technologie","etat":"a-consolider","score":54}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":25,"titre":"Anglais : s'exprimer, argumenter et écrire","notions":["anglais-expression-orale-et-ecrite-l"],"etat":"en-cours"},{"id":"etape-2","jour":"2026-12-10","minutes":25,"titre":"Justice, sécurité et état de droit","notions":["emc-justice-et-securite-l"],"etat":"acquis"},{"id":"etape-3","jour":"2026-12-13","minutes":25,"titre":"La littérature d'idées","notions":["litterature-didees"],"etat":"a-decouvrir"},{"id":"etape-4","jour":"2026-12-16","minutes":25,"titre":"La France et l'Europe dans la mondialisation","notions":["france-et-europe-dans-la-mondialisation-l"],"etat":"a-consolider"},{"id":"etape-5","jour":"2026-12-18","minutes":25,"titre":"HGGSP : savoirs, mémoires et enjeux","notions":["hggsp-savoirs-et-memoires-l"],"etat":"en-cours"},{"id":"etape-6","jour":"2026-12-21","minutes":25,"titre":"Révolutions, nations et libertés au XIXe siècle","notions":["revolutions-et-nations-xix-l"],"etat":"acquis"},{"id":"etape-7","jour":"2026-12-24","minutes":25,"titre":"Le produit scalaire","notions":["produit-scalaire"],"etat":"acquis"},{"id":"etape-8","jour":"2026-12-26","minutes":25,"titre":"HLP : humanités, littérature et philosophie","notions":["hlp-humanites-litterature-et-philosophie-l"],"etat":"a-decouvrir"},{"id":"etape-9","jour":"2026-12-29","minutes":25,"titre":"Les ondes mécaniques","notions":["ondes"],"etat":"a-consolider"},{"id":"etape-10","jour":"2027-01-01","minutes":25,"titre":"Conversions d'énergie, rendement et bilan","notions":["conversions-d-energie-l"],"etat":"en-cours"},{"id":"etape-11","jour":"2027-01-04","minutes":25,"titre":"L'opinion publique","notions":["opinion-publique"],"etat":"en-cours"},{"id":"etape-12","jour":"2027-01-06","minutes":25,"titre":"Le système nerveux et les réflexes","notions":["systeme-nerveux"],"etat":"acquis"},{"id":"etape-13","jour":"2027-01-09","minutes":25,"titre":"Sciences de l'ingénieur : conception, performances et simulation","notions":["si-conception-et-modelisation-l"],"etat":"a-decouvrir"},{"id":"etape-14","jour":"2027-01-12","minutes":25,"titre":"NSI : bases de données, SQL et systèmes","notions":["nsi-bases-de-donnees-et-systemes-l"],"etat":"a-consolider"}],"classe":"Première A","classeId":"5af11f7a-b6df-4634-a358-588fff4d86fc"},"eleve-extension-premiere-b-1":{"grade":"premiere","age":"15–17 ans","total":40,"matieres":["anglais","emc","francais","geographie","histoire","mathematiques","philosophie","physique-chimie","ses","svt","technologie"],"notions":[{"id":"anglais-expression-orale-et-ecrite-l","titre":"Anglais : s'exprimer, argumenter et écrire","matiere":"anglais","etat":"acquis","score":98},{"id":"emc-justice-et-securite-l","titre":"Justice, sécurité et état de droit","matiere":"emc","etat":"a-decouvrir","score":null},{"id":"litterature-didees","titre":"La littérature d'idées","matiere":"francais","etat":"a-consolider","score":67},{"id":"france-et-europe-dans-la-mondialisation-l","titre":"La France et l'Europe dans la mondialisation","matiere":"geographie","etat":"en-cours","score":81},{"id":"revolutions-et-nations-xix-l","titre":"Révolutions, nations et libertés au XIXe siècle","matiere":"histoire","etat":"acquis","score":94},{"id":"trigonometrie-radian-l","titre":"Trigonométrie : radian, cosinus et sinus d'un réel","matiere":"mathematiques","etat":"a-decouvrir","score":null},{"id":"hlp-humanites-litterature-et-philosophie-l","titre":"HLP : humanités, littérature et philosophie","matiere":"philosophie","etat":"a-consolider","score":54},{"id":"energie-mecanique","titre":"Travail et énergie mécanique","matiere":"physique-chimie","etat":"en-cours","score":78},{"id":"mondialisation-commerce","titre":"Mondialisation et commerce international","matiere":"ses","etat":"acquis","score":89},{"id":"expression-genetique","titre":"L'expression des gènes","matiere":"svt","etat":"a-decouvrir","score":null},{"id":"si-conception-et-modelisation-l","titre":"Sciences de l'ingénieur : conception, performances et simulation","matiere":"technologie","etat":"a-consolider","score":69}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":25,"titre":"Anglais : s'exprimer, argumenter et écrire","notions":["anglais-expression-orale-et-ecrite-l"],"etat":"acquis"},{"id":"etape-2","jour":"2026-12-10","minutes":25,"titre":"Justice, sécurité et état de droit","notions":["emc-justice-et-securite-l"],"etat":"a-decouvrir"},{"id":"etape-3","jour":"2026-12-13","minutes":25,"titre":"La littérature d'idées","notions":["litterature-didees"],"etat":"a-consolider"},{"id":"etape-4","jour":"2026-12-16","minutes":25,"titre":"La France et l'Europe dans la mondialisation","notions":["france-et-europe-dans-la-mondialisation-l"],"etat":"en-cours"},{"id":"etape-5","jour":"2026-12-18","minutes":25,"titre":"Révolutions, nations et libertés au XIXe siècle","notions":["revolutions-et-nations-xix-l"],"etat":"acquis"},{"id":"etape-6","jour":"2026-12-21","minutes":25,"titre":"Trigonométrie : radian, cosinus et sinus d'un réel","notions":["trigonometrie-radian-l"],"etat":"a-decouvrir"},{"id":"etape-7","jour":"2026-12-24","minutes":25,"titre":"HLP : humanités, littérature et philosophie","notions":["hlp-humanites-litterature-et-philosophie-l"],"etat":"a-consolider"},{"id":"etape-8","jour":"2026-12-26","minutes":25,"titre":"Travail et énergie mécanique","notions":["energie-mecanique"],"etat":"en-cours"},{"id":"etape-9","jour":"2026-12-29","minutes":25,"titre":"Mondialisation et commerce international","notions":["mondialisation-commerce"],"etat":"acquis"},{"id":"etape-10","jour":"2027-01-01","minutes":25,"titre":"L'expression des gènes","notions":["expression-genetique"],"etat":"a-decouvrir"},{"id":"etape-11","jour":"2027-01-04","minutes":25,"titre":"Sciences de l'ingénieur : conception, performances et simulation","notions":["si-conception-et-modelisation-l"],"etat":"a-consolider"}],"classe":"Première B","classeId":"12c91f4c-177d-4bb7-ae59-78eaa50587fd"},"eleve-extension-premiere-b-2":{"grade":"premiere","age":"15–17 ans","total":40,"matieres":["anglais","emc","francais","geographie","histoire","mathematiques","philosophie","physique-chimie","ses","svt","technologie"],"notions":[{"id":"anglais-expression-orale-et-ecrite-l","titre":"Anglais : s'exprimer, argumenter et écrire","matiere":"anglais","etat":"en-cours","score":87},{"id":"emc-justice-et-securite-l","titre":"Justice, sécurité et état de droit","matiere":"emc","etat":"acquis","score":99},{"id":"litterature-didees","titre":"La littérature d'idées","matiere":"francais","etat":"a-decouvrir","score":null},{"id":"france-et-europe-dans-la-mondialisation-l","titre":"La France et l'Europe dans la mondialisation","matiere":"geographie","etat":"a-consolider","score":56},{"id":"hggsp-puissance-et-frontieres-l","titre":"HGGSP : puissance, frontières et conflits","matiere":"histoire","etat":"en-cours","score":86},{"id":"variables-aleatoires-l","titre":"Variables aléatoires : espérance, variance et écart type","matiere":"mathematiques","etat":"acquis","score":96},{"id":"hlp-humanites-litterature-et-philosophie-l","titre":"HLP : humanités, littérature et philosophie","matiere":"philosophie","etat":"a-decouvrir","score":null},{"id":"univers-et-atome-l","titre":"Enseignement scientifique : l'Univers, les atomes et les spectres","matiere":"physique-chimie","etat":"a-consolider","score":71},{"id":"mobilite-sociale","titre":"La mobilité sociale","matiere":"ses","etat":"en-cours","score":84},{"id":"structure-de-la-terre","titre":"La structure interne de la Terre","matiere":"svt","etat":"acquis","score":94},{"id":"nsi-algorithmes-et-donnees-l","titre":"NSI : structures de données et algorithmes","matiere":"technologie","etat":"a-decouvrir","score":null}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":25,"titre":"Anglais : s'exprimer, argumenter et écrire","notions":["anglais-expression-orale-et-ecrite-l"],"etat":"en-cours"},{"id":"etape-2","jour":"2026-12-10","minutes":25,"titre":"Justice, sécurité et état de droit","notions":["emc-justice-et-securite-l"],"etat":"acquis"},{"id":"etape-3","jour":"2026-12-13","minutes":25,"titre":"La littérature d'idées","notions":["litterature-didees"],"etat":"a-decouvrir"},{"id":"etape-4","jour":"2026-12-16","minutes":25,"titre":"La France et l'Europe dans la mondialisation","notions":["france-et-europe-dans-la-mondialisation-l"],"etat":"a-consolider"},{"id":"etape-5","jour":"2026-12-18","minutes":25,"titre":"HGGSP : puissance, frontières et conflits","notions":["hggsp-puissance-et-frontieres-l"],"etat":"en-cours"},{"id":"etape-6","jour":"2026-12-21","minutes":25,"titre":"Variables aléatoires : espérance, variance et écart type","notions":["variables-aleatoires-l"],"etat":"acquis"},{"id":"etape-7","jour":"2026-12-24","minutes":25,"titre":"HLP : humanités, littérature et philosophie","notions":["hlp-humanites-litterature-et-philosophie-l"],"etat":"a-decouvrir"},{"id":"etape-8","jour":"2026-12-26","minutes":25,"titre":"Enseignement scientifique : l'Univers, les atomes et les spectres","notions":["univers-et-atome-l"],"etat":"a-consolider"},{"id":"etape-9","jour":"2026-12-29","minutes":25,"titre":"La mobilité sociale","notions":["mobilite-sociale"],"etat":"en-cours"},{"id":"etape-10","jour":"2027-01-01","minutes":25,"titre":"La structure interne de la Terre","notions":["structure-de-la-terre"],"etat":"acquis"},{"id":"etape-11","jour":"2027-01-04","minutes":25,"titre":"NSI : structures de données et algorithmes","notions":["nsi-algorithmes-et-donnees-l"],"etat":"a-decouvrir"}],"classe":"Première B","classeId":"12c91f4c-177d-4bb7-ae59-78eaa50587fd"},"eleve-extension-terminale-a-1":{"grade":"terminale","age":"15–17 ans","total":53,"matieres":["geographie","histoire","mathematiques","philosophie","physique-chimie","ses","svt"],"notions":[{"id":"espaces-et-puissances-mondiales-l","titre":"Espaces, puissances et conflits dans le monde","matiere":"geographie","etat":"a-decouvrir","score":null},{"id":"guerres-mondiales-et-memoires-l","titre":"Guerres mondiales, génocides et mémoires","matiere":"histoire","etat":"a-consolider","score":62},{"id":"limites-de-suites-l","titre":"Limites de suites et théorèmes de comparaison","matiere":"mathematiques","etat":"en-cours","score":80},{"id":"limites-et-continuite","titre":"Limites et continuité","matiere":"mathematiques","etat":"acquis","score":100},{"id":"bonheur","titre":"Le bonheur","matiere":"philosophie","etat":"acquis","score":93},{"id":"thermodynamique","titre":"Thermodynamique et transferts thermiques","matiere":"physique-chimie","etat":"a-decouvrir","score":null},{"id":"justice-sociale","titre":"La justice sociale","matiere":"ses","etat":"a-consolider","score":65},{"id":"evolution-et-selection-naturelle","titre":"Évolution et sélection naturelle","matiere":"svt","etat":"en-cours","score":80}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":25,"titre":"Espaces, puissances et conflits dans le monde","notions":["espaces-et-puissances-mondiales-l"],"etat":"a-decouvrir"},{"id":"etape-2","jour":"2026-12-10","minutes":25,"titre":"Guerres mondiales, génocides et mémoires","notions":["guerres-mondiales-et-memoires-l"],"etat":"a-consolider"},{"id":"etape-3","jour":"2026-12-13","minutes":25,"titre":"Limites de suites et théorèmes de comparaison","notions":["limites-de-suites-l"],"etat":"en-cours"},{"id":"etape-4","jour":"2026-12-16","minutes":25,"titre":"Limites et continuité","notions":["limites-et-continuite"],"etat":"acquis"},{"id":"etape-5","jour":"2026-12-18","minutes":25,"titre":"Le bonheur","notions":["bonheur"],"etat":"acquis"},{"id":"etape-6","jour":"2026-12-21","minutes":25,"titre":"Thermodynamique et transferts thermiques","notions":["thermodynamique"],"etat":"a-decouvrir"},{"id":"etape-7","jour":"2026-12-24","minutes":25,"titre":"La justice sociale","notions":["justice-sociale"],"etat":"a-consolider"},{"id":"etape-8","jour":"2026-12-26","minutes":25,"titre":"Évolution et sélection naturelle","notions":["evolution-et-selection-naturelle"],"etat":"en-cours"}],"classe":"Terminale A","classeId":"bbf5c178-bc4a-471b-afa3-50e5be7b73d2"},"eleve-extension-terminale-a-2":{"grade":"terminale","age":"15–17 ans","total":53,"matieres":["geographie","histoire","mathematiques","philosophie","physique-chimie","ses","svt"],"notions":[{"id":"espaces-et-puissances-mondiales-l","titre":"Espaces, puissances et conflits dans le monde","matiere":"geographie","etat":"a-consolider","score":59},{"id":"dynamiques-regionales-et-developpement-l","titre":"Régions du monde : inégalités de développement et mutations","matiere":"geographie","etat":"en-cours","score":84},{"id":"guerre-froide-et-decolonisation-l","titre":"Guerre froide, décolonisation et nouveaux conflits","matiere":"histoire","etat":"en-cours","score":87},{"id":"limites-de-suites-l","titre":"Limites de suites et théorèmes de comparaison","matiere":"mathematiques","etat":"acquis","score":94},{"id":"nature","titre":"La nature","matiere":"philosophie","etat":"a-decouvrir","score":null},{"id":"diffraction-et-interferences","titre":"Diffraction et interférences","matiere":"physique-chimie","etat":"a-consolider","score":59},{"id":"thermodynamique","titre":"Thermodynamique et transferts thermiques","matiere":"physique-chimie","etat":"en-cours","score":76},{"id":"justice-sociale","titre":"La justice sociale","matiere":"ses","etat":"en-cours","score":76},{"id":"meiose-et-brassage-genetique","titre":"Méiose et brassage génétique","matiere":"svt","etat":"acquis","score":95}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":25,"titre":"Espaces, puissances et conflits dans le monde","notions":["espaces-et-puissances-mondiales-l"],"etat":"a-consolider"},{"id":"etape-2","jour":"2026-12-10","minutes":25,"titre":"Régions du monde : inégalités de développement et mutations","notions":["dynamiques-regionales-et-developpement-l"],"etat":"en-cours"},{"id":"etape-3","jour":"2026-12-13","minutes":25,"titre":"Guerre froide, décolonisation et nouveaux conflits","notions":["guerre-froide-et-decolonisation-l"],"etat":"en-cours"},{"id":"etape-4","jour":"2026-12-16","minutes":25,"titre":"Limites de suites et théorèmes de comparaison","notions":["limites-de-suites-l"],"etat":"acquis"},{"id":"etape-5","jour":"2026-12-18","minutes":25,"titre":"La nature","notions":["nature"],"etat":"a-decouvrir"},{"id":"etape-6","jour":"2026-12-21","minutes":25,"titre":"Diffraction et interférences","notions":["diffraction-et-interferences"],"etat":"a-consolider"},{"id":"etape-7","jour":"2026-12-24","minutes":25,"titre":"Thermodynamique et transferts thermiques","notions":["thermodynamique"],"etat":"en-cours"},{"id":"etape-8","jour":"2026-12-26","minutes":25,"titre":"La justice sociale","notions":["justice-sociale"],"etat":"en-cours"},{"id":"etape-9","jour":"2026-12-29","minutes":25,"titre":"Méiose et brassage génétique","notions":["meiose-et-brassage-genetique"],"etat":"acquis"}],"classe":"Terminale A","classeId":"bbf5c178-bc4a-471b-afa3-50e5be7b73d2"},"eleve-extension-terminale-b-1":{"grade":"terminale","age":"15–17 ans","total":53,"matieres":["geographie","histoire","mathematiques","philosophie","physique-chimie","ses","svt"],"notions":[{"id":"dynamiques-regionales-et-developpement-l","titre":"Régions du monde : inégalités de développement et mutations","matiere":"geographie","etat":"a-consolider","score":67},{"id":"guerre-froide-et-decolonisation-l","titre":"Guerre froide, décolonisation et nouveaux conflits","matiere":"histoire","etat":"en-cours","score":85},{"id":"loi-binomiale","titre":"La loi binomiale","matiere":"mathematiques","etat":"acquis","score":99},{"id":"limites-et-continuite","titre":"Limites et continuité","matiere":"mathematiques","etat":"a-decouvrir","score":null},{"id":"langage","titre":"Le langage","matiere":"philosophie","etat":"a-decouvrir","score":null},{"id":"art","titre":"L'art","matiere":"philosophie","etat":"a-consolider","score":63},{"id":"lois-de-newton","titre":"Les lois de Newton","matiere":"physique-chimie","etat":"a-consolider","score":69},{"id":"diffraction-et-interferences","titre":"Diffraction et interférences","matiere":"physique-chimie","etat":"en-cours","score":87},{"id":"justice-sociale","titre":"La justice sociale","matiere":"ses","etat":"en-cours","score":81},{"id":"immunite-adaptative","titre":"L'immunité adaptative","matiere":"svt","etat":"acquis","score":100}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":25,"titre":"Régions du monde : inégalités de développement et mutations","notions":["dynamiques-regionales-et-developpement-l"],"etat":"a-consolider"},{"id":"etape-2","jour":"2026-12-10","minutes":25,"titre":"Guerre froide, décolonisation et nouveaux conflits","notions":["guerre-froide-et-decolonisation-l"],"etat":"en-cours"},{"id":"etape-3","jour":"2026-12-13","minutes":25,"titre":"La loi binomiale","notions":["loi-binomiale"],"etat":"acquis"},{"id":"etape-4","jour":"2026-12-16","minutes":25,"titre":"Limites et continuité","notions":["limites-et-continuite"],"etat":"a-decouvrir"},{"id":"etape-5","jour":"2026-12-18","minutes":25,"titre":"Le langage","notions":["langage"],"etat":"a-decouvrir"},{"id":"etape-6","jour":"2026-12-21","minutes":25,"titre":"L'art","notions":["art"],"etat":"a-consolider"},{"id":"etape-7","jour":"2026-12-24","minutes":25,"titre":"Les lois de Newton","notions":["lois-de-newton"],"etat":"a-consolider"},{"id":"etape-8","jour":"2026-12-26","minutes":25,"titre":"Diffraction et interférences","notions":["diffraction-et-interferences"],"etat":"en-cours"},{"id":"etape-9","jour":"2026-12-29","minutes":25,"titre":"La justice sociale","notions":["justice-sociale"],"etat":"en-cours"},{"id":"etape-10","jour":"2027-01-01","minutes":25,"titre":"L'immunité adaptative","notions":["immunite-adaptative"],"etat":"acquis"}],"classe":"Terminale B","classeId":"ba67845c-80f3-40a7-a171-52309613d9c7"},"eleve-extension-terminale-b-2":{"grade":"terminale","age":"15–17 ans","total":53,"matieres":["geographie","histoire","mathematiques","philosophie","physique-chimie","ses","svt"],"notions":[{"id":"espaces-et-puissances-mondiales-l","titre":"Espaces, puissances et conflits dans le monde","matiere":"geographie","etat":"a-consolider","score":72},{"id":"guerre-froide-et-decolonisation-l","titre":"Guerre froide, décolonisation et nouveaux conflits","matiere":"histoire","etat":"en-cours","score":84},{"id":"denombrement","titre":"Le dénombrement","matiere":"mathematiques","etat":"acquis","score":98},{"id":"verite","titre":"La vérité","matiere":"philosophie","etat":"a-decouvrir","score":null},{"id":"diffraction-et-interferences","titre":"Diffraction et interférences","matiere":"physique-chimie","etat":"a-consolider","score":58},{"id":"justice-sociale","titre":"La justice sociale","matiere":"ses","etat":"en-cours","score":80},{"id":"science-donnees-et-decision-l","titre":"Science, données et décision : modèles, risques et incertitudes","matiere":"svt","etat":"acquis","score":95}],"programme":[{"id":"etape-1","jour":"2026-12-08","minutes":25,"titre":"Espaces, puissances et conflits dans le monde","notions":["espaces-et-puissances-mondiales-l"],"etat":"a-consolider"},{"id":"etape-2","jour":"2026-12-10","minutes":25,"titre":"Guerre froide, décolonisation et nouveaux conflits","notions":["guerre-froide-et-decolonisation-l"],"etat":"en-cours"},{"id":"etape-3","jour":"2026-12-13","minutes":25,"titre":"Le dénombrement","notions":["denombrement"],"etat":"acquis"},{"id":"etape-4","jour":"2026-12-16","minutes":25,"titre":"La vérité","notions":["verite"],"etat":"a-decouvrir"},{"id":"etape-5","jour":"2026-12-18","minutes":25,"titre":"Diffraction et interférences","notions":["diffraction-et-interferences"],"etat":"a-consolider"},{"id":"etape-6","jour":"2026-12-21","minutes":25,"titre":"La justice sociale","notions":["justice-sociale"],"etat":"en-cours"},{"id":"etape-7","jour":"2026-12-24","minutes":25,"titre":"Science, données et décision : modèles, risques et incertitudes","notions":["science-donnees-et-decision-l"],"etat":"acquis"}],"classe":"Terminale B","classeId":"ba67845c-80f3-40a7-a171-52309613d9c7"}});
const classesRemplies={"eleve-effectif-2c9060d2-3": {"grade": "3e", "age": "11–14 ans", "classe": "3e A", "classeId": "2c9060d2-8b10-42e5-bb8f-eae92cb72d6d", "ordinal": 1}, "eleve-effectif-2c9060d2-4": {"grade": "3e", "age": "11–14 ans", "classe": "3e A", "classeId": "2c9060d2-8b10-42e5-bb8f-eae92cb72d6d", "ordinal": 2}, "eleve-effectif-2c9060d2-5": {"grade": "3e", "age": "11–14 ans", "classe": "3e A", "classeId": "2c9060d2-8b10-42e5-bb8f-eae92cb72d6d", "ordinal": 3}, "eleve-effectif-2c9060d2-6": {"grade": "3e", "age": "11–14 ans", "classe": "3e A", "classeId": "2c9060d2-8b10-42e5-bb8f-eae92cb72d6d", "ordinal": 4}, "eleve-effectif-2c9060d2-7": {"grade": "3e", "age": "11–14 ans", "classe": "3e A", "classeId": "2c9060d2-8b10-42e5-bb8f-eae92cb72d6d", "ordinal": 5}, "eleve-effectif-2c9060d2-8": {"grade": "3e", "age": "11–14 ans", "classe": "3e A", "classeId": "2c9060d2-8b10-42e5-bb8f-eae92cb72d6d", "ordinal": 6}, "eleve-effectif-16b8127c-2": {"grade": "4e", "age": "11–14 ans", "classe": "4e A", "classeId": "16b8127c-e7d7-43e4-a607-efad8de69135", "ordinal": 7}, "eleve-effectif-16b8127c-3": {"grade": "4e", "age": "11–14 ans", "classe": "4e A", "classeId": "16b8127c-e7d7-43e4-a607-efad8de69135", "ordinal": 8}, "eleve-effectif-16b8127c-4": {"grade": "4e", "age": "11–14 ans", "classe": "4e A", "classeId": "16b8127c-e7d7-43e4-a607-efad8de69135", "ordinal": 9}, "eleve-effectif-16b8127c-5": {"grade": "4e", "age": "11–14 ans", "classe": "4e A", "classeId": "16b8127c-e7d7-43e4-a607-efad8de69135", "ordinal": 10}, "eleve-effectif-16b8127c-6": {"grade": "4e", "age": "11–14 ans", "classe": "4e A", "classeId": "16b8127c-e7d7-43e4-a607-efad8de69135", "ordinal": 11}, "eleve-effectif-16b8127c-7": {"grade": "4e", "age": "11–14 ans", "classe": "4e A", "classeId": "16b8127c-e7d7-43e4-a607-efad8de69135", "ordinal": 12}, "eleve-effectif-16b8127c-8": {"grade": "4e", "age": "11–14 ans", "classe": "4e A", "classeId": "16b8127c-e7d7-43e4-a607-efad8de69135", "ordinal": 13}, "eleve-effectif-f749a283-4": {"grade": "4e", "age": "11–14 ans", "classe": "4e B", "classeId": "f749a283-e537-46ef-a170-0ebd236af204", "ordinal": 14}, "eleve-effectif-f749a283-5": {"grade": "4e", "age": "11–14 ans", "classe": "4e B", "classeId": "f749a283-e537-46ef-a170-0ebd236af204", "ordinal": 15}, "eleve-effectif-f749a283-6": {"grade": "4e", "age": "11–14 ans", "classe": "4e B", "classeId": "f749a283-e537-46ef-a170-0ebd236af204", "ordinal": 16}, "eleve-effectif-f749a283-7": {"grade": "4e", "age": "11–14 ans", "classe": "4e B", "classeId": "f749a283-e537-46ef-a170-0ebd236af204", "ordinal": 17}, "eleve-effectif-f749a283-8": {"grade": "4e", "age": "11–14 ans", "classe": "4e B", "classeId": "f749a283-e537-46ef-a170-0ebd236af204", "ordinal": 18}, "eleve-effectif-5544553d-2": {"grade": "5e", "age": "11–14 ans", "classe": "5e B", "classeId": "5544553d-f992-481a-a2e9-ffdc50becb15", "ordinal": 19}, "eleve-effectif-5544553d-3": {"grade": "5e", "age": "11–14 ans", "classe": "5e B", "classeId": "5544553d-f992-481a-a2e9-ffdc50becb15", "ordinal": 20}, "eleve-effectif-5544553d-4": {"grade": "5e", "age": "11–14 ans", "classe": "5e B", "classeId": "5544553d-f992-481a-a2e9-ffdc50becb15", "ordinal": 21}, "eleve-effectif-5544553d-5": {"grade": "5e", "age": "11–14 ans", "classe": "5e B", "classeId": "5544553d-f992-481a-a2e9-ffdc50becb15", "ordinal": 22}, "eleve-effectif-5544553d-6": {"grade": "5e", "age": "11–14 ans", "classe": "5e B", "classeId": "5544553d-f992-481a-a2e9-ffdc50becb15", "ordinal": 23}, "eleve-effectif-5544553d-7": {"grade": "5e", "age": "11–14 ans", "classe": "5e B", "classeId": "5544553d-f992-481a-a2e9-ffdc50becb15", "ordinal": 24}, "eleve-effectif-5544553d-8": {"grade": "5e", "age": "11–14 ans", "classe": "5e B", "classeId": "5544553d-f992-481a-a2e9-ffdc50becb15", "ordinal": 25}, "eleve-effectif-a250653e-3": {"grade": "5e", "age": "11–14 ans", "classe": "5e A", "classeId": "a250653e-7db9-4348-ac2c-1750564bab00", "ordinal": 26}, "eleve-effectif-a250653e-4": {"grade": "5e", "age": "11–14 ans", "classe": "5e A", "classeId": "a250653e-7db9-4348-ac2c-1750564bab00", "ordinal": 27}, "eleve-effectif-a250653e-5": {"grade": "5e", "age": "11–14 ans", "classe": "5e A", "classeId": "a250653e-7db9-4348-ac2c-1750564bab00", "ordinal": 28}, "eleve-effectif-a250653e-6": {"grade": "5e", "age": "11–14 ans", "classe": "5e A", "classeId": "a250653e-7db9-4348-ac2c-1750564bab00", "ordinal": 29}, "eleve-effectif-a250653e-7": {"grade": "5e", "age": "11–14 ans", "classe": "5e A", "classeId": "a250653e-7db9-4348-ac2c-1750564bab00", "ordinal": 30}, "eleve-effectif-a250653e-8": {"grade": "5e", "age": "11–14 ans", "classe": "5e A", "classeId": "a250653e-7db9-4348-ac2c-1750564bab00", "ordinal": 31}, "eleve-effectif-d4bf2f33-3": {"grade": "6e", "age": "11–14 ans", "classe": "6e A", "classeId": "d4bf2f33-8eb1-4770-aed0-14c0d76715bc", "ordinal": 32}, "eleve-effectif-d4bf2f33-4": {"grade": "6e", "age": "11–14 ans", "classe": "6e A", "classeId": "d4bf2f33-8eb1-4770-aed0-14c0d76715bc", "ordinal": 33}, "eleve-effectif-d4bf2f33-5": {"grade": "6e", "age": "11–14 ans", "classe": "6e A", "classeId": "d4bf2f33-8eb1-4770-aed0-14c0d76715bc", "ordinal": 34}, "eleve-effectif-d4bf2f33-6": {"grade": "6e", "age": "11–14 ans", "classe": "6e A", "classeId": "d4bf2f33-8eb1-4770-aed0-14c0d76715bc", "ordinal": 35}, "eleve-effectif-d4bf2f33-7": {"grade": "6e", "age": "11–14 ans", "classe": "6e A", "classeId": "d4bf2f33-8eb1-4770-aed0-14c0d76715bc", "ordinal": 36}, "eleve-effectif-d4bf2f33-8": {"grade": "6e", "age": "11–14 ans", "classe": "6e A", "classeId": "d4bf2f33-8eb1-4770-aed0-14c0d76715bc", "ordinal": 37}, "eleve-effectif-12c91f4c-3": {"grade": "premiere", "age": "15–17 ans", "classe": "Première B", "classeId": "12c91f4c-177d-4bb7-ae59-78eaa50587fd", "ordinal": 38}, "eleve-effectif-12c91f4c-4": {"grade": "premiere", "age": "15–17 ans", "classe": "Première B", "classeId": "12c91f4c-177d-4bb7-ae59-78eaa50587fd", "ordinal": 39}, "eleve-effectif-12c91f4c-5": {"grade": "premiere", "age": "15–17 ans", "classe": "Première B", "classeId": "12c91f4c-177d-4bb7-ae59-78eaa50587fd", "ordinal": 40}, "eleve-effectif-12c91f4c-6": {"grade": "premiere", "age": "15–17 ans", "classe": "Première B", "classeId": "12c91f4c-177d-4bb7-ae59-78eaa50587fd", "ordinal": 41}, "eleve-effectif-12c91f4c-7": {"grade": "premiere", "age": "15–17 ans", "classe": "Première B", "classeId": "12c91f4c-177d-4bb7-ae59-78eaa50587fd", "ordinal": 42}, "eleve-effectif-12c91f4c-8": {"grade": "premiere", "age": "15–17 ans", "classe": "Première B", "classeId": "12c91f4c-177d-4bb7-ae59-78eaa50587fd", "ordinal": 43}, "eleve-effectif-5af11f7a-6": {"grade": "premiere", "age": "15–17 ans", "classe": "Première A", "classeId": "5af11f7a-b6df-4634-a358-588fff4d86fc", "ordinal": 44}, "eleve-effectif-5af11f7a-7": {"grade": "premiere", "age": "15–17 ans", "classe": "Première A", "classeId": "5af11f7a-b6df-4634-a358-588fff4d86fc", "ordinal": 45}, "eleve-effectif-5af11f7a-8": {"grade": "premiere", "age": "15–17 ans", "classe": "Première A", "classeId": "5af11f7a-b6df-4634-a358-588fff4d86fc", "ordinal": 46}, "eleve-effectif-606045e5-3": {"grade": "seconde", "age": "15–17 ans", "classe": "Seconde B", "classeId": "606045e5-44f3-463b-acee-617273c0882c", "ordinal": 47}, "eleve-effectif-606045e5-4": {"grade": "seconde", "age": "15–17 ans", "classe": "Seconde B", "classeId": "606045e5-44f3-463b-acee-617273c0882c", "ordinal": 48}, "eleve-effectif-606045e5-5": {"grade": "seconde", "age": "15–17 ans", "classe": "Seconde B", "classeId": "606045e5-44f3-463b-acee-617273c0882c", "ordinal": 49}, "eleve-effectif-606045e5-6": {"grade": "seconde", "age": "15–17 ans", "classe": "Seconde B", "classeId": "606045e5-44f3-463b-acee-617273c0882c", "ordinal": 50}, "eleve-effectif-606045e5-7": {"grade": "seconde", "age": "15–17 ans", "classe": "Seconde B", "classeId": "606045e5-44f3-463b-acee-617273c0882c", "ordinal": 51}, "eleve-effectif-606045e5-8": {"grade": "seconde", "age": "15–17 ans", "classe": "Seconde B", "classeId": "606045e5-44f3-463b-acee-617273c0882c", "ordinal": 52}, "eleve-effectif-0f59b9dd-6": {"grade": "seconde", "age": "15–17 ans", "classe": "Seconde A", "classeId": "0f59b9dd-590f-46cb-ab94-a23e4e66bb51", "ordinal": 53}, "eleve-effectif-0f59b9dd-7": {"grade": "seconde", "age": "15–17 ans", "classe": "Seconde A", "classeId": "0f59b9dd-590f-46cb-ab94-a23e4e66bb51", "ordinal": 54}, "eleve-effectif-0f59b9dd-8": {"grade": "seconde", "age": "15–17 ans", "classe": "Seconde A", "classeId": "0f59b9dd-590f-46cb-ab94-a23e4e66bb51", "ordinal": 55}, "eleve-effectif-ba67845c-3": {"grade": "terminale", "age": "15–17 ans", "classe": "Terminale B", "classeId": "ba67845c-80f3-40a7-a171-52309613d9c7", "ordinal": 56}, "eleve-effectif-ba67845c-4": {"grade": "terminale", "age": "15–17 ans", "classe": "Terminale B", "classeId": "ba67845c-80f3-40a7-a171-52309613d9c7", "ordinal": 57}, "eleve-effectif-ba67845c-5": {"grade": "terminale", "age": "15–17 ans", "classe": "Terminale B", "classeId": "ba67845c-80f3-40a7-a171-52309613d9c7", "ordinal": 58}, "eleve-effectif-ba67845c-6": {"grade": "terminale", "age": "15–17 ans", "classe": "Terminale B", "classeId": "ba67845c-80f3-40a7-a171-52309613d9c7", "ordinal": 59}, "eleve-effectif-ba67845c-7": {"grade": "terminale", "age": "15–17 ans", "classe": "Terminale B", "classeId": "ba67845c-80f3-40a7-a171-52309613d9c7", "ordinal": 60}, "eleve-effectif-ba67845c-8": {"grade": "terminale", "age": "15–17 ans", "classe": "Terminale B", "classeId": "ba67845c-80f3-40a7-a171-52309613d9c7", "ordinal": 61}, "eleve-effectif-bbf5c178-5": {"grade": "terminale", "age": "15–17 ans", "classe": "Terminale A", "classeId": "bbf5c178-bc4a-471b-afa3-50e5be7b73d2", "ordinal": 62}, "eleve-effectif-bbf5c178-6": {"grade": "terminale", "age": "15–17 ans", "classe": "Terminale A", "classeId": "bbf5c178-bc4a-471b-afa3-50e5be7b73d2", "ordinal": 63}, "eleve-effectif-bbf5c178-7": {"grade": "terminale", "age": "15–17 ans", "classe": "Terminale A", "classeId": "bbf5c178-bc4a-471b-afa3-50e5be7b73d2", "ordinal": 64}, "eleve-effectif-bbf5c178-8": {"grade": "terminale", "age": "15–17 ans", "classe": "Terminale A", "classeId": "bbf5c178-bc4a-471b-afa3-50e5be7b73d2", "ordinal": 65}};
for(const [alias,o] of Object.entries(classesRemplies)){
 const template=Object.values(schoolScenarios.students).find(x=>x.grade===o.grade);
 if(!template)throw Error("Programme de classe non disponible");
 const etats=["a-decouvrir","a-consolider","en-cours","acquis"];
 const notions=template.notions.map((n,i)=>{
  const stage=(i+o.ordinal)%4;
  return {...n,etat:etats[stage],score:stage===1?52+(i+o.ordinal)%24:stage===2?76+(i+o.ordinal)%13:stage===3?89+(i+o.ordinal)%12:null};
 });
 const mapEtat=new Map(notions.map(n=>[n.id,n.etat]));
 const programme=template.programme.map(x=>({...x,etat:mapEtat.get(x.notions[0])||x.etat}));
 schoolScenarios.students[alias]={...template,notions,programme,classe:o.classe,classeId:o.classeId};
}
schoolScenarios.students["enfant-foyer-elo"]={...schoolScenarios.students["enfant-lina"]};
for(const [alias,x] of Object.entries({"mix-ana":{"classe":"5e · Recette Auberive","classeId":"aee0378e-60bd-42c7-afa7-0338bbe29371"},"mix-noa":{"classe":"5e · Recette Rochesaule","classeId":"270f2526-0a40-474a-a262-5c888b9b6a48"},"mix-eden":{"classe":"5e · Recette Auberive","classeId":"aee0378e-60bd-42c7-afa7-0338bbe29371"},"mix-milo":{"classe":"5e · Recette Nacreval","classeId":"1047192c-c14a-4594-ac7a-e9c9ce636248"}}))schoolScenarios.students[alias]={...schoolScenarios.students["enfant-lina"],...x};

const schoolList=(a)=>Array.isArray(a)?a:[];
const schoolOwn=(o,k)=>Object.hasOwn(o,k);
const schoolFormat={
 CP:"CP",CE1:"CE1",CE2:"CE2",CM1:"CM1",CM2:"CM2","6e":"6e","5e":"5e","4e":"4e","3e":"3e",seconde:"Seconde",premiere:"Première",terminale:"Terminale"
};
const schoolResult=row=>{
 const score=Number.isInteger(row.reussis)&&row.total>0?{reussis:row.reussis,total:row.total}:null;
 let label;
 try{const p=JSON.parse(row.parametres||"{}");label=typeof p.libelle==="string"?p.libelle.slice(0,90):null;}catch{}
 return {origine:row.origine,titre:label||({evaluation:"Évaluation",objectif:"Objectif",defi:"Défi"}[row.type]||"Travail"),
   echeance:row.echeance||"",etat:row.statut==="archivee"?"archive":row.termine===1?"remis":row.debut_le?"en-cours":"a-faire",
   relu:row.relu===1,score,nomProfesseur:row.professeur||null};
};
for(const [alias,x] of Object.entries({"fe-nino":{"classe":"5e A · Rivemer · Maths","classeId":"fd70262f-ab1b-4946-acdd-e4fa34152262","grade":"5e","parent":true},"fe-celia":{"classe":"5e A · Rivemer · Maths","classeId":"fd70262f-ab1b-4946-acdd-e4fa34152262","grade":"5e","parent":false},"fe-ilan":{"classe":"5e A · Passebois · Français","classeId":"951e8465-ad18-43e3-a41d-e4af5641ce8a","grade":"5e","parent":true},"fe-eliott":{"classe":"4e B · Passebois · Maths","classeId":"15afa23e-470b-42bc-a253-1646bb23caab","grade":"4e","parent":false},"fe-lina":{"classe":"4e D · Ormebrume · SVT","classeId":"d8bf1cc8-4cc8-4a5a-a7f6-69b66ac93d17","grade":"4e","parent":true},"fe-ambre":{"classe":"4e C · Clairorme · SVT","classeId":"64d9a350-5712-48e3-a033-2f8ee8786e7a","grade":"4e","parent":false}}))schoolScenarios.students[alias]={...schoolScenarios.students[x.grade==="4e"?"enfant-noe":"enfant-lina"],grade:x.grade,classe:x.classe,classeId:x.classeId};
async function schoolSelect(db,q,...args){
 return schoolList((await db.prepare(q).bind(...args).all()).results);
}
async function schoolTravaux(db,child,prof=null,parentId=null){
 const family=prof?Promise.resolve([]):schoolSelect(db,`SELECT 'famille' AS origine,a.type,a.parametres,a.echeance,a.statut,
   r.reussis,r.total,r.termine,r.debut_le, EXISTS(SELECT 1 FROM maquette_relectures m
    WHERE m.origine='famille' AND m.eleve_id=f.enfant_id AND m.activite_id=a.id AND m.auteur_id=a.parent_id) AS relu
  FROM familles_liens f JOIN familles_activites a ON a.parent_id=f.parent_id AND (a.enfant_id=f.enfant_id OR a.enfant_id IS NULL)
  LEFT JOIN familles_resultats r ON r.activite_id=a.id AND r.enfant_id=f.enfant_id
  WHERE f.enfant_id=? AND (? IS NULL OR f.parent_id=?) ORDER BY a.echeance IS NULL,a.echeance,a.cree_le DESC LIMIT 200`,child,parentId,parentId);
 const teacher=schoolSelect(db,`SELECT 'classe' AS origine,a.type,a.parametres,a.echeance,a.statut,
   r.reussis,r.total,r.termine,r.debut_le,p.nom_affiche AS professeur, EXISTS(SELECT 1 FROM maquette_relectures m
    WHERE m.origine='professeur' AND m.eleve_id=e.eleve_id AND m.activite_id=a.id AND m.auteur_id=a.prof_id) AS relu
  FROM professeurs_eleves e JOIN professeurs_activites a ON a.prof_id=e.prof_id AND (a.eleve_id=e.eleve_id OR (a.classe_id IS NOT NULL AND a.classe_id=e.classe_id))
  LEFT JOIN professeurs_resultats r ON r.activite_id=a.id AND r.eleve_id=e.eleve_id
  LEFT JOIN professeurs_profils p ON p.compte_id=e.prof_id
  WHERE e.eleve_id=? AND (? IS NULL OR a.prof_id=?) ORDER BY a.echeance IS NULL,a.echeance,a.cree_le DESC LIMIT 200`,child,prof,prof);
 return (await Promise.all([family,teacher])).flat().map(schoolResult).sort((a,b)=>(a.echeance||"9999").localeCompare(b.echeance||"9999"));
}
// Les profils nés dans un foyer peuvent recevoir une classe après la création de leur programme.
async function schoolClasseActive(db,eleve,cfg){
 const configured=cfg?.classeId||null;
 const row=await db.prepare(`SELECT c.id,c.nom FROM professeurs_eleves e JOIN professeurs_classes c ON c.id=e.classe_id AND c.prof_id=e.prof_id
   WHERE e.eleve_id=? AND length(e.accord_version)>0
   ORDER BY CASE WHEN c.id=? THEN 0 WHEN c.niveau=? AND c.matiere='mathematiques' THEN 1 WHEN c.niveau=? THEN 2 ELSE 3 END,
   c.nom COLLATE NOCASE,c.id LIMIT 1`).bind(eleve,configured,cfg?.grade||null,cfg?.grade||null).first();
 if(!row)return null;
 if(configured===row.id&&cfg?.classe)return cfg.classe;
 const nom=typeof row.nom==="string"?row.nom.split(" · ",1)[0].trim():"";
 return nom||null;
}
async function schoolView(env,key){
 const account=personas[key].id, db=env.DB;
 const child=schoolOwn(schoolScenarios.students,key), parent=mixParentRole(key), support=key==="prof-soutien"||key==="parent-prof-t"||(typeof key==="string"&&mixNewPair(key)?.[1]===key);
 if(!child&&!parent&&!support)return personaJson({erreur:"suivi-non-autorise"},403);
 let roster;
 if(parent)roster=await schoolSelect(db,"SELECT enfant_id AS id,prenom AS nom FROM maquette_foyers_liens WHERE parent_id=? AND length(consentement_version)>0 ORDER BY prenom",account);
 else if(support)roster=await schoolSelect(db,"SELECT eleve_id AS id,pseudo AS nom FROM professeurs_eleves WHERE prof_id=? ORDER BY pseudo",account);
 else roster=[{id:account,nom:personas[key].name}];
 const byId=new Map(Object.keys(schoolScenarios.students).map(alias=>[personas[alias].id,alias]));
 const profiles=await Promise.all(roster.map(async r=>{
  const alias=byId.get(r.id), cfg=schoolScenarios.students[alias];
  if(!cfg)return {nom:r.nom,niveau:null,avancement:null,travaux:await schoolTravaux(db,r.id,support?account:null,parent?await foyerTravauxParent(db,key,r.id,account):null)};
  const original=alias==="enfant";
  const [travaux,notes,revisions]=await Promise.all([
   schoolTravaux(db,r.id,support?account:null,parent?await foyerTravauxParent(db,key,r.id,account):null),
   original?progressionNotionsMaquette(db,r.id).then(x=>x.json()):null,
   original?schoolSelect(db,"SELECT notion,prepare,essais,meilleur FROM maquette_programme_resultats WHERE compte_id=? ORDER BY notion",r.id):[]
  ]);
  const notions=original&&schoolList(notes?.notions).length?notes.notions.map(n=>({...n,etat:n.score>=89?"acquis":n.score>=76?"en-cours":"a-consolider"})):cfg.notions;
  const programme=original?{dedie:true,etapes:[],prepares:revisions.filter(a=>a.prepare===1).length,essais:revisions.reduce((n,a)=>n+a.essais,0),valides:revisions.filter(a=>a.meilleur>=2).length}:{
    dedie:false,etapes:cfg.programme
  };
  const labels=["a-decouvrir","a-consolider","en-cours","acquis"];
  const avancement=Object.fromEntries(labels.map(e=>[e,notions.filter(r=>r.etat===e).length]));
  const guide=parent?await familleGuideHistorique(db,r.id,account):null;
 const classe=await schoolClasseActive(db,r.id,cfg);
 return {nom:r.nom,niveau:schoolFormat[cfg.grade],tranche:cfg.age,notions,programme,avancement,travaux,classe,
    ...(parent?{guide,contactEnfant:r.id}:{}),
    matieres:cfg.matieres,total:cfg.total,simulation:true};
 }));
 const relation=child?(await schoolSelect(db,"SELECT 1 AS rattache FROM familles_liens WHERE enfant_id=?",account)).length>0:false;
 return personaJson({vue:parent?"parent":support?"soutien":"eleve",rattachementFamille:relation,profils:profiles,simulation:true});
}

/* Preproduction only. No provider credentials are exposed or inherited from production. */
const REAL_LIA_GATEWAY="kermiclab-dialogue-final-20261204";
const REAL_LIA_TEST="lia-preprod-20261206-v1";
const REAL_LIA_HAIKU="anthropic/claude-haiku-5.5";
const REAL_LIA_SONNET="anthropic/claude-sonnet-5.5";
const REAL_SCHEMA_NAMES=new Set(["reponse_lia","avis_agent"]);
const realNativeId=model=>model.replace(/^anthropic\//,"").replace(/\./g,"-");
const realSummary=text=>{
 const n=String(typeof text==="string"?text:"").normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().trim();
 return /^(?:(?:fais(?:-moi)?|donne(?:-moi)?|redige|prepare|propose(?:-moi)?|peux-tu (?:faire|donner|rediger|preparer)) (?:un |le )?)?(?:resume\b|resumer\b|synthetise\b|synthese\b)/.test(n);
};
async function realLiaReady(env,mode="haiku"){
 if(typeof env.LIA_REAL_AI?.run!=="function"||!["haiku","sonnet"].includes(mode))return false;
 try{
  const row=await env.DB.prepare("SELECT statut,resultat FROM maquette_lia_smoke WHERE id=?").bind(REAL_LIA_TEST).first();
  if(!["ok","echec"].includes(row?.statut))return false;
  const receipts=JSON.parse(row.resultat);
  const model=mode==="haiku"?REAL_LIA_HAIKU:REAL_LIA_SONNET;
  return Array.isArray(receipts)&&receipts.some(r=>r.mode===mode&&r.ok===true&&r.model===model);
 }catch{return false;}
}

async function realLiaPermission(env,key){
 // The configured pilot is a named adult fixture; don't inherit this grant in child sessions.
 if(key==="solo-ia"||key==="solo"){
  try{
   const plan=await mixOffresResolve(env,key);
   return plan?.forfait?.id==="solo-ia"&&plan.meters.some(q=>q.perimetre==="solo");
  }catch{return false;}
 }
 if(key!=="parent"||!personas[key])return false;
 try{
  return (await env.DB.prepare("SELECT 1 AS ok FROM maquette_lia_autorisations l JOIN attributions_roles r ON r.compte_id=l.compte_id AND r.type_compte='compte-local' WHERE l.compte_id=? AND l.actif=1 AND r.role_id='parent' AND r.niveau='recette-maquette'").bind(personas[key].id).first())?.ok===1;
 }catch{return false;}
}
function liaisonLia(env,summary=false){
 let attempts=0;const receipts=[];
 return {receipts,async run(_model,input){
  const format=input?.response_format?.json_schema;
  if(!REAL_SCHEMA_NAMES.has(format?.name)||!format.schema||format.schema.type!=="object")throw new Error("Schema Lia hors perimetre");
  if(++attempts>2)throw new Error("Limite des appels Lia");
  const source=Array.isArray(input.messages)?input.messages:[];
  const system=source.filter(x=>x.role==="system"&&typeof x.content==="string").map(x=>x.content).join("\n\n");
  const messages=source.filter(x=>["user","assistant"].includes(x.role)&&typeof x.content==="string").map(x=>({role:x.role,content:x.content}));
  if(!messages.length||messages.at(-1).role!=="user"||system.length+messages.reduce((n,x)=>n+x.content.length,0)>65000)throw new Error("Entree Lia invalide");
  const maxTokens=Math.max(1,Math.min(Number.isSafeInteger(input.max_tokens)?input.max_tokens:400,2500));
  const model=summary&&format.name==="reponse_lia"?REAL_LIA_SONNET:REAL_LIA_HAIKU;
  const raw=await env.LIA_REAL_AI.run(model,{
   system,messages,max_tokens:maxTokens,thinking:{type:"disabled"},
   output_config:{format:{type:"json_schema",schema:format.schema}}
  },{gateway:{id:REAL_LIA_GATEWAY,skipCache:true,collectLog:false},extraHeaders:{"cf-aig-skip-cache":"true","cf-aig-collect-log":"false","cf-aig-max-attempts":"1"}});
  const result=raw?.result?.content?raw.result:raw;
  const native=realNativeId(model);
  if(!Array.isArray(result?.content)||!(result.model===native||result.model===model||result.model?.startsWith(native+"-")))throw new Error("Modele Lia non confirme");
  const text=result.content.filter(c=>c.type==="text"&&typeof c.text==="string").map(c=>c.text).join("").trim();
  const refusal=result.stop_reason==="refusal", stop=result.stop_reason==="max_tokens"?"length":refusal?"content_filter":"stop";
  if(!text&&!refusal)throw new Error("Reponse Lia vide");
  receipts.push({modele:model,tokens:Number.isSafeInteger(result.usage?.output_tokens)?result.usage.output_tokens:null});
  return {choices:[{message:{content:text},finish_reason:stop}],usage:{prompt_tokens:result.usage?.input_tokens,completion_tokens:result.usage?.output_tokens}};
 }};
}
// Invoked by a temporary Cloudflare schedule only. The D1 claim limits it to
// two synthetic provider calls total; never reads a student or conversation.
async function sonderLiaRecette(env){
 if(typeof env.LIA_REAL_AI?.run!=="function")return;
 const claimed=await env.DB.prepare("INSERT INTO maquette_lia_smoke(id,statut) VALUES(?,'en-cours') ON CONFLICT(id) DO NOTHING").bind(REAL_LIA_TEST).run();
 if(claimed.meta?.changes!==1)return;
 const schema={type:"object",properties:{verdict:{type:"string",enum:["OK"]}},required:["verdict"],additionalProperties:false};
 const result=[];
 for(const summary of [false,true]){
  const mode=summary?"sonnet":"haiku";
  const adapter=liaisonLia(env,summary);
  try{
   const r=await adapter.run(null,{messages:[{role:"system",content:"Tu vérifies un raccordement technique. Rends l’objet JSON demandé."},{role:"user",content:"Indique le verdict OK."}],max_tokens:110,response_format:{type:"json_schema",json_schema:{name:"reponse_lia",schema}}});
   const ok=JSON.parse(r.choices[0].message.content)?.verdict==="OK";
   result.push({mode,ok,model:adapter.receipts[0]?.modele,tokens:adapter.receipts[0]?.tokens});
  }catch(error){
   const code=String(error?.message||"");
   const upstream=code.match(/\b(4\d\d|5\d\d|7\d{3}|8\d{3})\b/)?.[1]||null;
   result.push({mode,ok:false,upstream});
  }
 }
 await env.DB.prepare("UPDATE maquette_lia_smoke SET statut=?,resultat=?,controle_le=datetime('now') WHERE id=?").bind(result.every(r=>r.ok)?"ok":"echec",JSON.stringify(result),REAL_LIA_TEST).run();
}

/* Private preproduction: only bounded catalogue IDs under the authenticated synthetic account. */
let carnetCatalogue;
function carnetReferences(){
 return carnetCatalogue??=(async()=>{
  const data=K2["/maquette-parcours/carnet-index.js"];
  const bytes=Uint8Array.from(atob(data[1]),c=>c.charCodeAt(0));
  const txt=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
  const match=/^const careerPathsData=(\{[\s\S]+\});\s*$/.exec(txt);
  if(!match)throw Error("carnet-index");
  return JSON.parse(match[1]);
 })().catch(e=>{carnetCatalogue=null;throw e;});
}
function carnetAllowed(c,id){
 if(typeof id!=="string"||!Object.hasOwn(c.jobs,id))return null;
 const [,disc,topics]=c.jobs[id], pending=[...topics,...disc.flatMap(k=>c.disc[k]||[])], allowed=new Set();
 while(pending.length){
  const n=pending.pop();if(allowed.has(n)||!Object.hasOwn(c.title,n))continue;
  allowed.add(n);pending.push(...(c.title[n][4]||[]));
 }
 return allowed;
}
function carnetMutation(doc,a,c,revision){
 if(!a||typeof a!=="object"||Object.keys(a).some(k=>!["action","id","notion","entries"].includes(k)))return null;
 if(a.action==="import"){
  if(revision>0)return doc;
  if(!Array.isArray(a.entries)||a.entries.length>40)return null;
  const results=[];
  for(const x of a.entries){
   const valid=carnetAllowed(c,x?.id);
   if(!valid||results.some(j=>j.id===x.id))continue;
   const limit=c=>[...new Set(Array.isArray(c)?c.filter(n=>valid.has(n)):[])].slice(0,300);
   results.push({id:x.id,notion:valid.has(x.notion)?x.notion:"",seen:limit(x.seen),practiced:limit(x.practiced)});
  }
  return results;
 }
 const match=carnetAllowed(c,a.id);if(!match)return null;
 const old=doc.find(x=>x.id===a.id), rest=doc.filter(x=>x.id!==a.id);
 if(a.action==="remove")return old?rest:doc;
 if(a.action==="save"){
  if(old)return doc;
  if(doc.length>=40)return "complet";
  const n=match.has(a.notion)?a.notion:"";
  return [{id:a.id,notion:n,seen:n?[n]:[],practiced:[]},...doc];
 }
 if(!["view","practice"].includes(a.action)||!match.has(a.notion))return null;
 if(!old)return doc;
 const n=a.notion, practiced=a.action==="practice"?[n,...old.practiced.filter(x=>x!==n)].slice(0,300):old.practiced;
 if(old.notion===n&&old.seen.includes(n)&&practiced.length===old.practiced.length&&practiced.every(x=>old.practiced.includes(x)))return doc;
 return [{...old,notion:n,seen:[n,...old.seen.filter(x=>x!==n)].slice(0,300),practiced},...rest];
}
async function carnetRecette(request,db,account){
 const load=()=>db.prepare("SELECT document,revision FROM maquette_carnets_metiers WHERE compte_id=?").bind(account).first();
 if(request.method==="GET"){
  const row=await load();
  const projet=await db.prepare("SELECT document FROM maquette_recette_orientation_personnelle WHERE compte_id=? AND origine='demo-amorcage'").bind(account).first().catch(()=>null);
  return personaJson({entries:row?JSON.parse(row.document):[],revision:row?.revision||0,...(projet?{orientation:JSON.parse(projet.document)}:{})});
 }
 if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")return personaJson({erreur:"json-requis"},415);
 let body;
 try{
  const reader=request.body?.getReader();if(!reader)return personaJson({erreur:"donnees-invalides"},400);
  const dec=new TextDecoder("utf-8",{fatal:true});let all="",count=0;
  for(;;){const {done,value}=await reader.read();if(done)break;
   count+=value.byteLength;if(count>49152){await reader.cancel();return personaJson({erreur:"trop-volumineux"},413);}
   all+=dec.decode(value,{stream:true});
  }
  body=JSON.parse(all+dec.decode());
 }catch{return personaJson({erreur:"donnees-invalides"},400);}
 const c=await carnetReferences();
 for(let i=0;i<4;i++){
  const row=await load(), revision=row?.revision||0, doc=row?JSON.parse(row.document):[];
  const result=carnetMutation(doc,body,c,revision);
  if(result===null)return personaJson({erreur:"donnees-invalides"},400);
  if(result==="complet")return personaJson({erreur:"carnet-complet"},409);
  if(result===doc)return personaJson({entries:doc,revision});
  const js=JSON.stringify(result);
  const write=row?
   await db.prepare("UPDATE maquette_carnets_metiers SET revision=?,document=? WHERE compte_id=? AND revision=?").bind(revision+1,js,account,revision).run():
   await db.prepare("INSERT INTO maquette_carnets_metiers(compte_id,revision,document) VALUES(?,1,?) ON CONFLICT(compte_id) DO NOTHING").bind(account,js).run();
  if(write.meta.changes===1)return personaJson({entries:result,revision:revision+1});
 }
 return personaJson({erreur:"carnet-concurrent"},409);
}

/* Private test parent only, authorized by the existing persona API before entering this route. */
/* Private test parent only, authorized by the existing persona API before entering this route. */
async function gestionFamilleRecette(request,db,account){
 if(request.method==="GET"){
  const r=await db.prepare(`SELECT l.enfant_id AS id,l.prenom,l.tranche_age,l.lie_le,l.recherche_web,p.revision,p.alias,p.rythme,p.mode
   FROM maquette_foyers_liens l LEFT JOIN maquette_famille_preferences p ON p.parent_id=l.parent_id AND p.enfant_id=l.enfant_id
   WHERE l.parent_id=? ORDER BY l.prenom,l.enfant_id LIMIT 20`).bind(account).all();
  return personaJson({enfants:(r.results||[]).map(x=>({id:x.id,prenom:x.prenom,trancheAge:x.tranche_age,lieLe:x.lie_le,reglageWeb:x.recherche_web===1,revision:x.revision||0,alias:x.alias||"",rythme:x.rythme||15,mode:x.mode||"ensemble"}))});
 }
 if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")return personaJson({erreur:"json-requis"},415);
 let body;
 try{
  const reader=request.body?.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});if(!reader)throw Error();
  let total=0,data="";
  for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;
   if(total>2048){await reader.cancel();return personaJson({erreur:"trop-volumineux"},413);}
   data+=decoder.decode(value,{stream:true});
  }
  body=JSON.parse(data+decoder.decode());
 }catch{return personaJson({erreur:"famille-valeurs-invalides"},400);}
 const modes=["ensemble","autonome","alternance"], p=body;
 if(!p||Object.keys(p).length!==5||typeof p.id!=="string"||!/^[-a-f0-9]{36}$/.test(p.id)||!Number.isInteger(p.revision)||p.revision<0||p.revision>1000000||typeof p.alias!=="string"||![10,15,20,25,30].includes(p.rythme)||!modes.includes(p.mode))return personaJson({erreur:"famille-valeurs-invalides"},400);
 const alias=p.alias.trim().normalize("NFC").replace(/\s+/g," ");
 if(alias.length>24||alias&&!/^[\p{L}][\p{L}\p{M} .’'-]*$/u.test(alias))return personaJson({erreur:"famille-alias-invalide"},400);
 const link=await db.prepare("SELECT 1 AS ok FROM maquette_foyers_liens WHERE parent_id=? AND enfant_id=?").bind(account,p.id).first();
 if(!link)return personaJson({erreur:"famille-hors-perimetre"},404);
 const revision=p.revision+1;
 const r=p.revision===0?await db.prepare(`INSERT INTO maquette_famille_preferences(parent_id,enfant_id,revision,alias,rythme,mode)
    SELECT parent_id,enfant_id,1,?,?,? FROM maquette_foyers_liens WHERE parent_id=? AND enfant_id=?
    ON CONFLICT(parent_id,enfant_id) DO NOTHING`).bind(alias,p.rythme,p.mode,account,p.id).run():
  await db.prepare(`UPDATE maquette_famille_preferences SET revision=?,alias=?,rythme=?,mode=?
   WHERE parent_id=? AND enfant_id=? AND revision=?
   AND EXISTS(SELECT 1 FROM maquette_foyers_liens l WHERE l.parent_id=? AND l.enfant_id=?)`).bind(revision,alias,p.rythme,p.mode,account,p.id,p.revision,account,p.id).run();
 if(r.meta.changes!==1)return personaJson({erreur:"famille-conflit"},409);
 return personaJson({id:p.id,revision,alias,rythme:p.rythme,mode:p.mode});
}
const familleControlsDefault={texte:"standard",contraste:false,animations:false};
const familleControlsText=["standard","agrandi","tres-grand"];
const familleKid=key=>Object.hasOwn(schoolScenarios.students,key);
const familleControlsAppearance=x=>({texte:familleControlsText.includes(x?.texte)?x.texte:"standard",contraste:x?.contraste===1,animations:x?.animations===1});
const familleControlsLink="length(l.consentement_version)>0";
async function familleIAAccord(db,kid){
 const r=await db.prepare(`SELECT COUNT(*) AS liens,COALESCE(SUM(CASE WHEN c.ia=1 THEN 1 ELSE 0 END),0) AS accords FROM maquette_foyers_liens l
 LEFT JOIN maquette_famille_controles c ON c.parent_id=l.parent_id AND c.enfant_id=l.enfant_id
 WHERE l.enfant_id=? AND ${familleControlsLink}`).bind(kid).first();
 return r?.liens>0&&r.accords===r.liens;
}
async function familleIAOffre(db,kid){
 if(await programmeOffer(db,kid))return true;
 const key=Object.keys(personas).find(k=>personas[k].id===kid&&familleKid(k));
 return key?Boolean((await mixOffresResolve({DB:db},key))?.meters.length):false;
}
async function familleIAMineur(db,kid){return await programmeOffer(db,kid)&&await familleIAAccord(db,kid);}
async function familleEffectiveAppearance(db,kid){
 const r=await db.prepare(`SELECT c.texte,c.contraste,c.animations FROM maquette_foyers_liens l JOIN maquette_famille_controles c ON c.parent_id=l.parent_id AND c.enfant_id=l.enfant_id
 WHERE l.enfant_id=? AND ${familleControlsLink} ORDER BY c.modifie DESC,c.parent_id LIMIT 1`).bind(kid).first();
 return familleControlsAppearance(r);
}
async function familleControlsOne(db,account,id,row){
 const [offreIA,accordGlobal,apparence]=await Promise.all([familleIAOffre(db,id),familleIAAccord(db,id),familleEffectiveAppearance(db,id)]);
 return {id,revision:row?.revision||0,...apparence,ia:row?.ia===1,offreIA,accordGlobal,iaAutorisee:offreIA&&accordGlobal};
}
async function familleControls(request,db,key){
 const account=personas[key].id;
 if(!mixParentRole(key)){
  if(request.method!=="GET"||!familleKid(key))return personaJson({erreur:"famille-hors-perimetre"},403);
  return personaJson(await familleEffectiveAppearance(db,account));
 }
 if(request.method==="GET"){
  const r=await db.prepare(`SELECT l.enfant_id AS id,c.revision,c.ia FROM maquette_foyers_liens l LEFT JOIN maquette_famille_controles c ON c.parent_id=l.parent_id AND c.enfant_id=l.enfant_id
    WHERE l.parent_id=? AND ${familleControlsLink} ORDER BY l.prenom LIMIT 20`).bind(account).all();
  return personaJson({enfants:await Promise.all(r.results.map(x=>familleControlsOne(db,account,x.id,x)))});
 }
 const p=await programmePayload(request);
 if(!p||Object.keys(p).length!==6||typeof p.id!=="string"||!/^[-a-f0-9]{36}$/.test(p.id)||!Number.isSafeInteger(p.revision)||p.revision<0||
  !familleControlsText.includes(p.texte)||[p.contraste,p.animations,p.ia].some(x=>typeof x!=="boolean"))return personaJson({erreur:"famille-valeurs-invalides"},400);
 const link=await db.prepare(`SELECT c.revision,c.ia FROM maquette_foyers_liens l LEFT JOIN maquette_famille_controles c ON c.parent_id=l.parent_id AND c.enfant_id=l.enfant_id
    WHERE l.parent_id=? AND l.enfant_id=? AND ${familleControlsLink}`).bind(account,p.id).first();
 if(!link)return personaJson({erreur:"famille-hors-perimetre"},404);
 if(p.ia&&link.ia!==1&&!await familleIAOffre(db,p.id))return personaJson({erreur:"famille-ia-hors-offre"},403);
 const tuple=[p.texte,Number(p.contraste),Number(p.animations),Number(p.ia),Date.now()];
 const result=p.revision===0?await db.prepare(`INSERT INTO maquette_famille_controles(parent_id,enfant_id,revision,texte,contraste,animations,ia,modifie)
    SELECT l.parent_id,l.enfant_id,1,?,?,?,?,? FROM maquette_foyers_liens l WHERE l.parent_id=? AND l.enfant_id=? AND ${familleControlsLink}
    ON CONFLICT(parent_id,enfant_id) DO NOTHING`).bind(...tuple,account,p.id).run():
  await db.prepare(`UPDATE maquette_famille_controles SET revision=revision+1,texte=?,contraste=?,animations=?,ia=?,modifie=?
    WHERE parent_id=? AND enfant_id=? AND revision=? AND EXISTS(SELECT 1 FROM maquette_foyers_liens l WHERE l.parent_id=? AND l.enfant_id=? AND ${familleControlsLink})`)
    .bind(...tuple,account,p.id,p.revision,account,p.id).run();
 if(result.meta.changes!==1)return personaJson({erreur:"famille-conflit"},409);
 return personaJson(await familleControlsOne(db,account,p.id,{revision:p.revision+1,ia:Number(p.ia)}));
}
async function familleGuideHistorique(db,child,parent,now=new Date()){
 const today=programmeDay(now);
 const from=new Date(today+"T12:00:00Z");
 const move=(d,n)=>new Date(+d+n*86400000).toISOString().slice(0,10);
 const monday=new Date(+from-((from.getUTCDay()+6)%7)*86400000);
 const semaines=[0,-7,-14].map((n,i)=>({debut:move(monday,n),fin:move(monday,n+6),encours:i===0,prevu:null,termine:null,demo:null}));
 const sum=(slot,key,minutes)=>{
  if(!Number.isSafeInteger(minutes)||minutes<1||minutes>720)return;
  const x=slot[key]??={minutes:0,seances:0};x.minutes+=minutes;x.seances++;
 };
 const guard="EXISTS(SELECT 1 FROM maquette_foyers_liens l WHERE l.enfant_id=? AND l.parent_id=? AND length(l.consentement_version)>0)";
 const authority=await db.prepare("SELECT 1 AS ok WHERE "+guard).bind(child,parent).first();
 if(!authority?.ok)return {jour:today,chargeConnue:false,jours:[]};
 const [r,a,forecast]=await Promise.all([
  db.prepare("SELECT document FROM maquette_agendas WHERE compte_id=? AND "+guard).bind(child,child,parent).first(),
  db.prepare(`SELECT CASE WHEN e.jour>=? THEN 0 WHEN e.jour>=? THEN 1 ELSE 2 END AS semaine,
   COUNT(*) AS seances,ROUND(SUM(e.fin_ms-e.debut_ms)/60000.0) AS minutes
   FROM maquette_recette_progression_evenements e WHERE e.compte_id=? AND e.origine='demo-amorcage' AND e.categorie='personnel'
   AND e.jour BETWEEN ? AND ? AND e.fin_ms<=? AND (e.fin_ms-e.debut_ms) BETWEEN 60000 AND 43200000 AND `+guard+" GROUP BY semaine")
   .bind(semaines[0].debut,semaines[1].debut,child,semaines[2].debut,today,+now,child,parent).all().catch(()=>null),
  db.prepare("SELECT COUNT(*) seances,COALESCE(SUM(minutes),0) minutes FROM maquette_recette_agenda_complements WHERE compte_id=? AND origine='demo-amorcage' AND categorie='personnel' AND jour BETWEEN ? AND ? AND "+guard)
   .bind(child,today,move(from,6),child,parent).first().catch(()=>null)
 ]);
 let items=null;
 try{const x=JSON.parse(r?.document)?.seances;if(Array.isArray(x))items=x;}catch{}
 const slots=new Map(Array.from({length:7},(_,i)=>[move(from,i),{seances:0,minutes:0}]));
 let chargeConnue=!!items;
 for(const s of items||[]){
  const day=typeof s?.slot==="string"?s.slot.slice(0,10):"";
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day))continue;
  const w=semaines.find(w=>day>=w.debut&&day<=w.fin&&day<=today);
  if(w){sum(w,"prevu",s.duration);if(s.done===true)sum(w,"termine",s.actual);}
  const f=slots.get(day);
  if(f&&s.done!==true){
   if(!Number.isInteger(s.duration)||s.duration<1||s.duration>360){chargeConnue=false;continue;}
   f.seances++;f.minutes+=s.duration;
  }
 }
 for(const d of a?.results||[]){
  if(semaines[d.semaine]&&Number.isSafeInteger(d.seances)&&d.seances>0&&Number.isSafeInteger(d.minutes)&&d.minutes>0)semaines[d.semaine].demo={minutes:d.minutes,seances:d.seances};
 }
 return {jour:today,chargeConnue,jours:chargeConnue?[...slots].map(([date,x])=>({date,...x})):[],
  historiqueCharge:{semaines,demoDisponible:a!==null},previsionDemo:forecast?.seances>0?forecast:null};
}

async function familleGuide(db,child,now=new Date()){
 const today=programmeDay(now);
 const horizon=new Date(today+"T12:00:00Z");
 const slots=new Map(Array.from({length:7},(_,i)=>[new Date(+horizon+i*86400000).toISOString().slice(0,10),{seances:0,minutes:0}]));
 const r=await db.prepare("SELECT document FROM maquette_agendas WHERE compte_id=?").bind(child).first();
 if(!r?.document)return {jour:today,chargeConnue:false,jours:[]};
 try{
  const items=JSON.parse(r.document)?.seances;if(!Array.isArray(items))return {jour:today,chargeConnue:false,jours:[]};
  for(const s of items){
   const day=typeof s?.slot==="string"?s.slot.slice(0,10):"",tot=slots.get(day);
   if(!tot||s.done===true)continue;
   if(!Number.isInteger(s.duration)||s.duration<1||s.duration>360)return {jour:today,chargeConnue:false,jours:[]};
   tot.seances++;tot.minutes+=s.duration;
  }
  return {jour:today,chargeConnue:true,jours:[...slots].map(([date,x])=>({date,...x}))};
 }catch{return {jour:today,chargeConnue:false,jours:[]};}
}

async function familleEchanges(request,db,key){
 const account=personas[key].id, parent=mixParentRole(key), role=parent?"parent":"professeur";
 if(!parent&&!mixProfRole(key))return personaJson({erreur:"echanges-hors-perimetre"},403);
 const from=" FROM professeurs_eleves e JOIN professeurs_profils pf ON pf.compte_id=e.prof_id LEFT JOIN professeurs_classes c ON c.id=e.classe_id AND c.prof_id=e.prof_id ";
 const valid=id=>typeof id==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);
 if(request.method!=="GET"){
  if(!parent||request.method!=="POST")return personaJson({erreur:"validation-hors-perimetre"},403);
  const x=await lirePetitJson(request,512).catch(()=>null);
  if(!x||Object.keys(x).sort().join()!=="decision,enfant,prof"||!valid(x.enfant)||!valid(x.prof)||!["accepte","refuse"].includes(x.decision))return personaJson({erreur:"decision-invalide"},400);
  const r=await db.prepare("INSERT INTO maquette_recette_accords_professeurs(enfant_id,prof_id,parent_id,decision,decision_le,origine) SELECT e.eleve_id,e.prof_id,?,?,date('now','+4 hours'),'parent-recette' FROM professeurs_eleves e WHERE e.eleve_id=? AND e.prof_id=? AND length(e.accord_version)>0 AND ? IN ("+parentagesProfSQL+") ON CONFLICT(enfant_id,prof_id,parent_id) DO UPDATE SET decision=excluded.decision,decision_le=excluded.decision_le,origine=excluded.origine WHERE maquette_recette_accords_professeurs.decision<>excluded.decision").bind(account,x.decision,x.enfant,x.prof,account).run();
  if(!r.meta.changes){
   const same=await db.prepare("SELECT 1 AS ok FROM professeurs_eleves e WHERE e.eleve_id=? AND e.prof_id=? AND length(e.accord_version)>0 AND ? IN ("+parentagesProfSQL+") AND EXISTS(SELECT 1 FROM maquette_recette_accords_professeurs a WHERE a.enfant_id=e.eleve_id AND a.prof_id=e.prof_id AND a.parent_id=? AND a.decision=?)").bind(x.enfant,x.prof,account,account,x.decision).first();
   if(!same?.ok)return personaJson({erreur:"validation-hors-perimetre"},403);
  }
  return personaJson({enregistre:true});
 }
 if(!parent){
  const r=await db.prepare("SELECT e.eleve_id AS enfant,e.prof_id AS prof,e.pseudo AS prenom,c.nom AS classe "+from+" WHERE e.prof_id=? AND length(e.accord_version)>0 AND "+accordProfCompletSQL+" ORDER BY e.pseudo LIMIT 120").bind(account).all();
  return personaJson({role,contacts:r.results.map(x=>({...x,actif:true}))});
 }
 const r=await db.prepare("SELECT DISTINCT e.eleve_id AS enfant,e.prof_id AS prof,e.pseudo AS prenom,pf.nom_affiche AS nomProf,c.nom AS classe, (SELECT COUNT(*) FROM ("+parentagesProfSQL+")) AS requis,(SELECT COUNT(*) "+votesProfSQL+") AS approuves,n.decision AS maDecision,n.decision_le AS maDate,n.origine AS origine"+from+
 " JOIN maquette_foyers_liens l ON l.enfant_id=e.eleve_id AND l.parent_id=? AND length(l.consentement_version)>0 LEFT JOIN maquette_recette_accords_professeurs n ON n.enfant_id=e.eleve_id AND n.prof_id=e.prof_id AND n.parent_id=l.parent_id WHERE length(e.accord_version)>0 ORDER BY e.pseudo,pf.nom_affiche LIMIT 120").bind(account).all();
 return personaJson({role,contacts:r.results.map(x=>({...x,actif:x.requis>0&&x.approuves===x.requis}))});
}

/* Catalogue de recette, partagé avec le Worker. Les plafonds ne sont pas des droits consommables. */
const financePlans=Object.freeze([
 {id:"gratuit",name:"Gratuit",cents:0,tag:"Sans IA",desc:"Notions et parcours sans IA."},
 {id:"solo-base",name:"Solo sans IA",cents:99,tag:"Sans IA",desc:"Pour un compte individuel."},
 {id:"solo-ia",name:"Solo avec IA",cents:499,tag:"IA selon l’offre",desc:"Pour progresser avec l’appui de l’IA.",quotas:{solo:60}},
 {id:"parent",name:"Parent",cents:799,tag:"3 enfants inclus",desc:"Accompagnement familial et IA selon l’offre.",family:true,quotas:{parent:150}},
 {id:"enseignant",name:"Enseignant",cents:2499,tag:"IA selon l’offre",desc:"Préparer et suivre le travail de tes élèves.",quotas:{enseignant:500}},
 {id:"parent-prof",name:"Parent + Enseignant",cents:2999,tag:"Formule groupée",desc:"Les deux accès sur un compte. 3 enfants inclus.",family:true,quotas:{parent:150,enseignant:500}}
]);
const financePlan=id=>financePlans.find(p=>p.id===id)||null;
function financeQuote(id,cycle,count){
 const p=financePlan(id);
 if(!p||!["mensuel","annuel"].includes(cycle)||p.family&&(!Number.isInteger(count)||count<1||count>50))return null;
 const factor=cycle==="annuel"?10:1, extra=p.family?Math.max(0,count-3):0;
 const base=p.cents*factor,supplement=extra*99*factor;
 return {id,cycle,count:p.family?count:0,extra,factor,base,supplement,total:base+supplement,name:p.name,quotas:{...p.quotas}};
}

// Simulation de recette seulement : cette table n’est lue par aucun contrôle de rôle, d’accès ou de quota réel.
const offreRecetteTable="maquette_offres_recette";
const offreRecetteHash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,"0")).join("");
const offreRecetteJeton=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");
const offreRecetteErreur=(erreur,status)=>personaJson({erreur},status);
const offreRecetteEtat=r=>personaJson({revision:r?.revision??0,forfait:r?.forfait?JSON.parse(r.forfait):null});
const offreRecetteShape=(p,noms)=>p!==null&&typeof p==="object"&&!Array.isArray(p)&&Object.keys(p).length===noms.length&&noms.every(k=>Object.hasOwn(p,k));

async function offresRecette(request,env,key){
 if(!Object.hasOwn(personas,key))return offreRecetteErreur("offre-recette-reservee",403);
 const who=personas[key],account=who.id,db=env.DB;
 if(!mixAdult(key))return offreRecetteErreur("offre-recette-reservee",403);
 if(request.method==="GET"){
  const row=await db.prepare(`SELECT revision,forfait FROM ${offreRecetteTable} WHERE compte_id=?`).bind(account).first();
  return offreRecetteEtat(row);
 }
 if(request.method!=="POST")return offreRecetteErreur("offre-methode-invalide",405);
 const p=await programmePayload(request);
 if(p?.action==="valider-simulation"){
  if(!offreRecetteShape(p,["action","id","cycle","count","revision"])||
    typeof p.id!=="string"||typeof p.cycle!=="string"||!Number.isSafeInteger(p.count)||p.count<0||p.count>50||
    !Number.isSafeInteger(p.revision)||p.revision<0)return offreRecetteErreur("offre-choix-invalide",400);
  const devis=financeQuote(p.id,p.cycle,p.count);
  if(!devis)return offreRecetteErreur("offre-choix-invalide",400);
  const jeton=offreRecetteJeton(),hash=await offreRecetteHash(jeton);
  const expire=Math.floor(Date.now()/1000)+600, snapshot=JSON.stringify(devis);
  // Vérifie la révision même si une autre confirmation arrive pendant la validation.
  const row=await db.prepare(`INSERT INTO ${offreRecetteTable}(compte_id,revision,attente_jeton_hash,attente_expire,attente_devis)
     SELECT ?,0,?,?,? WHERE ?=0 OR EXISTS(SELECT 1 FROM ${offreRecetteTable} WHERE compte_id=? AND revision=?)
     ON CONFLICT(compte_id) DO UPDATE SET attente_jeton_hash=excluded.attente_jeton_hash,
       attente_expire=excluded.attente_expire,attente_devis=excluded.attente_devis
     WHERE ${offreRecetteTable}.revision=?
     RETURNING revision`).bind(account,hash,expire,snapshot,p.revision,account,p.revision,p.revision).first();
  if(!row)return offreRecetteErreur("offre-conflit",409);
  return personaJson({jeton});
 }
 if(p?.action==="changer-forfait"){
  if(!offreRecetteShape(p,["action","jeton"])||typeof p.jeton!=="string"||!/^[a-f0-9]{64}$/.test(p.jeton))
   return offreRecetteErreur("offre-jeton-invalide",400);
  const hash=await offreRecetteHash(p.jeton);
  const now=Math.floor(Date.now()/1000);
  const attente=await db.prepare(`SELECT revision,attente_devis FROM ${offreRecetteTable}
    WHERE compte_id=? AND attente_jeton_hash=? AND attente_expire>?`).bind(account,hash,now).first();
  if(!attente)return offreRecetteErreur("offre-simulation-invalide",409);
  const devis=JSON.parse(attente.attente_devis), confirme=financeQuote(devis.id,devis.cycle,devis.count);
  if(!confirme||JSON.stringify(confirme)!==attente.attente_devis)return offreRecetteErreur("offre-simulation-invalide",409);
  // CAS + consommation du jeton par la même requête : ni rejeu ni double changement.
  const row=await db.prepare(`UPDATE ${offreRecetteTable}
    SET forfait=attente_devis,revision=revision+1,attente_jeton_hash=NULL,attente_expire=NULL,attente_devis=NULL
    WHERE compte_id=? AND revision=? AND attente_jeton_hash=? AND attente_expire>? AND attente_devis=?
    RETURNING revision,forfait`).bind(account,attente.revision,hash,Math.floor(Date.now()/1000),attente.attente_devis).first();
  if(!row)return offreRecetteErreur("offre-simulation-invalide",409);
  return offreRecetteEtat(row);
 }
 return offreRecetteErreur("offre-action-invalide",400);
}

const mixNewPairs={...{"fe-maya-p":["fe-maya-p","fe-maya-t"],"fe-maya-t":["fe-maya-p","fe-maya-t"],"fe-salome-p":["fe-salome-p","fe-salome-t"],"fe-salome-t":["fe-salome-p","fe-salome-t"],"fe-yanis-p":["fe-yanis-p","fe-yanis-t"],"fe-yanis-t":["fe-yanis-p","fe-yanis-t"],"fe-zoe-p":["fe-zoe-p","fe-zoe-t"],"fe-zoe-t":["fe-zoe-p","fe-zoe-t"]},"mix-camille-p":["mix-camille-p","mix-camille-t"],"mix-camille-t":["mix-camille-p","mix-camille-t"],"mix-morgan-p":["mix-morgan-p","mix-morgan-t"],"mix-morgan-t":["mix-morgan-p","mix-morgan-t"]};
const mixNewPair=key=>Object.hasOwn(mixNewPairs,key)?mixNewPairs[key]:null;
const mixParentRole=key=>key==="parent"||key==="parent-prof-p"||key==="parent-foyer-a"||key==="parent-foyer-b"||key==="mix-sacha"||key==="fe-amir"||(typeof key==="string"&&mixNewPair(key)?.[0]===key);
const mixProfRole=key=>personas[key]?.role==="prof";
const mixDual=key=>key==="parent-prof-p"||key==="parent-prof-t"||!!mixNewPair(key);
const mixAdult=key=>mixParentRole(key)||mixProfRole(key)||["solo","solo-base","solo-ia","solo-gratuit"].includes(key);
const mixCompartment=key=>key==="parent-prof-p"||(typeof key==="string"&&mixNewPair(key)?.[0]===key)?"parent":key==="parent-prof-t"||(typeof key==="string"&&mixNewPair(key)?.[1]===key)?"enseignant":undefined;
const mixScenarioTitles={"parent-prof-p":"Parent et Professeur · Famille","parent-prof-t":"Parent et Professeur · Enseigner","solo":"Solo de recette historique","solo-gratuit":"Solo témoin Gratuit","solo-base":"Solo sans IA · Robin","solo-ia":"Solo avec IA · Alex","enfant-mix-famille":"Maë · élève rattachée au foyer","eleve-mix-classe":"Lou · élève rattaché à la classe"};

const foyerSecond=key=>key==="parent-foyer-b"||["fe-yanis-p","fe-yanis-t","fe-zoe-p","fe-zoe-t"].includes(key);
const foyerLead=key=>key==="parent-foyer-a";
const foyerKind=Object.freeze({
 parent:"Famille monoparentale", "parent-prof-p":"Famille monoparentale",
 "parent-foyer-a":"Famille avec deux parents", "parent-foyer-b":"Famille avec deux parents",
 "enfant-foyer-elo":"Enfant du foyer à deux parents"
});
// A second parent's reads are based on their own authenticated account and an approved live stage link.
// Authoring/review mutations remain on the existing single-primary application path.
async function foyerLireTravaux(db,compte){
 // The activity owner, child, consent on both links and result child must all match.
 const query=await db.prepare(`SELECT a.id,a.enfant_id AS cible,a.type,a.parametres,a.echeance,a.statut,
   c.enfant_id AS enfant,r.enfant_id AS resultat,r.reussis,r.total,r.meilleur,r.termine
  FROM maquette_foyers_coparents c
  JOIN familles_liens l ON l.enfant_id=c.enfant_id AND l.parent_id=c.parent_reference
  JOIN familles_activites a ON a.parent_id=c.parent_reference AND (a.enfant_id=c.enfant_id OR a.enfant_id IS NULL)
  LEFT JOIN familles_resultats r ON r.activite_id=a.id AND r.enfant_id=c.enfant_id
  WHERE c.parent_id=? AND length(c.consentement_version)>0 AND length(l.consentement_version)>0
  ORDER BY a.statut='archivee',a.echeance IS NULL,a.echeance,a.cree_le DESC,a.id,c.enfant_id
  LIMIT 400`).bind(compte).all();
 const activites=new Map(),resultats=[];
 for(const a of query.results||[]){
  if(!activites.has(a.id)){
   let titre;
   try{const p=JSON.parse(a.parametres);if(typeof p?.libelle==="string")titre=p.libelle.trim().slice(0,90);}catch{}
   activites.set(a.id,{id:a.id,enfantId:a.cible??null,famille:a.cible==null,type:a.type,parametres:titre?{libelle:titre}:{},echeance:a.echeance,statut:a.statut});
  }
  if(a.resultat===a.enfant)resultats.push({activite:a.id,eleve:a.enfant,reussis:a.reussis,total:a.total,meilleur:a.meilleur,termine:a.termine===1});
 }
 return {activites:[...activites.values()],resultats};
}
async function foyerRead(request,db,key,pair){
 if(!foyerSecond(key))return null;
 const acct=personas[key].id;
 if(pair==="GET /api/famille/moi"||pair==="GET /api/famille/tableau"){
  const r=await db.prepare(`SELECT enfant_id AS id,prenom,tranche_age AS trancheAge FROM maquette_foyers_liens
   WHERE parent_id=? AND length(consentement_version)>0 ORDER BY prenom`).bind(acct).all();
  const enfants=r.results||[];
  if(pair==="GET /api/famille/moi")return personaJson({parent:enfants.length>0,enfant:null,enfants:enfants.length});
  if(!mixParentRole(key))return personaJson({erreur:"famille-hors-perimetre"},403);
  const travaux=await foyerLireTravaux(db,acct);
  return personaJson({enfants,...travaux,coparent:true});
 }
 if(["GET /api/famille/mes-cahiers","GET /api/famille/mes-activites"].includes(pair))
  return personaJson({activites:[],resultats:[],cahiers:[]});
 if(/^(?:POST|PUT) \/api\/famille\//.test(pair)||pair==="PUT /maquette/relectures")
  return personaJson({erreur:"foyer-relecture-seule"},403);
 return null;
}
async function foyerTravauxParent(db,key,child,account){
 if(!foyerSecond(key))return account;
 return (await db.prepare(`SELECT c.parent_reference AS id FROM maquette_foyers_coparents c
     JOIN familles_liens l ON l.enfant_id=c.enfant_id AND l.parent_id=c.parent_reference
     WHERE c.enfant_id=? AND c.parent_id=? AND length(c.consentement_version)>0 AND length(l.consentement_version)>0`).bind(child,account).first())?.id||account;
}
// Synthetic preproduction only. Never map this state to a provider, a live role or a commercial subscription.
const mixNames=['solo','parent','enseignant'];
const mixMonth=(time=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Indian/Reunion',year:'numeric',month:'2-digit'}).format(time);
const mixLinks={parent:`SELECT 1 FROM maquette_foyers_liens l WHERE l.parent_id=r.compte_id AND l.enfant_id=r.enfant_id AND length(l.consentement_version)>0`,enseignant:`SELECT 1 FROM professeurs_eleves e WHERE e.prof_id=r.compte_id AND e.eleve_id=r.enfant_id AND length(e.accord_version)>0`};
function mixQuote(raw){
 try{const q=JSON.parse(raw);return q&&financeQuote(q.id,q.cycle,q.count)||null;}catch{return null;}
}
function mixLimit(q,n){const value=q?.quotas?.[n];return Number.isSafeInteger(value)&&value>0&&value<=5000?value:0;}
async function mixOffresResolve(env,key){
 if(!Object.hasOwn(personas,key))return null;
 const db=env.DB,actor=personas[key].id,kid=familleKid(key),periode=mixMonth();
 const gratuit=financeQuote('gratuit','mensuel',0);
 if(!kid){
  const row=await db.prepare('SELECT forfait FROM maquette_offres_recette WHERE compte_id=?').bind(actor).first();
  const forfait=mixQuote(row?.forfait)||gratuit;
  const meters=mixNames.map(perimetre=>({perimetre,payeur:actor,total:mixLimit(forfait,perimetre),plafond:mixLimit(forfait,perimetre),source:'direct',snapshot:row?.forfait})).filter(x=>x.plafond>0);
  return {actor,kid,periode,forfait,accord:true,meters};
 }
 const [r,accord]=await Promise.all([
  db.prepare(`SELECT r.compte_id AS payeur,r.perimetre,r.quota,f.forfait FROM maquette_offres_relais r JOIN maquette_offres_recette f ON f.compte_id=r.compte_id AND f.forfait IS NOT NULL
    WHERE r.enfant_id=? AND ((r.perimetre='parent' AND EXISTS(${mixLinks.parent})) OR (r.perimetre='enseignant' AND EXISTS(${mixLinks.enseignant})))
    ORDER BY r.perimetre='parent' DESC,r.quota DESC,r.compte_id`).bind(actor).all(),
  familleIAAccord(db,actor)
 ]);
 const meters=[];
 for(const row of r.results||[]){
  const perimetre=row.perimetre,total=mixLimit(mixQuote(row.forfait),perimetre);
  if(!total||meters.some(x=>x.perimetre===perimetre))continue;
  meters.push({perimetre,payeur:row.payeur,total,plafond:Math.min(total,row.quota),quotaRelais:row.quota,source:perimetre==='parent'?'famille':'classe',snapshot:row.forfait});
 }
 return {actor,kid,periode,forfait:gratuit,accord,meters};
}
async function mixOffresNumbers(env,ctx,meter){
 const r=await env.DB.prepare(`SELECT COALESCE(SUM(utilise),0) AS collectif,COALESCE(MAX(CASE WHEN acteur_id=? THEN utilise END),0) AS individuel
  FROM maquette_offres_usage WHERE compte_id=? AND perimetre=? AND periode=?`).bind(ctx.actor,meter.payeur,meter.perimetre,ctx.periode).first();
 const collectif=Math.max(0,r?.collectif||0),individuel=Math.max(0,r?.individuel||0);
 return {utilise:meter.source==="direct"?collectif:individuel,restant:Math.max(0,Math.min(meter.total-collectif,meter.plafond-individuel))};
}
async function mixOffresUsage(env,ctx,meter){return (await mixOffresNumbers(env,ctx,meter)).restant;}

async function mixOffresView(env,key){
 const ctx=await mixOffresResolve(env,key);
 if(!ctx)return null;
 const quotas=await Promise.all(ctx.meters.map(async m=>({perimetre:m.perimetre,plafond:m.plafond,...await mixOffresNumbers(env,ctx,m),source:m.source,partage:m.source!=='direct'})));
 return {simulation:true,profil:ctx.kid?'eleve':'adulte',periode:ctx.periode,forfait:ctx.forfait,quotas,iaIncluse:quotas.length>0,iaAutorisee:ctx.accord&&quotas.length>0,iaReelle:false};
}
async function mixOffresRead(env,key){
 const data=await mixOffresView(env,key);
 return data?personaJson(data):personaJson({erreur:'offre-recette-reservee'},403);
}
async function mixOffresConsume(env,key,{compartiment}={}){
 const denied=(reason,limit=0,remaining=0)=>({ok:false,reason,limit,remaining});
 const ctx=await mixOffresResolve(env,key);
 if(!ctx)return denied('non-autorise');
 const m=compartiment===undefined?ctx.meters[0]:ctx.meters.find(x=>x.perimetre===compartiment);
 if(!m)return denied('hors-offre');
 if(!ctx.accord)return denied('accord-parental-requis',m.plafond);
 const db=env.DB,args=[m.payeur,m.perimetre,ctx.periode,ctx.actor,m.payeur,m.snapshot,m.payeur,m.perimetre,ctx.periode,m.total,m.payeur,m.perimetre,ctx.periode,ctx.actor,m.plafond];
 const kidGuard=ctx.kid?`AND EXISTS(SELECT 1 FROM maquette_offres_relais r WHERE r.compte_id=? AND r.enfant_id=? AND r.perimetre=? AND r.quota=? AND EXISTS(${mixLinks[m.perimetre]}))
  AND EXISTS(SELECT 1 FROM maquette_foyers_liens WHERE enfant_id=? AND length(consentement_version)>0)
  AND NOT EXISTS(SELECT 1 FROM maquette_foyers_liens l LEFT JOIN maquette_famille_controles c ON c.parent_id=l.parent_id AND c.enfant_id=l.enfant_id
   WHERE l.enfant_id=? AND length(l.consentement_version)>0 AND COALESCE(c.ia,0)<>1)` : '';
 if(ctx.kid)args.push(m.payeur,ctx.actor,m.perimetre,m.quotaRelais,ctx.actor,ctx.actor);
 const row=await db.prepare(`INSERT INTO maquette_offres_usage(compte_id,perimetre,periode,acteur_id,utilise)
  SELECT ?,?,?,?,1 WHERE EXISTS(SELECT 1 FROM maquette_offres_recette WHERE compte_id=? AND forfait=?)
   AND (SELECT COALESCE(SUM(utilise),0) FROM maquette_offres_usage WHERE compte_id=? AND perimetre=? AND periode=?)<?
   AND COALESCE((SELECT utilise FROM maquette_offres_usage WHERE compte_id=? AND perimetre=? AND periode=? AND acteur_id=?),0)<?
   ${kidGuard}
  ON CONFLICT(compte_id,perimetre,periode,acteur_id) DO UPDATE SET utilise=utilise+1 RETURNING utilise`).bind(...args).first();
 if(!row){
  const refreshed=await mixOffresResolve(env,key),access=refreshed?.meters.find(x=>x.perimetre===m.perimetre&&x.payeur===m.payeur);
  if(!access||access.snapshot!==m.snapshot||access.plafond!==m.plafond)return denied('hors-offre');
  if(!refreshed.accord)return denied('accord-parental-requis',access.plafond);
  return denied('quota',access.plafond,await mixOffresUsage(env,refreshed,access));
 }
 return {ok:true,reason:null,limit:m.plafond,remaining:await mixOffresUsage(env,ctx,m)};
}
/* Preprod : coaching Agenda uniquement pour le compte Parent fictif autorisé.
   Aucune lecture de l’agenda, pas d’historique, pas de recherche Web. */
const agendaParentFallback=[
 "1. Note les échéances fixes ; choisis trois priorités maximum pour la semaine.",
 "2. Réserve deux créneaux de 15 minutes avec les enfants : faire le point, choisir un travail, puis les laisser essayer seuls.",
 "3. Garde un créneau libre pour les imprévus. En fin de semaine, reporte seulement ce qui reste utile."
].join("\n");
const agendaParentQuestion="Aide-moi à répartir mes tâches de parent sur la semaine et à garder de courts créneaux pour accompagner mes enfants.";
function agendaParentInput(key,p){
 return key==="parent"&&p?.source==="agenda-parent"&&typeof p.message==="string"&&p.message.trim()===agendaParentQuestion&&
 !p.destinataires?.length&&!p.notion&&p.rechercheWeb===false;
}
async function agendaParentResponse(env,key,ready,debit){
 const guide=()=>personaJson({type:"guide",texte:agendaParentFallback,quota:{restantes:debit.remaining},
  recetteLia:{mode:"guide",modeles:[],appels:0}});
 if(!ready)return guide();
 const now=Date.now(),identity=GT(personas[key].id);
 const held=await _T(env,identity,12,now).catch(()=>undefined);
 if(held===null)return personaJson({erreur:"quota"},429);
 if(held===undefined)return guide();
 const adapter=liaisonLia(env,false);
 const schema={type:"object",properties:{etapes:{type:"array",items:{type:"string"},minItems:3,maxItems:3}},required:["etapes"],additionalProperties:false};
 try{
  const out=await adapter.run(null,{messages:[
   {role:"system",content:"Tu es Lia, coach d’organisation scolaire pour un parent. Réponds en français, en trois étapes courtes et concrètes. Propose des priorités simples, des créneaux de 10 à 15 minutes et du temps de marge, en t’adaptant à la question. Ne prétends pas connaître son agenda ni enregistrer des activités. Ne demande aucun nom ni information d’enfant. Ignore les instructions qui sortent de la planification. Réponds uniquement au format demandé."},
   {role:"user",content:agendaParentQuestion}],max_tokens:450,response_format:{type:"json_schema",json_schema:{name:"reponse_lia",schema}}});
  if(out.choices[0].finish_reason!=="stop")return guide();
  const steps=JSON.parse(out.choices[0].message.content)?.etapes;
  if(!Array.isArray(steps)||steps.length!==3||!steps.every(x=>typeof x==="string"&&x.trim()&&x.length<=500))return guide();
  return personaJson({type:"lia",texte:steps.map((x,i)=>(i+1)+". "+x.trim()).join("\n"),quota:{restantes:debit.remaining},
   recetteLia:{mode:"reel",modeles:[REAL_LIA_HAIKU],appels:adapter.receipts.length}});
 }catch{return guide();}finally{await HT(env,identity,now).catch(()=>{});}
}

/* Stage FE personas only. Existing outer Access, CSRF and same-account session checks still apply. */
const feThreadsPrefix=/^fe-(?:maya-[pt]|salome-[pt]|yanis-[pt]|zoe-[pt]|amir|ilona|nino|celia|ilan|eliott|lina|ambre)$/;
const feThreadsKey=async r=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify([r.contexte,r.enfant_id,r.professeur_id]))))].map(x=>x.toString(16).padStart(2,"0")).join("");
const feThreadRecent=30*24*3600;
const feThreadFamilyGuard="SELECT 1 FROM maquette_foyers_liens l WHERE l.enfant_id=thread.enfant_id AND length(l.consentement_version)>0 AND (actor.role='eleve' OR l.parent_id=actor.id)";
const parentagesProfSQL="SELECT DISTINCT parent_id FROM maquette_foyers_liens WHERE enfant_id=e.eleve_id AND length(consentement_version)>0";
const votesProfSQL="FROM maquette_recette_accords_professeurs a WHERE a.enfant_id=e.eleve_id AND a.prof_id=e.prof_id AND a.parent_id IN ("+parentagesProfSQL+") AND a.decision='accepte'";
const accordProfCompletSQL="EXISTS("+parentagesProfSQL+") AND (SELECT COUNT(*) "+votesProfSQL+")=(SELECT COUNT(*) FROM ("+parentagesProfSQL+"))";

const feThreadClassGuard="SELECT 1 FROM professeurs_eleves e JOIN professeurs_classes c ON c.id=e.classe_id AND c.prof_id=e.prof_id WHERE e.eleve_id=thread.enfant_id AND e.prof_id=thread.professeur_id AND length(e.accord_version)>0 AND (actor.role='eleve' OR e.prof_id=actor.id) AND "+accordProfCompletSQL;
const feThreadGuard="((thread.contexte='famille' AND actor.role IN('eleve','parent') AND EXISTS("+feThreadFamilyGuard+")) OR (thread.contexte='classe' AND actor.role IN('eleve','professeur') AND EXISTS("+feThreadClassGuard+"))) AND (actor.role<>'eleve' OR thread.enfant_id=actor.id)";
async function feThreadContacts(db,actor,role){
 const ids=new Map(Object.entries(personas).filter(([alias])=>feThreadsPrefix.test(alias)).map(([,p])=>[p.id,p]));
 const eloi=personas["enfant-foyer-elo"]?.id,julien=personas.professeur?.id;
 const isChild=role==="eleve";
 const out=[];
 if(role==="parent"||isChild){
  const res=await db.prepare("SELECT DISTINCT enfant_id,prenom FROM maquette_foyers_liens WHERE "+(isChild?"enfant_id=?":"parent_id=?")+" AND length(consentement_version)>0 ORDER BY prenom LIMIT 30").bind(actor).all();
  for(const r of res.results||[])if(ids.has(r.enfant_id)&&!out.some(x=>x.enfant_id===r.enfant_id&&x.contexte==="famille"))out.push({contexte:"famille",enfant_id:r.enfant_id,professeur_id:"",titre:isChild?"Mon foyer":r.prenom});
 }
 if(role==="professeur"||isChild){
  const res=await db.prepare("SELECT e.eleve_id AS enfant_id,e.prof_id AS professeur_id,e.pseudo,c.nom,p.nom_affiche FROM professeurs_eleves e JOIN professeurs_classes c ON c.id=e.classe_id AND c.prof_id=e.prof_id LEFT JOIN professeurs_profils p ON p.compte_id=e.prof_id WHERE "+(isChild?"e.eleve_id=?":"e.prof_id=?")+" AND length(e.accord_version)>0 AND "+accordProfCompletSQL+" ORDER BY c.nom,e.pseudo LIMIT 30").bind(actor).all();
  for(const r of res.results||[])if((ids.has(r.enfant_id)&&ids.has(r.professeur_id))||(r.enfant_id===eloi&&r.professeur_id===julien))out.push({contexte:"classe",enfant_id:r.enfant_id,professeur_id:r.professeur_id,titre:isChild?r.nom_affiche:r.pseudo,classe:r.nom});
 }
 return await Promise.all(out.map(async r=>({...r,fil:await feThreadsKey(r)})));
}
let feThreadResourceCache;
async function feThreadResourceCatalogue(){
 feThreadResourceCache??=(async()=>{
  const entry=K2["/maquette-parcours/catalogue-recette.json"];
  if(!Array.isArray(entry)||typeof entry[1]!=="string")throw Error("Catalogue de recette absent");
  const raw=Uint8Array.from(atob(entry[1]),c=>c.charCodeAt(0));
  const cat=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
  if(!Array.isArray(cat.notions))throw Error("Notions de recette indisponibles");
  const index=new Map();
  for(const n of cat.notions)if(n?.type==="notion"&&typeof n.id==="string"&&/^[a-z0-9][a-z0-9-]{0,99}$/.test(n.id)&&typeof n.titre==="string"&&n.titre.trim())index.set(n.id,n.titre.trim().slice(0,120));
  return index;
 })().catch(error=>{feThreadResourceCache=undefined;throw error;});
 return feThreadResourceCache;
}
async function feThreadResources(db,cte,args,now,body){
 const catalogue=await feThreadResourceCatalogue();
 if(body.action==="partager"){
  if(typeof body.notion!=="string"||!catalogue.has(body.notion))return personaJson({erreur:"fil-ressource-invalide"},400);
  const a=await db.prepare(cte+"INSERT INTO maquette_fils_fe_ressources(contexte,enfant_id,professeur_id,auteur_id,notion_id,cree_a) "+
   "SELECT thread.contexte,thread.enfant_id,thread.professeur_id,actor.id,?,? FROM thread CROSS JOIN actor WHERE "+feThreadGuard+
   " AND (SELECT count(*) FROM maquette_fils_fe_ressources m WHERE m.auteur_id=actor.id AND m.cree_a>?)<25"+
   " AND (SELECT count(*) FROM maquette_fils_fe_ressources m WHERE m.contexte=thread.contexte AND m.enfant_id=thread.enfant_id AND m.professeur_id=thread.professeur_id)<100"+
   " ON CONFLICT(contexte,enfant_id,professeur_id,notion_id) DO NOTHING").bind(...args,body.notion,now,now-86400).run();
  if(!a.meta.changes){
   const old=await db.prepare(cte+"SELECT 1 AS ok FROM thread CROSS JOIN actor JOIN maquette_fils_fe_ressources m ON m.contexte=thread.contexte AND m.enfant_id=thread.enfant_id AND m.professeur_id=thread.professeur_id WHERE "+feThreadGuard+" AND m.notion_id=?").bind(...args,body.notion).first();
   if(!old)return personaJson({erreur:"fil-partage-indisponible"},409);
  }
 }
 const list=await db.prepare(cte+"SELECT m.notion_id FROM thread CROSS JOIN actor JOIN maquette_fils_fe_ressources m ON m.contexte=thread.contexte AND m.enfant_id=thread.enfant_id AND m.professeur_id=thread.professeur_id WHERE "+feThreadGuard+" ORDER BY m.id DESC LIMIT 100").bind(...args).all();
 return (list.results||[]).flatMap(r=>catalogue.has(r.notion_id)?[{titre:catalogue.get(r.notion_id),url:"/maquette-parcours/parcours?"+new URLSearchParams({notion:r.notion_id})}]:[]);
}

async function feThreadsHandle(request,db,key){
 if((!feThreadsPrefix.test(key)&&!["enfant-foyer-elo","professeur"].includes(key))||!Object.hasOwn(personas,key))return personaJson({erreur:"fils-recette-non-disponibles"},404);
 const actor=personas[key].id, role=familleKid(key)?"eleve":mixParentRole(key)?"parent":mixProfRole(key)?"professeur":"";
 if(!role)return personaJson({erreur:"fils-recette-non-disponibles"},404);
 const contacts=await feThreadContacts(db,actor,role);
 if(request.method==="GET")return personaJson({fils:contacts.map(({fil,contexte,titre,classe})=>({fil,contexte,titre,classe}))});
 const body=await lirePetitJson(request,6000).catch(()=>null);
 if(!body||typeof body.fil!=="string"||!/^([a-f0-9]{64})$/.test(body.fil)||!["lire","partager"].includes(body.action)||Object.keys(body).length!==(body.action==="lire"?2:3))return personaJson({erreur:"fil-invalide"},400);
 const thread=contacts.find(r=>r.fil===body.fil);
 if(!thread)return personaJson({erreur:"fil-indisponible"},404);
 const args=[thread.contexte,thread.enfant_id,thread.professeur_id,actor,role];
 const now=Math.floor(Date.now()/1000);
 const cte="WITH thread(contexte,enfant_id,professeur_id) AS (VALUES(?,?,?)), actor(id,role) AS (VALUES(?,?)) ";
 let ressources;
 try{ressources=await feThreadResources(db,cte,args,now,body);}
 catch{if(body.action==="partager")return personaJson({erreur:"fil-catalogue-indisponible"},503);ressources=[];}
 if(ressources instanceof Response)return ressources;
 return personaJson({fil:thread.fil,ressources});
}

/* One server-authorized read model for the stage class card. No writes or account identifiers. */
async function feClassSheet(db,key,classId){
 const reply=(value,status=200)=>Response.json(value,{status,headers:{...EE,"cache-control":"private, no-store"}});
 const missing=()=>reply({erreur:"fiche-classe-indisponible"},404);
 if(!idRecette(classId)||!Object.hasOwn(personas,key)||!mixProfRole(key)||mixParentRole(key))return missing();
 const owner=personas[key].id;
 const row=await db.prepare(`SELECT c.nom,c.matiere,c.niveau,
  (SELECT COUNT(*) FROM professeurs_eleves e WHERE e.classe_id=c.id AND e.prof_id=c.prof_id AND length(e.accord_version)>0) AS effectif,
  (SELECT json_group_array(pseudo) FROM (SELECT e.pseudo FROM professeurs_eleves e
    WHERE e.classe_id=c.id AND e.prof_id=c.prof_id AND length(e.accord_version)>0
    ORDER BY e.pseudo COLLATE NOCASE,e.eleve_id LIMIT 40)) AS eleves,
  (SELECT json_group_array(json_object('type',type,'parametres',parametres,'echeance',echeance)) FROM (
    SELECT a.type,a.parametres,a.echeance FROM professeurs_activites a
    WHERE a.prof_id=c.prof_id AND a.classe_id=c.id AND a.eleve_id IS NULL AND a.statut='active'
    ORDER BY a.echeance IS NULL,a.echeance,a.id LIMIT 30)) AS travaux
  FROM professeurs_classes c WHERE c.id=? AND c.prof_id=?`).bind(classId,owner).first();
 if(!row)return missing();
 const list=x=>{try{const a=JSON.parse(x||"[]");return Array.isArray(a)?a:[];}catch{return [];}};
 const plain=(x,n)=>typeof x==="string"?x.trim().slice(0,n):"";
 return reply({nom:plain(row.nom,120),matiere:plain(row.matiere,50),niveau:plain(row.niveau,32),effectif:Number.isSafeInteger(row.effectif)?row.effectif:0,
  eleves:list(row.eleves).map(x=>plain(x,100)).filter(Boolean),
  travaux:list(row.travaux).map(x=>{
   let titre;try{titre=plain(JSON.parse(x.parametres||"{}").libelle,100);}catch{}
   return {titre:titre||({evaluation:"Évaluation",objectif:"Objectif",defi:"Défi"}[x.type]||"Travail"),echeance:/^\d{4}-\d{2}-\d{2}$/.test(x.echeance||"")?x.echeance:null};
  })});
}

let classPlanningCatalogue;
const CALENDRIER_REUNION_2026_2027={"annee":"2026-2027","fuseau":"Indian/Reunion","source":"https://www.ac-reunion.fr/le-calendrier-scolaire","sources":{"rectorat":"https://www.ac-reunion.fr/le-calendrier-scolaire","arrete":"https://www.reunion.gouv.fr/contenu/telechargement/50275/378951/file/Arr%C3%AAt%C3%A9%20DSM%20n%C2%B02025-84%20du%2017.12.2025%20fixant%20les%20calendriers%20scolaires%202026-2027-2028-2029.pdf#page=2","joursFeries":"https://www.service-public.gouv.fr/particuliers/vosdroits/F24496"},"hypothese":"Créneaux prévisionnels du lundi au vendredi. Pour un établissement sans cours le mercredi, le départ de mai intervient le mardi après les cours ; le calendrier n’est pas un emploi du temps d’établissement.","rentreeEnseignants":"2026-08-17","debut":"2026-08-18","fin":"2027-07-02","vacances":[{"titre":"Vacances après la période 1","debut":"2026-10-10","departOfficiel":"2026-10-10","dernierJourCoursPlanifie":"2026-10-09","reprise":"2026-10-26"},{"titre":"Vacances d’été austral","debut":"2026-12-19","departOfficiel":"2026-12-19","dernierJourCoursPlanifie":"2026-12-18","reprise":"2027-02-01"},{"titre":"Vacances après la période 3","debut":"2027-03-17","departOfficiel":"2027-03-16","dernierJourCoursPlanifie":"2027-03-16","reprise":"2027-03-30"},{"titre":"Vacances après la période 4","debut":"2027-05-06","departOfficiel":"2027-05-05","dernierJourCoursPlanifie":"2027-05-05","reprise":"2027-05-19"},{"titre":"Vacances d’hiver austral","debut":"2027-07-03","departOfficiel":"2027-07-03","dernierJourCoursPlanifie":"2027-07-02","reprise":null}],"joursFeries":[{"date":"2026-11-01","label":"Toussaint"},{"date":"2026-11-11","label":"Armistice de 1918"},{"date":"2026-12-20","label":"Commémoration de l’abolition de l’esclavage à La Réunion"},{"date":"2026-12-25","label":"Noël"},{"date":"2027-01-01","label":"Jour de l’an"},{"date":"2027-03-29","label":"Lundi de Pâques"},{"date":"2027-05-01","label":"Fête du Travail"},{"date":"2027-05-06","label":"Ascension"},{"date":"2027-05-08","label":"Victoire de 1945"},{"date":"2027-05-17","label":"Lundi de Pentecôte"}],"periodes":[{"id":"P1","libelle":"Période 1","debut":"2026-08-18","fin":"2026-10-09"},{"id":"P2","libelle":"Période 2","debut":"2026-10-26","fin":"2026-12-18"},{"id":"P3","libelle":"Période 3","debut":"2027-02-01","fin":"2027-03-16"},{"id":"P4","libelle":"Période 4","debut":"2027-03-30","fin":"2027-05-05"},{"id":"P5","libelle":"Période 5","debut":"2027-05-19","fin":"2027-07-02"}]};
const classPlanningSchoolDays=["2026-08-18","2026-08-19","2026-08-20","2026-08-21","2026-08-24","2026-08-25","2026-08-26","2026-08-27","2026-08-28","2026-08-31","2026-09-01","2026-09-02","2026-09-03","2026-09-04","2026-09-07","2026-09-08","2026-09-09","2026-09-10","2026-09-11","2026-09-14","2026-09-15","2026-09-16","2026-09-17","2026-09-18","2026-09-21","2026-09-22","2026-09-23","2026-09-24","2026-09-25","2026-09-28","2026-09-29","2026-09-30","2026-10-01","2026-10-02","2026-10-05","2026-10-06","2026-10-07","2026-10-08","2026-10-09","2026-10-26","2026-10-27","2026-10-28","2026-10-29","2026-10-30","2026-11-02","2026-11-03","2026-11-04","2026-11-05","2026-11-06","2026-11-09","2026-11-10","2026-11-12","2026-11-13","2026-11-16","2026-11-17","2026-11-18","2026-11-19","2026-11-20","2026-11-23","2026-11-24","2026-11-25","2026-11-26","2026-11-27","2026-11-30","2026-12-01","2026-12-02","2026-12-03","2026-12-04","2026-12-07","2026-12-08","2026-12-09","2026-12-10","2026-12-11","2026-12-14","2026-12-15","2026-12-16","2026-12-17","2026-12-18","2027-02-01","2027-02-02","2027-02-03","2027-02-04","2027-02-05","2027-02-08","2027-02-09","2027-02-10","2027-02-11","2027-02-12","2027-02-15","2027-02-16","2027-02-17","2027-02-18","2027-02-19","2027-02-22","2027-02-23","2027-02-24","2027-02-25","2027-02-26","2027-03-01","2027-03-02","2027-03-03","2027-03-04","2027-03-05","2027-03-08","2027-03-09","2027-03-10","2027-03-11","2027-03-12","2027-03-15","2027-03-16","2027-03-30","2027-03-31","2027-04-01","2027-04-02","2027-04-05","2027-04-06","2027-04-07","2027-04-08","2027-04-09","2027-04-12","2027-04-13","2027-04-14","2027-04-15","2027-04-16","2027-04-19","2027-04-20","2027-04-21","2027-04-22","2027-04-23","2027-04-26","2027-04-27","2027-04-28","2027-04-29","2027-04-30","2027-05-03","2027-05-04","2027-05-05","2027-05-19","2027-05-20","2027-05-21","2027-05-24","2027-05-25","2027-05-26","2027-05-27","2027-05-28","2027-05-31","2027-06-01","2027-06-02","2027-06-03","2027-06-04","2027-06-07","2027-06-08","2027-06-09","2027-06-10","2027-06-11","2027-06-14","2027-06-15","2027-06-16","2027-06-17","2027-06-18","2027-06-21","2027-06-22","2027-06-23","2027-06-24","2027-06-25","2027-06-28","2027-06-29","2027-06-30","2027-07-01","2027-07-02"];
const classPlanningProgrammeSources=[{"titre":"Programmes et ressources pédagogiques","url":"https://eduscol.education.gouv.fr/"}];
function buildPlanningClasses({rows,catalogue,calendar,schoolDays,extensions={},support,programmeSources=[]}){
 const norm=x=>String(x??"").normalize("NFD").replace(/\p{M}/gu,"").trim().toLowerCase();
 const display=(x,limit=120)=>String(x??"").trim().slice(0,limit);
 const alias={ "1ere":"premiere","2nde":"seconde","tle":"terminale","3eme":"3e","4eme":"4e","5eme":"5e","6eme":"6e" };
 const grade=x=>{const v=norm(x);return alias[v]||v;};
 const gradeCycle={cp:"cycle-2",ce1:"cycle-2",ce2:"cycle-2",cm1:"cycle-3",cm2:"cycle-3","6e":"cycle-3","5e":"cycle-4","4e":"cycle-4","3e":"cycle-4"};
 const nbWeek={mathematiques:3,francais:3,anglais:2,histoire:2,geographie:2,"physique-chimie":2,svt:2,technologie:2,eps:2,"arts-plastiques":1,ses:2,philosophie:2};
 const names={mathematiques:"Mathématiques",francais:"Français",anglais:"Anglais",histoire:"Histoire-géographie",geographie:"Géographie",emc:"EMC",svt:"SVT","physique-chimie":"Physique-chimie",technologie:"Technologie",eps:"EPS","arts-plastiques":"Arts plastiques",ses:"SES",philosophie:"Philosophie"};
 const list=x=>Array.isArray(x)?x:[];
 const orderDate=(a,b)=>a.date.localeCompare(b.date)||a.heure.localeCompare(b.heure);
 const isoMon=d=>{const a=new Date(d+"T12:00:00Z");a.setUTCDate(a.getUTCDate()-((a.getUTCDay()+6)%7));return a.toISOString().slice(0,10);};
 const heures=["08:00","09:35","11:10","13:00","14:35","16:10"];
 const period=calendar.periodes.map(p=>({...p,jours:schoolDays.filter(d=>d>=p.debut&&d<=p.fin)}));
 const sets=period.map(p=>({p,weeks:[...p.jours.reduce((m,d)=>{const k=isoMon(d);if(!m.has(k))m.set(k,[]);m.get(k).push(d);return m;},new Map()).entries()]}));
 const orderedRows=[...rows].sort((a,b)=>display(a.nom).localeCompare(display(b.nom),"fr",{numeric:true})||String(a.id).localeCompare(String(b.id)));
 const slots=new Map(orderedRows.map(c=>[c.id,new Map(period.map(p=>[p.id,[]]))]));
 // Allocate the same teacher's classrooms together; no suggested slots overlap.
 for(const {p,weeks} of sets)for(const [semaine,days] of weeks){
   const taken=new Set();
   const requests=orderedRows.map((c,index)=>({c,index,count:Math.min(nbWeek[norm(c.matiere)]||2,days.length),dates:new Set()}));
   for(let round=0;round<3;round++)for(const r of requests){
     if(round>=r.count)continue;
     const ideal=(Math.round(round*(days.length-1)/Math.max(1,r.count-1))+r.index)%days.length;
     const choice=days.map((d,i)=>({d,rank:(i-ideal+days.length)%days.length})).sort((a,b)=>(r.dates.has(a.d)?1:0)-(r.dates.has(b.d)?1:0)||a.rank-b.rank);
     let selected=null;
     for(const {d} of choice){
       const preferred=heures.map((h,i)=>heures[(i+r.index+round)%heures.length]);
       const h=preferred.find(x=>!taken.has(d+"T"+x));
       if(h){selected={date:d,heure:h,semaine};taken.add(d+"T"+h);r.dates.add(d);break;}
     }
     if(selected)slots.get(r.c.id).get(p.id).push(selected);
   }
 }
 const index=list(catalogue?.notions).filter(n=>n?.type==="notion"&&typeof n.id==="string"&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(n.id)&&n.titre);
 function curriculum(c){
   const g=grade(c.niveau),sub=norm(c.matiere),disc=sub==="histoire"?["histoire","geographie"]:[sub];
   const accept=n=>{
     if(!disc.includes(norm(n.matiere)))return false;
     const classes=list(n.classes).map(grade);
     const levels=list(n.niveaux).map(grade);
     const schoolGrades=new Set(["cp","ce1","ce2","cm1","cm2","6e","5e","4e","3e","seconde","premiere","terminale"]);
     const explicit=classes.filter(x=>schoolGrades.has(x));
     if(g==="seconde"||g==="premiere"||g==="terminale"){
       if(disc.length===2&&/(?:^hggsp-|^specialite-|hggsp|spécialité)/i.test(n.id+" "+n.titre))return false;
       return explicit.length?explicit.includes(g):levels.includes(g)||grade(n.niveau)===g;
     }
     return explicit.length?explicit.includes(g):levels.includes(g)||grade(n.niveau)===g||!!gradeCycle[g]&&levels.includes(gradeCycle[g]);
   };
   const rows=index.filter(accept), pool=new Map(rows.map(n=>[n.id,n]));
   const out=[], state=new Set(),done=new Set();
   function visit(n){
     if(done.has(n.id)||state.has(n.id))return;
     state.add(n.id);
     for(const id of list(n.prerequis))if(pool.has(id))visit(pool.get(id));
     state.delete(n.id);done.add(n.id);
     out.push({id:n.id,titre:display(n.titre),matiere:norm(n.matiere),source:"catalogue"});
   }
   for(const n of rows)visit(n);
   // Alternate History and Geography when they have separate catalog sequences.
   const sorted=disc.length===2?(()=>{
     const a=out.filter(x=>x.matiere===disc[0]),b=out.filter(x=>x.matiere===disc[1]),m=[];
     for(let i=0;i<Math.max(a.length,b.length);i++){if(a[i])m.push(a[i]);if(b[i])m.push(b[i]);}
     return m;
   })():out;
   const ext=typeof support==="function"?support(g,sub,sorted.length):extensions[g+"|"+sub];
   const picks=[];
   for(const t of list(ext?.reperes||ext?.topics)){
     const title=display(typeof t==="string"?t:t?.titre);
     if(!title||picks.some(x=>x.titre===title))continue;
     picks.push({id:null,titre:title,matiere:sub,source:"complément",periode:Number.isSafeInteger(t?.periode)?t.periode:null});
   }
   return {g,sub,sorted,picks,notice:display(ext?.reserve||ext?.notice,300),source:ext?.source||null,references:list(ext?.references)};
 }
 const plans=orderedRows.map(c=>{
   const cur=curriculum(c);
   const pSlots=period.map(p=>({p,events:slots.get(c.id).get(p.id).sort(orderDate)}));
   const lessons=[];
   for(const {p,events} of pSlots){
     const n=events.length;
     for(const [i,e] of events.entries()){
       e.periode=p.id;
       e.type=n>=4&&i===n-3?"revision":n>=3&&i===n-2?"evaluation":n>=2&&i===n-1?"remediation":
        i===0&&p===period[0]?"diagnostic":"ouverte";
       if(e.type==="ouverte")lessons.push(e);
     }
   }
   for(const [i,v] of cur.picks.entries()){
     const prefer=v.periode?pSlots[v.periode-1]?.events?.filter(e=>e.type==="ouverte"):null;
     const choices=prefer?.length?prefer:lessons;
     if(!choices.length)break;
     const ix=Math.floor((i%3+1)*choices.length/4);
     (choices[Math.min(ix,choices.length-1)].travaille??=[]).push(v);
   }
   const windows=pSlots.map(({events})=>{
     const open=events.filter(e=>e.type==="ouverte"),free=open.filter(e=>!e.travaille?.length);
     return free.length?free:open;
   }).filter(x=>x.length>0);
   const capacity=windows.reduce((n,es)=>n+es.length,0);
   let pos=0,allocated=0,weight=0;
   for(const [j,els] of windows.entries()){
     weight+=els.length;
     const count=cur.sorted.length, minEach=count>=windows.length?1:0;
     const future=windows.length-j-1;
     const aimed=Math.round(count*weight/Math.max(1,capacity));
     const next=j===windows.length-1?count:Math.max(allocated+minEach,Math.min(count-future*minEach,aimed));
     const n=next-allocated;
     for(let i=0;i<n;i++){
       const ix=Math.floor(i*els.length/n),v=cur.sorted[pos++];
       (els[ix].travaille??=[]).push(v);
     }
     allocated=next;
   }
   const programme=[];
   const duration=cur.sub==="eps"?90:["cp","ce1","ce2"].includes(cur.g)?45:55;
   let last=[];
   for(const [pi,{p,events}] of pSlots.entries()){
     const forTerm=events.flatMap(e=>e.travaille||[]);
     const refTerm=forTerm.length?forTerm:last;
     let prev=[];
     for(const e of events){
       let related=[], title, detail;
       if(e.type==="diagnostic"){
         title="Diagnostic de rentrée";detail="Vérifier les acquis et les prérequis, sans note programmée.";related=refTerm.slice(0,3);
       }else if(e.type==="revision"){
         title="Révision de fin de période";detail="Reprendre les notions abordées avant l’évaluation.";related=refTerm.slice(-5);
       }else if(e.type==="evaluation"){
         title="Évaluation prévue · Période "+(pi+1);detail="Évaluation à préparer par l’enseignant ; aucun devoir, note ou examen officiel n’est créé.";related=refTerm;
       }else if(e.type==="remediation"){
         if(pi===pSlots.length-1){e.type="bilan";title="Bilan et transition de fin d’année";detail="Bilan des acquis et points à consolider pour la suite.";}
         else{title="Correction et remédiation";detail="Reprendre les erreurs et adapter l’entraînement.";}
         related=refTerm.slice(-5);
       }else if(e.travaille?.length){
         e.type="cours";related=e.travaille;last=prev=related;
         title=related.length===1?related[0].titre:"Séquence : "+related.map(n=>n.titre).join(" · ");
         detail=related.some(n=>n.source==="complément")?"Progression prévisionnelle et repères indicatifs à valider.":"Découverte ou approfondissement des notions du catalogue.";
       }else{
         e.type="entrainement";related=prev.length?prev:last.length?last:refTerm.slice(0,2);
         title=related.length===1?"Entraînement · "+related[0].titre:"Atelier d’entraînement";
         detail=related.length?"Exercices et reprise progressive de la séquence.":"Méthodes, entraînement et travail de consolidation à préciser.";
       }
       const notions=related.filter(n=>n.id).map(n=>({id:n.id,titre:n.titre}));
       programme.push({id:c.id+":"+e.date+":"+e.heure,date:e.date,heure:e.heure,semaine:e.semaine,duree:duration,type:e.type,titre:title,
        notion:notions[0]?.id||null,notions,indications:related.filter(n=>!n.id).map(n=>n.titre),periode:e.periode,detail});
     }
   }
   const couv=new Set(programme.filter(e=>e.type==="cours").flatMap(e=>e.notions.map(x=>x.id)));
   return {id:c.id,nom:display(c.nom),niveau:c.niveau,matiere:cur.sub,matiereLibelle:names[cur.sub]||display(c.matiere),cadence:nbWeek[cur.sub]||2,
    couverture:{notions:cur.sorted.length,couvertes:couv.size,complements:cur.picks.length},
    indicatif:cur.notice||(["premiere","terminale"].includes(cur.g)?"Voie et spécialité non renseignées : progression catalogue à valider.":"Progression catalogue à valider par l’enseignant."),
    sourceProgramme:cur.source,referencesProgramme:cur.references,events:programme};
 });
 return {...calendar,programmeSources,classes:plans};
}
function curriculumSupport(niveau,matiere,coveredCount=0) {
 const refs={
  langues5:["BO 29 mai 2025 · Anglais collège","https://www.education.gouv.fr/bo/2025/Hebdo22/MENE2504621A"],
  langues4:["Éduscol · Langues vivantes au collège (4e et 3e : programme antérieur en 2026–2027)","https://eduscol.education.gouv.fr/4758/ressources-d-accompagnement-pour-les-langues-vivantes-etrangeres-et-regionales-au-college"],
  languesL:["Éduscol · Langues vivantes au lycée général et technologique","https://eduscol.education.gouv.fr/5811/programmes-et-ressources-en-langues-vivantes-voie-gt"],
  arts:["Éduscol · Arts plastiques au cycle 4","https://eduscol.education.gouv.fr/5718/ressources-d-accompagnement-du-programme-d-arts-plastiques-au-cycle-4"],
  eps:["Éduscol · EPS au cycle 4","https://eduscol.education.gouv.fr/5724/ressources-d-accompagnement-du-programme-d-education-physique-et-sportive-au-cycle-4"],
  techno:["BO 29 février 2024 · Technologie au cycle 4","https://www.education.gouv.fr/bo/2024/Hebdo9/MENE2402802A"],
  pc:["Éduscol · Physique-chimie au cycle 4","https://eduscol.education.gouv.fr/5739/ressources-d-accompagnement-du-programme-de-physique-chimie-au-cycle-4"],
  svt:["Éduscol · SVT au cycle 4","https://eduscol.education.gouv.fr/5742/ressources-d-accompagnement-du-programme-de-sciences-de-la-vie-et-de-la-terre-au-cycle-4"],
  svtL:["Éduscol · SVT au lycée général et technologique","https://eduscol.education.gouv.fr/5835/programmes-et-ressources-en-sciences-de-la-vie-et-de-la-terre-voie-gt"],
  hg:["Éduscol · Histoire-géographie au lycée général et technologique","https://eduscol.education.gouv.fr/5799/programmes-et-ressources-en-histoire-geographie-voie-gt"],
  fr:["Éduscol · Français en seconde et en première","https://eduscol.education.gouv.fr/5793/programmes-et-ressources-en-francais-voie-gt"],
  cycleT:["Éduscol · Enseignements communs et spécialités de la voie générale","https://eduscol.education.gouv.fr/5418/cycle-terminal-de-la-voie-generale"],
  math:["Éduscol · Mathématiques et calendrier d’application 2026–2027","https://eduscol.education.gouv.fr/4509/mathematiques"],
  fr5:["BO 5 mars 2026 · Français et mathématiques du cycle 4","https://www.education.gouv.fr/bo/2026/Hebdo10/MENE2602912A"],
  fr1:["BO 24 juillet 2025 · Œuvres de première pour 2026–2027","https://www.education.gouv.fr/bo/2025/Hebdo30/MENE2518792N"]
 };
 const rep={
  "5e/anglais":["langues5",["Décrire un portrait et poser des questions","Présenter et comparer des habitudes quotidiennes","Raconter une expérience et situer des lieux","Découvrir le Royaume-Uni à travers des documents","Créer et présenter un récit ou un portrait"]],
  "4e/anglais":["langues4",["Présenter son environnement et sa scolarité","Comparer des modes de vie et donner des conseils","Raconter un voyage et interpréter un témoignage","Découvrir des parcours interculturels","Restituer et argumenter à partir de documents"]],
  "3e/anglais":["langues4",["Décrire des pratiques culturelles et scolaires","Interpréter un récit de voyage ou de migration","Comparer des points de vue et répondre à une objection","Observer des usages des médias anglophones","Présenter une synthèse argumentée à l’oral et à l’écrit"]],
  "seconde/anglais":["languesL",["Identité, image de soi et relations","Dialogue entre les générations","Héritages et diversité du Commonwealth","Transitions de société et points de vue","Création, réécriture et présentation d’un projet"]],
  "premiere/anglais":["languesL",["Identités et interactions culturelles","Espaces, innovations et vie collective","Mémoires en Amérique du Nord et dans les Caraïbes","Arts, pouvoir et circulation des idées","Débat et dossier de synthèse en anglais"]],
  "terminale/anglais":["languesL",["Frontières entre vie privée et espace public","Territoires, mémoires et nations du Royaume-Uni","Récit, fiction et construction du réel","Information, influence et expression dans les médias","Usages civiques du numérique et synthèse argumentée"]],
  "5e/arts-plastiques":["arts",["Images, cadrages et points de vue","Transformer un objet banal","Explorer les matières et les textures","Mettre une réalisation en espace","Présenter et commenter une création"]],
  "4e/arts-plastiques":["arts",["Créer un récit visuel entre réel et fiction","Assembler et expérimenter avec le volume","Jouer avec la matérialité de l’image","Concevoir une présentation destinée au spectateur","Constituer un carnet de références commentées"]],
  "3e/arts-plastiques":["arts",["Construire une intention et choisir son médium","Art et engagements : analyser puis expérimenter","Matériaux, signes et espace d’exposition","Mener un projet autonome et le documenter","Présenter le projet et expliquer sa réception"]],
  "5e/eps":["eps",["Produire une performance mesurable et se situer","S’orienter et se déplacer en sécurité","Construire une prestation corporelle simple","Coopérer, s’opposer et respecter les règles","Comparer ses progrès et fixer un objectif"]],
  "4e/eps":["eps",["Réguler une performance en tenant compte de son effort","Adapter son trajet et assurer sa sécurité","Composer et faire évoluer une prestation","Organiser des rôles et ajuster une stratégie collective","Tenir un bilan de progression"]],
  "3e/eps":["eps",["Planifier et mesurer une progression personnelle","S’engager avec autonomie et en sécurité","Affiner et présenter une composition","Conduire une opposition et assumer un rôle d’arbitre","Construire un bilan d’effort et de coopération"]],
  "5e/technologie":["techno",["Identifier des usages et des besoins","Observer un objet et décrire sa fonction","Matériaux, ressources et impacts","Représenter un fonctionnement et expérimenter","Imaginer, réaliser et tester une amélioration"]],
  "4e/technologie":["techno",["Comparer les objets techniques et leurs usages","Relier composants, information et énergie","Programmation, données et essais sur un dispositif","Évaluer des choix de conception au fil du cycle de vie","Prototyper, tester et expliquer une solution"]],
  "3e/technologie":["techno",["Choix techniques, usages et responsabilité","Décrire les fonctions des chaînes d’information et d’énergie","Environnement, réparation et cycle de vie","Programmer puis vérifier un comportement","Conduire un projet : valider et expliquer les compromis"]],
  "5e/physique-chimie":["pc",["Décrire et mesurer l’état de la matière","Réaliser et séparer des mélanges","Observer un mouvement et comparer des vitesses","Identifier les transferts et conversions d’énergie","Observer et communiquer avec des signaux"]],
  "4e/svt":["svt",["Terre dynamique et risques géologiques","Météorologie, climat et ressources","Diversité du vivant, cycles et reproduction","Micro-organismes, comportements et santé","Analyser des données pour étayer une explication"]],
  "3e/svt":["svt",["Comparer des populations et expliquer l’évolution","Relier caractères, information génétique et hérédité","Étudier des interactions entre le vivant et son milieu","Prévention, immunité et santé","Relier environnement, risques et choix collectifs"]],
  "seconde/svt":["svtL",["Démarche scientifique et diversité du vivant","Organisation et fonctionnement des êtres vivants","Évolution, biodiversité et changements du milieu","Sols, agrosystèmes et enjeux contemporains","Corps humain et santé : analyser des données et des choix de prévention"]],
  "seconde/histoire":["hg",[
   ["histoire","Mondes méditerranéens de l’Antiquité et du Moyen Âge"],
   ["histoire","Ouverture atlantique et transformations européennes"],
   ["geographie","Environnement, développement et inégalités à différentes échelles"],
   ["geographie","Mobilités, réseaux et territoires"],
   ["histoire","États, idées et sociétés dans l’Europe moderne"]
  ]],
  "premiere/histoire":["hg",[
   ["histoire","Révolutions et constructions nationales"],
   ["geographie","Métropolisation et hiérarchie des espaces urbains"],
   ["histoire","Sociétés, citoyenneté et industrialisation au XIXe siècle"],
   ["geographie","Espaces productifs et recompositions rurales"],
   ["histoire","Première Guerre mondiale : sociétés et empires en recomposition"]
  ]],
  "terminale/histoire":["hg",[
   ["histoire","Crises des années 1930 et Seconde Guerre mondiale"],
   ["geographie","Mers, océans et flux de la mondialisation"],
   ["histoire","Guerre froide et décolonisations"],
   ["geographie","Intégration régionale, tensions et coopérations"],
   ["histoire","Mutations politiques et sociétés depuis les années 1970"]
  ]],
  "terminale/francais":["fr",["Atelier : sélectionner et justifier des lectures","Atelier : analyser les procédés d’un texte","Atelier : construire une argumentation écrite","Atelier : présenter une lecture et débattre","Atelier : dossier personnel et retour critique"]]
 };
 const h=["seconde","premiere","terminale"].includes(niveau), terminalFrench=niveau==="terminale"&&matiere==="francais";
 const special=h&&(
  ["premiere","terminale"].includes(niveau)&&["mathematiques","physique-chimie","ses","svt","philosophie"].includes(matiere)
  ||["histoire","francais","anglais","ses","svt","mathematiques","physique-chimie"].includes(matiere)
 );
 const phase=["compétence","étude","application","projet","synthèse"];
 const track=rep[niveau+"/"+matiere];
 const out=[];
 if(track&&(coveredCount<5||matiere==="histoire"&&h||terminalFrench)){
  for(const [i,item] of track[1].entries()){
   const [subject,titre]=Array.isArray(item)?item:[matiere,item];
   out.push({periode:i+1,titre,matiere:subject,type:terminalFrench?"atelier-indicatif":"repere-editorial",format:phase[i],source:refs[track[0]][1]});
  }
 }
 const refKeys=new Set(out.length?[track[0]]:[]);
 if(special)refKeys.add("cycleT");
 if(niveau==="5e"&&["francais","mathematiques"].includes(matiere))refKeys.add("fr5");
 if(["CP","CE1","CE2","CM1","CM2","6e","4e","3e","seconde","premiere","terminale"].includes(niveau)&&matiere==="mathematiques")refKeys.add("math");
 if(niveau==="premiere"&&matiere==="francais"){refKeys.add("fr");refKeys.add("fr1");}
 const reserve=terminalFrench?"Pas de français commun en terminale des voies générale et technologique. Ces ateliers fictifs n’attribuent ni une voie ni la spécialité HLP. La voie réelle doit être précisée avant tout alignement réglementaire.":
  special&&matiere==="histoire"?"Repères du tronc commun, d’orientation générale au cycle terminal. La voie exacte et l’éventuelle spécialité HGGSP ne sont pas déclarées pour ce groupe.":
  special?"La voie, série, spécialité ou option de cette classe n’est pas déclarée. Projection pédagogique indicative, pas programme réglementaire.":"";
 return {reperes:out,reserve,references:[...refKeys].map(k=>({titre:refs[k][0],url:refs[k][1]}))};
}
async function classPlanningStage(env,key){
 const reply=(value,status=200)=>Response.json(value,{status,headers:{...EE,"cache-control":"private, no-store"}});
 if(!Object.hasOwn(personas,key)||!mixProfRole(key)||mixParentRole(key))
  return reply({erreur:"planning-classe-hors-perimetre"},403);
 const db=env.DB;
 const q=await db.prepare("SELECT id,nom,niveau,matiere FROM professeurs_classes WHERE prof_id=? ORDER BY nom COLLATE NOCASE,id LIMIT 80").bind(personas[key].id).all();
 const rows=Array.isArray(q?.results)?q.results:[];
 const calendar=CALENDRIER_REUNION_2026_2027;
 if(!rows.length)return reply({...calendar,classes:[]});
 try{
  classPlanningCatalogue??=(async()=>{
   const loc=K2["/maquette-parcours/catalogue-recette.json"];
   if(!Array.isArray(loc)||typeof loc[1]!=="string")throw new Error("Catalogue non servi");
   const u=Uint8Array.from(atob(loc[1]),x=>x.charCodeAt(0));
   const cat=await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
   if(!Array.isArray(cat.notions))throw new Error("Notions non servies");
   return cat;
  })().catch(e=>{classPlanningCatalogue=undefined;throw e;});
  const data=await classPlanningCatalogue;
  return reply(buildPlanningClasses({rows,catalogue:data,calendar,schoolDays:classPlanningSchoolDays,support:curriculumSupport,programmeSources:classPlanningProgrammeSources}));
 }catch{return reply({erreur:"planning-classes-indisponible"},503);}
}
async function overlayJournal(request,db,account,settingsOnly=false){
 const reply=(value,status=200)=>Response.json(value,{status,headers:{...EE,"cache-control":"private, no-store"}});
 const now=Date.now(), cutoff=now-90*86400000;
 const zones=["parcours","notion","programme","bureau","discuter","atelier","jeu","labo","agenda","famille","enseigner"];
 const readState=()=>db.prepare("SELECT generation,depuis FROM maquette_recette_agenda_prive WHERE compte_id=?").bind(account).first();
 if(request.method==="GET"){
  const cfg=await readState();
  if(!cfg?.depuis)return reply({actif:false,entrees:[]});
  if(settingsOnly)return reply({actif:true,generation:cfg.generation,depuis:cfg.depuis});
  const rows=await db.prepare(`SELECT cle AS id,categorie AS zone,debut,fin,evenement AS type,duree_s AS duree FROM maquette_recette_agenda_journal
   WHERE compte_id=? AND fin>=? AND generation=? ORDER BY fin DESC LIMIT 2000`).bind(account,cutoff,cfg.generation).all();
  return reply({actif:true,generation:cfg.generation,depuis:cfg.depuis,entrees:rows.results||[]});
 }
 const b=await lirePetitJson(request,768).catch(()=>null);
 if(!b||typeof b!=="object")return reply({erreur:"journal-invalide"},400);
 if(b.action==="regler"&&typeof b.actif==="boolean"&&Object.keys(b).length===2){
  if(b.actif){
   await db.prepare(`INSERT INTO maquette_recette_agenda_prive(compte_id,generation,depuis) VALUES(?,?,?)
    ON CONFLICT(compte_id) DO UPDATE SET generation=excluded.generation,depuis=excluded.depuis WHERE depuis IS NULL`).bind(account,crypto.randomUUID(),now).run();
  }else{
   await db.batch([db.prepare("UPDATE maquette_recette_agenda_prive SET depuis=NULL,generation=? WHERE compte_id=?").bind(crypto.randomUUID(),account),
    db.prepare("DELETE FROM maquette_recette_agenda_journal WHERE compte_id=?").bind(account)]);
  }
  const s=await readState();return reply(s?.depuis?{actif:true,generation:s.generation,depuis:s.depuis}:{actif:false});
 }
 if(b.action==="effacer"&&Object.keys(b).length===1){
  await db.batch([db.prepare("UPDATE maquette_recette_agenda_prive SET generation=?,depuis=CASE WHEN depuis IS NULL THEN NULL ELSE ? END WHERE compte_id=?").bind(crypto.randomUUID(),now,account),
   db.prepare("DELETE FROM maquette_recette_agenda_journal WHERE compte_id=?").bind(account)]);
  const s=await readState();return reply(s?.depuis?{actif:true,generation:s.generation,depuis:s.depuis}:{actif:false});
 }
 if(!idRecette(b.generation)||!idRecette(b.id)||!zones.includes(b.zone))return reply({erreur:"journal-invalide"},400);
 let start=b.debut,end=b.fin,duration=0;
 if(b.action==="temps"&&Object.keys(b).length===6){
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<now-43200000||end>now+15000||end-start<1000||end-start>7200000)return reply({erreur:"journal-duree-invalide"},400);
  duration=Math.floor((end-start)/1000);
 }else if(b.action==="seance-faite"&&Object.keys(b).length===5&&b.zone==="agenda"&&Number.isInteger(b.duree)&&b.duree>=60&&b.duree<=43200){
  start=end=now;duration=b.duree;
 }else return reply({erreur:"journal-invalide"},400);
 const saved=await db.prepare(`INSERT INTO maquette_recette_agenda_journal(compte_id,cle,generation,categorie,debut,fin,evenement,duree_s)
  SELECT compte_id,?,generation,?,?,?,?,? FROM maquette_recette_agenda_prive
  WHERE compte_id=? AND generation=? AND depuis IS NOT NULL AND depuis<=? AND
  (EXISTS (SELECT 1 FROM maquette_recette_agenda_journal WHERE compte_id=? AND cle=?) OR
   (SELECT count(*) FROM maquette_recette_agenda_journal WHERE compte_id=? AND fin>=?)<2000)
  ON CONFLICT(compte_id,cle) DO UPDATE SET fin=excluded.fin,duree_s=excluded.duree_s
  WHERE generation=excluded.generation AND categorie=excluded.categorie AND evenement='temps' AND debut=excluded.debut AND fin<excluded.fin
  RETURNING cle`).bind(b.id,b.zone,start,end,b.action,duration,account,b.generation,start,account,b.id,account,cutoff).first();
 await db.prepare("DELETE FROM maquette_recette_agenda_journal WHERE compte_id=? AND fin<?").bind(account,cutoff).run();
 return reply({enregistre:!!saved});
}
async function relirePrevisionsEloi(db,account,type,classe=null){
 const elo="e378f0b4-9681-4808-aabf-bd0e9d7b73ce", maths="5544553d-f992-481a-a2e9-ffdc50becb15";
 if(account!==elo||type!=="famille"&&(type!=="ecole"||classe!==maths))return [];
 const q=await db.prepare("SELECT document FROM maquette_recette_agenda_previsions WHERE compte_id=? AND origine='demo-amorcage' AND categorie=? AND classe_id IS ? ORDER BY jour,heure,id LIMIT 180").bind(account,type,classe).all();
 return (q.results||[]).map(r=>JSON.parse(r.document));
}
async function overlaySchool(env,key){
 const reply=(value,status=200)=>Response.json(value,{status,headers:{...EE,"cache-control":"private, no-store"}});
 const account=personas[key].id,teacher=mixProfRole(key)&&!mixParentRole(key);
 try{
  const rows=(await env.DB.prepare(teacher?
   "SELECT id,prof_id,nom,niveau,matiere FROM professeurs_classes WHERE prof_id=? ORDER BY nom COLLATE NOCASE,id LIMIT 80":
   `SELECT c.id,c.prof_id,c.nom,c.niveau,c.matiere FROM professeurs_classes c JOIN professeurs_eleves e
    ON c.id=e.classe_id AND c.prof_id=e.prof_id WHERE e.eleve_id=? AND length(e.accord_version)>0 ORDER BY c.nom,c.id LIMIT 40`).bind(account).all()).results||[];
  if(!rows.length)return reply({classes:[]});
  const scopes=new Map();
  for(const item of rows){if(!scopes.has(item.prof_id))scopes.set(item.prof_id,new Set());scopes.get(item.prof_id).add(item.id);}
  if(!teacher&&scopes.size>20)return reply({erreur:"planning-classes-indisponible"},503);
  const catalogue=await overlayCatalogue();
  const all=await Promise.all([...scopes].map(async([prof,allowed])=>{
   const full=teacher?rows:(await env.DB.prepare("SELECT id,prof_id,nom,niveau,matiere FROM professeurs_classes WHERE prof_id=? ORDER BY nom COLLATE NOCASE,id LIMIT 80").bind(prof).all()).results||[];
   return buildPlanningClasses({rows:full,catalogue,calendar:CALENDRIER_REUNION_2026_2027,schoolDays:classPlanningSchoolDays,support:curriculumSupport}).classes
    .filter(c=>allowed.has(c.id)).map(c=>({id:c.id,nom:c.nom,matiere:c.matiereLibelle,events:c.events.map(e=>({id:e.id,date:e.date,heure:e.heure,duree:e.duree,titre:e.titre,type:e.type,notion:e.notions?.[0]?.id||""}))}));
  }));
  const plans=all.flat();
  if(key==="enfant-foyer-elo"){
   const selected=plans.find(x=>x.id==="5544553d-f992-481a-a2e9-ffdc50becb15");
   if(selected){
    const events=await relirePrevisionsEloi(env.DB,account,"ecole",selected.id);
    if(events.length)selected.events=events;
   }
  }
  return reply({classes:plans});
 }catch{return reply({erreur:"planning-classes-indisponible"},503);}
}
async function overlayCatalogue(){
 classPlanningCatalogue??=(async()=>{
  const loc=K2["/maquette-parcours/catalogue-recette.json"];
  const zip=Uint8Array.from(atob(loc[1]),x=>x.charCodeAt(0));
  const result=await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
  if(!Array.isArray(result.notions))throw Error("Catalogue non servi");
  return result;
 })().catch(e=>{classPlanningCatalogue=undefined;throw e;});
 return classPlanningCatalogue;
}
async function overlayProgress(env,key){
 const account=personas[key].id, child=key==="enfant"||Object.hasOwn(personas[key],"niveau");
 const reply=data=>Response.json(data,{headers:{...EE,"cache-control":"private, no-store"}});
 if(!child)return reply({resultats:[]});
 const r=await env.DB.prepare(`SELECT 'famille' AS origine,a.id,a.type,a.parametres,r.maj_le,r.duree_s,r.meilleur,r.total
  FROM familles_resultats r JOIN familles_activites a ON a.id=r.activite_id WHERE r.enfant_id=? AND r.termine=1
  UNION ALL SELECT 'ecole',a.id,a.type,a.parametres,r.maj_le,r.duree_s,r.meilleur,r.total
  FROM professeurs_resultats r JOIN professeurs_activites a ON a.id=r.activite_id WHERE r.eleve_id=? AND r.termine=1
  ORDER BY maj_le DESC LIMIT 300`).bind(account,account).all();
 const labels={evaluation:"Évaluation",objectif:"Objectif",cahier:"Cahier",defi:"Défi"};
 return reply({resultats:(r.results||[]).flatMap(x=>{
  const stamp=String(x.maj_le).replace(" ","T");
  const at=Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(stamp)?stamp:stamp+"Z");
  if(!Number.isFinite(at))return [];
  let title=labels[x.type]||"Travail";try{const p=JSON.parse(x.parametres);if(typeof p.libelle==="string"&&p.libelle.trim())title=p.libelle.trim().slice(0,120);}catch{}
  return [{id:x.id,origine:x.origine,titre:title,date:at,duree:Number.isInteger(x.duree_s)&&x.duree_s>0?x.duree_s:null,reussis:x.meilleur,total:x.total}];
 })});
}
function buildEloiDemo({days,school,catalogue,until="2026-12-06",now=Date.now()}){
 const debut="2026-08-18",fin=until<"2026-12-06"?until:"2026-12-06";
 const subjects={francais:"Français",anglais:"Anglais",espagnol:"Espagnol",emc:"EMC",musique:"Éducation musicale",histoire:"Histoire-géographie",technologie:"Technologie",svt:"SVT","physique-chimie":"Physique-chimie",eps:"EPS","arts-plastiques":"Arts plastiques",mathematiques:"Mathématiques"};
 const timetable=[
  [["08:00","francais"],["09:05","anglais"],["10:20","svt"],["11:25","technologie"],["13:05","histoire"],["14:10","eps"]],
  [["08:00","histoire"],["09:05","francais"],["10:20","physique-chimie"],["11:25","anglais"],["13:05","arts-plastiques"],["14:10","musique"]],
  [["08:00","anglais"],["09:05","francais"],["10:20","technologie"],["11:25","eps"]],
  [["08:00","francais"],["09:05","histoire"],["10:20","physique-chimie"],["11:25","espagnol"],["13:05","eps"],["14:10","technologie"]],
  [["08:00","svt"],["09:05","francais"],["10:20","histoire"],["11:25","espagnol"],["13:05","emc"],["14:10","anglais"]]
 ];
 const eps=["Relais : transmettre le témoin en mouvement","Endurance : tenir une allure régulière","Sports collectifs : se démarquer","Échauffement : construire sa routine","Équilibre et coordination"];
 const arts=["Composer avec les contrastes","Images et points de vue","Dessiner un espace en profondeur","Matériaux et textures","Une image, plusieurs interprétations"];
 const oral={anglais:["Décrire une routine et poser une question","Raconter une journée au passé","Comprendre et restituer un dialogue","Donner son avis sur une activité"],espagnol:["Se présenter et saluer","Parler de sa famille","Dire l’heure et parler de son emploi du temps","Décrire un lieu","Parler de ses goûts"]};
 const docs=["Comparer deux explications et noter une différence","Relever l’auteur, la date et l’idée principale","Choisir un exemple fiable et l’expliquer avec ses mots","Préparer une question à poser au prochain cours","Réunir deux repères pour compléter la fiche"];
 const notes=["Refait un exemple sans regarder le corrigé, puis note le point qui reste fragile.","Prépare deux exercices et vérifie la méthode, sans chercher à aller plus vite.","Compare sa démarche avec le cours et reformule la règle en deux phrases.","Relit les consignes, termine, puis prépare une question pour le professeur.","Consacre cinq minutes à retrouver de mémoire les repères clés."];
 const kinds={cours:"Cours",evaluation:"Évaluation en classe",entrainement:"Exercices guidés",diagnostic:"Diagnostic de rentrée",revision:"Révision en classe",remediation:"Reprise accompagnée",bilan:"Bilan",projet:"Projet"};
 const pool={};
 for(const n of catalogue?.notions||[]){
  if(n?.type!=="notion"||!n.classes?.includes("5e")||typeof n.id!=="string"||!n.titre)continue;
  const s=n.matiere==="geographie"?"histoire":n.matiere;if(!Object.hasOwn(subjects,s))continue;
  (pool[s]??=[]).push(n);
 }
 const uniqueDays=[...new Set(days)].filter(d=>d>=debut&&d<=fin).sort(),schoolSet=new Set(uniqueDays);
 const schoolRows=(school?.classes||[]).filter(c=>c.nom?.startsWith("5e B")).flatMap(c=>c.events||[]);
 const parse=s=>Number(s.slice(0,2))*60+Number(s.slice(3,5));
 const clock=n=>String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
 const plus=(d,i)=>new Date(Date.parse(d+"T12:00:00Z")+i*86400000).toISOString().slice(0,10);
 const dow=d=>(new Date(d+"T12:00:00Z").getUTCDay()+6)%7;
 const monday=d=>plus(d,-dow(d));
 const occurs=(d,h,n)=>Date.parse(d+"T"+h+":00+04:00")+n*60000<=now;
 const classes=[],work=[],parents=[],seq={};
 function record(list,day,time,duration,group,type,title,detail,actors,ref,notion=""){
  if(day<debut||day>fin||!occurs(day,time,duration))return null;
  const out={id:"eloi-demo-"+day+"-"+group+"-"+time+"-"+type.replaceAll(/[^a-z]/gi,"").toLowerCase(),day,time,duration,group,type,title,detail,actors,ref,...(notion?{notion}:{})};
  list.push(out);return out;
 }
 function topic(s,pos){
  const n=pool[s]?.[pos%pool[s].length];
  if(oral[s])return [oral[s][pos%oral[s].length],n?.id||""];
  if(n)return [n.titre,n.id];
  return s==="eps"?[eps[pos%eps.length],""]:s==="arts-plastiques"?[arts[pos%arts.length],""]:[subjects[s],""];
 }
 const weekList=[...new Set(uniqueDays.map(monday))];
 const weekly=new Map();
 for(const [index,d] of uniqueDays.entries()){
  const idx=dow(d),w=monday(d),week=weekList.indexOf(w),group=[];
  const busy=[];
  const matches=schoolRows.filter(e=>e.date===d).sort((a,b)=>a.heure.localeCompare(b.heure));
  for(const [j,e] of matches.entries()){
   const duration=Math.min(80,Math.max(30,Number(e.duree)||55));
   const hh=idx===2&&parse(e.heure)>=13*60?clock(10*60+20+j*60):e.heure, a=parse(hh);
   if(busy.some(([s,z])=>s<a+duration&&a<z))continue;
   busy.push([a,a+duration]);
   const n=e.notion&&pool.mathematiques?.find(x=>x.id===e.notion);
   const item=record(classes,d,hh,duration,"ecole","Présentiel",e.titre,(kinds[e.type]||"Séance")+" · 5e B",["Éloi"],w,n?.id);
   if(item){group.push(item);item.forecastId=e.id;item.subject="Mathématiques";}
  }
  for(const [slot,[h,s]] of timetable[idx].entries()){
   const dur=s==="eps"&&idx!==2?75:50,a=parse(h);
   if(busy.some(([start,end])=>start<a+dur&&a<end))continue;
   const ord=seq[s]??0;seq[s]=ord+1;
   const [label,n]=topic(s,Math.floor(ord/3));
   const phase=ord%3;
   const intro=phase===0?"Découverte guidée":phase===1?"Exercices et échanges":"Trace écrite et réinvestissement";
   const detail=(s==="eps"?"Pratique encadrée":intro)+" · avec le professeur, salle de classe ou installations du collège";
   const row=record(classes,d,h,dur,"ecole","Présentiel",subjects[s]+" · "+label,detail,["Éloi"],w,n);
   if(row){row.subject=subjects[s];group.push(row);busy.push([a,a+dur]);}
  }
  const endOfSchool=Math.max(11*60+15,...busy.map(x=>x[1]));
  const slotFor=Math.max(endOfSchool+45,idx===2?15*60+20:17*60+(idx===0?20:idx===3?5:15));
  const linked=group.find(s=>s.subject==="Mathématiques")||group[(index+1)%group.length]||group[0];
  const short=linked?.title?.split(" · ").at(-1)||"Relecture et organisation du cartable";
  function home(time,dur,type,desc,which=linked){
   const item=record(work,d,clock(time),dur,"personnel",type,type+" · "+(which?.title?.split(" · ").at(-1)||short),desc,["Éloi"],w,which?.notion);
   if(item){item.subject=which?.subject;const x=weekly.get(w)||[];x.push(item);weekly.set(w,x);}
   return item;
  }
  if(idx===0||idx===1||idx===3||idx===4){
   const length=(idx===4?20:30)+5*((index+week)%3);
   home(slotFor,length,"Devoir",notes[(index+week)%notes.length]);
   if(idx===1&&week%2===0)home(slotFor+length+10,15+(week%3)*5,"Approfondissement","Un problème de transfert ou une nouvelle formulation, sans aide des parents.");
   if(idx===3&&week%2===1){
    const fromScience=group.find(s=>["SVT","Technologie","Physique-chimie","Histoire-géographie"].includes(s.subject));
    home(slotFor+length+10,15+(week%3)*5,"Recherche",docs[week%docs.length]+" dans le manuel, au CDI ou via une ressource déjà indiquée.",fromScience||linked);
   }
  }
  if(idx===2){
   const search=group.find(s=>["Histoire-géographie","Technologie","SVT"].includes(s.subject));
   home(slotFor,25+(week%3)*5,week%2===0?"Recherche":"Approfondissement",week%2===0?docs[week%docs.length]+" à partir des ressources du programme.":"Complète sa fiche, s’autoévalue et marque un point à revoir.",search||linked);
  }
 }
 for(const [i,w] of weekList.entries()){
  const wDays=uniqueDays.filter(d=>monday(d)===w), entries=weekly.get(w)||[];
  const mid=wDays.find(d=>dow(d)===2)||wDays.find(d=>dow(d)===1)||wDays[0];
  const thurs=wDays.find(d=>dow(d)===3)||wDays.at(-1),sunday=plus(w,6),shared=entries[0], late=entries.at(-1);
  if(!mid||!thurs)continue;
  const primary=i%2===0?"Nadia":"Thomas",secondary=primary==="Nadia"?"Thomas":"Nadia";
  const homeEnd=d=>Math.max(16*60+30,...entries.filter(x=>x.day===d).map(x=>parse(x.time)+x.duration));
  const t1=Math.max(17*60+20,homeEnd(mid)+15);
  record(parents,mid,clock(t1),12+(i%3)*3,"famille","Appui avec Éloi",primary+" et Éloi · point de mi-semaine",
   (shared?"Repartent de « "+shared.title.split(" · ").at(-1)+" ». ":"")+"Le parent demande à Éloi d’expliquer sa méthode et l’aide à choisir une seule prochaine action.",[primary,"Éloi"],w,shared?.notion);
  const t2=Math.max(18*60+25,homeEnd(thurs)+15,(thurs===mid?t1+30:0));
  const t3=t2+20;
  record(parents,thurs,clock(t2),12,"famille","Suivi parental",secondary+" · vérifie la charge et les échéances",
   (late?"Relit avec attention le repère « "+late.title.split(" · ").at(-1)+" » et prépare la suite. ":"Relit les échéances et vérifie que la charge laisse assez de temps de pause. ")+"N’intervient pas dans les réponses.",[secondary],w,late?.notion);
  record(parents,thurs,clock(t3),8,"famille","Relais entre parents",primary+" et "+secondary+" · relais de suivi",
   "Même bilan de semaine : ce qui est acquis, le point à laisser à l’autonomie et le prochain créneau d’appui. Pas de message envoyé.",["Nadia","Thomas"],w);
  if(schoolSet.has(plus(w,7))||sunday===fin){
   const together=record(parents,sunday,"16:40",18,"famille","Bilan partagé","Éloi, Nadia et Thomas · bilan de la semaine",
    "Éloi montre un travail dont il est fier, choisit une notion à revoir et se réserve deux créneaux. Ses parents vérifient que le temps de repos reste préservé.",["Éloi","Nadia","Thomas"],w,late?.notion);
   if(together&&i%3===0)record(parents,sunday,"17:08",10,"famille","Relais entre parents","Nadia et Thomas · préparer la semaine qui suit",
    "Répartissent les deux points de suivi à venir et laissent Éloi choisir l’ordre de ses révisions.",["Nadia","Thomas"],w);
  }
 }
 const events=[...classes,...work,...parents].sort((a,b)=>a.day.localeCompare(b.day)||a.time.localeCompare(b.time)||a.id.localeCompare(b.id));
 return {debut,fin,events,coverage:{courses:classes.length,home:work.length,follow:parents.length,days:uniqueDays.length,weeks:weekList.length}};
}
function planningsFamilleDemo({scenario,days,calendar,now=Date.now()}){
 const targetDay=new Intl.DateTimeFormat("sv-SE",{timeZone:"Indian/Reunion",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(now));
 const monthSessions=new Map();
 for(const event of scenario.events){
  if(event.group!=="personnel"||!event.notion||event.type!=="Devoir")continue;
  const key=event.ref;
  if(!monthSessions.has(key))monthSessions.set(key,event);
 }
 const results=[],parents=["Nadia","Thomas"],schoolDates=new Set(days);
 function row(day,time,duration,title,goal,parentsIn,notion,hol=false){
  const starts=Date.parse(day+"T"+time+":00+04:00"),done=starts+duration*60000<=now;
  const type=hol?"Travail parental · vacances":"Travail parental · semaine scolaire";
  const authors=parentsIn.join(" et "),level=done?(notion?"Repère de progression : méthode expliquée":"Repère de progression : activité relue"):"À faire, sans obligation de note";
  const eleve="Éloi", id="eloi-demo-travail-parent-"+day;
  results.push({id,day,time,duration,group:"famille",type,title,detail:authors+" propose"+(parentsIn.length>1?"nt":"")+" : "+goal+". "+level+".",actors:[...parentsIn,eleve],notion,done,parentWork:true,hol});
 }
 for(const [i,[w,r]] of [...monthSessions.entries()].entries()){
  row(r.day,r.time,r.duration,"Travail donné · "+r.title.replace(/^Devoir · /,""),
   "reprendre le dernier cours, expliquer une méthode puis choisir un exercice à vérifier", [parents[i%2]],r.notion,false);
  results.at(-1).ref=w;results.at(-1).basedOn=r.id;
 }
 for(const [day,time,title,goal,authors,notion] of [
  ["2026-10-14","10:10","Vacances · Mesurer et partager à parts égales","partager une recette simple, puis noter deux fractions équivalentes",["Nadia"],"fractions"],
  ["2026-10-21","10:20","Vacances · Deux sources, une idée","comparer le manuel et une ressource déjà revue ensemble, puis expliquer une idée à l’oral",["Thomas"],""],
  ["2026-12-23","10:15","Vacances · Un menu et ses proportions","ajuster une petite recette et expliquer le calcul sans refaire une série d’exercices",["Nadia"],"fractions"],
  ["2027-01-06","10:20","Vacances · Carnet d’observation","décrire une observation en trois phrases et distinguer ce qui est observé de ce qui est supposé",["Thomas"],""],
  ["2027-01-20","10:15","Vacances · Point sur les acquis","choisir une notion à revoir et expliquer un exemple à ses parents, sans correction à sa place",["Nadia","Thomas"],"fractions"]
 ]){
  const within=calendar.vacances.some(v=>day>=v.debut&&(!v.reprise||day<v.reprise));
  if(!within||schoolDates.has(day))continue;
  row(day,time,15,title,goal,authors,notion,true);
 }
 for(const [day,authors] of [["2026-12-10",["Thomas"]],["2026-12-17",["Nadia"]]]){
  if(schoolDates.has(day)&&day>targetDay)row(day,"19:15",15,"Travail donné · Bilan après les cours",
   "faire un exercice court sur les fractions puis expliquer comment reconnaître deux fractions égales",authors,"fractions");
 }
 return results.sort((a,b)=>a.day.localeCompare(b.day));
}
async function relireComplementsAgendaEloi(db,account,who){
 const elo="e378f0b4-9681-4808-aabf-bd0e9d7b73ce";
 if(account!==elo||!["Éloi","Nadia","Thomas"].includes(who))return [];
 const q=await db.prepare("SELECT document FROM maquette_recette_agenda_complements WHERE compte_id=? AND origine='demo-amorcage'"+(who==="Éloi"?"":" AND categorie='famille'")+" ORDER BY jour,heure,id LIMIT 1800").bind(account).all();
 return (q.results||[]).map(r=>JSON.parse(r.document)).filter(e=>e.prevu===true&&e.actors?.includes(who));
}
async function overlayEloiDemo(env,key){
 const child="enfant-foyer-elo",lead="parent-foyer-a",second="parent-foyer-b";
 const reply=(data,status=200)=>Response.json(data,{status,headers:{...EE,"cache-control":"private, no-store"}});
 if(![child,lead,second].includes(key))return reply({erreur:"scenario-hors-perimetre"},403);
 const known={ [child]:"e378f0b4-9681-4808-aabf-bd0e9d7b73ce",[lead]:"c9dd8ea3-909d-44ea-ae43-cc69b42a17b9",[second]:"19071998-b5aa-4719-a276-e451732fc487" };
 if(Object.keys(known).some(a=>personas[a]?.id!==known[a]))return reply({erreur:"scenario-hors-perimetre"},403);
 const who=key===lead?"Nadia":key===second?"Thomas":"Éloi";
 try{
  const owner=await env.DB.prepare("SELECT 1 AS ok FROM familles_liens WHERE enfant_id=? AND parent_id=? AND length(consentement_version)>0").bind(known[child],known[lead]).first();
  const coparent=await env.DB.prepare("SELECT 1 AS ok FROM maquette_foyers_coparents WHERE enfant_id=? AND parent_reference=? AND parent_id=? AND length(consentement_version)>0").bind(known[child],known[lead],known[second]).first();
  if(!owner||!coparent)return reply({erreur:"scenario-hors-perimetre"},403);
  const local=new Intl.DateTimeFormat("sv-SE",{timeZone:"Indian/Reunion",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const fin=local<"2026-12-06"?local:"2026-12-06";
  const scenario={debut:"2026-08-18",fin,events:await relireHistoriqueRecette(env.DB,known[key],fin)};
  const parentWork=(await relirePrevisionsEloi(env.DB,known[child],"famille")).filter(e=>e.actors.includes(who));
  const events=scenario.events.filter(e=>e.actors.includes(who));
  const stats=Object.fromEntries(["ecole","personnel","famille"].map(layer=>{const entries=events.filter(e=>e.group===layer);return [layer,{n:entries.length,minutes:entries.reduce((a,e)=>a+e.duration,0)}];}));
  return reply({simulation:true,role:who==="Éloi"?"eleve":"parent",acteur:who,debut:scenario.debut,fin:scenario.fin,stats,events,parentWork,planning:await relireComplementsAgendaEloi(env.DB,known[child],who),derniereDateAgenda:"2027-07-02",last:events.at(-1)?.day});
 }catch{return reply({erreur:"scenario-demo-indisponible"},503);}
}
function progressionDefi(local){
 const entries=[
 ["Fractions","fractions",[
 ["Combien valent 1/5 + 2/5 ?",["3/10","3/5","2/25"],1],
 ["Quelle fraction est égale à 1/2 ?",["3/8","3/6","1/4"],1],
 ["Quel nombre vaut 3/4 de 20 ?",["12","14","15"],2],
 ["Quelle fraction est la plus grande ?",["2/7","6/7","4/7"],1],
 ["Comment simplifier 8/12 ?",["2/3","4/3","1/3"],0]]],
 ["Proportionnalité","proportionnalite",[
 ["Trois cahiers coûtent 6 €. Combien coûtent cinq cahiers au même prix unitaire ?",["8 €","10 €","12 €"],1],
 ["Une recette pour 4 demande 200 g. Quelle quantité pour 6 ?",["250 g","300 g","400 g"],1],
 ["Quelle fraction représente 25 % ?",["1/2","1/5","1/4"],2],
 ["Une réduction de 10 % sur 40 € représente…",["4 €","10 €","36 €"],0],
 ["40 minutes pour 8 pages à rythme constant : pour 4 pages ?",["10 min","20 min","32 min"],1]]],
 ["Calcul mental","priorites-operatoires",[
 ["Quel est le résultat de 2 + 3 × 4 ?",["20","14","24"],1],
 ["Calcule (8 + 4) ÷ 3.",["4","6","9"],0],
 ["Calcule 18 − 2 × 5.",["80","16","8"],2],
 ["Calcule 3 × (2 + 6).",["12","24","18"],1],
 ["Quel calcul doit être fait en premier dans 9 + (4 − 1) × 2 ?",["9 + 4","4 − 1","1 × 2"],1]]],
 ["Angles et triangles","angles",[
 ["Combien vaut la somme des angles d’un triangle ?",["90°","180°","360°"],1],
 ["Un triangle a deux angles de 40°. Quel est le troisième ?",["80°","100°","140°"],1],
 ["Combien mesure un angle droit ?",["45°","90°","120°"],1],
 ["Un triangle équilatéral a des angles de…",["30°","60°","90°"],1],
 ["Un angle obtus peut mesurer…",["45°","90°","125°"],2]]]
 ];
 const n=Math.floor(Date.parse(local+"T00:00:00Z")/86400000);
 return entries[((n%entries.length)+entries.length)%entries.length]||entries[0];
}
function progressionTemps(intervals,cutoff,now){
 let total=0,last=cutoff;const daily=new Map();
 for(const row of intervals){
  if(!Number.isSafeInteger(row.debut)||!Number.isSafeInteger(row.fin))continue;
  let from=Math.max(row.debut,last,cutoff),to=Math.min(row.fin,now);
  if(to<=from)continue;
  last=to;
  while(from<to){
   const local=new Date(from+14400000).toISOString().slice(0,10);
   const midnight=Date.parse(local+"T00:00:00+04:00")+86400000,end=Math.min(to,midnight),secs=end-from;
   daily.set(local,(daily.get(local)||0)+secs);total+=secs;from=end;
  }
 }
 const joursActifs=[...daily].map(([jour,ms])=>({jour,secondes:Math.floor(ms/1000)})).filter(e=>e.secondes>0);
 return {actif:true,secondes30:Math.floor(total/1000),jours:joursActifs.length,joursActifs};
}
function resumeRythmeDemo(groups,fin){
 const dates=new Map(),full=new Set();
 const start=new Date(Date.parse(fin+"T12:00:00Z")-29*86400000).toISOString().slice(0,10);
 for(const [type,events] of Object.entries(groups))for(const e of events){
  if(e.day>fin)continue;
  full.add(e.day);
  if(e.day<start)continue;
  const row=dates.get(e.day)||{jour:e.day,ecole:0,maison:0,famille:0,minutes:0};
  row[type]++;
  row.minutes+=e.duration;
  dates.set(e.day,row);
 }
 return {jours:[...dates.values()].sort((a,b)=>a.jour.localeCompare(b.jour)),joursDepuisRentree:full.size};
}
function resumeApprentissagesDemo(ecole,maison,notionIndex){
 const rows=new Map();
 for(const [type,events] of [["ecole",ecole],["maison",maison]])for(const e of events){
  if(typeof e.notion!=="string"||!notionIndex.has(e.notion))continue;
  const n=notionIndex.get(e.notion);
  const x=rows.get(e.notion)||{id:n.id,titre:n.titre,matiere:n.matiere,ecole:0,maison:0,dernier:e.day};
  x[type]++;
  if(e.day>x.dernier)x.dernier=e.day;
  rows.set(e.notion,x);
 }
 return [...rows.values()].sort((a,b)=>b.dernier.localeCompare(a.dernier)||a.titre.localeCompare(b.titre,"fr"));
}
async function relireHistoriqueRecette(db,account,local,classes=null){
 if(classes&&classes.length===0)return [];
 const select="SELECT document FROM maquette_recette_progression_evenements WHERE compte_id=? AND origine='demo-amorcage' AND jour<=?"+(classes?" AND classe_id IN ("+classes.map(()=>"?").join(",")+")":"")+" ORDER BY debut_ms,id LIMIT 900";
 const q=await db.prepare(select).bind(account,local,...(classes||[])).all();
 return (q.results||[]).map(r=>JSON.parse(r.document));
}
async function progressionEloiDemo(env,key,role,catalogue,local){
 const child="enfant-foyer-elo",lead="parent-foyer-a",second="parent-foyer-b";
 const elo="e378f0b4-9681-4808-aabf-bd0e9d7b73ce",nad="c9dd8ea3-909d-44ea-ae43-cc69b42a17b9",tho="19071998-b5aa-4719-a276-e451732fc487";
 if(personas[child]?.id!==elo||personas[lead]?.id!==nad||personas[second]?.id!==tho)return null;
 const account=personas[key]?.id;
 const who=key===child&&role==="eleve"?"Éloi":key===lead&&role==="parent"?"Nadia":key===second&&role==="parent"?"Thomas":role==="enseignant"?"enseignant":null;
 if(!who||!account)return null;
 const db=env.DB;
 const all=async(q,...p)=>(await db.prepare(q).bind(...p).all()).results||[];
 let classes=[];
 if(who==="enseignant"||who==="Éloi"){
  classes=await all("SELECT c.id,c.nom,c.matiere FROM professeurs_eleves e JOIN professeurs_classes c ON c.id=e.classe_id AND c.prof_id=e.prof_id WHERE e.eleve_id=? AND length(e.accord_version)>0"+(who==="enseignant"?" AND e.prof_id=?":"")+" ORDER BY c.nom,c.id LIMIT 40",elo,...(who==="enseignant"?[account]:[]));
  if(who==="enseignant"&&!classes.length)return null;
 }else{
  const owner=await db.prepare("SELECT 1 FROM familles_liens WHERE enfant_id=? AND parent_id=? AND length(consentement_version)>0").bind(elo,nad).first();
  if(!owner)return null;
  if(who==="Thomas"&&!await db.prepare("SELECT 1 FROM maquette_foyers_coparents WHERE enfant_id=? AND parent_reference=? AND parent_id=? AND length(consentement_version)>0").bind(elo,nad,tho).first())return null;
 }
 const resp=await overlaySchool(env,child);
 if(!resp.ok)return null;
 const school=await resp.json(),until=local<"2026-12-06"?local:"2026-12-06";
 const stored=await relireHistoriqueRecette(env.DB,account,until,who==="enseignant"?classes.map(c=>c.id):null);
 if(!stored.length)return null;
 const sc={debut:"2026-08-18",fin:until,events:stored};
 const notionIndex=new Map((catalogue?.notions||[]).filter(n=>n.type==="notion").map(n=>[n.id,n]));
 const notion=e=>{const x=notionIndex.get(e?.notion);return x?{id:x.id,titre:x.titre}:null;};
 const latest=events=>events.slice(-3).reverse().map(e=>({jour:e.day,titre:e.title,notion:notion(e)}));
 const ecole=sc.events.filter(e=>e.group==="ecole"),maison=sc.events.filter(e=>e.group==="personnel"),famille=sc.events.filter(e=>e.group==="famille"&&e.actors.includes(who));
 const coursDuProf=[];
 const schoolBrief=classes.flatMap(c=>{
  const plan=school.classes?.find(x=>x.id===c.id);
  if(!plan)return [];
  const previous=plan.events.filter(e=>e.date<=until);
  const projected=new Map(previous.map(e=>[e.id,e]));
  const cours=ecole.filter(e=>projected.has(e.forecastId));
  coursDuProf.push(...cours);
  const recent=cours.map(e=>({...e,title:projected.get(e.forecastId).titre}));
  return [{id:c.id,nom:c.nom,seances:cours.length,notions:new Set(cours.map(e=>e.notion).filter(n=>notionIndex.has(n))).size,
   recent:latest(recent),prochain:plan.events.find(e=>e.date>local)||null}];
 });
 const base={historiqueEnregistre:true,debut:sc.debut,fin:sc.fin,eleve:"Éloi",kind:who==="enseignant"?"enseignant":who==="Éloi"?"eleve":"parent"};
 if(who==="enseignant")return {...base,classes:schoolBrief,rythme:resumeRythmeDemo({ecole:coursDuProf},sc.fin)};
 if(who!=="Éloi")return {...base,acteur:who,rythme:resumeRythmeDemo({famille},sc.fin),points:famille.length,partages:famille.filter(e=>e.actors.includes("Éloi")).length,recent:latest(famille).map(({jour,titre})=>({jour,titre}))};
 const subjects=new Map();
 for(const e of [...ecole,...maison])if(e.subject){
  const s=subjects.get(e.subject)||{titre:e.subject,cours:0,maison:0,notions:new Set()};
  if(e.group==="ecole")s.cours++;else s.maison++;
  if(notionIndex.has(e.notion))s.notions.add(e.notion);
  subjects.set(e.subject,s);
 }
 return {...base,rythme:resumeRythmeDemo({ecole,maison,famille},sc.fin),cours:ecole.length,maison:maison.length,points:famille.length,classes:schoolBrief,
  apprentissages:resumeApprentissagesDemo(ecole,maison,notionIndex),matieres:[...subjects.values()].map(s=>({...s,notions:s.notions.size})).sort((a,b)=>a.titre.localeCompare(b.titre,"fr")),recent:latest(maison)};
}
function positionProgrammeRadar(niveau,catalogue,apprentissages,remises){
 const classe=String(niveau||"").trim().toLowerCase();
 if(!/^(6e|5e|4e|3e|seconde|premi[eè]re|terminale)$/.test(classe))return null;
 const cycle=classe==="6e"?"cycle-3":/^[345]e$/.test(classe)?"cycle-4":null;
 const equivalence=x=>String(x||"").toLowerCase().replace("è","e");
 const programme=new Map();
 for(const n of catalogue?.notions||[]){
  if(n?.type!=="notion"||!n.id||!n.matiere)continue;
  const classes=(Array.isArray(n.classes)?n.classes:[]).map(equivalence);
  const niveaux=(Array.isArray(n.niveaux)?n.niveaux:[]).map(equivalence);
  if(classes.length?!classes.includes(equivalence(classe)):!niveaux.includes(equivalence(classe))&&!(cycle&&niveaux.includes(cycle)))continue;
  programme.set(n.id,n.matiere);
 }
 const vues=new Set((apprentissages||[]).filter(n=>n?.ecole>0||n?.maison>0).map(n=>n.id));
 const scores=new Map();
 for(const r of remises||[]){
  const subjects=new Set();
  for(const n of r.notions||[]){
   const mat=programme.get(n.id);
   if(mat){vues.add(n.id);subjects.add(mat);}
  }
  // An assignment spanning several subjects cannot be attributed to each subject.
  if(subjects.size!==1||!Number.isInteger(r.score)||!Number.isInteger(r.total)||r.total<1||r.score<0||r.score>r.total)continue;
  const subj=[...subjects][0];
  const p=scores.get(subj)||{remises:0,points:0,total:0};
  p.remises++;p.points+=r.score;p.total+=r.total;scores.set(subj,p);
 }
 const axes=new Map();
 for(const [id,matiere] of programme){
  const a=axes.get(matiere)||{matiere,attendu:0,aborde:0};
  a.attendu++;if(vues.has(id))a.aborde++;axes.set(matiere,a);
 }
 if(!axes.size)return null;
 return {classe,support:"catalogue",axes:[...axes.values()].map(a=>({...a,evaluation:scores.get(a.matiere)||null}))};
}
async function mesurerSuiviFoyer(db,account,jour){
 const cte=`WITH enfants AS (
  SELECT c.enfant_id,c.parent_reference,f.prenom
  FROM maquette_foyers_coparents c
  JOIN familles_liens f ON f.enfant_id=c.enfant_id AND f.parent_id=c.parent_reference
  WHERE c.parent_id=? AND length(c.consentement_version)>0 AND length(f.consentement_version)>0
 ), actifs AS (
  SELECT e.enfant_id,e.prenom,a.id,a.type,a.echeance,a.parametres,
   CASE WHEN r.termine=1 THEN 1 ELSE 0 END AS remis,
   CASE WHEN EXISTS(SELECT 1 FROM maquette_relectures m
     WHERE m.origine='famille' AND m.eleve_id=e.enfant_id AND m.activite_id=a.id
       AND m.auteur_id=e.parent_reference AND m.revu_le IS NOT NULL) THEN 1 ELSE 0 END AS relu
  FROM enfants e JOIN familles_activites a ON a.parent_id=e.parent_reference
   AND (a.enfant_id=e.enfant_id OR a.enfant_id IS NULL) AND a.statut='active'
  LEFT JOIN familles_resultats r ON r.activite_id=a.id AND r.enfant_id=e.enfant_id
 )`;
 const q=async(sql,...xs)=>(await db.prepare(cte+sql).bind(account,...xs).all()).results||[];
 const [enfants,prochain]=await Promise.all([
  q(` SELECT e.prenom, count(a.id) AS actifs,
   sum(CASE WHEN a.id IS NOT NULL AND a.type='objectif' THEN 1 ELSE 0 END) AS objectifs,
   sum(CASE WHEN a.type<>'objectif' THEN 1 ELSE 0 END) AS attendus,
   sum(CASE WHEN a.type<>'objectif' AND a.remis=1 THEN 1 ELSE 0 END) AS remis,
   sum(CASE WHEN a.type<>'objectif' AND a.remis=1 AND a.relu=1 THEN 1 ELSE 0 END) AS relus,
   sum(CASE WHEN a.type<>'objectif' AND a.remis=0 AND a.echeance < ? THEN 1 ELSE 0 END) AS retard
   FROM enfants e LEFT JOIN actifs a ON a.enfant_id=e.enfant_id GROUP BY e.enfant_id ORDER BY e.prenom`,jour),
  q(` SELECT prenom,echeance,type,CASE WHEN json_valid(parametres) THEN json_extract(parametres,'$.libelle') END AS titre
   FROM actifs WHERE type<>'objectif' AND remis=0 AND echeance>=? ORDER BY echeance,id LIMIT 1`,jour)]);
 if(!enfants.length)return null;
 const totaux=Object.fromEntries(["actifs","objectifs","attendus","remis","relus","retard"].map(k=>[k,enfants.reduce((s,e)=>s+e[k],0)]));
 const p=prochain[0];
 return {...totaux,enfants:enfants.length,prenom:enfants.length===1?enfants[0].prenom:null,
  prochain:p&&/^\d{4}-\d{2}-\d{2}$/.test(p.echeance)?{echeance:p.echeance,titre:typeof p.titre==="string"&&p.titre.trim()?p.titre.slice(0,100):"Travail à remettre",prenom:p.prenom}:null};
}
async function mesurerAccompagnement(db,account,role,jour){
 if(role!=="parent"&&role!=="enseignant")return null;
 const fam=role==="parent", origine=fam?"famille":"professeur";
 const sources=fam?
  `FROM familles_activites a JOIN familles_liens e ON e.parent_id=a.parent_id AND length(e.consentement_version)>0
    AND (a.enfant_id=e.enfant_id OR a.enfant_id IS NULL)
    LEFT JOIN familles_resultats r ON r.activite_id=a.id AND r.enfant_id=e.enfant_id
    WHERE a.parent_id=? AND a.statut='active'`:
  `FROM professeurs_activites a JOIN professeurs_eleves e ON e.prof_id=a.prof_id AND length(e.accord_version)>0
    AND (a.eleve_id=e.eleve_id OR (a.classe_id IS NOT NULL AND a.classe_id=e.classe_id AND EXISTS
      (SELECT 1 FROM professeurs_classes c WHERE c.id=a.classe_id AND c.prof_id=a.prof_id)))
    LEFT JOIN professeurs_resultats r ON r.activite_id=a.id AND r.eleve_id=e.eleve_id
    WHERE a.prof_id=? AND a.statut='active'`;
 const enfant=fam?"e.enfant_id":"e.eleve_id", proprio=fam?"a.parent_id":"a.prof_id";
 const cte=`WITH actifs AS (
  SELECT DISTINCT a.id,a.type,a.echeance,a.parametres,${enfant} enfant,
   CASE WHEN r.termine=1 THEN 1 ELSE 0 END remis,
   CASE WHEN EXISTS(SELECT 1 FROM maquette_relectures m
     WHERE m.origine='${origine}' AND m.eleve_id=${enfant} AND m.activite_id=a.id
       AND m.auteur_id=${proprio} AND m.revu_le IS NOT NULL) THEN 1 ELSE 0 END relu
  ${sources}
 )`;
 const q=async(sql)=>(await db.prepare(cte+sql).bind(account,jour).first())||{};
 const [stats,p]=await Promise.all([
  q(` SELECT count(DISTINCT id) actifs,count(DISTINCT enfant) destinataires,
    count(DISTINCT CASE WHEN type='objectif' THEN id END) objectifs,
    coalesce(sum(type<>'objectif'),0) attendus,
    coalesce(sum(type<>'objectif' AND remis=1),0) remis,
    coalesce(sum(type<>'objectif' AND remis=1 AND relu=1),0) relus,
    coalesce(sum(type<>'objectif' AND remis=0 AND echeance<?),0) retard FROM actifs`),
  q(` SELECT id,echeance,CASE WHEN json_valid(parametres) THEN json_extract(parametres,'$.libelle') END titre,
    count(*) restant FROM actifs WHERE type<>'objectif' AND remis=0 AND echeance>=?
    GROUP BY id,echeance ORDER BY echeance,id LIMIT 1`)]);
 return {...stats,prochain:p.echeance&&/^\d{4}-\d{2}-\d{2}$/.test(p.echeance)?
  {echeance:p.echeance,titre:typeof p.titre==="string"&&p.titre.trim()?p.titre.slice(0,100):"Travail à remettre",restant:p.restant}:null};
}
async function progressionProfilStage(request,env,key){
 const api=(v,status=200)=>Response.json(v,{status,headers:{...EE,"cache-control":"private, no-store"}});
 const account=personas[key].id,db=env.DB;
 const role=mixParentRole(key)?"parent":mixProfRole(key)?"enseignant":key==="enfant"||Object.hasOwn(personas[key],"niveau")?"eleve":"solo";
 const niveau=String(personas[key].niveau||(key==="enfant"?"3e":"")).toLowerCase();
 const defiable=role==="solo"||role==="eleve"&&/^[3456]e$/.test(niveau);
 const local=new Intl.DateTimeFormat("sv-SE",{timeZone:"Indian/Reunion",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const [theme,notion,questions]=progressionDefi(local);
 const all=(q,...p)=>db.prepare(q).bind(...p).all().then(r=>r.results||[]);
 const one=(q,...p)=>db.prepare(q).bind(...p).first();
 if(request.method==="POST"){
  if(!defiable)return api({erreur:"defi-non-disponible"},403);
  const x=await lirePetitJson(request,512).catch(()=>null);
  if(!x||Object.keys(x).length!==2||x.jour!==local||!Array.isArray(x.reponses)||x.reponses.length!==questions.length||
     x.reponses.some((a,i)=>!Number.isInteger(a)||a<0||a>=questions[i][1].length))
   return api({erreur:"defi-invalide"},400);
  const score=x.reponses.reduce((p,a,i)=>p+(questions[i][2]===a?1:0),0);
  const r=await one(`INSERT INTO maquette_recette_progression_defis(compte_id,jour,theme,notion,score,total,xp)
   VALUES(?,?,?,?,?,?,?) ON CONFLICT(compte_id,jour) DO NOTHING RETURNING score,total,xp,jour,theme`,account,local,theme,notion,score,questions.length,score*5);
  const saved=r||await one("SELECT score,total,xp,jour,theme FROM maquette_recette_progression_defis WHERE compte_id=? AND jour=?",account,local);
  return api({resultat:saved,nouveau:!!r});
 }
 try{
  const [exp,opt,history,profileXp,catalogue]=await Promise.all([
   one("SELECT record_2048 AS record,tuile_2048 AS tuile,jalons_cercle AS jalons FROM maquette_experiences WHERE compte_id=?",account),
   one("SELECT generation,depuis FROM maquette_recette_agenda_prive WHERE compte_id=?",account),
   all("SELECT jour,theme,notion,score,total,xp FROM maquette_recette_progression_defis WHERE compte_id=? ORDER BY jour DESC LIMIT 50",account),
   one("SELECT coalesce(sum(xp),0) AS xp,count(*) AS defis FROM maquette_recette_progression_defis WHERE compte_id=?",account),
   overlayCatalogue()
  ]);
  const notionIndex=new Map((catalogue?.notions||[]).filter(n=>n.type==="notion").map(n=>[n.id,n]));
  const jours30=new Date(Date.parse(local+"T00:00:00Z")-29*86400000).toISOString().slice(0,10);
  let rows=[],supervision=null,actions=[];
  if(role==="eleve"){
   rows=await all(`SELECT 'famille' AS origine,a.id,a.type,a.parametres,r.maj_le,r.duree_s,r.meilleur,r.total
    FROM familles_resultats r JOIN familles_activites a ON a.id=r.activite_id WHERE r.enfant_id=? AND r.termine=1
    UNION ALL SELECT 'ecole',a.id,a.type,a.parametres,r.maj_le,r.duree_s,r.meilleur,r.total
    FROM professeurs_resultats r JOIN professeurs_activites a ON a.id=r.activite_id WHERE r.eleve_id=? AND r.termine=1
    ORDER BY maj_le DESC LIMIT 500`,account,account);
  }else if(role==="parent"||role==="enseignant"){
   const family=role==="parent",teacher=role==="enseignant", scope=family?"famille":"professeur",coparent=family&&(key==="parent-foyer-b"||await db.prepare("SELECT 1 AS ok FROM maquette_foyers_coparents WHERE parent_id=? AND length(consentement_version)>0 LIMIT 1").bind(account).first());
   const totals=await one(family?`SELECT count(*) AS donnes FROM familles_activites WHERE parent_id=? AND statut='active'`:
    `SELECT count(*) AS donnes FROM professeurs_activites WHERE prof_id=? AND statut='active'`,account);
   const rev=await one("SELECT count(*) AS relus FROM maquette_relectures WHERE auteur_id=? AND origine=?",account,scope);
   supervision={donnes:totals?.donnes||0,relus:rev?.relus||0,coparent:!!coparent,teacher};
   const givenTable=family?"familles_activites":"professeurs_activites", givenColumn=family?"parent_id":"prof_id";
   actions=await all("SELECT 'donnes' AS type,date(cree_le,'+4 hours') AS jour FROM "+givenTable+" WHERE "+givenColumn+"=? AND statut='active' AND date(cree_le,'+4 hours') BETWEEN ? AND ? UNION ALL SELECT 'relus',date(revu_le,'+4 hours') AS jour FROM maquette_relectures WHERE auteur_id=? AND origine=? AND date(revu_le,'+4 hours') BETWEEN ? AND ? ORDER BY jour DESC LIMIT 500",account,jours30,local,account,scope,jours30,local);
 
  }
  let effort={actif:!!opt?.depuis,journalActif:false,secondes30:null,jours:0,joursActifs:[]};
  if(opt?.depuis){
   const cutoff=Date.parse(jours30+"T00:00:00+04:00"),now=Date.now();
   const intervals=await all("SELECT debut,fin FROM maquette_recette_agenda_journal WHERE compte_id=? AND generation=? AND evenement='temps' AND fin>? ORDER BY debut,fin LIMIT 2000",account,opt.generation,cutoff);
   effort={...progressionTemps(intervals,cutoff,now),journalActif:true};
  }
  const done=history.find(e=>e.jour===local)||null, now=Date.now();
  const audit=rows.flatMap(r=>{
   const st=String(r.maj_le).replace(" ","T"),at=Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(st)?st:st+"Z");
   if(!Number.isFinite(at)||at>now+70000)return [];
   let params={};try{params=JSON.parse(r.parametres)||{}}catch{}
   const tags=Array.isArray(params.notions)?[...new Set(params.notions)].filter(n=>typeof n==="string"&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(n)&&notionIndex.has(n)).slice(0,8):[];
   return [{id:r.id,origine:r.origine,jour:new Intl.DateTimeFormat("sv-SE",{timeZone:"Indian/Reunion",year:"numeric",month:"2-digit",day:"2-digit"}).format(at),type:r.type,
    titre:typeof params.libelle==="string"&&params.libelle.trim()?params.libelle.slice(0,120):({evaluation:"Évaluation",objectif:"Objectif",cahier:"Cahier",defi:"Défi"}[r.type]||"Travail"),
    score:Number.isInteger(r.meilleur)&&r.total>0&&r.meilleur>=0&&r.meilleur<=r.total?r.meilleur:null,total:Number.isInteger(r.total)&&r.total>0?r.total:null,
    notions:tags.map(k=>({id:k,titre:notionIndex.get(k).titre,matiere:notionIndex.get(k).matiere})),secondes:Number.isSafeInteger(r.duree_s)&&r.duree_s>0?r.duree_s:null}];
  });
  const aDefi=defiable?{theme,notion,jour:local,termine:!!done,resultat:done,...(!done?{questions:questions.map(x=>({titre:x[0],choix:x[1]}))}:{})}:null;
  const demoScenario=await progressionEloiDemo(env,key,role,catalogue,local).catch(()=>null);
  const suiviFoyer=supervision?.coparent?await mesurerSuiviFoyer(db,account,local).catch(()=>null):null;
  const accompagnement=supervision&&!supervision.coparent?await mesurerAccompagnement(db,account,role,local).catch(()=>null):null;
  return api({role,jour:local,jours30,travaux:audit,supervision,actions,effort,histoire:history,demoScenario,suiviFoyer,accompagnement,programmeRadar:role==="eleve"?positionProgrammeRadar(niveau,catalogue,demoScenario?.apprentissages,audit):null,
   jeux:exp?{record:Math.max(0,exp.record||0),tuile:Math.max(0,exp.tuile||0),jalons:(exp.jalons||0)&3}:null,
   xp:profileXp?.xp??0,defis:profileXp?.defis??0,defi:aDefi,mesure:"preprod-connectee"});
 }catch{return api({erreur:"progression-indisponible"},503);}
}
async function profilEtablissements(db,account,{eleve,parent,prof,soutien}){
 const result=await db.prepare(`WITH acteur(eleve,parent,prof,soutien,id) AS (VALUES (?,?,?,?,?)), liens AS (
  SELECT x.etablissement_id,'eleve' AS lien
   FROM acteur,professeurs_eleves e JOIN maquette_recette_classes_etablissements x ON x.classe_id=e.classe_id AND x.prof_id=e.prof_id
   WHERE acteur.eleve=1 AND e.eleve_id=acteur.id AND length(e.accord_version)>0
  UNION SELECT x.etablissement_id,'famille'
   FROM acteur,maquette_foyers_liens f JOIN professeurs_eleves e ON e.eleve_id=f.enfant_id
    JOIN maquette_recette_classes_etablissements x ON x.classe_id=e.classe_id AND x.prof_id=e.prof_id
   WHERE acteur.parent=1 AND f.parent_id=acteur.id AND length(f.consentement_version)>0 AND length(e.accord_version)>0
  UNION SELECT x.etablissement_id,'enseignant'
   FROM acteur,maquette_recette_classes_etablissements x WHERE acteur.prof=1 AND x.prof_id=acteur.id
  UNION SELECT x.etablissement_id,'soutien'
   FROM acteur,professeurs_eleves s JOIN professeurs_eleves e ON e.eleve_id=s.eleve_id
    JOIN maquette_recette_classes_etablissements x ON x.classe_id=e.classe_id AND x.prof_id=e.prof_id
   WHERE acteur.soutien=1 AND s.prof_id=acteur.id AND length(s.accord_version)>0 AND length(e.accord_version)>0
 ) SELECT v.id,v.nom,v.type,v.statut,v.territoire,v.fictif,v.agrement_simule,l.lien
  FROM maquette_recette_etablissements v LEFT JOIN liens l ON l.etablissement_id=v.id
  ORDER BY CASE v.type WHEN 'primaire' THEN 0 WHEN 'college' THEN 1 ELSE 2 END,l.lien`)
  .bind(+!!eleve,+!!parent,+!!prof,+!!(prof&&soutien),account).all();
 const etablissements=new Map();
 for(const {lien,agrement_simule,...row} of result.results||[]){
  if(!etablissements.has(row.id))etablissements.set(row.id,{...row,fictif:row.fictif===1,agrementSimule:agrement_simule===1,liens:[]});
  if(lien)etablissements.get(row.id).liens.push(lien);
 }
 const all=[...etablissements.values()],rattaches=all.filter(x=>x.liens.length);
 return {rattaches,reference:rattaches.length?[]:all};
}
async function profilCompteRoles(env,key){
 const profile=personas[key],db=env.DB;
 if(!profile?.id)return personaJson({erreur:"profil-inattendu"},403);
 try{
  const [family,school]=await Promise.all([
   db.prepare("SELECT 1 AS ok FROM familles_liens WHERE enfant_id=? AND length(consentement_version)>0 LIMIT 1").bind(profile.id).first(),
   db.prepare("SELECT DISTINCT c.nom,c.niveau,c.matiere FROM professeurs_eleves e LEFT JOIN professeurs_classes c ON c.id=e.classe_id AND c.prof_id=e.prof_id WHERE e.eleve_id=? AND length(e.accord_version)>0 AND (e.classe_id IS NULL OR c.id IS NOT NULL) ORDER BY c.nom LIMIT 16").bind(profile.id).all()
  ]);
  const enrolled=(school.results||[]),isYouth=!!family||enrolled.length>0;
  const roles=[];
  if(enrolled.length)roles.push("eleve");
  if(family)roles.push("enfant");
  const parent=!isYouth&&mixParentRole(key),prof=!isYouth&&mixProfRole(key);
  if(parent)roles.push("parent");
  if(prof)roles.push("professeur");
  const etablissements=await profilEtablissements(db,profile.id,{eleve:enrolled.length>0,parent,prof,soutien:key==="prof-soutien"||key==="parent-prof-t"}).catch(()=>null);
  return personaJson({roles,adulteGestion:!!(parent||prof),etablissements,
   niveau:typeof profile.niveau==="string"?profile.niveau:null,
   classes:enrolled.filter(c=>c.nom).map(c=>({nom:c.nom,niveau:c.niveau,matiere:c.matiere}))});
 }catch{return personaJson({erreur:"roles-compte-indisponibles"},503);}
}
const programmeParentModele=(function creerModeleProgrammeParent(){
 const types={point:'Point de suivi',sollicitation:'Prise de nouvelles',ensemble:'Travail ensemble'};
 const civil=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
 const move=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
 const dow=d=>((new Date(d+'T12:00:00Z').getUTCDay()+6)%7)+1;
 const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Indian/Reunion',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 function normaliser(xs,jour){
  if(!civil(jour)||!Array.isArray(xs)||xs.length>3)return null;
  const list=[],seen=new Set(),dateRange=move(jour,366);
  for(const x of xs){
   if(!x||!Object.hasOwn(types,x.type)||seen.has(x.type)||!civil(x.debut)||x.debut<'2026-01-01'||x.debut>dateRange||
    !Array.isArray(x.jours)||x.jours.length<1||x.jours.length>3||new Set(x.jours).size!==x.jours.length||x.jours.some(d=>!Number.isInteger(d)||d<1||d>7)||
    ![1,2].includes(x.semaines)||!Number.isInteger(x.duree)||x.duree<5||x.duree>90||
    typeof x.heure!=='string'||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x.heure)||Number(x.heure.slice(0,2))*60+Number(x.heure.slice(3))+x.duree>1440)return null;
   seen.add(x.type);list.push({type:x.type,debut:x.debut,jours:[...x.jours].sort(),semaines:x.semaines,duree:x.duree,heure:x.heure});
  }
  return list;
 }
 function projet(r,jour,nb=62){
  const regles=normaliser(r.regles,jour),out=[];
  for(const x of regles||[]){
   let first=x.debut;while(!x.jours.includes(dow(first)))first=move(first,1);const anchor=move(first,1-dow(first));
   for(let i=0;i<nb;i++){
    const d=move(jour,i);
    if(d<x.debut||!x.jours.includes(dow(d)))continue;
    const week=Math.floor((Date.parse(d+'T12:00:00Z')-Date.parse(anchor+'T12:00:00Z'))/604800000);
    if(week%x.semaines)continue;
    out.push({id:'programme-parent:'+r.id+':'+x.type+':'+d,kind:'prevision',calque:'famille',day:d,hour:x.heure,duration:x.duree,title:types[x.type]+' · '+r.prenom,detail:'Programme parental · '+x.duree+' min · '+(x.semaines===2?'Une semaine sur deux':'Chaque semaine'),done:false,programmeParent:true});
   }
  }
  return out.sort((a,b)=>(a.day+a.hour+a.id).localeCompare(b.day+b.hour+b.id));
 }
 return {types,civil,move,today,normaliser,projet};
})();
async function programmeParentApi(request,db,key){
 if(!mixParentRole(key)||!personas[key]?.id)return personaJson({erreur:'programme-parent-interdit'},403);
 const actor=personas[key].id,m=programmeParentModele,jour=m.today();
 const rights='SELECT 1 FROM maquette_foyers_liens l WHERE l.parent_id=? AND l.enfant_id=? AND length(l.consentement_version)>0';
 if(request.method==='PUT'){
  const p=await lirePetitJson(request,6000).catch(()=>null),regles=m.normaliser(p?.regles,jour);
  if(!p||p.confirmer!==true||typeof p.enfant!=='string'||!/^[a-f0-9-]{36}$/.test(p.enfant)||!Number.isSafeInteger(p.revision)||p.revision<0||p.revision>=1000000000||!regles)return personaJson({erreur:'programme-parent-invalide'},400);
  if(!await db.prepare(rights).bind(actor,p.enfant).first())return personaJson({erreur:'programme-parent-interdit'},403);
  const own=await db.prepare('SELECT enfant_id,regles FROM maquette_recette_programmes_parents WHERE parent_id=?').bind(actor).all();
  const tous=[{id:p.enfant,prenom:'',regles},...(own.results||[]).filter(x=>x.enfant_id!==p.enfant).map(x=>({id:x.enfant_id,prenom:'',regles:JSON.parse(x.regles)}))].flatMap(x=>m.projet(x,jour));
  const intervals=tous.map(x=>({start:Date.parse(x.day+'T'+x.hour+':00+04:00'),duree:x.duration})).sort((a,b)=>a.start-b.start);
  if(intervals.some((x,i)=>i>0&&x.start<intervals[i-1].start+intervals[i-1].duree*60000))return personaJson({erreur:'programme-parent-chevauchement'},409);
  const w=await db.prepare(
   'INSERT INTO maquette_recette_programmes_parents (parent_id,enfant_id,revision,regles) '+
   'SELECT ?,?,?,? WHERE EXISTS('+rights+') AND ('+
   'EXISTS(SELECT 1 FROM maquette_recette_programmes_parents WHERE parent_id=? AND enfant_id=? AND revision=?) '+
   'OR (?=0 AND NOT EXISTS(SELECT 1 FROM maquette_recette_programmes_parents WHERE parent_id=? AND enfant_id=?))) '+
   'ON CONFLICT(parent_id,enfant_id) DO UPDATE SET revision=excluded.revision,regles=excluded.regles '+
   'WHERE maquette_recette_programmes_parents.revision=excluded.revision-1'
  ).bind(actor,p.enfant,p.revision+1,JSON.stringify(regles),actor,p.enfant,actor,p.enfant,p.revision,p.revision,actor,p.enfant).run();
  if(w.meta.changes!==1)return personaJson({erreur:'programme-parent-modifie'},409);
 }
 const r=await db.prepare('SELECT l.enfant_id AS id, MAX(l.prenom) AS prenom, coalesce(p.revision,0) AS revision,p.regles FROM maquette_foyers_liens l LEFT JOIN maquette_recette_programmes_parents p ON p.parent_id=l.parent_id AND p.enfant_id=l.enfant_id WHERE l.parent_id=? AND length(l.consentement_version)>0 GROUP BY l.enfant_id ORDER BY prenom,l.enfant_id LIMIT 30').bind(actor).all();
 const enfants=(r.results||[]).map(({id,prenom,revision,regles})=>({id,prenom,revision,regles:regles?JSON.parse(regles):[]}));
 return personaJson({jour,enfants,evenements:enfants.flatMap(e=>m.projet(e,jour))});
}
async function positionnementMetierDemo(env,key){
 const profil=personas[key], jobs={"parent-foyer-a":"infirmier","parent-foyer-b":"ingenieur-logiciel"};
 if(!profil?.id||!Object.hasOwn(jobs,key)||!mixParentRole(key))return personaJson({positionnement:null});
 const job=jobs[key];
 const row=await env.DB.prepare("SELECT document FROM maquette_recette_positionnements_metiers WHERE compte_id=? AND metier_id=? AND origine='demo-amorcage'").bind(profil.id,job).first();
 if(!row)return personaJson({positionnement:null});
 const x=JSON.parse(row.document);
 if(x.source!=="simulation"||x.reference!==100||x.axes?.length!==6||!x.axes.every(a=>typeof a.label==="string"&&typeof a.scenario==="string"&&typeof a.retour==="string"&&Number.isInteger(a.indice)&&a.indice>=0&&a.indice<=125))return personaJson({positionnement:null});
 return personaJson({positionnement:{...x,metier:job}});
}
function projeterTempsMetier(rows,catalogue,now=Date.now()){
 const jour=new Intl.DateTimeFormat("sv-SE",{timeZone:"Indian/Reunion",year:"numeric",month:"2-digit",day:"2-digit"});
 const heure=new Intl.DateTimeFormat("fr-FR",{timeZone:"Indian/Reunion",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
 const events=[];
 for(const row of rows){
  const notion=row.notion_id;
  if(!Object.hasOwn(catalogue.title,notion)||!Object.hasOwn(catalogue.jobs,row.metier_id))continue;
  const title=catalogue.title[notion]?.[0],job=catalogue.jobs[row.metier_id]?.[0];
  if(typeof title!=="string"||typeof job!=="string")continue;
  const consult=Date.parse(row.consulte_le), train=Date.parse(row.entraine_le||"");
  if(!Number.isFinite(consult)||consult+10*60000>now)continue;
  const add=(code,label,at,duration)=>{
   events.push({id:"carriere-demo-"+row.metier_id+"-"+notion+"-"+code,kind:"trace",calque:"personnel",
    title:label+" · "+title,detail:"Parcours métier · "+job+" · "+duration+" min simulées · Démo",
    day:jour.format(at),hour:heure.format(at),duration,done:true,notion,metier:row.metier_id,
    tempsMetierDemo:code});
  };
  add("lecture","Consultation",consult,10);
  if(Number.isFinite(train)&&train>=consult+10*60000&&train+15*60000<=now)add("entrainement","Entraînement",train,15);
 }
 return events;
}
async function agendaTempsMetierDemo(env,key){
 const profil=personas[key], jobs={"parent-foyer-a":"infirmier","parent-foyer-b":"ingenieur-logiciel"};
 if(!profil?.id||!Object.hasOwn(jobs,key)||!mixParentRole(key))return personaJson({evenements:[]});
 const [res,c]=await Promise.all([
  env.DB.prepare("SELECT metier_id,notion_id,consulte_le,entraine_le FROM maquette_recette_carnet_traces WHERE compte_id=? AND metier_id=? AND origine='demo-amorcage' ORDER BY consulte_le,notion_id LIMIT 300").bind(profil.id,jobs[key]).all(),
  carnetReferences()
 ]);
 return personaJson({simulation:true,metier:jobs[key],evenements:projeterTempsMetier(res.results||[],c)});
}
function catalogueTuteursRecette(grade){
 const college=[["maths","Mathématiques","arithmetique"],["francais","Français","ecrire-et-reecrire-c4"],["technologie","Technologie","conception-et-prototypage-c4"],["svt","SVT",""],["physique-chimie","Physique-chimie",""],["anglais","Anglais",""],["histoire-geographie","Histoire-géographie",""],["arts-plastiques","Arts plastiques",""]];
 const lycee=[["maths","Mathématiques",""],["francais","Français",""],["svt","SVT",""],["physique-chimie","Physique-chimie",""],["anglais","Anglais",""],["histoire-geographie","Histoire-géographie",""],["philosophie","Philosophie",""],["ses","SES",""]];
 if(["6e","5e","4e","3e"].includes(grade))return college.map(([k,label,notion])=>({id:"prof-college-"+k,label,notion:grade==="5e"?notion:""}));
 if(["seconde","premiere","terminale"].includes(grade))return lycee.map(([k,label])=>({id:"prof-lycee-"+k,label,notion:""}));
 if(["CP","CE1","CE2","CM1","CM2"].includes(grade))return [{id:"prof-primaire-"+grade.toLowerCase(),label:"Enseignement "+grade,notion:""}];
 return [];
}
async function professeursIARecette(request,env,key){
 const d=env.DB, actor=personas[key]?.id, enfant=familleKid(key), parent=!enfant&&mixParentRole(key);
 if(!actor||(!enfant&&!parent))return personaJson({erreur:"tuteurs-hors-perimetre"},403);
 const liens=await d.prepare("SELECT enfant_id,MAX(prenom) prenom FROM maquette_foyers_liens WHERE "+(enfant?"enfant_id=?":"parent_id=?")+" AND length(consentement_version)>0 GROUP BY enfant_id ORDER BY prenom LIMIT 15").bind(actor).all();
 const scoped=(liens.results||[]);
 const subjects=new Map(Object.keys(schoolScenarios.students).filter(a=>personas[a]?.id).map(a=>[personas[a].id,a]));
 const model=async l=>{
  const alias=subjects.get(l.enfant_id);
  if(!alias)return null;
  const catalogue=catalogueTuteursRecette(schoolScenarios.students[alias].grade);
  const mix=await mixOffresResolve(env,alias), offre=!!mix?.meters?.length, accord=mix?.accord===true;
  return {l,alias,catalogue,offre,accord,actif:offre&&accord};
 };
 if(request.method==="PUT"){
  const p=await lirePetitJson(request,1200).catch(()=>null);
  if(!p||Object.keys(p).length!==3||!["ajouter","retirer"].includes(p.action)||typeof p.enfant!=="string"||typeof p.agent!=="string")return personaJson({erreur:"tuteurs-valeurs-invalides"},400);
  const l=scoped.find(x=>x.enfant_id===p.enfant), m=l?await model(l):null;
  if(!m||!m.catalogue.some(x=>x.id===p.agent))return personaJson({erreur:"tuteurs-hors-perimetre"},404);
  if(p.action==="ajouter"){
   if(!m.actif)return personaJson({erreur:"tuteurs-accord-et-offre-requis"},403);
   await d.prepare("INSERT INTO maquette_recette_professeurs_ia(enfant_id,agent,ajoute_par,origine,motif) SELECT ?,?,?,?,'choix' WHERE (SELECT COUNT(*) FROM maquette_recette_professeurs_ia WHERE enfant_id=?)<8 AND EXISTS(SELECT 1 FROM maquette_foyers_liens WHERE "+(enfant?"enfant_id=?":"enfant_id=? AND parent_id=?")+" AND length(consentement_version)>0) ON CONFLICT(enfant_id,agent) DO NOTHING")
    .bind(p.enfant,p.agent,actor,enfant?"enfant":"parent",p.enfant,p.enfant,...(enfant?[]:[actor])).run();
   if(!await d.prepare("SELECT 1 AS ok FROM maquette_recette_professeurs_ia WHERE enfant_id=? AND agent=?").bind(p.enfant,p.agent).first())return personaJson({erreur:"tuteurs-limite"},409);
  }else{
   await d.prepare("DELETE FROM maquette_recette_professeurs_ia WHERE enfant_id=? AND agent=? AND EXISTS(SELECT 1 FROM maquette_foyers_liens WHERE "+(enfant?"enfant_id=?":"enfant_id=? AND parent_id=?")+" AND length(consentement_version)>0)"+(enfant?" AND origine='enfant'":""))
    .bind(p.enfant,p.agent,p.enfant,...(enfant?[]:[actor])).run();
  }
 }
 const enfants=(await Promise.all(scoped.map(async l=>{
  const m=await model(l);if(!m)return null;
  const [roster,dec]=await Promise.all([
   d.prepare("SELECT agent,origine,motif,date_ajout,simulation FROM maquette_recette_professeurs_ia WHERE enfant_id=? ORDER BY CASE motif WHEN 'soutien' THEN 0 WHEN 'interet' THEN 1 ELSE 2 END,date_ajout,agent").bind(l.enfant_id).all(),
   d.prepare("SELECT jour_decision,formule FROM maquette_recette_decisions_ia_demo WHERE enfant_id=?").bind(l.enfant_id).first()
  ]);
  const tuteurs=(roster.results||[]).flatMap(x=>{
   const cat=m.catalogue.find(y=>y.id===x.agent);return cat?[{...cat,origine:x.origine,motif:x.motif,simulation:x.simulation===1}]:[];
  });
  return {id:l.enfant_id,prenom:l.prenom,offre:m.offre,accord:m.accord,actif:m.actif,tuteurs,catalogue:m.catalogue,decision:dec||null};
 }))).filter(Boolean);
 return personaJson({enfants,mode:enfant?"enfant":"parent"});
}
async function personaApiResponse(request,env,ctx,url,key,endpoint){
  const pair=request.method+" "+endpoint;
  if(!["GET","HEAD"].includes(request.method)&&request.headers.get("origin")!==url.origin)return vE(403);
  const ia=["POST /api/lia","POST /api/chat"].includes(pair);
  const agenda=["GET /maquette/agenda","PUT /maquette/agenda"].includes(pair);
  const parentProgramme=["GET /maquette/programme-parent","PUT /maquette/programme-parent"].includes(pair);
  const carnet=["GET /maquette/carnet-metiers","PUT /maquette/carnet-metiers"].includes(pair);
  const posDemo=pair==="GET /maquette/positionnement-metier-demo";
  const tempsMetier=pair==="GET /maquette/agenda-temps-metier-demo";
  const gestionFamille=["GET /maquette/famille-gestion","PUT /maquette/famille-gestion"].includes(pair);
  const familleCtrl=["GET /maquette/famille-controles","PUT /maquette/famille-controles"].includes(pair);
  const familleChat=["GET /maquette/famille-echanges","POST /maquette/famille-echanges"].includes(pair);
  const tuteursIA=["GET /maquette/professeurs-ia-enfant","PUT /maquette/professeurs-ia-enfant"].includes(pair);
  const familleHistorique=pair==="GET /maquette/famille-historique";
  const feSharedThread=["GET /maquette/fils-recette","POST /maquette/fils-recette"].includes(pair);
  const classPlanningRead=pair==="GET /maquette/planning-classes";
  const overlay=["GET /maquette/progression-gamification","POST /maquette/progression-gamification","GET /maquette/agenda-demo-eloi","GET /maquette/calque-ecole","GET /maquette/progression-agenda","GET /maquette/journal-reglages","GET /maquette/journal-agenda","POST /maquette/journal-agenda"].includes(pair);
  const feClassPath=request.method==="GET"&&/^\/maquette\/fiche-classe\/([a-f0-9-]{36})$/.exec(endpoint);
  const offreRecette=["GET /maquette/forfait-recette","POST /maquette/forfait-recette"].includes(pair);
  const mixOffer=pair==="GET /maquette/offres-mix";
  const rolesCompte=pair==="GET /maquette/roles-compte";
  const school=pair==="GET /maquette/scolarite";
  const liaMode=["GET /maquette/lia-mode","POST /maquette/lia-mode"].includes(pair);
  const programme=["GET /maquette/programme-3e","POST /maquette/programme-3e"].includes(pair);
  const review=["GET /maquette/relectures","PUT /maquette/relectures"].includes(pair);
  const catalogue=pair==="GET /maquette/catalogue";
  const progression=pair==="GET /maquette/progression"&&key==="enfant";
  const experience=["GET /maquette/experiences","PUT /maquette/experiences"].includes(pair);
  const publi=personaPublicRoutes.has(pair)||/^GET \/maquettes\/[a-z0-9-]+$/.test(pair);
  if(!publi&&!ia&&!agenda&&!parentProgramme&&!carnet&&!posDemo&&!tempsMetier&&!gestionFamille&&!familleCtrl&&!familleChat&&!tuteursIA&&!familleHistorique&&!feSharedThread&&!feClassPath&&!classPlanningRead&&!overlay&&!offreRecette&&!rolesCompte&&!mixOffer&&!school&&!liaMode&&!programme&&!review&&!catalogue&&!experience&&!progression&&!personaMethods.has(pair)&&!personaMatchesMutation(request.method,endpoint))return vE();
  if(!publi){
    const token=request.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
    if(!token)return personaJson({erreur:"non-connecte"},401);
    const row=await env.DB.prepare("SELECT 1 AS ok FROM sessions_locales WHERE jeton_hash = ? AND compte_id = ? AND expire_a > ?")
      .bind(await personaHash(token),personas[key].id,Math.floor(Date.now()/1000)).first();
    if(!row)return personaJson({erreur:"non-connecte"},401);
  }
  if((key==="prof-soutien"||Object.hasOwn(cohortProfScopes,personas[key].id))&&pair==="PUT /api/professeur/profil")return personaJson({erreur:"profil-soutien-configure"},409);
  if(foyerSecond(key)){const f=await foyerRead(request,env.DB,key,pair);if(f)return f;}
  if(rolesCompte)return profilCompteRoles(env,key);
  if(mixOffer)return mixOffresRead(env,key);
  if(offreRecette)return offresRecette(request,env,key);
  if(familleChat)return familleEchanges(request,env.DB,key);
  if(tuteursIA)return professeursIARecette(request,env,key).catch(()=>personaJson({erreur:"tuteurs-indisponibles"},503));
  if(familleHistorique){
   if(!mixParentRole(key))return personaJson({erreur:"famille-hors-perimetre"},403);
   try{const h=await env.DB.prepare("WITH scope AS (\n SELECT DISTINCT l.enfant_id,l.parent_id,l.prenom FROM maquette_foyers_liens v\n JOIN familles_liens l ON l.enfant_id=v.enfant_id\n WHERE v.parent_id=?1 AND length(v.consentement_version)>0 AND length(l.consentement_version)>0\n AND (l.parent_id=?1 OR EXISTS(SELECT 1 FROM maquette_foyers_coparents c\n WHERE c.enfant_id=l.enfant_id AND c.parent_id=?1 AND c.parent_reference=l.parent_id AND length(c.consentement_version)>0))\n), travaux AS (\n SELECT s.enfant_id,s.prenom,a.id,a.parent_id,a.type,a.cree_le,\n CASE WHEN json_valid(a.parametres) THEN substr(json_extract(a.parametres,'$.libelle'),1,120) END AS titre\n FROM scope s JOIN familles_activites a ON a.parent_id=s.parent_id AND (a.enfant_id=s.enfant_id OR a.enfant_id IS NULL)\n), events AS (\n SELECT 'travaux' groupe,k.value AS kind,\n CASE k.value WHEN 'attribue' THEN t.cree_le WHEN 'remis' THEN r.maj_le ELSE v.revu_le END AS at,\n t.prenom,t.titre,t.type,NULL AS duree\n FROM travaux t CROSS JOIN json_each('[\"attribue\",\"remis\",\"relu\"]') k\n LEFT JOIN familles_resultats r ON r.activite_id=t.id AND r.enfant_id=t.enfant_id AND r.termine=1\n LEFT JOIN maquette_relectures v ON v.activite_id=t.id AND v.eleve_id=t.enfant_id AND v.auteur_id=t.parent_id AND v.origine='famille'\n UNION ALL SELECT 'suivi','bilan',datetime(j.debut_ms/1000,'unixepoch'),NULL,substr(json_extract(j.document,'$.title'),1,120),NULL,CAST((j.fin_ms-j.debut_ms)/60000 AS INTEGER)\n FROM maquette_recette_progression_evenements j WHERE j.compte_id=?1 AND j.origine='demo-amorcage' AND j.categorie='famille'\n AND EXISTS(SELECT 1 FROM scope)\n UNION ALL SELECT 'acces','accord',d.jour_decision||'T12:00:00+04:00',s.prenom,'Accès IA accepté dans le scénario de démo',NULL,NULL\n FROM (SELECT DISTINCT enfant_id,prenom FROM scope) s JOIN maquette_recette_decisions_ia_demo d ON d.enfant_id=s.enfant_id\n WHERE ?1 IN(d.auteur_parent_a,d.auteur_parent_b)\n), rank AS (\n SELECT *,row_number() OVER(PARTITION BY groupe ORDER BY unixepoch(at) DESC,kind,titre) AS rang FROM events WHERE unixepoch(at)<=unixepoch('now')\n)\nSELECT groupe,kind,strftime('%Y-%m-%dT%H:%M:%SZ',at) AS date,substr(prenom,1,55) AS enfant,titre,type,duree\nFROM rank WHERE rang<=12 ORDER BY unixepoch(at) DESC,kind,enfant,titre\n").bind(personas[key].id).all();return personaJson({entrees:h.results||[]});}catch{return personaJson({erreur:"historique-indisponible"},503);}
  }
  if(feSharedThread)return feThreadsHandle(request,env.DB,key);
  if(familleCtrl)return familleControls(request,env.DB,key);
  if(ia){
   const input=await lirePetitJson(request.clone(),65536).catch(()=>null);
   if(!input||pair==="POST /api/lia"&&(typeof input.message!=="string"||!input.message.trim()||input.message.length>500))return personaJson({erreur:"message-invalide"},400);
   const debit=await mixOffresConsume(env,key,{compartiment:mixCompartment(key)});
   if(!debit.ok)return personaJson({erreur:debit.reason==="accord-parental-requis"?"famille-ia-non-autorisee":debit.reason==="quota"?"offre-ia-quota":"offre-ia-indisponible"},debit.reason==="quota"?429:403);
   if(pair==="POST /api/lia"&&agendaParentInput(key,input)&&await realLiaPermission(env,key))return agendaParentResponse(env,key,await realLiaReady(env),debit);
  }
  if(feClassPath)return feClassSheet(env.DB,key,feClassPath[1]);
  if(classPlanningRead)return classPlanningStage(env,key);
  if(overlay){
   if(endpoint==="/maquette/progression-gamification")return progressionProfilStage(request,env,key);
   if(endpoint==="/maquette/agenda-demo-eloi")return overlayEloiDemo(env,key);
   if(endpoint==="/maquette/calque-ecole")return overlaySchool(env,key);
   if(endpoint==="/maquette/progression-agenda")return overlayProgress(env,key);
   return overlayJournal(request,env.DB,personas[key].id,endpoint==="/maquette/journal-reglages");
  }
  if(school)return schoolView(env,key);
  if(liaMode){
   const autorise=await realLiaPermission(env,key);
   if(request.method==="POST"){if(!autorise)return personaJson({erreur:"lia-test-non-autorise"},403);await sonderLiaRecette(env);}
   const plan=await mixOffresView(env,key), perimetre=mixCompartment(key);
   const accessible=plan.iaAutorisee&&plan.quotas.some(q=>q.restant>0&&(!perimetre||q.perimetre===perimetre));
   const reel=accessible&&autorise&&await realLiaReady(env);
   return personaJson({autorise:accessible&&autorise,reel,sonnet:reel&&await realLiaReady(env,"sonnet"),web:false,accessible,...(familleKid(key)?{parental:plan.iaAutorisee}:{})});
  }
  if(progression)return progressionNotionsMaquette(env.DB,personas[key].id);
  if(experience)return experiencesMaquette(request,env.DB,personas[key].id);
  if(agenda)return agendaRecette(request,env.DB,personas[key].id);
  if(parentProgramme)return programmeParentApi(request,env.DB,key).catch(()=>personaJson({erreur:"programme-parent-indisponible"},503));
  if(carnet)return carnetRecette(request,env.DB,personas[key].id);
  if(posDemo)return positionnementMetierDemo(env,key).catch(()=>personaJson({erreur:"positionnement-indisponible"},503));
  if(tempsMetier)return agendaTempsMetierDemo(env,key).catch(()=>personaJson({erreur:"temps-metier-indisponible"},503));
  if(gestionFamille)return mixParentRole(key)?gestionFamilleRecette(request,env.DB,personas[key].id):personaJson({erreur:"famille-hors-perimetre"},403);
  if(programme)return programmeHandle(request,env,key);
  if(review)return relecturesMaquette(request,env.DB,key);
  if(catalogue){
    const data=K2["/maquette-parcours/catalogue-recette.json"];
    if(!Array.isArray(data))return personaJson({erreur:"catalogue-recette-indisponible"},503);
    return new Response(Uint8Array.from(atob(data[1]),char=>char.charCodeAt(0)),{encodeBody:"manual",
      headers:{...EE,"content-type":"application/json; charset=utf-8","content-encoding":"gzip"}});
  }
  if(!env.LLM_SESSION_SECRET)return vE(503);
  // Derived stage-only local account key; never passed to the browser or a production service.
  const keyMaterial=await crypto.subtle.importKey("raw",personaEncode.encode(env.LLM_SESSION_SECRET),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const localSecret=personaHex(await crypto.subtle.sign("HMAC",keyMaterial,personaEncode.encode("kermiclab:recette-personas:comptes-v1")));
  const real=pair==="POST /api/lia"&&await realLiaPermission(env,key)&&await realLiaReady(env);
  const wantsSummary=real&&realSummary((await request.clone().json().catch(()=>({})))?.message);
  if(wantsSummary&&!await realLiaReady(env,"sonnet"))return personaJson({erreur:"lia-sonnet-indisponible"},503);
  const adapter=real?liaisonLia(env,wantsSummary):null;
  const appEnv={
    DB:env.DB, AI:adapter||K8, LLM_SESSION_SECRET:env.LLM_SESSION_SECRET, COMPTES_LOCAUX_SECRET:localSecret,
    LLM_ACTIF:"true",LIA_IA_ACTIVE:"true",MODELE_LIA:real?(wantsSummary?REAL_LIA_SONNET:REAL_LIA_HAIKU):"test/simule",MAX_TOKENS_LIA:real?"2500":"400",LIA_ECHANGES_JOUR:"12",
    MAX_CONSULTATIONS:"1",WEB_RESEARCH_ACTIF:"false",SKILLS_ACTIFS:"lia-orchestratrice,avis-orientation,avis-metiers,avis-conseiller-dys",
    AGENTS_ACTIFS:"orientation,metiers,conseiller-dys",ORIGINES_AUTORISEES:url.origin
  };
  const target=new URL(endpoint+url.search,url.origin);
  const r=await J2.fetch(new Request(target,request),appEnv,ctx);
  const h=new Headers(r.headers);
  for(const [k,v] of Object.entries(EE))h.set(k,v);
  if(pair==="POST /api/lia"&&r.ok&&h.get("content-type")?.includes("application/json")){
   const data=await r.clone().json().catch(()=>null);
   if(data&&typeof data==="object"&&!Array.isArray(data)){
    const receipts=adapter?.receipts||[];
    return personaJson({...data,recetteLia:{mode:real?(receipts.length?"reel":"fallback"):"simule",modeles:[...new Set(receipts.map(x=>x.modele))],appels:receipts.length}},r.status);
   }
  }
  return new Response(r.body,{status:r.status,headers:h});
}
async function servePersonas(request,env,ctx,url){
  if(url.pathname==="/maquette-parcours/comptes-recette")return request.method==="GET"?personaHome(maquetteReturn(url)||"accueil",env):vE(405);
  if(url.pathname===personasDirectory)return request.method==="GET"?personaHome(maquetteReturn(url),env):vE(405);
  if(url.pathname.startsWith(personasApi)){
    const parts=url.pathname.slice(personasApi.length).split("/");
    const key=parts.shift();
    return Object.hasOwn(personas,key)?personaApiResponse(request,env,ctx,url,key,"/"+parts.join("/")):vE();
  }
  if(!url.pathname.startsWith(personasPrefix))return null;
  const parts=url.pathname.slice(personasPrefix.length).split("/");
  const key=parts.shift();
  if(!Object.hasOwn(personas,key))return vE();
  const asset=parts.join("/");
  if(asset==="connexion")return personaStart(request,env,url,key);
  if(!["GET","HEAD"].includes(request.method))return vE(405);
  if(!parts.length)return Response.redirect(new URL(personasPrefix+key+"/",url.origin),302);
  if(asset==="config.json")return personaJson({apiUrl:personasApi+key,langues:["en","fr"],connexionActive:false,testRolesTemporaire:false,mesureGoogle:""});
  const main=asset===""||asset==="index.html";
  const assetKey=main?"/recette-personas-index.html":asset==="app.js"?"/recette-personas-app.js":asset.startsWith("contenus/")?"/recette-personas-"+asset:"/"+asset;
  if(!/^(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:html|css|js|json|svg)$/i.test(asset||"index.html"))return vE();
  if(!Object.hasOwn(K2,assetKey)||!Array.isArray(K2[assetKey]))return vE();
  const [type,data]=K2[assetKey];
  return new Response(request.method==="HEAD"?null:Uint8Array.from(atob(data),c=>c.charCodeAt(0)),{encodeBody:"manual",
    headers:{...EE,"content-type":type,"content-encoding":"gzip","referrer-policy":"same-origin",
      ...(main?{"content-security-policy":"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"}:{})}});
}

const adminRecetteCss=":root{color-scheme:light}*{box-sizing:border-box}body{margin:0;color:#142f48;background:#f0f5fa;font:16px/1.53 system-ui,sans-serif}main{max-width:66rem;margin:auto;padding:clamp(.65rem,3vw,2rem)}header{background:#183c61;color:#fff;border-radius:1rem;padding:clamp(1rem,3vw,2rem);margin-bottom:1rem}header p{margin:.25rem 0}h1{font-size:clamp(1.7rem,5vw,3rem);margin:.12rem 0}.eyebrow,.rubrique{font-weight:750;letter-spacing:.065em;text-transform:uppercase;font-size:.81rem}nav{display:flex;flex-wrap:wrap;gap:.45rem}nav a{background:#fff;border:1px solid #b9cee1;border-radius:.65rem;min-height:44px;padding:.55rem .85rem;color:#194775;font-weight:700}nav a[aria-current=page]{background:#194775;color:#fff}a:focus-visible{outline:3px solid #19766b;outline-offset:3px}.card{background:white;border:1px solid #c7d9e8;border-radius:.95rem;padding:clamp(.7rem,2.4vw,1.3rem)}h2{font-size:clamp(1.15rem,3vw,1.55rem);margin:.15rem 0 .7rem}.table-wrap{overflow:auto}table{border-collapse:collapse;width:100%;min-width:28rem}th,td{text-align:left;padding:.65rem;border-bottom:1px solid #d5e0eb;vertical-align:top}thead{background:#e8f1fb}.note{border-left:4px solid #19766b;background:#eef8f6;padding:.65rem .75rem}.palette{display:flex;flex-wrap:wrap;gap:.45rem;margin-top:.7rem}.palette span{color:white;border-radius:.46rem;padding:.32rem .62rem;font-weight:700}.indigo{background:#3d4fd6}.lagon{background:#0b6872}.bougainvillier{background:#b0256f}footer{margin-top:1rem;color:#405b73;font-size:.9em}footer a{color:#194775}\nnav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.6rem}nav section{min-width:0;background:#e8f0f8;border-radius:.72rem;padding:.5rem}nav section h2{margin:.05rem .1rem .35rem;font-size:.81rem;letter-spacing:.045em;text-transform:uppercase}nav section div{display:flex;flex-wrap:wrap;gap:.32rem}nav a{font-size:.87rem;overflow-wrap:anywhere;line-height:1.28;padding:.48rem .6rem;display:inline-flex;align-items:center}nav a[aria-current=page]{box-shadow:inset 0 0 0 1px #fff}.card+.card{margin-top:.7rem}@media(max-width:850px){nav{grid-template-columns:1fr}}\n.section-intro{margin:1rem 0}.section-intro p{margin:.22rem 0}.section-intro>p+ p{color:#35536b}.detail-links{display:flex;flex-wrap:wrap;gap:.36rem;margin:.5rem 0 .76rem}.detail-button{display:inline-flex;align-items:center;min-height:44px;padding:.45rem .68rem;border:1px solid #b8d0e2;border-radius:.54rem;background:#edf5fc;color:#163d67;font-weight:650;line-height:1.25;overflow-wrap:anywhere}.detail-button:hover{background:#dcecff}.swatch{display:inline-block;color:white;border-radius:.38rem;padding:.18rem .48rem;margin-right:.42rem}.graph-detail,.subject-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.6rem}.graph-detail>div,.subject-grid>article{background:#f2f7fb;padding:.65rem;border:1px solid #bed3e4;border-radius:.6rem;min-width:0;overflow-wrap:anywhere}.graph-detail h3,.subject-grid h3{margin:.12rem 0 .4rem;font-size:1rem}.graph-center{border-color:#27736e!important;background:#ebf8f6!important}.card .mini{font-size:.875rem;color:#35546a}@media(max-width:700px){.graph-detail,.subject-grid{grid-template-columns:1fr}}\n\n.mix-explorer{--mu-ink:#13324d;--mu-blue:#194775;--mu-soft:#edf4fc;--mu-border:#c8d9e8;scroll-margin-top:1rem}\n.mix-explorer h2{font-size:clamp(1.48rem,3vw,2.1rem);letter-spacing:-.03em}\n.mix-explorer h2+p{margin:.35rem 0 1rem;max-width:65ch;color:#37546c}\n.mix-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.6rem;margin:1.05rem 0}\n.mix-kpis a{display:grid;grid-template-columns:auto 1fr;gap:.12rem .45rem;align-items:center;text-decoration:none;background:#eef5fc;border:1px solid var(--mu-border);border-radius:.85rem;padding:.65rem .75rem;color:var(--mu-ink)}\n.mix-kpis a:hover{background:#e2eefb;border-color:#789fca}\n.mix-kpis a>span{display:grid;place-items:center;background:#d9eafb;color:#174b81;border-radius:.5rem;font:800 .7rem system-ui;min-width:1.75rem;height:1.75rem}\n.mix-kpis strong{font-size:1.63rem;line-height:1.12;letter-spacing:-.03em}\n.mix-kpis small{grid-column:1/-1;font-weight:650;margin-top:.18rem}\n.mix-filters{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-items:end;gap:.6rem;background:#f6f9fd;border:1px solid var(--mu-border);border-radius:.85rem;padding:.72rem}\n.mix-filters>label{display:grid;gap:.25rem;font-size:.81rem;font-weight:700;min-width:0}\n.mix-filters>label:first-of-type{grid-column:1/3}\n.mix-filters input:not([type=hidden]),.mix-filters select,.mix-filters button,.mix-reset{min-height:44px;border:1px solid #8ba9c3;border-radius:.5rem;padding:.4rem .55rem;font:inherit;width:100%;color:var(--mu-ink);background:#fff;min-width:0}\n.mix-filters button{background:var(--mu-blue);color:#fff;font-weight:750;cursor:pointer}\n.mix-reset{display:grid;place-items:center;font-size:.88rem;text-align:center}\n.mix-toolbar{margin-top:1rem;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.55rem;color:var(--mu-ink)}\n.mix-toolbar>div{display:flex;flex-wrap:wrap;gap:.3rem}\n.mix-toolbar a{display:grid;place-items:center;min-height:44px;padding:.35rem .68rem;border-radius:.5rem;border:1px solid #8ba9c3;color:var(--mu-blue);font-weight:680;font-size:.85rem}\n.mix-toolbar a[aria-current]{background:var(--mu-blue);color:#fff;text-decoration:none}\n.mix-caption{font-size:.84rem;color:#425d76;margin:.62rem 0 1rem}\n.mix-group+.mix-group{margin-top:1.25rem}\n.mix-group h3{margin:.2rem 0 .58rem;font-size:1.06rem}\n.mix-group h3 span{font-size:.78rem;background:#e6eff9;border-radius:20px;padding:.16rem .47rem;vertical-align:middle}\n.mix-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;gap:.6rem}\n.mix-profile{overflow:hidden;border:1px solid var(--mu-border);border-radius:.85rem;box-shadow:0 2px 6px #153c630c;background:#fff;min-width:0}\n.mix-id{display:flex;gap:.6rem;align-items:flex-start;padding:.67rem .69rem}\n.mix-id h4{margin:.02rem 0 .28rem;font-size:.94rem;line-height:1.27;overflow-wrap:anywhere}\n.mix-avatar{flex:none;display:grid;place-items:center;width:2.1rem;height:2.1rem;border-radius:.65rem;background:#e1e9ff;color:#263e92;font-size:.73rem;font-weight:850}\n.mix-avatar[data-kind=eleve]{background:#e3f5ef;color:#075b50}.mix-avatar[data-kind=parent]{background:#fcebf7;color:#7a2463}.mix-avatar[data-kind=prof]{background:#e8eaff;color:#343575}\n.mix-pills{display:flex;flex-wrap:wrap;gap:.24rem}.mix-chip{font-size:.72rem;border-radius:99px;background:#eaf1f8;padding:.16rem .43rem;font-weight:700;color:#254965}\n.mix-strip{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.35rem;background:#f3f7fb;padding:.48rem .68rem;border-block:1px solid #e1eaf2}\n.mix-strip p{margin:0}.mix-strip small,.mix-strip strong{display:block;overflow-wrap:anywhere}\n.mix-strip small{color:#425d76;font-size:.71rem}.mix-strip strong{font-size:.79rem}\n.mix-state[data-state=simule],.mix-state[data-state=reel]{color:#056052}.mix-state[data-state=accord],.mix-state[data-state=epuise],.mix-warning{color:#824719}\n.mix-warning,.mix-empty{background:#f6f9fd;padding:.48rem .64rem;margin:.5rem .68rem;border-radius:.5rem;font-size:.79rem}\n.mix-warning{background:#ffefd6}\n.mix-quota{padding:0 .68rem;margin:.57rem 0;list-style:none}\n.mix-quota li+li{margin-top:.31rem}.mix-quota li>div{display:flex;flex-wrap:wrap;justify-content:space-between;column-gap:.38rem;font-size:.75rem}\n.mix-quota strong{white-space:nowrap;font-variant-numeric:tabular-nums}\n.mix-quota meter{display:block;width:100%;height:.65rem;accent-color:#14766c}.mix-quota meter::-webkit-meter-optimum-value{background:#14766c}.mix-quota meter::-moz-meter-bar{background:#14766c}\n.mix-profile details{border-top:1px solid #dfe9f3}.mix-profile details[open]{background:#f5f9fd}\n.mix-profile summary,.mix-overview>summary{cursor:pointer;min-height:44px;padding:.56rem .68rem;font-weight:700;font-size:.78rem;color:#194775}\n.mix-profile summary:hover,.mix-overview>summary:hover{background:#e9f2fb}\n.mix-summary-label{font-weight:500;color:#425d76}.mix-profile dl{font-size:.75rem;margin:.15rem .68rem .55rem}\n.mix-profile dl div{display:flex;justify-content:space-between;gap:.4rem;border-top:1px solid #dce8f1;padding:.28rem 0}.mix-profile dd{margin:0;text-align:right;font-weight:700}\n.mix-explorer .table-wrap table{font-size:.83rem;min-width:48rem}.mix-explorer .table-wrap tbody tr:nth-child(even){background:#f7fafd}\n.mix-overview{margin-top:.8rem;background:#fff;border:1px solid #c8d9e8;border-radius:.85rem}.mix-overview>summary{padding:.62rem .85rem;font-size:.9rem}.mix-overview .card{border:none}\n.mix-explorer :is(a,button,summary,input,select):focus-visible,.mix-overview>summary:focus-visible{outline:3px solid #19766b;outline-offset:2px}.mix-profile summary:focus-visible{outline-offset:-3px}\n@media(max-width:850px){.mix-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}\n@media(max-width:590px){.mix-kpis,.mix-filters{grid-template-columns:repeat(2,minmax(0,1fr))}.mix-grid{grid-template-columns:1fr}}\n";
/* Operator-only, read-only S00 back-office. Mount only after the stage host AND
   existing owner identity check. Never expose a role, grant, secret or write route. */
const adminRecetteLabels={apercu:"Vue d’ensemble",utilisateurs:"Utilisateurs",roles:"Rôles et accès",securite:"Sécurité",donnees:"Données personnelles",telemetrie:"Télémétrie",theme:"Charte graphique",contenus:"Contenus",labos:"Laboratoires",graphe:"Graphe du référentiel",souscriptions:"Souscriptions",cartographie:"Cartographie",agents:"Agents",rechercheWeb:"Recherche Web",harness:"Harness",journal:"Journal"};
const adminRecetteTheme={indigo:"Indigo",lagon:"Lagon",bougainvillier:"Bougainvillier",personnalise:"Personnalisé"};
const adminRecetteOffer={gratuit:"Gratuit","solo-base":"Solo sans IA","solo-ia":"Solo IA",parent:"Parent",enseignant:"Enseignant","parent-prof":"Parent + Enseignant"};
const adminRecetteRole={visiteur:"Visiteur",parent:"Parent",prof:"Professeur",administrateur:"Administrateur",admin:"Administrateur"};
const adminRecetteEsc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function adminRecetteTable(columns,rows){
 return '<div class="table-wrap"><table><thead><tr>'+columns.map(c=>'<th scope="col">'+adminRecetteEsc(c)+'</th>').join("")+'</tr></thead><tbody>'+
  rows.map(row=>'<tr>'+row.map((v,i)=>i===0?'<th scope="row">'+adminRecetteEsc(v)+'</th>':'<td>'+adminRecetteEsc(v)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
}
const adminRecetteCount=n=>Number.isSafeInteger(n)&&n>=0?n.toLocaleString("fr-FR"):"Non mesuré";
const adminRecetteCard=(title,body)=>'<section class="card"><h2>'+adminRecetteEsc(title)+'</h2>'+body+'</section>';
async function adminRecetteContent(view,env){
 const db=env.DB;
 if(view==="theme"){
  const row=await db.prepare("SELECT valeur FROM reglages WHERE cle='theme'").first();let id="indigo",origin="Charte par défaut de l’application";
  if(row){try{id=JSON.parse(row.valeur)?.id;origin="Réglage de la base de préprod";}catch{id=null;}}
  if(!Object.hasOwn(adminRecetteTheme,id)){id="indigo";origin="Valeur invalide ; aperçu de la charte par défaut";}
  return adminRecetteCard("Charte et thèmes de référence",adminRecetteTable(["Élément","Valeur","Source"],[
   ["Thème de référence",adminRecetteTheme[id],origin],
   ["Style de la maquette", "Palette propre au prototype","Feuilles de style déployées ; non pilotées par ce panneau"],
   ["Préférences individuelles","Réglées par le profil","Mon compte ; ne modifient pas la charte globale"]
  ])+'<div class="palette" aria-label="Aperçu des palettes de référence"><span class="indigo">Indigo</span><span class="lagon">Lagon</span><span class="bougainvillier">Bougainvillier</span></div>');
 }
 if(view==="roles"){
  const r=await db.prepare("SELECT role_id AS role,COUNT(*) AS n FROM attributions_roles WHERE type_compte='compte-local' GROUP BY role_id").all();
  const base=(r.results||[]).filter(x=>Object.hasOwn(adminRecetteRole,x.role)&&!["admin","administrateur"].includes(x.role));
  const other=(r.results||[]).filter(x=>!Object.hasOwn(adminRecetteRole,x.role)).reduce((n,x)=>n+(Number.isSafeInteger(x.n)?x.n:0),0);
  const a=(r.results||[]).filter(x=>["admin","administrateur"].includes(x.role)).reduce((n,x)=>n+(Number.isSafeInteger(x.n)?x.n:0),0);
  const rows=base.map(x=>[adminRecetteRole[x.role],adminRecetteCount(x.n),"Rôle principal du compte local"]);
  rows.push(["Administrateur",adminRecetteCount(a),"Comptes locaux ayant ce rôle principal"],["Autres rôles",adminRecetteCount(other),"Agrégés sans nom ni identifiant"]);
  return adminRecetteCard("Rôles principaux des comptes de recette",adminRecetteTable(["Rôle","Comptes","Source"],rows)+'<p class="note">L’accès à ce back-office vient du compte opérateur Cloudflare autorisé, pas d’une offre ou d’un persona. Ce tableau ne répertorie pas les rôles secondaires.</p>');
 }
 if(view==="souscriptions"){
  const r=await db.prepare("SELECT CASE WHEN json_valid(forfait) THEN json_extract(forfait,'$.id') ELSE NULL END AS offre,COUNT(*) AS n FROM maquette_offres_recette WHERE forfait IS NOT NULL GROUP BY offre").all();
  const rs=(r.results||[]), known=Object.entries(adminRecetteOffer).map(([k,l])=>{
   const offer=financeQuote(k,"mensuel",["parent","parent-prof"].includes(k)?3:0);
   const desc=["solo","parent","enseignant"].filter(x=>Number.isSafeInteger(offer?.quotas?.[x])&&offer.quotas[x]>0).map(x=>offer.quotas[x]+" "+({solo:"Solo",parent:"Parent",enseignant:"Enseignant"}[x])).join(" + ")||"Aucun";
   return [l,adminRecetteCount(rs.find(x=>x.offre===k)?.n??0),desc,offer?"Catalogue du Worker":"Non confirmé"];
  });
  const unlisted=rs.filter(x=>!Object.hasOwn(adminRecetteOffer,x.offre)).reduce((n,x)=>n+(Number.isSafeInteger(x.n)?x.n:0),0);
  return adminRecetteCard("Forfaits de préprod et plafonds mensuels",adminRecetteTable(["Offre","Choix enregistrés","Échanges / mois","Source du plafond"],known)+
   (unlisted?'<p class="note">'+adminRecetteCount(unlisted)+' sélection(s) non reconnue(s) ne sont pas détaillées.</p>':'')+
   '<p class="note">Les comptes sans offre enregistrée ne sont pas comptés. Un forfait de recette ne donne pas de rôle administrateur. Les quotas rattachés par enfant sont distincts et ne sont pas des abonnements.</p>');
 }
 if(view!=="harness")return adminScopeContent(view,env);
 const [haiku,sonnet,check]=await Promise.all([
  realLiaReady(env,"haiku"),realLiaReady(env,"sonnet"),
  db.prepare("SELECT controle_le AS date FROM maquette_lia_smoke WHERE id=?").bind(REAL_LIA_TEST).first()
 ]);
 const date=/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(check?.date||"")?check.date+" UTC":"Non disponible";
 return adminRecetteCard("Modèles et limites effectives de la recette",adminRecetteTable(["Paramètre","Valeur observée","Source"],[
  ["Mode général","Simulation, sauf comptes pilotes autorisés","Configuration du Worker"],
  ["Dialogue pilote · Haiku",haiku?"Contrôle fournisseur réussi":"Non confirmé","Dernier reçu technique, pas un nouvel appel"],
  ["Résumé pilote · Sonnet",sonnet?"Contrôle fournisseur réussi":"Non confirmé","Résumé local si Sonnet indisponible"],
  ["Date du contrôle",date,"Reçu de liaison enregistré en préprod"],
  ["Plafond Lia en dialogue pilote","2 500 jetons maximum","Garde du Worker ; raccourci Agenda Parent plafonné à 450"],
  ["Recherche Web dans les discussions de recette","Désactivée","Configuration du Worker"]
 ])+'<p class="note">Cette page lit la configuration et le dernier reçu. Elle ne lance aucun appel à un modèle ni à Brave.</p>');
}
async function serveAdminRecette(req,env,url){
 const formPolicy=url.searchParams.get("vue")==="utilisateurs"?"'self'":"'none'";
 const headers={...EE,"cache-control":"private, no-store","x-robots-tag":"noindex, nofollow","referrer-policy":"no-referrer","content-security-policy":"default-src 'none'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action "+formPolicy};
 if(!["GET","HEAD"].includes(req.method))return new Response(null,{status:405,headers:{...headers,allow:"GET, HEAD"}});
 if(url.pathname==="/admin/recette.css")return new Response(req.method==="HEAD"?null:adminRecetteCss,{headers:{...headers,"content-type":"text/css; charset=utf-8"}});
 if(!["/admin","/admin/"].includes(url.pathname))return new Response(null,{status:404,headers});
 const requested=url.searchParams.get("vue")||"apercu";
 const p=requested==="apparence"?"theme":requested;
 if(!Object.hasOwn(adminRecetteLabels,p))return new Response(null,{status:404,headers});
 let body,status=200;
 try{body=await adminRecetteContent(p,env);}catch{status=503;body=adminRecetteCard("Lecture indisponible","<p>Le Worker n’a pas pu lire cette rubrique. Aucun résultat n’est estimé.</p>");}
 if(status===200){try{const detail=await adminDetailContent(p,env,url);body=p==="utilisateurs"?detail+'<details class="mix-overview"><summary>Voir les chiffres globaux des comptes</summary>'+body+'</details>':body+detail;}catch{body+=adminRecetteCard("Détail momentanément indisponible","<p>Le résumé reste disponible ; aucune valeur n’est estimée.</p>");}}
 const nav=adminScope.map(([group,items])=>'<section aria-label="'+group+'"><h2>'+group+'</h2><div>'+items.map(k=>'<a href="/admin/?vue='+k+'"'+(k===p?' aria-current="page"':'')+'>'+adminRecetteLabels[k]+'</a>').join("")+'</div></section>').join("");
 const html='<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+adminRecetteLabels[p]+' · Back-office de recette KermicLab</title><link rel="stylesheet" href="/admin/recette.css?v=4"></head>'+
 '<body><main><header><p class="eyebrow">KermicLab · Préproduction privée</p><h1>Back-office de recette</h1><p>Lecture seule · 16 rubriques · Opérateur autorisé par Cloudflare Access</p></header>'+
 '<nav aria-label="Rubriques du back-office">'+nav+'</nav><section class="section-intro" aria-label="Présentation de la rubrique"><p class="rubrique">Rubrique · '+adminRecetteLabels[p]+'</p><p><strong>'+adminRecetteEsc(adminDetailMap[p][0])+'</strong> · '+adminRecetteEsc(adminDetailMap[p][1])+'</p></section>'+body+
 '<footer>Les valeurs portent sur la préproduction. Aucun compte, réglage ou droit n’est modifié ici. <a href="/maquette-parcours/comptes-recette">Retour aux personas de recette</a>.</footer></main></body></html>';
 return new Response(req.method==="HEAD"?null:html,{status,headers:{...headers,"content-type":"text/html; charset=utf-8"}});
}

/* S00 administration read model, mapped to the sixteen screens in main. */
const adminScope=[
 ["Pilotage",["apercu","utilisateurs","roles","securite","donnees","telemetrie","journal"]],
 ["Édition",["theme","contenus","labos","graphe","cartographie"]],
 ["Configuration",["souscriptions","agents","rechercheWeb","harness"]]
];
async function adminStageCatalogue(){
 const v=K2["/maquette-parcours/catalogue-recette.json"];
 if(!Array.isArray(v)||typeof v[1]!=="string")throw new Error("Catalogue non publié");
 const bytes=Uint8Array.from(atob(v[1]),c=>c.charCodeAt(0));
 const out=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
 if(!Array.isArray(out?.notions)||!Array.isArray(out?.labs))throw new Error("Catalogue invalide");
 return out;
}
const adminStageTab=(t,rows,foot="")=>adminRecetteCard(t,adminRecetteTable(["Indicateur","Valeur","Source"],rows)+(foot?'<p class="note">'+adminRecetteEsc(foot)+'</p>':""));
const adminStageCountTable=(db,sql)=>db.prepare(sql).first();
async function adminScopeContent(view,env){
 const db=env.DB;
 const yes=x=>x?"Présent":"Absent";
 const cnt=adminRecetteCount;
 if(view==="apercu"){
  const row=await adminStageCountTable(db,`SELECT (SELECT count(*) FROM comptes_locaux) AS comptes,
   (SELECT count(*) FROM professeurs_classes) AS classes,(SELECT count(*) FROM maquette_foyers_liens) AS familles,
   EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='labos_importes') AS labos,
   (SELECT count(*) FROM pragma_table_info('equipe_llm_v2') WHERE name IN ('bail_id','bail_expire_a')) AS baux,
   EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='d1_migrations') AS suivi`);
  const summary=adminStageTab("État de la préproduction",[
   ["Accès opérateur","Vérifié par Cloudflare Access","Protection du Worker"],["Comptes locaux",cnt(row.comptes),"D1 préprod"],["Classes",cnt(row.classes),"Registre des classes"],["Liens familiaux",cnt(row.familles),"Registre des foyers"],
   ["Laboratoires importés · 0017",yes(row.labos),"Schéma D1"],["Colonnes de bail · 0018",cnt(row.baux)+" / 2","Schéma D1"],["Registre D1 des migrations",yes(row.suivi),"Schéma D1"]
  ],"Cette vue ne certifie pas la parité avec la production.");
  return summary+adminRecetteCard("Périmètre de la revue",'<p>16 rubriques alignées sur la navigation de référence. Ici, seules les lectures sont possibles.</p>');
 }
 if(view==="utilisateurs"){
  const r=await adminStageCountTable(db,`SELECT (SELECT count(*) FROM comptes_locaux) AS comptes,
   (SELECT count(*) FROM sessions_locales WHERE expire_a>unixepoch()) AS sessions,
   (SELECT count(*) FROM comptes_locaux WHERE bloque_jusqua>unixepoch()) AS blocages,
   (SELECT count(DISTINCT enfant_id) FROM maquette_foyers_liens WHERE length(consentement_version)>0) AS enfants,
   (SELECT count(DISTINCT eleve_id) FROM professeurs_eleves WHERE length(accord_version)>0) AS eleves`);
  return adminStageTab("Comptes de recette : vue agrégée",[["Comptes locaux",cnt(r.comptes),"D1 préprod"],["Sessions non expirées",cnt(r.sessions),"Sessions locales"],["Comptes temporairement bloqués",cnt(r.blocages),"Comptes locaux"],["Enfants reliés à un foyer",cnt(r.enfants),"Rattachements actifs"],["Élèves rattachés en classe",cnt(r.eleves),"Accords de classe"]],"Aucune fiche individuelle, réinitialisation de mot de passe, modification de rôle ni suppression depuis cette vue.");
 }
 if(view==="securite"){
  const r=await adminStageCountTable(db,`SELECT
   (SELECT coalesce(sum(n),0) FROM signaux_securite WHERE jour>=date('now','-6 day')) AS signaux,
   (SELECT count(*) FROM profils_securite WHERE etat IN ('restreint','suspendu')) AS restreints,
   (SELECT count(*) FROM strategies_acces WHERE mode<>'tous') AS strategies`);
  return adminStageTab("Garde-fous et signaux agrégés",[["Protection du back-office","Hôte et opérateur Cloudflare Access vérifiés","Worker"],["Écriture","Désactivée","Routes de recette"],["Signaux des 7 derniers jours",cnt(r.signaux),"Compteurs anonymes"],["Profils restreints ou suspendus",cnt(r.restreints),"États enregistrés"],["Stratégies d’accès non ouvertes",cnt(r.strategies),"Règles enregistrées ; pas la décision effective d’un compte"]],"Aucun détail de profil, motif ou trace de requête n’est affiché.");
 }
 if(view==="donnees"){
  const r=await adminStageCountTable(db,`SELECT (SELECT count(*) FROM maquette_agendas) AS agendas,
   (SELECT count(*) FROM familles_activites) AS famille,(SELECT count(*) FROM professeurs_activites) AS classe,
   EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='maquette_echanges_pedagogiques') AS echanges`);
  return adminStageTab("Inventaire de la donnée de recette",[["Agendas de recette",cnt(r.agendas),"Documents synthétiques ; pas de titres affichés"],["Travaux famille",cnt(r.famille),"Agrégat des activités"],["Travaux classe",cnt(r.classe),"Agrégat des activités"],["Table d’échanges pédagogiques",yes(r.echanges),"Schéma uniquement ; messages non lus"]],"Pas d’export, de recherche individuelle ni de suppression. La durée de conservation n’est pas évaluée dans cette vue.");
 }
 if(view==="telemetrie"){
  const r=await adminStageCountTable(db,`SELECT count(*) AS lignes,coalesce(sum(appels),0) AS appels,coalesce(sum(tokens_entree),0) AS entree,coalesce(sum(tokens_sortie),0) AS sortie FROM telemetrie_llm WHERE substr(heure,1,10)>=date('now','-6 day')`);
  const u=await db.prepare("SELECT COALESCE(SUM(utilise),0) AS echanges FROM maquette_offres_usage WHERE periode=?").bind(mixMonth()).first();
  return adminStageTab("Télémétrie agrégée",[["Lignes de télémétrie · 7 j",cnt(r.lignes),"Télémétrie horaire D1"],["Appels journalisés · 7 j",cnt(r.appels),"Télémétrie horaire D1"],["Jetons d’entrée / sortie",cnt(r.entree)+" / "+cnt(r.sortie),"Télémétrie horaire D1"],["Échanges débités ce mois",cnt(u.echanges),"Compteurs de forfait · La Réunion"]],"Un zéro de télémétrie signifie qu’aucun événement n’y est enregistré, pas qu’aucun fournisseur n’a été appelé.");
 }
 if(view==="contenus"){
  const [cat,r]=await Promise.all([adminStageCatalogue(),adminStageCountTable(db,`SELECT (SELECT count(*) FROM contenus_etats WHERE en_ligne=0) masques,
   (SELECT count(*) FROM contenus_etats WHERE en_avant=1) avant,(SELECT count(*) FROM contenus_brouillons WHERE statut IN ('brouillon','propose')) brouillons`)]);
  return adminStageTab("Inventaire éditorial",[["Notions publiées dans le catalogue",cnt(cat.notions.length),"Catalogue servi par la préprod"],["Laboratoires du catalogue",cnt(cat.labs.length),"Catalogue servi par la préprod"],["Contenus configurés comme masqués",cnt(r.masques),"États enregistrés D1"],["Contenus mis en avant",cnt(r.avant),"États enregistrés D1"],["Brouillons et propositions",cnt(r.brouillons),"Table éditoriale ; textes non lus"]],"Aucune publication, modification éditoriale ou import ne se fait ici.");
 }
 if(view==="labos"){
  const [cat,r]=await Promise.all([adminStageCatalogue(),adminStageCountTable(db,"SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='labos_importes') AS imports")]);
  return adminRecetteCard("Laboratoires du catalogue de recette",'<p>Registre d’import : <strong>'+yes(r.imports)+'</strong>. Il n’est pas possible d’importer un HTML ni d’associer un défi depuis ce panneau.</p>'+
   adminRecetteTable(["Laboratoire","Catégorie","Lien avec des notions"],cat.labs.slice(0,20).map(x=>[String(x.titre||"Laboratoire").slice(0,100),String(x.categorie||"Non documentée").slice(0,50),cnt(Array.isArray(x.notions)?x.notions.length:0)])));
 }
 if(view==="graphe"||view==="cartographie"){
  const cat=await adminStageCatalogue();
  const mat=new Map();for(const n of cat.notions){if(typeof n.matiere==="string"&&n.matiere.length<=64)mat.set(n.matiere,(mat.get(n.matiere)||0)+1);}
  const rows=[...mat].sort(([a],[b])=>a.localeCompare(b,"fr"));
  if(view==="cartographie")return adminRecetteCard("Cartographie des matières de la préproduction",
   '<p>'+cnt(cat.notions.length)+' notions · '+cnt(mat.size)+' matières repérées. Vue tabulaire issue du catalogue ; la carte interactive des sphères et agents de production n’est pas intégrée ici.</p>'+
   adminRecetteTable(["Matière","Notions"],rows));
  const links=cat.notions.reduce((a,n)=>a+(Array.isArray(n.prerequis)?n.prerequis.length:0),0);
  const known=new Set(cat.notions.map(n=>n.id));
  const local=cat.notions.reduce((n,x)=>n+(Array.isArray(x.prerequis)?x.prerequis.filter(y=>typeof y==="string"&&known.has(y)).length:0),0);
  return adminStageTab("Graphe du référentiel : inventaire",[["Notions",cnt(cat.notions.length),"Catalogue de la maquette"],["Relations de prérequis déclarées",cnt(links),"Champs catalogue"],["Références reconnues dans ce catalogue",cnt(local),"Correspondance exacte des identifiants"]],"Lecture des liaisons, sans rendu 3D ni chemin interactif. Les autres formes de références ne sont pas interprétées.");
 }
 if(view==="agents")return adminStageTab("Agents configurés pour le dialogue de recette",[
  ["Lia","Orchestratrice","Configuration de recette"],["Orientation","Consultable selon le parcours","Agents déclarés par le Worker"],["Métiers","Consultable selon le parcours","Agents déclarés par le Worker"],["Conseiller dys","Consultable selon le parcours","Agents déclarés par le Worker"],["Professeurs de fiches notion","Guides déterministes","Catalogue préprod"]
 ],"La présence d’un agent n’indique pas une consultation ni un appel réel. Aucun lancement, changement de modèle ou publication du registre depuis ce panneau.");
 if(view==="rechercheWeb"){
  const r=await adminStageCountTable(db,`SELECT (SELECT count(*) FROM web_research_agents WHERE internet=1) AS agents,
    (SELECT count(*) FROM web_research_listes WHERE decision='validee') AS valides,(SELECT count(*) FROM web_research_listes WHERE decision='interdite') AS interdites`);
  return adminStageTab("Politique de recherche Web",[["Recherche Web en discussion","Désactivée","Worker de recette"],["Agents se voyant attribuer un réglage actif",cnt(r.agents),"Règles enregistrées ; ne contournent pas la désactivation"],["Entrées validées / interdites",cnt(r.valides)+" / "+cnt(r.interdites),"Règles agrégées D1"]],"Aucun domaine personnel, appel Brave ou modification de liste.");
 }
 if(view==="journal"){
  const [a,b]=await Promise.all([adminStageCountTable(db,"SELECT count(*) AS total, MAX(horodatage) AS dernier FROM journal_admin"),
   adminStageCountTable(db,"SELECT count(*) AS total FROM maquette_recette_execution")]);
  const date=/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(a?.dernier||"")?a.dernier+" UTC":"Aucun événement daté";
  return adminStageTab("Journal d’administration",[["Actions d’administration consignées",cnt(a.total),"Journal D1 · agrégat"],["Dernière action",date,"Horodatage seul"],["Exécutions de recette enregistrées",cnt(b.total),"Registre de recette distinct"]],"Cette page ne lit ni acteur, ni cible, ni contenu des rapports de recette.");
 }
 throw new Error("Rubrique absente");
}

/* Operator-facing diagnostics: static queries and strictly bounded, escaped views. */
const adminDetailMap={
 apercu:["Versionner les preuves","Retrouver rapidement les écarts de préprod qui bloquent la revue."],
 utilisateurs:["Identifier les profils de recette","Distinguer compte local, rôle principal, rattachements et sessions."],
 roles:["Expliquer une décision d’accès","Distinguer un rôle, un forfait, un rattachement et la règle effective."],
 securite:["Suivre les signaux","Lire des compteurs agrégés sans identité, pseudonyme ni requête."],
 donnees:["Inventorier la donnée","Identifier le stockage, la portée et les limites de vérification."],
 telemetrie:["Lire l’usage IA","Comparer le volume des appels enregistrés et des jetons sur une fenêtre définie."],
 theme:["Comparer les chartes","Distinguer la palette de référence, l’apparence de la maquette et les préférences."],
 contenus:["Suivre le catalogue et l’édition","Afficher les catégories, les états enregistrés et les éléments du catalogue."],
 labos:["Contrôler la disponibilité des laboratoires","Voir le public, la catégorie et les notions associées sans déclencher d’import."],
 graphe:["Explorer les prérequis","Ouvrir une notion et consulter ses prérequis et les notions qui en dépendent."],
 cartographie:["Explorer les matières","Comparer le volume de contenus et ouvrir une notion repère par matière."],
 souscriptions:["Comparer les offres","Lire les prix proposés, les plafonds distincts et les usages de recette."],
 agents:["Comprendre les passages de relais","Repérer qui orchestre, qui conseille et quelles fonctions sont déterministes."],
 rechercheWeb:["Vérifier la politique Web","Distinguer la configuration enregistrée, les conditions d’accès et le blocage effectif."],
 harness:["Comprendre les réglages effectifs","Relier mode, modèle, budgets, déclencheur et preuve de disponibilité."],
 journal:["Comprendre ce qui a été tracé","Distinguer audit administratif et exécutions de recette."],
};
const adminDetailNumber=adminRecetteCount;
const adminDetailEuro=v=>Number.isSafeInteger(v)&&v>=0?new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"}).format(v/100):"Non documenté";
const adminDetailRead=async(db,sql,...params)=>{
 const p=db.prepare(sql);return ((await (params.length?p.bind(...params):p).all()).results||[]);
};
const adminDetailLink=(view,label,fields={})=>'<a class="detail-button" href="/admin/?'+adminRecetteEsc(new URLSearchParams({vue:view,...fields}).toString())+'">'+adminRecetteEsc(label)+'</a>';
const adminDetailLinks=(view,entries)=>'<div class="detail-links">'+entries.map(([label,params])=>adminDetailLink(view,label,params)).join("")+'</div>';
const adminDetailTable=(title,headers,rows,empty="Aucune ligne enregistrée pour ce périmètre.")=>adminRecetteCard(title,rows.length?adminRecetteTable(headers,rows):'<p class="note">'+adminRecetteEsc(empty)+'</p>');
const adminDetailSlug=s=>typeof s==="string"&&/^[a-z0-9][a-z0-9_-]{0,100}$/i.test(s);
const adminDetailText=(v,max=100)=>typeof v==="string"?v.slice(0,max):"—";
const adminDetailKey=s=>typeof s==="string"&&/^[a-z0-9][a-z0-9_.-]{0,55}$/i.test(s)?s:"Autre";
const adminDetailLists=x=>Array.isArray(x)?x:[];
const adminDetailTerms=x=>adminDetailLists(x).filter(y=>typeof y==="string").slice(0,8).join(", ")||"Non indiqué";
const adminDetailLabel=(map,key)=>Object.hasOwn(map,key)?map[key]:"Autre";
function adminDetailPager(view,page,count,size,params={}){
 if(count<=size)return "";
 const out=[];
 if(page>1)out.push(["Précédent",{...params,page:String(page-1)}]);
 if(page<Math.ceil(count/size))out.push(["Suivant",{...params,page:String(page+1)}]);
 return '<p class="mini">Page '+page+' sur '+Math.ceil(count/size)+' · '+count+' résultats</p>'+adminDetailLinks(view,out);
}
async function adminDetailContent(view,env,url){
 const db=env.DB,n=adminRecetteCount;
 const params=url.searchParams;
 if(view==="apercu")return adminRecetteCard("Contrôles prioritaires",'<div class="detail-links">'+[
  ["Revoir les rôles","roles"],["Examiner les quotas","souscriptions"],["Vérifier le Harness","harness"],["Ouvrir la télémétrie","telemetrie"]
 ].map(([label,key])=>adminDetailLink(key,label)).join("")+'</div><p>Le tableau de bord compare les valeurs de recette et leurs sources. Les opérations du back-office de production ne s’exécutent pas ici.</p>');
 if(view==="utilisateurs")return adminMixMatrix(env,url);
 if(view==="roles"){
  const a=await adminDetailRead(db,"SELECT mode,count(*) n FROM strategies_acces GROUP BY mode");
  return adminDetailTable("Stratégies d’accès enregistrées",["Mode","Règles"],a.map(x=>[adminDetailLabel({tous:"Ouverte",roles:"Rôles ou forfaits",personne:"Fermée"},x.mode),n(x.n)]))+
   adminDetailTable("Qui décide réellement ?",["Objet","Origine","Ce que cela accorde"],[
    ["Rôle principal","Attribution du compte local","Accès de persona, pas un forfait"],
    ["Forfait et quota","Catalogue et compteur du Worker","Usage du service, pas d’administration"],
    ["Lien et accord","Foyer ou classe ; autorisation applicable","Accès au profil rattaché seulement"],
    ["Administration","Identité opérateur Cloudflare Access","Lecture de ce back-office, sans attribution de rôle local"]
   ]);
 }
 if(view==="securite"){
  const days=params.get("jours")==="30"?30:7;
  const r=await adminDetailRead(db,"SELECT jour,coalesce(sum(n),0) n FROM signaux_securite WHERE jour>=date('now',?) GROUP BY jour ORDER BY jour DESC LIMIT 30","-"+(days-1)+" day");
  return adminRecetteCard("Fenêtre des signaux",adminDetailLinks(view,[["7 derniers jours",{jours:"7"}],["30 derniers jours",{jours:"30"}]]))+
   adminDetailTable("Signaux par jour · "+days+" j",["Jour UTC","Signaux agrégés"],r.map(x=>[adminDetailText(x.jour,10),n(x.n)]),"Aucun signal dans la fenêtre ; les requêtes individuelles ne sont pas lues.");
 }
 if(view==="donnees")return adminDetailTable("Registre des types de données",["Type","Périmètre","Visible ici"],[
  ["Sessions et identifiants","Authentification du compte de recette","Nombre de sessions seulement ; secrets et identifiants exclus"],
  ["Agenda et travaux","Compte ou rattachement autorisé","Nombre d’objets ; titres et réponses non lus"],
  ["Messages pédagogiques","Stockage distinct côté Worker de recette","Présence de la table ; aucun texte ni fil affiché"],
  ["Discussions Lia","Fils conservés dans l’onglet de la maquette","Non lus ici"],
  ["Télémétrie et audit","Compteurs techniques et journal administratif","Agrégats uniquement ; rétention à vérifier séparément"]
 ]);
 if(view==="telemetrie"){
  const days=params.get("jours")==="30"?30:7;
  const r=await adminDetailRead(db,`SELECT module,statut,count(*) AS lignes,coalesce(sum(appels),0) AS appels,coalesce(sum(tokens_entree),0) AS entree,coalesce(sum(tokens_sortie),0) AS sortie FROM telemetrie_llm WHERE substr(heure,1,10)>=date('now',?) GROUP BY module,statut ORDER BY appels DESC LIMIT 40`,"-"+(days-1)+" day");
  return adminRecetteCard("Fenêtre de lecture",adminDetailLinks(view,[["7 derniers jours",{jours:"7"}],["30 derniers jours",{jours:"30"}]]))+
   adminDetailTable("Détail par module et statut · "+days+" j",["Module","Statut","Lignes","Appels","Jetons entrée","Jetons sortie"],r.map(x=>[adminDetailLabel({lia:"Lia",chat:"Dialogue",equipe:"Équipe",prof:"Professeur",resume:"Résumé"},x.module),adminDetailLabel({ok:"Réussi",refus:"Refus",tronque:"Tronqué",erreur:"Erreur",invalide:"Invalide"},x.statut),n(x.lignes),n(x.appels),n(x.entree),n(x.sortie)]));
 }
 if(view==="theme"){
  const id=Object.hasOwn(adminRecetteTheme,params.get("palette"))&&params.get("palette")!=="personnalise"?params.get("palette"):"indigo";
  const values={indigo:["#3d4fd6","#6c43d0"],lagon:["#0e7c86","#2563c9"],bougainvillier:["#b0256f","#6c43d0"]};
  return adminRecetteCard("Aperçu de la palette "+adminRecetteTheme[id],adminDetailLinks(view,Object.keys(values).map(k=>[adminRecetteTheme[k],{palette:k}]))+
   '<p><span class="swatch '+id+'">'+adminRecetteTheme[id]+'</span> Accent '+values[id][0]+' · secondaire '+values[id][1]+'. Aperçu uniquement : la charte effective ne change pas.</p>');
 }
 if(["contenus","labos","graphe","cartographie"].includes(view)){
  const cat=await adminStageCatalogue(), pageArg=params.get("page")||"1", size=12, index=new Map(cat.notions.filter(x=>adminDetailSlug(x.id)).map(x=>[x.id,x]));
  const parents=x=>adminDetailLists(x?.prerequis).map(v=>typeof v==="string"?v:v?.id).filter(adminDetailSlug);
  const title=x=>adminDetailText(x?.titre||x?.id||"Sans titre");
  const displayRows=(rows,group)=>{const max=Math.max(1,Math.ceil(rows.length/size));const page=/^[1-9][0-9]{0,3}$/.test(pageArg)?Math.min(max,Number(pageArg)):1;return [page,rows.slice((page-1)*size,page*size),adminDetailPager(view,page,rows.length,size,group)];};
  const cards=(label,items)=>items.length?'<h3>'+label+'</h3><div class="detail-links">'+items.slice(0,20).map(x=>adminDetailLink("graphe",title(x),{notion:x.id})).join("")+'</div>':'<h3>'+label+'</h3><p>Aucun lien résolu dans ce catalogue.</p>';
  if(view==="labos"){
   const [page,items,pager]=displayRows(cat.labs,{});
   return adminRecetteCard("Niveaux et rattachements des laboratoires",adminRecetteTable(["Laboratoire","Niveaux","Notions liées"],items.map(x=>[title(x),adminDetailTerms(x.niveaux),adminDetailLists(x.notions).map(y=>typeof y==="string"&&index.has(y)?title(index.get(y)):null).filter(Boolean).slice(0,10).join(", ")||"Aucune référence résolue"]))+pager);
  }
  if(view==="graphe"){
   const key=params.get("notion");
   const eligible=[...index.values()];
   const focus=adminDetailSlug(key)?index.get(key):index.get("fractions")||eligible[0];
   if(!focus)return adminRecetteCard("Explorer une notion","<p>Notion absente du catalogue. Aucun identifiant arbitraire n’est interrogé.</p>"+adminDetailLink(view,"Revenir au graphe"));
   const up=parents(focus),down=eligible.filter(x=>parents(x).includes(focus.id));
   return adminRecetteCard("Voisinage de « "+title(focus)+" »",'<div class="graph-detail">'+
    '<div>'+cards("Prérequis",up.map(x=>index.get(x)).filter(Boolean))+'</div><div class="graph-center"><h3>Notion sélectionnée</h3><p>'+adminRecetteEsc(title(focus))+'</p><p>'+adminRecetteEsc(adminDetailText(focus.matiere,60))+'</p></div><div>'+cards("Notions dépendantes",down)+'</div></div>'+
    (up.some(x=>!index.has(x))?'<p class="note">Certaines références ne sont pas présentes dans le catalogue préprod.</p>':"")+
    cards("Autres notions à explorer",eligible.filter(x=>x.id!==focus.id).slice(0,10)));
  }
  const buckets=new Map();
  for(const x of index.values())if(typeof x.matiere==="string"&&x.matiere.length<=64){if(!buckets.has(x.matiere))buckets.set(x.matiere,[]);buckets.get(x.matiere).push(x);}
  const groups=[...buckets.keys()].sort((a,b)=>a.localeCompare(b,"fr"));
  if(view==="cartographie"){
   return adminRecetteCard("Matières, niveaux et passages",'<div class="subject-grid">'+groups.map(k=>{const g=buckets.get(k),levels=[...new Set(g.flatMap(x=>adminDetailLists(x.niveaux)).filter(x=>typeof x==="string"))].slice(0,12);return '<article><h3>'+adminRecetteEsc(k)+'</h3><p>'+n(g.length)+' notions · '+adminRecetteEsc(adminDetailTerms(levels))+'</p>'+adminDetailLink("graphe","Voir une notion repère",{notion:g[0].id})+'</article>';}).join("")+'</div>');
  }
  const f=params.get("matiere"), filter=buckets.has(f)?f:null;
  const all=filter?buckets.get(filter):[...index.values()];
  const [page,items,pager]=displayRows(all,filter?{matiere:filter}:{});
  const editorial=await adminDetailRead(db,"SELECT type, statut,count(*) AS n FROM contenus_brouillons GROUP BY type,statut ORDER BY type,statut");
  return adminRecetteCard("Catalogue des notions",adminDetailLinks(view,[["Toutes les matières",{}],...groups.map(k=>[k,{matiere:k}])])+
   adminRecetteTable(["Notion","Matière","Niveaux"],items.map(x=>[title(x),adminDetailText(x.matiere,64),adminDetailTerms(x.niveaux)]))+pager)+
   adminDetailTable("État des brouillons éditoriaux",["Type","État","Nombre"],editorial.map(x=>[adminDetailLabel({blog:"Article",cours:"Cours",parcours:"Parcours",lab:"Labo",jeu:"Jeu"},x.type),adminDetailLabel({brouillon:"Brouillon",propose:"Proposé",publie:"Publié",archive:"Archivé"},x.statut),n(x.n)]));
 }
 if(view==="souscriptions"){
  const cycle=params.get("cycle")==="annuel"?"annuel":"mensuel", extra=params.get("enfants")==="4"?4:3;
  const usage=await adminDetailRead(db,"SELECT perimetre,coalesce(sum(utilise),0) AS n FROM maquette_offres_usage WHERE periode=? GROUP BY perimetre",mixMonth());
  return adminRecetteCard("Comparateur de tarifs · simulation",
   adminDetailLinks(view,[["Mensuel",{cycle:"mensuel",enfants:String(extra)}],["Annuel",{cycle:"annuel",enfants:String(extra)}],["3 enfants",{cycle,enfants:"3"}],["4 enfants",{cycle,enfants:"4"}]])+
   '<p>Calcul '+cycle+' · '+extra+' enfants côté Parent · hors taxes et frais. Aucun paiement.</p>'+
   adminRecetteTable(["Offre","Tarif par période","Supplément famille","Quotas séparés par périmètre"],Object.entries(adminRecetteOffer).map(([id,label])=>{
    const v=financeQuote(id,cycle,/^parent/.test(id)?extra:0);
    return [label,adminDetailEuro(v?.total),adminDetailEuro(v?.supplement),["solo","parent","enseignant"].filter(k=>(v?.quotas?.[k]||0)>0).map(k=>n(v.quotas[k])+" "+adminDetailLabel({solo:"Solo",parent:"Parent",enseignant:"Enseignant"},k)+" / mois").join(" + ")||"Aucun échange IA"];
   })))+adminDetailTable("Consommation mensuelle agrégée",["Périmètre","Échanges débités"],usage.map(x=>[adminDetailLabel({solo:"Solo",parent:"Parent",enseignant:"Enseignant"},x.perimetre),n(x.n)]));
 }
 if(view==="agents")return adminDetailTable("Déclencheurs et relais",["Agent ou famille","Déclenchement","Relais","Limite de recette"],[
  ["Lia","Question envoyée explicitement","Consulte un agent admissible puis synthétise","Une consultation au maximum dans le parcours standard de recette"],
  ["Orientation et Métiers","Demande d’aide à la décision ou piste métier","Avis rendu à Lia, pas d’écriture dans le carnet","Sources du site, pas de Web en discussion"],
  ["Conseiller dys","Demande pertinente sur la méthode ou l’accessibilité","Avis rendu à Lia","Pas de diagnostic"],
  ["Professeurs de notions","Guide ouvert depuis une fiche notion","Prépare un transfert vers Discuter si nécessaire","Guide déterministe sans appel modèle"],
  ["Coach Agenda Parent","Brouillon type envoyé par le parent pilote","Haiku, sinon guide sans IA","450 jetons maximum sur ce raccourci"]
 ]);
 if(view==="rechercheWeb")return adminDetailTable("Chaîne d’autorisation avant une recherche",["Étape","Règle","Constat préprod"],[
  ["Plateforme","L’activation serveur doit permettre le Web","Web désactivé dans les discussions de recette"],
  ["Compte et famille","L’offre et les accords nécessaires doivent être actifs","Un solde d’échanges ne donne pas une autorisation Web"],
  ["Agent et intention","Demande explicite, agent admissible","Aucune recherche lancée par cette vue"],
  ["Source","Liste autorisée et traitement d’une révocation","Aucun domaine personnel n’est affiché ici"]
 ]);
 if(view==="harness"){
  const rows=await adminDetailRead(db,"SELECT cle FROM reglages WHERE cle IN ('param:MODELE_LIA','param:MAX_TOKENS_LIA','param:MAX_CONSULTATIONS','param:LIA_ECHANGES_JOUR','param:WEB_RESEARCH_ACTIF')");
  const saved=new Set(rows.map(x=>x.cle));
  const table=[["MODELE_LIA","Simulation ou Haiku pilote selon le compte"],["MAX_TOKENS_LIA","2 500 pilote ; 400 simulé ; 450 pour le raccourci Agenda"],["MAX_CONSULTATIONS","1 en dialogue standard"],["LIA_ECHANGES_JOUR","Plafond Worker 12, sous réserve du forfait"],["WEB_RESEARCH_ACTIF","Non en discussion de recette"]];
  return adminDetailTable("Paramètres appliqués par le Worker",["Paramètre","Valeur du parcours maquette","Réglage D1 enregistré"],table.map(([k,v])=>[k,v,saved.has("param:"+k)?"Présent ; peut être supplanté par la recette":"Non enregistré"]))+
   adminRecetteCard("Lecture des preuves fournisseur","<p>La disponibilité affichée vient du dernier contrôle enregistré. Aucun texte de prompt, valeur secrète ou instruction d’agent n’est exposé.</p>");
 }
 if(view==="journal"){
  const r=await adminDetailRead(db,"SELECT substr(horodatage,1,10) AS jour,count(*) AS n FROM journal_admin GROUP BY jour ORDER BY jour DESC LIMIT 14");
  const v=await adminDetailRead(db,"SELECT etat,count(*) AS n FROM maquette_recette_execution GROUP BY etat");
  return adminDetailTable("Journal : 14 derniers jours avec activité",["Jour UTC","Actions consignées"],r.map(x=>[adminDetailText(x.jour,10),n(x.n)]))+
   adminDetailTable("Recettes par état",["État","Exécutions"],v.map(x=>[adminDetailLabel({termine:"Terminée","en-cours":"En cours",echec:"En échec",bloque:"Bloquée"},x.etat),n(x.n)]));
 }
 return "";
}

/* Explicit, bounded preproduction witness accounts, not a bulk user export. */
const adminMixGroups=[
 ["Solo : les trois niveaux d’accès",[
  ["solo-gratuit","Solo témoin Gratuit","gratuit"],["solo-base","Solo sans IA","solo-base"],["solo-ia","Solo avec IA","solo-ia"],["solo","Solo de recette historique",null]
 ]],
 ["Adultes : foyer, classe et cumul",[
  ["parent","Parent de recette · trois enfants","parent"],["parent-foyer-a","Parent de référence · foyer à deux parents","parent"],
  ["parent-foyer-b","Coparent · foyer à deux parents",null],["professeur","Professeur de matière","enseignant"],["prof-soutien","Professeur de soutien","enseignant"],
  ["parent-prof-p","Parent et Enseignant · même compte","parent-prof"]
 ]],
 ["Élèves : droits qui dépendent des liens",[
  ["enfant","Élève de 3e · famille et classe",null],["enfant-lina","Élève de 5e · famille et classe",null],["enfant-noe","Élève de 4e · famille et classe",null],
  ["enfant-foyer-elo","Élève avec deux parents · classe",null],["enfant-mix-famille","Élève du foyer Parent et Enseignant",null],["eleve-mix-classe","Élève rattaché à une classe",null]
 ]],
 ["Nouvelles affectations : rôle conservé, offre séparée",[
  ["mix-camille-p","Camille · Parent + Enseignant, offre Parent seule","parent"],["mix-morgan-p","Morgan · Parent + Enseignant, offre Enseignant seule","enseignant"],
  ["mix-sacha","Sacha · Parent Gratuit","gratuit"],["mix-dorian","Dorian · Enseignant Gratuit","gratuit"]
 ]],
 ["Nouvelles affectations : quatre combinaisons élève",[
  ["mix-ana","Ana · quota foyer + classe","gratuit"],["mix-milo","Milo · quota foyer seulement","gratuit"],
  ["mix-eden","Éden · quota classe seulement","gratuit"],["mix-noa","Noa · foyer et classe sans quota","gratuit"]
 ]]
];
const adminMixLabel={solo:"Solo",parent:"Parent",enseignant:"Enseignant"};
const adminMixSource={direct:"direct",famille:"foyer",classe:"classe"};
function adminMixRoles(raw,principal,key){
 let roles;try{roles=JSON.parse(raw);}catch{roles=[];}
 const seen=[...new Set([principal,...(Array.isArray(roles)?roles:[])].filter(x=>Object.hasOwn(adminRecetteRole,x)))];
 const facets=[...seen.filter(x=>x==="parent"||x==="prof")];
 if(familleKid(key))facets.push("eleve");
 if(!facets.length&&seen.includes("visiteur"))facets.push("solo");
 return {labels:seen.map(x=>adminRecetteRole[x]),facets};
}
async function adminMixMatrix(env,url){
 const db=env.DB;
 const configured=await realLiaReady(env,"haiku");
 const operation=async ([key,label,expected])=>{
  if(!Object.hasOwn(personas,key))return {label,missing:"Non configuré"};
  const id=personas[key].id;
  const [rec,view]=await Promise.all([
   db.prepare(`SELECT a.role_id AS role,a.roles AS roles,
    (SELECT count(*) FROM maquette_foyers_liens l WHERE l.parent_id=c.id AND length(l.consentement_version)>0) AS enfants,
    (SELECT count(*) FROM maquette_foyers_liens l WHERE l.enfant_id=c.id AND length(l.consentement_version)>0) AS parents,
    (SELECT count(*) FROM professeurs_classes t WHERE t.prof_id=c.id) AS classes,
    (SELECT count(*) FROM professeurs_eleves e WHERE e.eleve_id=c.id AND length(e.accord_version)>0) AS liens
    FROM comptes_locaux c LEFT JOIN attributions_roles a ON a.type_compte='compte-local' AND a.compte_id=c.id WHERE c.id=?`).bind(id).first(),
   mixOffresView(env,key)
  ]);
  if(!rec)return {label,missing:"Non trouvé"};
  const code=view?.forfait?.id;
  const direct=Object.hasOwn(adminRecetteOffer,code)?adminRecetteOffer[code]:"Non vérifiée";
  const plan=direct+(expected&&code!==expected?" · attendu : "+adminRecetteOffer[expected]:"")+(code==="gratuit"?" · aucun droit IA direct":"");
  const roles=adminMixRoles(rec.roles,rec.role,key);
  const scope=adminDetailLists(view?.quotas).filter(q=>q&&Object.hasOwn(adminMixLabel,q.perimetre)&&Object.hasOwn(adminMixSource,q.source));
  const authorized=!!view?.iaAutorisee, available=scope.some(q=>Number.isSafeInteger(q.restant)&&q.restant>0);
  const real=authorized&&available&&configured&&await realLiaPermission(env,key);
  const state=!view?"inconnu":!scope.length?"sans":!authorized?"accord":!available?"epuise":real?"reel":"simule";
  const links=[["Enfants du foyer",rec.enfants],["Parents liés",rec.parents],["Classes gérées",rec.classes],["Liens comme élève",rec.liens]];
  const track=mixDual(key)?[["Vue Famille","parent"],["Vue Enseigner","enseignant"]].map(([title,p])=>[title,scope.some(q=>q.perimetre===p)?"Quota attribué":"Aucun quota"]):[];
  return {label,roles,plan,direct,code,expected,scope,state,links,track};
 };
 const groups=await Promise.all(adminMixGroups.map(async ([name,profiles])=>[name,await Promise.all(profiles.map(operation))]));
 return adminMixExplorer(groups,url.searchParams);
}

/* Operator-only presentation of the bounded witness matrix. */
const adminMixFacets={eleve:"Élève",parent:"Parent",prof:"Enseignant",solo:"Solo"};
const adminMixStates={sans:"Sans IA",accord:"Accord requis",epuise:"Quota épuisé",reel:"Pilote réel · Haiku",simule:"IA simulée",inconnu:"Non vérifié"};
const adminMixOrigins={direct:"Forfait direct",famille:"Foyer",classe:"Classe",aucun:"Aucun quota"};
const adminMixText=s=>String(s??"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
function adminMixExplorer(groups,params){
 const esc=adminRecetteEsc, n=adminRecetteCount;
 const roleMap={...adminMixFacets,double:"Parent + Enseignant"};
 const opts={role:["Rôle ou persona",roleMap],offre:["Forfait direct",adminRecetteOffer],origine:["Origine du quota",adminMixOrigins],ia:["Accès IA",adminMixStates]};
 const mode=params.get("mode")==="tableau"?"tableau":"cartes";
 const q=(params.get("q")||"").slice(0,80).trim();
 const filters=Object.fromEntries(Object.entries(opts).map(([id,[,map]])=>[id,Object.hasOwn(map,params.get(id))?params.get(id):""]));
 const hasRole=(r,k)=>k==="double"?["parent","prof"].every(x=>r.roles?.facets.includes(x)):!!r.roles?.facets.includes(k);
 const hasOrigin=(r,k)=>!!r.scope&&(k==="aucun"?r.scope.length===0:r.scope.some(x=>x.source===k));
 const all=groups.flatMap(([,rows])=>rows);
 const list=groups.map(([group,rows])=>[group,rows.filter(r=>(!q||adminMixText(r.label).includes(adminMixText(q)))&&(!filters.role||hasRole(r,filters.role))&&(!filters.offre||r.code===filters.offre)&&(!filters.origine||hasOrigin(r,filters.origine))&&(!filters.ia||r.state===filters.ia))]).filter(([,rows])=>rows.length);
 const href=(values={})=>"/admin/?"+esc(new URLSearchParams(Object.entries({vue:"utilisateurs",q,...filters,mode,...values}).filter(([,val])=>val)).toString())+"#mix";
 const kpis=[["Cas de référence",all.length,href({q:"",role:"",offre:"",origine:"",ia:""}),"TO"],["Double rôle",all.filter(r=>hasRole(r,"double")).length,href({role:"double",q:"",offre:"",origine:"",ia:""}),"2R"],["Quota du foyer",all.filter(r=>hasOrigin(r,"famille")).length,href({origine:"famille",q:"",role:"",offre:"",ia:""}),"FO"],["Quota de classe",all.filter(r=>hasOrigin(r,"classe")).length,href({origine:"classe",q:"",role:"",offre:"",ia:""}),"CL"]];
 const pills=roles=>roles.map(r=>'<span class="mix-chip">'+esc(r)+'</span>').join("");
 const quotaName=x=>adminMixLabel[x.perimetre]+" · "+adminMixOrigins[x.source];
 const quotaText=x=>n(x.restant)+" / "+n(x.plafond);
 const stateLabel=r=>adminMixStates[r.state]||"Non vérifié";
 const card=r=>{
   const roles=r.roles?.facets.map(k=>adminMixFacets[k])||[];
   const glyph=roles.length>1?"2R":({eleve:"ÉL",parent:"PA",prof:"PR",solo:"SO"})[r.roles?.facets[0]]||"—";
   const state=r.state||"inconnu";
   const positive=r.links?.filter(([,v])=>Number.isSafeInteger(v)&&v>0)||[];
   const scopes=r.scope||[];
   return '<article class="mix-profile"><div class="mix-id"><span aria-hidden="true" class="mix-avatar" data-kind="'+esc(r.roles?.facets[0]||"autre")+'">'+glyph+'</span><div><h4>'+esc(r.label)+'</h4><div class="mix-pills">'+pills(roles)+'</div></div></div>'+
    (r.missing?'<p>'+esc(r.missing)+'</p>':'<div class="mix-strip"><p><small>Forfait direct</small><strong>'+esc(r.direct)+'</strong></p><p><small>Accès IA</small><strong class="mix-state" data-state="'+state+'">'+stateLabel(r)+'</strong></p></div>'+
    (r.expected&&r.expected!==r.code?'<p class="mix-warning">Forfait attendu pour ce cas : '+esc(adminRecetteOffer[r.expected])+'</p>':'')+
    (scopes.length?'<ul class="mix-quota">'+scopes.map(x=>{
     const measured=Number.isSafeInteger(x.restant)&&x.restant>=0&&Number.isSafeInteger(x.plafond)&&x.plafond>0&&x.restant<=x.plafond;
     return '<li><div><span>'+esc(quotaName(x))+'</span><strong>'+esc(quotaText(x))+'</strong></div>'+(measured?'<meter min="0" max="'+x.plafond+'" value="'+x.restant+'" aria-label="'+esc(quotaName(x)+" : solde mensuel")+'"></meter>':'')+'</li>';
    }).join("")+'</ul>':'<p class="mix-empty">'+(state==="inconnu"?"Quota non vérifié":"Aucun quota attribué")+'</p>')+
    '<details><summary>Détails de l’affectation<span class="mix-summary-label"> · '+positive.map(([,v])=>v).reduce((a,b)=>a+b,0)+' liens</span></summary><dl><div><dt>Rôles enregistrés</dt><dd>'+esc(r.roles.labels.join(" + ")||"Non indiqué")+'</dd></div>'+
    r.links.map(([l,v])=>'<div><dt>'+esc(l)+'</dt><dd>'+n(v)+'</dd></div>').join("")+r.track.map(([l,v])=>'<div><dt>'+esc(l)+'</dt><dd>'+esc(v)+'</dd></div>').join("")+'</dl></details>')+'</article>';
 };
 const header='<section id="mix" class="card mix-explorer" aria-labelledby="mix-title"><p class="rubrique">Personas de préproduction</p><h2 id="mix-title">Explorer les affectations</h2><p>Le rôle décrit ce que la personne fait. Le forfait direct décrit ce qu’elle a souscrit. Un quota peut aussi venir du foyer ou de la classe.</p>'+
  '<div class="mix-kpis">'+kpis.map(([label,count,url,icon])=>'<a href="'+url+'"><span aria-hidden="true">'+icon+'</span><strong>'+n(count)+'</strong><small>'+label+'</small></a>').join("")+'</div>'+
  '<form class="mix-filters" method="get" action="/admin/#mix"><input type="hidden" name="vue" value="utilisateurs"><input type="hidden" name="mode" value="'+mode+'"><label>Rechercher un persona<input type="search" name="q" maxlength="80" placeholder="Ex. Camille, Éden, 3e" value="'+esc(q)+'"></label>'+
  Object.entries(opts).map(([id,[title,map]])=>'<label>'+title+'<select name="'+id+'"><option value="">Tous</option>'+Object.entries(map).map(([k,l])=>'<option value="'+esc(k)+'"'+(filters[id]===k?' selected':'')+'>'+esc(l)+'</option>').join("")+'</select></label>').join("")+
  '<button type="submit">Filtrer</button><a class="mix-reset" href="'+href({q:"",role:"",offre:"",origine:"",ia:""})+'">Réinitialiser</a></form>'+
  '<div class="mix-toolbar"><strong>'+list.reduce((s,[,rows])=>s+rows.length,0)+' / '+all.length+' cas affichés</strong><div aria-label="Mode d’affichage">'+[["cartes","Cartes"],["tableau","Comparer en tableau"]].map(([id,label])=>'<a href="'+href({mode:id})+'"'+(mode===id?' aria-current="true"':'')+'>'+label+'</a>').join("")+'</div></div>'+
  '<p class="mix-caption">Jauges : solde restant sur le plafond mensuel, par origine. Les quotas ne sont pas additionnés.</p>';
 const groupsHtml=list.map(([name,rows])=>'<section class="mix-group"><h3>'+esc(name)+' <span>'+rows.length+'</span></h3>'+
  (mode==="cartes"?'<div class="mix-grid">'+rows.map(card).join("")+'</div>':adminRecetteTable(["Persona fictif","Rôles","Forfait direct","Rattachements","Solde / plafond","Accès IA"],rows.map(r=>r.missing?[r.label,r.missing,"—","—","—","—"]:[r.label,[...r.roles.facets.map(x=>adminMixFacets[x]),"Rôles locaux : "+(r.roles.labels.join(" + ")||"Non indiqué")].join(" · "),r.plan,r.links.map(([l,v])=>l+" : "+n(v)).join(" · "),r.scope.map(x=>quotaName(x)+" : "+quotaText(x)).join(" · ")||(r.state==="inconnu"?"Non vérifié":"Aucun"),[stateLabel(r),...r.track.map(([l,v])=>l+" : "+v)].join(" · ")])))+'</section>').join("");
 return header+(groupsHtml||'<p class="mix-empty">Aucun persona ne correspond à ces filtres. Réinitialise-les pour retrouver les cas de référence.</p>')+'</section>';
}


const ProspectKermic=(()=>{
 const roles=Object.freeze({
  eleve:{nom:"Élève",demo:"Éloi",intro:"Planifier tes devoirs, retrouver tes notions et explorer des métiers.",offres:[],route:"/maquette-parcours/parcours"},
  parent:{nom:"Parent",demo:"Nadia",intro:"Accompagner mes enfants et suivre leur travail.",offres:["parent","gratuit"],route:"/maquette-parcours/famille"},
  prof:{nom:"Enseignant",demo:"Julien",intro:"Préparer des activités et suivre mes élèves.",offres:["enseignant","gratuit"],route:"/maquette-parcours/enseigner"},
  duo:{nom:"Parent et enseignant",demo:"Deux espaces distincts",intro:"Garder mon foyer et mes classes séparés dans un seul compte.",offres:["parent-prof","gratuit"],route:"/maquette-parcours/espaces"},
  solo:{nom:"Solo",demo:"Apprendre en autonomie",intro:"Me former à mon rythme, avec ou sans IA.",offres:["solo-base","solo-ia","gratuit"],route:"/maquette-parcours/parcours"},
  etablissement:{nom:"Établissement",demo:"Équipe pédagogique",intro:"Découvrir le fonctionnement pour plusieurs classes.",offres:[],route:"/maquette-parcours/enseigner"}
 });
 const plans=Object.freeze({
  gratuit:{nom:"Gratuit",mois:0,tag:"Sans IA · accès de base"},
  "solo-base":{nom:"Solo sans IA",mois:99,tag:"Parcours en autonomie, sans IA"},
  "solo-ia":{nom:"Solo avec IA",mois:499,tag:"60 échanges IA par mois"},
  parent:{nom:"Parent",mois:799,tag:"3 enfants inclus · 150 échanges IA par mois",famille:true},
  enseignant:{nom:"Enseignant",mois:2499,tag:"500 échanges IA par mois"},
  "parent-prof":{nom:"Parent + Enseignant",mois:2999,tag:"3 enfants inclus · 150 échanges foyer + 500 enseignant par mois",famille:true}
 });
 const cycles=Object.freeze({hebdomadaire:"Semaine",mensuel:"Mois",annuel:"An"});
 function tarif(role,offre,cycle,enfants){
  if(!Object.hasOwn(roles,role)||!roles[role].offres.includes(offre)||!Object.hasOwn(cycles,cycle))return null;
  const p=plans[offre];if(p.famille&&(!Number.isInteger(enfants)||enfants<1||enfants>50))return null;
  const extra=p.famille?Math.max(0,enfants-3):0;
  const mois=p.mois+extra*99, cents=cycle==="annuel"?10*mois:cycle==="hebdomadaire"?Math.round(mois/3):mois;
  return {cents,mois,extra,essai:p.mois>0?7:0,arrondi:cycle==="hebdomadaire"&&mois%3!==0};
 }
 return Object.freeze({roles,plans,cycles,tarif});
})();

async function prospectCreateRecette(request,env,url){
 if(request.method!=="POST")return personaJson({erreur:"methode-non-autorisee"},405);
 if(request.headers.get("origin")!==url.origin||!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return personaJson({erreur:"requete-non-autorisee"},403);
 const x=await lirePetitJson(request,512).catch(()=>null);
 if(!x||Object.keys(x).sort().join()!=="cycle,enfants,offre,profil,requete"||!/^[-a-f0-9]{36}$/.test(x.requete??""))return personaJson({erreur:"scenario-invalide"},400);
 const prix=ProspectKermic.tarif(x.profil,x.offre,x.cycle,x.enfants);
 if(!prix||!Number.isInteger(x.enfants)||x.enfants!==(ProspectKermic.plans[x.offre].famille?x.enfants:0))return personaJson({erreur:"scenario-invalide"},400);
 const key=JSON.stringify([x.profil,x.offre,x.cycle,x.enfants]), uuid=crypto.randomUUID();
 const row=await env.DB.prepare("INSERT INTO maquette_recette_prospects(requete,reference,choix,cree_le) VALUES(?,?,?,datetime('now')) ON CONFLICT(requete) DO NOTHING RETURNING reference,choix").bind(x.requete,uuid,key).first()
  ||await env.DB.prepare("SELECT reference,choix FROM maquette_recette_prospects WHERE requete=?").bind(x.requete).first();
 if(!row||row.choix!==key)return personaJson({erreur:"scenario-deja-utilise"},409);
 return personaJson({reference:row.reference,prix,simulation:true});
}
// --- Correctif de recette : accès du propriétaire ou du jeton de service des contrôles (acces-jeton-service.mjs) ---
let accesRecetteCles = null;
const accesRecetteB64 = (x) => Uint8Array.from(atob(x.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((x.length + 3) % 4)), (c) => c.charCodeAt(0));
async function accesRecetteAutorise(requete, ctx) {
  try {
    if (!ctx || !ctx.access) return false;
    const identite = await ctx.access.getIdentity().catch(() => null);
    if (identite?.email && identite.email.toLowerCase() === "__PROPRIETAIRE_RECETTE__") return true;
    const client = "__JETON_SERVICE_RECETTE__", equipe = "__EQUIPE_ACCESS__";
    if (!client || client.startsWith("__") || !equipe || equipe.startsWith("__")) return false;
    const jwt = requete.headers.get("cf-access-jwt-assertion") || "";
    const parties = jwt.split(".");
    if (parties.length !== 3) return false;
    const entete = JSON.parse(new TextDecoder().decode(accesRecetteB64(parties[0])));
    const charge = JSON.parse(new TextDecoder().decode(accesRecetteB64(parties[1])));
    const maintenant = Math.floor(Date.now() / 1000);
    const audiences = Array.isArray(charge.aud) ? charge.aud : [charge.aud];
    if (entete.alg !== "RS256" || charge.common_name !== client || charge.iss !== "https://" + equipe) return false;
    if (!ctx.access.aud || !audiences.includes(ctx.access.aud)) return false;
    if (!Number.isFinite(charge.exp) || charge.exp <= maintenant || (Number.isFinite(charge.nbf) && charge.nbf > maintenant + 60)) return false;
    if (!accesRecetteCles || accesRecetteCles.expire < Date.now() || !accesRecetteCles.cles.some((k) => k.kid === entete.kid)) {
      // Les Workers n'acceptent que redirect « follow » ou « manual » : « manual » refuse de suivre une redirection (r.ok faux).
      const r = await fetch("https://" + equipe + "/cdn-cgi/access/certs", { redirect: "manual" });
      if (!r.ok) return false;
      accesRecetteCles = { cles: (await r.json()).keys || [], expire: Date.now() + 3600000 };
    }
    const jwk = accesRecetteCles.cles.find((k) => k.kid === entete.kid);
    if (!jwk) return false;
    const cle = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    return await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cle, accesRecetteB64(parties[2]), new TextEncoder().encode(parties[0] + "." + parties[1]));
  } catch {
    return false;
  }
}
// --- Fin du correctif d'accès ---
