#!/usr/bin/env node
// Avatars vectoriels de l'équipe professorale (ADR 0047, docs/chantiers/equipe-professorale.md §8).
// Génère web/equipe/<id>.svg à partir des descriptions ci-dessous : même gabarit pour les 22 professeurs
// (buste, fond coloré par étape, pastille de matière). Usage : node scripts/generer-avatars-equipe.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..");
const DOSSIER = join(RACINE, "web", "equipe");

const FONDS = { primaire: "#FFE3A3", college: "#BFE6DF", lycee: "#CFD6F5" };
const PEAUX = { p1: "#F6D2B8", p2: "#EDBE98", p3: "#D9A06F", p4: "#B97A4C", p5: "#8D5A36", p6: "#6A4026" };
const CHEVEUX = {
  noir: "#231A16", brunfonce: "#3B2A20", chatain: "#6B4A2E", chatainclair: "#8C6A45", auburn: "#8A3F22",
  blond: "#D9B56A", roux: "#B5532A", gris: "#9A9590", blanc: "#E6E2DC"
};

/** Professeurs : id, nom affiché (title SVG), étape, peau, cheveux (style, couleur), tenue, accessoires, matière. */
export const PROFESSEURS = [
  { id: "prof-cp", titre: "Léa, professeure de CP", etape: "primaire", peau: "p3", coiffure: "chignonBoucle", cheveux: "brunfonce", haut: "#E0A526", col: "v", dessous: "#FFFFFF", matiere: "crayon" },
  { id: "prof-ce1", titre: "Noé, professeur de CE1", etape: "primaire", peau: "p1", coiffure: "court", cheveux: "chatainclair", barbe: "courte", haut: "#6F95C4", col: "chemise", matiere: "crayon" },
  { id: "prof-ce2", titre: "Jade, professeure de CE2", etape: "primaire", peau: "p2", coiffure: "carre", cheveux: "noir", haut: "#F08A6E", col: "rond", matiere: "crayon" },
  { id: "prof-cm1", titre: "Sami, professeur de CM1", etape: "primaire", peau: "p3", coiffure: "court", cheveux: "noir", barbe: "ombre", haut: "#4E9A6B", col: "rond", matiere: "crayon" },
  { id: "prof-cm2", titre: "Lina, professeure de CM2", etape: "primaire", peau: "p5", coiffure: "afroCourt", cheveux: "noir", haut: "#8E2F45", col: "v", dessous: "#8E2F45", matiere: "crayon" },

  { id: "prof-college-maths", titre: "Professeur de mathématiques au collège", etape: "college", peau: "p4", coiffure: "court", cheveux: "gris", lunettes: "rect", haut: "#2F4A7A", col: "polo", matiere: "maths" },
  { id: "prof-college-francais", titre: "Professeure de français au collège", etape: "college", peau: "p1", coiffure: "milong", cheveux: "auburn", lunettes: "rond", haut: "#EFE6D2", col: "roule", matiere: "francais" },
  { id: "prof-college-histoire-geo", titre: "Professeur d'histoire-géographie au collège", etape: "college", peau: "p2", coiffure: "ondule", cheveux: "brunfonce", barbe: "courte", haut: "#D8C7A5", col: "chemise", matiere: "globe" },
  { id: "prof-college-svt", titre: "Professeure de SVT au collège", etape: "college", peau: "p4", coiffure: "tresses", cheveux: "noir", haut: "#6E7F45", col: "chemise", matiere: "feuille" },
  { id: "prof-college-physique-chimie", titre: "Professeur de physique-chimie au collège", etape: "college", peau: "p2", coiffure: "court", cheveux: "noir", haut: "#A9ADB3", col: "zip", matiere: "fiole" },
  { id: "prof-college-technologie", titre: "Professeure de technologie au collège", etape: "college", peau: "p1", coiffure: "pixie", cheveux: "blond", taches: true, haut: "#22706E", col: "capuche", matiere: "engrenage" },
  { id: "prof-college-anglais", titre: "Professeur d'anglais au collège", etape: "college", peau: "p6", coiffure: "twists", cheveux: "noir", haut: "#E3B23C", col: "chemise", sousChemise: "#FFFFFF", matiere: "bulle" },
  { id: "prof-college-arts", titre: "Professeure d'arts plastiques et de musique au collège", etape: "college", peau: "p2", coiffure: "long", cheveux: "noir", haut: "#B85A2B", col: "v", dessous: "#F3E9DC", matiere: "note" },
  { id: "prof-college-eps", titre: "Professeur d'EPS au collège", etape: "college", peau: "p3", coiffure: "court", cheveux: "chatain", haut: "#273A63", col: "zip", matiere: "ballon" },

  { id: "prof-lycee-maths", titre: "Professeure de mathématiques au lycée", etape: "lycee", peau: "p3", coiffure: "chignonBas", cheveux: "brunfonce", haut: "#3A3D44", col: "blazer", dessous: "#FFFFFF", matiere: "maths" },
  { id: "prof-lycee-francais", titre: "Professeur de français au lycée", etape: "lycee", peau: "p1", coiffure: "court", cheveux: "blanc", barbe: "pleine", barbeCouleur: "blanc", haut: "#3F5B3A", col: "blazer", dessous: "#EDE6D8", matiere: "francais" },
  { id: "prof-lycee-philosophie", titre: "Professeure de philosophie au lycée", etape: "lycee", peau: "p5", coiffure: "afroCourt", cheveux: "gris", haut: "#6B3A5E", col: "rond", matiere: "ampoule" },
  { id: "prof-lycee-histoire-geo", titre: "Professeur d'histoire-géographie au lycée", etape: "lycee", peau: "p4", coiffure: "boucles", cheveux: "noir", haut: "#A9C6E8", col: "chemise", matiere: "globe" },
  { id: "prof-lycee-ses", titre: "Professeure de SES au lycée", etape: "lycee", peau: "p1", coiffure: "milong", cheveux: "chatain", haut: "#25365E", col: "blazer", dessous: "#FFFFFF", rayures: true, matiere: "graphique" },
  { id: "prof-lycee-svt", titre: "Professeur de SVT au lycée", etape: "lycee", peau: "p6", coiffure: "rase", cheveux: "noir", barbe: "courte", barbeCouleur: "gris", haut: "#8FA98A", col: "chemise", matiere: "feuille" },
  { id: "prof-lycee-physique-chimie", titre: "Professeure de physique-chimie au lycée", etape: "lycee", peau: "p3", coiffure: "queue", cheveux: "noir", lunettes: "fines", haut: "#8B8F96", col: "rond", matiere: "fiole" },
  { id: "prof-lycee-anglais", titre: "Professeur d'anglais au lycée", etape: "lycee", peau: "p1", coiffure: "court", cheveux: "roux", taches: true, haut: "#2D3E6E", col: "rond", matiere: "bulle" }
];

