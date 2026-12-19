// fournaise-data.js
(function (root) {
  'use strict';

  const CLES_REQUISES = [
    'citation_gbif',
    'meta',
    'reperes',
    'top_especes',
    'par_annee',
    'par_mois',
    'altitude',
    'kingdoms',
    'classes',
    'grille',
    'echantillon_temoins'
  ];

  /**
   * Vérifie si une valeur est un objet simple non nul (hors tableau).
   * @param {*} val
   * @returns {boolean}
   */
  function estObjetSimple(val) {
    return val !== null && typeof val === 'object' && !Array.isArray(val);
  }

  /**
   * Vérifie si une valeur est un nombre fini.
   * @param {*} val
   * @returns {boolean}
   */
  function estNombreFini(val) {
    return typeof val === 'number' && Number.isFinite(val);
  }

  /**
   * Clone profondément une structure JSON (objets, tableaux, primitifs) pour garantir la pureté.
   * @param {*} val
   * @returns {*}
   */
  function clonerProfond(val) {
    if (val === null || typeof val !== 'object') {
      return val;
    }
    if (Array.isArray(val)) {
      const arr = new Array(val.length);
      for (let i = 0; i < val.length; i += 1) {
        arr[i] = clonerProfond(val[i]);
      }
      return arr;
    }
    const copie = {};
    const cles = Object.keys(val);
    for (let i = 0; i < cles.length; i += 1) {
      const cle = cles[i];
      copie[cle] = clonerProfond(val[cle]);
    }
    return copie;
  }

  /**
   * Indique si une entrée taxonomique correspond à une famille (ex. Hypocreaceae De Not., 1844).
   * @param {Object} entree
   * @returns {boolean}
   */
  function estFamille(entree) {
    if (!estObjetSimple(entree)) {
      return false;
    }
    if (typeof entree.rang_taxonomique === 'string') {
      const rang = entree.rang_taxonomique.trim().toUpperCase();
      if (rang === 'FAMILLE' || rang === 'FAMILY') {
        return true;
      }
      if (rang === 'ESPECE' || rang === 'ESPÈCE' || rang === 'SPECIES') {
        return false;
      }
    }
    const nom = typeof entree.nom === 'string' ? entree.nom.trim() : '';
    return /^[A-Z][a-z]+aceae\b/.test(nom);
  }

  /**
   * Indique si une entrée de top_especes correspond à un oiseau.
   * @param {Object} entree
   * @returns {boolean}
   */
  function estOiseau(entree) {
    if (!estObjetSimple(entree) || estFamille(entree)) {
      return false;
    }
    const groupe = typeof entree.groupe === 'string' ? entree.groupe.toLowerCase() : '';
    const classe = typeof entree.classe === 'string' ? entree.classe.toLowerCase() : '';
    return groupe.indexOf('oiseau') !== -1 || groupe.indexOf('aves') !== -1 || classe === 'aves';
  }

  /**
   * Normalise un élément de série [cle, n] ou { [nomCle]: cle, n }.
   * @param {Array|Object} item
   * @param {string} nomCle
   * @param {string} [aliasCle]
   * @returns {{ cle: number, n: number }|null}
   */
  function lirePointNumerique(item, nomCle, aliasCle) {
    if (Array.isArray(item) && item.length >= 2) {
      if (estNombreFini(item[0]) && estNombreFini(item[1])) {
        return { cle: item[0], n: item[1] };
      }
      return null;
    }
    if (estObjetSimple(item)) {
      const cle =
        item[nomCle] !== undefined ? item[nomCle] : aliasCle ? item[aliasCle] : undefined;
      const n = item.n !== undefined ? item.n : item.occurrences;
      if (estNombreFini(cle) && estNombreFini(n)) {
        return { cle: cle, n: n };
      }
    }
    return null;
  }

  /**
   * Normalise un élément de série taxonomique [nom, n] ou { nom, n }.
   * @param {Array|Object} item
   * @returns {{ nom: string, n: number }|null}
   */
  function lirePointTaxon(item) {
    if (Array.isArray(item) && item.length >= 2) {
      if (typeof item[0] === 'string' && item[0].trim() !== '' && estNombreFini(item[1])) {
        return { nom: item[0].trim(), n: item[1] };
      }
      return null;
    }
    if (estObjetSimple(item)) {
      const nom = typeof item.nom === 'string' ? item.nom : item.taxon;
      const n = item.n !== undefined ? item.n : item.occurrences;
      if (typeof nom === 'string' && nom.trim() !== '' && estNombreFini(n)) {
        return { nom: nom.trim(), n: n };
      }
    }
    return null;
  }

  /**
   * Normalise une série mensuelle (12 entiers ou 12 couples/objets) en [{ mois, n }].
   * @param {Array} serie
   * @returns {Array<{ mois: number, n: number }>|null}
   */
  function lireSerieMois(serie) {
    if (!Array.isArray(serie) || serie.length !== 12) {
      return null;
    }
    const resultat = [];
    for (let i = 0; i < 12; i += 1) {
      const item = serie[i];
      if (estNombreFini(item)) {
        resultat.push({ mois: i + 1, n: item });
      } else if (
        Array.isArray(item) &&
        item.length >= 2 &&
        estNombreFini(item[0]) &&
        estNombreFini(item[1])
      ) {
        resultat.push({ mois: item[0], n: item[1] });
      } else if (estObjetSimple(item) && estNombreFini(item.mois) && estNombreFini(item.n)) {
        resultat.push({ mois: item.mois, n: item.n });
      } else {
        return null;
      }
    }
    return resultat;
  }

  /**
   * Normalise une cellule de grille [lat, lon, n, richesse] ou { lat, lon, n, richesse }.
   * @param {Array|Object} item
   * @returns {{ lat: number, lon: number, n: number, richesse: number }|null}
   */
  function lireCellule(item) {
    if (Array.isArray(item) && item.length >= 4) {
      if (
        estNombreFini(item[0]) &&
        estNombreFini(item[1]) &&
        estNombreFini(item[2]) &&
        estNombreFini(item[3])
      ) {
        return { lat: item[0], lon: item[1], n: item[2], richesse: item[3] };
      }
      return null;
    }
    if (estObjetSimple(item)) {
      const n = item.n !== undefined ? item.n : item.occurrences;
      const richesse = item.richesse !== undefined ? item.richesse : item.especes;
      if (
        estNombreFini(item.lat) &&
        estNombreFini(item.lon) &&
        estNombreFini(n) &&
        estNombreFini(richesse)
      ) {
        return { lat: item.lat, lon: item.lon, n: n, richesse: richesse };
      }
    }
    return null;
  }

  /**
   * Lit un compteur dans meta.completude en acceptant la clé courte ou préfixée par occurrences_.
   * @param {Object} mc
   * @param {string} cleCourte
   * @param {string} cleLongue
   * @returns {number|null}
   */
  function lireCompteurCompletude(mc, cleCourte, cleLongue) {
    if (!estObjetSimple(mc)) {
      return null;
    }
    if (estNombreFini(mc[cleCourte])) {
      return mc[cleCourte];
    }
    if (estNombreFini(mc[cleLongue])) {
      return mc[cleLongue];
    }
    return null;
  }

  /**
   * Résout le nombre total d'occurrences du jeu de données.
   * @param {Object} data
   * @returns {number}
   */
  function resoudreTotalOccurrences(data) {
    if (!estObjetSimple(data)) {
      return 0;
    }
    if (estObjetSimple(data.meta) && estObjetSimple(data.meta.completude)) {
      if (estNombreFini(data.meta.completude.occurrences_totales)) {
        return data.meta.completude.occurrences_totales;
      }
    }
    if (estNombreFini(data.total)) {
      return data.total;
    }
    if (estObjetSimple(data.meta) && estNombreFini(data.meta.total)) {
      return data.meta.total;
    }
    if (estObjetSimple(data.meta) && estNombreFini(data.meta.occurrences_totales)) {
      return data.meta.occurrences_totales;
    }
    return 0;
  }

  /**
   * Calcule un pourcentage arrondi à 1 décimale (0 si le total vaut 0 ou est invalide).
   * @param {number} partie
   * @param {number} total
   * @returns {number}
   */
  function pourcentage(partie, total) {
    if (!estNombreFini(partie) || !estNombreFini(total) || total <= 0 || partie === 0) {
      return 0;
    }
    const val = Math.round((partie / total) * 1000) / 10;
    return Object.is(val, -0) ? 0 : val;
  }

  /**
   * Calcule un pourcentage arrondi à l'entier le plus proche (0 si le total vaut 0 ou est invalide).
   * @param {number} partie
   * @param {number} total
   * @returns {number}
   */
  function pourcentageEntier(partie, total) {
    if (!estNombreFini(partie) || !estNombreFini(total) || total <= 0 || partie === 0) {
      return 0;
    }
    const val = Math.round((partie / total) * 100);
    return Object.is(val, -0) ? 0 : val;
  }

  /**
   * Formate un nombre avec des espaces ASCII de milliers (ex. 117 490).
   * @param {number} n
   * @returns {string}
   */
  function formaterNombre(n) {
    if (!estNombreFini(n)) {
      return '—';
    }
    const valeur = Object.is(n, -0) ? 0 : n;
    const signe = valeur < 0 ? '-' : '';
    const parties = String(Math.abs(valeur)).split('.');
    const entier = parties[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    if (parties.length > 1) {
      return signe + entier + ',' + parties[1];
    }
    return signe + entier;
  }

  /**
   * Valide la structure, le typage et la cohérence interne d'un bloc DATA GBIF Fournaise.
   * @param {Object} data
   * @returns {{ ok: boolean, erreurs: string[], avertissements: string[] }}
   */
  function validerDonnees(data) {
    const erreurs = [];
    const avertissements = [];

    if (!estObjetSimple(data)) {
      return {
        ok: false,
        erreurs: ["L'entrée fournie doit être un objet JSON non nul."],
        avertissements: []
      };
    }

    for (let i = 0; i < CLES_REQUISES.length; i += 1) {
      const cle = CLES_REQUISES[i];
      if (!(cle in data) || data[cle] === undefined || data[cle] === null) {
        erreurs.push('Clé requise manquante ou nulle : "' + cle + '".');
      }
    }

    // 1. Validation de citation_gbif
    if (data.citation_gbif !== undefined && data.citation_gbif !== null) {
      if (typeof data.citation_gbif === 'string') {
        if (data.citation_gbif.trim() === '') {
          erreurs.push('"citation_gbif" ne peut pas être une chaîne vide.');
        }
      } else if (estObjetSimple(data.citation_gbif)) {
        const txt = data.citation_gbif.texte || data.citation_gbif.citation;
        if (typeof txt !== 'string' || txt.trim() === '') {
          erreurs.push('"citation_gbif.texte" doit être une chaîne non vide.');
        }
        if (typeof data.citation_gbif.doi !== 'string' || data.citation_gbif.doi.trim() === '') {
          erreurs.push('"citation_gbif.doi" doit être une chaîne non vide.');
        }
      } else {
        erreurs.push('"citation_gbif" doit être un objet ou une chaîne.');
      }
    }

    // 2. Validation de meta et meta.completude
    let occurrencesTotales = null;
    const mc = estObjetSimple(data.meta) ? data.meta.completude : null;
    if (data.meta !== undefined && data.meta !== null) {
      if (!estObjetSimple(data.meta)) {
        erreurs.push('"meta" doit être un objet.');
      } else if (!estObjetSimple(mc)) {
        erreurs.push('"meta.completude" est requis et doit être un objet.');
      } else if (
        !estNombreFini(mc.occurrences_totales) ||
        mc.occurrences_totales < 0
      ) {
        erreurs.push('"meta.completude.occurrences_totales" doit être un nombre positif ou nul.');
      } else {
        occurrencesTotales = mc.occurrences_totales;
      }
    }

    if (data.total !== undefined) {
      if (!estNombreFini(data.total) || data.total < 0) {
        erreurs.push('"total" doit être un nombre positif ou nul.');
      } else if (occurrencesTotales !== null && data.total !== occurrencesTotales) {
        avertissements.push(
          'Incohérence : total (' +
            data.total +
            ') diffère de meta.completude.occurrences_totales (' +
            occurrencesTotales +
            ').'
        );
      }
    }

    if (estObjetSimple(data.meta) && data.meta.total !== undefined) {
      if (!estNombreFini(data.meta.total) || data.meta.total < 0) {
        erreurs.push('"meta.total" doit être un nombre positif ou nul.');
      } else if (occurrencesTotales !== null && data.meta.total !== occurrencesTotales) {
        avertissements.push(
          'Incohérence : meta.total (' +
            data.meta.total +
            ') diffère de meta.completude.occurrences_totales (' +
            occurrencesTotales +
            ').'
        );
      }
    }

    if (
      estNombreFini(data.especes_distinctes) &&
      estObjetSimple(data.meta) &&
      estNombreFini(data.meta.especes_distinctes) &&
      data.especes_distinctes !== data.meta.especes_distinctes
    ) {
      avertissements.push(
        'Incohérence : especes_distinctes (' +
          data.especes_distinctes +
          ') diffère de meta.especes_distinctes (' +
          data.meta.especes_distinctes +
          ').'
      );
    }

    // 3. Validation de reperes (tableau ou dictionnaire d'objets)
    if (data.reperes !== undefined && data.reperes !== null) {
      if (Array.isArray(data.reperes)) {
        if (data.reperes.length === 0) {
          erreurs.push('"reperes" ne doit pas être un tableau vide.');
        }
      } else if (estObjetSimple(data.reperes)) {
        if (Object.keys(data.reperes).length === 0) {
          erreurs.push('"reperes" ne doit pas être un objet vide.');
        }
      } else {
        erreurs.push('"reperes" doit être un tableau ou un objet de repères géographiques.');
      }
    }

    // 4. Validation de top_especes
    if (data.top_especes !== undefined && data.top_especes !== null) {
      if (!Array.isArray(data.top_especes) || data.top_especes.length === 0) {
        erreurs.push('"top_especes" doit être un tableau non vide.');
      } else {
        let precedentN = Infinity;
        let ordreDecroissant = true;
        for (let i = 0; i < data.top_especes.length; i += 1) {
          const esp = data.top_especes[i];
          if (!estObjetSimple(esp)) {
            erreurs.push('Entrée invalide dans "top_especes" à l\'index ' + i + '.');
            continue;
          }
          if (typeof esp.nom !== 'string' || esp.nom.trim() === '') {
            erreurs.push('Nom manquant dans "top_especes" à l\'index ' + i + '.');
          }
          if (!estNombreFini(esp.n) || esp.n < 0) {
            erreurs.push('Compteur "n" invalide dans "top_especes" à l\'index ' + i + '.');
          } else {
            if (esp.n > precedentN) {
              ordreDecroissant = false;
            }
            precedentN = esp.n;
          }
          if (esp.mois !== null && esp.mois !== undefined) {
            const serieM = lireSerieMois(esp.mois);
            if (!serieM) {
              erreurs.push('Profil "mois" invalide pour "' + esp.nom + '" (12 valeurs attendues).');
            } else {
              let sommeM = 0;
              for (let m = 0; m < serieM.length; m += 1) {
                if (serieM[m].n < 0) {
                  erreurs.push('Valeur mensuelle négative pour "' + esp.nom + '".');
                  break;
                }
                sommeM += serieM[m].n;
              }
              if (estNombreFini(esp.n) && sommeM > esp.n) {
                avertissements.push(
                  'Incohérence pour "' + esp.nom + '" : somme mensuelle (' + sommeM + ') > n (' + esp.n + ').'
                );
              }
            }
          }
          if (esp.alt !== null && esp.alt !== undefined) {
            if (!Array.isArray(esp.alt)) {
              erreurs.push('Profil "alt" invalide pour "' + esp.nom + '".');
            } else {
              let sommeA = 0;
              for (let a = 0; a < esp.alt.length; a += 1) {
                const pt = lirePointNumerique(esp.alt[a], 'tranche', 'alt');
                if (!pt || pt.n < 0) {
                  erreurs.push('Tranche d\'altitude invalide pour "' + esp.nom + '".');
                  break;
                }
                sommeA += pt.n;
              }
              if (estNombreFini(esp.n) && sommeA > esp.n) {
                avertissements.push(
                  'Incohérence pour "' + esp.nom + '" : somme altitudinale (' + sommeA + ') > n (' + esp.n + ').'
                );
              }
            }
          }
          if (esp.cellules !== null && esp.cellules !== undefined && !Array.isArray(esp.cellules)) {
            erreurs.push('Champ "cellules" invalide pour "' + esp.nom + '".');
          }
        }
        if (!ordreDecroissant) {
          avertissements.push('"top_especes" n\'est pas trié par "n" strictement décroissant.');
        }
      }
    }

    // 5. Validation de par_annee
    if (data.par_annee !== undefined && data.par_annee !== null) {
      if (!Array.isArray(data.par_annee)) {
        erreurs.push('"par_annee" doit être un tableau.');
      } else {
        let sommeAnnee = 0;
        for (let i = 0; i < data.par_annee.length; i += 1) {
          const pt = lirePointNumerique(data.par_annee[i], 'annee', 'year');
          if (!pt || pt.n < 0) {
            erreurs.push('Entrée invalide dans "par_annee" à l\'index ' + i + '.');
            break;
          }
          sommeAnnee += pt.n;
        }
        const attenduAnnee = lireCompteurCompletude(mc, 'avec_annee', 'occurrences_avec_annee');
        if (attenduAnnee !== null && sommeAnnee !== attenduAnnee) {
          avertissements.push(
            'Incohérence : somme de par_annee (' +
              sommeAnnee +
              ') diffère du compteur avec_annee (' +
              attenduAnnee +
              ').'
          );
        }
        if (occurrencesTotales !== null && sommeAnnee > occurrencesTotales) {
          avertissements.push(
            'Incohérence : somme de par_annee (' + sommeAnnee + ') > occurrences_totales (' + occurrencesTotales + ').'
          );
        }
      }
    }

    // 6. Validation de par_mois
    if (data.par_mois !== undefined && data.par_mois !== null) {
      const serieMoisGlobale = lireSerieMois(data.par_mois);
      if (!serieMoisGlobale) {
        erreurs.push('"par_mois" doit être un tableau de 12 valeurs numériques valides.');
      } else {
        let sommeMois = 0;
        for (let i = 0; i < serieMoisGlobale.length; i += 1) {
          if (serieMoisGlobale[i].n < 0) {
            erreurs.push('"par_mois" contient une valeur négative au mois ' + (i + 1) + '.');
            break;
          }
          sommeMois += serieMoisGlobale[i].n;
        }
        const attenduMois = lireCompteurCompletude(mc, 'avec_mois', 'occurrences_avec_mois');
        if (attenduMois !== null && sommeMois !== attenduMois) {
          avertissements.push(
            'Incohérence : somme de par_mois (' +
              sommeMois +
              ') diffère du compteur avec_mois (' +
              attenduMois +
              ').'
          );
        }
        if (occurrencesTotales !== null && sommeMois > occurrencesTotales) {
          avertissements.push(
            'Incohérence : somme de par_mois (' + sommeMois + ') > occurrences_totales (' + occurrencesTotales + ').'
          );
        }
      }
    }

    // 7. Validation de altitude
    if (data.altitude !== undefined && data.altitude !== null) {
      if (!Array.isArray(data.altitude)) {
        erreurs.push('"altitude" doit être un tableau.');
      } else {
        let sommeAltitude = 0;
        for (let i = 0; i < data.altitude.length; i += 1) {
          const pt = lirePointNumerique(data.altitude[i], 'tranche', 'alt');
          if (!pt || pt.n < 0) {
            erreurs.push('Entrée invalide dans "altitude" à l\'index ' + i + '.');
            break;
          }
          sommeAltitude += pt.n;
        }
        const attenduAltitude = lireCompteurCompletude(
          mc,
          'avec_altitude',
          'occurrences_avec_altitude'
        );
        if (attenduAltitude !== null && sommeAltitude !== attenduAltitude) {
          avertissements.push(
            'Incohérence : somme de altitude (' +
              sommeAltitude +
              ') diffère du compteur avec_altitude (' +
              attenduAltitude +
              ').'
          );
        }
        if (occurrencesTotales !== null && sommeAltitude > occurrencesTotales) {
          avertissements.push(
            'Incohérence : somme de altitude (' +
              sommeAltitude +
              ') > occurrences_totales (' +
              occurrencesTotales +
              ').'
          );
        }
      }
    }

    // 8. Validation de kingdoms et classes
    const clesTaxons = ['kingdoms', 'classes'];
    for (let c = 0; c < clesTaxons.length; c += 1) {
      const cleT = clesTaxons[c];
      if (data[cleT] !== undefined && data[cleT] !== null) {
        if (!Array.isArray(data[cleT])) {
          erreurs.push('"' + cleT + '" doit être un tableau.');
        } else {
          let sommeTaxon = 0;
          for (let i = 0; i < data[cleT].length; i += 1) {
            const pt = lirePointTaxon(data[cleT][i]);
            if (!pt || pt.n < 0) {
              erreurs.push('Entrée invalide dans "' + cleT + '" à l\'index ' + i + '.');
              break;
            }
            sommeTaxon += pt.n;
          }
          if (occurrencesTotales !== null && sommeTaxon > occurrencesTotales) {
            avertissements.push(
              'Incohérence : somme de ' + cleT + ' (' + sommeTaxon + ') > occurrences_totales (' + occurrencesTotales + ').'
            );
          }
        }
      }
    }

    // 9. Validation de grille
    if (data.grille !== undefined && data.grille !== null) {
      if (!Array.isArray(data.grille) || data.grille.length === 0) {
        erreurs.push('"grille" doit être un tableau non vide.');
      } else {
        let sommeGrille = 0;
        let cellulesRichesseSupN = 0;
        for (let i = 0; i < data.grille.length; i += 1) {
          const cel = lireCellule(data.grille[i]);
          if (!cel || cel.n < 0 || cel.richesse < 0) {
            erreurs.push('Cellule invalide dans "grille" à l\'index ' + i + '.');
            break;
          }
          if (cel.richesse > cel.n) {
            cellulesRichesseSupN += 1;
          }
          sommeGrille += cel.n;
        }
        if (cellulesRichesseSupN > 0) {
          avertissements.push(
            'Incohérence : ' + cellulesRichesseSupN + ' cellule(s) ont une richesse supérieure au nombre d\'occurrences.'
          );
        }
        if (occurrencesTotales !== null && sommeGrille > occurrencesTotales) {
          avertissements.push(
            'Incohérence : somme des occurrences de grille (' +
              sommeGrille +
              ') > occurrences_totales (' +
              occurrencesTotales +
              ').'
          );
        }
      }
    }

    // 10. Validation de echantillon_temoins (objet normalisé ou tableau pour compatibilité)
    if (data.echantillon_temoins !== undefined && data.echantillon_temoins !== null) {
      const et = data.echantillon_temoins;
      if (estObjetSimple(et)) {
        if (et.description === undefined || et.description === null) {
          avertissements.push('"echantillon_temoins.description" est absente.');
        } else if (typeof et.description !== 'string') {
          erreurs.push('"echantillon_temoins.description" doit être une chaîne.');
        } else if (et.description.trim() === '') {
          avertissements.push('"echantillon_temoins.description" est vide.');
        }

        if (!Array.isArray(et.taxons_marins)) {
          erreurs.push('"echantillon_temoins.taxons_marins" doit être un tableau.');
        } else {
          for (let i = 0; i < et.taxons_marins.length; i += 1) {
            const tm = et.taxons_marins[i];
            if (
              !estObjetSimple(tm) ||
              typeof tm.sp !== 'string' ||
              tm.sp.trim() === '' ||
              !estNombreFini(tm.lat) ||
              !estNombreFini(tm.lon)
            ) {
              erreurs.push(
                'Entrée malformée dans "echantillon_temoins.taxons_marins" à l\'index ' +
                  i +
                  ' : sp (chaîne non vide), lat et lon (nombres finis) requis.'
              );
            }
          }
        }

        if (!Array.isArray(et.rang_superieur_echantillon)) {
          erreurs.push('"echantillon_temoins.rang_superieur_echantillon" doit être un tableau.');
        } else {
          for (let i = 0; i < et.rang_superieur_echantillon.length; i += 1) {
            const rs = et.rang_superieur_echantillon[i];
            const latOk = estObjetSimple(rs) && (rs.lat === undefined || estNombreFini(rs.lat));
            const lonOk = estObjetSimple(rs) && (rs.lon === undefined || estNombreFini(rs.lon));
            if (
              !estObjetSimple(rs) ||
              typeof rs.sp !== 'string' ||
              rs.sp.trim() === '' ||
              typeof rs.rang_taxonomique !== 'string' ||
              rs.rang_taxonomique.trim() === '' ||
              !latOk ||
              !lonOk
            ) {
              erreurs.push(
                'Entrée malformée dans "echantillon_temoins.rang_superieur_echantillon" à l\'index ' +
                  i +
                  ' : sp et rang_taxonomique (chaînes non vides) requis, lat et lon finis si présents.'
              );
            }
          }
        }
      } else if (!Array.isArray(et)) {
        erreurs.push('"echantillon_temoins" doit être un objet ou un tableau.');
      }
    }

    return {
      ok: erreurs.length === 0,
      erreurs: erreurs,
      avertissements: avertissements
    };
  }

  /**
   * Valide et retourne une copie profonde d'un objet DATA (lève une Error si invalide).
   * @param {Object} objet
   * @returns {Object}
   */
  function chargerDepuisObjet(objet) {
    const rapport = validerDonnees(objet);
    if (!rapport.ok) {
      throw new Error('Données GBIF Fournaise invalides : ' + rapport.erreurs.join(' | '));
    }
    return clonerProfond(objet);
  }

  /**
   * Charge un fichier JSON GBIF Fournaise via fetch puis le valide.
   * @param {string} url
   * @returns {Promise<Object>}
   */
  async function chargerDepuisURL(url) {
    if (typeof url !== 'string' || url.trim() === '') {
      throw new Error('URL de chargement des données GBIF manquante ou invalide.');
    }
    if (typeof fetch !== 'function') {
      throw new Error("L'API fetch n'est pas disponible dans cet environnement d'exécution.");
    }
    let reponse;
    try {
      reponse = await fetch(url);
    } catch (err) {
      throw new Error(
        'Échec réseau lors du chargement des données GBIF depuis "' +
          url +
          '" : ' +
          (err && err.message ? err.message : String(err))
      );
    }
    if (!reponse.ok) {
      throw new Error(
        'Échec HTTP ' +
          reponse.status +
          (reponse.statusText ? ' (' + reponse.statusText + ')' : '') +
          ' lors du chargement de "' +
          url +
          '".'
      );
    }
    let json;
    try {
      json = await reponse.json();
    } catch (err) {
      throw new Error(
        'Contenu JSON invalide reçu depuis "' +
          url +
          '" : ' +
          (err && err.message ? err.message : String(err))
      );
    }
    return chargerDepuisObjet(json);
  }

  /**
   * Extrait la citation officielle GBIF normalisée { texte, doi, url, downloadKey }.
   * @param {Object} data
   * @returns {{ texte: string, doi: string, url: string, downloadKey: string }}
   */
  function citationGBIF(data) {
    const cg = estObjetSimple(data) ? data.citation_gbif : null;
    const meta = estObjetSimple(data) && estObjetSimple(data.meta) ? data.meta : {};

    let texte = '';
    let doiBrut = '';
    let url = '';
    let downloadKey = '';

    if (typeof cg === 'string') {
      texte = cg.trim();
    } else if (estObjetSimple(cg)) {
      texte =
        typeof (cg.texte || cg.citation) === 'string' ? (cg.texte || cg.citation).trim() : '';
      doiBrut = typeof cg.doi === 'string' ? cg.doi.trim() : '';
      url =
        typeof (cg.url || cg.url_doi || cg.lien) === 'string'
          ? (cg.url || cg.url_doi || cg.lien).trim()
          : '';
      downloadKey =
        typeof (cg.downloadKey || cg.download_key || cg.telechargement) === 'string'
          ? (cg.downloadKey || cg.download_key || cg.telechargement).trim()
          : '';
    }

    if (!doiBrut && typeof meta.doi === 'string') {
      doiBrut = meta.doi.trim();
    }
    if (!url && typeof meta.doi_url === 'string') {
      url = meta.doi_url.trim();
    }
    if (!downloadKey) {
      const cleMeta = meta.downloadKey || meta.download_key || meta.telechargement;
      if (typeof cleMeta === 'string') {
        downloadKey = cleMeta.trim();
      }
    }

    let doi = doiBrut.replace(/^https?:\/\/doi\.org\//i, '');
    if (!doi) {
      const sourceRecherche = url || texte;
      const matchDoi = sourceRecherche.match(/10\.\d{4,9}\/[-._;()/:A-Z0-9]+/i);
      if (matchDoi) {
        doi = matchDoi[0];
      }
    }

    if (!url && doi) {
      url = 'https://doi.org/' + doi;
    }

    if (!downloadKey && texte) {
      const matchCle = texte.match(/\b\d{7}-\d{15}\b/);
      if (matchCle) {
        downloadKey = matchCle[0];
      }
    }

    return {
      texte: texte,
      doi: doi,
      url: url,
      downloadKey: downloadKey
    };
  }

  /**
   * Retourne les compteurs de meta.completude enrichis des effectifs et % de valeurs manquantes.
   * @param {Object} data
   * @returns {Object}
   */
  function completude(data) {
    const mc =
      estObjetSimple(data) && estObjetSimple(data.meta) && estObjetSimple(data.meta.completude)
        ? clonerProfond(data.meta.completude)
        : {};

    const total = resoudreTotalOccurrences(data);

    let sommeAnnee = 0;
    if (estObjetSimple(data) && Array.isArray(data.par_annee)) {
      for (let i = 0; i < data.par_annee.length; i += 1) {
        const pt = lirePointNumerique(data.par_annee[i], 'annee', 'year');
        if (pt) {
          sommeAnnee += pt.n;
        }
      }
    }

    let sommeMois = 0;
    const serieM = estObjetSimple(data) ? lireSerieMois(data.par_mois) : null;
    if (serieM) {
      for (let i = 0; i < serieM.length; i += 1) {
        sommeMois += serieM[i].n;
      }
    }

    let sommeAltitude = 0;
    if (estObjetSimple(data) && Array.isArray(data.altitude)) {
      for (let i = 0; i < data.altitude.length; i += 1) {
        const pt = lirePointNumerique(data.altitude[i], 'tranche', 'alt');
        if (pt) {
          sommeAltitude += pt.n;
        }
      }
    }

    const luAvecAnnee = lireCompteurCompletude(mc, 'avec_annee', 'occurrences_avec_annee');
    const luAvecMois = lireCompteurCompletude(mc, 'avec_mois', 'occurrences_avec_mois');
    const luAvecAltitude = lireCompteurCompletude(mc, 'avec_altitude', 'occurrences_avec_altitude');

    const luSansAnnee = lireCompteurCompletude(mc, 'sans_annee', 'occurrences_sans_annee');
    const luSansMois = lireCompteurCompletude(mc, 'sans_mois', 'occurrences_sans_mois');
    const luSansAltitude = lireCompteurCompletude(mc, 'sans_altitude', 'occurrences_sans_altitude');

    const avecAnnee = luAvecAnnee !== null ? luAvecAnnee : sommeAnnee;
    const avecMois = luAvecMois !== null ? luAvecMois : sommeMois;
    const avecAltitude = luAvecAltitude !== null ? luAvecAltitude : sommeAltitude;

    const sansAnnee = luSansAnnee !== null ? luSansAnnee : Math.max(0, total - avecAnnee);
    const sansMois = luSansMois !== null ? luSansMois : Math.max(0, total - avecMois);
    const sansAltitude =
      luSansAltitude !== null ? luSansAltitude : Math.max(0, total - avecAltitude);

    return Object.assign({}, mc, {
      occurrences_totales: total,
      avec_annee: avecAnnee,
      sans_annee: sansAnnee,
      pct_sans_annee: pourcentage(sansAnnee, total),
      pct_avec_annee: pourcentage(avecAnnee, total),
      avec_mois: avecMois,
      sans_mois: sansMois,
      pct_sans_mois: pourcentage(sansMois, total),
      pct_avec_mois: pourcentage(avecMois, total),
      avec_altitude: avecAltitude,
      sans_altitude: sansAltitude,
      pct_sans_altitude: pourcentage(sansAltitude, total),
      pct_avec_altitude: pourcentage(avecAltitude, total)
    });
  }

  /**
   * Retourne les espèces principales triées par n décroissant (familles exclues par défaut).
   * @param {Object} data
   * @param {number} [limite=12]
   * @param {boolean} [inclureFamilles=false]
   * @returns {Array<Object>}
   */
  function getTopEspeces(data, limite = 12, inclureFamilles = false) {
    if (!estObjetSimple(data) || !Array.isArray(data.top_especes)) {
      return [];
    }
    if (!estNombreFini(limite) || limite <= 0) {
      return [];
    }
    const filtrees = [];
    for (let i = 0; i < data.top_especes.length; i += 1) {
      const entree = data.top_especes[i];
      if (!estObjetSimple(entree)) {
        continue;
      }
      if (!inclureFamilles && estFamille(entree)) {
        continue;
      }
      filtrees.push(entree);
    }

    filtrees.sort(function (a, b) {
      const diff = (b.n || 0) - (a.n || 0);
      if (diff !== 0) {
        return diff;
      }
      return String(a.nom || '').localeCompare(String(b.nom || ''));
    });

    return clonerProfond(filtrees.slice(0, Math.floor(limite)));
  }

  /**
   * Recherche un taxon par son nom scientifique (insensible à la casse et aux espaces de bord).
   * @param {Object} data
   * @param {string} nom
   * @returns {Object|null}
   */
  function getEspece(data, nom) {
    if (!estObjetSimple(data) || !Array.isArray(data.top_especes) || typeof nom !== 'string') {
      return null;
    }
    const cible = nom.trim().toLowerCase();
    if (cible === '') {
      return null;
    }
    for (let i = 0; i < data.top_especes.length; i += 1) {
      const entree = data.top_especes[i];
      if (estObjetSimple(entree) && typeof entree.nom === 'string') {
        if (entree.nom.trim().toLowerCase() === cible) {
          return clonerProfond(entree);
        }
      }
    }
    return null;
  }

  /**
   * Construit le profil altitudinal [{ tranche, n, pct }] d'une espèce ([] si alt est null).
   * @param {Object} espece
   * @returns {Array<{ tranche: number, n: number, pct: number }>}
   */
  function profilAltitude(espece) {
    if (
      !estObjetSimple(espece) ||
      espece.alt === null ||
      !Array.isArray(espece.alt) ||
      espece.alt.length === 0
    ) {
      return [];
    }
    const tranches = [];
    let totalAlt = 0;
    for (let i = 0; i < espece.alt.length; i += 1) {
      const pt = lirePointNumerique(espece.alt[i], 'tranche', 'alt');
      if (pt) {
        tranches.push({ tranche: pt.cle, n: pt.n });
        totalAlt += pt.n;
      }
    }
    tranches.sort(function (a, b) {
      return a.tranche - b.tranche;
    });
    return tranches.map(function (item) {
      return {
        tranche: item.tranche,
        n: item.n,
        pct: pourcentage(item.n, totalAlt)
      };
    });
  }

  /**
   * Construit le profil mensuel [{ mois (1-12), n, pct }] d'une espèce ([] si mois est null).
   * @param {Object} espece
   * @returns {Array<{ mois: number, n: number, pct: number }>}
   */
  function profilMois(espece) {
    if (!estObjetSimple(espece) || espece.mois === null) {
      return [];
    }
    const serie = lireSerieMois(espece.mois);
    if (!serie) {
      return [];
    }
    let totalMois = 0;
    for (let i = 0; i < serie.length; i += 1) {
      totalMois += serie[i].n;
    }
    return serie.map(function (item) {
      return {
        mois: item.mois,
        n: item.n,
        pct: pourcentage(item.n, totalMois)
      };
    });
  }

  /**
   * Calcule les dénominateurs et indicateurs résumés (altitude et mois) pour une espèce donnée.
   * @param {Object} espece
   * @returns {Object|null}
   */
  function resumeEspece(espece) {
    if (!estObjetSimple(espece)) {
      return null;
    }
    const total = estNombreFini(espece.n) ? espece.n : 0;
    const pAlt = profilAltitude(espece);
    const pMois = profilMois(espece);

    let altitude = {
      avecAltitude: null,
      sansAltitude: null,
      pctAvecAltitude: null,
      trancheMax: null,
      nTrancheMax: null,
      pctTrancheMax: null,
      n2000Plus: null,
      pct2000Plus: null,
      nSous500: null,
      pctSous500: null,
      pctSous500Entier: null
    };

    if (pAlt.length > 0) {
      let totalAlt = 0;
      let n2000Plus = 0;
      let nSous500 = 0;
      let maxN = 0;
      let trancheMax = null;

      for (let i = 0; i < pAlt.length; i += 1) {
        const item = pAlt[i];
        totalAlt += item.n;
        if (item.tranche >= 2000) {
          n2000Plus += item.n;
        }
        if (item.tranche < 500) {
          nSous500 += item.n;
        }
        if (item.n > maxN) {
          maxN = item.n;
          trancheMax = item.tranche;
        }
      }

      altitude = {
        avecAltitude: totalAlt,
        sansAltitude: Math.max(0, total - totalAlt),
        pctAvecAltitude: pourcentage(totalAlt, total),
        trancheMax: trancheMax,
        nTrancheMax: maxN,
        pctTrancheMax: pourcentage(maxN, totalAlt),
        n2000Plus: n2000Plus,
        pct2000Plus: pourcentage(n2000Plus, totalAlt),
        nSous500: nSous500,
        pctSous500: pourcentage(nSous500, totalAlt),
        pctSous500Entier: pourcentageEntier(nSous500, totalAlt)
      };
    }

    let mois = {
      avecMois: null,
      sansMois: null,
      pctAvecMois: null,
      moisMax: null,
      nMoisMax: null,
      pctMoisMax: null,
      nOctNov: null,
      pctOctNov: null,
      pctOctNovEntier: null
    };

    if (pMois.length > 0) {
      let totalMois = 0;
      let nOctNov = 0;
      let maxM = 0;
      let moisMax = null;

      for (let i = 0; i < pMois.length; i += 1) {
        const item = pMois[i];
        totalMois += item.n;
        if (item.mois === 10 || item.mois === 11) {
          nOctNov += item.n;
        }
        if (item.n > maxM) {
          maxM = item.n;
          moisMax = item.mois;
        }
      }

      mois = {
        avecMois: totalMois,
        sansMois: Math.max(0, total - totalMois),
        pctAvecMois: pourcentage(totalMois, total),
        moisMax: moisMax,
        nMoisMax: maxM,
        pctMoisMax: pourcentage(maxM, totalMois),
        nOctNov: nOctNov,
        pctOctNov: pourcentage(nOctNov, totalMois),
        pctOctNovEntier: pourcentageEntier(nOctNov, totalMois)
      };
    }

    return {
      total: total,
      altitude: altitude,
      mois: mois
    };
  }

  /**
   * Compare deux espèces sur leur tranche la plus fréquente, leur saisonnalité et leurs dénominateurs.
   * @param {Object} data
   * @param {string} nomA
   * @param {string} nomB
   * @returns {Object|null}
   */
  function comparerEspeces(data, nomA, nomB) {
    const a = getEspece(data, nomA);
    const b = getEspece(data, nomB);
    if (!a || !b || estFamille(a) || estFamille(b)) {
      return null;
    }

    const resA = resumeEspece(a);
    const resB = resumeEspece(b);

    return {
      a: a,
      b: b,
      altitude: {
        trancheMaxA: resA.altitude.trancheMax,
        trancheMaxB: resB.altitude.trancheMax,
        nTrancheMaxA: resA.altitude.nTrancheMax,
        nTrancheMaxB: resB.altitude.nTrancheMax,
        pctTrancheMaxA: resA.altitude.pctTrancheMax,
        pctTrancheMaxB: resB.altitude.pctTrancheMax,
        avecAltitudeA: resA.altitude.avecAltitude,
        avecAltitudeB: resB.altitude.avecAltitude,
        pctAvecAltitudeA: resA.altitude.pctAvecAltitude,
        pctAvecAltitudeB: resB.altitude.pctAvecAltitude,
        n2000PlusA: resA.altitude.n2000Plus,
        n2000PlusB: resB.altitude.n2000Plus,
        pct2000PlusA: resA.altitude.pct2000Plus,
        pct2000PlusB: resB.altitude.pct2000Plus,
        nSous500A: resA.altitude.nSous500,
        nSous500B: resB.altitude.nSous500,
        pctSous500A: resA.altitude.pctSous500,
        pctSous500B: resB.altitude.pctSous500
      },
      mois: {
        moisMaxA: resA.mois.moisMax,
        moisMaxB: resB.mois.moisMax,
        nMoisMaxA: resA.mois.nMoisMax,
        nMoisMaxB: resB.mois.nMoisMax,
        pctMoisMaxA: resA.mois.pctMoisMax,
        pctMoisMaxB: resB.mois.pctMoisMax,
        avecMoisA: resA.mois.avecMois,
        avecMoisB: resB.mois.avecMois,
        pctAvecMoisA: resA.mois.pctAvecMois,
        pctAvecMoisB: resB.mois.pctAvecMois
      }
    };
  }

  /**
   * Calcule la synthèse exacte des oiseaux détaillés dans top_especes (altitude < 500 m, complétude, oct.-nov.).
   * @param {Object} data
   * @returns {Object}
   */
  function syntheseOiseaux(data) {
    if (!estObjetSimple(data) || !Array.isArray(data.top_especes)) {
      return {
        totalOccurrences: 0,
        avecAltitude: 0,
        pctAvecAltitude: 0,
        pctAvecAltitudeEntier: 0,
        avecMois: 0,
        octNov: 0,
        pctOctNov: 0,
        pctOctNovEntier: 0,
        parEspece: []
      };
    }

    let totalOccurrences = 0;
    let avecAltitude = 0;
    let avecMois = 0;
    let octNov = 0;
    const parEspece = [];

    for (let i = 0; i < data.top_especes.length; i += 1) {
      const esp = data.top_especes[i];
      if (!estOiseau(esp) || !Array.isArray(esp.alt)) {
        continue;
      }
      const res = resumeEspece(esp);
      totalOccurrences += res.total;
      avecAltitude += res.altitude.avecAltitude || 0;
      avecMois += res.mois.avecMois || 0;
      octNov += res.mois.nOctNov || 0;

      parEspece.push({
        nom: esp.nom,
        nom_commun: typeof esp.nom_commun === 'string' ? esp.nom_commun : '',
        nom_commun_incertain: esp.nom_commun_incertain === true,
        statut_biogeo: typeof esp.statut_biogeo === 'string' ? esp.statut_biogeo : '',
        n: res.total,
        avecAltitude: res.altitude.avecAltitude || 0,
        pctAvecAltitude: res.altitude.pctAvecAltitude || 0,
        sous500: res.altitude.nSous500 || 0,
        pctSous500: res.altitude.pctSous500 || 0,
        pctSous500Entier: res.altitude.pctSous500Entier || 0,
        avecMois: res.mois.avecMois || 0,
        octNov: res.mois.nOctNov || 0,
        pctOctNov: res.mois.pctOctNov || 0,
        pctOctNovEntier: res.mois.pctOctNovEntier || 0
      });
    }

    return {
      totalOccurrences: totalOccurrences,
      avecAltitude: avecAltitude,
      pctAvecAltitude: pourcentage(avecAltitude, totalOccurrences),
      pctAvecAltitudeEntier: pourcentageEntier(avecAltitude, totalOccurrences),
      avecMois: avecMois,
      octNov: octNov,
      pctOctNov: pourcentage(octNov, avecMois),
      pctOctNovEntier: pourcentageEntier(octNov, avecMois),
      parEspece: parEspece
    };
  }

  /**
   * Prépare les cellules de carte 0,01° avec intensité normalisée [0, 1] en échelle racine carrée.
   * @param {Object} data
   * @param {'occurrences'|'richesse'} [mode='occurrences']
   * @returns {Array<{ lat: number, lon: number, n: number, richesse: number, valeur: number, intensite: number }>}
   */
  function cellulesCarte(data, mode = 'occurrences') {
    if (mode !== 'occurrences' && mode !== 'richesse') {
      throw new Error(
        'Mode de carte invalide : "' + mode + '". Attendu : "occurrences" ou "richesse".'
      );
    }
    if (!estObjetSimple(data) || !Array.isArray(data.grille) || data.grille.length === 0) {
      return [];
    }

    const cellules = [];
    let maxValeur = 0;
    for (let i = 0; i < data.grille.length; i += 1) {
      const cel = lireCellule(data.grille[i]);
      if (!cel) {
        continue;
      }
      const valeur = mode === 'richesse' ? cel.richesse : cel.n;
      if (valeur > maxValeur) {
        maxValeur = valeur;
      }
      cellules.push({
        lat: cel.lat,
        lon: cel.lon,
        n: cel.n,
        richesse: cel.richesse,
        valeur: valeur
      });
    }

    return cellules.map(function (cel) {
      const intensite =
        maxValeur > 0 && cel.valeur > 0
          ? Math.round(Math.sqrt(cel.valeur / maxValeur) * 10000) / 10000
          : 0;
      return {
        lat: cel.lat,
        lon: cel.lon,
        n: cel.n,
        richesse: cel.richesse,
        valeur: cel.valeur,
        intensite: intensite
      };
    });
  }

  /**
   * Recherche une cellule de grille par coordonnées avec tolérance d'arrondi à 2 décimales.
   * @param {Object} data
   * @param {number} lat
   * @param {number} lon
   * @returns {{ lat: number, lon: number, n: number, richesse: number }|null}
   */
  function celluleA(data, lat, lon) {
    if (
      !estObjetSimple(data) ||
      !Array.isArray(data.grille) ||
      !estNombreFini(lat) ||
      !estNombreFini(lon)
    ) {
      return null;
    }
    const latCenti = Math.round(lat * 100);
    const lonCenti = Math.round(lon * 100);

    for (let i = 0; i < data.grille.length; i += 1) {
      const cel = lireCellule(data.grille[i]);
      if (
        cel &&
        Math.round(cel.lat * 100) === latCenti &&
        Math.round(cel.lon * 100) === lonCenti
      ) {
        return cel;
      }
    }
    return null;
  }

  /**
   * Retourne les 5 séries globales (parAnnee, parMois, altitude, regnes, classes) enrichies de pct.
   * @param {Object} data
   * @returns {{ parAnnee: Array, parMois: Array, altitude: Array, regnes: Array, classes: Array }}
   */
  function seriesGlobales(data) {
    if (!estObjetSimple(data)) {
      return { parAnnee: [], parMois: [], altitude: [], regnes: [], classes: [] };
    }

    const totalOccurrences = resoudreTotalOccurrences(data);

    // 1. Série annuelle
    const anneesBrutes = [];
    let totalAnnee = 0;
    if (Array.isArray(data.par_annee)) {
      for (let i = 0; i < data.par_annee.length; i += 1) {
        const pt = lirePointNumerique(data.par_annee[i], 'annee', 'year');
        if (pt) {
          anneesBrutes.push({ annee: pt.cle, n: pt.n });
          totalAnnee += pt.n;
        }
      }
    }
    anneesBrutes.sort(function (a, b) {
      return a.annee - b.annee;
    });
    const parAnnee = anneesBrutes.map(function (item) {
      return {
        annee: item.annee,
        n: item.n,
        pct: pourcentage(item.n, totalAnnee)
      };
    });

    // 2. Série mensuelle
    const serieM = lireSerieMois(data.par_mois) || [];
    let totalMois = 0;
    for (let i = 0; i < serieM.length; i += 1) {
      totalMois += serieM[i].n;
    }
    const parMois = serieM.map(function (item) {
      return {
        mois: item.mois,
        n: item.n,
        pct: pourcentage(item.n, totalMois)
      };
    });

    // 3. Série altitudinale
    const altitudesBrutes = [];
    let totalAltitude = 0;
    if (Array.isArray(data.altitude)) {
      for (let i = 0; i < data.altitude.length; i += 1) {
        const pt = lirePointNumerique(data.altitude[i], 'tranche', 'alt');
        if (pt) {
          altitudesBrutes.push({ tranche: pt.cle, n: pt.n });
          totalAltitude += pt.n;
        }
      }
    }
    altitudesBrutes.sort(function (a, b) {
      return a.tranche - b.tranche;
    });
    const altitude = altitudesBrutes.map(function (item) {
      return {
        tranche: item.tranche,
        n: item.n,
        pct: pourcentage(item.n, totalAltitude)
      };
    });

    // 4. Règnes (rapportés au total des occurrences du jeu)
    const sourceRegnes = Array.isArray(data.kingdoms)
      ? data.kingdoms
      : Array.isArray(data.regnes)
        ? data.regnes
        : [];
    const regnesBruts = [];
    let sommeRegnes = 0;
    for (let i = 0; i < sourceRegnes.length; i += 1) {
      const pt = lirePointTaxon(sourceRegnes[i]);
      if (pt) {
        regnesBruts.push(pt);
        sommeRegnes += pt.n;
      }
    }
    const denomRegnes = totalOccurrences > 0 ? totalOccurrences : sommeRegnes;
    const regnes = regnesBruts.map(function (item) {
      return {
        nom: item.nom,
        n: item.n,
        pct: pourcentage(item.n, denomRegnes)
      };
    });

    // 5. Classes (top 10, rapportées au total des occurrences du jeu)
    const classesBrutes = [];
    let sommeClasses = 0;
    if (Array.isArray(data.classes)) {
      for (let i = 0; i < data.classes.length; i += 1) {
        const pt = lirePointTaxon(data.classes[i]);
        if (pt) {
          classesBrutes.push(pt);
          sommeClasses += pt.n;
        }
      }
    }
    const denomClasses = totalOccurrences > 0 ? totalOccurrences : sommeClasses;
    const classes = classesBrutes.map(function (item) {
      return {
        nom: item.nom,
        n: item.n,
        pct: pourcentage(item.n, denomClasses)
      };
    });

    return {
      parAnnee: parAnnee,
      parMois: parMois,
      altitude: altitude,
      regnes: regnes,
      classes: classes
    };
  }

  const FournaiseData = Object.freeze({
    validerDonnees: validerDonnees,
    chargerDepuisObjet: chargerDepuisObjet,
    chargerDepuisURL: chargerDepuisURL,
    citationGBIF: citationGBIF,
    completude: completude,
    getTopEspeces: getTopEspeces,
    getEspece: getEspece,
    profilAltitude: profilAltitude,
    profilMois: profilMois,
    resumeEspece: resumeEspece,
    comparerEspeces: comparerEspeces,
    syntheseOiseaux: syntheseOiseaux,
    cellulesCarte: cellulesCarte,
    celluleA: celluleA,
    seriesGlobales: seriesGlobales,
    formaterNombre: formaterNombre,
    pourcentage: pourcentage,
    pourcentageEntier: pourcentageEntier,
    estFamille: estFamille
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FournaiseData;
  }
  if (root) {
    root.FournaiseData = FournaiseData;
  }
})(
  typeof globalThis !== 'undefined'
    ? globalThis
    : typeof window !== 'undefined'
      ? window
      : this
);
