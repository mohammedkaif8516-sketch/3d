import { RUNES, RUNE_COMBOS } from '../data/runes.js';

// Phase 2 placeholder: manages wand rune socketing and 2-rune combo effects.
export class RuneSystem {
  constructor() {
    this.runes = RUNES;
    this.combos = RUNE_COMBOS;
  }

  getActiveCombo(runeIdA, runeIdB) {
    if (!runeIdA || !runeIdB) return null;
    const key1 = `${runeIdA}+${runeIdB}`;
    const key2 = `${runeIdB}+${runeIdA}`;
    return this.combos[key1] || this.combos[key2] || null;
  }
}
