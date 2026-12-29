import { INGREDIENTS, POTIONS } from '../data/potions.js';

// Phase 2 placeholder: manages ingredient gathering, brewing, and timed potion buffs.
export class PotionSystem {
  constructor() {
    this.ingredients = INGREDIENTS;
    this.potions = POTIONS;
  }

  canBrew(potionId, inventoryIngredients = {}) {
    const recipe = this.potions[potionId]?.recipe;
    if (!recipe) return false;
    return Object.entries(recipe).every(
      ([ingId, qty]) => (inventoryIngredients[ingId] || 0) >= qty
    );
  }
}
