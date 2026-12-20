/**
 * Étape 3 du rituel — Indice sur la tranche.
 * Montre la pile de 5 cartes de biais avec une lueur dorée (UR) ou
 * arc-en-ciel (LR / Booster Arc-en-Ciel) sur les dernières cartes.
 */
import { createCardBackElement } from '../ui/card.js';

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
  stack.className = 'edge-stack';
  stack.dataset.testid = 'edge-stack';
  stack.dataset.hint = pack.hint || 'none';

  for (let i = 0; i < pack.cards.length; i++) {
    const wrapper = document.createElement('div');
    wrapper.className = 'edge-card';
    wrapper.style.setProperty('--i', String(i));
    wrapper.appendChild(createCardBackElement(pack.cards[i]));
    stack.appendChild(wrapper);
  }

  stage.appendChild(stack);

  const hint = document.createElement('p');
  hint.className = 'ritual-hint';
  if (pack.hint === 'rainbow') {
    hint.textContent = 'Une lueur arc-en-ciel brille sur la tranche…';
  } else if (pack.hint === 'gold') {
    hint.textContent = 'Une lueur dorée brille sur la tranche…';
  } else {
    hint.textContent = 'Glisse vers le haut ou touche la pile pour révéler.';
  }

  const actions = document.createElement('div');
  actions.className = 'ritual-actions';
  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'btn btn-primary';
  nextBtn.textContent = 'Révéler les cartes';
  actions.appendChild(nextBtn);

  container.append(stage, hint, actions);

  let startY = 0;
  let dragging = false;

  const onPointerDown = (event) => {
    dragging = true;
    startY = event.clientY;
  };

  const onPointerUp = (event) => {
    if (!dragging) return;
    dragging = false;
    const dy = event.clientY - startY;
    if (dy < -40 || Math.abs(dy) < 12) {
      onNext();
    }
  };

  const onKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowUp') {
      event.preventDefault();
      onNext();
    }
  };

  stage.addEventListener('pointerdown', onPointerDown);
  stage.addEventListener('pointerup', onPointerUp);
  stage.addEventListener('keydown', onKeyDown);
  nextBtn.addEventListener('click', onNext);

  return () => {
    stage.removeEventListener('pointerdown', onPointerDown);
    stage.removeEventListener('pointerup', onPointerUp);
    stage.removeEventListener('keydown', onKeyDown);
  };
}
