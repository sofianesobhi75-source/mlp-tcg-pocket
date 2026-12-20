/**
 * Contrôleur d'inclinaison 3D holographique (souris, tactile et gyroscope).
 * Met à jour les variables CSS --mx, --my, --rx, --ry, --dist dans rAF.
 * Respecte prefers-reduced-motion et nettoie ses écouteurs via la fonction retournée.
 */

const REDUCED_MOTION = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/**
 * Attache l'effet holographique 3D à un élément .card-face.
 * @param {HTMLElement} el
 * @param {{ gyro?: boolean, maxTilt?: number }} [options]
 * @returns {() => void} Fonction de nettoyage à appeler au démontage.
 */
export function attachHolo(el, { gyro = false, maxTilt = 14 } = {}) {
  if (!el || REDUCED_MOTION()) {
    return () => {};
  }

  let rafId = 0;
  let pending = null;

  function applyVars(nx, ny) {
    // nx, ny normalisés entre 0 et 1
    const mx = clamp(nx * 100, 0, 100);
    const my = clamp(ny * 100, 0, 100);
    const ry = (nx - 0.5) * 2 * maxTilt;
    const rx = (0.5 - ny) * 2 * maxTilt;
    const dist = clamp(Math.hypot(nx - 0.5, ny - 0.5) * 2, 0, 1);

    el.style.setProperty('--mx', `${mx.toFixed(1)}%`);
    el.style.setProperty('--my', `${my.toFixed(1)}%`);
    el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
    el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    el.style.setProperty('--dist', dist.toFixed(3));
  }

  function schedule(nx, ny) {
    pending = [nx, ny];
    if (rafId) return;
    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      if (pending) {
        applyVars(pending[0], pending[1]);
        pending = null;
      }
    });
  }

  function handlePointerMove(event) {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    el.classList.add('is-tilting');
    const nx = (event.clientX - rect.left) / rect.width;
    const ny = (event.clientY - rect.top) / rect.height;
    schedule(nx, ny);
  }

  function handlePointerLeave() {
    el.classList.remove('is-tilting');
    schedule(0.5, 0.5);
  }

  function handleOrientation(event) {
    if (event.gamma === null || event.beta === null) return;
    const nx = clamp((event.gamma + 25) / 50, 0, 1);
    const ny = clamp((event.beta - 20) / 50, 0, 1);
    schedule(nx, ny);
  }

  el.addEventListener('pointermove', handlePointerMove);
  el.addEventListener('pointerleave', handlePointerLeave);
  el.addEventListener('pointercancel', handlePointerLeave);

  let gyroActive = false;
  if (gyro && typeof window.DeviceOrientationEvent !== 'undefined') {
    const needsPermission = typeof window.DeviceOrientationEvent.requestPermission === 'function';
    if (!needsPermission) {
      window.addEventListener('deviceorientation', handleOrientation);
      gyroActive = true;
    }
  }

  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    el.removeEventListener('pointermove', handlePointerMove);
    el.removeEventListener('pointerleave', handlePointerLeave);
    el.removeEventListener('pointercancel', handlePointerLeave);
    if (gyroActive) {
      window.removeEventListener('deviceorientation', handleOrientation);
    }
    el.classList.remove('is-tilting');
  };
}
