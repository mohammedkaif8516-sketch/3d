// Phase 2: Full Potion Brewing, Inventory & Timed Buffs
import { INGREDIENTS, INGREDIENT_ORDER, POTIONS, POTION_ORDER } from '../data/potions.js';

export class PotionSystem {
  constructor() {
    this.ingredients = INGREDIENTS;
    this.ingredientOrder = INGREDIENT_ORDER;
    this.potions = POTIONS;
    this.potionOrder = POTION_ORDER;

    this.activeBuffs = {
      speed: { remaining: 0, value: 1.0, label: 'Quicksilver' },
      damage: { remaining: 0, value: 1.0, label: 'Emberfury' },
      shield: { remaining: 0, value: 0, label: 'Aegis Ward' }
    };
  }

  resetBuffs() {
    this.activeBuffs.speed.remaining = 0;
    this.activeBuffs.speed.value = 1.0;
    this.activeBuffs.damage.remaining = 0;
    this.activeBuffs.damage.value = 1.0;
    this.activeBuffs.shield.remaining = 0;
    this.activeBuffs.shield.value = 0;
  }

  addIngredient(saveState, ingredientId, qty = 1) {
    if (!this.ingredients[ingredientId]) return false;
    if (!saveState.player.ingredients) saveState.player.ingredients = {};
    saveState.player.ingredients[ingredientId] = (saveState.player.ingredients[ingredientId] || 0) + qty;
    return true;
  }

  canBrew(potionId, saveState) {
    const recipe = this.potions[potionId]?.recipe;
    if (!recipe) return false;
    const pouch = saveState.player.ingredients || {};
    return Object.entries(recipe).every(([ingId, qty]) => (pouch[ingId] || 0) >= qty);
  }

  brew(potionId, saveState) {
    if (!this.canBrew(potionId, saveState)) return false;
    const recipe = this.potions[potionId].recipe;
    const pouch = saveState.player.ingredients;
    for (const [ingId, qty] of Object.entries(recipe)) {
      pouch[ingId] -= qty;
    }
    if (!saveState.player.potions) saveState.player.potions = {};
    saveState.player.potions[potionId] = (saveState.player.potions[potionId] || 0) + 1;
    return true;
  }

  consume(potionId, saveState, player) {
    const potion = this.potions[potionId];
    if (!potion || !player || !player.alive) return { ok: false, reason: 'unavailable' };

    const count = (saveState.player.potions && saveState.player.potions[potionId]) || 0;
    if (count <= 0) return { ok: false, reason: 'empty', potion };

    if (potion.effect === 'heal' && player.hp >= player.maxHp - 0.5) {
      return { ok: false, reason: 'full_hp', potion };
    }
    if (potion.effect === 'mana' && player.mana >= player.maxMana - 0.5) {
      return { ok: false, reason: 'full_mana', potion };
    }
    if (potion.effect === 'shield' && player.shieldHp >= 89.5) {
      return { ok: false, reason: 'full_shield', potion };
    }

    saveState.player.potions[potionId] = count - 1;

    if (potion.effect === 'heal') {
      player.heal(potion.value);
    } else if (potion.effect === 'mana') {
      player.mana = Math.min(player.maxMana, player.mana + potion.value);
    } else if (potion.effect === 'speed') {
      this.activeBuffs.speed.remaining = Math.max(this.activeBuffs.speed.remaining, potion.duration);
      this.activeBuffs.speed.value = potion.value;
    } else if (potion.effect === 'damage') {
      this.activeBuffs.damage.remaining = Math.max(this.activeBuffs.damage.remaining, potion.duration);
      this.activeBuffs.damage.value = potion.value;
    } else if (potion.effect === 'shield') {
      this.activeBuffs.shield.remaining = potion.duration;
      this.activeBuffs.shield.value = potion.value;
      player.grantShield(potion.value, potion.duration, false);
    }

    return { ok: true, potion };
  }

  grantTempSpeed(mult, duration) {
    if (mult >= this.activeBuffs.speed.value || this.activeBuffs.speed.remaining <= 0) {
      this.activeBuffs.speed.value = mult;
    }
    this.activeBuffs.speed.remaining = Math.max(this.activeBuffs.speed.remaining, duration);
  }

  update(dt, player) {
    for (const key of ['speed', 'damage', 'shield']) {
      const b = this.activeBuffs[key];
      if (b.remaining > 0) {
        b.remaining = Math.max(0, b.remaining - dt);
        if (b.remaining <= 0) {
          b.value = key === 'shield' ? 0 : 1.0;
        }
      }
    }
    if (player) {
      player.speedBuffMult = this.activeBuffs.speed.remaining > 0 ? this.activeBuffs.speed.value : 1.0;
      player.damageBuffMult = this.activeBuffs.damage.remaining > 0 ? this.activeBuffs.damage.value : 1.0;
    }
  }

  getActiveBuffPills(player) {
    const pills = [];
    if (this.activeBuffs.speed.remaining > 0) {
      pills.push({ text: '⚡ Haste ' + this.activeBuffs.speed.remaining.toFixed(1) + 's', kind: 'speed' });
    }
    if (this.activeBuffs.damage.remaining > 0) {
      pills.push({ text: '🔥 Fury ' + this.activeBuffs.damage.remaining.toFixed(1) + 's', kind: 'damage' });
    }
    if (player && player.shieldHp > 0) {
      const label = player.reflectTimer > 0 ? '✦ Prism Shield' : '🛡 Ward';
      const sec = player.shieldTimer > 0 ? ' ' + player.shieldTimer.toFixed(1) + 's' : '';
      pills.push({ text: label + ' (' + Math.ceil(player.shieldHp) + ')' + sec, kind: 'shield' });
    }
    return pills;
  }
}
