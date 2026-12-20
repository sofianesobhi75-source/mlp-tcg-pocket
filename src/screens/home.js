/**
 * Écran 1 — Accueil (vitalité boosters, sabliers, sélecteur d'extension
 * et lancement du rituel d'ouverture plein écran).
 */
import { CONFIG } from '../config.js';
import { formatCountdown, msToNext, settle } from '../engine/vitality.js';
import { createBoosterElement } from '../ui/booster.js';
import { ICONS } from '../ui/icons.js';
import { showToast } from '../ui/toast.js';

/**
 * Monte l'écran Accueil dans container.
 * @returns {{ updateTick: () => void, destroy: () => void }}
 */
export function renderHome(container, { store, source, onOpenBooster }) {
  container.innerHTML = '';

  const root = document.createElement('section');
  root.className = 'home-screen';

  const topbar = document.createElement('header');
  topbar.className = 'home-topbar';

  const brandRow = document.createElement('div');
  brandRow.className = 'home-brand-row';
  brandRow.innerHTML = `
    <h1 class="app-title">MLP TCG Pocket</h1>
    <span class="source-tag">${source === 'demo' ? 'Mode démo' : 'Base locale'}</span>
  `;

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

  vitalityRow.append(gauge, hgBtn);

  const topActions = document.createElement('div');
  topActions.className = 'topbar-actions';

  const hgHint = document.createElement('span');
  hgHint.className = 'hourglass-hint';
  hgHint.textContent = `Sablier : −${CONFIG.HOURGLASS_MINUTES} min d’attente`;

  const rechargeBtn = document.createElement('button');
  rechargeBtn.type = 'button';
  rechargeBtn.className = 'btn-quiet';
  rechargeBtn.dataset.testid = 'free-recharge';
  rechargeBtn.textContent = '+ Recharge libre';
  rechargeBtn.addEventListener('click', () => {
    store.freeRecharge();
    showToast('Vitalité rechargée.');
    syncDynamic();
  });

  topActions.append(hgHint, rechargeBtn);
  topbar.append(brandRow, vitalityRow, topActions);

  // Sélecteur d'extensions
  const setStrip = document.createElement('div');
  setStrip.className = 'set-strip';
  setStrip.dataset.testid = 'set-select';
  setStrip.setAttribute('role', 'group');
  setStrip.setAttribute('aria-label', 'Choisir une extension');

  const sets = store.getSets();
  const setButtons = new Map();
  for (const set of sets) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'set-pill';
    btn.dataset.setId = set.id;
    btn.innerHTML = `<span>${set.name}</span><span class="set-pill-pts tabular"></span>`;
    btn.addEventListener('click', () => {
      store.selectSet(set.id);
      syncSetSelection();
    });
    setButtons.set(set.id, btn);
    setStrip.appendChild(btn);
  }

  // Zone héroïque : éventail de 3 boosters + CTA
  const stage = document.createElement('div');
  stage.className = 'home-stage';

  const fan = document.createElement('div');
  fan.className = 'pack-fan';
  fan.setAttribute('aria-hidden', 'true');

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
  stage.append(fan, ctaBlock);

  root.append(topbar, setStrip, stage);
  container.appendChild(root);

  let renderedSetId = null;

  function renderFan(set) {
    if (renderedSetId === set.id) return;
    renderedSetId = set.id;
    fan.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const wrap = document.createElement('div');
      wrap.className = 'pack-fan-item';
      wrap.appendChild(createBoosterElement(set, { side: 'front' }));
      fan.appendChild(wrap);
    }
  }

  function syncSetSelection() {
    const selected = store.getSelectedSet();
    for (const set of sets) {
      const btn = setButtons.get(set.id);
      btn.setAttribute('aria-pressed', set.id === selected.id ? 'true' : 'false');
      btn.querySelector('.set-pill-pts').textContent = `${store.getPoints(set.id)} pts`;
    }
    renderFan(selected);
    const ownedCount = selected.cards.filter((c) => store.getQuantity(c.id) > 0).length;
    subcaption.textContent = `${selected.name} · ${ownedCount} / ${selected.cards.length} cartes · +${CONFIG.POINTS_PER_PACK} pts par booster`;
  }

  function syncDynamic() {
    const state = store.getState();
    const now = Date.now();
    const v = settle(state.vitality, now);
    const remainingMs = msToNext(v, now);
    const countdown = formatCountdown(remainingMs);

    slotNodes.forEach((slot, i) => {
      slot.classList.toggle('is-full', i < v.charges);
    });

    countEl.textContent = `${v.charges} / ${CONFIG.VITALITY_MAX} boosters`;
    if (v.charges >= CONFIG.VITALITY_MAX) {
      timerEl.textContent = 'Prêt';
      timerEl.classList.add('is-full');
    } else {
      timerEl.textContent = `Recharge dans ${countdown}`;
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

    if (v.charges > 0) {
      openBtn.disabled = false;
      openBtn.textContent = 'Ouvrir un booster';
    } else {
      openBtn.disabled = true;
      openBtn.textContent = `Prochain booster dans ${countdown}`;
    }
  }

  syncSetSelection();
  syncDynamic();

  const unsubscribe = store.subscribe(() => {
    syncSetSelection();
    syncDynamic();
  });

  return {
    updateTick: syncDynamic,
    destroy: unsubscribe,
  };
}
