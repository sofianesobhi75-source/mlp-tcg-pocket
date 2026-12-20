/**
 * Cadre applicatif, barre de navigation inférieure flottante à 4 onglets et routage.
 */
import { ICONS } from './icons.js';
import { mountToastLayer } from './toast.js';

const TABS = [
  { id: 'home', label: 'Accueil', icon: ICONS.home, testId: 'nav-home' },
  { id: 'boosters', label: 'Boosters', icon: ICONS.layers, testId: 'nav-boosters' },
  { id: 'binder', label: 'Mes cartes', icon: ICONS.binder, testId: 'nav-binder' },
  { id: 'profile', label: 'Profil', icon: ICONS.profile, testId: 'nav-profile' },
];

/**
 * Construit le squelette principal de l'application dans #app.
 * @param {HTMLElement} root
 */
export function createShell(root) {
  root.innerHTML = '';

  const backdrop = document.createElement('div');
  backdrop.className = 'app-backdrop';

  const frame = document.createElement('div');
  frame.className = 'device-frame';

  const screenArea = document.createElement('main');
  screenArea.className = 'screen-area';
  screenArea.id = 'main-content';

  const nav = document.createElement('nav');
  nav.className = 'bottom-nav';
  nav.setAttribute('aria-label', 'Navigation principale');
  nav.setAttribute('role', 'tablist');

  const tabButtons = new Map();
  let onNavigateHandler = () => {};

  for (const tab of TABS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nav-tab';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', 'false');
    btn.dataset.testid = tab.testId;
    btn.innerHTML = `${tab.icon}<span>${tab.label}</span>`;
    btn.addEventListener('click', () => onNavigateHandler(tab.id));
    tabButtons.set(tab.id, btn);
    nav.appendChild(btn);
  }

  frame.append(screenArea, nav);
  mountToastLayer(frame);
  backdrop.appendChild(frame);
  root.appendChild(backdrop);

  return {
    frame,
    screenArea,
    nav,
    getTabElement: (tabId) => tabButtons.get(tabId) || null,
    onNavigate(fn) {
      onNavigateHandler = fn;
    },
    setActiveTab(tabId) {
      for (const [id, btn] of tabButtons.entries()) {
        btn.setAttribute('aria-selected', id === tabId ? 'true' : 'false');
      }
      screenArea.scrollTop = 0;
    },
  };
}
