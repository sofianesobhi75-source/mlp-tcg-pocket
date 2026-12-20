/**
 * Modales et feuilles inférieures :
 * - Inspection plein écran d'une carte possédée (holo 3D, retournement dos, navigation ◀/▶, vitrine)
 * - Catalogue visuel des 10 boosters groupés par catégorie
 * - Feuille d'échange des Points Booster contre les cartes manquantes
 * - Dialogue de confirmation générique
 */
import { CONFIG } from '../config.js';
import { ICONS, renderRarityIcon, renderTypeBadge, renderTypeIcon } from './icons.js';
import { createBoosterElement } from './booster.js';
import { createCardBackElement, createCardElement } from './card.js';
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
 * Traduit un sous-type / espèce en français si connu.
 * @param {string} raw
 * @returns {string}
 */
function formatSubtype(raw) {
  return CONFIG.SUBTYPE_LABELS[raw] || raw;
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
 * Ouvre le catalogue visuel de tous les boosters disponibles, classés par catégorie.
 */
export function openBoosterCatalogSheet(frame, { store, onSelectSet }) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay overlay--sheet';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Tous les boosters');
  overlay.dataset.testid = 'catalog-sheet';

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

  const sets = store.getSets();
  const selectedId = store.getSelectedSet()?.id;

  sheet.innerHTML = `
    <div class="sheet-header">
      <h2>Tous les boosters (${sets.length})</h2>
      <button type="button" class="icon-btn" aria-label="Fermer">${ICONS.close}</button>
    </div>
    <div class="sheet-body"></div>
  `;

  sheet.querySelector('.sheet-header button').addEventListener('click', close);
  const body = sheet.querySelector('.sheet-body');

  // Groupement ordonné par catégorie
  const groups = new Map();
  for (const set of sets) {
    const cat = set.category || 'Extensions';
    if (!groups.has(cat)) groups.set(cat, []);
    groups.get(cat).push(set);
  }

  for (const [category, list] of groups.entries()) {
    const groupEl = document.createElement('div');
    groupEl.className = 'catalog-group';
    groupEl.innerHTML = `<div class="catalog-group-title">${category}</div>`;

    const grid = document.createElement('div');
    grid.className = 'catalog-grid';

    for (const set of list) {
      const owned = set.cards.filter((c) => store.getQuantity(c.id) > 0).length;
      const total = set.cards.length;
      const pct = total > 0 ? Math.round((owned / total) * 100) : 0;
      const pts = store.getPoints(set.id);

      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'catalog-item';
      if (set.id === selectedId) {
        item.classList.add('is-selected');
        const activeBadge = document.createElement('span');
        activeBadge.className = 'catalog-active-badge';
        activeBadge.textContent = 'Actif';
        item.appendChild(activeBadge);
      }
      item.dataset.setId = set.id;

      const thumb = document.createElement('div');
      thumb.className = 'catalog-pack-thumb';
      thumb.appendChild(createBoosterElement(set, { side: 'front' }));

      const title = document.createElement('div');
      title.className = 'catalog-item-title';
      title.textContent = set.name;

      const meta = document.createElement('div');
      meta.className = 'catalog-item-meta tabular';
      meta.innerHTML = `<span>${owned} / ${total}</span><span class="catalog-item-pts">${pts} pts</span>`;

      const bar = document.createElement('div');
      bar.className = 'catalog-item-bar';
      bar.innerHTML = `<span style="width:${pct}%"></span>`;

      item.append(thumb, title, meta, bar);
      item.addEventListener('click', () => {
        close();
        if (onSelectSet) onSelectSet(set.id);
      });
      grid.appendChild(item);
    }

    groupEl.appendChild(grid);
    body.appendChild(groupEl);
  }

  overlay.appendChild(sheet);
  frame.appendChild(overlay);
}

/**
 * Ouvre la feuille « Contenu & taux » d'un booster (types inclus, cartes vedettes,
 * probabilités officielles et ouverture directe).
 */