// Ombre d'une couleur : mélange avec du noir (f entre 0 et 1).
function ombre(hex, f = 0.18) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * (1 - f)));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

// --- Coiffures : [arrière (derrière la tête), avant (par-dessus)] ---
const CALOTTE = "M66 96 C62 58 84 48 100 48 C118 48 140 58 134 96 C130 78 118 66 100 66 C84 66 70 78 66 96 Z";
function coiffure(style, c) {
  const f = `fill="${c}"`;
  const o = `fill="${ombre(c, 0.25)}"`;
  switch (style) {
    case "court":
      return ["", `<path ${f} d="${CALOTTE}"/><path ${o} opacity=".35" d="M78 62 C90 56 112 56 124 64 C112 60 92 60 78 66 Z"/>`];
    case "pixie":
      return ["", `<path ${f} d="M64 98 C58 56 86 46 102 47 C124 48 142 62 135 96 C132 84 126 76 118 72 C106 80 86 82 70 80 C67 86 66 92 64 98 Z"/>`];
    case "rase":
      return ["", `<path ${f} opacity=".55" d="M68 88 C68 62 84 54 100 54 C116 54 132 62 132 88 C126 72 114 66 100 66 C86 66 74 72 68 88 Z"/>`];
    case "ondule":
      return ["", `<path ${f} d="M65 98 C58 62 80 46 100 46 C122 46 144 60 135 98 C133 88 128 80 122 76 C118 82 112 76 106 80 C100 74 94 80 88 76 C82 80 76 76 72 82 C68 86 66 92 65 98 Z"/>`];
    case "boucles": {
      const pts = [[70, 84, 10], [74, 70, 11], [84, 58, 12], [98, 53, 12], [112, 56, 12], [124, 64, 11], [131, 78, 10], [132, 90, 8], [68, 94, 8]];
      return ["", pts.map(([x, y, r]) => `<circle ${f} cx="${x}" cy="${y}" r="${r}"/>`).join("")];
    }
    case "afroCourt":
      return [`<ellipse ${f} cx="100" cy="78" rx="44" ry="36"/>`, `<path ${f} d="M64 92 C62 64 80 52 100 52 C120 52 138 64 136 92 C130 74 116 68 100 68 C84 68 70 74 64 92 Z"/>`];
    case "twists": {
      let s = "";
      for (let i = 0; i < 9; i++) {
        const x = 70 + i * 7.5;
        const y = 58 + Math.abs(4 - i) * 3;
        s += `<ellipse ${f} cx="${x}" cy="${y}" rx="5" ry="12" transform="rotate(${(i - 4) * 7} ${x} ${y})"/>`;
      }
      return ["", `<path ${f} d="${CALOTTE}"/>${s}`];
    }
    case "carre":
      return [`<path ${f} d="M60 96 C56 54 144 54 140 96 L142 128 C132 132 124 128 122 116 L78 116 C76 128 68 132 58 128 Z"/>`,
        `<path ${f} d="M64 100 C60 58 86 48 102 48 C124 48 142 60 136 100 C134 84 128 76 122 74 C108 78 86 78 72 74 C68 80 66 90 64 100 Z"/>`];
    case "milong":
      return [`<path ${f} d="M60 96 C56 52 144 52 140 96 L144 146 C130 150 124 144 124 128 L76 128 C76 144 70 150 56 146 Z"/>`,
        `<path ${f} d="M64 104 C58 58 84 46 104 47 C126 48 144 62 136 104 C134 86 128 74 118 68 C104 78 82 84 70 84 C66 90 65 96 64 104 Z"/>`];
    case "long":
      return [`<path ${f} d="M58 96 C52 50 148 50 142 96 L148 170 C134 176 124 168 124 140 L76 140 C76 168 66 176 52 170 Z"/>`,
        `<path ${f} d="M64 104 C58 58 84 46 100 46 C120 46 142 58 136 104 C132 82 122 70 104 66 C96 76 80 84 68 86 C66 92 65 98 64 104 Z"/>`];
    case "tresses": {
      let s = "";
      for (const x of [62, 70, 130, 138]) for (let y = 104; y < 168; y += 9) s += `<ellipse ${f} cx="${x}" cy="${y}" rx="4.5" ry="5.5"/>`;
      return [s, `<path ${f} d="${CALOTTE}"/><path ${o} opacity=".4" d="M80 56 L84 66 M92 52 L94 64 M106 52 L106 64 M118 56 L116 66" stroke="${ombre(c, 0.35)}" stroke-width="2"/>`];
    }
    case "queue":
      return [`<path ${f} d="M128 70 C150 74 154 104 146 128 C144 110 138 94 126 86 Z"/>`,
        `<path ${f} d="M66 98 C60 58 84 48 100 48 C118 48 140 58 134 98 C130 80 118 68 100 68 C84 68 70 80 66 98 Z"/><circle fill="${ombre(c, 0.4)}" cx="131" cy="76" r="4"/>`];
    case "chignonBoucle":
      return [`<circle ${f} cx="100" cy="44" r="15"/><circle ${f} cx="90" cy="40" r="9"/><circle ${f} cx="110" cy="40" r="9"/>`,
        `<path ${f} d="M65 98 C60 58 84 48 100 48 C118 48 140 58 135 98 C130 78 118 66 100 66 C84 66 70 78 65 98 Z"/><circle ${f} cx="66" cy="96" r="5"/><circle ${f} cx="134" cy="96" r="5"/>`];
    case "chignonBas":
      return [`<circle ${f} cx="100" cy="128" r="14"/>`,
        `<path ${f} d="M66 100 C60 58 84 48 100 48 C118 48 140 58 134 100 C130 80 118 66 100 66 C84 66 70 80 66 100 Z"/><path stroke="${ombre(c, 0.35)}" stroke-width="1.5" fill="none" d="M100 50 C96 56 92 62 88 68"/>`];
    default:
      throw new Error(`coiffure inconnue : ${style}`);
  }
}

