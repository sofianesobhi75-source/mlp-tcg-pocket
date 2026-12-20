/**
 * Gestionnaire d'état centralisé avec persistance automatique dans localStorage.
 * Publie chaque changement à ses abonnés pour garder l'UI synchronisée.
 */
import { CONFIG } from '../config.js';
import { settle, consume, useHourglass as advanceHourglass, refill } from '../engine/vitality.js';

function createDefaultState(defaultSetId) {
  return {
    version: CONFIG.STATE_VERSION,
    vitality: { charges: CONFIG.VITALITY_MAX, nextAt: null },
    hourglasses: CONFIG.START_HOURGLASSES,
    points: {},
    collection: {},
    stats: {
      packsOpened: 0,
      rainbowPacks: 0,
      packsBySet: {},
    },
    favorites: [],
    selectedSet: defaultSetId || null,
  };
}

function mergeState(raw, defaultSetId) {
  const base = createDefaultState(defaultSetId);
  if (!raw || typeof raw !== 'object') return base;

  const vitality = settle(
    {
      charges: raw.vitality?.charges ?? base.vitality.charges,
      nextAt: raw.vitality?.nextAt ?? null,
    },
    Date.now(),
  );

  return {
    version: CONFIG.STATE_VERSION,
    vitality,
    hourglasses: Number.isFinite(raw.hourglasses)
      ? Math.max(0, Math.floor(raw.hourglasses))
      : base.hourglasses,
    points: raw.points && typeof raw.points === 'object' ? { ...raw.points } : {},
    collection:
      raw.collection && typeof raw.collection === 'object' ? { ...raw.collection } : {},
    stats: {
      packsOpened: Number.isFinite(raw.stats?.packsOpened)
        ? Math.max(0, Math.floor(raw.stats.packsOpened))
        : 0,
      rainbowPacks: Number.isFinite(raw.stats?.rainbowPacks)
        ? Math.max(0, Math.floor(raw.stats.rainbowPacks))
        : 0,
      packsBySet:
        raw.stats?.packsBySet && typeof raw.stats.packsBySet === 'object'
          ? { ...raw.stats.packsBySet }
          : {},
    },
    favorites: Array.isArray(raw.favorites)
      ? raw.favorites.filter((id) => typeof id === 'string').slice(0, CONFIG.MAX_FAVORITES)
      : [],
    selectedSet: typeof raw.selectedSet === 'string' ? raw.selectedSet : defaultSetId,
  };
}

/**
 * Initialise le store à partir de la base d'extensions chargée.
 * @param {Array} sets
 */
