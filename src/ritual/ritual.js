/**
 * Orchestrateur du rituel d'ouverture plein écran (machine à états en 5 étapes).
 * Le bouton « Fermer » n'est affiché qu'à l'étape 1 (roue) : une fois le paquet
 * découpé, le tirage est déjà sauvegardé et irréversible.
 */
import { drawPack } from '../engine/draw.js';
import { ICONS } from '../ui/icons.js';
import { showToast } from '../ui/toast.js';
import { isSoundEnabled, toggleSound } from './sfx.js';
import { mountWheel } from './wheel.js';
import { mountTear } from './tear.js';
import { mountEdge } from './edge.js';
import { mountReveal } from './reveal.js';
import { mountSummary } from './summary.js';

const STEP_LABELS = {
  wheel: '1/5 Choisis ton booster',
  tear: '2/5 Découpe le sachet',
  edge: '3/5 Regarde la tranche',
  reveal: '4/5 Révèle les cartes',
  summary: '5/5 Récapitulatif',
};

/**
 * Lance le rituel plein écran dans frame.
 */
export function openRitual(frame, { set, store, binderTabEl, onClose, onGoBinder }) {
  const overlay = document.createElement('div');
  overlay.className = 'ritual-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Ouverture de booster');

  const header = document.createElement('div');
  header.className = 'ritual-header';

  const stepLabel = document.createElement('div');
  stepLabel.className = 'ritual-step-label';

  const headerControls = document.createElement('div');
  headerControls.className = 'ritual-header-controls';

  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.className = 'icon-btn ritual-close';
  muteBtn.dataset.testid = 'mute-toggle';
  const syncMuteBtn = () => {
    const enabled = isSoundEnabled();
    muteBtn.innerHTML = enabled ? ICONS.volumeOn : ICONS.volumeOff;
    muteBtn.setAttribute('aria-pressed', enabled ? 'false' : 'true');
    muteBtn.setAttribute('aria-label', enabled ? 'Couper le son' : 'Activer le son');
  };
  syncMuteBtn();
  muteBtn.addEventListener('click', () => {
    toggleSound();
    syncMuteBtn();
  });

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'icon-btn ritual-close';
  closeBtn.setAttribute('aria-label', 'Fermer');
  closeBtn.innerHTML = ICONS.close;

  headerControls.append(muteBtn, closeBtn);
  header.append(stepLabel, headerControls);

  const body = document.createElement('div');
  body.className = 'ritual-body';

  overlay.append(header, body);
  frame.appendChild(overlay);

  let cleanupStep = () => {};
  let currentStep = 'wheel';
  let chosenSide = 'front';
  let openedPack = null;

  function destroy() {
    cleanupStep();
    document.removeEventListener('keydown', onEscape);
    overlay.remove();
  }

  function onEscape(event) {
    if (event.key === 'Escape' && currentStep === 'wheel') {
      event.preventDefault();
      destroy();
      onClose();
    }
  }

  closeBtn.addEventListener('click', () => {
    if (currentStep !== 'wheel') return;
    destroy();
    onClose();
  });
  document.addEventListener('keydown', onEscape);

  function goTo(step) {
    cleanupStep();
    currentStep = step;
    stepLabel.textContent = STEP_LABELS[step] || '';
    closeBtn.style.visibility = step === 'wheel' ? 'visible' : 'hidden';
    closeBtn.disabled = step !== 'wheel';

    if (step === 'wheel') {
      cleanupStep = mountWheel(body, {
        set,
        onSelect: ({ side }) => {
          chosenSide = side;
          goTo('tear');
        },
      });
    } else if (step === 'tear') {
      cleanupStep = mountTear(body, {
        set,
        side: chosenSide,
        onTearComplete: () => {
          const rawPack = drawPack(set);
          const committed = store.openPack(set.id, rawPack, Date.now());
          if (!committed) {
            showToast('Aucun booster disponible pour le moment.');
            destroy();
            onClose();
            return;
          }
          openedPack = committed;
          goTo('edge');
        },
      });
    } else if (step === 'edge') {
      cleanupStep = mountEdge(body, {
        pack: openedPack,
        onNext: () => goTo('reveal'),
      });
    } else if (step === 'reveal') {
      cleanupStep = mountReveal(body, {
        set,
        pack: openedPack,
        onDone: () => goTo('summary'),
      });
    } else if (step === 'summary') {
      cleanupStep = mountSummary(body, {
        set,
        pack: openedPack,
        canOpenAnother: store.canOpenPack(Date.now()),
        binderTabEl,
        onGoBinder: (newCardIds) => {
          destroy();
          onGoBinder(newCardIds);
        },
        onOpenAnother: () => {
          openedPack = null;
          chosenSide = 'front';
          goTo('wheel');
        },
      });
    }
  }

  goTo('wheel');
}
