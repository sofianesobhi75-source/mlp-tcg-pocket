/**
 * Onglet 2 — Boosters (catalogue complet des séries officielles et packs spéciaux,
 * groupés par catégorie, avec accès direct aux détails/taux et à l'ouverture).
 */
import { getUniqueCards } from '../data/loader.js';
import { createBoosterElement } from '../ui/booster.js';
import { ICONS } from '../ui/icons.js';
import { openBoosterDetailSheet } from '../ui/modal.js';

/**
 * Monte l'écran Catalogue des Boosters dans container.
 */
export function renderBoosters(container, { frame, store, onSelectAndHome, onOpenBooster, onBrowseType }) {
  function render() {
    container.innerHTML = '';

    const sets = store.getSets();
    const selectedId = store.getSelectedSet()?.id;
    const allCards = getUniqueCards(sets);
    const totalOwned = allCards.filter((c) => store.getQuantity(c.id) > 0).length;
    const canOpen = store.canOpenPack(Date.now());

    const root = document.createElement('section');
    root.className = 'boosters-screen';

    const header = document.createElement('header');
    header.className = 'boosters-header pearl-panel';
    header.innerHTML = `
      <div>
        <h1>Catalogue des boosters</h1>
        <p>${sets.length} séries · ${totalOwned} / ${allCards.length} cartes découvertes</p>
      </div>
      <span class="total-capsule tabular">${ICONS.layers}<span>${sets.length}</span></span>
    `;
    root.appendChild(header);

    // Groupement ordonné par catégorie
    const groups = new Map();
    for (const set of sets) {
      const cat = set.category || 'Extensions';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat).push(set);
    }

    for (const [category, list] of groups.entries()) {
      const groupEl = document.createElement('div');
      groupEl.className = 'boosters-group';
      groupEl.innerHTML = `<div class="boosters-group-title">${category}</div>`;

      const grid = document.createElement('div');
      grid.className = 'boosters-grid';

      for (const set of list) {
        const owned = set.cards.filter((c) => store.getQuantity(c.id) > 0).length;
        const total = set.cards.length;
        const pct = total > 0 ? Math.round((owned / total) * 100) : 0;
        const pts = store.getPoints(set.id);
        const isSelected = set.id === selectedId;

        const card = document.createElement('article');
        card.className = 'booster-card';
        if (isSelected) {
          card.classList.add('is-selected');
          const badge = document.createElement('span');
          badge.className = 'catalog-active-badge';
          badge.textContent = 'Actif';
          card.appendChild(badge);
        }

        const thumb = document.createElement('button');
        thumb.type = 'button';
        thumb.className = 'booster-card-thumb';
        thumb.setAttribute('aria-label', `Voir le contenu de ${set.name}`);
        thumb.appendChild(createBoosterElement(set, { side: 'front' }));
        thumb.addEventListener('click', () => {
          openBoosterDetailSheet(frame, {
            set,
            store,
            onOpenBooster,
            onBrowseType,
          });
        });

        const title = document.createElement('div');
        title.className = 'booster-card-title';
        title.textContent = set.name;

        const meta = document.createElement('div');
        meta.className = 'catalog-item-meta tabular';
        meta.innerHTML = `<span>${owned} / ${total}</span><span class="catalog-item-pts">${pts} pts</span>`;

        const bar = document.createElement('div');
        bar.className = 'catalog-item-bar';
        bar.innerHTML = `<span style="width:${pct}%"></span>`;

        const actions = document.createElement('div');
        actions.className = 'booster-card-actions';

        const detailBtn = document.createElement('button');
        detailBtn.type = 'button';
        detailBtn.className = 'btn btn-secondary';
        detailBtn.textContent = 'Détails';
        detailBtn.addEventListener('click', () => {
          openBoosterDetailSheet(frame, {
            set,
            store,
            onOpenBooster,
            onBrowseType,
          });
        });

        const primaryBtn = document.createElement('button');
        primaryBtn.type = 'button';
        primaryBtn.className = canOpen ? 'btn btn-primary' : 'btn btn-secondary';
        primaryBtn.textContent = canOpen ? 'Ouvrir' : 'Choisir';
        primaryBtn.addEventListener('click', () => {
          if (canOpen) {
            onOpenBooster(set);
          } else {
            onSelectAndHome(set.id);
          }
        });

        actions.append(detailBtn, primaryBtn);
        card.append(thumb, title, meta, bar, actions);
        grid.appendChild(card);
      }

      groupEl.appendChild(grid);
      root.appendChild(groupEl);
    }

    container.appendChild(root);
  }

  render();
  const unsubscribe = store.subscribe(() => render());

  return {
    updateTick: () => {},
    destroy: unsubscribe,
  };
}
