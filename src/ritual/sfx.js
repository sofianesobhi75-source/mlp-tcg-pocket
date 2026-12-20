/**
 * Synthétiseur audio tactile léger (Web Audio API, zéro dépendance).
 * Gère les sons physiques du rituel : clics de roue, crépitement aluminium
 * pendant la découpe, rupture du sachet, glissement cartonné et accords
 * progressifs selon la rareté. Totalement silencieux si muté, indisponible
 * ou si prefers-reduced-motion est actif.
 */

const SFX_STORAGE_KEY = 'mlp-tcg-pocket:sfx';

let audioCtx = null;
let noiseBuffer = null;
let lastTearTick = 0;

function readEnabledPref() {
  try {
    const raw = window.localStorage.getItem(SFX_STORAGE_KEY);
    if (raw === null) return true;
    return raw === '1';
  } catch {
    return true;
  }
}

let soundEnabled = readEnabledPref();

function reducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function isSoundEnabled() {
  return soundEnabled;
}

export function toggleSound() {
  soundEnabled = !soundEnabled;
  try {
    window.localStorage.setItem(SFX_STORAGE_KEY, soundEnabled ? '1' : '0');
  } catch {
    // Stockage indisponible : la préférence reste en mémoire.
  }
  return soundEnabled;
}

function getContext() {
  if (!soundEnabled || reducedMotion() || typeof window === 'undefined') {
    return null;
  }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.5);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function playTone(ctx, freq, startOffset, duration, gainPeak, type = 'sine', slideTo = null) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playNoise(ctx, startOffset, duration, freq, q, gainPeak) {
  const now = ctx.currentTime + startOffset;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, now);
  filter.Q.setValueAtTime(q, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.01, duration * 0.3));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + duration + 0.02);
}

/** Petit clic feutré quand un booster passe au centre de la roue. */
export function playWheelTick() {
  try {
    const ctx = getContext();
    if (!ctx) return;
    playTone(ctx, 520, 0, 0.045, 0.05, 'triangle', 260);
  } catch {
    // Silencieux si bloqué.
  }
}

/** Souffle léger lors du retournement d'un booster ou d'une carte. */
export function playFlip() {
  try {
    const ctx = getContext();
    if (!ctx) return;
    playNoise(ctx, 0, 0.11, 1400, 1.4, 0.06);
    playTone(ctx, 320, 0, 0.09, 0.03, 'sine', 540);
  } catch {
    // Silencieux si bloqué.
  }
}

/** Crépitement aluminium modulé pendant le glissement sur la ligne de découpe. */
export function playTearProgress(progress) {
  const nowMs = performance.now();
  if (nowMs - lastTearTick < 55) return;
  lastTearTick = nowMs;

  try {
    const ctx = getContext();
    if (!ctx) return;
    const freq = 2200 + Math.min(1, Math.max(0, progress)) * 2300;
    playNoise(ctx, 0, 0.038, freq, 2.2, 0.055);
  } catch {
    // Silencieux si bloqué.
  }
}

/** Déchirure finale + éclat cristallin à la rupture du sachet. */
export function playTearBurst() {
  try {
    const ctx = getContext();
    if (!ctx) return;
    playNoise(ctx, 0, 0.22, 3000, 0.9, 0.12);
    playTone(ctx, 523.25, 0.03, 0.24, 0.06, 'sine', 659.25);
    playTone(ctx, 783.99, 0.08, 0.28, 0.055, 'triangle');
    playTone(ctx, 1046.5, 0.13, 0.34, 0.05, 'sine');
  } catch {
    // Silencieux si bloqué.
  }
}

/** Frottement doux cartonné quand on glisse ou lance une carte. */
export function playCardSlide() {
  try {
    const ctx = getContext();
    if (!ctx) return;
    playNoise(ctx, 0, 0.12, 950, 1.1, 0.075);
  } catch {
    // Silencieux si bloqué.
  }
}

/** Timbre progressif selon la rareté de la carte révélée. */
export function playRarityReveal(rarity, isRainbow = false) {
  try {
    const ctx = getContext();
    if (!ctx) return;
    if (isRainbow || rarity === 'LR') {
      playTone(ctx, 523.25, 0, 0.45, 0.065, 'triangle');
      playTone(ctx, 659.25, 0.06, 0.45, 0.06, 'sine');
      playTone(ctx, 783.99, 0.12, 0.5, 0.06, 'triangle');
      playTone(ctx, 1046.5, 0.18, 0.6, 0.065, 'sine');
      playTone(ctx, 1318.5, 0.24, 0.65, 0.045, 'sine');
    } else if (rarity === 'UR') {
      playTone(ctx, 587.33, 0, 0.32, 0.06, 'triangle');
      playTone(ctx, 880, 0.08, 0.38, 0.055, 'sine');
      playTone(ctx, 1174.66, 0.16, 0.46, 0.05, 'sine');
    } else if (rarity === 'SSR') {
      playTone(ctx, 493.88, 0, 0.25, 0.05, 'sine');
      playTone(ctx, 739.99, 0.07, 0.32, 0.045, 'triangle');
    } else if (rarity === 'SR') {
      playTone(ctx, 440, 0, 0.18, 0.04, 'sine', 554.37);
    } else {
      playTone(ctx, 392, 0, 0.1, 0.03, 'sine', 440);
    }
  } catch {
    // Silencieux si bloqué.
  }
}

/** Léger tink ascendant lors de la distribution des cartes du récapitulatif. */
export function playSummaryCard(index) {
  try {
    const ctx = getContext();
    if (!ctx) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 1046.5];
    const freq = scale[Math.min(scale.length - 1, Math.max(0, index))];
    playTone(ctx, freq, 0, 0.16, 0.035, 'sine');
  } catch {
    // Silencieux si bloqué.
  }
}
