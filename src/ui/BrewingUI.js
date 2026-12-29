// Phase 2: Cauldron Potion Brewing UI
import { INGREDIENTS, INGREDIENT_ORDER, POTIONS, POTION_ORDER } from '../data/potions.js';
import { getIngredientIconSvg, getPotionIconSvg } from './IconFactory.js';

export class BrewingUI {
  constructor() {
    this.isOpen = false;
    this.handlers = null;

    this.modal = document.getElementById('brewing-modal');
    this.pouchEl = document.getElementById('brew-ingredients-pouch');
    this.recipesEl = document.getElementById('brew-recipes-list');
    this.btnClose = document.getElementById('btn-close-brewing');
  }

  bindHandlers(handlers) {
    this.handlers = handlers;
    if (this.btnClose) {
      this.btnClose.addEventListener('click', () => {
        handlers.onUiClick();
        handlers.onClose();
      });
    }
  }

  open(saveState, potionSystem) {
    this.isOpen = true;
    this.render(saveState, potionSystem);
    if (this.modal) this.modal.classList.remove('hidden');
  }

  close() {
    this.isOpen = false;
    if (this.modal) this.modal.classList.add('hidden');
  }

  render(saveState, potionSystem) {
    if (!this.modal || !saveState) return;
    const pouch = saveState.player.ingredients || {};
    const ownedPotions = saveState.player.potions || {};

    if (this.pouchEl) {
      this.pouchEl.innerHTML = '';
      for (const ingId of INGREDIENT_ORDER) {
        const ing = INGREDIENTS[ingId];
        const qty = pouch[ingId] || 0;
        const chip = document.createElement('div');
        chip.className = 'ing-chip' + (qty > 0 ? '' : ' empty');
        chip.innerHTML =
          '<span class="ing-icon">' + getIngredientIconSvg(ingId, 20) + '</span>' +
          '<span>' + ing.name + '</span>' +
          '<strong>×' + qty + '</strong>';
        this.pouchEl.appendChild(chip);
      }
    }

    if (this.recipesEl) {
      this.recipesEl.innerHTML = '';
      for (const potId of POTION_ORDER) {
        const pot = POTIONS[potId];
        const qty = ownedPotions[potId] || 0;
        const canBrew = potionSystem.canBrew(potId, saveState);

        const reqParts = Object.entries(pot.recipe).map(([ingId, need]) => {
          const have = pouch[ingId] || 0;
          const ok = have >= need;
          return '<span class="req-pill ' + (ok ? 'ok' : 'miss') + '">' +
            '<span class="req-ing-icon">' + getIngredientIconSvg(ingId, 15) + '</span>' +
            INGREDIENTS[ingId].name + ' ' + have + '/' + need + '</span>';
        }).join('');

        const row = document.createElement('div');
        row.className = 'recipe-card';
        row.innerHTML =
          '<div class="recipe-head">' +
            '<span class="potion-flask-badge" style="border-color:' + pot.color + '88">' +
              getPotionIconSvg(potId, 30) +
              '<span class="potion-hotkey-pip">' + pot.hotkey + '</span>' +
            '</span>' +
            '<div class="recipe-meta">' +
              '<strong>' + pot.name + '</strong>' +
              '<span>' + pot.description + '</span>' +
            '</div>' +
            '<span class="owned-badge">Owned: ' + qty + '</span>' +
          '</div>' +
          '<div class="recipe-footer">' +
            '<div class="req-row">' + reqParts + '</div>' +
            '<button type="button" class="btn-primary mini-btn brew-btn">Brew</button>' +
          '</div>';

        const btnBrew = row.querySelector('.brew-btn');
        btnBrew.disabled = !canBrew;
        btnBrew.addEventListener('click', () => {
          this.handlers.onBrew(potId);
        });

        this.recipesEl.appendChild(row);
      }
    }
  }
}
