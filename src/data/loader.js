/**
 * Chargeur et normaliseur tolérant de base de données MLP-DB.json.
 * Accepte 4 structures courantes :
 *   1. Tableau plat de cartes : [ { ... }, ... ]
 *   2. Objet avec propriété cards : { cards: [ ... ] }
 *   3. Objet avec extensions : { sets: [ { id|code, name|nom, cards: [...] } ] }
 *   4. Dictionnaire indexé par nom d'extension : { "Série 1": [ ... ] }
 * Conserve uniquement les métadonnées de collection (type, traits, chapitre,
 * orientation paysage, variante ※) et exclut strictement toute stat de combat.
 */
import { CONFIG } from '../config.js';
import { DB_URL, CARDS_BASE, PACKS_BASE } from '../paths.js';
import { demoSets } from './demo.js';

const warnedRarities = new Set();

const RARITY_SCORE = { R: 1, SR: 2, SSR: 3, UR: 4, LR: 5 };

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
  return (
    String(value || 'serie')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'serie'
  );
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
 * Normalise un type de carte vers l'une des 6 clés officielles.
 * @param {unknown} raw
 * @returns {string}
 */
export function normalizeCardType(raw) {
  const key = String(raw ?? '').trim().toLowerCase();
  if (CONFIG.TYPE_ALIASES[key]) {
    return CONFIG.TYPE_ALIASES[key];
  }
  const direct = CONFIG.CARD_TYPE_ORDER.find((t) => t.toLowerCase() === key);
  return direct || 'Character';
}

/**
 * Encode chaque segment d'un chemin relatif (indispensable pour les noms Unicode comme ※).
 * @param {string} path
 * @returns {string}
 */
function encodePathSegments(path) {
  return path
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      try {
        return encodeURIComponent(decodeURIComponent(segment));
      } catch {
        return encodeURIComponent(segment);
      }
    })
    .join('/');
}

/**
 * Construit l'URL finale d'une image de carte.
 * Si aucun champ image n'est fourni, résout automatiquement `<id>.webp` (format MLP-DB Kayou).
 * @param {unknown} rawImage
 * @param {unknown} [rawId]
 * @returns {string | null}
 */
