import { detectDefaultPreset } from './GraphicsSettings.js';

const STORAGE_KEY = 'runewing_save_v1';
const SAVE_VERSION = 1;

export class SaveManager {
  constructor() {
    this.storageAvailable = this._checkStorage();
  }

  _checkStorage() {
    try {
      const testKey = '__runewing_test__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }

  createDefaultState(presetOverride = null) {
    const preset = presetOverride || detectDefaultPreset();
    return {
      version: SAVE_VERSION,
      hasStarted: false,
      difficulty: 'normal',
      settings: {
        graphicsPreset: preset,
        volume: 0.7,
        screenShake: true,
        showFps: false,
        forceTouchControls: false
      },
      // Phase 2 starter runes & alchemy pouch
      player: {
        unlockedWands: ['embertwig'],
        equippedWand: 'embertwig',
        wandLevels: { embertwig: 1 },
        essence: 0,
        unlockedRunes: ['ignis_echo', 'zephyr_haste'],
        socketedRunes: { embertwig: [null, null] },
        ingredients: { sunleaf: 3, dew_moss: 3, frost_crystal: 1 },
        potions: { health_elixir: 1, mana_tonic: 1 }
      },
      progress: {
        currentLevelId: 'forest_boss_1',
        completedLevels: [],
        shards: [],
        loreFound: [],
        victories: 0,
        bestTimes: {},
        ending: null
      },
      updatedAt: Date.now()
    };
  }

  load() {
    const fallback = this.createDefaultState();
    if (!this.storageAvailable) return fallback;

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        this.save(fallback);
        return fallback;
      }
      const parsed = JSON.parse(raw);
      return this._mergeWithDefaults(fallback, parsed);
    } catch {
      return fallback;
    }
  }

  _mergeWithDefaults(defaults, saved) {
    if (!saved || typeof saved !== 'object') return defaults;
    return {
      ...defaults,
      ...saved,
      version: SAVE_VERSION,
      settings: {
        ...defaults.settings,
        ...(saved.settings || {})
      },
      player: {
        ...defaults.player,
        ...(saved.player || {}),
        unlockedRunes:
          saved.player && Array.isArray(saved.player.unlockedRunes) && saved.player.unlockedRunes.length > 0
            ? saved.player.unlockedRunes
            : defaults.player.unlockedRunes,
        ingredients:
          saved.player && saved.player.ingredients && Object.keys(saved.player.ingredients).length > 0
            ? saved.player.ingredients
            : { ...defaults.player.ingredients },
        potions:
          saved.player && saved.player.potions && Object.keys(saved.player.potions).length > 0
            ? saved.player.potions
            : { ...defaults.player.potions },
        wandLevels: {
          ...defaults.player.wandLevels,
          ...((saved.player && saved.player.wandLevels) || {})
        },
        socketedRunes: {
          ...defaults.player.socketedRunes,
          ...((saved.player && saved.player.socketedRunes) || {})
        }
      },
      progress: {
        ...defaults.progress,
        ...(saved.progress || {}),
        bestTimes: {
          ...defaults.progress.bestTimes,
          ...((saved.progress && saved.progress.bestTimes) || {})
        }
      }
    };
  }

  save(state) {
    if (!this.storageAvailable) return false;
    try {
      const payload = {
        ...state,
        version: SAVE_VERSION,
        updatedAt: Date.now()
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  reset(preserveSettings = true, currentState = null) {
    const preset = preserveSettings && currentState ? currentState.settings.graphicsPreset : null;
    const fresh = this.createDefaultState(preset);
    if (preserveSettings && currentState && currentState.settings) {
      fresh.settings = { ...fresh.settings, ...currentState.settings };
    }
    if (this.storageAvailable) {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore removal errors
      }
    }
    this.save(fresh);
    return fresh;
  }

  hasProgress(state) {
    if (!state) return false;
    return Boolean(
      state.hasStarted ||
      (state.progress && state.progress.victories > 0) ||
      (state.player && state.player.essence > 0)
    );
  }
}