function barbe(type, c) {
  if (!type) return "";
  if (type === "ombre") return `<path fill="${c}" opacity=".22" d="M70 104 C72 128 88 136 100 136 C112 136 128 128 130 104 C126 120 114 126 100 126 C86 126 74 120 70 104 Z"/>`;
  const bas = type === "pleine" ? 144 : 138;
  return `<path fill="${c}" d="M69 100 C70 126 86 ${bas} 100 ${bas} C114 ${bas} 130 126 131 100 C128 116 118 122 112 120 C106 116 94 116 88 120 C82 122 72 116 69 100 Z"/>` +
    `<path fill="${c}" d="M88 114 C94 110 106 110 112 114 C106 116 94 116 88 114 Z"/>`;
}

function lunettes(type) {
  if (!type) return "";
  const t = `fill="none" stroke="#2B2B2B" stroke-width="${type === "fines" ? 1.4 : 2.2}"`;
  const verres = type === "rond"
    ? `<circle ${t} cx="87" cy="98" r="9"/><circle ${t} cx="113" cy="98" r="9"/>`
    : `<rect ${t} x="76" y="91" width="21" height="14" rx="${type === "fines" ? 6 : 3}"/><rect ${t} x="103" y="91" width="21" height="14" rx="${type === "fines" ? 6 : 3}"/>`;
  return `${verres}<path ${t} d="M96 97 Q100 94 104 97"/>`;
}

