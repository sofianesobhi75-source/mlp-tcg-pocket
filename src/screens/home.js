/**
 * Écran 1 — Accueil épuré (tient sur un seul écran 430×932 sans scroll) :
 * 1. HUD compact Collectionneur & Vitalité
 * 2. Grande vitrine centrale du booster actif (carrousel 1–10)
 * 3. Bouton d'ouverture principal + 2 raccourcis discrets (Contenu & taux / Tous les boosters)
 */
import { CONFIG } from '../config.js';
import { BRAND_BASE } from '../paths.js';
import { formatCountdown, msToNext, settle } from '../engine/vitality.js';
import { createBoosterElement } from '../ui/booster.js';
import { ICONS } from '../ui/icons.js';
import { openBoosterDetailSheet } from '../ui/modal.js';
import { showToast } from '../ui/toast.js';

/**
 * Monte l'écran Accueil épuré dans container.
 */
export function renderHome(
  container,
  { frame, store, source, onOpenBooster, onOpenBoostersTab, onBrowseType },
) {
  container.innerHTML = '';

  const sets = store.getSets();
  const root = document.createElement('section');
  root.className = 'home-screen';

  // --- BLOC 1 : HUD COMPACT COLLECTIONNEUR & VITALITÉ ---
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

  // --- BLOC 2 : GRANDE VITRINE CENTRALE DU BOOSTER ---
  const heroStage = document.createElement('section');
  heroStage.className = 'home-hero';
  heroStage.setAttribute('aria-label', 'Sélection du booster');

  const heroMetaRow = document.createElement('div');
  heroMetaRow.className = 'home-hero-meta';
  const carIndex = document.createElement('span');
  carIndex.className = 'hero-index-pill tabular';
  const setPtsPill = document.createElement('span');
  setPtsPill.className = 'hero-pts-pill tabular';
  heroMetaRow.append(carIndex, setPtsPill);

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
  carousel.dataset.testid = 'set-select';

  const slideNodes = [];
  for (const set of sets) {
    const slide = document.createElement('button');
    slide.type = 'button';
    slide.className = 'pack-slide pack-slide--hero';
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

  const heroTitleBox = document.createElement('div');
  heroTitleBox.className = 'hero-title-box';
  const heroTitle = document.createElement('h2');
  const heroSub = document.createElement('p');
  const heroBarWrap = document.createElement('div');
  heroBarWrap.className = 'hero-progress-row';
  const heroBar = document.createElement('div');
  heroBar.className = 'overview-bar';
  const heroBarFill = document.createElement('span');
  heroBar.appendChild(heroBarFill);
  const heroCount = document.createElement('span');
  heroCount.className = 'hero-count tabular';
  heroBarWrap.append(heroBar, heroCount);
  heroTitleBox.append(heroTitle, heroSub, heroBarWrap);

  prevBtn.addEventListener('click', () => stepSet(-1));
  nextBtn.addEventListener('click', () => stepSet(1));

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

  heroStage.append(heroMetaRow, wrap, heroTitleBox);

  // --- BLOC 3 : ACTIONS PRINCIPALES PROPRES ---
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

  const secondaryRow = document.createElement('div');
  secondaryRow.className = 'home-secondary-row';

  const detailBtn = document.createElement('button');
  detailBtn.type = 'button';
  detailBtn.className = 'btn btn-secondary';
  detailBtn.dataset.testid = 'booster-details';
  detailBtn.innerHTML = `${ICONS.sparkle}<span>Contenu & taux</span>`;
  detailBtn.addEventListener('click', () => {
    const selected = store.getSelectedSet();
    if (!selected) return;
    openBoosterDetailSheet(frame, {
      set: selected,
      store,
      onOpenBooster,
      onBrowseType,
    });
  });

  const catalogBtn = document.createElement('button');
  catalogBtn.type = 'button';
  catalogBtn.className = 'btn btn-secondary';
  catalogBtn.dataset.testid = 'catalog-open';
  catalogBtn.innerHTML = `${ICONS.layers}<span>Tous (${sets.length})</span>`;
  catalogBtn.addEventListener('click', () => {
    if (onOpenBoostersTab) onOpenBoostersTab();
  });

  secondaryRow.append(detailBtn, catalogBtn);
  ctaBlock.append(openBtn, subcaption, secondaryRow);

  root.append(topbar, heroStage, ctaBlock);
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
  }

  function syncSetSelection() {
    const selected = store.getSelectedSet();
    const idx = sets.findIndex((s) => s.id === selected.id);
    const ownedCount = selected.cards.filter((c) => store.getQuantity(c.id) > 0).length;
    const total = selected.cards.length;
    const pct = total > 0 ? Math.round((ownedCount / total) * 100) : 0;

    carIndex.textContent = `${idx + 1} / ${sets.length}`;
    setPtsPill.textContent = `${store.getPoints(selected.id)} pts`;
    prevBtn.disabled = idx <= 0;
    nextBtn.disabled = idx >= sets.length - 1;

    slideNodes.forEach((node, i) => {
      node.classList.toggle('is-active', i === idx);
    });

    heroTitle.textContent = selected.name;
    heroSub.textContent = selected.subtitle || selected.category;
    heroBarFill.style.width = `${pct}%`;
    heroCount.textContent = `${ownedCount} / ${total}`;
  }

  function syncDynamic() {
    const state = store.getState();
    const now = Date.now();
    const v = settle(state.vitality, now);
    const remainingMs = msToNext(v, now);
    const countdown = formatCountdown(remainingMs);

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
    if (v.charges > 0) {
      openBtn.disabled = false;
      openBtn.textContent = `Ouvrir ${selected?.code || 'un booster'}`;
      subcaption.textContent = `5 cartes · +${CONFIG.POINTS_PER_PACK} pts & +1 sablier`;
    } else {
      openBtn.disabled = true;
      openBtn.textContent = `Vide · Prochain dans ${countdown}`;
      subcaption.textContent =
        state.hourglasses > 0
          ? `Utilise un sablier (−${CONFIG.HOURGLASS_MINUTES} min) ou + Libre pour ouvrir.`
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
