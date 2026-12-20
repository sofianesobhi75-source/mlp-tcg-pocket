/**
 * Étape 4 du rituel — Révélation carte par carte.
 * Glisser la carte vers le haut (ou utiliser le bouton Suivante) pour dévoiler
 * les 5 cartes dans l'ordre, avec holo actif et tampon NOUVEAU animé.
 */
import { createCardElement } from '../ui/card.js';
import { attachHolo } from '../ui/holo.js';

/**
 * Monte la scène de révélation dans container.
 * @param {HTMLElement} container
 * @param {{ set: object, pack: { cards: Array }, onDone: () => void }} ctx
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

  const hint = document.createElement('p');
  hint.className = 'ritual-hint';
  hint.textContent = 'Glisse la carte vers le haut ou touche pour continuer.';

  const actions = document.createElement('div');
  actions.className = 'ritual-actions';
  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'btn btn-primary';
  actions.appendChild(nextBtn);

  container.append(counter, stage, hint, actions);

  function renderCurrent() {
    activeCleanup();
    stage.innerHTML = '';
    advancing = false;

    const card = pack.cards[index];
    counter.textContent = `${index + 1} / ${total}`;
    nextBtn.textContent = index === total - 1 ? 'Voir le récapitulatif' : 'Suivante';
    stage.classList.toggle('is-landscape', Boolean(card.isLandscape));

    // Aperçu discret de la carte suivante derrière
    if (index < total - 1) {
      const nextCard = pack.cards[index + 1];
      const under = document.createElement('div');
      under.className = 'reveal-slot';
      under.style.transform = 'scale(0.94) translateY(10px)';
      under.style.opacity = '0.45';
      under.setAttribute('aria-hidden', 'true');
      under.appendChild(
        createCardElement(nextCard, {
          size: nextCard.isLandscape ? 'md' : 'lg',
          setTotal: set.cards.length,
        }),
      );
      stage.appendChild(under);
    }

    const slot = document.createElement('div');
    slot.className = 'reveal-slot';
    if (card.rarity === 'UR' || card.rarity === 'LR') {
      slot.classList.add('is-rare-enter');
    }
    slot.dataset.testid = 'reveal-card';
    slot.dataset.rarity = card.rarity;

    const face = createCardElement(card, { size: 'lg', setTotal: set.cards.length });
    slot.appendChild(face);

    if (card.isNew) {
      const stamp = document.createElement('div');
      stamp.className = 'new-stamp';
      stamp.dataset.testid = 'new-stamp';
      stamp.textContent = 'NOUVEAU';
      slot.appendChild(stamp);
    }

    stage.appendChild(slot);

    const cleanupHolo = attachHolo(face, { maxTilt: 14 });

    // Glissement vertical vers le haut
    let dragging = false;
    let pointerId = null;
    let startY = 0;
    let startTime = 0;
    let lastDy = 0;

    function advance() {
      if (advancing) return;
      advancing = true;
      cleanupHolo();
      slot.classList.remove('is-dragging');
      slot.style.transform = '';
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
      startY = event.clientY;
      startTime = performance.now();
      lastDy = 0;
      slot.classList.add('is-dragging');
      slot.setPointerCapture(pointerId);
    };

    const onPointerMove = (event) => {
      if (!dragging || event.pointerId !== pointerId) return;
      const dy = event.clientY - startY;
      lastDy = dy;
      if (dy < 0) {
        const rot = Math.max(-10, dy * 0.04);
        slot.style.transform = `translateY(${dy}px) rotate(${rot}deg)`;
      }
    };

    const onPointerUp = (event) => {
      if (!dragging || event.pointerId !== pointerId) return;
      dragging = false;
      slot.classList.remove('is-dragging');
      if (slot.hasPointerCapture(pointerId)) {
        slot.releasePointerCapture(pointerId);
      }
      const dt = Math.max(16, performance.now() - startTime);
      const velocity = -lastDy / dt; // px/ms vers le haut

      if (lastDy < -80 || velocity > 0.5 || Math.abs(lastDy) < 10) {
        advance();
      } else {
        slot.style.transform = '';
      }
    };

    slot.addEventListener('pointerdown', onPointerDown);
    slot.addEventListener('pointermove', onPointerMove);
    slot.addEventListener('pointerup', onPointerUp);
    slot.addEventListener('pointercancel', onPointerUp);

    nextBtn.onclick = advance;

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