function tenue(p) {
  const h = p.haut;
  const corps = `<path fill="${h}" d="M30 200 C30 164 58 148 100 148 C142 148 170 164 170 200 Z"/>`;
  const sombre = ombre(h, 0.2);
  switch (p.col) {
    case "rond": return corps + `<path fill="${sombre}" d="M84 150 C88 160 112 160 116 150 C112 156 88 156 84 150 Z"/>`;
    case "roule": return corps + `<rect fill="${sombre}" x="84" y="138" width="32" height="16" rx="7"/>`;
    case "v": return corps + `<path fill="${p.dessous ?? "#FFFFFF"}" d="M86 149 L100 176 L114 149 Z"/><path fill="none" stroke="${sombre}" stroke-width="3" d="M86 149 L100 176 L114 149"/>`;
    case "chemise":
      return corps + (p.sousChemise ? `<path fill="${p.sousChemise}" d="M88 149 L100 164 L112 149 Z"/>` : `<path fill="${sombre}" d="M90 150 L100 162 L110 150 Z"/>`) +
        `<path fill="${ombre(h, 0.08)}" stroke="${sombre}" stroke-width="1.5" d="M84 146 L100 162 L92 170 Z M116 146 L100 162 L108 170 Z"/>`;
    case "polo": return corps + `<path fill="${ombre(h, 0.08)}" stroke="${sombre}" stroke-width="1.5" d="M84 146 L100 160 L92 168 Z M116 146 L100 160 L108 168 Z"/><path stroke="${sombre}" stroke-width="2" d="M100 160 L100 178"/>`;
    case "zip": return corps + `<path fill="${sombre}" d="M86 142 L114 142 L112 154 L88 154 Z"/><path stroke="#D9D9D9" stroke-width="2" d="M100 146 L100 200"/>`;
    case "capuche": return `<path fill="${sombre}" d="M50 176 C50 150 72 140 100 140 C128 140 150 150 150 176 Z"/>` + corps + `<path fill="${sombre}" d="M84 150 C88 160 112 160 116 150 C112 156 88 156 84 150 Z"/><path stroke="#EDEDED" stroke-width="2" d="M92 156 L90 176 M108 156 L110 176"/>`;
    case "blazer": {
      let dessous = `<path fill="${p.dessous ?? "#FFFFFF"}" d="M82 148 L100 200 L118 148 Z"/>`;
      if (p.rayures) dessous += [158, 168, 178, 188].map((y) => `<path stroke="${ombre(h, 0.05)}" stroke-width="2.5" d="M${86 + (y - 148) * 0.33} ${y} L${114 - (y - 148) * 0.33} ${y}"/>`).join("");
      return corps + dessous + `<path fill="${ombre(h, 0.1)}" d="M80 148 L100 200 L90 200 L72 158 Z M120 148 L100 200 L110 200 L128 158 Z"/>`;
    }
    default: throw new Error(`col inconnu : ${p.col}`);
  }
}

