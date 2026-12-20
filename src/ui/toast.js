/**
 * Système de notifications toast légères (aria-live="polite").
 */

let layer = null;

export function mountToastLayer(parent) {
  layer = document.createElement('div');
  layer.className = 'toast-layer';
  layer.setAttribute('aria-live', 'polite');
  layer.setAttribute('aria-atomic', 'false');
  parent.appendChild(layer);
}

/**
 * Affiche un message temporaire en bas de l'écran.
 * @param {string} message
 * @param {number} [duration]
 */
export function showToast(message, duration = 2400) {
  if (!layer) return;
  const item = document.createElement('div');
  item.className = 'toast';
  item.textContent = message;
  layer.appendChild(item);

  window.setTimeout(() => {
    item.classList.add('is-out');
    window.setTimeout(() => item.remove(), 220);
  }, duration);
}
