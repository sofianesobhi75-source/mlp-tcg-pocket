/**
 * Écran 1 — Accueil enrichi façon Pokémon TCG Pocket :
 * 1. En-tête Collectionneur (niveau, XP, total global, vitalité, sabliers)
 * 2. Carrousel interactif des 10 boosters illustrés + catalogue en grille
 * 3. Bouton d'ouverture tactile
 * 4. Fiche « Aperçu du booster » (types contenus + 4 cartes vedettes)
 */
import { CONFIG } from '../config.js';
import { BRAND_BASE } from '../paths.js';
import { formatCountdown, msToNext, settle } from '../engine/vitality.js';
import { createBoosterElement } from '../ui/booster.js';
import { createCardElement } from '../ui/card.js';
import { ICONS, renderRarityIcon, renderTypeIcon } from '../ui/icons.js';
import { openBoosterCatalogSheet, openInspectModal } from '../ui/modal.js';
import { showToast } from '../ui/toast.js';

/**
 * Monte l'écran Accueil dans container.
 */
export function renderHome(container, { frame, store, source, onOpenBooster, onBrowseType }) {
  container.innerHTML = '';

  const sets = store.getSets();
  const root = document.createElement('section');
  root.className = 'home-screen';

  // --- BLOC 1 : EN-TÊTE COLLECTIONNEUR & VITALITÉ ---
  const topbar = document.createElement('header');
  topbar.className = 'home-topbar pearl-panel';

  const brandRow = document.createElement('div');
  brandRow.className = 'home-brand-row';

  const brandId = document.createElement('div');
  brandId.className = 'brand-id';

  const iconImg = document.createElement('img');
  iconImg.className = 'brand-icon';
  iconImg.src = `${BRAND_BASE}logo-app-icon.png`;
  iconImg.alt = '';
  iconImg.width = 34;
  iconImg.height = 34;
  iconImg.addEventListener('error', () => iconImg.remove(), { once: true });

  const brandText = document.createElement('div');
  brandText.className = 'brand-text';
  const titleEl = document.createElement('h1');
  titleEl.className = 'app-title';
  titleEl.textContent = 'MLP TCG Pocket';
  const levelRow = document.createElement('div');
  levelRow.className = 'level-row';
  const levelLabel = document.createElement('span');
  levelLabel.className = 'level-label tabular';
  const xpTrack = document.createElement('div');
  xpTrack.className = 'level-xp-track';
  const xpFill = document.createElement('span');
  xpFill.className = 'level-xp-fill';
  xpTrack.appendChild(xpFill);
  levelRow.append(levelLabel, xpTrack);
  brandText.append(titleEl, levelRow);
  brandId.append(iconImg, brandText);

  const totalCapsule = document.createElement('span');
  totalCapsule.className = 'total-capsule tabular';
  totalCapsule.setAttribute(
    'title',
    source === 'demo' ? 'Mode démonstration local' : 'Base Kayou locale',
  );

  brandRow.append(brandId, totalCapsule);

  const vitalityRow = document.createElement('div');
  vitalityRow.className = 'vitality-row';

  const gauge = document.createElement('div');
  gauge.className = 'vitality-gauge';
  gauge.dataset.testid = 'vitality';

  const slotsEl = document.createElement('div');
  slotsEl.className = 'vitality-slots';
  const slotNodes = [];
  for (let i = 0; i < CONFIG.VITALITY_MAX; i++) {
    const slot = document.createElement('span');
    slot.className = 'vitality-slot';
    slot.setAttribute('aria-hidden', 'true');
    slotNodes.push(slot);
    slotsEl.appendChild(slot);
  }

  const meta = document.createElement('div');
  meta.className = 'vitality-meta';
  const countEl = document.createElement('span');
  countEl.className = 'vitality-count tabular';
  const timerEl = document.createElement('span');
  timerEl.className = 'vitality-timer tabular';
  meta.append(countEl, timerEl);
  gauge.append(slotsEl, meta);

  const tools = document.createElement('div');
  tools.className = 'vitality-tools';

  const hgBtn = document.createElement('button');
  hgBtn.type = 'button';
  hgBtn.className = 'hourglass-pill tabular';
  hgBtn.title = `Réduire l'attente de ${CONFIG.HOURGLASS_MINUTES} min`;
  hgBtn.addEventListener('click', () => {
    const ok = store.spendHourglass(Date.now());
    if (ok) {
      showToast(`Sablier utilisé (−${CONFIG.HOURGLASS_MINUTES} min).`);
      syncDynamic();
    }
  });

  const rechargeBtn = document.createElement('button');
  rechargeBtn.type = 'button';
  rechargeBtn.className = 'btn-quiet';
  rechargeBtn.dataset.testid = 'free-recharge';
  rechargeBtn.textContent = '+ Libre';
  rechargeBtn.title = 'Recharge libre de la vitalité';
  rechargeBtn.setAttribute('aria-label', 'Recharge libre de la vitalité');
  rechargeBtn.addEventListener('click', () => {
    store.freeRecharge();
    showToast('Vitalité rechargée.');
    syncDynamic();
  });

  tools.append(hgBtn, rechargeBtn);
  vitalityRow.append(gauge, tools);
  topbar.append(brandRow, vitalityRow);

  // --- BLOC 2 : CARROUSEL DES 10 BOOSTERS ---
  const carouselCard = document.createElement('section');
  carouselCard.className = 'carousel-card pearl-panel';
  carouselCard.setAttribute('aria-label', 'Sélection du booster');

  const carouselHead = document.createElement('div');
  carouselHead.className = 'carousel-head';

  const titleGroup = document.createElement('div');
  titleGroup.className = 'carousel-title-group';
  const carTitle = document.createElement('h2');
  carTitle.textContent = 'Sélection du booster';
  const carIndex = document.createElement('span');
  carIndex.className = 'carousel-index tabular';
  titleGroup.append(carTitle, carIndex);

  const catalogBtn = document.createElement('button');
  catalogBtn.type = 'button';
  catalogBtn.className = 'catalog-btn';
  catalogBtn.dataset.testid = 'catalog-open';
  catalogBtn.innerHTML = `${ICONS.grid}<span>Tous (${sets.length})</span>`;
  catalogBtn.addEventListener('click', () => {
    openBoosterCatalogSheet(frame, {
      store,
      onSelectSet: (setId) => {
        store.selectSet(setId);
        scrollToSelected(true);
      },
    });
  });

  carouselHead.append(titleGroup, catalogBtn);

  const wrap = document.createElement('div');
  wrap.className = 'pack-carousel-wrap';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'carousel-arrow carousel-arrow--prev';
  prevBtn.setAttribute('aria-label', 'Booster précédent');
  prevBtn.innerHTML = ICONS.chevronLeft;

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'carousel-arrow carousel-arrow--next';
  nextBtn.setAttribute('aria-label', 'Booster suivant');
  nextBtn.innerHTML = ICONS.chevronRight;

  const carousel = document.createElement('div');
  carousel.className = 'pack-carousel';

  const slideNodes = [];
  for (const set of sets) {
    const slide = document.createElement('button');
    slide.type = 'button';
    slide.className = 'pack-slide';
    slide.dataset.setId = set.id;
    slide.style.setProperty('--slide-hue', String(set.hue ?? 270));
    slide.setAttribute('aria-label', `Sélectionner ${set.name}`);
    slide.appendChild(createBoosterElement(set, { side: 'front' }));
    slide.addEventListener('click', () => {
      if (store.getSelectedSet()?.id === set.id) {
        if (store.canOpenPack(Date.now())) {
          onOpenBooster(set);
        }
      } else {
        store.selectSet(set.id);
        scrollToSelected(true);
      }
    });
    slideNodes.push(slide);
    carousel.appendChild(slide);
  }

  wrap.append(prevBtn, carousel, nextBtn);

  // Barre rapide de pilules synchronisée
  const setStrip = document.createElement('div');
  setStrip.className = 'set-strip';
  setStrip.dataset.testid = 'set-select';
  setStrip.setAttribute('role', 'group');
  setStrip.setAttribute('aria-label', 'Choisir une extension');

  const setButtons = new Map();
  for (const set of sets) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'set-pill';
    btn.dataset.setId = set.id;
    btn.innerHTML = `<span>${set.code || set.name}</span><span class="set-pill-pts tabular"></span>`;
    btn.addEventListener('click', () => {
      store.selectSet(set.id);
      scrollToSelected(true);
    });
    setButtons.set(set.id, btn);
    setStrip.appendChild(btn);
  }

  prevBtn.addEventListener('click', () => stepSet(-1));
  nextBtn.addEventListener('click', () => stepSet(1));

  // Synchronise la sélection quand l'utilisateur fait glisser le carrousel
  let scrollDebounce = 0;
  let ignoreScroll = false;
  carousel.addEventListener('scroll', () => {
    if (ignoreScroll) return;
    if (scrollDebounce) window.clearTimeout(scrollDebounce);
    scrollDebounce = window.setTimeout(() => {
      const center = carousel.scrollLeft + carousel.clientWidth / 2;
      let bestIdx = 0;
      let bestDist = Infinity;
      slideNodes.forEach((node, idx) => {
        const nodeCenter = node.offsetLeft + node.offsetWidth / 2;
        const dist = Math.abs(center - nodeCenter);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });
      const candidate = sets[bestIdx];
      if (candidate && candidate.id !== store.getSelectedSet()?.id) {
        store.selectSet(candidate.id);
      }
    }, 120);
  });

  carouselCard.append(carouselHead, wrap, setStrip);

  // --- BLOC 3 : BOUTON PRINCIPAL ---
  const ctaBlock = document.createElement('div');
  ctaBlock.className = 'home-cta-block';

  const openBtn = document.createElement('button');
  openBtn.type = 'button';
  openBtn.className = 'btn btn-primary open-booster-btn';
  openBtn.dataset.testid = 'open-booster';
  openBtn.addEventListener('click', () => {
    if (!store.canOpenPack(Date.now())) {
      showToast('Aucun booster disponible pour le moment.');
      return;
    }
    const currentSet = store.getSelectedSet();
    if (currentSet) onOpenBooster(currentSet);
  });

  const subcaption = document.createElement('p');
  subcaption.className = 'home-subcaption tabular';
  ctaBlock.append(openBtn, subcaption);

  // --- BLOC 4 : FICHE « APERÇU DU BOOSTER » ---
  const overview = document.createElement('section');
  overview.className = 'set-overview pearl-panel';

  root.append(topbar, carouselCard, ctaBlock, overview);
  container.appendChild(root);

  function stepSet(delta) {
    const currentIdx = sets.findIndex((s) => s.id === store.getSelectedSet()?.id);
    const nextIdx = Math.max(0, Math.min(sets.length - 1, currentIdx + delta));
    if (sets[nextIdx]) {
      store.selectSet(sets[nextIdx].id);
      scrollToSelected(true);
    }
  }

  function scrollToSelected(smooth = false) {
    const selectedId = store.getSelectedSet()?.id;
    const idx = sets.findIndex((s) => s.id === selectedId);
    const targetSlide = slideNodes[idx];
    if (!targetSlide) return;

    ignoreScroll = true;
    const left = targetSlide.offsetLeft - (carousel.clientWidth - targetSlide.offsetWidth) / 2;
    carousel.scrollTo({ left: Math.max(0, left), behavior: smooth ? 'smooth' : 'auto' });
    window.setTimeout(() => {
      ignoreScroll = false;
    }, smooth ? 360 : 60);

    const pill = setButtons.get(selectedId);
    if (pill) {
      pill.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', inline: 'center', block: 'nearest' });
    }
  }

  function syncOverview(selected) {
    const ownedCount = selected.cards.filter((c) => store.getQuantity(c.id) > 0).length;
    const total = selected.cards.length;
    const pct = total > 0 ? Math.round((ownedCount / total) * 100) : 0;

    overview.innerHTML = '';

    const head = document.createElement('div');
    head.className = 'overview-head';
    head.innerHTML = `
      <div class="overview-title">
        <h3>${selected.name}</h3>
        <p>${selected.subtitle || selected.category}</p>
      </div>
      <span class="overview-progress-badge tabular">${ownedCount} / ${total}</span>
    `;

    const bar = document.createElement('div');
    bar.className = 'overview-bar';
    bar.innerHTML = `<span style="width:${pct}%"></span>`;

    // Puces cliquables des types de cartes présents dans ce booster
    const typesWrap = document.createElement('div');
    typesWrap.className = 'overview-types';
    for (const typeId of CONFIG.CARD_TYPE_ORDER) {
      const count = selected.typeCounts?.[typeId] || 0;
      if (count <= 0) continue;
      const meta = CONFIG.CARD_TYPES[typeId];
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'overview-type-chip tabular';
      chip.style.setProperty('--type-color', meta.color);
      chip.innerHTML = `${renderTypeIcon(typeId)}<span>${meta.label} · ${count}</span>`;
      chip.addEventListener('click', () => {
        if (onBrowseType) onBrowseType(selected.id, typeId);
      });
      typesWrap.appendChild(chip);
    }

    // Cartes vedettes du booster
    const featuredLabel = document.createElement('div');
    featuredLabel.className = 'featured-label';
    featuredLabel.innerHTML = `<span>Cartes vedettes</span><span>${selected.featuredCards?.length || 0} aperçus</span>`;

    const featuredStrip = document.createElement('div');
    featuredStrip.className = 'featured-strip';
    for (const card of selected.featuredCards || []) {
      const owned = store.getQuantity(card.id) > 0;
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'featured-card';
      if (!owned) cell.classList.add('is-locked');
      cell.setAttribute(
        'aria-label',
        owned ? `Inspecter ${card.name}` : `${card.name} (à découvrir dans ${selected.code})`,
      );
      cell.appendChild(createCardElement(card, { size: 'sm', setTotal: total }));
      const tag = document.createElement('span');
      tag.className = 'featured-card-tag';
      tag.innerHTML = renderRarityIcon(card.rarity);
      cell.appendChild(tag);
      cell.addEventListener('click', () => {
        if (owned) {
          openInspectModal(frame, { card, set: selected, store });
        } else {
          showToast(`${card.name} (${card.rarity}) — à découvrir dans ${selected.code}.`);
        }
      });
      featuredStrip.appendChild(cell);
    }

    overview.append(head, bar, typesWrap, featuredLabel, featuredStrip);
  }

  function syncSetSelection() {
    const selected = store.getSelectedSet();
    const idx = sets.findIndex((s) => s.id === selected.id);

    carIndex.textContent = `${idx + 1} / ${sets.length}`;
    prevBtn.disabled = idx <= 0;
    nextBtn.disabled = idx >= sets.length - 1;

    slideNodes.forEach((node, i) => {
      node.classList.toggle('is-active', i === idx);
    });

    for (const set of sets) {
      const btn = setButtons.get(set.id);
      btn.setAttribute('aria-pressed', set.id === selected.id ? 'true' : 'false');
      btn.querySelector('.set-pill-pts').textContent = `${store.getPoints(set.id)} pts`;
    }

    const ownedCount = selected.cards.filter((c) => store.getQuantity(c.id) > 0).length;
    subcaption.textContent = `${selected.code} · ${ownedCount} / ${selected.cards.length} cartes · +${CONFIG.POINTS_PER_PACK} pts & +1 sablier`;
    syncOverview(selected);
  }

  function syncDynamic() {
    const state = store.getState();
    const now = Date.now();
    const v = settle(state.vitality, now);
    const remainingMs = msToNext(v, now);
    const countdown = formatCountdown(remainingMs);

    // Niveau & XP collectionneur
    const allCards = sets.flatMap((s) => s.cards);
    const uniqueOwned = allCards.filter((c) => store.getQuantity(c.id) > 0).length;
    const totalXp = uniqueOwned * 2 + state.stats.packsOpened;
    const level = 1 + Math.floor(totalXp / 10);
    const xpPct = (totalXp % 10) * 10;
    levelLabel.textContent = `Niv. ${level}`;
    xpFill.style.width = `${xpPct}%`;
    totalCapsule.innerHTML = `${ICONS.crown}<span>${uniqueOwned} / ${allCards.length}</span>`;

    slotNodes.forEach((slot, i) => {
      slot.classList.toggle('is-full', i < v.charges);
    });

    countEl.textContent = `${v.charges} / ${CONFIG.VITALITY_MAX} boosters`;
    if (v.charges >= CONFIG.VITALITY_MAX) {
      timerEl.textContent = 'Prêt';
      timerEl.classList.add('is-full');
    } else {
      timerEl.textContent = `Recharge · ${countdown}`;
      timerEl.classList.remove('is-full');
    }

    const canUseHg = v.charges < CONFIG.VITALITY_MAX && state.hourglasses > 0;
    hgBtn.disabled = !canUseHg;
    hgBtn.innerHTML = `${ICONS.hourglass}<span>${state.hourglasses}</span>`;
    hgBtn.setAttribute(
      'aria-label',
      canUseHg
        ? `Utiliser un sablier booster (${state.hourglasses} disponibles, moins ${CONFIG.HOURGLASS_MINUTES} minutes)`
        : `${state.hourglasses} sabliers booster`,
    );

    const selected = store.getSelectedSet();
    const ownedCount = selected
      ? selected.cards.filter((c) => store.getQuantity(c.id) > 0).length
      : 0;

    if (v.charges > 0) {
      openBtn.disabled = false;
      openBtn.textContent = `Ouvrir ${selected?.code || 'un booster'}`;
      subcaption.textContent = `${selected?.code || ''} · ${ownedCount} / ${selected?.cards.length || 0} cartes · +${CONFIG.POINTS_PER_PACK} pts & +1 sablier`;
    } else {
      openBtn.disabled = true;
      openBtn.textContent = `Vide · Prochain dans ${countdown}`;
      subcaption.textContent =
        state.hourglasses > 0
          ? `Utilise un sablier (−${CONFIG.HOURGLASS_MINUTES} min) ou + Libre pour ouvrir tout de suite.`
          : 'Utilise + Libre pour recharger immédiatement.';
    }
  }

  syncSetSelection();
  syncDynamic();
  window.requestAnimationFrame(() => scrollToSelected(false));

  const unsubscribe = store.subscribe(() => {
    syncSetSelection();
    syncDynamic();
  });

  return {
    updateTick: syncDynamic,
    destroy: () => {
      if (scrollDebounce) window.clearTimeout(scrollDebounce);
      unsubscribe();
    },
  };
}
