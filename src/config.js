/**
 * Constantes centrales de gameplay, d'économie et de normalisation.
 * Aucune dépendance à l'environnement navigateur ou Vite.
 */

const RARITIES = Object.freeze(['R', 'SR', 'SSR', 'UR', 'LR']);

const RARITY_LABELS = Object.freeze({
  R: 'Rare',
  SR: 'Super Rare',
  SSR: 'Super Super Rare',
  UR: 'Ultra Rare',
  LR: 'Legendary Rare',
});

const SLOT_RATES = Object.freeze([
  Object.freeze({ R: 0.9, SR: 0.1 }),
  Object.freeze({ R: 0.9, SR: 0.1 }),
  Object.freeze({ R: 0.9, SR: 0.1 }),
  Object.freeze({ R: 0.65, SR: 0.28, SSR: 0.07 }),
  Object.freeze({ SR: 0.62, SSR: 0.25, UR: 0.1, LR: 0.03 }),
]);

const RAINBOW_RATES = Object.freeze({
  SR: 0.35,
  SSR: 0.35,
  UR: 0.2,
  LR: 0.1,
});

const EXCHANGE_COST = Object.freeze({
  R: 15,
  SR: 35,
  SSR: 70,
  UR: 150,
  LR: 250,
});

const RARITY_ALIASES = Object.freeze({
  r: 'R',
  rare: 'R',
  c: 'R',
  common: 'R',
  commune: 'R',
  u: 'R',
  uncommon: 'R',
  sr: 'SR',
  'super rare': 'SR',
  'super-rare': 'SR',
  superrare: 'SR',
  ssr: 'SSR',
  'super super rare': 'SSR',
  'super-super-rare': 'SSR',
  supersuperrare: 'SSR',
  ur: 'UR',
  'ultra rare': 'UR',
  'ultra-rare': 'UR',
  ultrarare: 'UR',
  hr: 'UR',
  sp: 'UR',
  lr: 'LR',
  legendary: 'LR',
  'legendary rare': 'LR',
  'legendary-rare': 'LR',
  couronne: 'LR',
  crown: 'LR',
  cr: 'LR',
  lsr: 'LR',
  sgr: 'LR',
  sc: 'LR',
  zr: 'LR',
  xr: 'LR',
});

export const CONFIG = Object.freeze({
  RARITIES,
  RARITY_LABELS,
  SLOT_RATES,
  PACK_SIZE: 5,
  RAINBOW_CHANCE: 0.01,
  RAINBOW_RATES,
  POINTS_PER_PACK: 5,
  EXCHANGE_COST,
  VITALITY_MAX: 2,
  RECHARGE_MINUTES: 15,
  RECHARGE_MS: 15 * 60 * 1000,
  HOURGLASS_MINUTES: 5,
  HOURGLASS_MS: 5 * 60 * 1000,
  START_HOURGLASSES: 12,
  HOURGLASS_PER_PACK: 1,
  MAX_FAVORITES: 3,
  WHEEL_COUNT: 10,
  RARITY_ALIASES,
  STORAGE_KEY: 'mlp-tcg-pocket:v1',
  STATE_VERSION: 1,
});
