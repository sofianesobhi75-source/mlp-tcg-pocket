/**
 * Étape 4 du rituel — Révélation physique carte par carte.
 * - Vraie pile cartonnée des cartes restantes (micro-rotations & remontée en direct)
 * - Retournement 3D dos -> face (dramatique + particules holo sur UR / LR / Arc-en-Ciel)
 * - Prise en main libre 2D/3D (X/Y) avec inclinaison foil dynamique
 * - Lancer selon la trajectoire du geste ou tap / bouton « Suivante »
 */
import { createCardBackElement, createCardElement } from '../ui/card.js';
import { attachHolo } from '../ui/holo.js';
import { ICONS, renderRarityIcon, renderTypeBadge } from '../ui/icons.js';
import { playCardSlide, playRarityReveal } from './sfx.js';

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

const UNDER_OFFSETS = [
  { y: 0, rot: 0, scale: 1, op: 1 },
  { y: 9, rot: -1.8, scale: 0.96, op: 0.9 },
  { y: 17, rot: 1.5, scale: 0.92, op: 0.72 },
  { y: 24, rot: -1.1, scale: 0.88, op: 0.5 },
];

/**
 * Monte la scène de révélation physique dans container.
 * @param {HTMLElement} container
 * @param {{ set: object, pack: { cards: Array, isRainbow?: boolean }, onDone: () => void }} ctx
 * @returns {() => void} cleanup
 */