export function createStore(sets) {
  const defaultSetId = sets[0]?.id || null;
  const listeners = new Set();

  const cardIndex = new Map();
  const setIndex = new Map();
  for (const set of sets) {
    setIndex.set(set.id, set);
    for (const card of set.cards) {
      cardIndex.set(card.id, card);
    }
  }

  function load() {
    try {
      const saved = window.localStorage.getItem(CONFIG.STORAGE_KEY);
      if (!saved) return createDefaultState(defaultSetId);
      const parsed = JSON.parse(saved);
      const merged = mergeState(parsed, defaultSetId);
      if (!setIndex.has(merged.selectedSet)) {
        merged.selectedSet = defaultSetId;
      }
      merged.favorites = merged.favorites.filter((id) => cardIndex.has(id));
      return merged;
    } catch {
      return createDefaultState(defaultSetId);
    }
  }

  let state = load();

  function save() {
    try {
      window.localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Stockage plein ou indisponible : l'application continue en mémoire.
    }
  }

  function emit(reason = 'update') {
    for (const listener of listeners) {
      listener(state, reason);
    }
  }

  // Persiste immédiatement si la recharge hors-ligne a modifié les charges.
  save();

  return {
    getState: () => state,
    getSets: () => sets,
    getSet: (setId) => setIndex.get(setId) || sets[0] || null,
    getSelectedSet: () => setIndex.get(state.selectedSet) || sets[0] || null,
    getCard: (cardId) => cardIndex.get(cardId) || null,
    getPoints: (setId) => Math.max(0, Math.floor(state.points[setId] || 0)),
    getQuantity: (cardId) => Math.max(0, Math.floor(state.collection[cardId] || 0)),
    isFavorite: (cardId) => state.favorites.includes(cardId),

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    /** Recalcule la vitalité et notifie uniquement si une charge a été gagnée. */
    tick(now = Date.now()) {
      const next = settle(state.vitality, now);
      if (next.charges !== state.vitality.charges || next.nextAt !== state.vitality.nextAt) {
        state = { ...state, vitality: next };
        save();
        emit('vitality');
      }
    },

    selectSet(setId) {
      if (!setIndex.has(setId) || state.selectedSet === setId) return;
      state = { ...state, selectedSet: setId };
      save();
      emit('set');
    },

    canOpenPack(now = Date.now()) {
      const settled = settle(state.vitality, now);
      return settled.charges > 0;
    },

    /**
     * Valide de manière atomique l'ouverture d'un booster :
     * consommation de la vitalité, ajout des cartes, calcul de isNew
     * (avant incrément), Points Booster, sablier et statistiques.
     */
    openPack(setId, pack, now = Date.now()) {
      const nextVitality = consume(state.vitality, now);
      if (!nextVitality) {
        return null;
      }

      const collection = { ...state.collection };
      const seenInPack = new Set();

      const annotatedCards = pack.cards.map((card) => {
        const previousQty = Math.floor(collection[card.id] || 0);
        const isNew = previousQty === 0 && !seenInPack.has(card.id);
        seenInPack.add(card.id);
        collection[card.id] = previousQty + 1;
        return { ...card, isNew };
      });

      const currentPoints = Math.floor(state.points[setId] || 0);
      const currentSetPacks = Math.floor(state.stats.packsBySet[setId] || 0);

      state = {
        ...state,
        vitality: nextVitality,
        hourglasses: state.hourglasses + CONFIG.HOURGLASS_PER_PACK,
        points: {
          ...state.points,
          [setId]: currentPoints + CONFIG.POINTS_PER_PACK,
        },
        collection,
        stats: {
          packsOpened: state.stats.packsOpened + 1,
          rainbowPacks: state.stats.rainbowPacks + (pack.isRainbow ? 1 : 0),
          packsBySet: {
            ...state.stats.packsBySet,
            [setId]: currentSetPacks + 1,
          },
        },
      };

      save();
      emit('pack');
      return {
        ...pack,
        cards: annotatedCards,
        pointsGained: CONFIG.POINTS_PER_PACK,
        hourglassGained: CONFIG.HOURGLASS_PER_PACK,
      };
    },

    /**
     * Échange des Points Booster contre une carte manquante de l'extension.
     * @returns {{ ok: boolean, reason?: string, card?: object }}
     */
    exchange(cardId) {
      const card = cardIndex.get(cardId);
      if (!card) return { ok: false, reason: 'missing-card' };
      if ((state.collection[cardId] || 0) > 0) return { ok: false, reason: 'already-owned' };

      const cost = CONFIG.EXCHANGE_COST[card.rarity] || 0;
      const available = Math.floor(state.points[card.setId] || 0);
      if (available < cost) return { ok: false, reason: 'not-enough-points' };

      state = {
        ...state,
        points: {
          ...state.points,
          [card.setId]: available - cost,
        },
        collection: {
          ...state.collection,
          [cardId]: 1,
        },
      };

      save();
      emit('exchange');
      return { ok: true, card };
    },

    /**
     * Épingle ou retire une carte de la vitrine (3 maximum).
     * @returns {{ ok: boolean, pinned: boolean, reason?: string }}
     */
    toggleFavorite(cardId) {
      if ((state.collection[cardId] || 0) <= 0) {
        return { ok: false, pinned: false, reason: 'not-owned' };
      }

      if (state.favorites.includes(cardId)) {
        state = {
          ...state,
          favorites: state.favorites.filter((id) => id !== cardId),
        };
        save();
        emit('favorites');
        return { ok: true, pinned: false };
      }

      if (state.favorites.length >= CONFIG.MAX_FAVORITES) {
        return { ok: false, pinned: false, reason: 'full' };
      }

      state = {
        ...state,
        favorites: [...state.favorites, cardId],
      };
      save();
      emit('favorites');
      return { ok: true, pinned: true };
    },

    /** Utilise un Sablier Booster pour réduire l'attente de 5 minutes. */
    spendHourglass(now = Date.now()) {
      const settled = settle(state.vitality, now);
      if (state.hourglasses <= 0 || settled.charges >= CONFIG.VITALITY_MAX) {
        return false;
      }
      state = {
        ...state,
        vitality: advanceHourglass(settled, now),
        hourglasses: state.hourglasses - 1,
      };
      save();
      emit('vitality');
      return true;
    },

    /** Recharge gratuitement la vitalité au maximum (mode solo / test). */
    freeRecharge() {
      state = {
        ...state,
        vitality: refill(),
      };
      save();
      emit('vitality');
    },

    /** Réinitialise entièrement la progression locale. */
    reset() {
      state = createDefaultState(defaultSetId);
      save();
      emit('reset');
    },
  };
}
