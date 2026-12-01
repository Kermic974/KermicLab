#!/usr/bin/env node
// Avatars vectoriels des agents hors équipe professorale (sprint « Lia et l'équipe », lot 1) : Lia, Métiers,
// Conseillère d'orientation, Modérateur. Même gabarit que l'équipe (scripts/generer-avatars-equipe.mjs), fond et
// pastille propres. Usage : node scripts/generer-avatars-agents.mjs
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { avatarSvg } from "./generer-avatars-equipe.mjs";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..");
const DOSSIER = join(RACINE, "web", "agents");

const ICONES = {
  boussole: `<circle fill="none" stroke="#FFFFFF" stroke-width="2.2" r="11"/><path fill="#FFFFFF" d="M0 -9 L3 0 L0 9 L-3 0 Z"/><path fill="#E07A5F" d="M0 -9 L3 0 L-3 0 Z"/>`,
  mallette: `<rect fill="#FFFFFF" x="-11" y="-5" width="22" height="15" rx="2"/><path fill="none" stroke="#FFFFFF" stroke-width="2.2" d="M-5 -5 L-5 -9 L5 -9 L5 -5"/><rect fill="#7A5230" x="-11" y="1" width="22" height="2"/>`,
  chemins: `<path fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" d="M0 11 L0 1 M0 1 L-8 -8 M0 1 L8 -8"/><circle fill="#FFFFFF" cx="-8" cy="-9" r="3"/><circle fill="#FFFFFF" cx="8" cy="-9" r="3"/>`,
  bouclier: `<path fill="#FFFFFF" d="M0 -12 L10 -8 L10 0 C10 7 5 11 0 13 C-5 11 -10 7 -10 0 L-10 -8 Z"/><path fill="none" stroke="#3E5A4C" stroke-width="2.2" stroke-linecap="round" d="M-5 0 L-1 4 L6 -4"/>`
};

export const AGENTS = [
  { id: "lia", titre: "Lia, guide d'expédition et tutrice", nature: "agent numérique", fond: "#FAD4C0", pastille: "#C8553D", icone: ICONES.boussole,
    peau: "p2", coiffure: "milong", cheveux: "chatain", haut: "#2F6F73", col: "v", dessous: "#F3E9DC" },
  { id: "metiers", titre: "Mehdi, expert des métiers", nature: "agent numérique", fond: "#F3E0B5", pastille: "#7A5230", icone: ICONES.mallette,
    peau: "p4", coiffure: "court", cheveux: "noir", barbe: "courte", haut: "#3D5A80", col: "chemise", matiere: "crayon" },
  { id: "orientation", titre: "Clara, conseillère d'orientation", nature: "agent numérique", fond: "#D8EFD3", pastille: "#4E8A55", icone: ICONES.chemins,
    peau: "p1", coiffure: "carre", cheveux: "roux", lunettes: "rond", haut: "#6B3A5E", col: "rond" },
  { id: "moderateur", titre: "Modérateur, veille en arrière-plan", nature: "agent numérique", fond: "#DDE3E0", pastille: "#3E5A4C", icone: ICONES.bouclier,
    peau: "p3", coiffure: "court", cheveux: "gris", haut: "#55606B", col: "zip" }
];

// Agents conversationnels ajoutés avec la cartographie v4 (ADR 0050) : même gabarit de visage.
AGENTS.push(
  { id: "conseiller-dys", titre: "Conseiller accessibilité", nature: "agent numérique", fond: "#DCD6F7", pastille: "#5B4BB7", icone: ICONES.chemins,
    peau: "p2", coiffure: "court", cheveux: "chatain", lunettes: "rect", haut: "#5B4BB7", col: "rond" },
  { id: "epi", titre: "Projets interdisciplinaires", nature: "agent numérique", fond: "#D6E4F7", pastille: "#2F5D9E", icone: ICONES.chemins,
    peau: "p5", coiffure: "afroCourt", cheveux: "noir", haut: "#2F5D9E", col: "v", dessous: "#F3E9DC" },
  { id: "tuteur-labs", titre: "Tuteur des labs", nature: "agent numérique", fond: "#FAD9DE", pastille: "#C2364F", icone: ICONES.boussole,
    peau: "p3", coiffure: "milong", cheveux: "noir", lunettes: "rond", haut: "#C2364F", col: "zip" }
);

/** Couleur de chaque sphère (referentiel/ontologie/spheres.json). */
const COULEURS = JSON.parse(readFileSync(join(RACINE, "referentiel/ontologie/spheres.json"), "utf8")).spheres
  .reduce((o, s) => ({ ...o, [s.id]: s.couleur }), {});

/** Emblème d'un agent de service ou d'arrière-plan : initiales sur la couleur de sa sphère (pas de visage). */
export function emblemeSvg({ id, nom, sphere }) {
  const initiales = nom.replace(/['’]/g, " ").split(/[\s-]+/).filter((m) => m.length > 2 || /^[A-Z]/.test(m)).slice(0, 2).map((m) => m[0].toUpperCase()).join("") || nom.slice(0, 2).toUpperCase();
  const couleur = COULEURS[sphere] ?? "#64748b";
  const titre = `titre-${id}`;
  const echapper = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400" role="img" aria-labelledby="${titre}">` +
    `<title id="${titre}">${echapper(nom)} (emblème, service numérique)</title>` +
    `<circle cx="100" cy="100" r="100" fill="${couleur}"/><circle cx="100" cy="100" r="74" fill="#FFFFFF" opacity=".22"/>` +
    `<rect x="48" y="48" width="104" height="104" rx="28" fill="#FFFFFF" opacity=".92"/>` +
    `<text x="100" y="118" text-anchor="middle" font-family="system-ui, sans-serif" font-size="52" font-weight="700" fill="${couleur}">${initiales}</text>` +
    `</svg>\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  mkdirSync(DOSSIER, { recursive: true });
  for (const a of AGENTS) writeFileSync(join(DOSSIER, `${a.id}.svg`), avatarSvg(a));
  const visages = new Set(AGENTS.map((a) => a.id));
  let emblemes = 0;
  for (const nom of readdirSync(join(RACINE, "referentiel/agents")).filter((n) => n.endsWith(".json"))) {
    const fiche = JSON.parse(readFileSync(join(RACINE, "referentiel/agents", nom), "utf8"));
    if (visages.has(fiche.id)) continue;
    writeFileSync(join(DOSSIER, `${fiche.id}.svg`), emblemeSvg(fiche));
    emblemes += 1;
  }
  console.log(`${AGENTS.length} avatars et ${emblemes} emblèmes écrits dans web/agents/`);
}