export function mountReveal(container, { set, pack, onDone }) {
  container.innerHTML = '';

  const total = pack.cards.length;
  let index = 0;
  let activeCleanup = () => {};
  let flyTimer = 0;
  let advancing = false;

  const counter = document.createElement('div');
  counter.className = 'reveal-counter tabular';

  const stage = document.createElement('div');
  stage.className = 'reveal-stage';

  const caption = document.createElement('div');
  caption.className = 'reveal-card-caption';
  caption.setAttribute('aria-live', 'polite');

  const hint = document.createElement('p');
  hint.className = 'ritual-hint';
  hint.textContent = 'Glisse la carte hors de la pile ou touche pour la suivante.';

  const actions = document.createElement('div');
  actions.className = 'ritual-actions';
  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'btn btn-primary';
  actions.appendChild(nextBtn);

  container.append(counter, stage, caption, hint, actions);

  function renderCurrent() {
    activeCleanup();
    stage.innerHTML = '';
    advancing = false;

    const card = pack.cards[index];
    const isSSR = card.rarity === 'SSR';
    const isUR = card.rarity === 'UR';
    const isLR = card.rarity === 'LR' || Boolean(pack.isRainbow);
    const isHit = isUR || isLR;
    counter.textContent = `${index + 1} / ${total}`;
    nextBtn.textContent = index === total - 1 ? 'Voir le récapitulatif' : 'Suivante';
    stage.classList.toggle('is-landscape', Boolean(card.isLandscape));

    // Légende live (nom + type + rareté)
    caption.innerHTML = `
      <span class="reveal-caption-name">${card.name}</span>
      <span class="reveal-caption-meta">
        ${renderTypeBadge(card.type, { compact: true })}
        ${renderRarityIcon(card.rarity)}
      </span>
    `;

    // Vraie pile des cartes restantes sous la carte active (jusqu'à 3 dessous)
    const underCount = Math.min(3, total - 1 - index);
    const underNodes = [];
    for (let u = underCount; u >= 1; u--) {
      const nextCard = pack.cards[index + u];
      const off = UNDER_OFFSETS[u];
      const under = document.createElement('div');
      under.className = 'reveal-under-card';
      under.dataset.stackIdx = String(u);
      under.style.setProperty('--base-y', `${off.y}px`);
      under.style.setProperty('--base-rot', `${off.rot}deg`);
      under.style.setProperty('--base-scale', String(off.scale));
      under.style.setProperty('--base-op', String(off.op));
      under.style.setProperty('--drag-progress', '0');
      under.setAttribute('aria-hidden', 'true');
      under.appendChild(createCardBackElement(nextCard));
      stage.appendChild(under);
      underNodes.push(under);
    }

    // Carte active avec retournement 3D (dos -> face)
    const slot = document.createElement('div');
    slot.className = 'reveal-slot';
    if (isHit) slot.classList.add('is-hit-card');
    slot.dataset.testid = 'reveal-card';
    slot.dataset.rarity = card.rarity;

    const flipClass = isLR
      ? 'is-flipping-lr'
      : isUR
        ? 'is-flipping-ur'
        : isSSR
          ? 'is-flipping-ssr'
          : 'is-flipping';

    const flipper = document.createElement('div');
    flipper.className = `reveal-flipper ${flipClass}`;

    const frontWrap = document.createElement('div');
    frontWrap.className = 'reveal-face reveal-face--front';
    const face = createCardElement(card, { size: 'lg', setTotal: set.cards.length });
    frontWrap.appendChild(face);

    const backWrap = document.createElement('div');
    backWrap.className = 'reveal-face reveal-face--back';
    backWrap.appendChild(createCardBackElement(card));

    flipper.append(frontWrap, backWrap);
    slot.appendChild(flipper);

    if (card.isNew) {
      const stamp = document.createElement('div');
      stamp.className = 'new-stamp';
      stamp.classList.add(isHit ? 'is-delayed-hit' : 'is-delayed');
      stamp.dataset.testid = 'new-stamp';
      stamp.textContent = 'NOUVEAU';
      slot.appendChild(stamp);
    }

    // Mises en scène graduées : SSR (flash lilas), UR (onde + rayons), LR/Arc-en-Ciel (double onde + rayons + couronne)
    if (isSSR) {
      const wave = document.createElement('div');
      wave.className = 'reveal-shockwave reveal-shockwave--ssr';
      wave.setAttribute('aria-hidden', 'true');
      stage.appendChild(wave);
    }

    if (isHit) {
      const rays = document.createElement('div');
      rays.className = `reveal-rays ${isLR ? 'reveal-rays--lr' : 'reveal-rays--ur'}`;
      rays.setAttribute('aria-hidden', 'true');
      stage.appendChild(rays);

      const wave = document.createElement('div');
      wave.className = `reveal-shockwave ${isLR ? 'reveal-shockwave--lr' : 'reveal-shockwave--ur'}`;
      wave.setAttribute('aria-hidden', 'true');
      stage.appendChild(wave);

      if (isLR) {
        const wave2 = document.createElement('div');
        wave2.className = 'reveal-shockwave reveal-shockwave--lr reveal-shockwave--delay';
        wave2.setAttribute('aria-hidden', 'true');
        stage.appendChild(wave2);

        const crown = document.createElement('div');
        crown.className = 'reveal-crown-drop';
        crown.setAttribute('aria-hidden', 'true');
        crown.innerHTML = ICONS.crown;
        slot.appendChild(crown);
      }

      const aura = document.createElement('div');
      aura.className = 'reveal-hit-aura';
      aura.dataset.rarity = pack.isRainbow ? 'rainbow' : card.rarity;
      aura.setAttribute('aria-hidden', 'true');
      stage.appendChild(aura);

      const particleCount = isLR ? 18 : 14;
      for (let p = 0; p < particleCount; p++) {
        const angle = (p / particleCount) * Math.PI * 2;
        const radius = isLR ? 128 + (p % 3) * 18 : 112 + (p % 2) * 20;
        const bx = Math.round(Math.cos(angle) * radius);
        const by = Math.round(Math.sin(angle) * radius);
        const particle = document.createElement('span');
        particle.className = 'reveal-particle';
        particle.style.setProperty('--bx', `${bx}px`);
        particle.style.setProperty('--by', `${by}px`);
        particle.setAttribute('aria-hidden', 'true');
        stage.appendChild(particle);
      }
    }

    stage.appendChild(slot);
    playRarityReveal(card.rarity, Boolean(pack.isRainbow));

    const cleanupHolo = attachHolo(face, { maxTilt: 14 });

    // Prise en main libre 2D/3D + lancer avec trajectoire réelle
    let dragging = false;
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let lastDx = 0;
    let lastDy = 0;

    function updateUnderProgress(amount) {
      const p = clamp(amount, 0, 1).toFixed(3);
      for (const node of underNodes) {
        node.style.setProperty('--drag-progress', p);
      }
    }

    function advance(flyX = 0, flyY = -420, flyRot = -12) {
      if (advancing) return;
      advancing = true;
      cleanupHolo();
      playCardSlide();
      updateUnderProgress(1);
      slot.classList.remove('is-dragging', 'is-springing');
      slot.style.transform = '';
      slot.style.setProperty('--fly-x', `${flyX}px`);
      slot.style.setProperty('--fly-y', `${flyY}px`);
      slot.style.setProperty('--fly-rot', `${flyRot}deg`);
      slot.classList.add('is-flying');

      flyTimer = window.setTimeout(() => {
        if (index >= total - 1) {
          onDone();
        } else {
          index += 1;
          renderCurrent();
        }
      }, 280);
    }

    const onPointerDown = (event) => {
      if (advancing) return;
      dragging = true;
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      startTime = performance.now();
      lastDx = 0;
      lastDy = 0;
      slot.classList.remove('is-springing');
      slot.classList.add('is-dragging');
      slot.setPointerCapture(pointerId);
    };

    const onPointerMove = (event) => {
      if (!dragging || event.pointerId !== pointerId) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      lastDx = dx;
      lastDy = dy;

      const rotZ = clamp(dx * 0.06, -16, 16);
      const rotX = clamp(-dy * 0.05, -14, 14);
      slot.style.transform = `translate3d(${dx}px, ${dy}px, 28px) rotateZ(${rotZ.toFixed(1)}deg) rotateX(${rotX.toFixed(1)}deg)`;

      // Remonte la pile dessous selon la distance tirée
      const dist = Math.hypot(dx, dy);
      updateUnderProgress(dist / 130);

      // Continue de piloter la brillance holo pendant le geste
      const mx = clamp(50 + dx * 0.25, 0, 100);
      const my = clamp(50 + dy * 0.25, 0, 100);
      face.style.setProperty('--mx', `${mx.toFixed(1)}%`);
      face.style.setProperty('--my', `${my.toFixed(1)}%`);
      face.style.setProperty('--dist', clamp(dist / 120, 0, 1).toFixed(3));
    };

    const onPointerUp = (event) => {
      if (!dragging || event.pointerId !== pointerId) return;
      dragging = false;
      slot.classList.remove('is-dragging');
      if (slot.hasPointerCapture(pointerId)) {
        slot.releasePointerCapture(pointerId);
      }

      const dt = Math.max(16, performance.now() - startTime);
      const dist = Math.hypot(lastDx, lastDy);
      const velocity = dist / dt; // px/ms

      const isTap = dist < 10;
      const isFling = lastDy < -75 || Math.abs(lastDx) > 110 || velocity > 0.45;

      if (isTap) {
        advance(0, -430, -10);
      } else if (isFling) {
        const dirX = Math.abs(lastDx) > 25 ? Math.sign(lastDx) : 0;
        const flyX = dirX !== 0 ? lastDx * 3.1 : lastDx * 1.4;
        const flyY = lastDy < -20 ? lastDy * 2.6 - 180 : -360;
        const flyRot = clamp(lastDx * 0.14 || -12, -28, 28);
        advance(flyX, flyY, flyRot);
      } else {
        // Rebond ressort réaliste sur la pile
        slot.classList.add('is-springing');
        slot.style.transform = '';
        updateUnderProgress(0);
      }
    };

    slot.addEventListener('pointerdown', onPointerDown);
    slot.addEventListener('pointermove', onPointerMove);
    slot.addEventListener('pointerup', onPointerUp);
    slot.addEventListener('pointercancel', onPointerUp);

    nextBtn.onclick = () => advance(0, -430, -10);

    activeCleanup = () => {
      cleanupHolo();
      slot.removeEventListener('pointerdown', onPointerDown);
      slot.removeEventListener('pointermove', onPointerMove);
      slot.removeEventListener('pointerup', onPointerUp);
      slot.removeEventListener('pointercancel', onPointerUp);
    };
  }

  renderCurrent();

  return () => {
    if (flyTimer) window.clearTimeout(flyTimer);
    activeCleanup();
  };
}
