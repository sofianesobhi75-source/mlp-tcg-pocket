/**
 * Étape 2 du rituel — Découpe au doigt (swipe-to-tear).
 * Le tirage et la sauvegarde ne sont déclenchés qu'à l'instant exact
 * où la découpe dépasse 85 % (ou via le bouton accessible « Découper »).
 */
import { createBoosterElement } from '../ui/booster.js';

const TEAR_THRESHOLD = 0.85;
const START_ZONE_MAX = 0.35;

/**
 * Monte la scène de découpe dans container.
 * @param {HTMLElement} container
 * @param {{ set: object, side: 'front'|'back', onTearComplete: () => void }} ctx
 * @returns {() => void} cleanup
 */
export function mountTear(container, { set, side, onTearComplete }) {
  container.innerHTML = '';

  const hint = document.createElement('p');
  hint.className = 'ritual-hint';
  hint.textContent = 'Glisse de gauche à droite sur la ligne pointillée pour ouvrir.';

  const stage = document.createElement('div');
  stage.className = 'tear-stage';

  const wrap = document.createElement('div');
  wrap.className = 'tear-pack-wrap';

  const topStrip = document.createElement('div');
  topStrip.className = 'tear-top-strip';
  topStrip.appendChild(createBoosterElement(set, { side }));

  const bodyPart = document.createElement('div');
  bodyPart.className = 'tear-body-part';
  bodyPart.appendChild(createBoosterElement(set, { side }));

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

  wrap.append(bodyPart, topStrip, tearZone, flash);

  // Quelques étincelles légères en CSS transform/opacity
  const sparkCoords = [
    [-90, -70],
    [-40, -100],
    [10, -110],
    [65, -90],
    [105, -55],
    [-70, 25],
    [80, 20],
    [0, -65],
  ];
  for (const [sx, sy] of sparkCoords) {
    const spark = document.createElement('span');
    spark.className = 'tear-spark';
    spark.style.setProperty('--sx', `${sx}px`);
    spark.style.setProperty('--sy', `${sy}px`);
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
  }

  function triggerTear() {
    if (torn) return;
    torn = true;
    dragging = false;
    setProgress(1);
    fallbackBtn.disabled = true;
    wrap.classList.add('is-torn');
    hint.textContent = 'Ouverture…';

    completeTimer = window.setTimeout(() => {
      onTearComplete();
    }, 540);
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
    tearProgress.style.transition = 'none';
    tearHandle.style.transition = 'none';
    tearZone.setPointerCapture(pointerId);
    setProgress(Math.max(0.02, startRatio));
  }

  function onPointerMove(event) {
    if (!dragging || torn || event.pointerId !== pointerId) return;
    const rect = tearZone.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    if (ratio > progress) {
      setProgress(ratio);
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
    if (tearZone.hasPointerCapture(pointerId)) {
      tearZone.releasePointerCapture(pointerId);
    }
    if (progress < TEAR_THRESHOLD) {
      tearProgress.style.transition = 'width 240ms ease';
      tearHandle.style.transition = 'left 240ms ease';
      setProgress(0);
    }
  }

  tearZone.addEventListener('pointerdown', onPointerDown);
  tearZone.addEventListener('pointermove', onPointerMove);
  tearZone.addEventListener('pointerup', onPointerUp);
  tearZone.addEventListener('pointercancel', onPointerUp);
  fallbackBtn.addEventListener('click', triggerTear);

  return () => {
    if (completeTimer) window.clearTimeout(completeTimer);
    tearZone.removeEventListener('pointerdown', onPointerDown);
    tearZone.removeEventListener('pointermove', onPointerMove);
    tearZone.removeEventListener('pointerup', onPointerUp);
    tearZone.removeEventListener('pointercancel', onPointerUp);
  };
}
