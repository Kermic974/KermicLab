// Compte local (ADR 0024) : identifiant + mot de passe sans réinitialisation en libre-service ; contact distinct pour le compte en ligne.
// Logique pure (aucun accès au DOM), testable sous Node et partagée avec le Worker (mêmes règles des deux côtés).
//
// - Le compte est créé sur l'appareil : rien n'est envoyé à Kermiclab tant que la synchronisation n'est pas activée.
// - Synchronisation facultative : les données envoyées sont **pseudonymisées et chiffrées** dans le navigateur.
//   Le pseudonyme, la clé de chiffrement et le jeton d'écriture sont dérivés d'une **phrase secrète** (12 caractères
//   minimum) qui ne quitte jamais l'appareil. Le serveur ne relie pas les données au compte. Phrase oubliée = données
//   en ligne perdues pour l'utilisateur (elles restent stockées, illisibles).

export const CLE_COMPTE = "kermiclab:compte-local";
export const CLE_SESSION = "kermiclab:compte-local:session";

export const IDENTIFIANT_MIN = 3;
export const IDENTIFIANT_MAX = 32;
export const MOT_DE_PASSE_MIN = 12;
export const MOT_DE_PASSE_MAX = 128;
export const PASSPHRASE_MIN = 12;
export const PASSPHRASE_MAX = 256;

/** Itérations PBKDF2-SHA256 dans le navigateur (vérificateur local, phrase secrète). Valeur de protocole : la changer
 * change les pseudonymes, donc rend les données en ligne existantes inaccessibles. */
export const ITERATIONS_NAVIGATEUR = 310000;
/** Préfixe du sel de la phrase secrète : version du protocole de pseudonymisation. */
export const SEL_PSEUDONYMISATION = "kermiclab:pseudonymisation:v1:";
/** Taille maximale d'un instantané chiffré (base64), contrôlée des deux côtés. */
export const TAILLE_MAX_CHIFFRE = 350000;

export const FORMAT_PSEUDONYME = /^[0-9a-f]{64}$/;
export const FORMAT_JETON = /^[A-Za-z0-9_-]{43}$/;
export const FORMAT_IV = /^[A-Za-z0-9+/]{16}$/;
export const FORMAT_CHIFFRE = /^[A-Za-z0-9+/]+={0,2}$/;

/* Clé de synchronisation (protocole v2) : remplace la phrase secrète à mémoriser par un secret aléatoire de 256 bits,
 * créé dans le navigateur, gardé sur l'appareil sous une enveloppe chiffrée par le mot de passe, transmis à un autre
 * appareil par un code d'appairage à usage unique (chiffrement de bout en bout) ou par le kit de récupération. */
export const MODE_CLE = "cle";
export const SEL_PSEUDONYMISATION_V2 = "kermiclab:pseudonymisation:v2:";
export const SEL_ENVELOPPE = "kermiclab:enveloppe:v1:";
export const SEL_APPAIRAGE = "kermiclab:appairage:v1:";
/** Octets de la clé de synchronisation et de la somme de contrôle du kit de récupération. */
export const OCTETS_CLE_SYNCHRO = 32;
const OCTETS_CONTROLE = 3;
/** Code d'appairage : 80 bits aléatoires (16 caractères), valable DUREE_APPAIRAGE_S secondes, à usage unique. */
export const OCTETS_APPAIRAGE = 10;
export const DUREE_APPAIRAGE_S = 600;
/** PBKDF2 du code d'appairage : en plus de ses 80 bits, ralentit un serveur malveillant qui tenterait de le deviner. */
export const ITERATIONS_APPAIRAGE = 100000;
export const FORMAT_CLE_SYNCHRO = /^[A-Za-z0-9+/]{43}=$/;
export const FORMAT_BOITE = /^[0-9a-f]{64}$/;
export const TAILLE_MAX_APPAIRAGE = 1024;

const encodeur = new TextEncoder();
const normaliser = (texte) => String(texte ?? "").normalize("NFC");

