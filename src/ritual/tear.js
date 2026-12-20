/**
 * Étape 2 du rituel — Découpe physique du sachet (swipe-to-tear).
 * - Inclinaison 3D vivante du sachet sous le pointeur
 * - Déchirure progressive en temps réel (`--tear-p`) avec bande alu qui se soulève
 *   et fente lumineuse laissant entrevoir la pile de cartes à l'intérieur
 * - À rupture (>= 85 %), les cartes sortent physiquement hors du sachet
 * - Le tirage et la sauvegarde restent déclenchés uniquement à la rupture.
 */
import { createBoosterElement } from '../ui/booster.js';
import { createCardBackElement } from '../ui/card.js';
import { playTearBurst, playTearProgress } from './sfx.js';

const TEAR_THRESHOLD = 0.85;
const START_ZONE_MAX = 0.35;

/**
 * Monte la scène de découpe physique dans container.
 * @param {HTMLElement} container
 * @param {{ set: object, side: 'front'|'back', onTearComplete: () => void }} ctx
 * @returns {() => void} cleanup
 */
export function mountTear(container, { set, side, onTearComplete }) {
  container.innerHTML = '';

  const hint = document.createElement('p');
  hint.className = 'ritual-hint';
  hint.textContent = 'Glisse de gauche à droite sur la ligne pointillée pour déchirer le sachet.';

  const stage = document.createElement('div');
  stage.className = 'tear-stage';

  const wrap = document.createElement('div');
  wrap.className = 'tear-pack-wrap';
  wrap.style.setProperty('--tear-p', '0');
  wrap.style.setProperty('--pack-rx', '0deg');
  wrap.style.setProperty('--pack-ry', '0deg');

  // Pile de cartes cachée à l'intérieur du sachet (apparaît par la fente puis sort)
  const innerCards = document.createElement('div');
  innerCards.className = 'tear-inner-cards';
  innerCards.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 3; i++) {
    const miniCard = document.createElement('div');
    miniCard.className = 'tear-inner-card';
    miniCard.style.setProperty('--inner-i', String(i));
    miniCard.appendChild(createCardBackElement());
    innerCards.appendChild(miniCard);
  }

  const topStrip = document.createElement('div');
  topStrip.className = 'tear-top-strip';
  topStrip.appendChild(createBoosterElement(set, { side }));

  const bodyPart = document.createElement('div');
  bodyPart.className = 'tear-body-part';
  bodyPart.appendChild(createBoosterElement(set, { side }));

  // Fente lumineuse progressive juste sous la déchirure
  const slit = document.createElement('div');
  slit.className = 'tear-slit';
  slit.setAttribute('aria-hidden', 'true');

  const tearZone = document.createElement('div');
  tearZone.className = 'tear-zone';
  tearZone.dataset.testid = 'tear-zone';

  const tearLine = document.createElement('div');
  tearLine.className = 'tear-line';
  tearLine.dataset.testid = 'tear-line';

  const tearProgress = document.createElement('div');
  tearProgress.className = 'tear-progress';

  const tearHandle = document.createElement('div');
  tearHandle.className = 'tear-handle';
  tearHandle.setAttribute('aria-hidden', 'true');

  tearLine.append(tearProgress, tearHandle);
  tearZone.appendChild(tearLine);

  const flash = document.createElement('div');
  flash.className = 'tear-flash';
  flash.setAttribute('aria-hidden', 'true');

  wrap.append(innerCards, bodyPart, slit, topStrip, tearZone, flash);

  // 14 étincelles teintées or, rose et cyan (transform/opacity uniquement)
  const sparks = [
    [-112, -88, '#ffe285'],
    [-76, -118, '#ff7ec4'],
    [-38, -126, '#ffffff'],
    [0, -134, '#ffe285'],
    [42, -120, '#5fd4ff'],
    [82, -102, '#ffe285'],
    [118, -74, '#ff7ec4'],
    [-124, -22, '#5fd4ff'],
    [122, -14, '#ffe285'],
    [-86, 36, '#ffe285'],
    [92, 32, '#ff7ec4'],
    [-46, -68, '#5fd4ff'],
    [48, -64, '#ffffff'],
    [8, -82, '#ff7ec4'],
  ];
  for (const [sx, sy, color] of sparks) {
    const spark = document.createElement('span');
    spark.className = 'tear-spark';
    spark.style.setProperty('--sx', `${sx}px`);
    spark.style.setProperty('--sy', `${sy}px`);
    spark.style.setProperty('--sc', color);
    spark.setAttribute('aria-hidden', 'true');
    wrap.appendChild(spark);
  }

  stage.appendChild(wrap);

  const actions = document.createElement('div');
  actions.className = 'ritual-actions';
  const fallbackBtn = document.createElement('button');
  fallbackBtn.type = 'button';
  fallbackBtn.className = 'btn btn-ghost';
  fallbackBtn.textContent = 'Découper';
  actions.appendChild(fallbackBtn);

  container.append(hint, stage, actions);

  let torn = false;
  let dragging = false;
  let pointerId = null;
  let progress = 0;
  let completeTimer = 0;

  function setProgress(value) {
    progress = Math.max(0, Math.min(1, value));
    const pct = `${(progress * 100).toFixed(1)}%`;
    tearProgress.style.width = pct;
    tearHandle.style.left = pct;
    wrap.style.setProperty('--tear-p', progress.toFixed(3));
  }

  function triggerTear() {
    if (torn) return;
    torn = true;
    dragging = false;
    setProgress(1);
    wrap.style.setProperty('--pack-rx', '0deg');
    wrap.style.setProperty('--pack-ry', '0deg');
    fallbackBtn.disabled = true;
    wrap.classList.add('is-torn');
    hint.textContent = 'Ouverture…';
    playTearBurst();

    completeTimer = window.setTimeout(() => {
      onTearComplete();
    }, 640);
  }

  // Inclinaison 3D réaliste du sachet sous le pointeur
  function onStageMove(event) {
    if (torn || dragging) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = (event.clientX - rect.left) / rect.width;
    const ny = (event.clientY - rect.top) / rect.height;
    const ry = ((nx - 0.5) * 14).toFixed(2);
    const rx = ((0.5 - ny) * 14).toFixed(2);
    wrap.style.setProperty('--pack-rx', `${rx}deg`);
    wrap.style.setProperty('--pack-ry', `${ry}deg`);
  }

  function onStageLeave() {
    if (dragging) return;
    wrap.style.setProperty('--pack-rx', '0deg');
    wrap.style.setProperty('--pack-ry', '0deg');
  }

  function onPointerDown(event) {
    if (torn || dragging) return;
    const rect = tearZone.getBoundingClientRect();
    const startRatio = (event.clientX - rect.left) / rect.width;
    if (startRatio > START_ZONE_MAX) {
      hint.textContent = 'Commence par le côté gauche de la ligne pointillée.';
      return;
    }
    dragging = true;
    pointerId = event.pointerId;
    wrap.classList.add('is-tearing');
    tearProgress.style.transition = 'none';
    tearHandle.style.transition = 'none';
    tearZone.setPointerCapture(pointerId);
    setProgress(Math.max(0.02, startRatio));
    playTearProgress(progress);
  }

  function onPointerMove(event) {
    if (!dragging || torn || event.pointerId !== pointerId) return;
    const rect = tearZone.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    if (ratio > progress) {
      setProgress(ratio);
      playTearProgress(progress);
      // Légère tension physique du sachet pendant qu'on tire
      wrap.style.setProperty('--pack-ry', `${(progress * 6 - 3).toFixed(2)}deg`);
      wrap.style.setProperty('--pack-rx', `${(progress * 4).toFixed(2)}deg`);
    }
    if (progress >= TEAR_THRESHOLD) {
      if (tearZone.hasPointerCapture(pointerId)) {
        tearZone.releasePointerCapture(pointerId);
      }
      triggerTear();
    }
  }

  function onPointerUp(event) {
    if (!dragging || torn || event.pointerId !== pointerId) return;
    dragging = false;
    wrap.classList.remove('is-tearing');
    if (tearZone.hasPointerCapture(pointerId)) {
      tearZone.releasePointerCapture(pointerId);
    }
    if (progress < TEAR_THRESHOLD) {
      tearProgress.style.transition = 'width 260ms cubic-bezier(0.22, 1, 0.36, 1)';
      tearHandle.style.transition = 'left 260ms cubic-bezier(0.22, 1, 0.36, 1)';
      setProgress(0);
      wrap.style.setProperty('--pack-rx', '0deg');
      wrap.style.setProperty('--pack-ry', '0deg');
    }
  }

  stage.addEventListener('pointermove', onStageMove);
  stage.addEventListener('pointerleave', onStageLeave);
  tearZone.addEventListener('pointerdown', onPointerDown);
  tearZone.addEventListener('pointermove', onPointerMove);
  tearZone.addEventListener('pointerup', onPointerUp);
  tearZone.addEventListener('pointercancel', onPointerUp);
  fallbackBtn.addEventListener('click', triggerTear);

  return () => {
    if (completeTimer) window.clearTimeout(completeTimer);
    stage.removeEventListener('pointermove', onStageMove);
    stage.removeEventListener('pointerleave', onStageLeave);
    tearZone.removeEventListener('pointerdown', onPointerDown);
    tearZone.removeEventListener('pointermove', onPointerMove);
    tearZone.removeEventListener('pointerup', onPointerUp);
    tearZone.removeEventListener('pointercancel', onPointerUp);
  };
}
