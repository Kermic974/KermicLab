// lab-fournaise.js
(function () {
  'use strict';

  const FD = window.FournaiseData;
  const URL_DONNEES_DEFAUT = './donnees-fournaise-normalisees.json';

  const MOIS_COURTS = [
    'Janv.',
    'Févr.',
    'Mars',
    'Avr.',
    'Mai',
    'Juin',
    'Juil.',
    'Août',
    'Sept.',
    'Oct.',
    'Nov.',
    'Déc.'
  ];

  const DUEL_DEFAUT_A = 'Stoebe passerinoides';
  const DUEL_DEFAUT_B = 'Zosterops borbonicus';
  const LIMITE_PORTRAITS = 12;
  const LIMITE_PALMARES = 25;

  const etat = {
    data: null,
    modeCarte: 'occurrences',
    celluleSelectionnee: null
  };

  /**
   * Raccourci vers document.getElementById.
   * @param {string} id
   * @returns {HTMLElement|null}
   */
  function el(id) {
    return document.getElementById(id);
  }

  /**
   * Résout l'URL relative du jeu de données pour une ouverture Web directe (sans dépendance privée).
   * @returns {string}
   */
  function resoudreUrlDonnees() {
    const racine = document.documentElement;
    const attr = racine ? racine.getAttribute('data-donnees-url') : '';
    if (typeof attr === 'string' && attr.trim() !== '') {
      return attr.trim();
    }
    return URL_DONNEES_DEFAUT;
  }

  /**
   * Met à jour le lien d'accès Web direct avec l'URL publique courante si servie en HTTP(S).
   */
  function initialiserLienDirect() {
    const lienEl = el('lien-entree-directe');
    if (!lienEl || typeof window.location !== 'object') {
      return;
    }
    if (/^https?:$/i.test(window.location.protocol)) {
      lienEl.href = window.location.pathname + window.location.search;
    }
  }

  /**
   * Formate un pourcentage avec virgule décimale française (ex. 35,2 %).
   * @param {number} pct
   * @returns {string}
   */
  function formaterPct(pct) {
    if (typeof pct !== 'number' || !Number.isFinite(pct)) {
      return '—';
    }
    const arrondi = Math.round(pct * 10) / 10;
    return String(arrondi).replace('.', ',') + ' %';
  }

  /**
   * Formate une coordonnée géographique à 2 décimales avec virgule française.
   * @param {number} coord
   * @returns {string}
   */
  function formaterCoord(coord) {
    if (typeof coord !== 'number' || !Number.isFinite(coord)) {
      return '—';
    }
    return coord.toFixed(2).replace('.', ',') + '°';
  }

  /**
   * Construit une clé canonique "lat,lon" à 2 décimales pour identifier une cellule de grille.
   * @param {number} lat
   * @param {number} lon
   * @returns {string}
   */
  function cleCellule(lat, lon) {
    const latArr = (Math.round(lat * 100) / 100).toFixed(2);
    const lonArr = (Math.round(lon * 100) / 100).toFixed(2);
    return latArr + ',' + lonArr;
  }

  /**
   * Décode une clé "lat,lon" issue du sélecteur clavier en couple { lat, lon }.
   * @param {string} cle
   * @returns {{ lat: number, lon: number }|null}
   */
  function decoderCleCellule(cle) {
    if (typeof cle !== 'string' || cle.indexOf(',') === -1) {
      return null;
    }
    const morceaux = cle.split(',');
    if (morceaux.length !== 2) {
      return null;
    }
    const lat = Number(morceaux[0]);
    const lon = Number(morceaux[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return null;
    }
    return {
      lat: Math.round(lat * 100) / 100,
      lon: Math.round(lon * 100) / 100
    };
  }

  /**
   * Construit une barre horizontale (.bar-row) sans injection HTML non échappée.
   * @param {string} label
   * @param {number} largeurPct
   * @param {string} texteValeur
   * @param {boolean} [secondaire=false]
   * @returns {HTMLDivElement}
   */
  function creerBarre(label, largeurPct, texteValeur, secondaire) {
    const ligne = document.createElement('div');
    ligne.className = 'bar-row';

    const elLabel = document.createElement('span');
    elLabel.className = 'bar-label';
    elLabel.textContent = String(label);
    elLabel.title = String(label);

    const piste = document.createElement('div');
    piste.className = 'bar-track';

    const remplissage = document.createElement('div');
    remplissage.className = secondaire ? 'bar-fill secondaire' : 'bar-fill';
    const largeurBornee =
      typeof largeurPct === 'number' && Number.isFinite(largeurPct)
        ? Math.max(0, Math.min(100, largeurPct))
        : 0;
    remplissage.style.width = largeurBornee.toFixed(1) + '%';

    piste.appendChild(remplissage);

    const elValeur = document.createElement('span');
    elValeur.className = 'bar-value';
    elValeur.textContent = String(texteValeur);

    ligne.appendChild(elLabel);
    ligne.appendChild(piste);
    ligne.appendChild(elValeur);

    return ligne;
  }

  /**
   * Convertit une couleur CSS hexadécimale (#rgb ou #rrggbb) ou rgb() en triplet { r, g, b }.
   * @param {string} valeurCss
   * @param {{ r: number, g: number, b: number }} repli
   * @returns {{ r: number, g: number, b: number }}
   */
  function parserCouleurCss(valeurCss, repli) {
    if (typeof valeurCss !== 'string') {
      return repli;
    }
    const propre = valeurCss.trim();
    const hex6 = propre.match(/^#([0-9a-f]{6})$/i);
    if (hex6) {
      const n = parseInt(hex6[1], 16);
      return {
        r: (n >> 16) & 255,
        g: (n >> 8) & 255,
        b: n & 255
      };
    }
    const hex3 = propre.match(/^#([0-9a-f]{3})$/i);
    if (hex3) {
      return {
        r: parseInt(hex3[1][0] + hex3[1][0], 16),
        g: parseInt(hex3[1][1] + hex3[1][1], 16),
        b: parseInt(hex3[1][2] + hex3[1][2], 16)
      };
    }
    const rgb = propre.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (rgb) {
      return {
        r: Number(rgb[1]),
        g: Number(rgb[2]),
        b: Number(rgb[3])
      };
    }
    return repli;
  }

  /**
   * Lit une variable CSS sur :root et la convertit en { r, g, b }.
   * @param {string} nomVar
   * @param {{ r: number, g: number, b: number }} repli
   * @returns {{ r: number, g: number, b: number }}
   */
  function lireVariableCouleur(nomVar, repli) {
    if (typeof window.getComputedStyle !== 'function') {
      return repli;
    }
    const valeur = window.getComputedStyle(document.documentElement).getPropertyValue(nomVar);
    return parserCouleurCss(valeur, repli);
  }

  /**
   * Interpole linéairement entre deux couleurs { r, g, b } selon t dans [0, 1].
   * @param {{ r: number, g: number, b: number }} debut
   * @param {{ r: number, g: number, b: number }} fin
   * @param {number} t
   * @returns {string}
   */
  function interpolerCouleur(debut, fin, t) {
    const ratio = Math.max(0, Math.min(1, t));
    const r = Math.round(debut.r + (fin.r - debut.r) * ratio);
    const g = Math.round(debut.g + (fin.g - debut.g) * ratio);
    const b = Math.round(debut.b + (fin.b - debut.b) * ratio);
    return 'rgb(' + r + ', ' + g + ', ' + b + ')';
  }

  /**
   * Crée le badge visuel signalant un nom vernaculaire à confirmer.
   * @returns {HTMLSpanElement}
   */
  function creerMentionVerifiee() {
    const badge = document.createElement('span');
    badge.className = 'mention-verifier';
    badge.textContent = 'à vérifier';
    return badge;
  }

  /**
   * Construit un fragment DOM affichant le nom commun suivi de la mention « à vérifier » si nécessaire.
   * @param {Object} entree
   * @returns {DocumentFragment}
   */
  function nomCommunAvecMention(entree) {
    const frag = document.createDocumentFragment();
    const nomCommun =
      entree && typeof entree.nom_commun === 'string' ? entree.nom_commun.trim() : '';

    if (!nomCommun) {
      frag.appendChild(document.createTextNode('Nom commun non renseigné'));
      return frag;
    }

    frag.appendChild(document.createTextNode(nomCommun));
    if (entree.nom_commun_incertain === true) {
      frag.appendChild(document.createTextNode(' '));
      frag.appendChild(creerMentionVerifiee());
    }
    return frag;
  }

  /**
   * Charge et valide le fichier JSON normalisé via une requête Web ordinaire, puis hydrate toute la page.
   * @returns {Promise<void>}
   */
  async function chargerDonnees() {
    const statutEl = el('statut-chargement');
    const erreurEl = el('erreur-chargement');
    const messageEl = el('message-erreur');

    if (statutEl) {
      statutEl.hidden = false;
    }
    if (erreurEl) {
      erreurEl.hidden = true;
    }
    if (messageEl) {
      messageEl.textContent = '';
    }

    try {
      if (!FD || typeof FD.chargerDepuisURL !== 'function') {
        throw new Error("Le module FournaiseData (fournaise-data.js) n'est pas chargé.");
      }

      const data =
        window.FOURNAISE_DATA_INLINE && typeof FD.chargerDepuisObjet === 'function'
          ? FD.chargerDepuisObjet(window.FOURNAISE_DATA_INLINE)
          : await FD.chargerDepuisURL(resoudreUrlDonnees());

      etat.data = data;

      if (statutEl) {
        statutEl.hidden = true;
      }
      if (erreurEl) {
        erreurEl.hidden = true;
      }

      remplirResume();
      remplirCitation();
      remplirLimites();
      remplirSyntheseOiseaux();
      remplirSelectCellules();
      dessinerCarte();
      remplirLegende();
      remplirGraphiques();

      remplirSelectEspeces();
      const selectEspEl = el('select-espece');
      afficherPortrait(selectEspEl ? selectEspEl.value : '');
      remplirSelectsDuel();
      afficherDuel();
      remplirTop25();
    } catch (err) {
      if (statutEl) {
        statutEl.hidden = true;
      }
      if (messageEl) {
        messageEl.textContent =
          err && err.message ? err.message : 'Impossible de charger les données GBIF.';
      }
      if (erreurEl) {
        erreurEl.hidden = false;
      }
    }
  }

  /**
   * Branche le bouton Réessayer en cas d'échec de chargement.
   */
  function brancherChargement() {
    const btnReessayer = el('btn-reessayer');
    if (btnReessayer) {
      btnReessayer.addEventListener('click', function () {
        chargerDonnees();
      });
    }
  }

  /**
   * Remplit le bandeau #resume-chiffres avec les indicateurs calculés par FournaiseData.
   */
  function remplirResume() {
    const cible = el('resume-chiffres');
    const data = etat.data;
    if (!cible || !data) {
      return;
    }

    const comp = FD.completude(data);
    const totalOcc =
      typeof data.total === 'number' && Number.isFinite(data.total)
        ? data.total
        : comp.occurrences_totales;

    const nbEspeces =
      typeof data.especes_distinctes === 'number' && Number.isFinite(data.especes_distinctes)
        ? data.especes_distinctes
        : data.meta && typeof data.meta.especes_distinctes === 'number'
          ? data.meta.especes_distinctes
          : null;

    const nbCellules = FD.cellulesCarte(data, 'occurrences').length;
    const annees = FD.seriesGlobales(data).parAnnee;

    const segments = [FD.formaterNombre(totalOcc) + ' occurrences'];
    if (nbEspeces !== null) {
      segments.push(FD.formaterNombre(nbEspeces) + ' espèces distinctes');
    }
    segments.push(FD.formaterNombre(nbCellules) + ' cellules actives (0,01°)');

    if (annees.length > 0) {
      const anneeDebut = annees[0].annee;
      const anneeFin = annees[annees.length - 1].annee;
      segments.push('Période : ' + anneeDebut + '–' + anneeFin);
    }

    cible.textContent = segments.join(' · ');
  }

  /**
   * Remplit le pied de page avec la citation officielle GBIF, le lien DOI et la clé de téléchargement.
   */
  function remplirCitation() {
    const data = etat.data;
    if (!data) {
      return;
    }

    const cit = FD.citationGBIF(data);
    const citationEl = el('citation-gbif');
    const lienDoiEl = el('lien-doi');
    const cleEl = el('cle-telechargement');

    if (citationEl) {
      citationEl.textContent = cit.texte ? 'Source obligatoire : ' + cit.texte : '';
    }

    if (lienDoiEl) {
      if (cit.url && cit.doi) {
        lienDoiEl.href = cit.url;
        lienDoiEl.textContent = 'DOI : ' + cit.doi;
        lienDoiEl.hidden = false;
      } else if (cit.url) {
        lienDoiEl.href = cit.url;
        lienDoiEl.textContent = cit.url;
        lienDoiEl.hidden = false;
      } else {
        lienDoiEl.removeAttribute('href');
        lienDoiEl.textContent = '';
        lienDoiEl.hidden = true;
      }
    }

    if (cleEl) {
      if (cit.downloadKey) {
        cleEl.textContent = 'Téléchargement GBIF : ' + cit.downloadKey;
        cleEl.hidden = false;
      } else {
        cleEl.textContent = '';
        cleEl.hidden = true;
      }
    }
  }

  /**
   * Injecte les compteurs exacts d'altitudes manquantes (global et avifaune) dans l'encadré des limites.
   */
  function remplirLimites() {
    const data = etat.data;
    if (!data) {
      return;
    }

    const cibleGlobal = el('limite-sans-altitude');
    if (cibleGlobal) {
      const comp = FD.completude(data);
      cibleGlobal.textContent =
        formaterPct(comp.pct_sans_altitude) +
        ' des occurrences (' +
        FD.formaterNombre(comp.sans_altitude) +
        ' sur ' +
        FD.formaterNombre(comp.occurrences_totales) +
        ") n'ont pas d'altitude renseignée";
    }

    const cibleOiseaux = el('limite-oiseaux-altitude');
    if (cibleOiseaux && typeof FD.syntheseOiseaux === 'function') {
      const syn = FD.syntheseOiseaux(data);
      if (syn.totalOccurrences > 0) {
        cibleOiseaux.textContent =
          'seuls ' +
          FD.formaterNombre(syn.avecAltitude) +
          ' relevés sur ' +
          FD.formaterNombre(syn.totalOccurrences) +
          ', soit ' +
          syn.pctAvecAltitudeEntier +
          " %, renseignent l'altitude chez les quatre oiseaux principaux";
      }
    }
  }

  /**
   * Retourne un nom vernaculaire clair pour la conclusion ornithologique (en conservant tarier / tec-tec).
   * @param {Object} oiseau
   * @returns {string}
   */
  function libelleOiseauConclusion(oiseau) {
    if (!oiseau || typeof oiseau.nom !== 'string') {
      return 'oiseau';
    }
    if (oiseau.nom === 'Saxicola tectes') {
      return 'tarier de La Réunion / tec-tec';
    }
    if (oiseau.nom === 'Foudia madagascariensis') {
      return 'foudi rouge';
    }
    if (oiseau.nom === 'Pycnonotus jocosus') {
      return 'bulbul orphée';
    }
    if (oiseau.nom === 'Zosterops borbonicus') {
      return 'oiseau-lunettes gris';
    }
    return oiseau.nom_commun || oiseau.nom;
  }

  /**
   * Ajoute dans un conteneur DOM la mention chiffrée d'un oiseau avec sa fraction sous 500 m.
   * @param {HTMLElement|DocumentFragment} parent
   * @param {Object} oiseau
   * @param {boolean} preciserSous500
   */
  function ajouterFractionOiseau(parent, oiseau, preciserSous500) {
    const fortNom = document.createElement('strong');
    fortNom.textContent = libelleOiseauConclusion(oiseau);
    parent.appendChild(fortNom);

    parent.appendChild(document.createTextNode(' ('));
    const emSci = document.createElement('em');
    emSci.textContent = oiseau.nom;
    parent.appendChild(emSci);
    parent.appendChild(document.createTextNode(', '));

    const fortFrac = document.createElement('strong');
    fortFrac.textContent =
      FD.formaterNombre(oiseau.sous500) + ' / ' + FD.formaterNombre(oiseau.avecAltitude);
    parent.appendChild(fortFrac);

    parent.appendChild(
      document.createTextNode(
        (preciserSous500 ? ' sous 500 m' : ' relevés avec altitude') + ', soit '
      )
    );

    const fortPct = document.createElement('strong');
    fortPct.textContent = oiseau.pctSous500Entier + ' %';
    parent.appendChild(fortPct);
    parent.appendChild(document.createTextNode(')'));
  }

  /**
   * Construit dynamiquement la conclusion n° 2 sur les oiseaux à partir des compteurs vérifiés de FournaiseData.
   */
  function remplirSyntheseOiseaux() {
    const cible = el('conclusion-oiseaux');
    const data = etat.data;
    if (!cible || !data || typeof FD.syntheseOiseaux !== 'function') {
      return;
    }

    const syn = FD.syntheseOiseaux(data);
    if (!syn || syn.parEspece.length === 0) {
      return;
    }

    const majoriteSous500 = [];
    const majoriteAuDessus500 = [];

    for (let i = 0; i < syn.parEspece.length; i += 1) {
      const esp = syn.parEspece[i];
      if (esp.avecAltitude > 0 && esp.sous500 * 2 > esp.avecAltitude) {
        majoriteSous500.push(esp);
      } else {
        majoriteAuDessus500.push(esp);
      }
    }

    majoriteSous500.sort(function (a, b) {
      return b.pctSous500 - a.pctSous500;
    });
    majoriteAuDessus500.sort(function (a, b) {
      return b.pctSous500 - a.pctSous500;
    });

    const frag = document.createDocumentFragment();

    const titre = document.createElement('strong');
    titre.textContent =
      "L'altitude observée des oiseaux dépend de chaque espèce et souffre d'un fort manque de saisies (" +
      syn.pctAvecAltitudeEntier +
      ' % de relevés avec altitude) :';
    frag.appendChild(titre);

    frag.appendChild(
      document.createTextNode(' sur les ' + syn.parEspece.length + ' oiseaux détaillés du top 12, seuls ')
    );
    const fortCompl = document.createElement('strong');
    fortCompl.textContent =
      FD.formaterNombre(syn.avecAltitude) +
      ' relevés sur ' +
      FD.formaterNombre(syn.totalOccurrences) +
      ' (' +
      syn.pctAvecAltitudeEntier +
      ' %)';
    frag.appendChild(fortCompl);
    frag.appendChild(document.createTextNode(" renseignent l'altitude. "));

    if (majoriteSous500.length > 0) {
      frag.appendChild(
        document.createTextNode(
          'Parmi ces relevés documentés, seuls les oiseaux introduits suivants se situent majoritairement sous 500 m (tranches 0 et 250 m) : '
        )
      );
      for (let i = 0; i < majoriteSous500.length; i += 1) {
        if (i > 0) {
          frag.appendChild(
            document.createTextNode(i === majoriteSous500.length - 1 ? ' et le ' : ', le ')
          );
        } else {
          frag.appendChild(document.createTextNode('le '));
        }
        ajouterFractionOiseau(frag, majoriteSous500[i], false);
      }
      frag.appendChild(document.createTextNode('. '));
    }

    if (majoriteAuDessus500.length > 0) {
      frag.appendChild(
        document.createTextNode(
          "À l'inverse, les espèces endémiques suivantes sont majoritairement relevées à partir de 500 m et jusqu'aux hauts : "
        )
      );
      for (let i = 0; i < majoriteAuDessus500.length; i += 1) {
        const esp = majoriteAuDessus500[i];
        const article = /^[aeiouyéèê]/i.test(libelleOiseauConclusion(esp)) ? "l'" : 'le ';
        if (i > 0) {
          frag.appendChild(
            document.createTextNode(
              (i === majoriteAuDessus500.length - 1 ? ' et ' : ', ') + article
            )
          );
        } else {
          frag.appendChild(document.createTextNode(article));
        }
        ajouterFractionOiseau(frag, esp, true);
      }
      frag.appendChild(document.createTextNode('. '));
    }

    frag.appendChild(document.createTextNode('Sur le plan saisonnier, '));
    const fortSaison = document.createElement('strong');
    fortSaison.textContent =
      'octobre et novembre concentrent ' +
      FD.formaterNombre(syn.octNov) +
      ' relevés sur ' +
      FD.formaterNombre(syn.avecMois) +
      ' avec mois renseigné (' +
      syn.pctOctNovEntier +
      ' %)';
    frag.appendChild(fortSaison);
    frag.appendChild(document.createTextNode(', lors des comptages de printemps austral.'));

    cible.textContent = '';
    cible.appendChild(frag);
  }

  /**
   * Branche les 3 groupes de boutons radio du Temps 1 pour afficher le retour méthodologique.
   */
  function brancherHypotheses() {
    const correspondances = [
      { nom: 'q-altitude', feedbackId: 'feedback-altitude' },
      { nom: 'q-saisons', feedbackId: 'feedback-saisons' },
      { nom: 'q-richesse', feedbackId: 'feedback-richesse' }
    ];

    for (let i = 0; i < correspondances.length; i += 1) {
      const item = correspondances[i];
      const radios = document.querySelectorAll('input[name="' + item.nom + '"]');
      const feedbackEl = el(item.feedbackId);
      if (!feedbackEl) {
        continue;
      }
      for (let r = 0; r < radios.length; r += 1) {
        radios[r].addEventListener('change', function () {
          feedbackEl.hidden = false;
        });
      }
    }
  }

  /**
   * Calcule la géométrie et les bornes de la grille 0,01° depuis data.meta.emprise avec repli sur les cellules.
   * @param {HTMLCanvasElement} canvas
   * @param {Array<Object>} cellules
   * @returns {Object|null}
   */
  function calculerGeometrieCarte(canvas, cellules) {
    const data = etat.data;
    if (!data) {
      return null;
    }

    const emprise = data.meta && data.meta.emprise ? data.meta.emprise : {};
    const pas =
      typeof emprise.pas_deg === 'number' && emprise.pas_deg > 0 ? emprise.pas_deg : 0.01;

    let latMin = typeof emprise.lat_min === 'number' ? emprise.lat_min : null;
    let latMax = typeof emprise.lat_max === 'number' ? emprise.lat_max : null;
    let lonMin = typeof emprise.lon_min === 'number' ? emprise.lon_min : null;
    let lonMax = typeof emprise.lon_max === 'number' ? emprise.lon_max : null;

    if (latMin === null || latMax === null || lonMin === null || lonMax === null) {
      if (cellules.length === 0) {
        return null;
      }
      latMin = Infinity;
      latMax = -Infinity;
      lonMin = Infinity;
      lonMax = -Infinity;
      for (let i = 0; i < cellules.length; i += 1) {
        if (cellules[i].lat < latMin) latMin = cellules[i].lat;
        if (cellules[i].lat > latMax) latMax = cellules[i].lat;
        if (cellules[i].lon < lonMin) lonMin = cellules[i].lon;
        if (cellules[i].lon > lonMax) lonMax = cellules[i].lon;
      }
    }

    const lignesCalculees = Math.round((latMax - latMin) / pas) + 1;
    const colonnesCalculees = Math.round((lonMax - lonMin) / pas) + 1;

    const lignes = Math.max(
      lignesCalculees,
      typeof emprise.lignes === 'number' && emprise.lignes > 0 ? Math.round(emprise.lignes) : 0
    );
    const colonnes = Math.max(
      colonnesCalculees,
      typeof emprise.colonnes === 'number' && emprise.colonnes > 0
        ? Math.round(emprise.colonnes)
        : 0
    );

    const margeG = 62;
    const margeD = 20;
    const margeH = 34;
    const margeB = 42;

    const largeurGrille = canvas.width - margeG - margeD;
    const hauteurGrille = canvas.height - margeH - margeB;

    return {
      pas: pas,
      latMin: latMin,
      latMax: latMax,
      lonMin: lonMin,
      lonMax: lonMax,
      lignes: lignes,
      colonnes: colonnes,
      margeG: margeG,
      margeH: margeH,
      largeurGrille: largeurGrille,
      hauteurGrille: hauteurGrille,
      largeurCel: largeurGrille / colonnes,
      hauteurCel: hauteurGrille / lignes
    };
  }

  /**
   * Normalise la liste des repères géographiques depuis data.reperes (tableau ou objet).
   * @param {Object} data
   * @returns {Array<{ libelle: string, lat: number, lon: number }>}
   */
  function extraireReperes(data) {
    if (!data || !data.reperes) {
      return [];
    }

    const entrees = Array.isArray(data.reperes)
      ? data.reperes.map(function (item, idx) {
          return { cle: String(idx), valeur: item };
        })
      : Object.keys(data.reperes).map(function (cle) {
          return { cle: cle, valeur: data.reperes[cle] };
        });

    const resultat = [];
    for (let i = 0; i < entrees.length; i += 1) {
      const r = entrees[i].valeur;
      if (!r || typeof r !== 'object') {
        continue;
      }

      const lat =
        typeof r.lat === 'number'
          ? r.lat
          : Array.isArray(r.cellule) && typeof r.cellule[0] === 'number'
            ? r.cellule[0]
            : Array.isArray(r.coordonnees) && typeof r.coordonnees[0] === 'number'
              ? r.coordonnees[0]
              : null;

      const lon =
        typeof r.lon === 'number'
          ? r.lon
          : Array.isArray(r.cellule) && typeof r.cellule[1] === 'number'
            ? r.cellule[1]
            : Array.isArray(r.coordonnees) && typeof r.coordonnees[1] === 'number'
              ? r.coordonnees[1]
              : null;

      if (lat === null || lon === null || !Number.isFinite(lat) || !Number.isFinite(lon)) {
        continue;
      }

      const brut = String(r.nom || r.libelle || r.label || entrees[i].cle);
      let libelle = brut;
      if (/dolomieu/i.test(brut)) {
        libelle = 'Dolomieu';
      } else if (/bellecombe/i.test(brut)) {
        libelle = 'Pas de Bellecombe';
      } else if (/plaine[_\s-]*des[_\s-]*sables/i.test(brut)) {
        libelle = 'Plaine des Sables';
      } else if (/saint[_\s-]*philippe/i.test(brut)) {
        libelle = 'Saint-Philippe';
      }

      resultat.push({
        libelle: libelle,
        lat: Math.round(lat * 100) / 100,
        lon: Math.round(lon * 100) / 100
      });
    }
    return resultat;
  }

  /**
   * Peuple le sélecteur #select-cellule (alternative clavier/mobile au tap sur le canvas).
   */
  function remplirSelectCellules() {
    const selectEl = el('select-cellule');
    const data = etat.data;
    if (!selectEl || !data) {
      return;
    }

    const estRichesse = etat.modeCarte === 'richesse';
    const reperes = extraireReperes(data);
    const cellules = FD.cellulesCarte(data, etat.modeCarte).slice();

    cellules.sort(function (a, b) {
      if (b.valeur !== a.valeur) {
        return b.valeur - a.valeur;
      }
      if (b.n !== a.n) {
        return b.n - a.n;
      }
      return a.lat - b.lat;
    });

    const clesReperes = {};
    selectEl.textContent = '';

    const optVide = document.createElement('option');
    optVide.value = '';
    optVide.textContent = '— Choisir une maille ou un repère —';
    selectEl.appendChild(optVide);

    if (reperes.length > 0) {
      const groupeReperes = document.createElement('optgroup');
      groupeReperes.label = 'Repères du massif';
      for (let i = 0; i < reperes.length; i += 1) {
        const rep = reperes[i];
        const cle = cleCellule(rep.lat, rep.lon);
        clesReperes[cle] = rep.libelle;
        const cel = FD.celluleA(data, rep.lat, rep.lon);
        const opt = document.createElement('option');
        opt.value = cle;
        const resumeCel = cel
          ? FD.formaterNombre(cel.n) + ' occ. · ' + FD.formaterNombre(cel.richesse) + ' esp.'
          : 'aucune donnée';
        opt.textContent =
          rep.libelle +
          ' [' +
          formaterCoord(rep.lat) +
          ' ; ' +
          formaterCoord(rep.lon) +
          '] — ' +
          resumeCel;
        groupeReperes.appendChild(opt);
      }
      selectEl.appendChild(groupeReperes);
    }

    const groupeActives = document.createElement('optgroup');
    groupeActives.label = estRichesse
      ? 'Autres mailles actives (triées par espèces distinctes)'
      : 'Autres mailles actives (triées par occurrences)';

    for (let i = 0; i < cellules.length; i += 1) {
      const cel = cellules[i];
      const cle = cleCellule(cel.lat, cel.lon);
      if (clesReperes[cle]) {
        continue;
      }
      const opt = document.createElement('option');
      opt.value = cle;
      opt.textContent =
        '[' +
        formaterCoord(cel.lat) +
        ' ; ' +
        formaterCoord(cel.lon) +
        '] — ' +
        (estRichesse
          ? FD.formaterNombre(cel.richesse) +
            ' esp. (' +
            FD.formaterNombre(cel.n) +
            ' occ.)'
          : FD.formaterNombre(cel.n) +
            ' occ. (' +
            FD.formaterNombre(cel.richesse) +
            ' esp.)');
      groupeActives.appendChild(opt);
    }

    selectEl.appendChild(groupeActives);

    if (etat.celluleSelectionnee) {
      const cleCourante = cleCellule(
        etat.celluleSelectionnee.lat,
        etat.celluleSelectionnee.lon
      );
      selectEl.value = cleCourante;
      if (selectEl.value !== cleCourante) {
        selectEl.value = '';
      }
    } else {
      selectEl.value = '';
    }
  }

  /**
   * Dessine la grille 0,01°, la cellule sélectionnée et les 4 repères sur le canvas #carte.
   */
  function dessinerCarte() {
    const canvas = el('carte');
    const data = etat.data;
    if (!canvas || !data || typeof canvas.getContext !== 'function') {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const cellules = FD.cellulesCarte(data, etat.modeCarte);
    const geo = calculerGeometrieCarte(canvas, cellules);

    ctx.fillStyle = '#181c22';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!geo) {
      return;
    }

    const estRichesse = etat.modeCarte === 'richesse';
    const couleurClaire = estRichesse
      ? lireVariableCouleur('--secondary-soft', { r: 230, g: 243, b: 237 })
      : lireVariableCouleur('--accent-soft', { r: 251, g: 234, b: 229 });
    const couleurFoncee = estRichesse
      ? lireVariableCouleur('--secondary', { r: 27, g: 99, b: 70 })
      : lireVariableCouleur('--accent', { r: 179, g: 54, b: 25 });

    // Fond des mailles vides de l'emprise
    for (let ligne = 0; ligne < geo.lignes; ligne += 1) {
      for (let col = 0; col < geo.colonnes; col += 1) {
        const x = geo.margeG + col * geo.largeurCel;
        const y = geo.margeH + ligne * geo.hauteurCel;
        ctx.fillStyle = '#21262f';
        ctx.fillRect(x + 0.5, y + 0.5, geo.largeurCel - 1, geo.hauteurCel - 1);
      }
    }

    // Cellules actives colorées selon l'intensité (échelle racine carrée fournie par FournaiseData)
    for (let i = 0; i < cellules.length; i += 1) {
      const cel = cellules[i];
      const ligne = Math.round((geo.latMax - cel.lat) / geo.pas);
      const col = Math.round((cel.lon - geo.lonMin) / geo.pas);
      if (ligne < 0 || ligne >= geo.lignes || col < 0 || col >= geo.colonnes) {
        continue;
      }
      const x = geo.margeG + col * geo.largeurCel;
      const y = geo.margeH + ligne * geo.hauteurCel;
      ctx.fillStyle = interpolerCouleur(couleurClaire, couleurFoncee, cel.intensite);
      ctx.fillRect(x + 0.5, y + 0.5, geo.largeurCel - 1, geo.hauteurCel - 1);
    }

    // Cadre extérieur et repères d'axes géographiques
    ctx.strokeStyle = '#3b4352';
    ctx.lineWidth = 1;
    ctx.strokeRect(geo.margeG, geo.margeH, geo.largeurGrille, geo.hauteurGrille);

    ctx.fillStyle = '#cfd5df';
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('N ↑', 14, 18);

    ctx.textAlign = 'right';
    ctx.fillText(formaterCoord(geo.latMax), geo.margeG - 8, geo.margeH + geo.hauteurCel * 0.5);
    ctx.fillText(
      formaterCoord(geo.latMin),
      geo.margeG - 8,
      geo.margeH + geo.hauteurGrille - geo.hauteurCel * 0.5
    );

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(formaterCoord(geo.lonMin), geo.margeG, geo.margeH + geo.hauteurGrille + 10);
    ctx.textAlign = 'right';
    ctx.fillText(
      formaterCoord(geo.lonMax),
      geo.margeG + geo.largeurGrille,
      geo.margeH + geo.hauteurGrille + 10
    );

    // Surbrillance de la cellule sélectionnée (double contour contrasté noir + blanc épais)
    if (etat.celluleSelectionnee) {
      const ligneSel = Math.round((geo.latMax - etat.celluleSelectionnee.lat) / geo.pas);
      const colSel = Math.round((etat.celluleSelectionnee.lon - geo.lonMin) / geo.pas);
      if (ligneSel >= 0 && ligneSel < geo.lignes && colSel >= 0 && colSel < geo.colonnes) {
        const xSel = geo.margeG + colSel * geo.largeurCel;
        const ySel = geo.margeH + ligneSel * geo.hauteurCel;
        ctx.save();
        ctx.strokeStyle = '#181c22';
        ctx.lineWidth = 5;
        ctx.strokeRect(xSel + 0.5, ySel + 0.5, geo.largeurCel - 1, geo.hauteurCel - 1);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.strokeRect(xSel + 1.5, ySel + 1.5, geo.largeurCel - 3, geo.hauteurCel - 3);
        ctx.restore();
      }
    }

    // Repères géographiques (point blanc cerclé + étiquette lisible)
    const reperes = extraireReperes(data);
    ctx.font = '700 12.5px system-ui, -apple-system, sans-serif';
    for (let i = 0; i < reperes.length; i += 1) {
      const rep = reperes[i];
      const posCol = (rep.lon - geo.lonMin) / geo.pas + 0.5;
      const posLigne = (geo.latMax - rep.lat) / geo.pas + 0.5;
      const px = Math.max(
        geo.margeG + 6,
        Math.min(geo.margeG + geo.largeurGrille - 6, geo.margeG + posCol * geo.largeurCel)
      );
      const py = Math.max(
        geo.margeH + 6,
        Math.min(geo.margeH + geo.hauteurGrille - 6, geo.margeH + posLigne * geo.hauteurCel)
      );

      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#181c22';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      const largTexte = ctx.measureText(rep.libelle).width;
      const padX = 6;
      const hautBoite = 20;
      const largBoite = largTexte + padX * 2;

      let boiteX = px - largBoite / 2;
      let boiteY = py - hautBoite - 9;

      if (rep.libelle === 'Plaine des Sables') {
        boiteY = py + 9;
      } else if (rep.libelle === 'Dolomieu') {
        boiteX = px + 10;
        boiteY = py - hautBoite / 2;
      } else if (py < geo.margeH + 34) {
        boiteY = py + 9;
      }

      boiteX = Math.max(8, Math.min(canvas.width - largBoite - 8, boiteX));
      boiteY = Math.max(6, Math.min(canvas.height - hautBoite - 6, boiteY));

      ctx.fillStyle = 'rgba(24, 28, 34, 0.86)';
      ctx.fillRect(boiteX, boiteY, largBoite, hautBoite);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1;
      ctx.strokeRect(boiteX, boiteY, largBoite, hautBoite);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(rep.libelle, boiteX + padX, boiteY + hautBoite / 2);
    }
  }

  /**
   * Met à jour la légende de la carte selon le mode actif (Occurrences ou Espèces) et le maximum calculé.
   */
  function remplirLegende() {
    const legendeEl = el('legende-carte');
    const data = etat.data;
    if (!legendeEl || !data) {
      return;
    }

    const cellules = FD.cellulesCarte(data, etat.modeCarte);
    let maxVal = 0;
    for (let i = 0; i < cellules.length; i += 1) {
      if (cellules[i].valeur > maxVal) {
        maxVal = cellules[i].valeur;
      }
    }

    const nomMode =
      etat.modeCarte === 'richesse'
        ? 'Espèces distinctes (richesse par cellule'
        : 'Occurrences (relevés par cellule';

    legendeEl.textContent =
      'Mode actif : ' +
      nomMode +
      ', maximum : ' +
      FD.formaterNombre(maxVal) +
      "). Échelle racine carrée : les teintes vont du clair au foncé en atténuant l'écart avec les mailles géantes, afin que les zones moins relevées restent visibles.";
  }

  /**
   * Sélectionne une cellule par ses coordonnées géographiques, redessine la carte et met à jour le détail et la liste.
   * @param {number} lat
   * @param {number} lon
   */
  function selectionnerCoordonneesCarte(lat, lon) {
    const detailEl = el('detail-cellule');
    const selectEl = el('select-cellule');
    const data = etat.data;
    if (!detailEl || !data) {
      return;
    }

    const latArr = Math.round(lat * 100) / 100;
    const lonArr = Math.round(lon * 100) / 100;
    etat.celluleSelectionnee = { lat: latArr, lon: lonArr };
    dessinerCarte();

    const cle = cleCellule(latArr, lonArr);
    if (selectEl) {
      selectEl.value = cle;
      if (selectEl.value !== cle) {
        selectEl.value = '';
      }
    }

    const reperes = extraireReperes(data);
    let prefixeRepere = '';
    for (let i = 0; i < reperes.length; i += 1) {
      if (cleCellule(reperes[i].lat, reperes[i].lon) === cle) {
        prefixeRepere = reperes[i].libelle + ' · ';
        break;
      }
    }

    const cellule = FD.celluleA(data, latArr, lonArr);
    if (!cellule) {
      detailEl.textContent =
        prefixeRepere +
        'Cellule [' +
        formaterCoord(latArr) +
        ' ; ' +
        formaterCoord(lonArr) +
        '] — Aucune donnée dans cette cellule.';
      return;
    }

    detailEl.textContent =
      prefixeRepere +
      'Cellule [' +
      formaterCoord(cellule.lat) +
      ' ; ' +
      formaterCoord(cellule.lon) +
      '] — Occurrences : ' +
      FD.formaterNombre(cellule.n) +
      ' · Espèces distinctes (richesse) : ' +
      FD.formaterNombre(cellule.richesse) +
      '.';
  }

  /**
   * Déplace la cellule sélectionnée d'un pas nord/sud et est/ouest (alternative clavier et boutons).
   * @param {number} pasNord (+1 nord, -1 sud)
   * @param {number} pasEst (+1 est, -1 ouest)
   */
  function deplacerSelectionCarte(pasNord, pasEst) {
    const canvas = el('carte');
    const data = etat.data;
    if (!canvas || !data) {
      return;
    }

    const cellules = FD.cellulesCarte(data, etat.modeCarte);
    const geo = calculerGeometrieCarte(canvas, cellules);
    if (!geo) {
      return;
    }

    if (!etat.celluleSelectionnee) {
      const reperes = extraireReperes(data);
      if (reperes.length > 0) {
        selectionnerCoordonneesCarte(reperes[0].lat, reperes[0].lon);
      } else {
        const latMilieu = Math.round(((geo.latMin + geo.latMax) / 2) * 100) / 100;
        const lonMilieu = Math.round(((geo.lonMin + geo.lonMax) / 2) * 100) / 100;
        selectionnerCoordonneesCarte(latMilieu, lonMilieu);
      }
      return;
    }

    const nouvLat = Math.max(
      geo.latMin,
      Math.min(geo.latMax, Math.round((etat.celluleSelectionnee.lat + pasNord * geo.pas) * 100) / 100)
    );
    const nouvLon = Math.max(
      geo.lonMin,
      Math.min(geo.lonMax, Math.round((etat.celluleSelectionnee.lon + pasEst * geo.pas) * 100) / 100)
    );

    selectionnerCoordonneesCarte(nouvLat, nouvLon);
  }

  /**
   * Inspecte la cellule correspondant aux coordonnées écran (clientX, clientY) sur le canvas.
   * @param {number} clientX
   * @param {number} clientY
   */
  function inspecterPointCarte(clientX, clientY) {
    const canvas = el('carte');
    const data = etat.data;
    if (!canvas || !data) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const xInterne = (clientX - rect.left) * (canvas.width / rect.width);
    const yInterne = (clientY - rect.top) * (canvas.height / rect.height);

    const cellules = FD.cellulesCarte(data, etat.modeCarte);
    const geo = calculerGeometrieCarte(canvas, cellules);
    if (!geo) {
      return;
    }

    if (
      xInterne < geo.margeG ||
      xInterne >= geo.margeG + geo.largeurGrille ||
      yInterne < geo.margeH ||
      yInterne >= geo.margeH + geo.hauteurGrille
    ) {
      return;
    }

    const col = Math.min(
      geo.colonnes - 1,
      Math.max(0, Math.floor((xInterne - geo.margeG) / geo.largeurCel))
    );
    const ligne = Math.min(
      geo.lignes - 1,
      Math.max(0, Math.floor((yInterne - geo.margeH) / geo.hauteurCel))
    );

    const lat = Math.round((geo.latMax - ligne * geo.pas) * 100) / 100;
    const lon = Math.round((geo.lonMin + col * geo.pas) * 100) / 100;

    selectionnerCoordonneesCarte(lat, lon);
  }

  /**
   * Branche la bascule Occurrences / Espèces, le tactile/clic et les alternatives clavier sur la carte.
   */
  function brancherCarte() {
    const btnOcc = el('btn-occurrences');
    const btnRich = el('btn-richesse');
    const canvas = el('carte');
    const selectCel = el('select-cellule');
    const btnNord = el('btn-cel-nord');
    const btnSud = el('btn-cel-sud');
    const btnOuest = el('btn-cel-ouest');
    const btnEst = el('btn-cel-est');

    function activerMode(nouveauMode) {
      if (etat.modeCarte === nouveauMode) {
        return;
      }
      etat.modeCarte = nouveauMode;
      if (btnOcc) {
        btnOcc.setAttribute('aria-pressed', nouveauMode === 'occurrences' ? 'true' : 'false');
      }
      if (btnRich) {
        btnRich.setAttribute('aria-pressed', nouveauMode === 'richesse' ? 'true' : 'false');
      }
      if (etat.data) {
        remplirSelectCellules();
        dessinerCarte();
        remplirLegende();
      }
    }

    if (btnOcc) {
      btnOcc.addEventListener('click', function () {
        activerMode('occurrences');
      });
    }
    if (btnRich) {
      btnRich.addEventListener('click', function () {
        activerMode('richesse');
      });
    }

    if (selectCel) {
      selectCel.addEventListener('change', function () {
        if (!etat.data || !selectCel.value) {
          return;
        }
        const coords = decoderCleCellule(selectCel.value);
        if (coords) {
          selectionnerCoordonneesCarte(coords.lat, coords.lon);
        }
      });
    }

    if (btnNord) {
      btnNord.addEventListener('click', function () {
        deplacerSelectionCarte(1, 0);
      });
    }
    if (btnSud) {
      btnSud.addEventListener('click', function () {
        deplacerSelectionCarte(-1, 0);
      });
    }
    if (btnOuest) {
      btnOuest.addEventListener('click', function () {
        deplacerSelectionCarte(0, -1);
      });
    }
    if (btnEst) {
      btnEst.addEventListener('click', function () {
        deplacerSelectionCarte(0, 1);
      });
    }

    if (canvas) {
      let departTouch = null;
      let horodatageTap = 0;

      canvas.addEventListener(
        'touchstart',
        function (evt) {
          if (evt.touches && evt.touches.length === 1) {
            departTouch = {
              x: evt.touches[0].clientX,
              y: evt.touches[0].clientY
            };
          } else {
            departTouch = null;
          }
        },
        { passive: true }
      );

      canvas.addEventListener(
        'touchend',
        function (evt) {
          if (!departTouch || !evt.changedTouches || evt.changedTouches.length === 0) {
            return;
          }
          const fin = evt.changedTouches[0];
          const deplacement = Math.hypot(
            fin.clientX - departTouch.x,
            fin.clientY - departTouch.y
          );
          departTouch = null;
          if (deplacement < 10) {
            horodatageTap = Date.now();
            inspecterPointCarte(fin.clientX, fin.clientY);
          }
        },
        { passive: true }
      );

      canvas.addEventListener('click', function (evt) {
        if (Date.now() - horodatageTap < 400) {
          return;
        }
        inspecterPointCarte(evt.clientX, evt.clientY);
      });

      canvas.addEventListener('keydown', function (evt) {
        if (!etat.data) {
          return;
        }
        if (evt.key === 'ArrowUp') {
          evt.preventDefault();
          deplacerSelectionCarte(1, 0);
        } else if (evt.key === 'ArrowDown') {
          evt.preventDefault();
          deplacerSelectionCarte(-1, 0);
        } else if (evt.key === 'ArrowLeft') {
          evt.preventDefault();
          deplacerSelectionCarte(0, -1);
        } else if (evt.key === 'ArrowRight') {
          evt.preventDefault();
          deplacerSelectionCarte(0, 1);
        }
      });
    }
  }

  /**
   * Construit les graphiques globaux d'altitude (#graph-altitude) et de saisonnalité (#graph-mois).
   */
  function remplirGraphiques() {
    const data = etat.data;
    if (!data) {
      return;
    }

    const series = FD.seriesGlobales(data);
    const conteneurAlt = el('graph-altitude');
    const conteneurMois = el('graph-mois');

    if (conteneurAlt) {
      conteneurAlt.textContent = '';
      let maxPctAlt = 0;
      for (let i = 0; i < series.altitude.length; i += 1) {
        if (series.altitude[i].pct > maxPctAlt) {
          maxPctAlt = series.altitude[i].pct;
        }
      }
      const fragAlt = document.createDocumentFragment();
      for (let i = 0; i < series.altitude.length; i += 1) {
        const pt = series.altitude[i];
        const label = FD.formaterNombre(pt.tranche) + ' m';
        const largeur = maxPctAlt > 0 ? (pt.pct / maxPctAlt) * 100 : 0;
        const valeur = FD.formaterNombre(pt.n) + ' (' + formaterPct(pt.pct) + ')';
        fragAlt.appendChild(creerBarre(label, largeur, valeur, false));
      }
      conteneurAlt.appendChild(fragAlt);
    }

    if (conteneurMois) {
      conteneurMois.textContent = '';
      let maxPctMois = 0;
      for (let i = 0; i < series.parMois.length; i += 1) {
        if (series.parMois[i].pct > maxPctMois) {
          maxPctMois = series.parMois[i].pct;
        }
      }
      const fragMois = document.createDocumentFragment();
      for (let i = 0; i < series.parMois.length; i += 1) {
        const pt = series.parMois[i];
        const label = MOIS_COURTS[pt.mois - 1] || 'Mois ' + pt.mois;
        const largeur = maxPctMois > 0 ? (pt.pct / maxPctMois) * 100 : 0;
        const valeur = FD.formaterNombre(pt.n) + ' (' + formaterPct(pt.pct) + ')';
        fragMois.appendChild(creerBarre(label, largeur, valeur, true));
      }
      conteneurMois.appendChild(fragMois);
    }
  }

  /**
   * Redessine la carte après redimensionnement de la fenêtre avec temporisation.
   */
  function brancherRedimensionnement() {
    let minuterie = null;
    window.addEventListener('resize', function () {
      if (minuterie !== null) {
        window.clearTimeout(minuterie);
      }
      minuterie = window.setTimeout(function () {
        minuterie = null;
        if (etat.data) {
          dessinerCarte();
        }
      }, 150);
    });
  }

  /**
   * Remplit un conteneur de profil (altitude ou mois) avec des barres proportionnelles au maximum de la série.
   * @param {HTMLElement|null} conteneur
   * @param {Array<Object>} serie
   * @param {Function} formaterLabel
   * @param {boolean} secondaire
   */
  function remplirProfilBarres(conteneur, serie, formaterLabel, secondaire) {
    if (!conteneur) {
      return;
    }
    conteneur.textContent = '';

    if (!Array.isArray(serie) || serie.length === 0) {
      const msg = document.createElement('p');
      msg.className = 'portrait-meta';
      msg.textContent = 'Données non détaillées pour ce taxon.';
      conteneur.appendChild(msg);
      return;
    }

    let maxPct = 0;
    for (let i = 0; i < serie.length; i += 1) {
      if (serie[i].pct > maxPct) {
        maxPct = serie[i].pct;
      }
    }

    const frag = document.createDocumentFragment();
    for (let i = 0; i < serie.length; i += 1) {
      const pt = serie[i];
      const label = formaterLabel(pt);
      const largeur = maxPct > 0 ? (pt.pct / maxPct) * 100 : 0;
      const valeur = FD.formaterNombre(pt.n) + ' (' + formaterPct(pt.pct) + ')';
      frag.appendChild(creerBarre(label, largeur, valeur, secondaire));
    }
    conteneur.appendChild(frag);
  }

  /**
   * Peuple le sélecteur #select-espece avec les 12 espèces principales (hors familles).
   */
  function remplirSelectEspeces() {
    const selectEl = el('select-espece');
    if (!selectEl || !etat.data) {
      return;
    }

    const especes = FD.getTopEspeces(etat.data, LIMITE_PORTRAITS);
    selectEl.textContent = '';

    const frag = document.createDocumentFragment();
    for (let i = 0; i < especes.length; i += 1) {
      const esp = especes[i];
      const opt = document.createElement('option');
      opt.value = esp.nom;
      const nomCommun =
        typeof esp.nom_commun === 'string' && esp.nom_commun.trim() !== ''
          ? esp.nom_commun.trim()
          : 'Nom commun non renseigné';
      opt.textContent = esp.nom + ' — ' + nomCommun;
      frag.appendChild(opt);
    }
    selectEl.appendChild(frag);

    if (especes.length > 0) {
      selectEl.value = especes[0].nom;
    }
  }

  /**
   * Affiche la fiche complète (identité, dénominateurs, altitude, saisonnalité) d'une espèce sélectionnée.
   * @param {string} nom
   */
  function afficherPortrait(nom) {
    const nomEl = el('portrait-nom');
    const communEl = el('portrait-commun');
    const statutEl = el('portrait-statut');
    const effectifEl = el('portrait-effectif');
    const altDenomEl = el('portrait-altitude-denom');
    const altEl = el('portrait-altitude');
    const moisDenomEl = el('portrait-mois-denom');
    const moisEl = el('portrait-mois');

    if (!etat.data) {
      return;
    }

    const espece = FD.getEspece(etat.data, nom);
    if (!espece) {
      if (nomEl) nomEl.textContent = 'Espèce introuvable dans les données.';
      if (communEl) communEl.textContent = '';
      if (statutEl) statutEl.textContent = '';
      if (effectifEl) effectifEl.textContent = '';
      if (altDenomEl) altDenomEl.textContent = '';
      if (altEl) altEl.textContent = '';
      if (moisDenomEl) moisDenomEl.textContent = '';
      if (moisEl) moisEl.textContent = '';
      return;
    }

    const res = FD.resumeEspece(espece);

    if (nomEl) {
      nomEl.textContent = espece.nom;
    }

    if (communEl) {
      communEl.textContent = '';
      communEl.appendChild(nomCommunAvecMention(espece));
    }

    if (statutEl) {
      const groupe =
        typeof espece.groupe === 'string' && espece.groupe.trim() !== ''
          ? espece.groupe.trim()
          : 'Non renseigné';
      const statut =
        typeof espece.statut_biogeo === 'string' && espece.statut_biogeo.trim() !== ''
          ? espece.statut_biogeo.trim()
          : 'Non renseigné';
      statutEl.textContent = 'Groupe : ' + groupe + ' · Statut : ' + statut;
    }

    if (effectifEl) {
      effectifEl.textContent = FD.formaterNombre(espece.n) + ' occurrences totales dans le jeu GBIF';
    }

    if (altDenomEl) {
      if (res && res.altitude.avecAltitude !== null) {
        altDenomEl.textContent =
          'Dénominateur : ' +
          FD.formaterNombre(res.altitude.avecAltitude) +
          ' relevés avec altitude renseignée sur ' +
          FD.formaterNombre(res.total) +
          ' (' +
          formaterPct(res.altitude.pctAvecAltitude) +
          ').';
      } else {
        altDenomEl.textContent = 'Aucun relevé avec altitude détaillée.';
      }
    }

    if (moisDenomEl) {
      if (res && res.mois.avecMois !== null) {
        moisDenomEl.textContent =
          'Dénominateur : ' +
          FD.formaterNombre(res.mois.avecMois) +
          ' relevés avec mois renseigné sur ' +
          FD.formaterNombre(res.total) +
          ' (' +
          formaterPct(res.mois.pctAvecMois) +
          ').';
      } else {
        moisDenomEl.textContent = 'Aucun relevé avec mois détaillé.';
      }
    }

    const serieAlt = FD.profilAltitude(espece);
    remplirProfilBarres(
      altEl,
      serieAlt,
      function (pt) {
        return FD.formaterNombre(pt.tranche) + ' m';
      },
      false
    );

    const serieMois = FD.profilMois(espece);
    remplirProfilBarres(
      moisEl,
      serieMois,
      function (pt) {
        return MOIS_COURTS[pt.mois - 1] || 'Mois ' + pt.mois;
      },
      true
    );
  }

  /**
   * Branche le changement d'espèce sur #select-espece.
   */
  function brancherEspeces() {
    const selectEl = el('select-espece');
    if (!selectEl) {
      return;
    }
    selectEl.addEventListener('change', function () {
      if (!etat.data) {
        return;
      }
      afficherPortrait(selectEl.value);
    });
  }

  /**
   * Peuple les deux sélecteurs du duel « Tranche la plus fréquente » (#duel-a et #duel-b).
   */
  function remplirSelectsDuel() {
    const selectA = el('duel-a');
    const selectB = el('duel-b');
    if (!selectA || !selectB || !etat.data) {
      return;
    }

    const especes = FD.getTopEspeces(etat.data, LIMITE_PORTRAITS);
    selectA.textContent = '';
    selectB.textContent = '';

    let contientDefautA = false;
    let contientDefautB = false;

    for (let i = 0; i < especes.length; i += 1) {
      const esp = especes[i];
      const nomCommun =
        typeof esp.nom_commun === 'string' && esp.nom_commun.trim() !== ''
          ? esp.nom_commun.trim()
          : 'Nom commun non renseigné';
      const libelle = esp.nom + ' — ' + nomCommun;

      const optA = document.createElement('option');
      optA.value = esp.nom;
      optA.textContent = libelle;
      selectA.appendChild(optA);

      const optB = document.createElement('option');
      optB.value = esp.nom;
      optB.textContent = libelle;
      selectB.appendChild(optB);

      if (esp.nom === DUEL_DEFAUT_A) {
        contientDefautA = true;
      }
      if (esp.nom === DUEL_DEFAUT_B) {
        contientDefautB = true;
      }
    }

    if (especes.length > 0) {
      selectA.value = contientDefautA ? DUEL_DEFAUT_A : especes[0].nom;
      if (contientDefautB) {
        selectB.value = DUEL_DEFAUT_B;
      } else if (especes.length > 1) {
        selectB.value = especes[1].nom !== selectA.value ? especes[1].nom : especes[0].nom;
      } else {
        selectB.value = especes[0].nom;
      }
    }
  }

  /**
   * Construit une carte individuelle (.duel-carte) pour « Tranche la plus fréquente » avec tous les dénominateurs.
   * @param {Object} esp
   * @param {Object} statsAlt
   * @param {Object} statsMois
   * @param {boolean} secondaire
   * @returns {HTMLDivElement}
   */
  function creerCarteDuel(esp, statsAlt, statsMois, secondaire) {
    const carte = document.createElement('div');
    carte.className = 'duel-carte';

    const titre = document.createElement('h4');
    titre.style.margin = '0 0 0.3rem';
    titre.style.fontStyle = 'italic';
    titre.textContent = esp.nom;

    const pCommun = document.createElement('p');
    pCommun.className = 'portrait-meta';
    pCommun.appendChild(nomCommunAvecMention(esp));

    const pEffectif = document.createElement('p');
    pEffectif.className = 'portrait-meta';
    pEffectif.textContent = 'Occurrences totales : ' + FD.formaterNombre(esp.n);

    const pDenom = document.createElement('p');
    pDenom.className = 'duel-denom';
    if (statsAlt.avecAltitude !== null) {
      pDenom.textContent =
        'Relevés avec altitude renseignée : ' +
        FD.formaterNombre(statsAlt.avecAltitude) +
        ' / ' +
        FD.formaterNombre(esp.n) +
        ' (' +
        formaterPct(statsAlt.pctAvecAltitude) +
        ')';
    } else {
      pDenom.textContent = 'Relevés avec altitude renseignée : non détaillés';
    }

    const pTrancheMax = document.createElement('p');
    pTrancheMax.className = 'portrait-meta';
    if (statsAlt.trancheMax !== null && statsAlt.avecAltitude !== null) {
      pTrancheMax.textContent =
        'Tranche la plus fréquente : ' +
        FD.formaterNombre(statsAlt.trancheMax) +
        ' m — ' +
        FD.formaterNombre(statsAlt.nTrancheMax) +
        ' / ' +
        FD.formaterNombre(statsAlt.avecAltitude) +
        ' relevés avec altitude (' +
        formaterPct(statsAlt.pctTrancheMax) +
        ')';
    } else {
      pTrancheMax.textContent = 'Tranche la plus fréquente : non renseignée';
    }

    const pSous500 = document.createElement('p');
    pSous500.className = 'portrait-meta';
    if (statsAlt.nSous500 !== null && statsAlt.avecAltitude !== null) {
      pSous500.textContent =
        'Sous 500 m (0–250 m) : ' +
        FD.formaterNombre(statsAlt.nSous500) +
        ' / ' +
        FD.formaterNombre(statsAlt.avecAltitude) +
        ' relevés avec altitude (' +
        formaterPct(statsAlt.pctSous500) +
        ')';
    } else {
      pSous500.textContent = 'Sous 500 m : non renseigné';
    }

    const pPct2000 = document.createElement('p');
    pPct2000.className = 'portrait-meta';
    if (statsAlt.n2000Plus !== null && statsAlt.avecAltitude !== null) {
      pPct2000.textContent =
        'À 2 000 m et plus : ' +
        FD.formaterNombre(statsAlt.n2000Plus) +
        ' / ' +
        FD.formaterNombre(statsAlt.avecAltitude) +
        ' relevés avec altitude (' +
        formaterPct(statsAlt.pct2000Plus) +
        ')';
    } else {
      pPct2000.textContent = 'À 2 000 m et plus : non renseigné';
    }

    const pMoisMax = document.createElement('p');
    pMoisMax.className = 'portrait-meta';
    pMoisMax.style.marginBottom = '0.65rem';
    if (statsMois.moisMax !== null && MOIS_COURTS[statsMois.moisMax - 1] && statsMois.avecMois !== null) {
      pMoisMax.textContent =
        'Mois le plus fréquent : ' +
        MOIS_COURTS[statsMois.moisMax - 1] +
        ' — ' +
        FD.formaterNombre(statsMois.nMoisMax) +
        ' / ' +
        FD.formaterNombre(statsMois.avecMois) +
        ' relevés avec mois (' +
        formaterPct(statsMois.pctMoisMax) +
        ')';
    } else {
      pMoisMax.textContent = 'Mois le plus fréquent : non renseigné';
    }

    const labelTranche =
      statsAlt.trancheMax !== null
        ? 'Pic ' + FD.formaterNombre(statsAlt.trancheMax) + ' m'
        : 'Tranche max';
    const barreTranche = creerBarre(
      labelTranche,
      statsAlt.pctTrancheMax !== null ? statsAlt.pctTrancheMax : 0,
      statsAlt.pctTrancheMax !== null ? formaterPct(statsAlt.pctTrancheMax) : '—',
      secondaire
    );

    const barreSous500 = creerBarre(
      '< 500 m',
      statsAlt.pctSous500 !== null ? statsAlt.pctSous500 : 0,
      statsAlt.pctSous500 !== null ? formaterPct(statsAlt.pctSous500) : '—',
      secondaire
    );

    const barre2000 = creerBarre(
      '≥ 2 000 m',
      statsAlt.pct2000Plus !== null ? statsAlt.pct2000Plus : 0,
      statsAlt.pct2000Plus !== null ? formaterPct(statsAlt.pct2000Plus) : '—',
      secondaire
    );

    carte.appendChild(titre);
    carte.appendChild(pCommun);
    carte.appendChild(pEffectif);
    carte.appendChild(pDenom);
    carte.appendChild(pTrancheMax);
    carte.appendChild(pSous500);
    carte.appendChild(pPct2000);
    carte.appendChild(pMoisMax);
    carte.appendChild(barreTranche);
    carte.appendChild(barreSous500);
    carte.appendChild(barre2000);

    return carte;
  }

  /**
   * Calcule et affiche la comparaison « Tranche la plus fréquente » côte à côte dans #duel-resultat.
   */
  function afficherDuel() {
    const selectA = el('duel-a');
    const selectB = el('duel-b');
    const resultatEl = el('duel-resultat');
    if (!selectA || !selectB || !resultatEl || !etat.data) {
      return;
    }

    const duel = FD.comparerEspeces(etat.data, selectA.value, selectB.value);
    resultatEl.textContent = '';

    if (!duel) {
      resultatEl.classList.remove('duel-grille');
      resultatEl.textContent = 'Comparaison impossible : une des deux espèces est introuvable.';
      return;
    }

    resultatEl.classList.add('duel-grille');

    resultatEl.appendChild(
      creerCarteDuel(
        duel.a,
        {
          avecAltitude: duel.altitude.avecAltitudeA,
          pctAvecAltitude: duel.altitude.pctAvecAltitudeA,
          trancheMax: duel.altitude.trancheMaxA,
          nTrancheMax: duel.altitude.nTrancheMaxA,
          pctTrancheMax: duel.altitude.pctTrancheMaxA,
          nSous500: duel.altitude.nSous500A,
          pctSous500: duel.altitude.pctSous500A,
          n2000Plus: duel.altitude.n2000PlusA,
          pct2000Plus: duel.altitude.pct2000PlusA
        },
        {
          avecMois: duel.mois.avecMoisA,
          moisMax: duel.mois.moisMaxA,
          nMoisMax: duel.mois.nMoisMaxA,
          pctMoisMax: duel.mois.pctMoisMaxA
        },
        false
      )
    );

    resultatEl.appendChild(
      creerCarteDuel(
        duel.b,
        {
          avecAltitude: duel.altitude.avecAltitudeB,
          pctAvecAltitude: duel.altitude.pctAvecAltitudeB,
          trancheMax: duel.altitude.trancheMaxB,
          nTrancheMax: duel.altitude.nTrancheMaxB,
          pctTrancheMax: duel.altitude.pctTrancheMaxB,
          nSous500: duel.altitude.nSous500B,
          pctSous500: duel.altitude.pctSous500B,
          n2000Plus: duel.altitude.n2000PlusB,
          pct2000Plus: duel.altitude.pct2000PlusB
        },
        {
          avecMois: duel.mois.avecMoisB,
          moisMax: duel.mois.moisMaxB,
          nMoisMax: duel.mois.nMoisMaxB,
          pctMoisMax: duel.mois.pctMoisMaxB
        },
        true
      )
    );
  }

  /**
   * Branche les écouteurs change sur #duel-a et #duel-b.
   */
  function brancherDuel() {
    const selectA = el('duel-a');
    const selectB = el('duel-b');

    if (selectA) {
      selectA.addEventListener('change', function () {
        if (!etat.data) {
          return;
        }
        afficherDuel();
      });
    }

    if (selectB) {
      selectB.addEventListener('change', function () {
        if (!etat.data) {
          return;
        }
        afficherDuel();
      });
    }
  }

  /**
   * Construit les lignes du tableau #tbody-top25 (familles incluses avec badge « Famille »).
   */
  function remplirTop25() {
    const tbody = el('tbody-top25');
    if (!tbody || !etat.data) {
      return;
    }

    const palmares = FD.getTopEspeces(etat.data, LIMITE_PALMARES, true);
    tbody.textContent = '';

    const frag = document.createDocumentFragment();
    for (let i = 0; i < palmares.length; i += 1) {
      const taxon = palmares[i];
      const tr = document.createElement('tr');

      const tdRang = document.createElement('td');
      tdRang.className = 'col-num';
      const rang =
        typeof taxon.rang_brut === 'number' && Number.isFinite(taxon.rang_brut)
          ? taxon.rang_brut
          : i + 1;
      tdRang.textContent = FD.formaterNombre(rang);

      const tdTaxon = document.createElement('td');
      const estRangFamille =
        (typeof taxon.rang_taxonomique === 'string' &&
          taxon.rang_taxonomique.trim().toUpperCase() === 'FAMILLE') ||
        FD.estFamille(taxon);

      if (estRangFamille) {
        tdTaxon.appendChild(document.createTextNode(taxon.nom));
        tdTaxon.appendChild(document.createTextNode(' '));
        const badgeFamille = document.createElement('span');
        badgeFamille.className = 'badge-famille';
        badgeFamille.textContent = 'Famille';
        tdTaxon.appendChild(badgeFamille);
      } else {
        const emNom = document.createElement('em');
        emNom.textContent = taxon.nom;
        tdTaxon.appendChild(emNom);
      }

      const tdCommun = document.createElement('td');
      tdCommun.appendChild(nomCommunAvecMention(taxon));

      const tdGroupe = document.createElement('td');
      tdGroupe.textContent =
        typeof taxon.groupe === 'string' && taxon.groupe.trim() !== ''
          ? taxon.groupe.trim()
          : '—';

      const tdOcc = document.createElement('td');
      tdOcc.className = 'col-num';
      tdOcc.textContent = FD.formaterNombre(taxon.n);

      tr.appendChild(tdRang);
      tr.appendChild(tdTaxon);
      tr.appendChild(tdCommun);
      tr.appendChild(tdGroupe);
      tr.appendChild(tdOcc);
      frag.appendChild(tr);
    }

    tbody.appendChild(frag);
  }

  /**
   * Repli de copie par sélection du champ texte et commande execCommand('copy').
   * @param {HTMLTextAreaElement} textareaEl
   * @param {HTMLElement} feedbackEl
   */
  function copierParSelection(textareaEl, feedbackEl) {
    textareaEl.focus();
    textareaEl.select();
    if (typeof textareaEl.setSelectionRange === 'function') {
      textareaEl.setSelectionRange(0, textareaEl.value.length);
    }

    let succes = false;
    try {
      succes = document.execCommand('copy');
    } catch (_err) {
      succes = false;
    }

    if (succes) {
      feedbackEl.textContent = 'Conclusion copiée !';
    } else {
      feedbackEl.textContent =
        'Copie automatique impossible : le texte est sélectionné, copie-le avec ton clavier.';
    }
  }

  /**
   * Branche le bouton #btn-copier pour copier la synthèse rédigée par l'élève.
   */
  function brancherCopie() {
    const btnCopier = el('btn-copier');
    const textareaEl = el('ma-conclusion');
    const feedbackEl = el('copie-feedback');

    if (!btnCopier || !textareaEl || !feedbackEl) {
      return;
    }

    btnCopier.addEventListener('click', function () {
      const texte = textareaEl.value;
      if (texte.trim() === '') {
        feedbackEl.textContent = "Écris d'abord ta conclusion, puis copie-la.";
        return;
      }

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard
          .writeText(texte)
          .then(function () {
            feedbackEl.textContent =
              'Conclusion copiée ! Tu peux la coller dans ton compte rendu.';
          })
          .catch(function () {
            copierParSelection(textareaEl, feedbackEl);
          });
      } else {
        copierParSelection(textareaEl, feedbackEl);
      }
    });
  }

  initialiserLienDirect();
  brancherChargement();
  brancherHypotheses();
  brancherCarte();
  brancherRedimensionnement();
  brancherEspeces();
  brancherDuel();
  brancherCopie();
  chargerDonnees();
})();
