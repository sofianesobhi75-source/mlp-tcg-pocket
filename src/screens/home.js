/**
 * Écran 1 — Accueil façon HUD Pokémon TCG Pocket aux couleurs My Little Pony :
 * 1. Barre HUD flottante (avatar circulaire + niveau + barre XP, pilules sabliers / couronne / + libre)
 * 2. Grande vitrine centrale du booster actif sur socle néomorphique (carrousel 1–10)
 * 3. Jauge de vitalité horizontale 2 segments + bouton d'ouverture + 2 tuiles raccourcis
 */
import { CONFIG } from '../config.js';
import { getUniqueCards } from '../data/loader.js';
import { BRAND_BASE } from '../paths.js';
import { formatCountdown, msToNext, settle } from '../engine/vitality.js';
import { createBoosterElement } from '../ui/booster.js';
import { ICONS } from '../ui/icons.js';
import { openBoosterDetailSheet } from '../ui/modal.js';
import { showToast } from '../ui/toast.js';

/**
 * Monte l'écran Accueil dans container.
 */
export function renderHome(
  container,
  { frame, store, source, onOpenBooster, onOpenBoostersTab, onBrowseType },
) {
  container.innerHTML = '';

  const sets = store.getSets();
  const uniqueAllCards = getUniqueCards(sets);
  const root = document.createElement('section');
  root.className = 'home-screen';

  // --- BLOC 1 : BARRE HUD FLOTTANTE FAÇON POKÉMON TCG POCKET ---
  const topbar = document.createElement('header');
  topbar.className = 'hud-topbar';

  const player = document.createElement('div');
  player.className = 'hud-player';

  const avatarWrap = document.createElement('div');
  avatarWrap.className = 'hud-avatar-wrap';

  const iconImg = document.createElement('img');
  iconImg.className = 'hud-avatar';
  iconImg.src = `${BRAND_BASE}logo-app-icon.png`;
  iconImg.alt = '';
  iconImg.width = 44;
  iconImg.height = 44;
  iconImg.addEventListener('error', () => iconImg.remove(), { once: true });

  const levelBadge = document.createElement('span');
  levelBadge.className = 'hud-level-badge tabular';
  avatarWrap.append(iconImg, levelBadge);

  const playerMeta = document.createElement('div');
  playerMeta.className = 'hud-player-meta';
  const titleEl = document.createElement('h1');
  titleEl.className = 'hud-title';
  titleEl.textContent = 'MLP TCG Pocket';
  const xpTrack = document.createElement('div');
  xpTrack.className = 'hud-xp-track';
  xpTrack.setAttribute('aria-hidden', 'true');
  const xpFill = document.createElement('span');
  xpFill.className = 'hud-xp-fill';
  xpTrack.appendChild(xpFill);
  playerMeta.append(titleEl, xpTrack);
  player.append(avatarWrap, playerMeta);

  const currencies = document.createElement('div');
  currencies.className = 'hud-currencies';

  const hgBtn = document.createElement('button');
  hgBtn.type = 'button';
  hgBtn.className = 'hud-pill hud-pill--sky tabular';
  hgBtn.title = `Réduire l'attente de ${CONFIG.HOURGLASS_MINUTES} min`;
  hgBtn.addEventListener('click', () => {
    const ok = store.spendHourglass(Date.now());
    if (ok) {
      showToast(`Sablier utilisé (−${CONFIG.HOURGLASS_MINUTES} min).`);
      syncDynamic();
    }
  });

  const totalCapsule = document.createElement('span');
  totalCapsule.className = 'hud-pill hud-pill--gold tabular';
  totalCapsule.setAttribute(
    'title',
    source === 'demo' ? 'Mode démonstration local' : 'Base Kayou locale',
  );

  const rechargeBtn = document.createElement('button');
  rechargeBtn.type = 'button';
  rechargeBtn.className = 'hud-plus-btn';
  rechargeBtn.dataset.testid = 'free-recharge';
  rechargeBtn.textContent = '+';
  rechargeBtn.title = 'Recharge libre de la vitalité';
  rechargeBtn.setAttribute('aria-label', 'Recharge libre de la vitalité');
  rechargeBtn.addEventListener('click', () => {
    store.freeRecharge();
    showToast('Vitalité rechargée.');
    syncDynamic();
  });

  currencies.append(hgBtn, totalCapsule, rechargeBtn);
  topbar.append(player, currencies);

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

  const pedestal = document.createElement('div');
  pedestal.className = 'hero-pedestal';
  pedestal.setAttribute('aria-hidden', 'true');

  wrap.append(prevBtn, carousel, pedestal, nextBtn);

  const heroTitleBox = document.createElement('div');
  heroTitleBox.className = 'hero-title-box';
  const heroTitle = document.createElement('h2');
  const heroSub = document.createElement('p');
  heroTitleBox.append(heroTitle, heroSub);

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

  // --- BLOC 3 : JAUGE DE VITALITÉ SIGNATURE + CTA + 2 TUILES ---
  const ctaBlock = document.createElement('div');
  ctaBlock.className = 'home-cta-block';

  const staminaCapsule = document.createElement('div');
  staminaCapsule.className = 'stamina-capsule';
  staminaCapsule.dataset.testid = 'vitality';

  const staminaIcon = document.createElement('span');
  staminaIcon.className = 'stamina-icon';
  staminaIcon.setAttribute('aria-hidden', 'true');
  staminaIcon.innerHTML = ICONS.hourglass;

  const staminaTrack = document.createElement('div');
  staminaTrack.className = 'stamina-segments';
  const segFills = [];
  for (let i = 0; i < CONFIG.VITALITY_MAX; i++) {
    const seg = document.createElement('span');
    seg.className = 'stamina-seg';
    const fill = document.createElement('span');
    fill.className = 'stamina-seg-fill';
    seg.appendChild(fill);
    segFills.push(fill);
    staminaTrack.appendChild(seg);
  }

  const staminaMeta = document.createElement('div');
  staminaMeta.className = 'stamina-meta';
  const countEl = document.createElement('span');
  countEl.className = 'stamina-count tabular';
  const timerEl = document.createElement('span');
  timerEl.className = 'stamina-timer tabular';
  staminaMeta.append(countEl, timerEl);
  staminaCapsule.append(staminaIcon, staminaTrack, staminaMeta);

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

  const tilesRow = document.createElement('div');
  tilesRow.className = 'home-tiles';

  const detailBtn = document.createElement('button');
  detailBtn.type = 'button';
  detailBtn.className = 'home-tile';
  detailBtn.dataset.testid = 'booster-details';
  const detailIcon = document.createElement('span');
  detailIcon.className = 'home-tile-icon home-tile-icon--pink';
  detailIcon.innerHTML = ICONS.sparkle;
  const detailBody = document.createElement('div');
  detailBody.className = 'home-tile-body';
  const detailTitle = document.createElement('span');
  detailTitle.className = 'home-tile-title';
  detailTitle.textContent = 'Contenu & taux';
  const detailMeta = document.createElement('div');
  detailMeta.className = 'home-tile-progress';
  const detailBar = document.createElement('div');
  detailBar.className = 'home-tile-bar';
  const detailBarFill = document.createElement('span');
  detailBar.appendChild(detailBarFill);
  const heroCount = document.createElement('span');
  heroCount.className = 'home-tile-sub tabular';
  detailMeta.append(detailBar, heroCount);
  detailBody.append(detailTitle, detailMeta);
  detailBtn.append(detailIcon, detailBody);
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
  catalogBtn.className = 'home-tile';
  catalogBtn.dataset.testid = 'catalog-open';
  const catalogIcon = document.createElement('span');
  catalogIcon.className = 'home-tile-icon home-tile-icon--sky';
  catalogIcon.innerHTML = ICONS.layers;
  const catalogBody = document.createElement('div');
  catalogBody.className = 'home-tile-body';
  const catalogTitle = document.createElement('span');
  catalogTitle.className = 'home-tile-title';
  catalogTitle.textContent = 'Tous les boosters';
  const catalogSub = document.createElement('span');
  catalogSub.className = 'home-tile-pill tabular';
  catalogSub.textContent = `${sets.length} séries`;
  catalogBody.append(catalogTitle, catalogSub);
  catalogBtn.append(catalogIcon, catalogBody);
  catalogBtn.addEventListener('click', () => {
    if (onOpenBoostersTab) onOpenBoostersTab();
  });

  tilesRow.append(detailBtn, catalogBtn);
  ctaBlock.append(staminaCapsule, openBtn, subcaption, tilesRow);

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
    if (smooth) {
      carousel.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
    } else {
      const prevBehavior = carousel.style.scrollBehavior;
      carousel.style.scrollBehavior = 'auto';
      carousel.scrollLeft = Math.max(0, left);
      carousel.style.scrollBehavior = prevBehavior;
    }
    window.setTimeout(() => {
      ignoreScroll = false;
    }, smooth ? 360 : 80);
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
    detailBarFill.style.width = `${pct}%`;
    heroCount.textContent = `${ownedCount}/${total}`;
  }

  function syncDynamic() {
    const state = store.getState();
    const now = Date.now();
    const v = settle(state.vitality, now);
    const remainingMs = msToNext(v, now);
    const countdown = formatCountdown(remainingMs);
    const rechargePct =
      v.charges >= CONFIG.VITALITY_MAX
        ? 100
        : Math.max(0, Math.min(100, ((CONFIG.RECHARGE_MS - remainingMs) / CONFIG.RECHARGE_MS) * 100));

    const uniqueOwned = uniqueAllCards.filter((c) => store.getQuantity(c.id) > 0).length;
    const totalXp = uniqueOwned * 2 + state.stats.packsOpened;
    const level = 1 + Math.floor(totalXp / 10);
    const xpPct = (totalXp % 10) * 10;
    levelBadge.textContent = `Niv. ${level}`;
    xpFill.style.width = `${xpPct}%`;
    totalCapsule.innerHTML = `${ICONS.crown}<span>${uniqueOwned}/${uniqueAllCards.length}</span>`;

    segFills.forEach((fill, i) => {
      const seg = fill.parentElement;
      if (i < v.charges) {
        fill.style.width = '100%';
        seg.classList.add('is-full');
        seg.classList.remove('is-charging');
      } else if (i === v.charges) {
        fill.style.width = `${rechargePct.toFixed(1)}%`;
        seg.classList.remove('is-full');
        seg.classList.add('is-charging');
      } else {
        fill.style.width = '0%';
        seg.classList.remove('is-full', 'is-charging');
      }
    });

    countEl.textContent = `${v.charges}/${CONFIG.VITALITY_MAX}`;
    if (v.charges >= CONFIG.VITALITY_MAX) {
      timerEl.textContent = 'Prêt';
      timerEl.classList.add('is-full');
    } else {
      timerEl.textContent = countdown;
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
      openBtn.innerHTML = `${ICONS.sparkle}<span>Ouvrir ${selected?.code || 'un booster'}</span><span class="open-cta-cost tabular" aria-hidden="true">−1</span>`;
      subcaption.textContent = `5 cartes · +${CONFIG.POINTS_PER_PACK} pts & +1 sablier`;
    } else {
      openBtn.disabled = true;
      openBtn.innerHTML = `<span>Vide · Prochain dans ${countdown}</span>`;
      subcaption.textContent =
        state.hourglasses > 0
          ? `Utilise un sablier (−${CONFIG.HOURGLASS_MINUTES} min) ou + pour recharger.`
          : 'Utilise + en haut à droite pour recharger immédiatement.';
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
