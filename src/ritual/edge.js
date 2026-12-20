/**
 * Étape 3 du rituel — Inspection 3D de la tranche réelle.
 * - Pile de 5 cartes avec tranche cartonnée visible et arrivée en éventail
 * - Inclinaison interactive en 3D autour de la pose de biais pour inspecter
 *   le liseré doré (UR) ou arc-en-ciel (LR / Booster Arc-en-Ciel)
 * - Glisser vers le haut soulève physiquement la pile avant de révéler.
 */
import { createCardBackElement } from '../ui/card.js';
import { playCardSlide } from './sfx.js';

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

/**
 * Monte la scène de l'indice sur la tranche.
 * @param {HTMLElement} container
 * @param {{ pack: { cards: Array, isRainbow: boolean, hint: 'rainbow'|'gold'|null }, onNext: () => void }} ctx
 * @returns {() => void} cleanup
 */
export function mountEdge(container, { pack, onNext }) {
  container.innerHTML = '';

  if (pack.isRainbow) {
    const banner = document.createElement('div');
    banner.className = 'edge-banner';
    banner.textContent = 'Booster Arc-en-Ciel !';
    container.appendChild(banner);
  }

  const stage = document.createElement('div');
  stage.className = 'edge-stage';
  stage.setAttribute('role', 'button');
  stage.setAttribute('tabindex', '0');
  stage.setAttribute('aria-label', 'Découvrir les cartes du booster');

  const stack = document.createElement('div');
  stack.className = 'edge-stack is-entering';
  stack.dataset.testid = 'edge-stack';
  stack.dataset.hint = pack.hint || 'none';
  stack.style.setProperty('--edge-rx', '48deg');
  stack.style.setProperty('--edge-ry', '0deg');
  stack.style.setProperty('--edge-rz', '-8deg');
  stack.style.setProperty('--edge-lift', '0px');

  for (let i = 0; i < pack.cards.length; i++) {
    const wrapper = document.createElement('div');
    wrapper.className = 'edge-card';
    wrapper.style.setProperty('--i', String(i));

    const thickness = document.createElement('span');
    thickness.className = 'edge-thickness';
    thickness.setAttribute('aria-hidden', 'true');

    wrapper.append(thickness, createCardBackElement(pack.cards[i]));
    stack.appendChild(wrapper);
  }

  stage.appendChild(stack);

  const hint = document.createElement('p');
  hint.className = 'ritual-hint';
  if (pack.hint === 'rainbow') {
    hint.textContent = 'Incline la pile : une lueur arc-en-ciel brille sur la tranche…';
  } else if (pack.hint === 'gold') {
    hint.textContent = 'Incline la pile : une lueur dorée brille sur la tranche…';
  } else {
    hint.textContent = 'Incline pour observer la tranche, puis glisse vers le haut.';
  }

  const actions = document.createElement('div');
  actions.className = 'ritual-actions';
  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'btn btn-primary';
  nextBtn.textContent = 'Révéler les cartes';
  actions.appendChild(nextBtn);

  container.append(stage, hint, actions);

  const enterTimer = window.setTimeout(() => {
    stack.classList.remove('is-entering');
  }, 520);

  let startY = 0;
  let dragging = false;
  let advanced = false;

  function goNext() {
    if (advanced) return;
    advanced = true;
    playCardSlide();
    onNext();
  }

  // Inclinaison 3D de la pile au survol / mouvement pointeur
  const onPointerMove = (event) => {
    const rect = stage.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const nx = (event.clientX - rect.left) / rect.width;
    const ny = (event.clientY - rect.top) / rect.height;
    const ry = clamp((nx - 0.5) * 36, -18, 18);
    const rx = clamp(48 + (0.5 - ny) * 28, 34, 62);
    const rz = clamp(-8 + (nx - 0.5) * 10, -13, -3);

    stack.style.setProperty('--edge-rx', `${rx.toFixed(1)}deg`);
    stack.style.setProperty('--edge-ry', `${ry.toFixed(1)}deg`);
    stack.style.setProperty('--edge-rz', `${rz.toFixed(1)}deg`);

    if (dragging) {
      const dy = event.clientY - startY;
      stack.style.setProperty('--edge-lift', `${clamp(dy, -90, 24).toFixed(0)}px`);
    }
  };

  const onPointerLeave = () => {
    if (dragging) return;
    stack.style.setProperty('--edge-rx', '48deg');
    stack.style.setProperty('--edge-ry', '0deg');
    stack.style.setProperty('--edge-rz', '-8deg');
  };

  const onPointerDown = (event) => {
    dragging = true;
    startY = event.clientY;
    stack.classList.add('is-tilting');
  };

  const onPointerUp = (event) => {
    if (!dragging) return;
    dragging = false;
    stack.classList.remove('is-tilting');
    const dy = event.clientY - startY;
    if (dy < -40 || Math.abs(dy) < 12) {
      goNext();
    } else {
      stack.style.setProperty('--edge-lift', '0px');
    }
  };

  const onKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowUp') {
      event.preventDefault();
      goNext();
    }
  };

  stage.addEventListener('pointermove', onPointerMove);
  stage.addEventListener('pointerleave', onPointerLeave);
  stage.addEventListener('pointerdown', onPointerDown);
  stage.addEventListener('pointerup', onPointerUp);
  stage.addEventListener('pointercancel', onPointerUp);
  stage.addEventListener('keydown', onKeyDown);
  nextBtn.addEventListener('click', goNext);

  return () => {
    window.clearTimeout(enterTimer);
    stage.removeEventListener('pointermove', onPointerMove);
    stage.removeEventListener('pointerleave', onPointerLeave);
    stage.removeEventListener('pointerdown', onPointerDown);
    stage.removeEventListener('pointerup', onPointerUp);
    stage.removeEventListener('pointercancel', onPointerUp);
    stage.removeEventListener('keydown', onKeyDown);
  };
}
