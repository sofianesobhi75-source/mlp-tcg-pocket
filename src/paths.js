/**
 * Chemins des ressources statiques compatibles avec Vite et GitHub Pages.
 * Séparé de config.js pour que les scripts Node (simulation) importent
 * les constantes sans dépendre de import.meta.env.
 */
const base = (import.meta.env && import.meta.env.BASE_URL) || './';
const normalizedBase = base.endsWith('/') ? base : `${base}/`;

export const DB_URL = `${normalizedBase}data/MLP-DB.json`;
export const CARDS_BASE = `${normalizedBase}cards/`;
export const PACKS_BASE = `${normalizedBase}packs/`;
export const BRAND_BASE = `${normalizedBase}brand/`;
export const CARD_BACK_URL = `${CARDS_BASE}back_main.webp`;
export const CARD_BACK_SCENE_URL = `${CARDS_BASE}back_scene.webp`;