/**
 * Identifiant de connexion : 3 à 32 caractères, lettres minuscules non accentuées, chiffres, point, tiret, souligné.
 * Pas d'email (le « @ » est refusé) ni de suite de 6 chiffres ou plus (numéro de téléphone) : public mineur.
 * @returns {{ ok: true, identifiant: string } | { ok: false, erreur: "court" | "long" | "caracteres" | "chiffres" }}
 */
export function validerIdentifiant(brut) {
  const identifiant = normaliser(brut).trim().toLowerCase();
  if (identifiant.length < IDENTIFIANT_MIN) return { ok: false, erreur: "court" };
  if (identifiant.length > IDENTIFIANT_MAX) return { ok: false, erreur: "long" };
  if (!/^[a-z0-9][a-z0-9._-]*$/.test(identifiant) || !/[a-z]/.test(identifiant)) return { ok: false, erreur: "caracteres" };
  if (/\d{6,}/.test(identifiant)) return { ok: false, erreur: "chiffres" };
  return { ok: true, identifiant };
}

/** Familles de caractères exigées dans un mot de passe. */
export const FAMILLES = Object.freeze([
  { id: "minuscule", test: (s) => /\p{Ll}/u.test(s) },
  { id: "majuscule", test: (s) => /\p{Lu}/u.test(s) },
  { id: "chiffre", test: (s) => /\p{N}/u.test(s) },
  { id: "special", test: (s) => /[^\p{L}\p{N}\s]/u.test(s) }
]);

/**
 * Mot de passe complexe : 12 à 128 caractères, une minuscule, une majuscule, un chiffre et un caractère spécial,
 * sans contenir l'identifiant.
 * @returns {{ ok: true } | { ok: false, erreur: "court" | "long" | "complexite" | "identifiant", manquants?: string[] }}
 */
export function validerMotDePasse(brut, { identifiant } = {}) {
  const mdp = normaliser(brut);
  const longueur = [...mdp].length;
  if (longueur < MOT_DE_PASSE_MIN) return { ok: false, erreur: "court" };
  if (longueur > MOT_DE_PASSE_MAX) return { ok: false, erreur: "long" };
  const manquants = FAMILLES.filter((f) => !f.test(mdp)).map((f) => f.id);
  if (manquants.length) return { ok: false, erreur: "complexite", manquants };
  if (identifiant && mdp.toLowerCase().includes(String(identifiant).toLowerCase())) return { ok: false, erreur: "identifiant" };
  return { ok: true };
}

/**
 * Phrase secrète de synchronisation : 12 à 256 caractères, différente du mot de passe (le serveur voit le mot de
 * passe à la connexion ; il ne doit jamais pouvoir en déduire le pseudonyme).
 * @returns {{ ok: true } | { ok: false, erreur: "court" | "long" | "identique" }}
 */
export function validerPassphrase(brut, { motDePasse } = {}) {
  const phrase = normaliser(brut);
  const longueur = [...phrase].length;
  if (longueur < PASSPHRASE_MIN) return { ok: false, erreur: "court" };
  if (longueur > PASSPHRASE_MAX) return { ok: false, erreur: "long" };
  if (motDePasse !== undefined && phrase === normaliser(motDePasse)) return { ok: false, erreur: "identique" };
  return { ok: true };
}

/* ---------- Encodages ---------- */

export function versBase64(octets) {
  const tableau = new Uint8Array(octets);
  let binaire = "";
  for (let i = 0; i < tableau.length; i += 0x8000) binaire += String.fromCharCode(...tableau.subarray(i, i + 0x8000));
  return btoa(binaire);
}
export function depuisBase64(texte) {
  const binaire = atob(texte);
  const octets = new Uint8Array(binaire.length);
  for (let i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
  return octets;
}
export const versBase64Url = (octets) => versBase64(octets).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const versHex = (octets) => Array.from(new Uint8Array(octets), (o) => o.toString(16).padStart(2, "0")).join("");

/** Comparaison en temps constant de deux chaînes de même nature (empreintes). */
export function egalesTempsConstant(a, b) {
  const x = String(a ?? "");
  const y = String(b ?? "");
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x.charCodeAt(i) || 0) ^ (y.charCodeAt(i) || 0);
  return diff === 0;
}

