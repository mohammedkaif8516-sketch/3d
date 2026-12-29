// Phase 3: Realm Map Level Selector (6 Realms × 3 Stages = 18 Levels)
import { BIOMES, CAMPAIGN_ORDER, CHAPTER_ORDER, LEVELS } from '../data/levels.js';

export class RealmMapUI {
  constructor() {
    this.isOpen = false;
    this.handlers = null;

    this.modal = document.getElementById('realm-map-modal');
    this.summaryEl = document.getElementById('map-progress-summary');
    this.chaptersEl = document.getElementById('map-chapters-list');
    this.btnUnlockAll = document.getElementById('btn-unlock-all-realms');
    this.btnClose = document.getElementById('btn-close-map');
  }

  bindHandlers(handlers) {
    this.handlers = handlers;
    if (this.btnClose) {
      this.btnClose.addEventListener('click', () => {
        handlers.onUiClick();
        handlers.onClose();
      });
    }
    if (this.btnUnlockAll) {
      this.btnUnlockAll.addEventListener('click', () => {
        handlers.onUiClick();
        handlers.onUnlockAllRealms();
      });
    }
  }

  open(saveState, activeLevelId) {
    this.isOpen = true;
    this.render(saveState, activeLevelId);
    if (this.modal) this.modal.classList.remove('hidden');
  }

  close() {
    this.isOpen = false;
    if (this.modal) this.modal.classList.add('hidden');
  }

  render(saveState, activeLevelId) {
    if (!this.modal || !saveState) return;
    const completed = saveState.progress.completedLevels || [];
    const unlocked = saveState.progress.unlockedLevels || ['forest_exp_1'];
    const shards = saveState.progress.shards || [];
    const lore = saveState.progress.loreFound || [];

    if (this.summaryEl) {
      this.summaryEl.textContent =
        'Cleared: ' + completed.length + '/' + CAMPAIGN_ORDER.length +
        ' · Shards: ' + shards.length + '/6 · Lore: ' + lore.length + '/12';
    }

    if (!this.chaptersEl) return;
    this.chaptersEl.innerHTML = '';

    for (const ch of CHAPTER_ORDER) {
      const biome = BIOMES[ch.biomeId];
      const accentHex = '#' + (biome.accentLightColor || 0xb784ff).toString(16).padStart(6, '0');
      const card = document.createElement('div');
      card.className = 'realm-chapter';

      const head = document.createElement('div');
      head.className = 'realm-chapter-head';
      head.innerHTML =
        '<span class="realm-badge" style="background:' + accentHex + '28;border-color:' + accentHex + '88;color:' + accentHex + '">Ch. ' + ch.chapter + '</span>' +
        '<strong>' + biome.name + '</strong>' +
        '<span class="realm-theme-tag">' + ch.subtitle + '</span>';
      card.appendChild(head);

      const row = document.createElement('div');
      row.className = 'realm-stages-row';

      for (const lvlId of ch.levels) {
        const lvl = LEVELS[lvlId];
        if (!lvl) continue;
        const isUnlocked = unlocked.includes(lvlId) || completed.includes(lvlId);
        const isDone = completed.includes(lvlId);
        const isCurrent = lvlId === activeLevelId;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.disabled = !isUnlocked;
        btn.className =
          'stage-btn' +
          (lvl.type === 'boss' ? ' boss' : '') +
          (isDone ? ' done' : '') +
          (isCurrent ? ' current' : '') +
          (!isUnlocked ? ' locked' : '');

        const objMap = {
          light_pillars: 'PILLARS',
          ambush: 'AMBUSH',
          protect_shrine: 'SHRINE',
          escort_mentor: 'ESCORT',
          escape_collapse: 'ESCAPE'
        };
        const typeLabel = lvl.type === 'boss'
          ? 'BOSS'
          : (lvl.objective && objMap[lvl.objective.type]) || 'EXPLORE';
        const statusMark = isDone ? '✓' : isUnlocked ? '▶' : '🔒';
        btn.innerHTML =
          '<span class="stage-top"><span>' + typeLabel + '</span><span>' + statusMark + '</span></span>' +
          '<strong class="stage-name">' + lvl.name + '</strong>';

        btn.addEventListener('click', () => {
          this.handlers.onUiClick();
          this.handlers.onSelectLevel(lvlId);
        });
        row.appendChild(btn);
      }

      card.appendChild(row);
      this.chaptersEl.appendChild(card);
    }
  }
}
