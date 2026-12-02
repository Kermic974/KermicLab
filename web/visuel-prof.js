const SVG = "http://www.w3.org/2000/svg";
export const TYPES_VISUEL = Object.freeze(["etapes", "relations", "barres", "progression"]);
export const MAX_ELEMENTS_VISUEL = 8;

const nettoyer = (v, max = 100) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const nombre = (v) => {
  const n = Number(String(v).replace(",", ".").trim());
  return Number.isFinite(n) && n >= 0 && n <= 1_000_000 ? n : null;
};

export function validerVisuel({ type, titre, contenu } = {}) {
  if (!TYPES_VISUEL.includes(type)) return { ok: false, code: "type-invalide" };
  const titrePropre = nettoyer(titre, 80);
  if (!titrePropre) return { ok: false, code: "titre-requis" };
  const lignes = String(contenu ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ").slice(0, 1200)
    .split(/\r?\n/).map((l) => nettoyer(l, 120)).filter(Boolean).slice(0, MAX_ELEMENTS_VISUEL);
  if (!lignes.length) return { ok: false, code: "contenu-requis" };
  if (type === "barres" || type === "progression") {
    const series = lignes.map((ligne) => {
      const m = ligne.match(/^(.{1,60})\s*[:;]\s*([0-9]+(?:[.,][0-9]+)?)$/);
      if (!m) return null;
      const valeur = nombre(m[2]);
      const etiquette = nettoyer(m[1], 60);
      return etiquette && valeur !== null ? { etiquette, valeur } : null;
    });
    if (series.some((x) => !x)) return { ok: false, code: "format-valeurs" };
    if (type === "progression" && series.some((x) => x.valeur > 100)) return { ok: false, code: "progression-valeur" };
    return { ok: true, visuel: { type, titre: titrePropre, elements: series } };
  }
  return { ok: true, visuel: { type, titre: titrePropre, elements: lignes } };
}

const el = (nom, attributs = {}, texte = null) => {
  const n = document.createElementNS(SVG, nom);
  for (const [cle, valeur] of Object.entries(attributs)) n.setAttribute(cle, String(valeur));
  if (texte !== null) n.textContent = texte;
  return n;
};

const texte = (x, y, valeur, options = {}) => {
  const n = el("text", {
    x, y, fill: options.couleur ?? "#152238", "font-family": "system-ui, sans-serif",
    "font-size": options.taille ?? 18, "font-weight": options.gras ?? 500,
    "text-anchor": options.ancre ?? "middle", "dominant-baseline": "middle",
    ...(options.max ? { "textLength": options.max, lengthAdjust: "spacingAndGlyphs" } : {})
  }, valeur);
  return n;
};

function fleche(svg, x1, y1, x2, y2) {
  svg.append(el("line", { x1, y1, x2, y2, stroke: "#52667f", "stroke-width": 3, "marker-end": "url(#fleche)" }));
}

export function rendreVisuel(visuel) {
  const svg = el("svg", {
    viewBox: "0 0 960 540", role: "img", "aria-label": visuel.titre,
    xmlns: SVG, "data-visuel": visuel.type
  });
  const defs = el("defs");
  const marqueur = el("marker", { id: "fleche", markerWidth: 10, markerHeight: 10, refX: 8, refY: 3, orient: "auto" });
  marqueur.append(el("path", { d: "M0,0 L0,6 L9,3 z", fill: "#52667f" }));
  defs.append(marqueur);
  svg.append(defs, el("rect", { width: 960, height: 540, rx: 28, fill: "#f7f9fc" }), texte(480, 48, visuel.titre, { taille: 28, gras: 750 }));
  if (visuel.type === "etapes") rendreEtapes(svg, visuel.elements);
  if (visuel.type === "relations") rendreRelations(svg, visuel.elements);
  if (visuel.type === "barres") rendreBarres(svg, visuel.elements);
  if (visuel.type === "progression") rendreProgression(svg, visuel.elements);
  return svg;
}

function boite(svg, x, y, largeur, hauteur, etiquette, couleur = "#dce9ff") {
  svg.append(el("rect", { x, y, width: largeur, height: hauteur, rx: 18, fill: couleur, stroke: "#7b92ad", "stroke-width": 2 }));
  svg.append(texte(x + largeur / 2, y + hauteur / 2, etiquette, { taille: 18, gras: 650, max: largeur - 28 }));
}

function rendreEtapes(svg, elements) {
  const largeur = Math.min(180, 760 / elements.length);
  const espace = Math.max(18, (800 - largeur * elements.length) / Math.max(1, elements.length - 1));
  const gauche = (960 - (largeur * elements.length + espace * (elements.length - 1))) / 2;
  elements.forEach((element, i) => {
    const x = gauche + i * (largeur + espace);
    if (i) fleche(svg, x - espace + 6, 285, x - 6, 285);
    boite(svg, x, 225, largeur, 120, `${i + 1}. ${element}`, i % 2 ? "#e1f4ec" : "#e5edff");
  });
}

function rendreRelations(svg, elements) {
  const centreX = 480, centreY = 295;
  boite(svg, centreX - 130, centreY - 55, 260, 110, elements[0], "#cfe4ff");
  const satellites = elements.slice(1);
  satellites.forEach((element, i) => {
    const angle = -Math.PI / 2 + i * (2 * Math.PI / Math.max(1, satellites.length));
    const x = centreX + Math.cos(angle) * 330 - 105;
    const y = centreY + Math.sin(angle) * 185 - 45;
    fleche(svg, centreX, centreY, x + 105, y + 45);
    boite(svg, x, y, 210, 90, element, i % 2 ? "#fff0cf" : "#e5f5ed");
  });
}

function rendreBarres(svg, elements) {
  const haut = 105, base = 455, gauche = 95, zone = 760;
  const maximum = Math.max(...elements.map((e) => e.valeur), 1);
  svg.append(el("line", { x1: gauche, y1: base, x2: 890, y2: base, stroke: "#52667f", "stroke-width": 2 }));
  const pas = zone / elements.length;
  const largeur = Math.min(70, pas * 0.58);
  elements.forEach((element, i) => {
    const hauteur = 300 * element.valeur / maximum;
    const x = gauche + pas * i + (pas - largeur) / 2;
    svg.append(el("rect", { x, y: base - hauteur, width: largeur, height: hauteur, rx: 8, fill: i % 2 ? "#43a78f" : "#477be5" }));
    svg.append(texte(x + largeur / 2, base - hauteur - 18, String(element.valeur), { taille: 16, gras: 700 }));
    svg.append(texte(x + largeur / 2, base + 28, element.etiquette, { taille: 14, max: pas - 12 }));
  });
  svg.append(texte(40, haut, "0–" + maximum, { taille: 12, ancre: "start", couleur: "#52667f" }));
}

function rendreProgression(svg, elements) {
  const largeur = 720;
  const gauche = 120;
  const espace = Math.min(90, 390 / elements.length);
  elements.forEach((element, i) => {
    const y = 110 + i * espace;
    const proportion = Math.max(0, Math.min(1, element.valeur / 100));
    svg.append(texte(gauche - 12, y + 18, element.etiquette, { taille: 16, gras: 650, ancre: "end", max: 105 }));
    svg.append(el("rect", { x: gauche, y, width: largeur, height: 36, rx: 18, fill: "#e3e9f0" }));
    svg.append(el("rect", { x: gauche, y, width: Math.max(8, largeur * proportion), height: 36, rx: 18, fill: proportion === 1 ? "#43a78f" : "#477be5" }));
    svg.append(texte(gauche + largeur / 2, y + 18, `${element.valeur} %`, { taille: 15, gras: 750, couleur: "#152238" }));
  });
}

export function serialiserSvg(svg) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(svg)}`;
}

export function telechargerSvg(svg, nom = "visuel-kermiclab.svg") {
  telechargerBlob(new Blob([serialiserSvg(svg)], { type: "image/svg+xml;charset=utf-8" }), nom);
}

export async function telechargerPng(svg, nom = "visuel-kermiclab.png") {
  const source = new Blob([serialiserSvg(svg)], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(source);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = url; });
    const canvas = document.createElement("canvas");
    canvas.width = 1920;
    canvas.height = 1080;
    const contexte = canvas.getContext("2d");
    if (!contexte) throw new Error("canvas-indisponible");
    contexte.fillStyle = "#ffffff";
    contexte.fillRect(0, 0, canvas.width, canvas.height);
    contexte.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("png-indisponible");
    telechargerBlob(blob, nom);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function telechargerBlob(blob, nom) {
  const url = URL.createObjectURL(blob);
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = nom;
  lien.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const nomFichierVisuel = (titre, extension) => `${nettoyer(titre, 60).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "visuel-kermiclab"}.${extension}`;