/* ---------- Dérivations ---------- */

async function pbkdf2(secret, sel, iterations, bits = 256) {
  const cle = await crypto.subtle.importKey("raw", typeof secret === "string" ? encodeur.encode(secret) : secret, "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: typeof sel === "string" ? encodeur.encode(sel) : sel, iterations }, cle, bits));
}

async function hkdf(maitre, info, bits = 256, sel = new Uint8Array(32)) {
  const cle = await crypto.subtle.importKey("raw", maitre, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: typeof sel === "string" ? encodeur.encode(sel) : sel, info: encodeur.encode(info) }, cle, bits));
}

export async function sha256Hex(texte) {
  return versHex(await crypto.subtle.digest("SHA-256", encodeur.encode(String(texte))));
}

/**
 * Enregistrement du compte sur l'appareil : identifiant et vérificateur du mot de passe (jamais le mot de passe).
 * @returns {Promise<{ v: 1, identifiant: string, sel: string, iterations: number, verificateur: string, synchro: null }>}
 */
export async function creerEnregistrement(identifiant, motDePasse, { iterations = ITERATIONS_NAVIGATEUR } = {}) {
  const sel = crypto.getRandomValues(new Uint8Array(16));
  const verificateur = versBase64(await pbkdf2(normaliser(motDePasse), sel, iterations));
  return { v: 1, identifiant, sel: versBase64(sel), iterations, verificateur, synchro: null };
}

/** Vérifie le mot de passe saisi contre l'enregistrement local. */
export async function verifierMotDePasse(motDePasse, enregistrement) {
  if (!enregistrementValide(enregistrement)) return false;
  const calcule = versBase64(await pbkdf2(normaliser(motDePasse), depuisBase64(enregistrement.sel), enregistrement.iterations));
  return egalesTempsConstant(calcule, enregistrement.verificateur);
}

export function enregistrementValide(e) {
  return !!e && typeof e === "object" && e.v === 1 && validerIdentifiant(e.identifiant).ok
    && typeof e.sel === "string" && typeof e.verificateur === "string"
    && Number.isInteger(e.iterations) && e.iterations >= 100000 && e.iterations <= 10000000;
}

/** Lit l'enregistrement du compte (texte JSON du stockage) ; null s'il est absent ou invalide. */
export function lireEnregistrement(texte) {
  try {
    const e = JSON.parse(texte);
    if (!enregistrementValide(e)) return null;
    const s = e.synchro;
    const synchro = s && typeof s === "object" && typeof s.empreinte === "string" && Number.isInteger(s.version) && s.version >= 0
      ? {
        empreinte: s.empreinte, version: s.version, maj: typeof s.maj === "string" ? s.maj : null,
        // Clé de synchronisation (protocole v2) : enveloppe chiffrée par le mot de passe, absente pour une phrase (v1).
        ...(s.mode === MODE_CLE ? { mode: MODE_CLE, enveloppe: enveloppeValide(s.enveloppe) ? s.enveloppe : null } : {})
      }
      : null;
    return { ...e, synchro };
  } catch {
    return null;
  }
}

/**
 * Secrets de synchronisation dérivés de la phrase secrète, dans le navigateur uniquement :
 * - `pseudonyme` : clé d'enregistrement des données en ligne (aucun lien avec le compte côté serveur) ;
 * - `jeton` : preuve de possession exigée pour lire, écrire ou effacer (le serveur n'en garde que l'empreinte) ;
 * - `cle` : clé AES-GCM 256 bits qui chiffre l'instantané (jamais envoyée) ;
 * - `empreinte` : courte empreinte du pseudonyme, gardée sur l'appareil pour reconnaître une phrase mal saisie.
 * L'identifiant sert de sel : deux comptes avec la même phrase ont des pseudonymes différents.
 */
export async function deriverSecrets(passphrase, identifiant, { iterations = ITERATIONS_NAVIGATEUR } = {}) {
  const maitre = await pbkdf2(normaliser(passphrase), `${SEL_PSEUDONYMISATION}${identifiant}`, iterations);
  const [pseudo, jeton, cle] = await Promise.all([hkdf(maitre, "pseudonyme"), hkdf(maitre, "jeton-ecriture"), hkdf(maitre, "chiffrement")]);
  const pseudonyme = versHex(pseudo);
  return { pseudonyme, jeton: versBase64Url(jeton), cle: versBase64(cle), empreinte: (await sha256Hex(`empreinte:${pseudonyme}`)).slice(0, 16) };
}

