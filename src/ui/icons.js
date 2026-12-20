/**
 * Icônes SVG inline (navigation, raretés façon TCG Pocket, 6 types de cartes,
 * contrôles d'interface). Toutes décoratives : aria-hidden="true".
 */
import { CONFIG } from '../config.js';

export const ICONS = {
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M6 7h12M6 17h12"/><path d="m12 9.5.9 1.9 2.1.3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.4 2.1-.3Z"/></svg>`,
  binder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="13" width="7" height="7" rx="1.5"/><rect x="14" y="13" width="7" height="7" rx="1.5"/></svg>`,
  profile: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>`,
  hourglass: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12M6 21h12"/><path d="M7 3v3.5c0 2.5 5 5.5 5 5.5s5-3 5-5.5V3"/><path d="M7 21v-3.5c0-2.5 5-5.5 5-5.5s5 3 5 5.5V21"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
  flip: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 15.4-6.4L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.4 6.4L3 16"/><path d="M3 21v-5h5"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.7 5.7 6.3.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2-4.5-4.4 6.3-.9L12 2.5z"/></svg>`,
  crown: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 18L2 7l5.5 4.5L12 5l4.5 6.5L22 7l-1 11H3z"/><rect x="4" y="19.5" width="16" height="2" rx="1"/></svg>`,
  sparkle: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2z"/></svg>`,
  diamond: `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.5l5.5 6.5L8 14.5 2.5 8 8 1.5z"/></svg>`,
  star: `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.2l2.1 4.4 4.8.7-3.5 3.4.8 4.8L8 12.2l-4.2 2.3.8-4.8-3.5-3.4 4.8-.7L8 1.2z"/></svg>`,
  grid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
  chevronLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>`,
  chevronRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`,
  layers: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/></svg>`,
  volumeOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>`,
  volumeOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>`,
  // 6 types de cartes Kayou
  typeCharacter: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>`,
  typeMain: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.8 5.9 6.5.9-4.7 4.5 1.1 6.4L12 17.1l-5.7 3.1 1.1-6.4-4.7-4.5 6.5-.9L12 2.5Z"/></svg>`,
  typeEvent: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 10-12h-7l0-8Z"/></svg>`,
  typeItem: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>`,
  typeScene: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 15 5-5 4 4 3-3 6 5"/><circle cx="8.5" cy="9.5" r="1.2" fill="currentColor" stroke="none"/></svg>`,
  typeStory: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v18H6.5A2.5 2.5 0 0 0 4 21V5.5Z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v18h5.5a2.5 2.5 0 0 1 2.5 0V5.5Z"/></svg>`,
};

const TYPE_ICON_MAP = {
  Character: ICONS.typeCharacter,
  'Main Character': ICONS.typeMain,
  Event: ICONS.typeEvent,
  Item: ICONS.typeItem,
  Scene: ICONS.typeScene,
  Story: ICONS.typeStory,
};

/**
 * Retourne le HTML de l'indicateur visuel de rareté façon Pokémon TCG Pocket.
 * R = ◆, SR = ◆◆, SSR = ◆◆◆, UR = ★, LR = couronne.
 * @param {'R'|'SR'|'SSR'|'UR'|'LR'} rarity
 * @returns {string}
 */
export function renderRarityIcon(rarity) {
  let glyph = ICONS.diamond;
  if (rarity === 'SR') glyph = `${ICONS.diamond}${ICONS.diamond}`;
  else if (rarity === 'SSR') glyph = `${ICONS.diamond}${ICONS.diamond}${ICONS.diamond}`;
  else if (rarity === 'UR') glyph = ICONS.star;
  else if (rarity === 'LR') glyph = ICONS.crown;

  return `<span class="rarity-pip" data-rarity="${rarity}" title="${rarity}" aria-label="Rareté ${rarity}">${glyph}</span>`;
}

/**
 * Retourne le SVG inline associé à un type de carte.
 * @param {string} type
 * @returns {string}
 */
export function renderTypeIcon(type) {
  return TYPE_ICON_MAP[type] || ICONS.typeCharacter;
}

/**
 * Retourne un badge HTML de type de carte coloré.
 * @param {string} type
 * @param {{ compact?: boolean }} [options]
 * @returns {string}
 */
export function renderTypeBadge(type, { compact = false } = {}) {
  const meta = CONFIG.CARD_TYPES[type] || CONFIG.CARD_TYPES.Character;
  const label = compact ? meta.label : meta.label;
  return `<span class="type-badge" data-type="${meta.id}" style="--type-color:${meta.color}">${renderTypeIcon(meta.id)}<span>${label}</span></span>`;
}
