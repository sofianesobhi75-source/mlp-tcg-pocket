/**
 * Icônes SVG inline (navigation, raretés façon TCG Pocket, sablier, couronne).
 * Toutes décoratives : aria-hidden="true".
 */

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
