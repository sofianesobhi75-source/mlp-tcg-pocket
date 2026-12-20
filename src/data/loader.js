/**
 * Chargeur et normaliseur tolérant de base de données MLP-DB.json.
 * Accepte 4 structures courantes :
 *   1. Tableau plat de cartes : [ { ... }, ... ]
 *   2. Objet avec propriété cards : { cards: [ ... ] }
 *   3. Objet avec extensions : { sets: [ { id|code, name|nom, cards: [...] } ] }
 *   4. Dictionnaire indexé par nom d'extension : { "Série 1": [ ... ] }
 * Bascule silencieusement (console.info) sur le jeu de démo si le fichier manque.
 */
import { CONFIG } from '../config.js';
import { DB_URL, CARDS_BASE } from '../paths.js';
import { demoSets } from './demo.js';

const warnedRarities = new Set();

/**
 * Calcule une teinte HSL stable à partir d'une chaîne pour les faces procédurales.
 * @param {string} value
 * @returns {number}
 */
export function hashHue(value) {
  let hash = 0;
  const text = String(value || 'pony');
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 360;
}

/**
 * Transforme un libellé en identifiant de slug sûr pour le stockage.
 * @param {string} value
 * @returns {string}
 */
function slugify(value) {
  return String(value || 'serie')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'serie';
}

/**
 * Normalise un code de rareté vers l'échelle R / SR / SSR / UR / LR.
 * @param {unknown} raw
 * @returns {string}
 */
export function normalizeRarity(raw) {
  const key = String(raw ?? '').trim().toLowerCase();
  if (CONFIG.RARITY_ALIASES[key]) {
    return CONFIG.RARITY_ALIASES[key];
  }
  const upper = key.toUpperCase();
  if (CONFIG.RARITIES.includes(upper)) {
    return upper;
  }
  if (key && !warnedRarities.has(key)) {
    warnedRarities.add(key);
    console.warn(`[MLP TCG Pocket] Rareté inconnue « ${raw} » normalisée en SR.`);
  }
  return 'SR';
}

/**
 * Construit l'URL finale d'une image de carte.
 * @param {unknown} raw
 * @returns {string | null}
 */
function resolveImageUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(https?:)?\/\//i.test(trimmed) || trimmed.startsWith('data:')) {
    return trimmed;
  }
  const cleaned = trimmed.replace(/^\.?\//, '').replace(/^cards\//i, '');
  return `${CARDS_BASE}${cleaned}`;
}

/**
 * Normalise un enregistrement de carte individuel.
 * @param {object} raw
 * @param {string} setId
 * @param {number} fallbackNumber
 * @returns {object}
 */
function normalizeCard(raw, setId, fallbackNumber) {
  const rawNumber = raw.number ?? raw.no ?? raw.num ?? raw.index;
  const parsedNumber = Number.parseInt(rawNumber, 10);
  const number = Number.isFinite(parsedNumber) && parsedNumber > 0 ? parsedNumber : fallbackNumber;

  const name = String(raw.name ?? raw.nom ?? raw.title ?? `Carte #${number}`).trim();
  const character = String(raw.character ?? raw.pony ?? raw.personnage ?? name).trim();
  const rarity = normalizeRarity(raw.rarity ?? raw.rarete ?? raw['rareté'] ?? raw.rank);
  const image = resolveImageUrl(raw.image ?? raw.img ?? raw.file ?? raw.filename ?? raw.picture);
  const id = `${setId}:${number}`;

  return {
    id,
    setId,
    number,
    name,
    rarity,
    image,
    character,
    hue: Number.isFinite(raw.hue) ? raw.hue : hashHue(character),
  };
}

/**
 * Regroupe et trie une liste plate de cartes par extension.
 * @param {Array<object>} cards
 * @returns {Array<{ id: string, name: string, hue: number, cards: Array }>}
 */