async function cleAes(cleBase64, usages) {
  return crypto.subtle.importKey("raw", depuisBase64(cleBase64), "AES-GCM", false, usages);
}

/** Chiffre un objet JSON (AES-GCM, IV aléatoire, pseudonyme en données associées). */
export async function chiffrer(cleBase64, pseudonyme, objet) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const chiffre = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: encodeur.encode(pseudonyme) },
    await cleAes(cleBase64, ["encrypt"]), encodeur.encode(JSON.stringify(objet)));
  return { iv: versBase64(iv), chiffre: versBase64(chiffre) };
}

/** Déchiffre un instantané ; lève une erreur si la clé ou le pseudonyme ne correspondent pas. */
export async function dechiffrer(cleBase64, pseudonyme, { iv, chiffre }) {
  const clair = await crypto.subtle.decrypt({ name: "AES-GCM", iv: depuisBase64(iv), additionalData: encodeur.encode(pseudonyme) },
    await cleAes(cleBase64, ["decrypt"]), depuisBase64(chiffre));
  return JSON.parse(new TextDecoder().decode(clair));
}

/* ---------- Instantanés des données de l'appareil ---------- */

/**
 * Taille maximale (JSON) d'un instantané avant chiffrement : le chiffré en base64 (≈ × 1,37, plus l'IV et l'étiquette)
 * reste sous TAILLE_MAX_CHIFFRE, la limite acceptée par le serveur.
 */
export const TAILLE_MAX_INSTANTANE = 250000;

/**
 * Allège un instantané trop grand en retirant, dans l'ordre, les clés facultatives (ADR 0032 : l'agrégat du contrat
 * d'événements). Fonction pure ; les clés indispensables ne sont jamais retirées.
 */
export function alleger(instant, facultatives = [], max = TAILLE_MAX_INSTANTANE) {
  const donnees = { ...instant.donnees };
  for (const cle of facultatives) {
    if (JSON.stringify({ ...instant, donnees }).length <= max) break;
    delete donnees[cle];
  }
  return { ...instant, donnees };
}

/** Copie, sous forme de texte, les clés de stockage synchronisées (pseudo, progression, trophées, cahiers, maîtrise). */
export function instantane(lire, cles) {
  const donnees = {};
  for (const cle of cles) {
    const valeur = lire(cle);
    if (typeof valeur === "string") donnees[cle] = valeur;
  }
  return { v: 1, donnees };
}

/**
 * Restaure un instantané : seules les clés attendues sont écrites, les autres sont ignorées. Une clé absente est
 * effacée, sauf une clé `facultatives` (ajoutée après coup ou retirée par `alleger`) : la valeur locale est gardée.
 */
export function restaurer(instant, cles, ecrire, effacer, facultatives = []) {
  if (!instant || instant.v !== 1 || !instant.donnees || typeof instant.donnees !== "object") return false;
  for (const cle of cles) {
    const valeur = instant.donnees[cle];
    if (typeof valeur === "string") ecrire(cle, valeur);
    else if (!facultatives.includes(cle)) effacer(cle);
  }
  return true;
}

/** Lit la session du compte (onglet) : identifiant déverrouillé et, si la synchronisation est déverrouillée, ses secrets. */
export function lireSession(texte, identifiant) {
  try {
    const s = JSON.parse(texte);
    if (!s || s.identifiant !== identifiant) return null;
    const y = s.synchro;
    const synchro = y && FORMAT_PSEUDONYME.test(y.pseudonyme) && FORMAT_JETON.test(y.jeton) && typeof y.cle === "string"
      && typeof y.jetonServeur === "string" && (y.cleSynchro === undefined || FORMAT_CLE_SYNCHRO.test(y.cleSynchro)) ? y : null;
    // Session ouverte sur le serveur pour un compte lié (Espace famille, ADR 0029) : jeton porteur et expiration.
    const v = s.serveur;
    const serveur = v && FORMAT_JETON.test(v.jeton) && Number.isFinite(v.expire) && v.expire > Date.now() / 1000 ? { jeton: v.jeton, expire: v.expire } : null;
    return { identifiant, synchro, serveur };
  } catch {
    return null;
  }
}

