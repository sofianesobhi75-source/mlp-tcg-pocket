/**
 * Point d'entrée principal de MLP TCG Pocket.
 * Charge les données (MLP-DB.json ou démo), initialise le store,
 * monte le shell à 3 onglets et lance le tick de vitalité toutes les secondes.
 */
import './styles/tokens.css';
import './styles/base.css';
import './styles/frame.css';
import './styles/nav.css';
import './styles/home.css';
import './styles/binder.css';
import './styles/profile.css';
import './styles/holo.css';
import './styles/ritual.css';

import { loadDB } from './data/loader.js';
import { createStore } from './state/store.js';
import { createShell } from './ui/shell.js';
import { renderHome } from './screens/home.js';
import { renderBinder } from './screens/binder.js';
import { renderProfile } from './screens/profile.js';
import { openRitual } from './ritual/ritual.js';

async function bootstrap() {
  const root = document.getElementById('app');
  if (!root) return;

  const { sets, source } = await loadDB();
  const store = createStore(sets);
  const shell = createShell(root);

  let activeScreen = null;
  let currentTab = 'home';
  const freshCardIds = new Set();

  function navigate(tabId) {
    if (activeScreen) {
      activeScreen.destroy();
      activeScreen = null;
    }
    currentTab = tabId;
    shell.setActiveTab(tabId);

    if (tabId === 'home') {
      activeScreen = renderHome(shell.screenArea, {
        store,
        source,
        onOpenBooster: (set) => {
          openRitual(shell.frame, {
            set,
            store,
            binderTabEl: shell.getTabElement('binder'),
            onClose: () => {
              if (activeScreen) activeScreen.updateTick();
            },
            onGoBinder: (newIds) => {
              freshCardIds.clear();
              for (const id of newIds) freshCardIds.add(id);
              navigate('binder');
            },
          });
        },
      });
    } else if (tabId === 'binder') {
      activeScreen = renderBinder(shell.screenArea, {
        frame: shell.frame,
        store,
        freshCardIds,
      });
    } else if (tabId === 'profile') {
      activeScreen = renderProfile(shell.screenArea, {
        frame: shell.frame,
        store,
      });
    }
  }

  shell.onNavigate(navigate);
  navigate(currentTab);

  // Tick global 1 s : recalcule les timestamps de vitalité et met à jour le compte à rebours
  window.setInterval(() => {
    store.tick(Date.now());
    if (activeScreen) {
      activeScreen.updateTick();
    }
  }, 1000);
}

bootstrap();