function resolveImageUrl(rawImage, rawId) {
  if (rawImage && typeof rawImage === 'string') {
    const trimmed = rawImage.trim();
    if (trimmed) {
      if (/^(https?:)?\/\//i.test(trimmed) || trimmed.startsWith('data:')) {
        return trimmed;
      }
      const cleaned = trimmed.replace(/^\.?\//, '').replace(/^cards\//i, '');
      return `${CARDS_BASE}${encodePathSegments(cleaned)}`;
    }
  }
  if (rawId && typeof rawId === 'string') {
    const trimmedId = rawId.trim();
    if (trimmedId) {
      return `${CARDS_BASE}${encodeURIComponent(trimmedId)}.webp`;
    }
  }
  return null;
}

/**
 * Normalise les sous-types / espèces en tableau de chaînes propres.
 * @param {unknown} raw
 * @returns {string[]}
 */
function normalizeSubtypes(raw) {
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item ?? '').trim()).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(/[,/]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Normalise un enregistrement de carte individuel.
 * Ignore strictement les statistiques de combat (cost, power, ability, ability_th…).
 * @param {object} raw
 * @param {string} setId
 * @param {number} fallbackNumber
 * @returns {object}
 */
function normalizeCard(raw, setId, fallbackNumber) {
  const rawNumber = raw.number ?? raw.no ?? raw.num ?? raw.index;
  const parsedNumber = Number.parseInt(rawNumber, 10);
  const number = Number.isFinite(parsedNumber) && parsedNumber > 0 ? parsedNumber : fallbackNumber;

  const rawId = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : null;
  const name = String(raw.name ?? raw.nom ?? raw.title ?? `Carte #${number}`).trim();
  const character = String(raw.character ?? raw.pony ?? raw.personnage ?? name).trim();
  const rawRarity = raw.rarity ?? raw.rarete ?? raw['rareté'] ?? raw.rank;
  const sourceRarity =
    rawRarity !== undefined && rawRarity !== null && String(rawRarity).trim()
      ? String(rawRarity).trim().toUpperCase()
      : null;
  const rarity = normalizeRarity(rawRarity);
  const type = normalizeCardType(raw.type ?? raw.cardType ?? raw.categorie);
  const typeMeta = CONFIG.CARD_TYPES[type] || CONFIG.CARD_TYPES.Character;
  const subtypes = normalizeSubtypes(raw.subtype ?? raw.subtypes ?? raw.traits);
  const isAlt = Boolean(
    (sourceRarity && sourceRarity.startsWith('※')) || (rawId && rawId.startsWith('※')),
  );
  const isLandscape = Boolean(typeMeta.landscape || raw.landscape);
  const storyStage = raw.story_stage ? String(raw.story_stage).trim() : null;
  const storyTitle = raw.story_title ? String(raw.story_title).trim() : null;
  const backType = typeMeta.backType === 'scene' ? 'scene' : 'main';
  const image = resolveImageUrl(
    raw.image ?? raw.img ?? raw.file ?? raw.filename ?? raw.picture,
    rawId,
  );
  const id = `${setId}:${number}`;

  return {
    id,
    code: rawId,
    setId,
    number,
    name,
    rarity,
    sourceRarity,
    type,
    subtypes,
    isAlt,
    isLandscape,
    storyStage,
    storyTitle,
    backType,
    image,
    character,
    hue: Number.isFinite(raw.hue) ? raw.hue : hashHue(character),
  };
}

/**
 * Sélectionne jusqu'à 4 cartes vedettes variées (format portrait privilégié, rareté haute).
 * @param {Array<object>} cards
 * @returns {Array<object>}
 */
function pickFeaturedCards(cards) {
  const candidates = [...cards]
    .filter((card) => !card.isLandscape)
    .sort((a, b) => {
      const diff = (RARITY_SCORE[b.rarity] || 0) - (RARITY_SCORE[a.rarity] || 0);
      if (diff !== 0) return diff;
      if (a.isAlt !== b.isAlt) return a.isAlt ? -1 : 1;
      return a.number - b.number;
    });

  const pool = candidates.length >= 4 ? candidates : cards;
  const picked = [];
  const usedNames = new Set();

  for (const card of pool) {
    if (picked.length >= 4) break;
    const key = (card.character || card.name).toLowerCase();
    if (usedNames.has(key)) continue;
    usedNames.add(key);
    picked.push(card);
  }

  for (const card of pool) {
    if (picked.length >= 4) break;
    if (!picked.includes(card)) picked.push(card);
  }

  return picked;
}

/**
 * Regroupe et trie une liste plate de cartes par extension.
 * @param {Array<object>} cards
 * @returns {Array<object>}
 */
function groupFlatCards(cards) {
  const buckets = new Map();

  for (const raw of cards) {
    if (!raw || typeof raw !== 'object') continue;
    const setName = String(
      raw.set ?? raw.deck ?? raw.series ?? raw.serie ?? raw.extension ?? raw.setName ?? 'Collection',
    ).trim();
    const setId = slugify(setName);
    if (!buckets.has(setId)) {
      buckets.set(setId, { id: setId, name: setName, rawCards: [] });
    }
    buckets.get(setId).rawCards.push(raw);
  }

  return Array.from(buckets.values())
    .map((bucket) => finalizeSet(bucket.id, bucket.name, bucket.rawCards))
    .filter((set) => set.cards.length > 0)
    .sort((a, b) => {
      const orderA = CONFIG.KNOWN_SETS[a.id]?.order ?? 999;
      const orderB = CONFIG.KNOWN_SETS[b.id]?.order ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      return a.name.localeCompare(b.name, 'fr');
    });
}

/**
 * Finalise une extension en dédupliquant les numéros, calculant les types et cartes vedettes.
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

  const typeCounts = {};
  for (const card of cards) {
    typeCounts[card.type] = (typeCounts[card.type] || 0) + 1;
  }

  const featuredCards = pickFeaturedCards(cards);
  const known = CONFIG.KNOWN_SETS[id];
  const fallbackCover = featuredCards[0]?.image || cards[cards.length - 1]?.image || null;

  return {
    id,
    code: known?.code || id.toUpperCase(),
    name: known?.name || name,
    shortTitle: known?.shortTitle || name,
    subtitle: known?.subtitle || 'Extension de collection',
    category: known?.category || 'Extensions',
    hue: known?.hue ?? hashHue(name),
    packImage: known?.packFile ? `${PACKS_BASE}${encodeURIComponent(known.packFile)}` : null,
    coverCardImage: known?.coverCardFile
      ? `${CARDS_BASE}${encodeURIComponent(known.coverCardFile)}`
      : fallbackCover,
    typeCounts,
    featuredCards,
    cards,
  };
}

/**
 * Normalise la charge utile JSON brute en tableau d'extensions exploitables.
 * @param {unknown} payload
 * @returns {Array<object>}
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

  const entries = Object.entries(payload).filter(([, value]) => Array.isArray(value));
  if (entries.length > 0) {
    return entries
      .map(([name, rawCards]) => finalizeSet(slugify(name), name.trim(), rawCards))
      .filter((set) => set.cards.length > 0);
  }

  return [];
}

/**
 * Construit les packs spéciaux thématiques à partir des cartes uniques déjà chargées.
 * @param {Array<object>} baseSets
 * @returns {Array<object>}
 */
function buildSpecialPacks(baseSets) {
  const uniqueMap = new Map();
  for (const set of baseSets) {
    for (const card of set.cards) {
      if (!uniqueMap.has(card.id)) uniqueMap.set(card.id, card);
    }
  }
  const allUniqueCards = Array.from(uniqueMap.values());
  const specials = [];

  for (const spec of CONFIG.SPECIAL_PACKS || []) {
    let cards = [];
    if (spec.filterType === 'alt') {
      cards = allUniqueCards.filter((c) => c.isAlt);
    } else if (spec.filterType === 'scene') {
      cards = allUniqueCards.filter((c) => c.type === 'Scene');
    } else if (spec.filterType === 'story') {
      cards = allUniqueCards.filter((c) => c.type === 'Story');
    } else {
      cards = [...allUniqueCards];
    }
    if (cards.length === 0) continue;

    const typeCounts = {};
    for (const card of cards) {
      typeCounts[card.type] = (typeCounts[card.type] || 0) + 1;
    }
    const featuredCards = pickFeaturedCards(cards);
    const fallbackCover = featuredCards[0]?.image || cards[cards.length - 1]?.image || null;

    specials.push({
      id: spec.id,
      code: spec.code,
      name: spec.name,
      shortTitle: spec.shortTitle,
      subtitle: spec.subtitle,
      category: spec.category,
      hue: spec.hue,
      isSpecial: true,
      packImage: null,
      coverCardImage: spec.coverCardFile
        ? `${CARDS_BASE}${encodeURIComponent(spec.coverCardFile)}`
        : fallbackCover,
      typeCounts,
      featuredCards,
      cards,
    });
  }

  return specials;
}

/**
 * Retourne la liste dédupliquée des cartes uniques à travers toutes les extensions.
 * @param {Array<object>} sets
 * @returns {Array<object>}
 */
export function getUniqueCards(sets) {
  const seen = new Set();
  const list = [];
  for (const set of sets) {
    for (const card of set.cards) {
      if (seen.has(card.id)) continue;
      seen.add(card.id);
      list.push(card);
    }
  }
  return list;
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
      const demo = demoSets();
      return { sets: [...demo, ...buildSpecialPacks(demo)], source: 'demo' };
    }
    const payload = await response.json();
    const baseSets = normalizeDatabase(payload);
    if (baseSets.length === 0) {
      console.info(
        '[MLP TCG Pocket] MLP-DB.json ne contient aucune extension exploitable : mode démonstration activé.',
      );
      const demo = demoSets();
      return { sets: [...demo, ...buildSpecialPacks(demo)], source: 'demo' };
    }
    return { sets: [...baseSets, ...buildSpecialPacks(baseSets)], source: 'file' };
  } catch {
    console.info(
      '[MLP TCG Pocket] Chargement de MLP-DB.json indisponible : mode démonstration activé (30 cartes).',
    );
    const demo = demoSets();
    return { sets: [...demo, ...buildSpecialPacks(demo)], source: 'demo' };
  }
}
