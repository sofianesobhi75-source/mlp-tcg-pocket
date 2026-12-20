/**
 * Rendu partagé d'un booster (face et dos) utilisé sur l'Accueil,
 * la roue 3D et l'étape de découpe.
 */
import { ICONS } from './icons.js';

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Construit la face avant ou arrière d'un booster pour l'extension fournie.
 * @param {{ name: string, hue?: number }} set
 * @param {{ side?: 'front' | 'back' }} [options]
 * @returns {HTMLDivElement}
 */
export function createBoosterElement(set, { side = 'front' } = {}) {
  const el = document.createElement('div');
  el.className = side === 'back' ? 'booster-pack booster-pack--back' : 'booster-pack';
  el.style.setProperty('--pack-hue', String(set?.hue ?? 270));

  if (side === 'back') {
    el.innerHTML = `
      <div class="booster-crimp booster-crimp--top"></div>
      <div class="booster-back-seal"></div>
      <div class="booster-gloss"></div>
      <div class="booster-body">
        <div class="booster-logo">MLP TCG<br/>Pocket</div>
        <div class="booster-back-info">
          <strong>5 cartes</strong><br/>
          Collection solo<br/>
          R · SR · SSR · UR · LR
        </div>
        <div class="booster-count">Dos du paquet</div>
      </div>
      <div class="booster-crimp booster-crimp--bottom"></div>
    `;
    return el;
  }

  el.innerHTML = `
    <div class="booster-crimp booster-crimp--top"></div>
    <div class="booster-gloss"></div>
    <div class="booster-body">
      <div class="booster-logo">MLP TCG<br/>Pocket</div>
      <div class="booster-emblem" aria-hidden="true">${ICONS.sparkle}</div>
      <div>
        <div class="booster-set">${escapeHtml(set?.name || 'Collection')}</div>
      </div>
      <div class="booster-count">5 cartes</div>
    </div>
    <div class="booster-crimp booster-crimp--bottom"></div>
  `;

  if (set?.packImage) {
    el.classList.add('booster-pack--art');
    const img = document.createElement('img');
    img.className = 'booster-art-img';
    img.src = set.packImage;
    img.alt = '';
    img.decoding = 'async';
    img.draggable = false;
    img.addEventListener(
      'error',
      () => {
        el.classList.remove('booster-pack--art');
        img.remove();
      },
      { once: true },
    );
    el.prepend(img);
  }

  return el;
}
