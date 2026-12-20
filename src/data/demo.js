/**
 * Jeu de données de démonstration cohérent (30 cartes sur les 5 raretés)
 * chargé automatiquement si public/data/MLP-DB.json est absent.
 * Répartition : R (12), SR (8), SSR (5), UR (3), LR (2).
 */

const DEMO_CARDS = [
  // R — 12 cartes
  { number: 1, name: 'Twilight Sparkle', rarity: 'R', character: 'Twilight Sparkle', hue: 268 },
  { number: 2, name: 'Rainbow Dash', rarity: 'R', character: 'Rainbow Dash', hue: 198 },
  { number: 3, name: 'Pinkie Pie', rarity: 'R', character: 'Pinkie Pie', hue: 332 },
  { number: 4, name: 'Fluttershy', rarity: 'R', character: 'Fluttershy', hue: 48 },
  { number: 5, name: 'Rarity', rarity: 'R', character: 'Rarity', hue: 222 },
  { number: 6, name: 'Applejack', rarity: 'R', character: 'Applejack', hue: 28 },
  { number: 7, name: 'Spike', rarity: 'R', character: 'Spike', hue: 145 },
  { number: 8, name: 'Apple Bloom', rarity: 'R', character: 'Apple Bloom', hue: 14 },
  { number: 9, name: 'Sweetie Belle', rarity: 'R', character: 'Sweetie Belle', hue: 292 },
  { number: 10, name: 'Scootaloo', rarity: 'R', character: 'Scootaloo', hue: 22 },
  { number: 11, name: 'Derpy Hooves', rarity: 'R', character: 'Derpy Hooves', hue: 205 },
  { number: 12, name: 'Trixie', rarity: 'R', character: 'Trixie', hue: 214 },

  // SR — 8 cartes
  { number: 13, name: 'Twilight en bibliothèque', rarity: 'SR', character: 'Twilight Sparkle', hue: 274 },
  { number: 14, name: 'Rainbow Wonderbolt', rarity: 'SR', character: 'Rainbow Dash', hue: 194 },
  { number: 15, name: 'Pinkie en fête', rarity: 'SR', character: 'Pinkie Pie', hue: 338 },
  { number: 16, name: 'Fluttershy des bois', rarity: 'SR', character: 'Fluttershy', hue: 112 },
  { number: 17, name: 'Rarity haute couture', rarity: 'SR', character: 'Rarity', hue: 236 },
  { number: 18, name: 'Applejack au verger', rarity: 'SR', character: 'Applejack', hue: 34 },
  { number: 19, name: 'Starlight Glimmer', rarity: 'SR', character: 'Starlight Glimmer', hue: 300 },
  { number: 20, name: 'DJ Pon-3', rarity: 'SR', character: 'DJ Pon-3', hue: 186 },

  // SSR — 5 cartes
  { number: 21, name: 'Sunset Shimmer', rarity: 'SSR', character: 'Sunset Shimmer', hue: 18 },
  { number: 22, name: 'Princesse Cadance', rarity: 'SSR', character: 'Cadance', hue: 320 },
  { number: 23, name: 'Shining Armor', rarity: 'SSR', character: 'Shining Armor', hue: 212 },
  { number: 24, name: 'Discord', rarity: 'SSR', character: 'Discord', hue: 40 },
  { number: 25, name: 'Octavia Melody', rarity: 'SSR', character: 'Octavia', hue: 250 },

  // UR — 3 cartes
  { number: 26, name: 'Princesse Celestia', rarity: 'UR', character: 'Celestia', hue: 44 },
  { number: 27, name: 'Princesse Luna', rarity: 'UR', character: 'Luna', hue: 242 },
  { number: 28, name: 'Rainbow Arc-en-Ciel', rarity: 'UR', character: 'Rainbow Dash', hue: 190 },

  // LR — 2 cartes
  { number: 29, name: 'Harmonie de Twilight', rarity: 'LR', character: 'Twilight Sparkle', hue: 278 },
  { number: 30, name: 'Éclipse royale', rarity: 'LR', character: 'Celestia & Luna', hue: 262 },
];

/**
 * Retourne le tableau des extensions de démonstration normalisées.
 * @returns {Array<{ id: string, name: string, cards: Array }>}
 */
export function demoSets() {
  const setId = 'demo-harmonie';
  return [
    {
      id: setId,
      name: 'Harmonie (démo)',
      hue: 270,
      cards: DEMO_CARDS.map((card) => ({
        id: `${setId}:${card.number}`,
        setId,
        number: card.number,
        name: card.name,
        rarity: card.rarity,
        image: null,
        character: card.character,
        hue: card.hue,
      })),
    },
  ];
}
