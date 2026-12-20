/**
 * Simulation statistique du moteur de tirage sur 200 000 boosters.
 * Exécution : npm run simulate
 */
import { CONFIG } from '../src/config.js';
import { demoSets } from '../src/data/demo.js';
import { drawPack } from '../src/engine/draw.js';
import { createSeededRng } from '../src/engine/rng.js';

const PACKS = 200_000;
const set = demoSets()[0];
const rng = createSeededRng(20261220);

const slotCounts = Array.from({ length: CONFIG.PACK_SIZE }, () => ({
  R: 0,
  SR: 0,
  SSR: 0,
  UR: 0,
  LR: 0,
}));

let normalPacks = 0;
let rainbowPacks = 0;
let maxDelta = 0;

for (let i = 0; i < PACKS; i++) {
  const pack = drawPack(set, rng);
  if (pack.isRainbow) {
    rainbowPacks += 1;
    continue;
  }
  normalPacks += 1;
  pack.cards.forEach((card, slot) => {
    slotCounts[slot][card.rarity] += 1;
  });
}

console.log(`Simulation sur ${PACKS.toLocaleString('fr-FR')} boosters (${set.name})`);
console.log('------------------------------------------------------------');

const rainbowPct = (rainbowPacks / PACKS) * 100;
const rainbowExpected = CONFIG.RAINBOW_CHANCE * 100;
console.log(
  `Booster Arc-en-Ciel : ${rainbowPct.toFixed(3)} % (attendu ${rainbowExpected.toFixed(2)} %)`,
);
console.log('');

slotCounts.forEach((counts, slot) => {
  const expected = CONFIG.SLOT_RATES[slot];
  const parts = CONFIG.RARITIES.filter((r) => expected[r] !== undefined).map((rarity) => {
    const pct = (counts[rarity] / normalPacks) * 100;
    const target = expected[rarity] * 100;
    const delta = Math.abs(pct - target);
    if (delta > maxDelta) maxDelta = delta;
    return `${rarity}: ${pct.toFixed(2)} % (attendu ${target.toFixed(0)} %, Δ ${delta.toFixed(2)})`;
  });
  console.log(`Slot ${slot + 1} -> ${parts.join(' | ')}`);
});

console.log('');
console.log(`Écart maximal observé : ${maxDelta.toFixed(3)} pt`);
if (maxDelta > 0.5 || Math.abs(rainbowPct - rainbowExpected) > 0.1) {
  console.error('ÉCART HORS TOLÉRANCE (±0,5 pt / ±0,1 pt).');
  process.exit(1);
}
console.log('Tolérances respectées.');