/* ---------- Clé de synchronisation (protocole v2) ---------- */

// Base 32 de Crockford : sans I, L, O, U ; la saisie tolère minuscules, espaces, tirets, O pour 0, I et L pour 1.
const ALPHABET_32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function versBase32(octets) {
  let bits = 0, valeur = 0, sortie = "";
  for (const o of new Uint8Array(octets)) {
    valeur = (valeur << 8) | o;
    bits += 8;
    while (bits >= 5) { sortie += ALPHABET_32[(valeur >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) sortie += ALPHABET_32[(valeur << (5 - bits)) & 31];
  return sortie;
}

/** Décode `n` octets d'un texte en base 32 de Crockford ; null si le texte n'a pas la bonne forme. */
export function depuisBase32(texte, n) {
  const propre = String(texte ?? "").toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  if (propre.length !== Math.ceil((n * 8) / 5) || /[^0-9A-HJKMNP-TV-Z]/.test(propre)) return null;
  const octets = new Uint8Array(n);
  let bits = 0, valeur = 0, i = 0;
  for (const c of propre) {
    valeur = ((valeur << 5) | ALPHABET_32.indexOf(c)) & 0xffff;
    bits += 5;
    if (bits >= 8) { if (i < n) octets[i++] = (valeur >>> (bits - 8)) & 255; bits -= 8; }
  }
  return octets;
}

const grouper = (texte) => texte.match(/.{1,4}/g).join("-");

/** Nouvelle clé de synchronisation : 256 bits aléatoires (base64). */
export function genererCleSynchro() {
  return versBase64(crypto.getRandomValues(new Uint8Array(OCTETS_CLE_SYNCHRO)));
}

async function controle(octets) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", octets)).slice(0, OCTETS_CONTROLE);
}

/** Kit de récupération : la clé et une somme de contrôle, en groupes de 4 caractères (56 caractères). */
export async function formaterCleRecuperation(cleBase64) {
  const cle = depuisBase64(cleBase64);
  const tout = new Uint8Array(OCTETS_CLE_SYNCHRO + OCTETS_CONTROLE);
  tout.set(cle);
  tout.set(await controle(cle), OCTETS_CLE_SYNCHRO);
  return grouper(versBase32(tout));
}

/**
 * Lit une clé de récupération saisie ou collée ; la somme de contrôle détecte une faute de frappe.
 * @returns {Promise<{ ok: true, cle: string } | { ok: false, erreur: "format" | "controle" }>}
 */
export async function lireCleRecuperation(texte) {
  const tout = depuisBase32(texte, OCTETS_CLE_SYNCHRO + OCTETS_CONTROLE);
  if (!tout) return { ok: false, erreur: "format" };
  const cle = tout.slice(0, OCTETS_CLE_SYNCHRO);
  if (!egalesTempsConstant(versHex(await controle(cle)), versHex(tout.slice(OCTETS_CLE_SYNCHRO)))) return { ok: false, erreur: "controle" };
  return { ok: true, cle: versBase64(cle) };
}

/**
 * Secrets de synchronisation dérivés de la clé (protocole v2) : même rôle que `deriverSecrets`, sans étirement
 * (la clé a déjà 256 bits d'entropie). L'identifiant sert de sel, les pseudonymes v1 et v2 sont indépendants.
 */
export async function deriverSecretsCle(cleBase64, identifiant) {
  const maitre = depuisBase64(cleBase64);
  const sel = `${SEL_PSEUDONYMISATION_V2}${identifiant}`;
  const [pseudo, jeton, cle] = await Promise.all([hkdf(maitre, "pseudonyme", 256, sel), hkdf(maitre, "jeton-ecriture", 256, sel), hkdf(maitre, "chiffrement", 256, sel)]);
  const pseudonyme = versHex(pseudo);
  return { pseudonyme, jeton: versBase64Url(jeton), cle: versBase64(cle), empreinte: (await sha256Hex(`empreinte:${pseudonyme}`)).slice(0, 16) };
}

export function enveloppeValide(e) {
  return !!e && typeof e === "object" && typeof e.sel === "string" && FORMAT_IV.test(e.iv) && typeof e.chiffre === "string"
    && FORMAT_CHIFFRE.test(e.chiffre) && Number.isInteger(e.iterations) && e.iterations >= 100000 && e.iterations <= 10000000;
}

async function cleEnveloppe(motDePasse, identifiant, sel, iterations, usages) {
  const octets = await pbkdf2(normaliser(motDePasse), new Uint8Array([...encodeur.encode(`${SEL_ENVELOPPE}${identifiant}:`), ...sel]), iterations);
  return crypto.subtle.importKey("raw", octets, "AES-GCM", false, usages);
}

/**
 * Garde la clé sur l'appareil sous une enveloppe chiffrée par le mot de passe (PBKDF2 au sel distinct de celui du
 * vérificateur, AES-GCM avec l'identifiant en données associées). L'enveloppe ne quitte jamais l'appareil.
 */
export async function envelopperCle(cleBase64, motDePasse, identifiant, { iterations = ITERATIONS_NAVIGATEUR } = {}) {
  const sel = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const chiffre = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: encodeur.encode(identifiant) },
    await cleEnveloppe(motDePasse, identifiant, sel, iterations, ["encrypt"]), depuisBase64(cleBase64));
  return { sel: versBase64(sel), iterations, iv: versBase64(iv), chiffre: versBase64(chiffre) };
}

