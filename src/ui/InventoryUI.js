// Phase 2: Full Wand Selection, Upgrade & Rune Socketing Grimoire UI
import { WANDS, WAND_ORDER } from '../data/wands.js';
import { SPELLS } from '../data/spells.js';
import { RUNES, RUNE_ORDER } from '../data/runes.js';
import { getWandIconSvg } from './IconFactory.js';

export class InventoryUI {
  constructor() {
    this.isOpen = false;
    this.activeSlotIndex = 0;
    this.handlers = null;

    this.modal = document.getElementById('inventory-modal');
    this.essenceEl = document.getElementById('inv-essence');
    this.wandsGrid = document.getElementById('inv-wands-grid');
    this.socketsWrap = document.getElementById('inv-rune-sockets');
    this.comboBox = document.getElementById('inv-combo-box');
    this.statsSummary = document.getElementById('inv-stats-summary');
    this.runesList = document.getElementById('inv-runes-list');
    this.btnClose = document.getElementById('btn-close-inventory');
    this.btnTestKit = document.getElementById('btn-grant-test-kit');
  }

  bindHandlers(handlers) {
    this.handlers = handlers;
    if (this.btnClose) {
      this.btnClose.addEventListener('click', () => {
        handlers.onUiClick();
        handlers.onClose();
      });
    }
    if (this.btnTestKit) {
      this.btnTestKit.addEventListener('click', () => {
        handlers.onUiClick();
        handlers.onGrantTestKit();
      });
    }
  }

  open(saveState, runeSystem) {
    this.isOpen = true;
    this.render(saveState, runeSystem);
    if (this.modal) this.modal.classList.remove('hidden');
  }

  close() {
    this.isOpen = false;
    if (this.modal) this.modal.classList.add('hidden');
  }

