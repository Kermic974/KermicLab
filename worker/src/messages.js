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
    perimetreLlm: "Je réponds uniquement à partir des pages KermicLab. Ouvre une notion du catalogue, puis choisis « Explique plus simplement », « Donne-moi un exemple » ou « Propose un petit défi ».",
    sessionLlmRequise: "Ouvre d'abord une notion depuis le chat. Le cookie technique de session doit être autorisé pour appliquer le quota IA.",
    quotaLlm: "La limite de tokens générés pour cette session est atteinte, ou une réponse est encore en cours. Les pages du catalogue restent accessibles.",
    indisponible: "Je ne peux pas répondre à cette question pour le moment. Essaie une question sur une notion de maths, par exemple le sinus ou le cosinus.",
    tuteurRepli: (titre) => `Je n'ai pas pu préparer une réponse fiable, appuyée sur la page. Reprends « ${titre} » avec ces repères, ou choisis une autre relance.`,
    horsCatalogue: (titres, total = titres.length) => titres.length
      ? `Je n'ai pas encore de page sur ce sujet. Je sais déjà t'expliquer ${total > 1 ? `${total} notions, par exemple ` : ""}: ${titres.join(", ")}. Choisis une question ci-dessous pour commencer !`
      : "Je n'ai pas encore de page sur ce sujet. Reviens bientôt, de nouvelles notions arrivent !",
    maquetteBientot: "Je n'ai pas encore de page interactive sur ce sujet : je l'ai ajouté à la liste des pages à créer.",
    traductionManquante: "Cette page n'existe pas encore dans ta langue : voici la version française.",
    conversation: {
      salutation: "Bonjour ! Je suis Lia, et je t'accompagne pour explorer KermicLab. Écris ce que tu veux comprendre (maths, sciences, histoire, jeux…) : je t'ouvre une page interactive et je te montre d'où vient la notion et où elle mène. Choisis une idée ci-dessous ou pose ta propre question !",
      aide: (total) => `Je connais ${total} notion${total > 1 ? "s" : ""}. Écris simplement ce que tu veux comprendre, par exemple « c'est quoi le sinus ? » : je t'ouvre une page avec une explication, un jeu et une mise en situation. Sur une notion ouverte, demande-moi « Qu'est-ce que je dois savoir avant ? », « Et après ? », « À quoi ça sert ? » ou « Lance une expédition ». Pour jouer, demande « Une énigme » ou « Une chasse aux sources ». Si l'IA est activée dans ton profil, tu peux aussi me demander « Explique plus simplement », « Donne-moi un exemple » ou « Propose un petit défi ». Je peux enfin te parler des jeux, des labs et de ta progression.`,
      remerciement: "Avec plaisir ! On continue avec une autre notion ?",
      "au-revoir": "À bientôt ! Reviens quand tu veux pour garder ta série.",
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
    perimetreLlm: "I only answer using KermicLab pages. Open a concept from the catalogue, then choose “Explain more simply”, “Give me an example” or “Suggest a small challenge”.",
    sessionLlmRequise: "First open a concept through the chat. The technical session cookie must be allowed to enforce the AI quota.",
    quotaLlm: "This session's limit of generated tokens has been reached, or a reply is still in progress. Catalogue pages remain available.",
    indisponible: "I can't answer that right now. Try a maths question, for example about sine or cosine.",
    tuteurRepli: (titre) => `I couldn't prepare a reliable answer backed by the page. Go back to "${titre}" with these landmarks, or pick another follow-up.`,
    horsCatalogue: (titres, total = titres.length) => titres.length
      ? `I don't have a page on this topic yet. I can already explain ${total > 1 ? `${total} ideas, for example` : ""}: ${titres.join(", ")}. Pick a question below to get started!`
      : "I don't have a page on this topic yet. Come back soon, new ideas are on the way!",
    maquetteBientot: "I don't have an interactive page on this topic yet: I've added it to the list of pages to create.",
    traductionManquante: "This page isn't available in your language yet: here is the French version.",
    conversation: {
      salutation: "Hello! I'm Lia, and I'll guide you around KermicLab. Tell me what you want to understand (maths, science, history, games…): I'll open an interactive page and show you where the concept comes from and where it leads. Pick an idea below or ask your own question!",
      aide: (total) => `I know ${total} concept${total > 1 ? "s" : ""}. Just write what you want to understand, for example "what is the sine?": I'll open a page with an explanation, a game and a real-life situation. On an open concept, ask me "What should I know first?", "What next?", "What is it for?" or "Start an expedition". To play, ask for "A riddle" or "A source hunt". If AI is enabled in your profile, you can also ask me to "Explain more simply", "Give me an example" or "Suggest a small challenge". I can also tell you about games, labs and your progress.`,
      remerciement: "You're welcome! Shall we carry on with another concept?",
      "au-revoir": "See you soon! Come back whenever you like to keep your streak going.",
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
