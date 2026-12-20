/**
 * Calcul pur de la jauge de vitalité des boosters et de ses minuteurs.
 * Les charges sont toujours recalculées à partir des timestamps pour rester
 * exactes après un rechargement de page ou une mise en veille.
 */
import { CONFIG } from '../config.js';

/**
 * Recalcule l'état de vitalité en fonction de l'horodatage courant.
 * @param {{ charges: number, nextAt: number | null }} vitality
 * @param {number} [now]
 * @returns {{ charges: number, nextAt: number | null }}
 */
export function settle(vitality, now = Date.now()) {
  let charges = Number.isFinite(vitality?.charges)
    ? Math.max(0, Math.min(CONFIG.VITALITY_MAX, Math.floor(vitality.charges)))
    : CONFIG.VITALITY_MAX;
  let nextAt =
    typeof vitality?.nextAt === 'number' && Number.isFinite(vitality.nextAt)
      ? vitality.nextAt
      : null;

  if (charges >= CONFIG.VITALITY_MAX) {
    return { charges: CONFIG.VITALITY_MAX, nextAt: null };
  }

  if (nextAt === null) {
    nextAt = now + CONFIG.RECHARGE_MS;
  }

  while (charges < CONFIG.VITALITY_MAX && now >= nextAt) {
    charges += 1;
    nextAt += CONFIG.RECHARGE_MS;
  }

  if (charges >= CONFIG.VITALITY_MAX) {
    return { charges: CONFIG.VITALITY_MAX, nextAt: null };
  }

  return { charges, nextAt };
}

/**
 * Consomme une charge de vitalité (ou renvoie null si aucune charge disponible).
 * @param {{ charges: number, nextAt: number | null }} vitality
 * @param {number} [now]
 * @returns {{ charges: number, nextAt: number | null } | null}
 */
export function consume(vitality, now = Date.now()) {
  const settled = settle(vitality, now);
  if (settled.charges <= 0) return null;

  const wasFull = settled.charges >= CONFIG.VITALITY_MAX;
  const charges = settled.charges - 1;
  const nextAt = wasFull ? now + CONFIG.RECHARGE_MS : settled.nextAt;

  return { charges, nextAt };
}

/**
 * Avance le compte à rebours courant de la durée d'un Sablier Booster.
 * @param {{ charges: number, nextAt: number | null }} vitality
 * @param {number} [now]
 * @returns {{ charges: number, nextAt: number | null }}
 */
export function useHourglass(vitality, now = Date.now()) {
  const settled = settle(vitality, now);
  if (settled.charges >= CONFIG.VITALITY_MAX || settled.nextAt === null) {
    return settled;
  }
  return settle({ charges: settled.charges, nextAt: settled.nextAt - CONFIG.HOURGLASS_MS }, now);
}

/**
 * Remplit immédiatement la jauge au maximum.
 * @returns {{ charges: number, nextAt: number | null }}
 */
export function refill() {
  return { charges: CONFIG.VITALITY_MAX, nextAt: null };
}

/**
 * Temps restant (en millisecondes) avant la prochaine charge.
 * @param {{ charges: number, nextAt: number | null }} vitality
 * @param {number} [now]
 * @returns {number}
 */
export function msToNext(vitality, now = Date.now()) {
  const settled = settle(vitality, now);
  if (settled.charges >= CONFIG.VITALITY_MAX || settled.nextAt === null) {
    return 0;
  }
  return Math.max(0, settled.nextAt - now);
}

/**
 * Formate une durée en mm:ss pour l'affichage en direct.
 * @param {number} ms
 * @returns {string}
 */
export function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