export function openBoosterDetailSheet(frame, { set, store, onOpenBooster, onBrowseType }) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay overlay--sheet';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', `Contenu de ${set.name}`);
  overlay.dataset.testid = 'booster-detail-sheet';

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

  const ownedCount = set.cards.filter((c) => store.getQuantity(c.id) > 0).length;
  const total = set.cards.length;
  const pct = total > 0 ? Math.round((ownedCount / total) * 100) : 0;
  const pts = store.getPoints(set.id);
  const canOpen = store.canOpenPack(Date.now());

  sheet.innerHTML = `
    <div class="sheet-header">
      <h2>Contenu & taux</h2>
      <button type="button" class="icon-btn" aria-label="Fermer">${ICONS.close}</button>
    </div>
    <div class="sheet-body"></div>
  `;
  sheet.querySelector('.sheet-header button').addEventListener('click', close);
  const body = sheet.querySelector('.sheet-body');

  // En-tête sachet + progression
  const hero = document.createElement('div');
  hero.className = 'detail-hero';
  const thumb = document.createElement('div');
  thumb.className = 'detail-pack-thumb';
  thumb.appendChild(createBoosterElement(set, { side: 'front' }));
  const meta = document.createElement('div');
  meta.className = 'detail-hero-meta';
  meta.innerHTML = `
    <h3>${set.name}</h3>
    <p>${set.subtitle || set.category}</p>
    <div class="overview-bar"><span style="width:${pct}%"></span></div>
    <div class="catalog-item-meta tabular"><span>${ownedCount} / ${total} cartes</span><span class="catalog-item-pts">${pts} pts</span></div>
  `;
  hero.append(thumb, meta);

  // Types inclus cliquables vers le classeur filtré
  const typesSec = document.createElement('div');
  typesSec.className = 'detail-section';
  typesSec.innerHTML = '<div class="detail-section-title">Types inclus</div>';
  const typesWrap = document.createElement('div');
  typesWrap.className = 'overview-types';
  for (const typeId of CONFIG.CARD_TYPE_ORDER) {
    const count = set.typeCounts?.[typeId] || 0;
    if (count <= 0) continue;
    const tMeta = CONFIG.CARD_TYPES[typeId];
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'overview-type-chip tabular';
    chip.style.setProperty('--type-color', tMeta.color);
    chip.innerHTML = `${renderTypeIcon(typeId)}<span>${tMeta.label} · ${count}</span>`;
    chip.addEventListener('click', () => {
      close();
      if (onBrowseType) onBrowseType(set.id, typeId);
    });
    typesWrap.appendChild(chip);
  }
  typesSec.appendChild(typesWrap);

  // Cartes vedettes (4 aperçus)
  const featSec = document.createElement('div');
  featSec.className = 'detail-section';
  featSec.innerHTML = '<div class="detail-section-title">Cartes vedettes</div>';
  const featStrip = document.createElement('div');
  featStrip.className = 'featured-strip';
  for (const card of set.featuredCards || []) {
    const owned = store.getQuantity(card.id) > 0;
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'featured-card';
    if (!owned) cell.classList.add('is-locked');
    cell.appendChild(createCardElement(card, { size: 'sm', setTotal: total }));
    const tag = document.createElement('span');
    tag.className = 'featured-card-tag';
    tag.innerHTML = renderRarityIcon(card.rarity);
    cell.appendChild(tag);
    cell.addEventListener('click', () => {
      if (owned) {
        openInspectModal(frame, { card, set, store });
      } else {
        showToast(`${card.name} (${card.rarity}) — à découvrir dans ${set.code}.`);
      }
    });
    featStrip.appendChild(cell);
  }
  featSec.appendChild(featStrip);

  // Tableau compact des taux de tirage
  const oddsSec = document.createElement('div');
  oddsSec.className = 'detail-section';
  oddsSec.innerHTML = `
    <div class="detail-section-title">Taux de tirage</div>
    <table class="odds-table tabular">
      <thead>
        <tr><th>Emplacement</th><th>R</th><th>SR</th><th>SSR</th><th>UR</th><th>LR</th></tr>
      </thead>
      <tbody>
        <tr><td>Slots 1–3</td><td>90 %</td><td>10 %</td><td>—</td><td>—</td><td>—</td></tr>
        <tr><td>Slot 4</td><td>65 %</td><td>28 %</td><td>7 %</td><td>—</td><td>—</td></tr>
        <tr><td>Slot 5 (Hit)</td><td>—</td><td>62 %</td><td>25 %</td><td>10 %</td><td>3 %</td></tr>
        <tr class="odds-rainbow-row"><td>Arc-en-Ciel (1 %)</td><td>—</td><td>35 %</td><td>35 %</td><td>20 %</td><td>10 %</td></tr>
      </tbody>
    </table>
  `;

  const openBtn = document.createElement('button');
  openBtn.type = 'button';
  openBtn.className = 'btn btn-primary';
  openBtn.style.width = '100%';
  openBtn.disabled = !canOpen;
  openBtn.textContent = canOpen ? `Ouvrir ${set.code}` : 'Aucune charge disponible';
  openBtn.addEventListener('click', () => {
    close();
    if (onOpenBooster) onOpenBooster(set);
  });

  body.append(hero, typesSec, featSec, oddsSec, openBtn);
  overlay.appendChild(sheet);
  frame.appendChild(overlay);
}