// Pastille de matière (en bas à droite), dessinée en formes simples.
export const ICONES = {
  crayon: `<path fill="#F2C14E" d="M-9 7 L5 -7 L9 -3 L-5 11 Z"/><path fill="#F4D7B5" d="M-9 7 L-5 11 L-11 13 Z"/><path fill="#E07A5F" d="M5 -7 L7 -9 L11 -5 L9 -3 Z"/>`,
  maths: `<path stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" d="M-9 -4 L-1 -4 M-5 -8 L-5 0 M2 3 L10 11 M10 3 L2 11"/>`,
  francais: `<path fill="#FFFFFF" d="M-11 -7 C-5 -9 -1 -8 0 -6 C1 -8 5 -9 11 -7 L11 9 C5 7 1 8 0 10 C-1 8 -5 7 -11 9 Z"/><path stroke="#5A6A8A" stroke-width="1.2" d="M0 -6 L0 10"/>`,
  globe: `<circle fill="none" stroke="#FFFFFF" stroke-width="2.2" cx="0" cy="0" r="10"/><path fill="none" stroke="#FFFFFF" stroke-width="1.6" d="M-10 0 L10 0 M0 -10 C-6 -4 -6 4 0 10 C6 4 6 -4 0 -10"/>`,
  feuille: `<path fill="#FFFFFF" d="M-9 9 C-10 -4 -2 -10 10 -10 C10 2 4 10 -9 9 Z"/><path stroke="#4E8A55" stroke-width="1.6" d="M-9 9 L5 -5"/>`,
  fiole: `<path fill="#FFFFFF" d="M-4 -11 L4 -11 L4 -3 L10 9 C11 11 10 12 8 12 L-8 12 C-10 12 -11 11 -10 9 L-4 -3 Z"/><path fill="#7FC8A9" d="M-7 5 L7 5 L9 9 C10 11 9 11 8 11 L-8 11 C-9 11 -10 11 -9 9 Z"/>`,
  engrenage: `<g fill="#FFFFFF">${[0, 45, 90, 135].map((a) => `<rect x="-2.5" y="-12" width="5" height="24" rx="1" transform="rotate(${a})"/>`).join("")}<circle r="8"/></g><circle fill="#2C6E6A" r="3.5"/>`,
  bulle: `<path fill="#FFFFFF" d="M-11 -8 C-11 -10 -10 -11 -8 -11 L8 -11 C10 -11 11 -10 11 -8 L11 3 C11 5 10 6 8 6 L-2 6 L-8 11 L-7 6 L-8 6 C-10 6 -11 5 -11 3 Z"/><circle fill="#5A6A8A" cx="-5" cy="-2.5" r="1.6"/><circle fill="#5A6A8A" cx="0" cy="-2.5" r="1.6"/><circle fill="#5A6A8A" cx="5" cy="-2.5" r="1.6"/>`,
  note: `<path fill="#FFFFFF" d="M-3 -11 L9 -13 L9 5 C9 8 6 10 3 9 C1 8 1 5 4 4 C5 3.6 6 3.6 7 4 L7 -7 L-1 -6 L-1 8 C-1 11 -4 13 -7 12 C-9 11 -9 8 -6 7 C-5 6.6 -4 6.6 -3 7 Z"/>`,
  ballon: `<circle fill="#FFFFFF" r="11"/><path fill="#2F3B52" d="M0 -5 L5 -1 L3 5 L-3 5 L-5 -1 Z"/><path stroke="#2F3B52" stroke-width="1.2" d="M0 -5 L0 -11 M5 -1 L10 -4 M3 5 L6 10 M-3 5 L-6 10 M-5 -1 L-10 -4"/>`,
  ampoule: `<path fill="#FFFFFF" d="M0 -12 C7 -12 11 -7 11 -2 C11 3 6 5 5 9 L-5 9 C-6 5 -11 3 -11 -2 C-11 -7 -7 -12 0 -12 Z"/><rect fill="#FFFFFF" x="-4.5" y="10" width="9" height="3" rx="1"/>`,
  graphique: `<rect fill="#FFFFFF" x="-10" y="0" width="5" height="10"/><rect fill="#FFFFFF" x="-2.5" y="-5" width="5" height="15"/><rect fill="#FFFFFF" x="5" y="-10" width="5" height="20"/>`
};
const COULEUR_PASTILLE = { primaire: "#E07A5F", college: "#2C6E6A", lycee: "#4B5A9A" };

