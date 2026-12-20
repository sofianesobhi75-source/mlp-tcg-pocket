/**
 * Jeu de données de démonstration cohérent (30 cartes sur les 5 raretés
 * et les 6 types de cartes) chargé automatiquement si MLP-DB.json est absent.
 * Répartition : R (12), SR (8), SSR (5), UR (3), LR (2).
 */

const DEMO_CARDS = [
  // R — 12 cartes
  { number: 1, name: 'Twilight Sparkle', rarity: 'R', type: 'Character', subtypes: ['Unicorn'], character: 'Twilight Sparkle', hue: 268 },
  { number: 2, name: 'Rainbow Dash', rarity: 'R', type: 'Character', subtypes: ['Pegasus'], character: 'Rainbow Dash', hue: 198 },
  { number: 3, name: 'Pinkie Pie', rarity: 'R', type: 'Character', subtypes: ['Earth Pony'], character: 'Pinkie Pie', hue: 332 },
  { number: 4, name: 'Fluttershy', rarity: 'R', type: 'Character', subtypes: ['Pegasus'], character: 'Fluttershy', hue: 48 },
  { number: 5, name: 'Rarity', rarity: 'R', type: 'Character', subtypes: ['Unicorn'], character: 'Rarity', hue: 222 },
  { number: 6, name: 'Applejack', rarity: 'R', type: 'Character', subtypes: ['Earth Pony'], character: 'Applejack', hue: 28 },
  { number: 7, name: 'Spike', rarity: 'R', type: 'Character', subtypes: ['Dragon'], character: 'Spike', hue: 145 },
  { number: 8, name: 'Apple Bloom', rarity: 'R', type: 'Event', subtypes: ['Everyday'], character: 'Apple Bloom', hue: 14 },
  { number: 9, name: 'Fête surprise', rarity: 'R', type: 'Event', subtypes: ['Everyday'], character: 'Pinkie Pie', hue: 292 },
  { number: 10, name: 'Chapeau d’Applejack', rarity: 'R', type: 'Item', subtypes: [], character: 'Applejack', hue: 22 },
  { number: 11, name: 'Ponyville au matin', rarity: 'R', type: 'Scene', subtypes: [], character: 'Ponyville', hue: 205 },
  { number: 12, name: 'L’invitation au gala', rarity: 'R', type: 'Story', storyStage: 'I', subtypes: [], character: 'Trixie', hue: 214 },

  // SR — 8 cartes
  { number: 13, name: 'Twilight en bibliothèque', rarity: 'SR', type: 'Main Character', subtypes: ['Unicorn'], character: 'Twilight Sparkle', hue: 274 },
  { number: 14, name: 'Rainbow Wonderbolt', rarity: 'SR', type: 'Main Character', subtypes: ['Pegasus'], character: 'Rainbow Dash', hue: 194 },
  { number: 15, name: 'Pinkie en fête', rarity: 'SR', type: 'Character', subtypes: ['Earth Pony'], character: 'Pinkie Pie', hue: 338 },
  { number: 16, name: 'Fluttershy des bois', rarity: 'SR', type: 'Character', subtypes: ['Pegasus'], character: 'Fluttershy', hue: 112 },
  { number: 17, name: 'Diadème royal', rarity: 'SR', type: 'Item', subtypes: [], character: 'Rarity', hue: 236 },
  { number: 18, name: 'La Ferme Douce-Pomme', rarity: 'SR', type: 'Scene', subtypes: [], character: 'Applejack', hue: 34 },
  { number: 19, name: 'Starlight Glimmer', rarity: 'SR', type: 'Event', subtypes: ['Unicorn'], character: 'Starlight Glimmer', hue: 300 },
  { number: 20, name: 'Le grand concert', rarity: 'SR', type: 'Story', storyStage: 'II', subtypes: [], character: 'DJ Pon-3', hue: 186 },

  // SSR — 5 cartes
  { number: 21, name: 'Sunset Shimmer', rarity: 'SSR', type: 'Character', subtypes: ['Unicorn'], character: 'Sunset Shimmer', hue: 18 },
  { number: 22, name: 'Princesse Cadance', rarity: 'SSR', type: 'Main Character', subtypes: ['Alicorn'], character: 'Cadance', hue: 320 },
  { number: 23, name: 'Shining Armor', rarity: 'SSR', type: 'Item', subtypes: ['Unicorn'], character: 'Shining Armor', hue: 212 },
  { number: 24, name: 'Château de Canterlot', rarity: 'SSR', type: 'Scene', subtypes: [], character: 'Canterlot', hue: 40 },
  { number: 25, name: 'Le bal des étoiles', rarity: 'SSR', type: 'Story', storyStage: 'III', subtypes: [], character: 'Octavia', hue: 250 },

  // UR — 3 cartes
  { number: 26, name: 'Princesse Celestia', rarity: 'UR', type: 'Main Character', subtypes: ['Alicorn'], character: 'Celestia', hue: 44 },
  { number: 27, name: 'Princesse Luna', rarity: 'UR', type: 'Main Character', subtypes: ['Alicorn'], character: 'Luna', hue: 242 },
  { number: 28, name: 'Rainbow Arc-en-Ciel', rarity: 'UR', type: 'Event', subtypes: ['Pegasus'], character: 'Rainbow Dash', hue: 190 },

  // LR — 2 cartes
  { number: 29, name: 'Harmonie de Twilight', rarity: 'LR', type: 'Main Character', subtypes: ['Alicorn'], character: 'Twilight Sparkle', hue: 278 },
  { number: 30, name: 'Éclipse royale', rarity: 'LR', type: 'Character', subtypes: ['Alicorn'], character: 'Celestia & Luna', hue: 262 },
];

/**
 * Retourne le tableau des extensions de démonstration normalisées.
 * @returns {Array<object>}
 */
export function demoSets() {
  const setId = 'demo-harmonie';
  const cards = DEMO_CARDS.map((card) => ({
    id: `${setId}:${card.number}`,
    code: `DEMO-${String(card.number).padStart(2, '0')}`,
    setId,
    number: card.number,
    name: card.name,
    rarity: card.rarity,
    sourceRarity: card.rarity,
    type: card.type,
    subtypes: card.subtypes,
    isAlt: false,
    isLandscape: card.type === 'Story',
    storyStage: card.storyStage || null,
    storyTitle: null,
    backType: card.type === 'Scene' ? 'scene' : 'main',
    image: null,
    character: card.character,
    hue: card.hue,
  }));

  const typeCounts = cards.reduce((acc, c) => {
    acc[c.type] = (acc[c.type] || 0) + 1;
    return acc;
  }, {});

  return [
    {
      id: setId,
      code: 'DEMO',
      name: 'Harmonie (démo)',
      shortTitle: 'Harmonie',
      subtitle: 'Jeu de démonstration local',
      category: 'Extensions principales',
      hue: 270,
      packImage: null,
      coverCardImage: null,
      typeCounts,
      featuredCards: cards.slice(-4).reverse(),
      cards,
    },
  ];
}
