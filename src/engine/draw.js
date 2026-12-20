/**
 * Moteur de tirage pur pour MLP TCG Pocket.
 * Respecte l'échelle R / SR / SSR / UR / LR, le Booster Arc-en-Ciel (1 %)
 * et un repli sûr si une extension ne contient aucune carte d'une rareté donnée.
 */
import { CONFIG } from '../config.js';
import { defaultRng } from './rng.js';

/**
 * Choisit une clé de rareté selon une table de probabilités cumulatives.
 * @param {Record<string, number>} rates
 * @param {() => number} [rng]
 * @returns {string}
 */
export function pickRarity(rates, rng = defaultRng) {
  const entries = Object.entries(rates);
  const roll = rng();
  let cumulative = 0;

  for (const [rarity, probability] of entries) {
    cumulative += probability;
    if (roll < cumulative) {
      return rarity;
    }
  }

  return entries[entries.length - 1][0];
}

/**
 * Trouve le pool non vide le plus proche : d'abord en descendant vers les
 * raretés inférieures, puis en remontant si nécessaire.
 * @param {Record<string, Array>} pools
 * @param {string} targetRarity
 * @returns {Array}
 */
function resolvePool(pools, targetRarity) {
  if (pools[targetRarity] && pools[targetRarity].length > 0) {
    return pools[targetRarity];
  }

  const order = CONFIG.RARITIES;
  const idx = order.indexOf(targetRarity);

  for (let i = idx - 1; i >= 0; i--) {
    const candidate = pools[order[i]];
    if (candidate && candidate.length > 0) return candidate;
  }

  for (let i = idx + 1; i < order.length; i++) {
    const candidate = pools[order[i]];
    if (candidate && candidate.length > 0) return candidate;
  }

  return Object.values(pools).find((list) => list.length > 0) || [];
}

/**
 * Regroupe les cartes d'une extension par rareté.
 * @param {Array} cards
 * @returns {Record<string, Array>}
 */
function buildPools(cards) {
  const pools = {};
  for (const rarity of CONFIG.RARITIES) {
    pools[rarity] = [];
  }
  for (const card of cards) {
    if (!pools[card.rarity]) pools[card.rarity] = [];
    pools[card.rarity].push(card);
  }
  return pools;
}

/**
 * Tire un booster de 5 cartes dans l'extension fournie.
 * @param {{ id: string, name: string, cards: Array }} set
 * @param {() => number} [rng]
 * @returns {{ setId: string, cards: Array, isRainbow: boolean, hint: 'rainbow' | 'gold' | null }}
 */
export function drawPack(set, rng = defaultRng) {
  if (!set || !Array.isArray(set.cards) || set.cards.length === 0) {
    throw new Error('Impossible de tirer un booster dans une extension vide.');
  }

  const pools = buildPools(set.cards);
  const isRainbow = rng() < CONFIG.RAINBOW_CHANCE;
  const cards = [];

  for (let slot = 0; slot < CONFIG.PACK_SIZE; slot++) {
    const rates = isRainbow ? CONFIG.RAINBOW_RATES : CONFIG.SLOT_RATES[slot];
    const rarity = pickRarity(rates, rng);
    const pool = resolvePool(pools, rarity);
    const pick = pool[Math.floor(rng() * pool.length)];
    cards.push(pick);
  }

  const hasLR = cards.some((card) => card.rarity === 'LR');
  const hasUR = cards.some((card) => card.rarity === 'UR');

  let hint = null;
  if (isRainbow || hasLR) {
    hint = 'rainbow';
  } else if (hasUR) {
    hint = 'gold';
  }

  return {
    setId: set.id,
    cards,
    isRainbow,
    hint,
  };
}