function groupFlatCards(cards) {
  const buckets = new Map();

  for (const raw of cards) {
    if (!raw || typeof raw !== 'object') continue;
    const setName = String(
      raw.set ?? raw.series ?? raw.serie ?? raw.extension ?? raw.setName ?? 'Collection',
    ).trim();
    const setId = slugify(setName);
    if (!buckets.has(setId)) {
      buckets.set(setId, { id: setId, name: setName, rawCards: [] });
    }
    buckets.get(setId).rawCards.push(raw);
  }

  return Array.from(buckets.values())
    .map((bucket) => finalizeSet(bucket.id, bucket.name, bucket.rawCards))
    .filter((set) => set.cards.length > 0);
}

/**
 * Finalise une extension en dédupliquant les numéros et en triant.
 * @param {string} id
 * @param {string} name
 * @param {Array<object>} rawCards
 */
function finalizeSet(id, name, rawCards) {
  const usedNumbers = new Set();
  const cards = [];

  rawCards.forEach((raw, index) => {
    if (!raw || typeof raw !== 'object') return;
    const card = normalizeCard(raw, id, index + 1);
    let uniqueNumber = card.number;
    while (usedNumbers.has(uniqueNumber)) {
      uniqueNumber += 1;
    }
    if (uniqueNumber !== card.number) {
      card.number = uniqueNumber;
      card.id = `${id}:${uniqueNumber}`;
    }
    usedNumbers.add(uniqueNumber);
    cards.push(card);
  });

  cards.sort((a, b) => a.number - b.number);
  return {
    id,
    name,
    hue: hashHue(name),
    cards,
  };
}

/**
 * Normalise la charge utile JSON brute en tableau d'extensions exploitables.
 * @param {unknown} payload
 * @returns {Array<{ id: string, name: string, hue: number, cards: Array }>}
 */
export function normalizeDatabase(payload) {
  if (Array.isArray(payload)) {
    return groupFlatCards(payload);
  }

  if (!payload || typeof payload !== 'object') {
    return [];
  }

  if (Array.isArray(payload.sets)) {
    return payload.sets
      .map((entry, idx) => {
        if (!entry || typeof entry !== 'object' || !Array.isArray(entry.cards)) {
          return null;
        }
        const rawName = entry.name ?? entry.nom ?? entry.title ?? entry.id ?? `Série ${idx + 1}`;
        const rawId = entry.id ?? entry.code ?? rawName;
        return finalizeSet(slugify(rawId), String(rawName).trim(), entry.cards);
      })
      .filter((set) => set && set.cards.length > 0);
  }

  if (Array.isArray(payload.cards)) {
    return groupFlatCards(payload.cards);
  }

  // Dictionnaire { "Nom d'extension": [cartes...] }
  const entries = Object.entries(payload).filter(([, value]) => Array.isArray(value));
  if (entries.length > 0) {
    return entries
      .map(([name, rawCards]) => finalizeSet(slugify(name), name.trim(), rawCards))
      .filter((set) => set.cards.length > 0);
  }

  return [];
}

/**
 * Charge MLP-DB.json depuis public/data/ ou bascule sur les données de démo.
 * @returns {Promise<{ sets: Array, source: 'file' | 'demo' }>}
 */
export async function loadDB() {
  try {
    const response = await fetch(DB_URL, { cache: 'no-cache' });
    if (!response.ok) {
      console.info(
        '[MLP TCG Pocket] Aucun fichier MLP-DB.json détecté : mode démonstration activé (30 cartes).',
      );
      return { sets: demoSets(), source: 'demo' };
    }
    const payload = await response.json();
    const sets = normalizeDatabase(payload);
    if (sets.length === 0) {
      console.info(
        '[MLP TCG Pocket] MLP-DB.json ne contient aucune extension exploitable : mode démonstration activé.',
      );
      return { sets: demoSets(), source: 'demo' };
    }
    return { sets, source: 'file' };
  } catch {
    console.info(
      '[MLP TCG Pocket] Chargement de MLP-DB.json indisponible : mode démonstration activé (30 cartes).',
    );
    return { sets: demoSets(), source: 'demo' };
  }
}
