/**
 * Écran 3 — Profil & Vitrines (statistiques globales, complétion par rareté,
 * vitrine de 3 cartes favorites épinglées et réinitialisation locale).
 */
import { CONFIG } from '../config.js';
import { createCardElement } from '../ui/card.js';
import { attachHolo } from '../ui/holo.js';
import { renderRarityIcon } from '../ui/icons.js';
import { openConfirmDialog, openInspectModal } from '../ui/modal.js';
import { showToast } from '../ui/toast.js';

/**
 * Monte l'écran Profil dans container.
 */
export function renderProfile(container, { frame, store }) {
  let cleanups = [];

  function cleanupHolo() {
    for (const fn of cleanups) fn();
    cleanups = [];
  }

  function render() {
    cleanupHolo();
    container.innerHTML = '';

    const state = store.getState();
    const sets = store.getSets();
    const allCards = sets.flatMap((s) => s.cards);
    const totalCards = allCards.length;
    const uniqueOwned = allCards.filter((c) => store.getQuantity(c.id) > 0).length;

    const root = document.createElement('section');
    root.className = 'profile-screen';

    // En-tête + statistiques globales
    const statsCard = document.createElement('div');
    statsCard.className = 'profile-card';
    statsCard.innerHTML = `
      <div class="profile-head">
        <h1>Profil collectionneur</h1>
        <p>Progression enregistrée automatiquement sur cet appareil.</p>
      </div>
      <div class="stats-grid">
        <div class="stat-tile">
          <span class="stat-value tabular">${state.stats.packsOpened}</span>
          <span class="stat-label">Boosters ouverts</span>
        </div>
        <div class="stat-tile">
          <span class="stat-value tabular">${state.stats.rainbowPacks}</span>
          <span class="stat-label">Boosters Arc-en-Ciel</span>
        </div>
        <div class="stat-tile">
          <span class="stat-value tabular">${uniqueOwned} / ${totalCards}</span>
          <span class="stat-label">Cartes uniques</span>
        </div>
        <div class="stat-tile">
          <span class="stat-value tabular">${state.hourglasses}</span>
          <span class="stat-label">Sabliers Booster</span>
        </div>
      </div>
    `;

    // Points par extension
    const ptsList = document.createElement('div');
    ptsList.className = 'points-list';
    for (const set of sets) {
      const row = document.createElement('div');
      row.className = 'points-row';
      row.innerHTML = `
        <span>${set.name}</span>
        <span class="points-badge tabular">${store.getPoints(set.id)} pts</span>
      `;
      ptsList.appendChild(row);
    }
    statsCard.appendChild(ptsList);

    // Vitrine de 3 cartes favorites
    const showcaseCard = document.createElement('div');
    showcaseCard.className = 'profile-card';
    showcaseCard.innerHTML = '<h2>Vitrine favorite</h2>';

    const showcaseGrid = document.createElement('div');
    showcaseGrid.className = 'showcase-grid';

    for (let i = 0; i < CONFIG.MAX_FAVORITES; i++) {
      const favId = state.favorites[i];
      const card = favId ? store.getCard(favId) : null;
      const slot = document.createElement('div');
      slot.className = 'showcase-slot';

      if (card && store.getQuantity(card.id) > 0) {
        const set = store.getSet(card.setId);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.style.cssText = 'width:100%;height:100%;display:block;border-radius:10px;';
        btn.setAttribute('aria-label', `Inspecter ${card.name}`);

        const face = createCardElement(card, { size: 'md', setTotal: set?.cards?.length || 0 });
        btn.appendChild(face);
        btn.addEventListener('click', () => {
          openInspectModal(frame, { card, set, store });
        });
        slot.appendChild(btn);
        cleanups.push(attachHolo(face, { maxTilt: 12 }));
      } else {
        const empty = document.createElement('div');
        empty.className = 'showcase-empty';
        empty.textContent = 'Épingle une carte depuis Mes cartes';
        slot.appendChild(empty);
      }

      showcaseGrid.appendChild(slot);
    }
    showcaseCard.appendChild(showcaseGrid);

    // Complétion par rareté
    const rarityCard = document.createElement('div');
    rarityCard.className = 'profile-card';
    rarityCard.innerHTML = '<h2>Complétion par rareté</h2>';

    const bars = document.createElement('div');
    bars.className = 'rarity-bars';
    for (const rarity of CONFIG.RARITIES) {
      const group = allCards.filter((c) => c.rarity === rarity);
      const owned = group.filter((c) => store.getQuantity(c.id) > 0).length;
      const pct = group.length > 0 ? Math.round((owned / group.length) * 100) : 0;

      const row = document.createElement('div');
      row.className = 'rarity-bar-row';
      row.innerHTML = `
        <div class="rarity-bar-head">
          <span class="rarity-bar-label">${renderRarityIcon(rarity)}<span>${rarity}</span></span>
          <span class="tabular">${owned} / ${group.length} (${pct} %)</span>
        </div>
        <div class="rarity-bar-track">
          <div class="rarity-bar-fill" data-rarity="${rarity}" style="width:${pct}%"></div>
        </div>
      `;
      bars.appendChild(row);
    }
    rarityCard.appendChild(bars);

    // Réinitialisation avec confirmation
    const dangerCard = document.createElement('div');
    dangerCard.className = 'profile-card';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn reset-btn';
    resetBtn.textContent = 'Réinitialiser la progression';
    resetBtn.addEventListener('click', () => {
      openConfirmDialog(frame, {
        title: 'Réinitialiser la progression ?',
        message:
          'Toutes tes cartes, tes Points Booster, ta vitrine et tes statistiques locales seront effacés.',
        confirmLabel: 'Réinitialiser',
        onConfirm: () => {
          store.reset();
          showToast('Progression réinitialisée.');
        },
      });
    });
    dangerCard.appendChild(resetBtn);

    root.append(statsCard, showcaseCard, rarityCard, dangerCard);
    container.appendChild(root);
  }

  render();

  const unsubscribe = store.subscribe(() => {
    render();
  });

  return {
    updateTick: () => {},
    destroy: () => {
      cleanupHolo();
      unsubscribe();
    },
  };
}
