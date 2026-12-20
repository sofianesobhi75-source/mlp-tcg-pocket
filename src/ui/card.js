/**
 * Rendu réutilisable d'une face de carte (image réelle ou repli procédural)
 * et d'un dos de carte. Ajoute les couches holographiques .holo-shine/.holo-glare.
 */
import { renderRarityIcon, ICONS } from './icons.js';
import { CARD_BACK_URL } from '../paths.js';

/**
 * Génère un monogramme court (1 à 2 lettres) pour la face procédurale.
 * @param {string} name
 * @returns {string}
 */
function getInitials(name) {
  const words = String(name || '?')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Crée le nœud DOM d'une face procédurale utilisée en démo ou si l'image échoue.
 */
function createProceduralArt(card, setTotal) {
  const art = document.createElement('div');
  art.className = 'card-art';
  art.style.setProperty('--card-hue', String(card.hue ?? 260));

  const numText = setTotal
    ? `#${String(card.number).padStart(3, '0')}/${String(setTotal).padStart(3, '0')}`
    : `#${String(card.number).padStart(3, '0')}`;

  art.innerHTML = `
    <div class="card-art-top">
      <span class="card-art-num tabular">${escapeHtml(numText)}</span>
      <span class="card-art-badge">${renderRarityIcon(card.rarity)}</span>
    </div>
    <div class="card-art-center">
      <div class="card-monogram" aria-hidden="true">${escapeHtml(getInitials(card.character || card.name))}</div>
    </div>
    <div class="card-art-footer">
      <div class="card-art-name">${escapeHtml(card.name)}</div>
      <div class="card-art-meta">${escapeHtml(card.rarity)}</div>
    </div>
  `;
  return art;
}

/**
 * Construit un élément .card-face prêt à recevoir attachHolo().
 * @param {object} card
 * @param {{ size?: 'sm'|'md'|'lg', setTotal?: number }} [options]
 * @returns {HTMLDivElement}
 */
export function createCardElement(card, { size = 'md', setTotal = 0 } = {}) {
  const face = document.createElement('div');
  face.className = `card-face card-face--${size}`;
  face.dataset.rarity = card.rarity;
  face.dataset.cardId = card.id;

  if (card.image) {
    const img = document.createElement('img');
    img.className = 'card-img';
    img.src = card.image;
    img.alt = card.name;
    img.loading = size === 'lg' ? 'eager' : 'lazy';
    img.decoding = 'async';
    img.width = 244;
    img.height = 342;
    img.addEventListener(
      'error',
      () => {
        img.replaceWith(createProceduralArt(card, setTotal));
      },
      { once: true },
    );
    face.appendChild(img);
  } else {
    face.appendChild(createProceduralArt(card, setTotal));
  }

  const shine = document.createElement('div');
  shine.className = 'holo-shine';
  shine.setAttribute('aria-hidden', 'true');

  const glare = document.createElement('div');
  glare.className = 'holo-glare';
  glare.setAttribute('aria-hidden', 'true');

  face.append(shine, glare);
  return face;
}

/**
 * Construit un dos de carte stylisé (pile de biais et animations).
 * Utilise cards/back_main.webp s'il est présent, sinon repli vectoriel.
 * @returns {HTMLDivElement}
 */
export function createCardBackElement() {
  const back = document.createElement('div');
  back.className = 'card-back';
  back.setAttribute('aria-hidden', 'true');

  const img = document.createElement('img');
  img.className = 'card-back-img';
  img.src = CARD_BACK_URL;
  img.alt = '';
  img.width = 244;
  img.height = 342;
  img.decoding = 'async';
  img.addEventListener(
    'error',
    () => {
      back.innerHTML = `<div class="card-back-ring">${ICONS.sparkle}</div>`;
    },
    { once: true },
  );
  back.appendChild(img);
  return back;
}
