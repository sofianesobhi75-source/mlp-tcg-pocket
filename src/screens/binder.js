/**
 * Écran 2 — Mes cartes (classeur numéroté façon Pokédex, barre de progression,
 * filtres combinables, échange des Points Booster et modale d'inspection 3D).
 */
import { CONFIG } from '../config.js';
import { createCardElement } from '../ui/card.js';
import { ICONS, renderRarityIcon } from '../ui/icons.js';
import { openExchangeSheet, openInspectModal } from '../ui/modal.js';

/**
 * Monte l'écran Mes cartes dans container.
 * @param {HTMLElement} container
 * @param {{ frame: HTMLElement, store: object, freshCardIds?: Set<string> }} ctx
 */
export function renderBinder(container, { frame, store, freshCardIds = new Set() }) {
  container.innerHTML = '';

  const root = document.createElement('section');
  root.className = 'binder-screen';

  const header = document.createElement('header');
  header.className = 'binder-header';

  const titleRow = document.createElement('div');
  titleRow.className = 'binder-title-row';
  const heading = document.createElement('h1');
  const progressText = document.createElement('span');
  progressText.className = 'binder-progress-text tabular';
  progressText.dataset.testid = 'binder-progress';
  titleRow.append(heading, progressText);

  const track = document.createElement('div');
  track.className = 'progress-track';
  const fill = document.createElement('div');
  fill.className = 'progress-fill';
  track.appendChild(fill);

  const exchangeBtn = document.createElement('button');
  exchangeBtn.type = 'button';
  exchangeBtn.className = 'btn exchange-trigger tabular';
  exchangeBtn.dataset.testid = 'exchange-open';
  exchangeBtn.addEventListener('click', () => {
    const currentSet = store.getSelectedSet();
    if (!currentSet) return;
    openExchangeSheet(frame, {
      set: currentSet,
      store,
      onExchanged: (cardId) => {
        freshCardIds.add(cardId);
      },
    });
  });

  header.append(titleRow, track, exchangeBtn);

  // Sélecteur d'extension si plusieurs sets sont présents
  const sets = store.getSets();
  let setStrip = null;
  if (sets.length > 1) {
    setStrip = document.createElement('div');
    setStrip.className = 'set-strip';
    for (const set of sets) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'set-pill';
      btn.dataset.setId = set.id;
      btn.textContent = set.name;
      btn.addEventListener('click', () => {
        store.selectSet(set.id);
      });
      setStrip.appendChild(btn);
    }
  }

  // Filtre d'état (Toutes / Possédées / Manquantes)
  let statusFilter = 'all';
  let rarityFilter = null;

  const statusRow = document.createElement('div');
  statusRow.className = 'filter-row';
  statusRow.setAttribute('role', 'group');
  statusRow.setAttribute('aria-label', 'Filtrer par possession');
  const statusButtons = [
    { id: 'all', label: 'Toutes' },
    { id: 'owned', label: 'Possédées' },
    { id: 'missing', label: 'Manquantes' },
  ].map(({ id, label }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip';
    btn.dataset.status = id;
    btn.textContent = label;
    btn.addEventListener('click', () => {
      statusFilter = id;
      renderGrid();
    });
    statusRow.appendChild(btn);
    return btn;
  });

  // Filtre par rareté (optionnel, combinable)
  const rarityRow = document.createElement('div');
  rarityRow.className = 'filter-row';
  rarityRow.setAttribute('role', 'group');
  rarityRow.setAttribute('aria-label', 'Filtrer par rareté');
  const rarityButtons = CONFIG.RARITIES.map((rarity) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip';
    btn.dataset.rarity = rarity;
    btn.innerHTML = `${renderRarityIcon(rarity)}<span>${rarity}</span>`;
    btn.addEventListener('click', () => {
      rarityFilter = rarityFilter === rarity ? null : rarity;
      renderGrid();
    });
    rarityRow.appendChild(btn);
    return btn;
  });

  const grid = document.createElement('div');
  grid.className = 'binder-grid';

  root.append(header);
  if (setStrip) root.append(setStrip);
  root.append(statusRow, rarityRow, grid);
  container.appendChild(root);

  function renderGrid() {
    const set = store.getSelectedSet();
    if (!set) return;

    const total = set.cards.length;
    const ownedCount = set.cards.filter((card) => store.getQuantity(card.id) > 0).length;
    const pts = store.getPoints(set.id);

    heading.textContent = set.name;
    progressText.textContent = `${ownedCount} / ${total} cartes`;
    fill.style.width = `${total > 0 ? Math.round((ownedCount / total) * 100) : 0}%`;
    exchangeBtn.textContent = `Échanger des Points Booster (${pts} pts)`;

    if (setStrip) {
      for (const btn of setStrip.querySelectorAll('.set-pill')) {
        btn.setAttribute('aria-pressed', btn.dataset.setId === set.id ? 'true' : 'false');
      }
    }

    for (const btn of statusButtons) {
      btn.setAttribute('aria-pressed', btn.dataset.status === statusFilter ? 'true' : 'false');
    }
    for (const btn of rarityButtons) {
      btn.setAttribute('aria-pressed', btn.dataset.rarity === rarityFilter ? 'true' : 'false');
    }

    const filtered = set.cards.filter((card) => {
      const owned = store.getQuantity(card.id) > 0;
      if (statusFilter === 'owned' && !owned) return false;
      if (statusFilter === 'missing' && owned) return false;
      if (rarityFilter && card.rarity !== rarityFilter) return false;
      return true;
    });

    grid.innerHTML = '';

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent =
        statusFilter === 'owned'
          ? 'Aucune carte possédée pour ce filtre. Ouvre un booster depuis l’Accueil.'
          : statusFilter === 'missing'
            ? 'Aucune carte manquante pour ce filtre.'
            : 'Aucune carte ne correspond à cette sélection.';
      grid.appendChild(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const card of filtered) {
      const qty = store.getQuantity(card.id);
      const isOwned = qty > 0;

      if (isOwned) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'binder-cell binder-cell--owned';
        if (freshCardIds.has(card.id)) {
          cell.classList.add('is-fresh');
        }
        cell.dataset.testid = 'binder-cell';
        cell.dataset.owned = 'true';
        cell.dataset.number = String(card.number);
        cell.setAttribute(
          'aria-label',
          `${card.name}, rareté ${card.rarity}, numéro ${card.number}, ${qty} exemplaire${qty > 1 ? 's' : ''}`,
        );

        cell.appendChild(createCardElement(card, { size: 'md', setTotal: total }));

        if (store.isFavorite(card.id)) {
          const fav = document.createElement('span');
          fav.className = 'fav-dot';
          fav.setAttribute('aria-hidden', 'true');
          fav.innerHTML = ICONS.pin;
          cell.appendChild(fav);
        }

        if (qty > 1) {
          const badge = document.createElement('span');
          badge.className = 'qty-badge tabular';
          badge.textContent = `×${qty}`;
          cell.appendChild(badge);
        }

        cell.addEventListener('click', () => {
          openInspectModal(frame, { card, set, store });
        });
        fragment.appendChild(cell);
      } else {
        const cell = document.createElement('div');
        cell.className = 'binder-cell binder-cell--missing';
        cell.dataset.testid = 'binder-cell';
        cell.dataset.owned = 'false';
        cell.dataset.number = String(card.number);
        cell.setAttribute('aria-label', `Carte manquante numéro ${card.number}, rareté ${card.rarity}`);
        const codeMarkup = card.code
          ? `<span class="missing-code">${card.code}</span>`
          : '';
        cell.innerHTML = `
          <span class="missing-number tabular">#${String(card.number).padStart(3, '0')}</span>
          ${codeMarkup}
          <span class="missing-rarity">${renderRarityIcon(card.rarity)}</span>
        `;
        fragment.appendChild(cell);
      }
    }

    grid.appendChild(fragment);
  }

  renderGrid();

  // Efface la mise en surbrillance après la pulsation initiale.
  let freshTimer = 0;
  if (freshCardIds.size > 0) {
    freshTimer = window.setTimeout(() => {
      freshCardIds.clear();
    }, 2400);
  }

  const unsubscribe = store.subscribe(() => {
    renderGrid();
  });

  return {
    updateTick: () => {},
    destroy: () => {
      if (freshTimer) window.clearTimeout(freshTimer);
      unsubscribe();
    },
  };
}
