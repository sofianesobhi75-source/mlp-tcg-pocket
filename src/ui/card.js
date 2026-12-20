/**
 * Rendu réutilisable d'une face de carte (image réelle ou repli procédural)
 * et d'un dos de carte (`back_main.webp` ou `back_scene.webp` pour les Scènes).
 * Les cartes Histoire (paysage 1075×780) ne sont jamais rognées : elles
 * utilisent un cadre large en mode `wide`/`lg` et un montage pochette en `md`/`sm`.
 */
import { CONFIG } from '../config.js';
import { CARD_BACK_URL, CARD_BACK_SCENE_URL } from '../paths.js';
import { renderRarityIcon, renderTypeIcon, ICONS } from './icons.js';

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

function createProceduralArt(card, setTotal) {
  const typeMeta = CONFIG.CARD_TYPES[card.type] || CONFIG.CARD_TYPES.Character;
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
      <div class="card-art-meta">${escapeHtml(typeMeta.label)} · ${escapeHtml(card.rarity)}</div>
    </div>
  `;
  return art;
}

/**
 * Construit un élément .card-face prêt à recevoir attachHolo().
 * @param {object} card
 * @param {{ size?: 'sm'|'md'|'lg'|'wide', setTotal?: number }} [options]
 * @returns {HTMLDivElement}
 */
export function createCardElement(card, { size = 'md', setTotal = 0 } = {}) {
  const face = document.createElement('div');
  face.className = `card-face card-face--${size}`;
  face.dataset.rarity = card.rarity;
  face.dataset.type = card.type || 'Character';
  face.dataset.alt = card.isAlt ? 'true' : 'false';
  face.dataset.landscape = card.isLandscape ? 'true' : 'false';
  face.dataset.cardId = card.id;

  const useLandscapeMount = Boolean(card.isLandscape) && (size === 'md' || size === 'sm');

  if (useLandscapeMount) {
    const typeMeta = CONFIG.CARD_TYPES[card.type] || CONFIG.CARD_TYPES.Story;
    const mount = document.createElement('div');
    mount.className = 'card-landscape-mount';
    mount.style.setProperty('--card-hue', String(card.hue ?? 275));

    const header = document.createElement('div');
    header.className = 'card-mount-head';
    const stageText = card.storyStage ? `Chap. ${card.storyStage}` : typeMeta.label;
    header.innerHTML = `<span class="card-mount-icon">${renderTypeIcon('Story')}</span><span>${escapeHtml(stageText)}</span>`;

    const frame = document.createElement('div');
    frame.className = 'card-mount-frame';
    if (card.image) {
      const img = document.createElement('img');
      img.className = 'card-img card-img--contain';
      img.src = card.image;
      img.alt = card.name;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.width = 244;
      img.height = 177;
      img.addEventListener(
        'error',
        () => {
          img.replaceWith(createProceduralArt(card, setTotal));
        },
        { once: true },
      );
      frame.appendChild(img);
    } else {
      frame.appendChild(createProceduralArt(card, setTotal));
    }

    const footer = document.createElement('div');
    footer.className = 'card-mount-foot';
    footer.innerHTML = `
      <span class="card-mount-name">${escapeHtml(card.name)}</span>
      <span class="card-mount-rarity">${renderRarityIcon(card.rarity)}</span>
    `;

    mount.append(header, frame, footer);
    face.appendChild(mount);
  } else if (card.image) {
    const img = document.createElement('img');
    img.className = 'card-img';
    img.src = card.image;
    img.alt = card.name;
    img.loading = size === 'lg' ? 'eager' : 'lazy';
    img.decoding = 'async';
    img.width = card.isLandscape ? 316 : 244;
    img.height = card.isLandscape ? 229 : 342;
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

  if (card.rarity !== 'R' || card.isAlt) {
    const texture = document.createElement('div');
    texture.className = 'holo-texture';
    texture.setAttribute('aria-hidden', 'true');
    face.appendChild(texture);
  }

  if (card.rarity === 'UR' || card.rarity === 'LR' || card.isAlt) {
    const sparkle = document.createElement('div');
    sparkle.className = 'holo-sparkle';
    sparkle.setAttribute('aria-hidden', 'true');
    face.appendChild(sparkle);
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
 * Construit un dos de carte stylisé (pile de biais, animations, retournement 3D).
 * Utilise `back_scene.webp` pour les cartes Scène et `back_main.webp` sinon.
 * @param {object} [card]
 * @returns {HTMLDivElement}
 */
export function createCardBackElement(card = null) {
  const back = document.createElement('div');
  back.className = 'card-back';
  back.setAttribute('aria-hidden', 'true');

  const isScene = card?.backType === 'scene' || card?.type === 'Scene';
  const img = document.createElement('img');
  img.className = 'card-back-img';
  img.src = isScene ? CARD_BACK_SCENE_URL : CARD_BACK_URL;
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
