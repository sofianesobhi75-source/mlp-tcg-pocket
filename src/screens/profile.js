/**
 * Écran 3 — Profil & Vitrine :
 * - Carte Passe Collectionneur illustrée (bannière hero-ponies.webp, rang, niveau)
 * - Vitrine favorite sur présentoir velours nocturne (3 emplacements)
 * - Maîtrise par type de carte (les 6 types)
 * - Complétion par rareté (R à LR)
 * - Progression des 10 boosters avec miniatures illustrées
 */
import { CONFIG } from '../config.js';
import { createBoosterElement } from '../ui/booster.js';
import { createCardElement } from '../ui/card.js';
import { attachHolo } from '../ui/holo.js';
import { renderRarityIcon, renderTypeIcon } from '../ui/icons.js';
import { openConfirmDialog, openInspectModal } from '../ui/modal.js';
import { showToast } from '../ui/toast.js';

function getCollectorRank(uniqueOwned, totalCards) {
  if (totalCards === 0) return 'Débutant';
  const ratio = uniqueOwned / totalCards;
  if (ratio >= 0.9) return 'Légende d’Equestria';
  if (ratio >= 0.6) return 'Archiviste Royal';
  if (ratio >= 0.35) return 'Collectionneur Confirmé';
  if (ratio >= 0.12) return 'Explorateur';
  return 'Nouveau Collectionneur';
}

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
    const globalPct = totalCards > 0 ? Math.round((uniqueOwned / totalCards) * 100) : 0;
    const level = 1 + Math.floor((uniqueOwned * 2 + state.stats.packsOpened) / 10);
    const rank = getCollectorRank(uniqueOwned, totalCards);

    const root = document.createElement('section');
    root.className = 'profile-screen';

    // 1. Passe Collectionneur illustré
    const passCard = document.createElement('div');
    passCard.className = 'profile-card pearl-panel collector-pass';
    passCard.innerHTML = `
      <div class="collector-banner">
        <span class="collector-rank">${rank} · Niv. ${level}</span>
        <h1>Profil collectionneur</h1>
      </div>
      <div class="collector-body">
        <div class="rarity-bar-row">
          <div class="rarity-bar-head">
            <span>Collection globale</span>
            <span class="tabular">${uniqueOwned} / ${totalCards} (${globalPct} %)</span>
          </div>
          <div class="rarity-bar-track">
            <div class="rarity-bar-fill" style="width:${globalPct}%;background:linear-gradient(90deg,var(--pinkie),var(--crown));"></div>
          </div>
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
            <span class="stat-value tabular">${sets.length}</span>
            <span class="stat-label">Séries disponibles</span>
          </div>
          <div class="stat-tile">
            <span class="stat-value tabular">${state.hourglasses}</span>
            <span class="stat-label">Sabliers Booster</span>
          </div>
        </div>
      </div>
    `;

    // 2. Vitrine favorite velours nocturne
    const showcaseCard = document.createElement('div');
    showcaseCard.className = 'showcase-card';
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

    // 3. Maîtrise par type de carte (les 6 types)
    const typesCard = document.createElement('div');
    typesCard.className = 'profile-card pearl-panel';
    typesCard.innerHTML = '<h2>Complétion par type</h2>';
    const typeBars = document.createElement('div');
    typeBars.className = 'rarity-bars';

    for (const typeId of CONFIG.CARD_TYPE_ORDER) {
      const group = allCards.filter((c) => c.type === typeId);
      if (group.length === 0) continue;
      const meta = CONFIG.CARD_TYPES[typeId];
      const owned = group.filter((c) => store.getQuantity(c.id) > 0).length;
      const pct = Math.round((owned / group.length) * 100);

      const row = document.createElement('div');
      row.className = 'rarity-bar-row';
      row.innerHTML = `
        <div class="rarity-bar-head">
          <span class="rarity-bar-label" style="color:${meta.color}">${renderTypeIcon(typeId)}<span>${meta.plural}</span></span>
          <span class="tabular">${owned} / ${group.length} (${pct} %)</span>
        </div>
        <div class="rarity-bar-track">
          <div class="rarity-bar-fill" style="width:${pct}%;background:${meta.color};"></div>
        </div>
      `;
      typeBars.appendChild(row);
    }
    typesCard.appendChild(typeBars);

    // 4. Complétion par rareté
    const rarityCard = document.createElement('div');
    rarityCard.className = 'profile-card pearl-panel';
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

    // 5. Progression des 10 boosters
    const setsCard = document.createElement('div');
    setsCard.className = 'profile-card pearl-panel';
    setsCard.innerHTML = `<h2>Avancement des ${sets.length} boosters</h2>`;
    const setsList = document.createElement('div');
    setsList.className = 'sets-progress-list';

    for (const set of sets) {
      const owned = set.cards.filter((c) => store.getQuantity(c.id) > 0).length;
      const total = set.cards.length;
      const pct = total > 0 ? Math.round((owned / total) * 100) : 0;
      const pts = store.getPoints(set.id);

      const item = document.createElement('div');
      item.className = 'set-progress-item';

      const mini = document.createElement('div');
      mini.className = 'set-mini-pack';
      mini.appendChild(createBoosterElement(set, { side: 'front' }));

      const meta = document.createElement('div');
      meta.className = 'set-progress-meta';
      meta.innerHTML = `
        <div class="set-progress-head">
          <span class="set-progress-name">${set.name}</span>
          <span class="set-progress-pts tabular">${pts} pts</span>
        </div>
        <div class="rarity-bar-track">
          <div class="rarity-bar-fill" style="width:${pct}%;background:hsl(${set.hue ?? 270} 72% 58%);"></div>
        </div>
        <span class="stat-label tabular">${owned} / ${total} cartes (${pct} %)</span>
      `;

      item.append(mini, meta);
      setsList.appendChild(item);
    }
    setsCard.appendChild(setsList);

    // 6. Réinitialisation avec confirmation
    const dangerCard = document.createElement('div');
    dangerCard.className = 'profile-card pearl-panel';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn reset-btn';
    resetBtn.textContent = 'Réinitialiser la progression';
    resetBtn.addEventListener('click', () => {
      openConfirmDialog(frame, {
        title: 'Réinitialiser la progression ?',
        message:
          'Action irréversible : toutes tes cartes, tes Points Booster, ta vitrine et tes statistiques locales seront définitivement supprimés.',
        confirmLabel: 'Tout effacer',
        onConfirm: () => {
          store.reset();
          showToast('Progression réinitialisée.');
        },
      });
    });
    dangerCard.appendChild(resetBtn);

    root.append(passCard, showcaseCard, typesCard, rarityCard, setsCard, dangerCard);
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
