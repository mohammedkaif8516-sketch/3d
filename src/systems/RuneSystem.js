// Phase 2: Full Rune Socketing & 2-Rune Combo Resolver
import { RUNES, RUNE_COMBOS, RUNE_ORDER } from '../data/runes.js';

export class RuneSystem {
  constructor() {
    this.runes = RUNES;
    this.combos = RUNE_COMBOS;
    this.order = RUNE_ORDER;
  }

  getRune(runeId) {
    return this.runes[runeId] || null;
  }

  getSocketed(saveState, wandId) {
    if (!saveState.player.socketedRunes) saveState.player.socketedRunes = {};
    if (!Array.isArray(saveState.player.socketedRunes[wandId])) {
      saveState.player.socketedRunes[wandId] = [null, null];
    }
    return saveState.player.socketedRunes[wandId];
  }

  socketRune(saveState, wandId, slotIndex, runeId) {
    const slots = this.getSocketed(saveState, wandId);
    if (slotIndex < 0 || slotIndex > 1) return false;
    if (runeId === null) {
      slots[slotIndex] = null;
      return true;
    }
    if (!this.runes[runeId]) return false;
    if (!saveState.player.unlockedRunes.includes(runeId)) return false;

    // Prevent identical rune in both slots on the same wand
    const otherSlot = slotIndex === 0 ? 1 : 0;
    if (slots[otherSlot] === runeId) {
      slots[otherSlot] = null;
    }
    slots[slotIndex] = runeId;
    return true;
  }

  getActiveCombo(runeIdA, runeIdB) {
    if (!runeIdA || !runeIdB || runeIdA === runeIdB) return null;
    const sorted = [runeIdA, runeIdB].sort().join('+');
    return this.combos[sorted] || null;
  }

  computeModifiers(saveState, wandId) {
    const slots = this.getSocketed(saveState, wandId);
    const out = {
      slots: [...slots],
      damageMult: 1.0,
      primaryDamageMult: 1.0,
      cooldownMult: 1.0,
      projectileSpeedMult: 1.0,
      manaDiscount: 0.0,
      manaOnHit: 0,
      healOnSpecial: 0,
      extraProjectiles: 0,
      spreadAngle: 0,
      burnDurationMult: 1.0,
      bonusBurnDps: 0,
      chillOnHit: false,
      critChance: 0.0,
      critDamageMult: 1.5,
      aoeMult: 1.0,
      homingStrength: 0,
      combo: null
    };

    for (const rId of slots) {
      const r = this.runes[rId];
      if (!r || !r.modifiers) continue;
      const m = r.modifiers;
      if (m.damageMult) out.damageMult *= m.damageMult;
      if (m.primaryDamageMult) out.primaryDamageMult *= m.primaryDamageMult;
      if (m.cooldownMult) out.cooldownMult *= m.cooldownMult;
      if (m.projectileSpeedMult) out.projectileSpeedMult *= m.projectileSpeedMult;
      if (m.manaDiscount) out.manaDiscount += m.manaDiscount;
      if (m.manaOnHit) out.manaOnHit += m.manaOnHit;
      if (m.healOnSpecial) out.healOnSpecial += m.healOnSpecial;
      if (m.extraProjectiles) out.extraProjectiles += m.extraProjectiles;
      if (m.spreadAngle) out.spreadAngle = Math.max(out.spreadAngle, m.spreadAngle);
      if (m.burnDurationMult) out.burnDurationMult *= m.burnDurationMult;
      if (m.bonusBurnDps) out.bonusBurnDps += m.bonusBurnDps;
      if (m.chillOnHit) out.chillOnHit = true;
      if (m.critChance) out.critChance += m.critChance;
      if (m.aoeMult) out.aoeMult *= m.aoeMult;
    }

    const combo = this.getActiveCombo(slots[0], slots[1]);
    if (combo) {
      out.combo = combo;
      if (combo.homingStrength) out.homingStrength = combo.homingStrength;
      if (combo.extraCooldownMult) out.cooldownMult *= combo.extraCooldownMult;
      if (combo.extraManaOnHit) out.manaOnHit += combo.extraManaOnHit;
      if (combo.extraCritChance) out.critChance += combo.extraCritChance;
      if (combo.critBonusMult) out.critDamageMult += combo.critBonusMult;
    }

    out.manaDiscount = Math.min(0.45, out.manaDiscount);
    return out;
  }
}
