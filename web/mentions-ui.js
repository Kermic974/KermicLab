// Saisie à @mentions (sprint « Lia et l'équipe », lot 2) : liste d'agents et de groupes sous le champ, au modèle
// « combobox » de l'ARIA (flèches, Entrée ou Tab pour choisir, Échap pour fermer), et rangée des destinataires reconnus
// au-dessus du champ. La logique (suggestions, insertion, analyse) est dans web/agents.js.

import { analyserMentions, insererMention, mentionEnCours, suggestionsMention } from "./agents.js";

let compteur = 0;

/**
 * Branche un champ (input ou textarea). `options` : registre() (null tant qu'il n'est pas chargé), libelle(suggestion)
 * → { nom, detail, portrait }, classe() et bouton (facultatifs), textes : { liste, destinataires, retirer }.
 * À appeler avant les autres écouteurs `keydown` du champ : une touche utilisée par la liste ne les atteint pas.
 */
export function brancherMentions(champ, options) {
  const n = ++compteur;
  const liste = document.createElement("ul");
  liste.id = `mentions-liste-${n}`;
  liste.className = "mentions-liste";
  liste.setAttribute("role", "listbox");
  liste.hidden = true;
  const rangee = document.createElement("div");
  rangee.className = "mentions-destinataires";
  rangee.hidden = true;
  champ.setAttribute("role", "combobox");
  champ.setAttribute("aria-autocomplete", "list");
  champ.setAttribute("aria-expanded", "false");
  champ.setAttribute("aria-controls", liste.id);
  const parent = champ.closest("form") ?? champ.parentElement;
  const bouton = options.bouton;
  bouton?.setAttribute("aria-controls", liste.id);
  bouton?.setAttribute("aria-expanded", "false");
  parent.classList.add("avec-mentions");
  parent.append(liste);
  parent.before(rangee);

  let suggestions = [];
  let active = -1;

  const fermer = () => {
    liste.hidden = true;
    liste.replaceChildren();
    suggestions = [];
    active = -1;
    champ.setAttribute("aria-expanded", "false");
    bouton?.setAttribute("aria-expanded", "false");
    champ.removeAttribute("aria-activedescendant");
  };

  const marquer = (i) => {
    active = i;
    [...liste.children].forEach((li, j) => li.setAttribute("aria-selected", String(j === i)));
    if (i >= 0) {
      champ.setAttribute("aria-activedescendant", liste.children[i].id);
      liste.children[i].scrollIntoView?.({ block: "nearest" });
    } else champ.removeAttribute("aria-activedescendant");
  };

  const choisir = (i) => {
    const s = suggestions[i];
    if (!s) return;
    const { texte, curseur } = insererMention(champ.value, champ.selectionStart ?? champ.value.length, s.mention);
    if (champ.maxLength >= 0 && texte.length > champ.maxLength) { fermer(); return; }
    champ.value = texte;
    champ.setSelectionRange?.(curseur, curseur);
    champ.dispatchEvent(new Event("input", { bubbles: true }));
    fermer();
    champ.focus();
  };

  const majDestinataires = () => {
    const registre = options.registre();
    if (!registre) { rangee.hidden = true; return; }
    const { agents, groupes, explicite } = analyserMentions(champ.value, registre);
    rangee.replaceChildren();
    rangee.hidden = !explicite;
    if (!explicite) return;
    const titre = document.createElement("span");
    titre.className = "mentions-a";
    titre.textContent = options.textes.destinataires;
    rangee.append(titre);
    for (const s of [...agents.map((id) => ({ type: "agent", id })), ...groupes.map((id) => ({ type: "groupe", id }))]) {
      const { nom, portrait } = options.libelle(s);
      const pastille = document.createElement("span");
      pastille.className = `mention-pastille mention-${s.type}`;
      if (portrait) {
        const img = document.createElement("img");
        img.src = portrait; img.alt = ""; img.width = 20; img.height = 20; img.decoding = "async";
        pastille.append(img);
      }
      pastille.append(document.createTextNode(nom));
      rangee.append(pastille);
    }
  };

  const ouvrir = () => {
    const registre = options.registre();
    const enCours = registre ? mentionEnCours(champ.value, champ.selectionStart ?? champ.value.length) : null;
    if (!enCours) { fermer(); return; }
    suggestions = suggestionsMention(enCours.prefixe, registre, { classe: options.classe?.() ?? null });
    if (!suggestions.length) { fermer(); return; }
    liste.replaceChildren(...suggestions.map((s, i) => {
      const { nom, detail, portrait } = options.libelle(s);
      const li = document.createElement("li");
      li.id = `${liste.id}-${i}`;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", "false");
      li.dataset.mention = s.mention;
      if (portrait) {
        const img = document.createElement("img");
        img.src = portrait; img.alt = ""; img.width = 32; img.height = 32; img.loading = "lazy"; img.decoding = "async";
        li.append(img);
      }
      const corps = document.createElement("span");
      const fort = document.createElement("strong");
      fort.textContent = nom;
      const code = document.createElement("span");
      code.className = "mention-code";
      code.textContent = `@${s.mention}`;
      corps.append(fort, " ", code);
      if (detail) {
        const p = document.createElement("span");
        p.className = "mention-detail";
        p.textContent = detail;
        corps.append(p);
      }
      li.append(corps);
      // mousedown : le choix précède la perte du focus du champ.
      li.addEventListener("mousedown", (e) => { e.preventDefault(); choisir(i); });
      return li;
    }));
    liste.setAttribute("aria-label", options.textes.liste);
    liste.hidden = false;
    champ.setAttribute("aria-expanded", "true");
    bouton?.setAttribute("aria-expanded", "true");
    marquer(0);
  };

  bouton?.addEventListener("click", () => {
    if (!options.registre()) return;
    const debut = champ.selectionStart ?? champ.value.length;
    const fin = champ.selectionEnd ?? debut;
    if (debut === fin && mentionEnCours(champ.value, debut)) {
      champ.focus();
      ouvrir();
      return;
    }
    const avant = champ.value.slice(0, debut);
    const prefixe = mentionEnCours(`${avant}@`, debut + 1) ? "" : " ";
    const suffixe = /^[A-Za-zÀ-ÿ0-9-]/.test(champ.value.slice(fin)) ? " " : "";
    const ajout = `${prefixe}@${suffixe}`;
    if (champ.maxLength >= 0 && champ.value.length - (fin - debut) + ajout.length > champ.maxLength) return;
    champ.setRangeText(ajout, debut, fin);
    const curseur = debut + prefixe.length + 1;
    champ.setSelectionRange(curseur, curseur);
    champ.focus();
    champ.dispatchEvent(new Event("input", { bubbles: true }));
  });

  champ.addEventListener("input", () => { ouvrir(); majDestinataires(); });
  champ.addEventListener("click", ouvrir);
  let fermetureDifferee;
  const annulerFermeture = () => clearTimeout(fermetureDifferee);
  champ.addEventListener("focus", annulerFermeture);
  champ.addEventListener("blur", () => {
    annulerFermeture();
    fermetureDifferee = setTimeout(fermer, 120);
  });
  champ.addEventListener("keydown", (e) => {
    if (liste.hidden || e.isComposing) return;
    const traite = { ArrowDown: () => marquer((active + 1) % suggestions.length), ArrowUp: () => marquer((active - 1 + suggestions.length) % suggestions.length),
      Enter: () => choisir(active), Tab: () => choisir(active), Escape: fermer }[e.key];
    if (!traite) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    traite();
  });

  return {
    /** Mentions du texte courant, puis remise à zéro de la rangée (après l'envoi). */
    analyser: () => { const r = options.registre(); return r ? analyserMentions(champ.value, r) : null; },
    reinitialiser: () => { fermer(); rangee.hidden = true; rangee.replaceChildren(); },
    rafraichir: majDestinataires
  };
}