/**
 * Ouvre la feuille de filtres avancés du classeur (Possession, Rareté, Variantes ※).
 */
export function openBinderFiltersSheet(frame, { state, onApply }) {
  const draft = { ...state };
  const overlay = document.createElement('div');
  overlay.className = 'overlay overlay--sheet';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Filtres du classeur');
  overlay.dataset.testid = 'filters-sheet';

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

  function render() {
    sheet.innerHTML = `
      <div class="sheet-header">
        <h2>Filtres du classeur</h2>
        <button type="button" class="icon-btn" aria-label="Fermer">${ICONS.close}</button>
      </div>
      <div class="sheet-body"></div>
    `;
    sheet.querySelector('.sheet-header button').addEventListener('click', close);
    const body = sheet.querySelector('.sheet-body');

    // Possession
    const statusSec = document.createElement('div');
    statusSec.className = 'detail-section';
    statusSec.innerHTML = '<div class="detail-section-title">Possession</div>';
    const statusRow = document.createElement('div');
    statusRow.className = 'filter-row filter-row--wrap';
    for (const [id, label] of [
      ['all', 'Toutes'],
      ['owned', 'Possédées'],
      ['missing', 'Manquantes'],
    ]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.setAttribute('aria-pressed', draft.statusFilter === id ? 'true' : 'false');
      btn.textContent = label;
      btn.addEventListener('click', () => {
        draft.statusFilter = id;
        render();
      });
      statusRow.appendChild(btn);
    }
    statusSec.appendChild(statusRow);

    // Rareté
    const raritySec = document.createElement('div');
    raritySec.className = 'detail-section';
    raritySec.innerHTML = '<div class="detail-section-title">Rareté</div>';
    const rarityRow = document.createElement('div');
    rarityRow.className = 'filter-row filter-row--wrap';
    for (const rarity of CONFIG.RARITIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.dataset.rarity = rarity;
      btn.setAttribute('aria-pressed', draft.rarityFilter === rarity ? 'true' : 'false');
      btn.innerHTML = `${renderRarityIcon(rarity)}<span>${rarity}</span>`;
      btn.addEventListener('click', () => {
        draft.rarityFilter = draft.rarityFilter === rarity ? null : rarity;
        render();
      });
      rarityRow.appendChild(btn);
    }
    raritySec.appendChild(rarityRow);

    // Variantes ※
    const altSec = document.createElement('div');
    altSec.className = 'detail-section';
    altSec.innerHTML = '<div class="detail-section-title">Édition spéciale</div>';
    const altRow = document.createElement('div');
    altRow.className = 'filter-row filter-row--wrap';
    const altBtn = document.createElement('button');
    altBtn.type = 'button';
    altBtn.className = 'chip';
    altBtn.dataset.testid = 'filter-alt';
    altBtn.setAttribute('aria-pressed', draft.altOnly ? 'true' : 'false');
    altBtn.textContent = 'Variantes secrètes ※ uniquement';
    altBtn.addEventListener('click', () => {
      draft.altOnly = !draft.altOnly;
      render();
    });
    altRow.appendChild(altBtn);
    altSec.appendChild(altRow);

    const actions = document.createElement('div');
    actions.className = 'home-secondary-row';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn btn-secondary';
    resetBtn.textContent = 'Réinitialiser';
    resetBtn.addEventListener('click', () => {
      onApply({ statusFilter: 'all', rarityFilter: null, altOnly: false });
      close();
    });
    const applyBtn = document.createElement('button');
    applyBtn.type = 'button';
    applyBtn.className = 'btn btn-primary';
    applyBtn.textContent = 'Appliquer';
    applyBtn.addEventListener('click', () => {
      onApply(draft);
      close();
    });
    actions.append(resetBtn, applyBtn);

    body.append(statusSec, raritySec, altSec, actions);
  }

  render();
  overlay.appendChild(sheet);
  frame.appendChild(overlay);
}

