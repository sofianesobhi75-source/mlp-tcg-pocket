/**
 * Étape 1 du rituel — Roue 3D de 10 boosters.
 * - Glisser horizontalement avec inertie et aimantation
 * - Un booster aléatoire possède un coin supérieur droit corné
 * - Bouton pour retourner le booster de face avant de l'ouvrir
 */
import { CONFIG } from '../config.js';
import { createBoosterElement } from '../ui/booster.js';
import { ICONS } from '../ui/icons.js';
import { playFlip, playWheelTick } from './sfx.js';

const COUNT = CONFIG.WHEEL_COUNT;
const STEP_DEG = 360 / COUNT;
const RADIUS = 268;

/**
 * Monte la roue de boosters dans container.
 * @param {HTMLElement} container
 * @param {{ set: object, onSelect: (info: { index: number, side: 'front'|'back', dogEared: boolean }) => void }} ctx
 * @returns {() => void} cleanup
 */
export function mountWheel(container, { set, onSelect }) {
  container.innerHTML = '';

  const dogEaredIndex = Math.floor(Math.random() * COUNT);
  let angle = 0; // Rotation courante de l'anneau (en degrés)
  let currentIndex = 0;
  let isFlipped = false;

  const hint = document.createElement('p');
  hint.className = 'ritual-hint';
  hint.textContent = 'Fais tourner la roue et choisis ton booster.';

  const stage = document.createElement('div');
  stage.className = 'wheel-stage';
  stage.dataset.testid = 'wheel';
  stage.setAttribute('tabindex', '0');
  stage.setAttribute('role', 'region');
  stage.setAttribute('aria-label', 'Carrousel de boosters. Utilise les flèches gauche et droite pour tourner.');

  const ring = document.createElement('div');
  ring.className = 'wheel-ring';

  const boosterNodes = [];
  for (let i = 0; i < COUNT; i++) {
    const slot = document.createElement('div');
    slot.className = 'wheel-slot';
    slot.style.transform = `rotateY(${i * STEP_DEG}deg) translateZ(${RADIUS}px)`;

    const booster = document.createElement('div');
    booster.className = 'wheel-booster';
    booster.dataset.testid = 'wheel-booster';
    booster.dataset.index = String(i);
    booster.dataset.dogeared = i === dogEaredIndex ? 'true' : 'false';

    const frontWrap = document.createElement('div');
    frontWrap.className = 'booster-face-side booster-face-side--front';
    frontWrap.appendChild(createBoosterElement(set, { side: 'front' }));

    const backWrap = document.createElement('div');
    backWrap.className = 'booster-face-side booster-face-side--back';
    backWrap.appendChild(createBoosterElement(set, { side: 'back' }));

    booster.append(frontWrap, backWrap);
    slot.appendChild(booster);
    ring.appendChild(slot);
    boosterNodes.push(booster);
  }

  stage.appendChild(ring);

  const dogearNote = document.createElement('div');
  dogearNote.className = 'wheel-dogear-note';
  dogearNote.setAttribute('aria-live', 'polite');

  const actions = document.createElement('div');
  actions.className = 'ritual-actions';

  const flipBtn = document.createElement('button');
  flipBtn.type = 'button';
  flipBtn.className = 'btn btn-ghost';
  flipBtn.dataset.testid = 'flip-booster';
  flipBtn.innerHTML = `${ICONS.flip}<span>Retourner</span>`;

  const pickBtn = document.createElement('button');
  pickBtn.type = 'button';
  pickBtn.className = 'btn btn-primary';
  pickBtn.textContent = 'Choisir ce booster';

  actions.append(flipBtn, pickBtn);
  container.append(hint, stage, dogearNote, actions);

  function normalizeIndex(deg) {
    const raw = Math.round(-deg / STEP_DEG);
    return ((raw % COUNT) + COUNT) % COUNT;
  }

  function applyVisuals() {
    ring.style.transform = `translateZ(-${RADIUS}px) rotateY(${angle}deg)`;
    const sheen = (((angle % 360) + 360) % 360) / 360;
    boosterNodes.forEach((node, idx) => {
      const front = idx === currentIndex;
      node.classList.toggle('is-front', front);
      node.classList.toggle('is-flipped', front && isFlipped);
      node.setAttribute('aria-current', front ? 'true' : 'false');
      if (front) {
        node.style.setProperty('--pack-sheen', `${(20 + sheen * 60).toFixed(1)}%`);
      }
    });
    if (currentIndex === dogEaredIndex) {
      dogearNote.textContent = 'Ce booster a un coin supérieur droit corné.';
    } else {
      dogearNote.textContent = '';
    }
  }

  function snapTo(targetAngle) {
    const snapped = Math.round(targetAngle / STEP_DEG) * STEP_DEG;
    const nextIndex = normalizeIndex(snapped);
    if (nextIndex !== currentIndex) {
      isFlipped = false;
      playWheelTick();
    }
    angle = snapped;
    currentIndex = nextIndex;
    applyVisuals();
  }

  // Gestion du glisser horizontal avec inertie légère
  let dragging = false;
  let pointerId = null;
  let startX = 0;
  let startAngle = 0;
  let lastX = 0;
  let lastTime = 0;
  let velocity = 0;
  let movedDist = 0;

  function onPointerDown(event) {
    if (dragging) return;
    dragging = true;
    pointerId = event.pointerId;
    startX = event.clientX;
    lastX = event.clientX;
    lastTime = performance.now();
    startAngle = angle;
    velocity = 0;
    movedDist = 0;
    ring.classList.add('is-dragging');
    stage.setPointerCapture(pointerId);
  }

  function onPointerMove(event) {
    if (!dragging || event.pointerId !== pointerId) return;
    const now = performance.now();
    const dx = event.clientX - startX;
    const dt = Math.max(8, now - lastTime);
    velocity = (event.clientX - lastX) / dt;
    movedDist = Math.max(movedDist, Math.abs(dx));
    lastX = event.clientX;
    lastTime = now;

    angle = startAngle + dx * 0.28;
    const provisional = normalizeIndex(angle);
    if (provisional !== currentIndex) {
      isFlipped = false;
      currentIndex = provisional;
      playWheelTick();
    }
    applyVisuals();
  }

  function onPointerUp(event) {
    if (!dragging || event.pointerId !== pointerId) return;
    dragging = false;
    ring.classList.remove('is-dragging');
    if (stage.hasPointerCapture(pointerId)) {
      stage.releasePointerCapture(pointerId);
    }

    // Simple tap sur le booster de face : sélection immédiate
    if (movedDist < 8) {
      const target = event.target.closest?.('.wheel-booster.is-front');
      if (target) {
        onSelect({
          index: currentIndex,
          side: isFlipped ? 'back' : 'front',
          dogEared: currentIndex === dogEaredIndex,
        });
        return;
      }
    }

    const momentum = velocity * 95;
    snapTo(angle + momentum * 0.28);
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      snapTo(angle + STEP_DEG);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      snapTo(angle - STEP_DEG);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect({
        index: currentIndex,
        side: isFlipped ? 'back' : 'front',
        dogEared: currentIndex === dogEaredIndex,
      });
    }
  }

  flipBtn.addEventListener('click', () => {
    isFlipped = !isFlipped;
    playFlip();
    applyVisuals();
  });

  pickBtn.addEventListener('click', () => {
    onSelect({
      index: currentIndex,
      side: isFlipped ? 'back' : 'front',
      dogEared: currentIndex === dogEaredIndex,
    });
  });

  stage.addEventListener('pointerdown', onPointerDown);
  stage.addEventListener('pointermove', onPointerMove);
  stage.addEventListener('pointerup', onPointerUp);
  stage.addEventListener('pointercancel', onPointerUp);
  stage.addEventListener('keydown', onKeyDown);

  applyVisuals();

  return () => {
    stage.removeEventListener('pointerdown', onPointerDown);
    stage.removeEventListener('pointermove', onPointerMove);
    stage.removeEventListener('pointerup', onPointerUp);
    stage.removeEventListener('pointercancel', onPointerUp);
    stage.removeEventListener('keydown', onKeyDown);
  };
}