/** Avatar d'un professeur ; `fond`, `pastille`, `icone` et `nature` permettent de dessiner les autres agents (scripts/generer-avatars-agents.mjs). */
export function avatarSvg(p) {
  const peau = PEAUX[p.peau];
  const cheveux = CHEVEUX[p.cheveux];
  const [arriere, avant] = coiffure(p.coiffure, cheveux);
  const sourcils = ombre(cheveux === CHEVEUX.blanc || cheveux === CHEVEUX.gris ? "#7A746E" : cheveux, 0.1);
  const traits = ombre(peau, 0.35);
  const taches = p.taches ? [[82, 108], [86, 111], [79, 112], [118, 108], [114, 111], [121, 112]].map(([x, y]) => `<circle fill="${ombre(peau, 0.25)}" cx="${x}" cy="${y}" r="1"/>`).join("") : "";
  const idTitre = `titre-${p.id}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400" role="img" aria-labelledby="${idTitre}">` +
    `<title id="${idTitre}">${p.titre} (avatar dessiné, ${p.nature ?? "professeur numérique"})</title>` +
    `<defs><clipPath id="c-${p.id}"><circle cx="100" cy="100" r="100"/></clipPath></defs>` +
    `<g clip-path="url(#c-${p.id})">` +
    `<rect width="200" height="200" fill="${p.fond ?? FONDS[p.etape]}"/>` +
    `<circle cx="100" cy="100" r="78" fill="#FFFFFF" opacity=".25"/>` +
    arriere +
    `<rect fill="${ombre(peau, 0.12)}" x="87" y="122" width="26" height="34" rx="10"/>` +
    tenue(p) +
    `<circle fill="${peau}" cx="67" cy="101" r="7.5"/><circle fill="${peau}" cx="133" cy="101" r="7.5"/>` +
    `<ellipse fill="${peau}" cx="100" cy="96" rx="33" ry="39"/>` +
    barbe(p.barbe, CHEVEUX[p.barbeCouleur ?? p.cheveux]) +
    `<ellipse fill="#E8857A" opacity=".22" cx="80" cy="112" rx="7" ry="4"/><ellipse fill="#E8857A" opacity=".22" cx="120" cy="112" rx="7" ry="4"/>` +
    taches +
    `<path fill="none" stroke="${sourcils}" stroke-width="2.6" stroke-linecap="round" d="M79 87 Q86 83 93 86 M107 86 Q114 83 121 87"/>` +
    `<circle fill="#2A211C" cx="87" cy="98" r="3.4"/><circle fill="#2A211C" cx="113" cy="98" r="3.4"/>` +
    `<circle fill="#FFFFFF" cx="88.2" cy="96.8" r="1.1"/><circle fill="#FFFFFF" cx="114.2" cy="96.8" r="1.1"/>` +
    `<path fill="none" stroke="${traits}" stroke-width="2" stroke-linecap="round" d="M100 101 Q97 108 100 110"/>` +
    `<path fill="#FFFFFF" stroke="${ombre(peau, 0.45)}" stroke-width="1.6" stroke-linejoin="round" d="M90 117 Q100 125 110 117 Q100 120 90 117 Z"/>` +
    avant +
    lunettes(p.lunettes) +
    `</g>` +
    `<g transform="translate(166 166)"><circle r="20" fill="${p.pastille ?? COULEUR_PASTILLE[p.etape]}" stroke="#FFFFFF" stroke-width="3"/>${p.icone ?? ICONES[p.matiere]}</g>` +
    `</svg>\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  mkdirSync(DOSSIER, { recursive: true });
  for (const p of PROFESSEURS) writeFileSync(join(DOSSIER, `${p.id}.svg`), avatarSvg(p));
  console.log(`${PROFESSEURS.length} avatars écrits dans web/equipe/`);
}
