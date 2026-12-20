/**
 * Rendu partagé d'un booster (face et dos) pour les 10 extensions.
 * - BP01 utilise son illustration officielle pleine page (`packImage`)
 * - Les 9 autres extensions utilisent un véritable sachet foil illustré à partir
 *   de leur carte vedette (`coverCardImage`) avec sertissage et reflet diagonal.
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
 * @param {object} set
 * @param {{ side?: 'front' | 'back' }} [options]
 * @returns {HTMLDivElement}
 */
export function createBoosterElement(set, { side = 'front' } = {}) {
  const el = document.createElement('div');
  el.className = side === 'back' ? 'booster-pack booster-pack--back' : 'booster-pack';
  el.style.setProperty('--pack-hue', String(set?.hue ?? 270));

  const code = set?.code || 'MLP';
  const shortTitle = set?.shortTitle || set?.name || 'Collection';

  if (side === 'back') {
    el.innerHTML = `
      <div class="booster-crimp booster-crimp--top"></div>
      <div class="booster-back-seal"></div>
      <div class="booster-gloss"></div>
      <div class="booster-body">
        <div class="booster-logo">MLP TCG<br/>Pocket</div>
        <div class="booster-back-info">
          <strong>${escapeHtml(code)}</strong><br/>
          5 cartes par booster<br/>
          R · SR · SSR · UR · LR
        </div>
        <div class="booster-count">Dos du paquet</div>
      </div>
      <div class="booster-crimp booster-crimp--bottom"></div>
    `;
    return el;
  }

  // Cas 1 : visuel officiel complet du sachet (ex. BP01-a2.webp)
  if (set?.packImage) {
    el.classList.add('booster-pack--art');
    el.innerHTML = `
      <div class="booster-crimp booster-crimp--top"></div>
      <div class="booster-gloss"></div>
      <span class="booster-code-chip">${escapeHtml(code)}</span>
      <div class="booster-body">
        <div class="booster-logo">MLP TCG<br/>Pocket</div>
        <div class="booster-emblem" aria-hidden="true">${ICONS.sparkle}</div>
        <div class="booster-set">${escapeHtml(shortTitle)}</div>
        <div class="booster-count">5 cartes</div>
      </div>
      <div class="booster-crimp booster-crimp--bottom"></div>
    `;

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
    return el;
  }

  // Cas 2 : sachet foil illustré avec carte vedette (BP02, SD01, PR, SD01A–F)
  if (set?.coverCardImage) {
    el.classList.add('booster-pack--illustrated');
    el.innerHTML = `
      <div class="booster-crimp booster-crimp--top"></div>
      <div class="booster-foil-bg" aria-hidden="true"></div>
      <div class="booster-cover-window" aria-hidden="true"></div>
      <div class="booster-gloss"></div>
      <div class="booster-wrapper-ui">
        <div class="booster-top-banner">
          <span class="booster-top-brand">MLP TCG</span>
          <span class="booster-top-code">${escapeHtml(code)}</span>
        </div>
        <div class="booster-bottom-banner">
          <div class="booster-wrapper-title">${escapeHtml(shortTitle)}</div>
          <div class="booster-wrapper-sub">5 cartes · Collection</div>
        </div>
      </div>
      <div class="booster-crimp booster-crimp--bottom"></div>
    `;

    const windowEl = el.querySelector('.booster-cover-window');
    const img = document.createElement('img');
    img.className = 'booster-cover-img';
    img.src = set.coverCardImage;
    img.alt = '';
    img.decoding = 'async';
    img.draggable = false;
    img.addEventListener(
      'error',
      () => {
        img.remove();
        windowEl.innerHTML = `<div class="booster-emblem" aria-hidden="true">${ICONS.sparkle}</div>`;
      },
      { once: true },
    );
    windowEl.appendChild(img);
    return el;
  }

  // Repli vectoriel (mode démo sans image)
  el.innerHTML = `
    <div class="booster-crimp booster-crimp--top"></div>
    <div class="booster-gloss"></div>
    <div class="booster-body">
      <div class="booster-logo">MLP TCG<br/>Pocket</div>
      <div class="booster-emblem" aria-hidden="true">${ICONS.sparkle}</div>
      <div class="booster-set">${escapeHtml(shortTitle)}</div>
      <div class="booster-count">5 cartes</div>
    </div>
    <div class="booster-crimp booster-crimp--bottom"></div>
  `;
  return el;
}