  render(saveState, runeSystem) {
    if (!this.modal || !saveState) return;
    if (this.essenceEl) {
      this.essenceEl.textContent = String(saveState.player.essence || 0);
    }

    const equippedId = saveState.player.equippedWand;
    const unlockedWands = saveState.player.unlockedWands || ['embertwig'];
    const wandLevels = saveState.player.wandLevels || {};

    // Render Wands Grid
    if (this.wandsGrid) {
      this.wandsGrid.innerHTML = '';
      for (const wandId of WAND_ORDER) {
        const w = WANDS[wandId];
        const unlocked = unlockedWands.includes(wandId);
        const equipped = equippedId === wandId;
        const lv = wandLevels[wandId] || 1;
        const primary = SPELLS[w.primarySpellId];
        const special = SPELLS[w.specialSpellId];
        const nextUpg = w.upgrades[lv] || null;
        const hex = '#' + w.color.toString(16).padStart(6, '0');

        const card = document.createElement('div');
        card.className = 'grimoire-card' + (equipped ? ' equipped' : '') + (!unlocked ? ' locked' : '');
        card.innerHTML =
          '<div class="grimoire-card-head">' +
            '<span class="wand-icon-badge" style="border-color:' + hex + '66">' + getWandIconSvg(wandId, 26) + '</span>' +
            '<strong>' + w.name + '</strong>' +
            '<span class="elem-tag">' + w.element.toUpperCase() + (unlocked ? ' · Lv ' + lv : '') + '</span>' +
          '</div>' +
          '<p class="grimoire-desc">' + w.description + '</p>' +
          '<div class="grimoire-spells">' +
            '<span><strong>LMB:</strong> ' + (primary ? primary.name : '-') + '</span>' +
            '<span><strong>RMB:</strong> ' + (special ? special.name : '-') + '</span>' +
          '</div>' +
          '<div class="grimoire-actions"></div>';

        const actionsEl = card.querySelector('.grimoire-actions');
        if (!unlocked) {
          const btnUnlock = document.createElement('button');
          btnUnlock.type = 'button';
          btnUnlock.className = 'btn-secondary mini-btn';
          const canAfford = (saveState.player.essence || 0) >= w.unlockCost;
          btnUnlock.disabled = !canAfford;
          btnUnlock.textContent = 'Attune (' + w.unlockCost + ' Essence)';
          btnUnlock.addEventListener('click', () => {
            this.handlers.onUiClick();
            this.handlers.onUnlockWand(wandId);
          });
          actionsEl.appendChild(btnUnlock);
        } else {
          const btnEquip = document.createElement('button');
          btnEquip.type = 'button';
          btnEquip.className = equipped ? 'btn-primary mini-btn' : 'btn-secondary mini-btn';
          btnEquip.textContent = equipped ? 'Equipped' : 'Equip';
          btnEquip.disabled = equipped;
          btnEquip.addEventListener('click', () => {
            this.handlers.onUiClick();
            this.handlers.onEquipWand(wandId);
          });
          actionsEl.appendChild(btnEquip);

          if (nextUpg) {
            const btnUpg = document.createElement('button');
            btnUpg.type = 'button';
            btnUpg.className = 'btn-secondary mini-btn';
            const canAfford = (saveState.player.essence || 0) >= nextUpg.cost;
            btnUpg.disabled = !canAfford;
            const dmgPct = Math.round((nextUpg.damageMult - 1) * 100);
            const mpPct = Math.round((nextUpg.manaDiscount || 0) * 100);
            btnUpg.textContent = 'Lv' + nextUpg.level + ' (+' + dmgPct + '% DMG · ' + nextUpg.cost + ')';
            btnUpg.title = nextUpg.name + ': +' + dmgPct + '% Damage, -' + mpPct + '% Mana Cost';
            btnUpg.addEventListener('click', () => {
              this.handlers.onUiClick();
              this.handlers.onUpgradeWand(wandId);
            });
            actionsEl.appendChild(btnUpg);
          } else {
            const maxTag = document.createElement('span');
            maxTag.className = 'max-badge';
            maxTag.textContent = 'MAX LV';
            actionsEl.appendChild(maxTag);
          }
        }

        this.wandsGrid.appendChild(card);
      }
    }

    // Render Rune Sockets for Equipped Wand
    const mods = runeSystem.computeModifiers(saveState, equippedId);
    const slots = mods.slots;

    if (this.socketsWrap) {
      this.socketsWrap.innerHTML = '';
      slots.forEach((runeId, idx) => {
        const rune = runeId ? RUNES[runeId] : null;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rune-slot-btn' + (this.activeSlotIndex === idx ? ' selected' : '');
        btn.innerHTML = rune
          ? '<span class="rune-sym">' + rune.symbol + '</span><span>' + rune.name + '</span>'
          : '<span class="rune-sym">◇</span><span>Socket ' + (idx + 1) + ' (Empty)</span>';
        btn.addEventListener('click', () => {
          this.handlers.onUiClick();
          this.activeSlotIndex = idx;
          this.render(saveState, runeSystem);
        });
        this.socketsWrap.appendChild(btn);
      });

      const btnClear = document.createElement('button');
      btnClear.type = 'button';
      btnClear.className = 'btn-secondary mini-btn';
      btnClear.textContent = 'Clear Slot';
      btnClear.addEventListener('click', () => {
        this.handlers.onUiClick();
        this.handlers.onSocketRune(equippedId, this.activeSlotIndex, null);
      });
      this.socketsWrap.appendChild(btnClear);
    }

    // Combo Box
    if (this.comboBox) {
      if (mods.combo) {
        this.comboBox.className = 'combo-box active';
        this.comboBox.innerHTML =
          '<strong>✦ Combo Active: ' + mods.combo.name + '</strong>' +
          '<p>' + mods.combo.description + '</p>';
      } else {
        this.comboBox.className = 'combo-box';
        this.comboBox.innerHTML =
          '<strong>No 2-Rune Combo Active</strong>' +
          '<p>Socket two different runes into ' + WANDS[equippedId].name + ' to unlock a combo effect.</p>';
      }
    }

    // Active Wand + Rune Stats Summary
    if (this.statsSummary) {
      const eqWand = WANDS[equippedId];
      const eqLv = wandLevels[equippedId] || 1;
      const upg = eqWand.upgrades[Math.min(eqWand.upgrades.length - 1, Math.max(0, eqLv - 1))] || { damageMult: 1, manaDiscount: 0 };
      const primarySpell = SPELLS[eqWand.primarySpellId];
      const totalDmgPct = Math.round((eqWand.baseDamageMult || 1) * upg.damageMult * mods.damageMult * 100);
      const cdPct = Math.round(mods.cooldownMult * 100);
      const manaDiscPct = Math.round(Math.min(0.55, (upg.manaDiscount || 0) + mods.manaDiscount) * 100);
      const critPct = Math.round(((primarySpell && primarySpell.critChance) || 0) * 100 + mods.critChance * 100);
      const aoePct = Math.round(mods.aoeMult * 100);
      const parts = [
        '<span>DMG <strong>' + totalDmgPct + '%</strong></span>',
        '<span>CD <strong>' + cdPct + '%</strong></span>',
        '<span>Mana Cost <strong>-' + manaDiscPct + '%</strong></span>',
        '<span>Crit <strong>' + critPct + '%</strong></span>',
        '<span>AoE <strong>' + aoePct + '%</strong></span>'
      ];
      if (mods.extraProjectiles > 0) {
        parts.push('<span>Bolts <strong>+' + mods.extraProjectiles + '</strong></span>');
      }
      this.statsSummary.innerHTML = parts.join('');
    }

    // Available Runes List
    if (this.runesList) {
      this.runesList.innerHTML = '';
      const unlockedRunes = saveState.player.unlockedRunes || [];
      for (const rId of RUNE_ORDER) {
        const r = RUNES[rId];
        const owned = unlockedRunes.includes(rId);
        const isInSlot = slots.includes(rId);
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'rune-chip' + (isInSlot ? ' socketed' : '') + (!owned ? ' locked' : '');
        row.disabled = !owned;
        row.innerHTML =
          '<span class="rune-sym">' + r.symbol + '</span>' +
          '<div class="rune-info"><strong>' + r.name + (owned ? '' : ' (Locked)') + '</strong><span>' + r.description + '</span></div>';
        row.addEventListener('click', () => {
          this.handlers.onUiClick();
          const targetSlot = this.activeSlotIndex;
          const otherSlot = targetSlot === 0 ? 1 : 0;
          if (!slots[otherSlot] && slots[targetSlot] !== rId) {
            this.activeSlotIndex = otherSlot;
          }
          this.handlers.onSocketRune(equippedId, targetSlot, rId);
        });
        this.runesList.appendChild(row);
      }
    }
  }
}
