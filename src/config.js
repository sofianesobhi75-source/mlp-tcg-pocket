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
  // R — cartes de base Kayou & alias standards
  r: 'R',
  rare: 'R',
  c: 'R',
  common: 'R',
  commune: 'R',
  u: 'R',
  uncommon: 'R',
  er: 'R',
  pr: 'R',
  // SR
  sr: 'SR',
  spr: 'SR',
  'super rare': 'SR',
  'super-rare': 'SR',
  superrare: 'SR',
  // SSR
  ssr: 'SSR',
  gr: 'SSR',
  cr: 'SSR',
  '※er': 'SSR',
  '※pr': 'SSR',
  'super super rare': 'SSR',
  'super-super-rare': 'SSR',
  supersuperrare: 'SSR',
  // UR
  ur: 'UR',
  rr: 'UR',
  '※gr': 'UR',
  '※spr': 'UR',
  '※sr': 'UR',
  'ultra rare': 'UR',
  'ultra-rare': 'UR',
  ultrarare: 'UR',
  hr: 'UR',
  sp: 'UR',
  // LR — secrètes / couronnes
  lr: 'LR',
  '※cr': 'LR',
  '※rr': 'LR',
  legendary: 'LR',
  'legendary rare': 'LR',
  'legendary-rare': 'LR',
  couronne: 'LR',
  crown: 'LR',
  lsr: 'LR',
  sgr: 'LR',
  sc: 'LR',
  zr: 'LR',
  xr: 'LR',
});

const KNOWN_SETS = Object.freeze({
  bp01: Object.freeze({
    name: 'BP01 · Fantasy Wonderland',
    hue: 272,
    packFile: 'BP01-a2.webp',
    order: 1,
  }),
  bp02: Object.freeze({ name: 'BP02 · Série 2', hue: 332, order: 2 }),
  sd01: Object.freeze({ name: 'SD01 · Collection Starter', hue: 202, order: 3 }),
  pr: Object.freeze({ name: 'PR · Cartes Promo', hue: 44, order: 4 }),
  sd01a: Object.freeze({ name: 'SD01A · Twilight Sparkle', hue: 268, order: 5 }),
  sd01b: Object.freeze({ name: 'SD01B · Fluttershy', hue: 52, order: 6 }),
  sd01c: Object.freeze({ name: 'SD01C · Pinkie Pie', hue: 336, order: 7 }),
  sd01d: Object.freeze({ name: 'SD01D · Applejack', hue: 28, order: 8 }),
  sd01e: Object.freeze({ name: 'SD01E · Rainbow Dash', hue: 198, order: 9 }),
  sd01f: Object.freeze({ name: 'SD01F · Rarity', hue: 232, order: 10 }),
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
  KNOWN_SETS,
  STORAGE_KEY: 'mlp-tcg-pocket:v1',
  STATE_VERSION: 1,
});
