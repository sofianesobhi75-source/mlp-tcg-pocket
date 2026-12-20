/**
 * Modales et feuilles inférieures :
 * - Inspection plein écran d'une carte possédée (holo 3D + gyroscope iOS + vitrine)
 * - Feuille d'échange des Points Booster contre les cartes manquantes
 * - Dialogue de confirmation générique (actions destructives ou échange)
 */
import { CONFIG } from '../config.js';
import { ICONS, renderRarityIcon } from './icons.js';
import { createCardElement } from './card.js';
import { attachHolo } from './holo.js';
import { showToast } from './toast.js';

function closeOnEscape(onClose) {
  function handler(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  }
  document.addEventListener('keydown', handler);
  return () => document.removeEventListener('keydown', handler);
}

/**
 * Ouvre la modale de confirmation réutilisable.
 */
export function openConfirmDialog(frame, { title, message, confirmLabel, onConfirm }) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');

  const dialog = document.createElement('div');
  dialog.className = 'dialog';
  dialog.innerHTML = `
    <h2>${title}</h2>
    <p>${message}</p>
    <div class="dialog-actions">
      <button type="button" class="btn btn-secondary" data-action="cancel">Annuler</button>
      <button type="button" class="btn btn-primary" data-action="confirm">${confirmLabel}</button>
    </div>
  `;

  let cleanupEsc = () => {};
  const close = () => {
    cleanupEsc();
    overlay.remove();
  };
  cleanupEsc = closeOnEscape(close);

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) close();
  });
  dialog.querySelector('[data-action="cancel"]').addEventListener('click', close);
  dialog.querySelector('[data-action="confirm"]').addEventListener('click', () => {
    close();
    onConfirm();
  });

  overlay.appendChild(dialog);
  frame.appendChild(overlay);
  dialog.querySelector('[data-action="confirm"]').focus();
}

/**
 * Ouvre la modale d'inspection 3D d'une carte possédée.
 */
export function openInspectModal(frame, { card, set, store }) {
  const qty = store.getQuantity(card.id);
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', card.name);

  const dialog = document.createElement('div');
  dialog.className = 'inspect-dialog';

  const top = document.createElement('div');
  top.className = 'inspect-top';
  const numTag = card.code
    ? `#${String(card.number).padStart(3, '0')} · ${card.code} · ×${qty}`
    : `#${String(card.number).padStart(3, '0')} · ×${qty}`;
  top.innerHTML = `
    <span class="source-tag tabular">${numTag}</span>
    <button type="button" class="icon-btn ritual-close" aria-label="Fermer">${ICONS.close}</button>
  `;

  const stage = document.createElement('div');
  stage.className = 'inspect-card-stage';
  const cardEl = createCardElement(card, { size: 'lg', setTotal: set?.cards?.length || 0 });
  stage.appendChild(cardEl);

  const rarityText =
    card.sourceRarity && card.sourceRarity !== card.rarity
      ? `${CONFIG.RARITY_LABELS[card.rarity] || card.rarity} · ${card.sourceRarity}`
      : CONFIG.RARITY_LABELS[card.rarity] || card.rarity;

  const meta = document.createElement('div');
  meta.className = 'inspect-meta';
  meta.innerHTML = `
    <h2>${card.name}</h2>
    <div class="inspect-sub">
      ${renderRarityIcon(card.rarity)}
      <span>${rarityText}</span>
    </div>
  `;

  const actions = document.createElement('div');
  actions.className = 'inspect-actions';

  const favBtn = document.createElement('button');
  favBtn.type = 'button';
  favBtn.className = 'btn btn-primary';
  const syncFavLabel = () => {
    const pinned = store.isFavorite(card.id);
    favBtn.textContent = pinned ? 'Retirer de la vitrine' : 'Épingler en vitrine';
  };
  syncFavLabel();
  favBtn.addEventListener('click', () => {
    const result = store.toggleFavorite(card.id);
    if (!result.ok && result.reason === 'full') {
      showToast('La vitrine est pleine (3 cartes maximum).');
      return;
    }
    syncFavLabel();
    showToast(result.pinned ? 'Épinglée en vitrine.' : 'Retirée de la vitrine.');
  });
  actions.appendChild(favBtn);

  // Bouton optionnel pour demander la permission du gyroscope sur iOS
  let cleanupGyro = () => {};
  const needsGyroPermission =
    typeof window.DeviceOrientationEvent !== 'undefined' &&
    typeof window.DeviceOrientationEvent.requestPermission === 'function';

  if (needsGyroPermission) {
    const gyroBtn = document.createElement('button');
    gyroBtn.type = 'button';
    gyroBtn.className = 'btn btn-ghost';
    gyroBtn.textContent = 'Activer le gyroscope';
    gyroBtn.addEventListener('click', async () => {
      try {
        const permission = await window.DeviceOrientationEvent.requestPermission();
        if (permission === 'granted') {
          const onOrientation = (event) => {
            if (event.gamma === null || event.beta === null) return;
            const nx = Math.max(0, Math.min(1, (event.gamma + 25) / 50));
            const ny = Math.max(0, Math.min(1, (event.beta - 20) / 50));
            cardEl.style.setProperty('--mx', `${(nx * 100).toFixed(1)}%`);
            cardEl.style.setProperty('--my', `${(ny * 100).toFixed(1)}%`);
            cardEl.style.setProperty('--rx', `${((0.5 - ny) * 28).toFixed(2)}deg`);
            cardEl.style.setProperty('--ry', `${((nx - 0.5) * 28).toFixed(2)}deg`);
            cardEl.style.setProperty(
              '--dist',
              Math.min(1, Math.hypot(nx - 0.5, ny - 0.5) * 2).toFixed(3),
            );
          };
          window.addEventListener('deviceorientation', onOrientation);
          cleanupGyro = () => window.removeEventListener('deviceorientation', onOrientation);
          gyroBtn.remove();
          showToast('Gyroscope activé.');
        } else {
          showToast('Permission du gyroscope refusée.');
        }
      } catch {
        showToast('Impossible d’activer le gyroscope.');
      }
    });
    actions.appendChild(gyroBtn);
  }

  const cleanupHolo = attachHolo(cardEl, { gyro: true, maxTilt: 15 });
  let cleanupEsc = () => {};
  const close = () => {
    cleanupHolo();
    cleanupGyro();
    cleanupEsc();
    overlay.remove();
  };
  cleanupEsc = closeOnEscape(close);

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) close();
  });
  top.querySelector('button').addEventListener('click', close);

  dialog.append(top, stage, meta, actions);
  overlay.appendChild(dialog);
  frame.appendChild(overlay);
  top.querySelector('button').focus();
}

