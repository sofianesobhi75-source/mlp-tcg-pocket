/**
 * Générateur de nombres aléatoires injectable pour le moteur de tirage.
 * Permet d'exécuter des tests déterministes ou des simulations rapides.
 */

export const defaultRng = () => Math.random();

/**
 * Crée un PRNG déterministe (Mulberry32) à partir d'une graine entière.
 * @param {number} seed
 * @returns {() => number}
 */
export function createSeededRng(seed = 1337) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
