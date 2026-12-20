/**
 * Étape 5 du rituel — Récapitulatif & Points Booster.
 * - Distribution en éventail animée des 5 cartes avec léger carillon ascendant
 * - Reflets holographiques interactifs sur chacune des 5 cartes
 * - Pluie festive douce si le booster contient une UR, LR ou Arc-en-Ciel
 * - Animation FLIP vers l'icône de l'onglet « Mes cartes ».
 */
import { createCardElement } from '../ui/card.js';
import { attachHolo } from '../ui/holo.js';
import { playSummaryCard } from './sfx.js';

const REDUCED_MOTION = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function flyCardsToBinder(cardNodes, targetEl, onComplete) {
  if (!targetEl || REDUCED_MOTION() || cardNodes.length === 0) {
    onComplete();
    return;
  }

  const targetRect = targetEl.getBoundingClientRect();
  const targetCx = targetRect.left + targetRect.width / 2;
  const targetCy = targetRect.top + targetRect.height / 2;

  const clones = [];
  cardNodes.forEach((node, idx) => {
    const rect = node.getBoundingClientRect();
    const clone = node.cloneNode(true);
    clone.classList.add('fly-clone');
    clone.style.left = `${rect.left}px`;
    clone.style.top = `${rect.top}px`;
    clone.style.width = `${rect.width}px`;
    clone.style.height = `${rect.height}px`;
    clone.style.margin = '0';
    clone.style.transform = 'translate3d(0,0,0) scale(1)';
    clone.style.opacity = '1';
    document.body.appendChild(clone);
    clones.push(clone);

    const dx = targetCx - (rect.left + rect.width / 2);
    const dy = targetCy - (rect.top + rect.height / 2);

    window.setTimeout(() => {
      window.requestAnimationFrame(() => {
        clone.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(0.18)`;
        clone.style.opacity = '0.2';
      });
    }, idx * 60);
  });

  window.setTimeout(() => {
    clones.forEach((c) => c.remove());
    onComplete();
  }, 420 + cardNodes.length * 60 + 40);
}

/**
 * Monte l'écran récapitulatif final.
 */
export function mountSummary(
  container,
  { set, pack, canOpenAnother, binderTabEl, onGoBinder, onOpenAnother },
) {
  container.innerHTML = '';

  const panel = document.createElement('div');
  panel.className = 'summary-panel';
  panel.dataset.testid = 'summary';

  const hasBigHit =
    Boolean(pack.isRainbow) || pack.cards.some((c) => c.rarity === 'UR' || c.rarity === 'LR');

  // Pluie festive légère pour les gros tirages (transform/opacity uniquement)
  if (hasBigHit) {
    const confettiWrap = document.createElement('div');
    confettiWrap.className = 'summary-confetti';
    confettiWrap.setAttribute('aria-hidden', 'true');
    const palette = ['#ffe285', '#ff7ec4', '#5dd3ac', '#5fd4ff', '#c99eff'];
    for (let i = 0; i < 16; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.setProperty('--cx', `${(i * 6.4 + 2).toFixed(1)}%`);
      piece.style.setProperty('--cd', `${((i % 5) * 0.28).toFixed(2)}s`);
      piece.style.setProperty('--cr', `${(i % 2 === 0 ? 1 : -1) * (160 + i * 18)}deg`);
      piece.style.setProperty('--cc', palette[i % palette.length]);
      confettiWrap.appendChild(piece);
    }
    panel.appendChild(confettiWrap);
  }

  const grid = document.createElement('div');
  grid.className = 'summary-grid';

  const cardNodes = [];
  const holoCleanups = [];
  const chimeTimers = [];

  pack.cards.forEach((card, idx) => {
    const item = document.createElement('div');
    item.className = 'summary-card summary-card--dealt';
    item.style.setProperty('--deal-delay', `${idx * 75}ms`);
    item.style.setProperty('--deal-rot', `${(idx - 2) * 3.5}deg`);

    const face = createCardElement(card, { size: 'md', setTotal: set.cards.length });
    item.appendChild(face);
    if (card.isNew) {
      const badge = document.createElement('span');
      badge.className = 'summary-new';
      badge.textContent = 'NOUVEAU';
      item.appendChild(badge);
    }
    grid.appendChild(item);
    cardNodes.push(item);
    holoCleanups.push(attachHolo(face, { maxTilt: 11 }));

    const t = window.setTimeout(() => playSummaryCard(idx), idx * 75);
    chimeTimers.push(t);
  });

  const rewards = document.createElement('div');
  rewards.className = 'summary-rewards';

  const ptsPill = document.createElement('div');
  ptsPill.className = 'reward-pill reward-pill--pts tabular';
  ptsPill.textContent = `+0 Points Booster · ${set.name}`;

  const hgPill = document.createElement('div');
  hgPill.className = 'reward-pill reward-pill--hg tabular';
  hgPill.textContent = `+${pack.hourglassGained} sablier`;

  rewards.append(ptsPill, hgPill);

  const actions = document.createElement('div');
  actions.className = 'summary-actions';

  const doneBtn = document.createElement('button');
  doneBtn.type = 'button';
  doneBtn.className = 'btn btn-primary';
  doneBtn.dataset.testid = 'summary-done';
  doneBtn.textContent = 'Ranger dans le classeur';

  actions.appendChild(doneBtn);

  if (canOpenAnother) {
    const againBtn = document.createElement('button');
    againBtn.type = 'button';
    againBtn.className = 'btn btn-ghost';
    againBtn.textContent = 'Ouvrir un autre';
    againBtn.addEventListener('click', onOpenAnother);
    actions.appendChild(againBtn);
  }

  panel.append(grid, rewards, actions);
  container.appendChild(panel);

  // Compteur animé des Points Booster (+0 -> +5)
  let currentPts = 0;
  const targetPts = pack.pointsGained || 5;
  const ptsTimer = window.setInterval(() => {
    currentPts += 1;
    ptsPill.textContent = `+${currentPts} Points Booster · ${set.name}`;
    if (currentPts >= targetPts) {
      window.clearInterval(ptsTimer);
    }
  }, 90);

  let exiting = false;
  doneBtn.addEventListener('click', () => {
    if (exiting) return;
    exiting = true;
    doneBtn.disabled = true;
    holoCleanups.forEach((fn) => fn());
    flyCardsToBinder(cardNodes, binderTabEl, () => {
      onGoBinder(pack.cards.filter((c) => c.isNew).map((c) => c.id));
    });
  });

  return () => {
    window.clearInterval(ptsTimer);
    chimeTimers.forEach((t) => window.clearTimeout(t));
    holoCleanups.forEach((fn) => fn());
  };
}
