/** Textes renvoyés par le Worker (le reste de l'interface est dans web/i18n). */
export const MESSAGES = {
  fr: {
    maquette: (titre) => `Voici la page « ${titre} ». Explore les onglets dans l'ordre que tu veux !`,
    maquetteApercu: (titre) => `Voici l'essentiel sur « ${titre} ». Pour aller plus loin, ouvre la notion : explication complète, exercices et défi.`,
    donneesPersonnelles: "Attention : ne partage jamais ton nom, ton adresse, ton école, ton numéro ou ta photo. Pose-moi plutôt ta question sur ce que tu veux apprendre.",
    inapproprie: "Je ne peux pas parler de ce sujet ici. Je suis là pour t'aider à apprendre : maths, sciences, langues… Quelle notion veux-tu découvrir ?",
    tropLong: "Ton message est trop long. Essaie de poser ta question en quelques phrases.",
    vide: "Pose-moi une question, par exemple : « c'est quoi le sinus ? »",
    tropDeDemandes: "Tu poses beaucoup de questions d'un coup ! Attends une minute avant de réessayer.",
    profilSuspendu: "L'assistant est en pause pour le moment. Les pages du catalogue restent accessibles. Si tu penses que c'est une erreur, utilise « Signaler un problème ».",
    perimetreLlm: "Je reste dans les pages KermicLab pour te donner une réponse vérifiable. Ouvre une notion du catalogue : tu pourras ensuite me parler avec tes propres mots, me demander un exemple, une autre explication ou un petit défi.",
    sessionLlmRequise: "Ouvre d'abord une notion depuis le chat. Le cookie technique de session doit être autorisé pour appliquer le quota IA.",
    quotaLlm: "Le budget de génération de cette session est épuisé. Les pages du catalogue restent accessibles.",
    generationEnCours: "Une réponse est déjà en cours. Attends qu’elle se termine avant de réessayer.",
    indisponible: "Je ne peux pas répondre à cette question pour le moment. Essaie une question sur une notion de maths, par exemple le sinus ou le cosinus.",
    tuteurRepli: (titre) => `Je préfère ne pas inventer : je n'ai pas pu préparer une réponse assez fiable sur « ${titre} ». Regardons plutôt la page ensemble. Dis-moi ce qui te bloque, ou choisis une relance pour repartir d'un angle différent.`,
    horsCatalogue: (titres, total = titres.length) => titres.length
      ? `Je n'ai pas encore de page sur ce sujet. Je sais déjà t'expliquer ${total > 1 ? `${total} notions, par exemple ` : ""}: ${titres.join(", ")}. Choisis une question ci-dessous pour commencer !`
      : "Je n'ai pas encore de page sur ce sujet. Reviens bientôt, de nouvelles notions arrivent !",
    maquetteBientot: "Je n'ai pas encore de page interactive sur ce sujet : je l'ai ajouté à la liste des pages à créer.",
    traductionManquante: "Cette page n'existe pas encore dans ta langue : voici la version française.",
    conversation: {
      salutation: "Bonjour ! Ravi de te retrouver. Je suis Lia : on peut chercher une idée, ouvrir une page, jouer ou prendre le temps de comprendre autrement. Tu as déjà quelque chose en tête, ou tu veux que je te propose un départ ?",
      aide: (total) => `J'ai ${total} notion${total > 1 ? "s" : ""} à explorer, mais tu n'as pas besoin de connaître les bons mots-clés. Dis-moi simplement ce que tu veux comprendre. Je peux ouvrir une explication interactive, montrer ce qu'il faut savoir avant, faire le lien avec la vraie vie, proposer un jeu ou lancer une expédition. Quand l'IA est activée sur une notion, tu peux aussi continuer avec tes propres mots : « je bloque à cette étape », « montre-moi autrement » ou « vérifie si j'ai compris ».`,
      remerciement: "Avec plaisir ! Tu as fait avancer la question. On regarde un autre angle, on s'entraîne, ou on s'arrête là pour aujourd'hui ?",
      "au-revoir": "À bientôt ! Tu repars avec ce que tu as compris aujourd'hui ; quand tu reviens, on reprendra à ton rythme.",
      encouragement: "C'est normal de se sentir bloqué parfois : ça ne dit rien de ta capacité. On va réduire l'objectif ensemble. Regarde une seule étape, dis-moi ce que tu comprends déjà, ou demande-moi un exemple très simple.",
      choix: "Choisissons sans te surcharger. Tu préfères repartir d'une question courte, tester une idée avec un jeu, ou me laisser te proposer une notion accessible dans un domaine qui t'intéresse ?",
      agents: (agents) => {
        const noms = agents.map((a) => a.nom).filter(Boolean);
        return `Bien sûr. ${noms.length ? `Tu peux compter sur ${noms.join(", ")}. ` : ""}Je suis Lia, l’interlocutrice qui coordonne l’équipe : Mehdi aide sur les métiers, Clara sur l’orientation, le Conseiller accessibilité sur la lecture et la concentration, Projets interdisciplinaires sur les croisements entre matières, et les professeurs numériques sur leur discipline. Dis-moi simplement ton besoin ; je te montre la bonne personne, sans faire semblant qu’un agent a été consulté s’il n’est pas pertinent.`;
      },
      jeux: (titres, total) => `J'ai ${total} jeu${total > 1 ? "x" : ""} pour t'entraîner en t'amusant : ${titres.join(", ")}. Chacun a son Académie avec des leçons, de l'XP, des étoiles et des trophées. Choisis-en un ci-dessous ou ouvre l'écran Jeux !`,
      labs: "Les Labs sont des applications à manipuler : dans le cercle trigonométrique, tu fais tourner le point, tu observes le sinus et le cosinus, puis tu t'entraînes. Chaque notion a aussi un onglet « Application » pour jouer avec. Ouvre l'écran Labs ou pose-moi une question pour commencer !",
      progression: "Voici où tu en es. Ces chiffres sont calculés sur ton appareil : rien n'est envoyé à KermicLab. Chaque question rapporte de l'XP, chaque nouvelle notion encore plus, et revenir chaque jour fait grandir ta série !"
    },
    guide: {
      avant: (titre) => `Avant « ${titre} », voici ce qu'il vaut mieux connaître. Touche une notion pour l'ouvrir.`,
      apres: (titre) => `Après « ${titre} », tu peux continuer par là. Touche une notion pour l'ouvrir.`,
      "jeu-lie": (titre) => `Pour t'entraîner sur « ${titre} » en jouant, essaie ce jeu.`,
      enigme: (titre, duJour) => `${duJour ? "Énigme du jour" : "Énigme"}, tirée de « ${titre} » : choisis ta réponse. Tu peux vérifier dans la page citée !`,
      chasse: (titre, duJour) => `${duJour ? "Chasse aux sources du jour" : "Chasse aux sources"} ! Cette phrase vient de l'explication de « ${titre} ». Ouvre la page, retrouve-la, puis dis-moi dans quel niveau elle se cache.`,
      chasseNullePart: "Nulle part sur la page",
      "a-quoi-ca-sert": (titre) => `« ${titre} » sert dans de vrais métiers ! En voici quelques-uns, avec un geste qu'ils font au quotidien. Touche un métier pour le découvrir.`,
      expedition: (titre, n) => `Expédition vers « ${titre} » : ${n} étape${n > 1 ? "s" : ""}, des bases jusqu'au sommet. Chaque étape maîtrisée fait avancer ta carte. Bonne route !`,
      vide: {
        avant: (titre) => `« ${titre} » est un point de départ : le catalogue ne lui connaît pas de prérequis. Tu peux t'y lancer directement !`,
        apres: (titre) => `Je ne connais pas encore de notion qui prolonge « ${titre} ». Essaie une expédition ou une autre question.`,
        "jeu-lie": (titre) => `Je n'ai pas encore de jeu qui entraîne « ${titre} ». Les jeux de l'écran Jeux travaillent d'autres notions.`,
        expedition: (titre) => `Je ne peux pas tracer d'expédition vers « ${titre} ». Choisis une notion du catalogue pour en lancer une.`,
        enigme: (titre) => `Je n'ai pas encore d'énigme pour « ${titre} ».`,
        chasse: (titre) => `Je n'ai pas encore de chasse aux sources pour « ${titre} ».`,
        "a-quoi-ca-sert": (titre) => `Je n'ai pas encore relié « ${titre} » à des métiers. L'écran Métiers en présente plus de mille !`
      },
      sansNotion: "Ouvre d'abord une notion : je te montrerai ce qu'il faut savoir avant, où elle mène, et je pourrai lancer une expédition vers elle. Choisis une question ci-dessous !"
    },
    suggestionAvant: "Qu'est-ce que je dois savoir avant ?",
    suggestionApres: "Et après ?",
    suggestionJeuLie: "Un jeu sur cette notion",
    suggestionExpedition: "Lance une expédition",
    suggestionMetiers: "À quoi ça sert ?",
    positionnementPret: "Je te prépare un test de positionnement sur ce que tu as demandé. Vérifie la cible, choisis la durée, puis commence : je m'adapte à tes réponses, étape par étape. Tes résultats restent sur ton appareil.",
    positionnementChoisir: "Faisons le point ! Choisis ce que tu veux évaluer : une matière, une classe, une discipline ou un métier (ou un mélange). Je m'adapte à tes réponses, étape par étape. Tes résultats restent sur ton appareil.",
    suggestionPositionnementMetier: "Test de positionnement pour devenir infirmier",
    suggestionPositionnementMatiere: "Me positionner en maths",
    suggestionEnigme: "Une énigme",
    suggestionChasse: "Une chasse aux sources",
    suggestionAide: "Que sais-tu faire ?",
    suggestionJeux: "Quels jeux as-tu ?",
    suggestionLabs: "C'est quoi les labs ?",
    suggestionProgression: "Où j'en suis ?",
    suggestionAgentOrientation: "Qui peut m'aider à m'orienter ?",
    suggestionAgentAccessibilite: "Qui peut m'aider à mieux lire une page ?",
    suggestionAgentMetiers: "Qui peut me faire découvrir des métiers ?",
    suggestionAgentLia: "Que fait exactement Lia ?",
    supportMerci: "Merci, ton signalement a bien été transmis.",
    ideeMerci: "Merci pour ton idée ! Elle a bien été transmise à l'équipe KermicLab.",
    ideeHorsSujet: "L'IA n'a pas reconnu une idée pour améliorer KermicLab. Tu peux reformuler, ou l'envoyer telle quelle.",
    erreur: "Oups, une erreur est survenue. Réessaie dans un instant."
  },
  en: {
    maquette: (titre) => `Here is the page "${titre}". Explore the tabs in any order you like!`,
    maquetteApercu: (titre) => `Here is the gist of "${titre}". To go further, open the concept: full explanation, exercises and challenge.`,
    donneesPersonnelles: "Careful: never share your name, address, school, phone number or photo. Ask me about what you want to learn instead.",
    inapproprie: "I can't talk about that here. I'm here to help you learn: maths, science, languages… What would you like to discover?",
    tropLong: "Your message is too long. Try asking your question in a few sentences.",
    vide: "Ask me a question, for example: \"what is the sine?\"",
    tropDeDemandes: "That's a lot of questions at once! Wait a minute before trying again.",
    profilSuspendu: "The assistant is paused for now. Catalogue pages are still available. If you think this is a mistake, use “Report a problem”.",
    perimetreLlm: "I stay with KermicLab pages so my answer is verifiable. Open a concept from the catalogue: then you can use your own words to ask for another explanation, an example or a small challenge.",
    sessionLlmRequise: "First open a concept through the chat. The technical session cookie must be allowed to enforce the AI quota.",
    quotaLlm: "This session’s generation budget has been used up. Catalogue pages remain available.",
    generationEnCours: "A reply is already in progress. Wait for it to finish before trying again.",
    indisponible: "I can't answer that right now. Try a maths question, for example about sine or cosine.",
    tuteurRepli: (titre) => `I'd rather not guess: I couldn't prepare a reliable enough answer about "${titre}". Let's look at the page together. Tell me what is blocking you, or choose a follow-up to start from another angle.`,
    horsCatalogue: (titres, total = titres.length) => titres.length
      ? `I don't have a page on this topic yet. I can already explain ${total > 1 ? `${total} ideas, for example` : ""}: ${titres.join(", ")}. Pick a question below to get started!`
      : "I don't have a page on this topic yet. Come back soon, new ideas are on the way!",
    maquetteBientot: "I don't have an interactive page on this topic yet: I've added it to the list of pages to create.",
    traductionManquante: "This page isn't available in your language yet: here is the French version.",
    conversation: {
      salutation: "Hello! Good to see you. I'm Lia: we can find an idea, open a page, play or take a little more time to understand it differently. Already have something in mind, or shall I suggest a starting point?",
      aide: (total) => `I have ${total} concept${total > 1 ? "s" : ""} to explore, and you don't need to know the right keywords. Just tell me what you want to understand. I can open an interactive explanation, show what comes first, connect it to real life, suggest a game or start an expedition. When AI is enabled on a concept, you can keep going in your own words: "I'm stuck at this step", "show me another way" or "check whether I understand".`,
      remerciement: "You're welcome! That question moved us forward. Shall we look at another angle, practise a little, or pause here for today?",
      "au-revoir": "See you soon! You're taking today's understanding with you; when you return, we'll pick up at your pace.",
      encouragement: "It's normal to feel stuck sometimes: it says nothing about what you can learn. Let's make the goal smaller. Look at one step, tell me what you already understand, or ask me for a very simple example.",
      choix: "Let's choose without making it heavy. Would you rather start with a quick question, test an idea in a game, or let me suggest an approachable concept in a subject you like?",
      agents: (agents) => {
        const noms = agents.map((a) => a.nom).filter(Boolean);
        return `Of course. ${noms.length ? `You can turn to ${noms.join(", ")}. ` : ""}I'm Lia, the coordinator: Mehdi helps with jobs, Clara with guidance, the Accessibility Adviser with reading and concentration, Interdisciplinary Projects with links between subjects, and digital teachers with their disciplines. Just tell me what you need; I'll point you to the right person without claiming an irrelevant agent was consulted.`;
      },
      jeux: (titres, total) => `I have ${total} game${total > 1 ? "s" : ""} to practise while having fun: ${titres.join(", ")}. Each one has its Academy with lessons, XP, stars and trophies. Pick one below or open the Games screen!`,
      labs: "Labs are apps you can play with: in the unit circle, you turn the point, watch the sine and cosine, then practise. Every concept also has an “Application” tab to play with. Open the Labs screen or ask me a question to get started!",
      progression: "Here is where you stand. These numbers are computed on your device: nothing is sent to KermicLab. Every question earns XP, every new concept even more, and coming back each day grows your streak!"
    },
    guide: {
      avant: (titre) => `Before "${titre}", here is what is good to know. Tap a concept to open it.`,
      apres: (titre) => `After "${titre}", you can carry on this way. Tap a concept to open it.`,
      "jeu-lie": (titre) => `To practise "${titre}" while playing, try this game.`,
      enigme: (titre, duJour) => `${duJour ? "Riddle of the day" : "Riddle"}, taken from "${titre}": pick your answer. You can check it in the cited page!`,
      chasse: (titre, duJour) => `${duJour ? "Source hunt of the day" : "Source hunt"}! This sentence comes from the explanation of "${titre}". Open the page, find it, then tell me which level it hides in.`,
      chasseNullePart: "Nowhere on the page",
      "a-quoi-ca-sert": (titre) => `"${titre}" is used in real jobs! Here are a few, with something they do every day. Tap a job to discover it.`,
      expedition: (titre, n) => `Expedition to "${titre}": ${n} step${n > 1 ? "s" : ""}, from the basics to the summit. Every step you master moves your map forward. Have a good trip!`,
      vide: {
        avant: (titre) => `"${titre}" is a starting point: the catalogue lists no prerequisite for it. You can dive right in!`,
        apres: (titre) => `I don't know a concept that follows "${titre}" yet. Try an expedition or another question.`,
        "jeu-lie": (titre) => `I don't have a game that trains "${titre}" yet. The games on the Games screen train other concepts.`,
        expedition: (titre) => `I can't map an expedition to "${titre}". Pick a concept from the catalogue to start one.`,
        enigme: (titre) => `I don't have a riddle for "${titre}" yet.`,
        chasse: (titre) => `I don't have a source hunt for "${titre}" yet.`,
        "a-quoi-ca-sert": (titre) => `I haven't linked "${titre}" to jobs yet. The Careers screen shows more than a thousand!`
      },
      sansNotion: "Open a concept first: I'll show you what to know before, where it leads, and I can start an expedition to it. Pick a question below!"
    },
    suggestionAvant: "What should I know first?",
    suggestionApres: "What next?",
    suggestionJeuLie: "A game about this",
    suggestionExpedition: "Start an expedition",
    suggestionMetiers: "What is it for?",
    positionnementPret: "I'm preparing a placement test on what you asked for. Check the target, pick the length, then start: I adapt to your answers, step by step. Your results stay on your device.",
    positionnementChoisir: "Let's take stock! Choose what to assess: a subject, a grade, a discipline or a job (or a mix). I adapt to your answers, step by step. Your results stay on your device.",
    suggestionPositionnementMetier: "Placement test in physics",
    suggestionPositionnementMatiere: "Test my level in maths",
    suggestionEnigme: "A riddle",
    suggestionChasse: "A source hunt",
    suggestionAide: "What can you do?",
    suggestionJeux: "What games do you have?",
    suggestionLabs: "What are the labs?",
    suggestionProgression: "How am I doing?",
    suggestionAgentOrientation: "Who can help me choose a path?",
    suggestionAgentAccessibilite: "Who can help me read a page more easily?",
    suggestionAgentMetiers: "Who can help me discover jobs?",
    suggestionAgentLia: "What exactly does Lia do?",
    supportMerci: "Thank you, your report has been sent.",
    ideeMerci: "Thanks for your idea! It has been sent to the KermicLab team.",
    ideeHorsSujet: "The AI didn't recognise an idea to improve KermicLab. You can rephrase it, or send it as is.",
    erreur: "Oops, something went wrong. Please try again in a moment."
  }
};

export const LANGUES = Object.keys(MESSAGES);

export function messages(langue) {
  return MESSAGES[langue] ?? MESSAGES.fr;
}