/** Ouvre l'enveloppe ; null si le mot de passe n'est pas celui qui l'a fermée (mot de passe réinitialisé, par exemple). */
export async function ouvrirEnveloppe(enveloppe, motDePasse, identifiant) {
  if (!enveloppeValide(enveloppe)) return null;
  try {
    const clair = await crypto.subtle.decrypt({ name: "AES-GCM", iv: depuisBase64(enveloppe.iv), additionalData: encodeur.encode(identifiant) },
      await cleEnveloppe(motDePasse, identifiant, depuisBase64(enveloppe.sel), enveloppe.iterations, ["decrypt"]), depuisBase64(enveloppe.chiffre));
    return clair.byteLength === OCTETS_CLE_SYNCHRO ? versBase64(clair) : null;
  } catch {
    return null;
  }
}

/* ---------- Appairage d'un autre appareil (communication par secret partagé) ---------- */

/** Code d'appairage à usage unique, affiché sur l'appareil qui a la clé et saisi sur le nouvel appareil. */
export function genererCodeAppairage() {
  return grouper(versBase32(crypto.getRandomValues(new Uint8Array(OCTETS_APPAIRAGE))));
}

/** Code saisi, normalisé (tolère minuscules, espaces et confusions O/0, I/1) ; null s'il est mal formé. */
export function lireCodeAppairage(texte) {
  const octets = depuisBase32(texte, OCTETS_APPAIRAGE);
  return octets ? grouper(versBase32(octets)) : null;
}

/**
 * Secrets d'une boîte d'appairage, dérivés du code et de l'identifiant (les deux appareils les calculent seuls) :
 * `boite` (adresse de dépôt), `jeton` (preuve de possession, le serveur n'en garde que l'empreinte), `cle` (AES-GCM,
 * jamais envoyée). Le serveur ne voit ni le code ni la clé de synchronisation : chiffrement de bout en bout.
 */
export async function deriverAppairage(code, identifiant, { iterations = ITERATIONS_APPAIRAGE } = {}) {
  const maitre = await pbkdf2(String(code), `${SEL_APPAIRAGE}${identifiant}`, iterations);
  const [boite, jeton, cle] = await Promise.all([hkdf(maitre, "boite"), hkdf(maitre, "jeton"), hkdf(maitre, "chiffrement")]);
  return { boite: versHex(boite), jeton: versBase64Url(jeton), cle: versBase64(cle) };
}