/**
 * Ouvre la modale d'inspection 3D d'une carte possédée.
 * Supporte le format paysage (Story), le retournement vers le dos officiel
 * (`back_main.webp` ou `back_scene.webp`) et la navigation entre cartes.
 */
export function openInspectModal(frame, { card: initialCard, set: initialSet, store, list = null }) {
  const cardsList = Array.isArray(list) && list.length > 0 ? list : [initialCard];
  let currentIndex = Math.max(
    0,
    cardsList.findIndex((c) => c.id === initialCard.id),
  );

  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');

  const dialog = document.createElement('div');
  dialog.className = 'inspect-dialog';
  overlay.appendChild(dialog);
  frame.appendChild(overlay);

  let cleanupHolo = () => {};
  let cleanupGyro = () => {};
  let cleanupEsc = () => {};
  let cleanupKeys = () => {};

  const close = () => {
    cleanupHolo();
    cleanupGyro();
    cleanupEsc();
    cleanupKeys();
    overlay.remove();
  };

  cleanupEsc = closeOnEscape(close);
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) close();
  });

  function renderCard() {
    cleanupHolo();
    cleanupGyro();

    const card = cardsList[currentIndex];
    const set = store.getSet(card.setId) || initialSet;
    const qty = store.getQuantity(card.id);
    const hasNav = cardsList.length > 1;
    let isFlipped = false;

    overlay.setAttribute('aria-label', card.name);

    const numTag = card.code
      ? `#${String(card.number).padStart(3, '0')} · ${card.code} · ×${qty}`
      : `#${String(card.number).padStart(3, '0')} · ×${qty}`;

    const rarityText =
      card.sourceRarity && card.sourceRarity !== card.rarity
        ? `${CONFIG.RARITY_LABELS[card.rarity] || card.rarity} · ${card.sourceRarity}`
        : CONFIG.RARITY_LABELS[card.rarity] || card.rarity;

    dialog.innerHTML = '';

    const top = document.createElement('div');
    top.className = 'inspect-top';
    top.innerHTML = `
      <span class="inspect-tag code-id">${numTag}</span>
      <button type="button" class="icon-btn ritual-close" aria-label="Fermer">${ICONS.close}</button>
    `;
    top.querySelector('button').addEventListener('click', close);

    const stageRow = document.createElement('div');
    stageRow.className = 'inspect-stage-row';

    if (hasNav) {
      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'inspect-nav-btn';
      prevBtn.dataset.testid = 'inspect-prev';
      prevBtn.setAttribute('aria-label', 'Carte précédente');
      prevBtn.innerHTML = ICONS.chevronLeft;
      prevBtn.addEventListener('click', () => {
        currentIndex = (currentIndex - 1 + cardsList.length) % cardsList.length;
        renderCard();
      });
      stageRow.appendChild(prevBtn);
    }

    const stage = document.createElement('div');
    stage.className = 'inspect-card-stage';
    if (card.isLandscape) stage.classList.add('is-landscape');

    const flipper = document.createElement('div');
    flipper.className = 'inspect-flipper';

    const frontFace = document.createElement('div');
    frontFace.className = 'inspect-face inspect-face--front';
    const cardEl = createCardElement(card, { size: 'lg', setTotal: set?.cards?.length || 0 });
    frontFace.appendChild(cardEl);

    const backFace = document.createElement('div');
    backFace.className = 'inspect-face inspect-face--back';
    backFace.appendChild(createCardBackElement(card));

    flipper.append(frontFace, backFace);
    stage.appendChild(flipper);
    stageRow.appendChild(stage);

    if (hasNav) {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'inspect-nav-btn';
      nextBtn.dataset.testid = 'inspect-next';
      nextBtn.setAttribute('aria-label', 'Carte suivante');
      nextBtn.innerHTML = ICONS.chevronRight;
      nextBtn.addEventListener('click', () => {
        currentIndex = (currentIndex + 1) % cardsList.length;
        renderCard();
      });
      stageRow.appendChild(nextBtn);
    }

    // Métadonnées 100 % collection (zéro stat de combat)
    const meta = document.createElement('div');
    meta.className = 'inspect-meta';
    meta.innerHTML = `
      <h2>${card.name}</h2>
      <div class="inspect-sub">
        ${renderRarityIcon(card.rarity)}
        <span>${rarityText}</span>
      </div>
    `;

    const chips = document.createElement('div');
    chips.className = 'inspect-chips';
    const typeChipWrap = document.createElement('span');
    typeChipWrap.innerHTML = renderTypeBadge(card.type, { compact: true });
    chips.appendChild(typeChipWrap.firstChild);

    if (card.storyStage) {
      const st = document.createElement('span');
      st.className = 'inspect-chip';
      st.textContent = `Chapitre ${card.storyStage}`;
      chips.appendChild(st);
    }

    if (card.isAlt) {
      const altChip = document.createElement('span');
      altChip.className = 'inspect-chip inspect-chip--alt';
      altChip.textContent = 'Variante ※';
      chips.appendChild(altChip);
    }

    const traits = (card.subtypes || [])
      .filter((s) => s.toLowerCase() !== card.name.toLowerCase())
      .slice(0, 2);
    for (const trait of traits) {
      const tChip = document.createElement('span');
      tChip.className = 'inspect-chip';
      tChip.textContent = formatSubtype(trait);
      chips.appendChild(tChip);
    }

    if (set) {
      const setChip = document.createElement('span');
      setChip.className = 'inspect-chip';
      setChip.textContent = set.code || set.name;
      chips.appendChild(setChip);
    }

    meta.appendChild(chips);

    const actions = document.createElement('div');
    actions.className = 'inspect-actions';

    const row = document.createElement('div');
    row.className = 'inspect-action-row';

    const flipBtn = document.createElement('button');
    flipBtn.type = 'button';
    flipBtn.className = 'btn btn-ghost';
    flipBtn.dataset.testid = 'inspect-flip';
    flipBtn.innerHTML = `${ICONS.flip}<span>Retourner</span>`;
    flipBtn.addEventListener('click', () => {
      isFlipped = !isFlipped;
      flipper.classList.toggle('is-flipped', isFlipped);
    });

    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = 'btn btn-primary';
    const syncFavLabel = () => {
      const pinned = store.isFavorite(card.id);
      favBtn.textContent = pinned ? 'Retirer vitrine' : 'Épingler';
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

    row.append(flipBtn, favBtn);
    actions.appendChild(row);

    // Permission gyroscope iOS si nécessaire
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

    cleanupHolo = attachHolo(cardEl, { gyro: true, maxTilt: 15 });
    dialog.append(top, stageRow, meta, actions);
    top.querySelector('button').focus();
  }

  function onKeyNav(event) {
    if (cardsList.length <= 1) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      currentIndex = (currentIndex - 1 + cardsList.length) % cardsList.length;
      renderCard();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      currentIndex = (currentIndex + 1) % cardsList.length;
      renderCard();
    }
  }
  document.addEventListener('keydown', onKeyNav);
  cleanupKeys = () => document.removeEventListener('keydown', onKeyNav);

  renderCard();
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
      const typeMeta = CONFIG.CARD_TYPES[card.type] || CONFIG.CARD_TYPES.Character;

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
          <span class="code-id">${codeLabel}</span>
          <span>· ${typeMeta.label}</span>
          ${renderRarityIcon(card.rarity)}
          <span>${cost} pts</span>
        </div>
      `;

      const buyBtn = document.createElement('button');
      buyBtn.type = 'button';
      buyBtn.className = 'btn btn-primary exchange-buy';
      const missingPts = Math.max(0, cost - points);
      buyBtn.textContent = canAfford ? 'Obtenir' : `Manque ${missingPts} pts`;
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
