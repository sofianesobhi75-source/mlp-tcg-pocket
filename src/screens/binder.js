/**
 * Écran 3 — Mes cartes (en-tête compact pour afficher la grille dès le haut) :
 * - Ligne 1 : sélecteur d'extension natif stylisé + compteur X / N + barre fine
 * - Ligne 2 : recherche + bouton Filtres (feuille avancée) + bouton Échanger
 * - Rangée rapide des 6 types de cartes
 * - Grille paysage 2 colonnes pour Histoire, album 3 colonnes sinon.
 */
import { CONFIG } from '../config.js';
import { getUniqueCards } from '../data/loader.js';
import { createCardElement } from '../ui/card.js';
import { ICONS, renderRarityIcon, renderTypeIcon } from '../ui/icons.js';
import { openBinderFiltersSheet, openExchangeSheet, openInspectModal } from '../ui/modal.js';

const ALL_SETS_ID = '__all__';

/**
 * Monte l'écran Mes cartes dans container.
 */
export function renderBinder(
  container,
  { frame, store, freshCardIds = new Set(), initialTypeFilter = null, initialScopeAll = false },
) {
  container.innerHTML = '';

  const sets = store.getSets();
  let scopeId = initialScopeAll ? ALL_SETS_ID : store.getSelectedSet()?.id || sets[0]?.id;
  let statusFilter = 'all';
  let typeFilter = initialTypeFilter || null;
  let rarityFilter = null;
  let altOnly = false;
  let searchQuery = '';

  const root = document.createElement('section');
  root.className = 'binder-screen';

  // En-tête compact (2 lignes seulement)
  const header = document.createElement('header');
  header.className = 'binder-header pearl-panel';

  const topRow = document.createElement('div');
  topRow.className = 'binder-top-row';

  const setSelect = document.createElement('select');
  setSelect.className = 'binder-set-select';
  setSelect.setAttribute('aria-label', 'Choisir une extension');
  setSelect.dataset.testid = 'binder-set-select';

  const uniqueAllCards = getUniqueCards(sets);
  const allTotalCount = uniqueAllCards.length;
  if (sets.length > 1) {
    const allOpt = document.createElement('option');
    allOpt.value = ALL_SETS_ID;
    allOpt.textContent = `Toutes (${allTotalCount})`;
    setSelect.appendChild(allOpt);
  }
  for (const set of sets) {
    const opt = document.createElement('option');
    opt.value = set.id;
    opt.textContent = set.name;
    setSelect.appendChild(opt);
  }
  setSelect.value = scopeId;
  setSelect.addEventListener('change', () => {
    scopeId = setSelect.value;
    if (scopeId !== ALL_SETS_ID) store.selectSet(scopeId);
    renderGrid();
  });

  const progressText = document.createElement('span');
  progressText.className = 'binder-progress-text tabular';
  progressText.dataset.testid = 'binder-progress';
  topRow.append(setSelect, progressText);

  const track = document.createElement('div');
  track.className = 'progress-track';
  const fill = document.createElement('div');
  fill.className = 'progress-fill';
  track.appendChild(fill);

  // Ligne 2 : recherche + Filtres + Échanger
  const controlsRow = document.createElement('div');
  controlsRow.className = 'binder-controls-row';

  const searchWrap = document.createElement('div');
  searchWrap.className = 'binder-search-wrap';
  searchWrap.innerHTML = `<span class="binder-search-icon" aria-hidden="true">${ICONS.search}</span>`;
  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.className = 'binder-search';
  searchInput.name = 'card-search';
  searchInput.autocomplete = 'off';
  searchInput.spellcheck = false;
  searchInput.placeholder = 'Rechercher…';
  searchInput.setAttribute('aria-label', 'Rechercher dans le classeur');
  searchInput.dataset.testid = 'binder-search';

  const clearSearchBtn = document.createElement('button');
  clearSearchBtn.type = 'button';
  clearSearchBtn.className = 'binder-search-clear';
  clearSearchBtn.setAttribute('aria-label', 'Effacer la recherche');
  clearSearchBtn.innerHTML = ICONS.close;
  clearSearchBtn.hidden = true;

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    clearSearchBtn.hidden = !searchQuery;
    renderGrid();
  });
  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    clearSearchBtn.hidden = true;
    renderGrid();
    searchInput.focus();
  });
  searchWrap.append(searchInput, clearSearchBtn);

  const filtersBtn = document.createElement('button');
  filtersBtn.type = 'button';
  filtersBtn.className = 'btn btn-secondary binder-action-btn';
  filtersBtn.dataset.testid = 'filters-open';
  filtersBtn.addEventListener('click', () => {
    openBinderFiltersSheet(frame, {
      state: { statusFilter, rarityFilter, altOnly },
      onApply: (next) => {
        statusFilter = next.statusFilter;
        rarityFilter = next.rarityFilter;
        altOnly = next.altOnly;
        renderGrid();
      },
    });
  });

  const exchangeBtn = document.createElement('button');
  exchangeBtn.type = 'button';
  exchangeBtn.className = 'btn exchange-trigger binder-action-btn tabular';
  exchangeBtn.dataset.testid = 'exchange-open';
  exchangeBtn.addEventListener('click', () => {
    const targetSet = scopeId === ALL_SETS_ID ? store.getSelectedSet() : store.getSet(scopeId);
    if (!targetSet) return;
    openExchangeSheet(frame, {
      set: targetSet,
      store,
      onExchanged: (cardId) => {
        freshCardIds.add(cardId);
      },
    });
  });

  controlsRow.append(searchWrap, filtersBtn, exchangeBtn);
  header.append(topRow, track, controlsRow);

  // Rangée rapide unique des 6 types de cartes
  const typeRow = document.createElement('div');
  typeRow.className = 'filter-row';
  typeRow.dataset.testid = 'type-filter-row';
  typeRow.setAttribute('role', 'group');
  typeRow.setAttribute('aria-label', 'Filtrer par type de carte');

  // Ligne de filtres actifs (affichée uniquement si un filtre avancé est actif)
  const activeFiltersRow = document.createElement('div');
  activeFiltersRow.className = 'active-filters-row';
  activeFiltersRow.hidden = true;

  // Page d'album
  const page = document.createElement('div');
  page.className = 'binder-page';
  const grid = document.createElement('div');
  grid.className = 'binder-grid';
  page.appendChild(grid);

  root.append(header, typeRow, activeFiltersRow, page);
  container.appendChild(root);

  function getActiveCards() {
    if (scopeId === ALL_SETS_ID) {
      return uniqueAllCards;
    }
    return store.getSet(scopeId)?.cards || [];
  }

  function renderTypeChips(activeCards) {
    typeRow.innerHTML = '';

    const counts = {};
    for (const c of activeCards) {
      counts[c.type] = (counts[c.type] || 0) + 1;
    }

    const allTypeBtn = document.createElement('button');
    allTypeBtn.type = 'button';
    allTypeBtn.className = 'chip chip--type';
    allTypeBtn.setAttribute('aria-pressed', typeFilter === null ? 'true' : 'false');
    allTypeBtn.textContent = 'Tous';
    allTypeBtn.addEventListener('click', () => {
      typeFilter = null;
      renderGrid();
    });
    typeRow.appendChild(allTypeBtn);

    for (const typeId of CONFIG.CARD_TYPE_ORDER) {
      const count = counts[typeId] || 0;
      if (count === 0 && typeFilter !== typeId) continue;
      const meta = CONFIG.CARD_TYPES[typeId];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip chip--type tabular';
      btn.dataset.type = typeId;
      btn.style.setProperty('--chip-color', meta.color);
      btn.setAttribute('aria-pressed', typeFilter === typeId ? 'true' : 'false');
      btn.innerHTML = `${renderTypeIcon(typeId)}<span>${meta.label}</span><span class="chip-count">${count}</span>`;
      btn.addEventListener('click', () => {
        typeFilter = typeFilter === typeId ? null : typeId;
        renderGrid();
      });
      typeRow.appendChild(btn);
    }
  }

  function renderActiveFilters() {
    const chips = [];
    if (statusFilter === 'owned') chips.push('Possédées');
    if (statusFilter === 'missing') chips.push('Manquantes');
    if (rarityFilter) chips.push(`Rareté ${rarityFilter}`);
    if (altOnly) chips.push('Variantes ※');

    filtersBtn.textContent = chips.length > 0 ? `Filtres (${chips.length})` : 'Filtres';

    if (chips.length === 0) {
      activeFiltersRow.hidden = true;
      activeFiltersRow.innerHTML = '';
      return;
    }

    activeFiltersRow.hidden = false;
    activeFiltersRow.innerHTML = '';
    for (const label of chips) {
      const tag = document.createElement('span');
      tag.className = 'active-filter-tag';
      tag.textContent = label;
      activeFiltersRow.appendChild(tag);
    }
    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'btn-quiet';
    clearBtn.textContent = 'Réinitialiser';
    clearBtn.addEventListener('click', () => {
      statusFilter = 'all';
      rarityFilter = null;
      altOnly = false;
      renderGrid();
    });
    activeFiltersRow.appendChild(clearBtn);
  }

  function matchesSearch(card) {
    if (!searchQuery) return true;
    const hay = [
      card.name,
      card.code,
      card.character,
      card.sourceRarity,
      CONFIG.CARD_TYPES[card.type]?.label,
      ...(card.subtypes || []),
      ...(card.subtypes || []).map((s) => CONFIG.SUBTYPE_LABELS[s] || ''),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(searchQuery);
  }

  function renderGrid() {
    const activeCards = getActiveCards();
    const currentSet = scopeId === ALL_SETS_ID ? null : store.getSet(scopeId);
    const total = activeCards.length;
    const ownedCount = activeCards.filter((card) => store.getQuantity(card.id) > 0).length;

    setSelect.value = scopeId;
    progressText.textContent = `${ownedCount} / ${total}`;
    fill.style.width = `${total > 0 ? Math.round((ownedCount / total) * 100) : 0}%`;

    const exchangeSet = currentSet || store.getSelectedSet();
    const pts = exchangeSet ? store.getPoints(exchangeSet.id) : 0;
    exchangeBtn.textContent = `${pts} pts`;
    exchangeBtn.title = `Échanger des Points Booster (${pts} pts)`;
    exchangeBtn.setAttribute('aria-label', `Échanger des Points Booster (${pts} pts disponibles)`);

    renderTypeChips(activeCards);
    renderActiveFilters();

    const filtered = activeCards.filter((card) => {
      const owned = store.getQuantity(card.id) > 0;
      if (statusFilter === 'owned' && !owned) return false;
      if (statusFilter === 'missing' && owned) return false;
      if (typeFilter && card.type !== typeFilter) return false;
      if (altOnly && !card.isAlt) return false;
      if (rarityFilter && card.rarity !== rarityFilter) return false;
      if (!matchesSearch(card)) return false;
      return true;
    });

    const isLandscapeView = typeFilter === 'Story';
    grid.classList.toggle('binder-grid--landscape', isLandscapeView);
    grid.innerHTML = '';

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = searchQuery
        ? `Aucune carte trouvée pour « ${searchInput.value.trim()} ».`
        : statusFilter === 'owned'
          ? 'Aucune carte possédée pour ce filtre. Ouvre un booster depuis l’Accueil.'
          : 'Aucune carte ne correspond à cette sélection.';
      grid.appendChild(empty);
      return;
    }

    const ownedInFilter = filtered.filter((c) => store.getQuantity(c.id) > 0);
    const fragment = document.createDocumentFragment();

    for (const card of filtered) {
      const qty = store.getQuantity(card.id);
      const isOwned = qty > 0;
      const setTotal = store.getSet(card.setId)?.cards?.length || 0;

      if (isOwned) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'binder-cell binder-cell--owned';
        if (isLandscapeView) cell.classList.add('binder-cell--landscape');
        if (freshCardIds.has(card.id)) cell.classList.add('is-fresh');

        cell.dataset.testid = 'binder-cell';
        cell.dataset.owned = 'true';
        cell.dataset.number = String(card.number);
        cell.setAttribute(
          'aria-label',
          `${card.name}, ${CONFIG.CARD_TYPES[card.type]?.label || card.type}, rareté ${card.rarity}, ${qty} exemplaire${qty > 1 ? 's' : ''}`,
        );

        cell.appendChild(
          createCardElement(card, {
            size: isLandscapeView ? 'wide' : 'md',
            setTotal,
          }),
        );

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

        if (card.isAlt) {
          const alt = document.createElement('span');
          alt.className = 'alt-corner-tag';
          alt.textContent = '※';
          cell.appendChild(alt);
        }

        cell.addEventListener('click', () => {
          openInspectModal(frame, {
            card,
            set: store.getSet(card.setId),
            store,
            list: ownedInFilter,
          });
        });
        fragment.appendChild(cell);
      } else {
        const cell = document.createElement('div');
        cell.className = 'binder-cell binder-cell--missing';
        if (isLandscapeView) cell.classList.add('binder-cell--landscape');
        cell.dataset.testid = 'binder-cell';
        cell.dataset.owned = 'false';
        cell.dataset.number = String(card.number);
        cell.setAttribute(
          'aria-label',
          `Carte manquante numéro ${card.number}, ${CONFIG.CARD_TYPES[card.type]?.label || card.type}, rareté ${card.rarity}`,
        );
        const codeMarkup = card.code ? `<span class="missing-code">${card.code}</span>` : '';
        cell.innerHTML = `
          <span class="missing-type-icon" aria-hidden="true">${renderTypeIcon(card.type)}</span>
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