/**
 * Ouvre la feuille d'échange des Points Booster pour l'extension active.
 */
export function openExchangeSheet(frame, { set, store, onExchanged }) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay overlay--sheet';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Échanger des Points Booster');

  const sheet = document.createElement('div');
  sheet.className = 'sheet';

  let cleanupEsc = () => {};
  const close = () => {
    cleanupEsc();
    overlay.remove();
  };
  cleanupEsc = closeOnEscape(close);

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) close();
  });

  function renderContent() {
    const points = store.getPoints(set.id);
    const missing = set.cards.filter((card) => store.getQuantity(card.id) === 0);

    sheet.innerHTML = `
      <div class="sheet-header">
        <h2>Échanger des Points Booster</h2>
        <button type="button" class="icon-btn" aria-label="Fermer">${ICONS.close}</button>
      </div>
      <div class="sheet-body">
        <div class="exchange-balance">
          <span>${set.name}</span>
          <span class="tabular">${points} pts</span>
        </div>
      </div>
    `;

    sheet.querySelector('.sheet-header button').addEventListener('click', close);
    const body = sheet.querySelector('.sheet-body');

    if (missing.length === 0) {
      const done = document.createElement('p');
      done.className = 'empty-state';
      done.textContent = 'Extension complète : toutes les cartes sont déjà dans ton classeur.';
      body.appendChild(done);
      return;
    }

    for (const card of missing) {
      const cost = CONFIG.EXCHANGE_COST[card.rarity] || 0;
      const canAfford = points >= cost;

      const row = document.createElement('div');
      row.className = 'exchange-row';

      const thumb = document.createElement('div');
      thumb.className = 'exchange-thumb';
      thumb.appendChild(createCardElement(card, { size: 'sm', setTotal: set.cards.length }));

      const info = document.createElement('div');
      info.className = 'exchange-info';
      const codeLabel = card.code ? card.code : `#${String(card.number).padStart(3, '0')}`;
      info.innerHTML = `
        <div class="exchange-name">${card.name}</div>
        <div class="exchange-meta tabular">
          <span>${codeLabel}</span>
          ${renderRarityIcon(card.rarity)}
          <span>${cost} pts</span>
        </div>
      `;

      const buyBtn = document.createElement('button');
      buyBtn.type = 'button';
      buyBtn.className = 'btn btn-primary exchange-buy';
      buyBtn.textContent = 'Obtenir';
      buyBtn.disabled = !canAfford;
      buyBtn.addEventListener('click', () => {
        openConfirmDialog(frame, {
          title: `Obtenir ${card.name} ?`,
          message: `Cet échange coûte ${cost} Points Booster sur l’extension ${set.name}.`,
          confirmLabel: 'Échanger',
          onConfirm: () => {
            const res = store.exchange(card.id);
            if (res.ok) {
              showToast(`${card.name} ajoutée au classeur.`);
              if (onExchanged) onExchanged(card.id);
              renderContent();
            } else {
              showToast('Points insuffisants pour cet échange.');
            }
          },
        });
      });

      row.append(thumb, info, buyBtn);
      body.appendChild(row);
    }
  }

  renderContent();
  overlay.appendChild(sheet);
  frame.appendChild(overlay);
}
