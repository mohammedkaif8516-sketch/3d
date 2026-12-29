import { GRAPHICS_PRESETS } from '../engine/GraphicsSettings.js';
import { POTIONS, POTION_ORDER } from '../data/potions.js';
import { ENDINGS } from '../data/dialogue.js';
import { getPotionIconSvg, getWandIconSvg } from './IconFactory.js';

export class UIManager {
  constructor() {
    this.el = {
      reticle: document.getElementById('reticle'),
      mainMenu: document.getElementById('main-menu'),
      menuDifficulty: document.getElementById('menu-difficulty'),
      btnContinue: document.getElementById('btn-continue'),
      btnNewGame: document.getElementById('btn-new-game'),
      btnMenuMap: document.getElementById('btn-menu-map'),
      btnMenuFullscreen: document.getElementById('btn-menu-fullscreen'),
      btnMenuSettings: document.getElementById('btn-menu-settings'),
      menuSaveInfo: document.getElementById('menu-save-info'),

      hud: document.getElementById('hud'),
      fpsCounter: document.getElementById('fps-counter'),
      levelBanner: document.getElementById('level-banner'),
      objectiveBar: document.getElementById('objective-bar'),
      objectiveMeterWrap: document.getElementById('objective-meter-wrap'),
      objectiveMeterFill: document.getElementById('objective-meter-fill'),
      objectiveMeterLabel: document.getElementById('objective-meter-label'),
      bossBarWrap: document.getElementById('boss-bar-wrap'),
      bossName: document.getElementById('boss-name'),
      bossTitle: document.getElementById('boss-title'),
      bossPhaseBadge: document.getElementById('boss-phase-badge'),
      bossHpTrail: document.getElementById('boss-hp-trail'),
      bossHpFill: document.getElementById('boss-hp-fill'),
      bossHpText: document.getElementById('boss-hp-text'),
      bossShieldWrap: document.getElementById('boss-shield-wrap'),
      bossShieldFill: document.getElementById('boss-shield-fill'),
      bossShieldText: document.getElementById('boss-shield-text'),
      bossWeakBadge: document.getElementById('boss-weak-badge'),
      bossResistBadge: document.getElementById('boss-resist-badge'),
      bossHitFeedback: document.getElementById('boss-hit-feedback'),
      bossWarning: document.getElementById('boss-warning'),

      btnInventoryHud: document.getElementById('btn-inventory-hud'),
      btnBrewingHud: document.getElementById('btn-brewing-hud'),
      btnLockOnHud: document.getElementById('btn-lockon-hud'),
      lockOnStateText: document.getElementById('lockon-state-text'),
      btnFullscreenHud: document.getElementById('btn-fullscreen-hud'),
      btnPause: document.getElementById('btn-pause'),
      btnTouchLock: document.getElementById('btn-touch-lock'),
      btnTouchDodge: document.getElementById('btn-touch-dodge'),
      btnTouchWand: document.getElementById('btn-touch-wand'),
      btnTouchSpecial: document.getElementById('btn-touch-special'),

      hpFill: document.getElementById('hp-fill'),
      shieldFill: document.getElementById('shield-fill'),
      hpText: document.getElementById('hp-text'),
      manaFill: document.getElementById('mana-fill'),
      manaText: document.getElementById('mana-text'),
      staminaFill: document.getElementById('stamina-fill'),
      potionBelt: document.getElementById('potion-belt'),
      statusEffects: document.getElementById('status-effects'),

      wandCard: document.getElementById('wand-card'),
      wandHudIcon: document.getElementById('wand-hud-icon'),
      wandName: document.getElementById('wand-name'),
      wandElement: document.getElementById('wand-element'),
      primaryName: document.getElementById('primary-name'),
      primaryCd: document.getElementById('primary-cd'),
      primaryCdBar: document.getElementById('primary-cd-bar'),
      specialName: document.getElementById('special-name'),
      specialCd: document.getElementById('special-cd'),
      specialCdBar: document.getElementById('special-cd-bar'),

      damageVignette: document.getElementById('damage-vignette'),
      combatTextLayer: document.getElementById('combat-text-layer'),
      chapterBanner: document.getElementById('chapter-banner'),
      chapterBannerKicker: document.getElementById('chapter-banner-kicker'),
      chapterBannerTitle: document.getElementById('chapter-banner-title'),
      chapterBannerSub: document.getElementById('chapter-banner-sub'),
      toastContainer: document.getElementById('toast-container'),

      pauseMenu: document.getElementById('pause-menu'),
      btnResume: document.getElementById('btn-resume'),
      btnRestart: document.getElementById('btn-restart'),
      btnPauseInventory: document.getElementById('btn-pause-inventory'),
      btnPauseBrewing: document.getElementById('btn-pause-brewing'),
      btnPauseMap: document.getElementById('btn-pause-map'),
      btnPauseLore: document.getElementById('btn-pause-lore'),
      btnMapLore: document.getElementById('btn-map-lore'),
      btnPauseSettings: document.getElementById('btn-pause-settings'),
      btnResetSave: document.getElementById('btn-reset-save'),
      btnQuitMenu: document.getElementById('btn-quit-menu'),

      settingsModal: document.getElementById('settings-modal'),
      settingPreset: document.getElementById('setting-preset'),
      settingPresetDesc: document.getElementById('setting-preset-desc'),
      settingDifficulty: document.getElementById('setting-difficulty'),
      settingVolume: document.getElementById('setting-volume'),
      settingVolumeVal: document.getElementById('setting-volume-val'),
      settingShake: document.getElementById('setting-shake'),
      settingFps: document.getElementById('setting-fps'),
      settingTouchForce: document.getElementById('setting-touch-force'),
      btnCloseSettings: document.getElementById('btn-close-settings'),

      endModal: document.getElementById('end-modal'),
      endTitle: document.getElementById('end-title'),
      endSubtitle: document.getElementById('end-subtitle'),
      endRewards: document.getElementById('end-rewards'),
      endStats: document.getElementById('end-stats'),
      btnEndNext: document.getElementById('btn-end-next'),
      btnEndRetry: document.getElementById('btn-end-retry'),
      btnEndMap: document.getElementById('btn-end-map'),
      btnEndMenu: document.getElementById('btn-end-menu'),
      inventoryModal: document.getElementById('inventory-modal'),
      brewingModal: document.getElementById('brewing-modal'),
      realmMapModal: document.getElementById('realm-map-modal'),
      dialogueModal: document.getElementById('dialogue-modal'),
      loreModal: document.getElementById('lore-modal'),
      choiceModal: document.getElementById('choice-modal'),
      rotateOverlay: document.getElementById('rotate-overlay'),
      btnRotateFullscreen: document.getElementById('btn-rotate-fullscreen')
    };

    this.settingsReturnTarget = 'menu';
    this._hudCache = {};
    this._initOrientationAndFullscreen();
  }

  bindHandlers(handlers) {
    const click = (node, fn) => {
      if (!node) return;
      node.addEventListener('click', () => {
        handlers.onUiClick();
        fn();
      });
    };

    click(this.el.btnContinue, () => handlers.onContinueRun());
    click(this.el.btnNewGame, () => handlers.onStartRun());
    click(this.el.btnMenuMap, () => handlers.onOpenRealmMap());
    click(this.el.btnMenuFullscreen, () => this.toggleFullscreen());
    click(this.el.btnMenuSettings, () => this.openSettings('menu'));
    click(this.el.btnInventoryHud, () => handlers.onOpenInventory());
    click(this.el.btnBrewingHud, () => handlers.onOpenBrewing());
    click(this.el.wandCard, () => handlers.onCycleWand());
    click(this.el.btnFullscreenHud, () => this.toggleFullscreen());
    click(this.el.btnRotateFullscreen, () => this.toggleFullscreen(true));
    click(this.el.btnPause, () => handlers.onPause());
    click(this.el.btnLockOnHud, () => handlers.onToggleLockOn());

    click(this.el.btnResume, () => handlers.onResume());
    click(this.el.btnRestart, () => handlers.onRestart());
    click(this.el.btnPauseInventory, () => handlers.onOpenInventory());
    click(this.el.btnPauseBrewing, () => handlers.onOpenBrewing());
    click(this.el.btnPauseMap, () => handlers.onOpenRealmMap());
    click(this.el.btnPauseLore, () => handlers.onOpenLoreCodex());
    click(this.el.btnMapLore, () => handlers.onOpenLoreCodex());
    click(this.el.btnPauseSettings, () => this.openSettings('pause'));

    this._onUsePotionSlot = handlers.onUsePotionSlot;
    this._buildPotionBelt();
    click(this.el.btnQuitMenu, () => handlers.onQuitToMenu());
    click(this.el.btnResetSave, () => {
      if (window.confirm('Reset all saved progress, victories, and essence? Graphics settings will be kept.')) {
        handlers.onResetSave();
      }
    });

    click(this.el.btnCloseSettings, () => this.closeSettings());
    click(this.el.btnEndNext, () => handlers.onNextLevel());
    click(this.el.btnEndRetry, () => handlers.onRestart());
    click(this.el.btnEndMap, () => handlers.onOpenRealmMap());
    click(this.el.btnEndMenu, () => handlers.onQuitToMenu());

    // Difficulty buttons (main menu + settings)
    const bindDiffGroup = (container) => {
      if (!container) return;
      container.querySelectorAll('[data-diff]').forEach((btn) => {
        btn.addEventListener('click', () => {
          handlers.onUiClick();
          const diff = btn.dataset.diff;
          handlers.onSelectDifficulty(diff);
          this._highlightDifficulty(diff);
        });
      });
    };
    bindDiffGroup(this.el.menuDifficulty);
    bindDiffGroup(this.el.settingDifficulty);

    // Graphics preset buttons
    if (this.el.settingPreset) {
      this.el.settingPreset.querySelectorAll('[data-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          handlers.onUiClick();
          const preset = btn.dataset.preset;
          handlers.onSelectPreset(preset);
          this._highlightPreset(preset);
        });
      });
    }

    if (this.el.settingVolume) {
      this.el.settingVolume.addEventListener('input', (e) => {
        const pct = Number(e.target.value);
        this.el.settingVolumeVal.textContent = `${pct}%`;
        handlers.onSettingsPatch({ volume: pct / 100 });
      });
    }

    if (this.el.settingShake) {
      this.el.settingShake.addEventListener('change', (e) => {
        handlers.onSettingsPatch({ screenShake: e.target.checked });
      });
    }

    if (this.el.settingFps) {
      this.el.settingFps.addEventListener('change', (e) => {
        handlers.onSettingsPatch({ showFps: e.target.checked });
        this.el.fpsCounter.classList.toggle('hidden', !e.target.checked);
      });
    }

    if (this.el.settingTouchForce) {
      this.el.settingTouchForce.addEventListener('change', (e) => {
        handlers.onSettingsPatch({ forceTouchControls: e.target.checked });
      });
    }
  }

  syncSettingsUi(saveState) {
    this._highlightDifficulty(saveState.difficulty);
    this._highlightPreset(saveState.settings.graphicsPreset);

    const volPct = Math.round((saveState.settings.volume ?? 0.7) * 100);
    if (this.el.settingVolume) this.el.settingVolume.value = String(volPct);
    if (this.el.settingVolumeVal) this.el.settingVolumeVal.textContent = `${volPct}%`;
    if (this.el.settingShake) this.el.settingShake.checked = Boolean(saveState.settings.screenShake);
    if (this.el.settingFps) this.el.settingFps.checked = Boolean(saveState.settings.showFps);
    if (this.el.settingTouchForce) {
      this.el.settingTouchForce.checked = Boolean(saveState.settings.forceTouchControls);
    }
    this.el.fpsCounter.classList.toggle('hidden', !saveState.settings.showFps);
  }

  _highlightDifficulty(diff) {
    document.querySelectorAll('[data-diff]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.diff === diff);
    });
  }

  _highlightPreset(presetId) {
    if (this.el.settingPreset) {
      this.el.settingPreset.querySelectorAll('[data-preset]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.preset === presetId);
      });
    }
    const cfg = GRAPHICS_PRESETS[presetId] || GRAPHICS_PRESETS.medium;
    if (this.el.settingPresetDesc) {
      this.el.settingPresetDesc.textContent = cfg.description;
    }
  }

  isSettingsOpen() {
    return Boolean(this.el.settingsModal && !this.el.settingsModal.classList.contains('hidden'));
  }

  _initOrientationAndFullscreen() {
    const onResizeOrRotate = () => this.updateOrientationGuard();
    window.addEventListener('resize', onResizeOrRotate);
    window.addEventListener('orientationchange', onResizeOrRotate);
    document.addEventListener('fullscreenchange', () => {
      this._syncFullscreenButtons();
      this.updateOrientationGuard();
    });
    document.addEventListener('webkitfullscreenchange', () => {
      this._syncFullscreenButtons();
      this.updateOrientationGuard();
    });
    this.updateOrientationGuard();
    this._syncFullscreenButtons();
  }

  _isMobileTouch() {
    const hasTouch = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
    const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    return (hasTouch || coarse) && Math.min(window.innerWidth, window.innerHeight) <= 920;
  }

  isRotateLocked() {
    return this._isMobileTouch() && window.innerHeight > window.innerWidth;
  }

  updateOrientationGuard() {
    if (!this.el.rotateOverlay) return;
    const locked = this.isRotateLocked();
    this.el.rotateOverlay.classList.toggle('hidden', !locked);
  }

  isFullscreen() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  async toggleFullscreen(forceEnter = false) {
    const root = document.documentElement;
    try {
      if (!forceEnter && this.isFullscreen()) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
      } else if (!this.isFullscreen()) {
        if (root.requestFullscreen) await root.requestFullscreen();
        else if (root.webkitRequestFullscreen) await root.webkitRequestFullscreen();
        else {
          this.showToast('Fullscreen is not supported in this browser.');
          return;
        }
        if (this._isMobileTouch() && screen.orientation && typeof screen.orientation.lock === 'function') {
          screen.orientation.lock('landscape').catch(() => {});
        }
      }
    } catch {
      this.showToast('Fullscreen could not be toggled on this browser.');
    }
    this._syncFullscreenButtons();
    this.updateOrientationGuard();
  }

  _syncFullscreenButtons() {
    const active = this.isFullscreen();
    if (this.el.btnFullscreenHud) {
      this.el.btnFullscreenHud.textContent = active ? '✕' : '⛶';
      this.el.btnFullscreenHud.title = active ? 'Exit Fullscreen' : 'Enter Fullscreen';
      this.el.btnFullscreenHud.classList.toggle('locked', active);
    }
    if (this.el.btnMenuFullscreen) {
      this.el.btnMenuFullscreen.textContent = active ? '✕ Exit Fullscreen' : '⛶ Fullscreen';
    }
  }

  isAnyOverlayOpen() {
    const overlays = [
      this.el.mainMenu,
      this.el.pauseMenu,
      this.el.settingsModal,
      this.el.endModal,
      this.el.inventoryModal,
      this.el.brewingModal,
      this.el.realmMapModal,
      this.el.dialogueModal,
      this.el.loreModal,
      this.el.choiceModal,
      this.el.rotateOverlay
    ];
    return overlays.some((node) => node && !node.classList.contains('hidden'));
  }

  hideReticle() {
    if (this.el.reticle) this.el.reticle.classList.add('hidden');
  }

  showMainMenu(saveState) {
    this.el.mainMenu.classList.remove('hidden');
    this.el.hud.classList.add('hidden');
    this.el.pauseMenu.classList.add('hidden');
    this.el.settingsModal.classList.add('hidden');
    this.el.endModal.classList.add('hidden');
    if (this.el.inventoryModal) this.el.inventoryModal.classList.add('hidden');
    if (this.el.brewingModal) this.el.brewingModal.classList.add('hidden');
    if (this.el.realmMapModal) this.el.realmMapModal.classList.add('hidden');
    if (this.el.dialogueModal) this.el.dialogueModal.classList.add('hidden');
    if (this.el.loreModal) this.el.loreModal.classList.add('hidden');
    if (this.el.choiceModal) this.el.choiceModal.classList.add('hidden');
    if (this.el.damageVignette) this.el.damageVignette.classList.remove('low-hp', 'hit');
    this.el.reticle.classList.add('hidden');

    const hasProg =
      saveState.hasStarted ||
      saveState.progress.victories > 0 ||
      saveState.player.essence > 0;

    this.el.btnContinue.classList.toggle('hidden', !hasProg);
    this.el.btnNewGame.textContent = hasProg ? 'Start Chapter I' : 'Begin Journey';

    const completedCount = (saveState.progress.completedLevels || []).length;
    const loreCount = (saveState.progress.loreFound || []).length;
    const endingObj = saveState.progress.ending ? ENDINGS[saveState.progress.ending] : null;
    const endingTag = endingObj ? ` · Ending: ${endingObj.title}` : '';
    const presetLabel = (GRAPHICS_PRESETS[saveState.settings.graphicsPreset] || GRAPHICS_PRESETS.medium).label;
    if (hasProg) {
      this.el.menuSaveInfo.textContent =
        `Stages: ${completedCount}/18 · Shards: ${saveState.progress.shards.length}/6 · Lore: ${loreCount}/12 · Essence: ${saveState.player.essence}${endingTag} · Graphics: ${presetLabel}`;
    } else {
      this.el.menuSaveInfo.textContent = `Auto-selected Graphics Preset: ${presetLabel}`;
    }

    this.syncSettingsUi(saveState);
  }

  showGameplayHud() {
    this.el.mainMenu.classList.add('hidden');
    this.el.pauseMenu.classList.add('hidden');
    this.el.settingsModal.classList.add('hidden');
    this.el.endModal.classList.add('hidden');
    if (this.el.inventoryModal) this.el.inventoryModal.classList.add('hidden');
    if (this.el.brewingModal) this.el.brewingModal.classList.add('hidden');
    if (this.el.realmMapModal) this.el.realmMapModal.classList.add('hidden');
    if (this.el.dialogueModal) this.el.dialogueModal.classList.add('hidden');
    if (this.el.loreModal) this.el.loreModal.classList.add('hidden');
    if (this.el.choiceModal) this.el.choiceModal.classList.add('hidden');
    this.el.hud.classList.remove('hidden');
  }

  showPauseMenu() {
    this.el.pauseMenu.classList.remove('hidden');
    this.el.reticle.classList.add('hidden');
  }

  hidePauseMenu() {
    this.el.pauseMenu.classList.add('hidden');
    this.el.settingsModal.classList.add('hidden');
  }

  openSettings(returnTarget) {
    this.settingsReturnTarget = returnTarget;
    this.el.settingsModal.classList.remove('hidden');
    if (returnTarget === 'pause') {
      this.el.pauseMenu.classList.add('hidden');
    }
  }

  closeSettings() {
    this.el.settingsModal.classList.add('hidden');
    if (this.settingsReturnTarget === 'pause') {
      this.el.pauseMenu.classList.remove('hidden');
    }
  }

  syncLevelHeader(levelData, dragon) {
    this.el.levelBanner.textContent = `${levelData.subtitle} · ${levelData.name}`;
    if (dragon) {
      this._bossTrailPct = 100;
      if (this.el.bossHpTrail) this.el.bossHpTrail.style.width = '100%';
      this.el.bossBarWrap.classList.remove('hidden');
      if (this.el.objectiveBar) this.el.objectiveBar.classList.add('hidden');
      if (this.el.objectiveMeterWrap) this.el.objectiveMeterWrap.classList.add('hidden');
      this.el.bossName.textContent = dragon.data.name;
      this.el.bossTitle.textContent = dragon.data.title;
      const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : 'None');
      this._hudCache.bWeak = '';
      this._hudCache.bResist = '';
      this._hudCache.bShieldShow = false;
      if (this.el.bossShieldWrap) this.el.bossShieldWrap.classList.add('hidden');
      if (this.el.bossWeakBadge) {
        this.el.bossWeakBadge.textContent = 'Weak: ' + cap(dragon.activeWeakness || dragon.data.weakness);
      }
      if (this.el.bossResistBadge) {
        this.el.bossResistBadge.textContent = 'Resists: ' + cap(dragon.activeResistance || dragon.data.resistance);
      }
      if (this.el.bossHitFeedback) {
        this.el.bossHitFeedback.classList.add('hidden');
      }
    } else {
      this.el.bossBarWrap.classList.add('hidden');
      if (this.el.objectiveBar) this.el.objectiveBar.classList.remove('hidden');
    }
  }

  _buildPotionBelt() {
    if (!this.el.potionBelt) return;
    this.el.potionBelt.innerHTML = '';
    this._potionSlotEls = [];
    POTION_ORDER.forEach((potId, idx) => {
      const p = POTIONS[potId];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'potion-slot-btn';
      btn.title = p.name + ' (' + p.hotkey + ')';
      btn.innerHTML =
        '<span class="potion-slot-key">' + p.hotkey + '</span>' +
        '<span class="potion-slot-flask">' + getPotionIconSvg(potId, 24) + '</span>' +
        '<span class="potion-slot-count" style="color:' + p.color + '">0</span>';
      btn.addEventListener('click', () => {
        if (this._onUsePotionSlot) this._onUsePotionSlot(idx);
      });
      this.el.potionBelt.appendChild(btn);
      this._potionSlotEls.push({ btn, countEl: btn.querySelector('.potion-slot-count'), potId });
    });
  }

  _setTextIfChanged(key, el, val) {
    if (!el || this._hudCache[key] === val) return;
    this._hudCache[key] = val;
    el.textContent = val;
  }

  _setWidthIfChanged(key, el, pctStr) {
    if (!el || this._hudCache[key] === pctStr) return;
    this._hudCache[key] = pctStr;
    el.style.width = pctStr;
  }

  updateHud({ player, dragon, lockOnEnabled, fps, showFps, saveState, buffPills = [], objectiveText = '', portalReady = false, objectiveMeter = null }) {
    if (this._hudCache.showFps !== showFps) {
      this._hudCache.showFps = showFps;
      this.el.fpsCounter.classList.toggle('hidden', !showFps);
    }
    if (showFps) {
      this._setTextIfChanged('fps', this.el.fpsCounter, `${fps} FPS`);
    }

    // Player vitals
    const hpPct = (player.hp / Math.max(1, player.maxHp)) * 100;
    const mpPct = (player.mana / Math.max(1, player.maxMana)) * 100;
    const dodgeReadyPct = player.dodgeCooldown <= 0
      ? 100
      : (1 - player.dodgeCooldown / player.dodgeCooldownDuration) * 100;

    this._setWidthIfChanged('hpW', this.el.hpFill, `${hpPct.toFixed(1)}%`);
    const isLowHp = player.alive && hpPct <= 25;
    if (this.el.damageVignette && this._hudCache.lowHp !== isLowHp) {
      this._hudCache.lowHp = isLowHp;
      this.el.damageVignette.classList.toggle('low-hp', isLowHp);
    }
    if (this.el.shieldFill) {
      const shPct = Math.min(100, (player.shieldHp / Math.max(1, player.maxHp)) * 100);
      this._setWidthIfChanged('shW', this.el.shieldFill, `${shPct.toFixed(1)}%`);
    }
    const shText = player.shieldHp > 0 ? ` (+${Math.ceil(player.shieldHp)})` : '';
    this._setTextIfChanged('hpTxt', this.el.hpText, `${Math.ceil(player.hp)} / ${player.maxHp} HP${shText}`);

    if (saveState && this._potionSlotEls) {
      const pots = saveState.player.potions || {};
      for (const slot of this._potionSlotEls) {
        const qty = pots[slot.potId] || 0;
        const k = 'pot_' + slot.potId;
        if (this._hudCache[k] !== qty) {
          this._hudCache[k] = qty;
          slot.countEl.textContent = String(qty);
          slot.btn.disabled = qty <= 0;
        }
      }
    }

    this._setWidthIfChanged('mpW', this.el.manaFill, `${mpPct.toFixed(1)}%`);
    this._setTextIfChanged('mpTxt', this.el.manaText, `${Math.floor(player.mana)} / ${player.maxMana} MP`);
    this._setWidthIfChanged('stW', this.el.staminaFill, `${Math.max(0, Math.min(100, dodgeReadyPct)).toFixed(1)}%`);

    // Touch Dodge & Wand buttons
    if (this.el.btnTouchDodge) {
      const dodgeCool = player.dodgeCooldown > 0.05;
      const dTxt = dodgeCool ? `${player.dodgeCooldown.toFixed(1)}s` : 'DODGE';
      this._setTextIfChanged('tDodgeTxt', this.el.btnTouchDodge, dTxt);
      if (this._hudCache.tDodgeCool !== dodgeCool) {
        this._hudCache.tDodgeCool = dodgeCool;
        this.el.btnTouchDodge.classList.toggle('cooling', dodgeCool);
      }
    }
    if (this.el.btnTouchWand && saveState) {
      const canSwap = (saveState.player.unlockedWands || []).length > 1;
      if (this._hudCache.tWandSwap !== canSwap) {
        this._hudCache.tWandSwap = canSwap;
        this.el.btnTouchWand.disabled = !canSwap;
      }
    }

    // Wand card
    const primary = player.getPrimarySpell();
    const special = player.getSpecialSpell();
    if (this.el.wandHudIcon && this._lastHudWandId !== player.wandId) {
      this._lastHudWandId = player.wandId;
      this.el.wandHudIcon.innerHTML = getWandIconSvg(player.wandId, 22);
    }
    this._setTextIfChanged('wandName', this.el.wandName, player.wandData.name);
    this._setTextIfChanged('wandElem', this.el.wandElement, player.wandData.element.toUpperCase());
    const cdMult = player.runeMods ? player.runeMods.cooldownMult : 1.0;

    if (primary) {
      this._setTextIfChanged('pName', this.el.primaryName, primary.name);
      const cooling = player.primaryCooldown > 0.02;
      const pTxt = cooling ? `${player.primaryCooldown.toFixed(1)}s` : `${player.getSpellManaCost(primary)} MP`;
      this._setTextIfChanged('pCdTxt', this.el.primaryCd, pTxt);
      if (this._hudCache.pCool !== cooling) {
        this._hudCache.pCool = cooling;
        this.el.primaryCd.classList.toggle('cooling', cooling);
        if (this.el.primaryCdBar) this.el.primaryCdBar.classList.toggle('cooling', cooling);
      }
      if (this.el.primaryCdBar) {
        const total = Math.max(0.05, primary.cooldown * cdMult);
        const pct = cooling ? Math.max(0, Math.min(100, (1 - player.primaryCooldown / total) * 100)) : 100;
        this._setWidthIfChanged('pBar', this.el.primaryCdBar, pct.toFixed(1) + '%');
      }
    }

    if (special) {
      this._setTextIfChanged('sName', this.el.specialName, special.name);
      const cooling = player.specialCooldown > 0.02;
      const sTxt = cooling ? `${player.specialCooldown.toFixed(1)}s` : `${player.getSpellManaCost(special)} MP`;
      this._setTextIfChanged('sCdTxt', this.el.specialCd, sTxt);
      if (this._hudCache.sCool !== cooling) {
        this._hudCache.sCool = cooling;
        this.el.specialCd.classList.toggle('cooling', cooling);
        if (this.el.specialCdBar) this.el.specialCdBar.classList.toggle('cooling', cooling);
        if (this.el.btnTouchSpecial) this.el.btnTouchSpecial.classList.toggle('cooling', cooling);
      }
      if (this.el.specialCdBar) {
        const total = Math.max(0.05, special.cooldown * cdMult);
        const pct = cooling ? Math.max(0, Math.min(100, (1 - player.specialCooldown / total) * 100)) : 100;
        this._setWidthIfChanged('sBar', this.el.specialCdBar, pct.toFixed(1) + '%');
      }
      if (this.el.btnTouchSpecial) {
        const shortLabels = {
          solar_flare: 'FLARE',
          permafrost_nova: 'NOVA',
          tempest_chain: 'CHAIN',
          verdant_sanctuary: 'ROOT',
          mirage_step: 'BLINK',
          aegis_prism: 'PRISM'
        };
        const tSpec = cooling ? `${player.specialCooldown.toFixed(1)}s` : (shortLabels[special.id] || 'SPELL');
        this._setTextIfChanged('tSpecTxt', this.el.btnTouchSpecial, tSpec);
      }
    }

    // Lock-on indicator
    if (this._hudCache.lockOn !== lockOnEnabled) {
      this._hudCache.lockOn = lockOnEnabled;
      this.el.btnLockOnHud.classList.toggle('locked', lockOnEnabled);
      this.el.lockOnStateText.textContent = lockOnEnabled ? 'Locked' : 'Free';
      if (this.el.btnTouchLock) {
        this.el.btnTouchLock.classList.toggle('active-lock', lockOnEnabled);
      }
    }

    const pills = buffPills.map((b) => `<span class="status-pill ${b.kind}">${b.text}</span>`);

    if (dragon) {
      const bPct = (dragon.hp / Math.max(1, dragon.maxHp)) * 100;
      this._setWidthIfChanged('bHpW', this.el.bossHpFill, `${bPct.toFixed(2)}%`);
      if (this.el.bossHpTrail) {
        if (typeof this._bossTrailPct !== 'number' || bPct > this._bossTrailPct) {
          this._bossTrailPct = bPct;
        } else {
          this._bossTrailPct += (bPct - this._bossTrailPct) * 0.08;
        }
        this._setWidthIfChanged('bTrailW', this.el.bossHpTrail, `${this._bossTrailPct.toFixed(2)}%`);
      }
      this._setTextIfChanged('bHpTxt', this.el.bossHpText, `${Math.ceil(dragon.hp)} / ${dragon.maxHp}`);
      this._setTextIfChanged('bPhase', this.el.bossPhaseBadge, dragon.phase.label);

      // Live weakness & resistance badges (update dynamically during mid-fight shield swaps)
      const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : 'None');
      const weakLabel = 'Weak: ' + cap(dragon.activeWeakness || dragon.data.weakness);
      const resistLabel = 'Resists: ' + cap(dragon.activeResistance || dragon.data.resistance);
      this._setTextIfChanged('bWeak', this.el.bossWeakBadge, weakLabel);
      this._setTextIfChanged('bResist', this.el.bossResistBadge, resistLabel);

      // Boss Elemental Ward Shield bar
      const hasShield = dragon.shieldHp > 0 && dragon.shieldMaxHp > 0;
      if (this.el.bossShieldWrap) {
        if (this._hudCache.bShieldShow !== hasShield) {
          this._hudCache.bShieldShow = hasShield;
          this.el.bossShieldWrap.classList.toggle('hidden', !hasShield);
        }
        if (hasShield) {
          const sPct = (dragon.shieldHp / Math.max(1, dragon.shieldMaxHp)) * 100;
          this._setWidthIfChanged('bShW', this.el.bossShieldFill, `${sPct.toFixed(1)}%`);
          this._setTextIfChanged(
            'bShTxt',
            this.el.bossShieldText,
            `🛡 ${dragon.shieldWardName} · ${Math.ceil(dragon.shieldHp)} / ${dragon.shieldMaxHp} (Use ${cap(dragon.activeWeakness)})`
          );
          if (this._hudCache.bShCol !== dragon.shieldColorHex && this.el.bossShieldFill) {
            this._hudCache.bShCol = dragon.shieldColorHex;
            this.el.bossShieldFill.style.background = dragon.shieldColorHex || '#67d8ff';
          }
        }
      }

      const isStagger = dragon.staggerTimer > 0;
      const warn = dragon.warningText
        ? (isStagger ? dragon.warningText : `⚠ ${dragon.warningText}`)
        : '';
      if (this._hudCache.bWarn !== warn) {
        this._hudCache.bWarn = warn;
        this.el.bossWarning.classList.toggle('hidden', !warn);
        this.el.bossWarning.classList.toggle('stagger', isStagger);
        if (warn) this.el.bossWarning.textContent = warn;
      }

      if (dragon.burnTimer > 0) {
        pills.push(`<span class="status-pill">🔥 Burn (${dragon.burnTimer.toFixed(1)}s)</span>`);
      }
      if (dragon.freezeTimer > 0) {
        pills.push(`<span class="status-pill frost">❄ Frozen (${dragon.freezeTimer.toFixed(1)}s)</span>`);
      } else if (dragon.slowTimer > 0) {
        pills.push(`<span class="status-pill frost">❄ Chilled (${dragon.slowTimer.toFixed(1)}s)</span>`);
      }
      if (dragon.rootTimer > 0) {
        pills.push(`<span class="status-pill root">🌿 Rooted (${dragon.rootTimer.toFixed(1)}s)</span>`);
      }
    } else if (this.el.objectiveBar && objectiveText) {
      this._setTextIfChanged('objTxt', this.el.objectiveBar, objectiveText);
      if (this._hudCache.portalReady !== Boolean(portalReady)) {
        this._hudCache.portalReady = Boolean(portalReady);
        this.el.objectiveBar.classList.toggle('ready', Boolean(portalReady));
      }
      if (this.el.objectiveMeterWrap) {
        const showMeter = Boolean(objectiveMeter);
        if (this._hudCache.showMeter !== showMeter) {
          this._hudCache.showMeter = showMeter;
          this.el.objectiveMeterWrap.classList.toggle('hidden', !showMeter);
        }
        if (showMeter) {
          this._setWidthIfChanged('objMeterW', this.el.objectiveMeterFill, Math.max(0, Math.min(100, objectiveMeter.pct)).toFixed(1) + '%');
          this._setTextIfChanged('objMeterTxt', this.el.objectiveMeterLabel, objectiveMeter.label);
          if (this._hudCache.objMeterKind !== objectiveMeter.kind) {
            this._hudCache.objMeterKind = objectiveMeter.kind;
            this.el.objectiveMeterFill.className = 'bar-fill obj-fill ' + (objectiveMeter.kind || '');
          }
        }
      }
    }

    const statusHtml = pills.join('');
    if (this._hudCache.statusHtml !== statusHtml) {
      this._hudCache.statusHtml = statusHtml;
      this.el.statusEffects.innerHTML = statusHtml;
    }
  }

  updateReticle(x, y, visible, locked) {
    this.el.reticle.classList.toggle('hidden', !visible);
    if (!visible) return;
    this.el.reticle.classList.toggle('locked', locked);
    this.el.reticle.style.left = `${x}px`;
    this.el.reticle.style.top = `${y}px`;
  }

  showEndScreen({
    victory,
    runTime,
    damageDealt,
    hpRemaining,
    difficulty,
    rewardEssence,
    levelName = '',
    isBoss = true,
    bossName = 'Guardian',
    nextLevelName = '',
    endingTitle = '',
    endingSummary = '',
    unlockedRewards = [],
    failReason = ''
  }) {
    this.el.endModal.classList.remove('hidden');
    this.el.reticle.classList.add('hidden');

    if (this.el.endRewards) {
      if (victory && Array.isArray(unlockedRewards) && unlockedRewards.length > 0) {
        this.el.endRewards.innerHTML = unlockedRewards
          .map((item) => `<span class="reward-chip">${item}</span>`)
          .join('');
        this.el.endRewards.classList.remove('hidden');
      } else {
        this.el.endRewards.innerHTML = '';
        this.el.endRewards.classList.add('hidden');
      }
    }

    if (this.el.btnEndNext) {
      const showNext = Boolean(victory && nextLevelName);
      this.el.btnEndNext.classList.toggle('hidden', !showNext);
      if (showNext) this.el.btnEndNext.textContent = `Next: ${nextLevelName}`;
    }

    if (victory && endingTitle) {
      this.el.endTitle.textContent = endingTitle;
      this.el.endSubtitle.textContent = endingSummary;
    } else {
      this.el.endTitle.textContent = victory
        ? (isBoss ? `${bossName} Cleansed` : `${levelName || 'Stage'} Cleared`)
        : 'Fallen in the Realm';
      this.el.endSubtitle.textContent = victory
        ? (isBoss
            ? `The Elder Rune shard resonates as ${bossName} yields. Progress saved.`
            : 'You crossed the Realm Portal and pushed deeper into the fractured realms. Progress saved.')
        : (failReason || 'Watch ground telegraphs and press Space (or Dodge) right before impact.');
    }

    this.el.endStats.innerHTML = `
      <div class="stat-card"><span>Time</span><strong>${runTime.toFixed(1)}s</strong></div>
      <div class="stat-card"><span>Damage Dealt</span><strong>${damageDealt}</strong></div>
      <div class="stat-card"><span>HP Remaining</span><strong>${hpRemaining}</strong></div>
      <div class="stat-card"><span>${victory ? 'Essence Gained' : 'Difficulty'}</span><strong>${victory ? `+${rewardEssence}` : difficulty}</strong></div>
    `;
  }

  flashBossAffinity(isWeakness, isResistance, customText = '') {
    if (!this.el.bossHitFeedback || (!isWeakness && !isResistance && !customText)) return;
    const el = this.el.bossHitFeedback;
    el.textContent = customText || (isWeakness ? '✦ WEAKNESS +60%' : '🛡 RESISTED -65%');
    el.className = 'affinity-feedback ' + (isWeakness ? 'weak' : 'resist');
    clearTimeout(this._affinityTimer);
    this._affinityTimer = setTimeout(() => {
      if (this.el.bossHitFeedback) this.el.bossHitFeedback.classList.add('hidden');
    }, customText ? 1500 : 950);
  }

  spawnFloatingText(x, y, text, kind = 'normal') {
    if (!this.el.combatTextLayer) return;
    if (!this._ftPool) {
      this._ftPool = [];
      this._ftCursor = 0;
      for (let i = 0; i < 20; i++) {
        const node = document.createElement('div');
        node.className = 'float-num hidden';
        this.el.combatTextLayer.appendChild(node);
        this._ftPool.push(node);
      }
    }
    const el = this._ftPool[this._ftCursor];
    this._ftCursor = (this._ftCursor + 1) % this._ftPool.length;

    const jitterX = (Math.random() - 0.5) * 34;
    const jitterY = (Math.random() - 0.5) * 14;
    el.textContent = text;
    el.style.left = Math.round(x + jitterX) + 'px';
    el.style.top = Math.round(y + jitterY) + 'px';
    el.className = 'float-num ' + kind;
    void el.offsetWidth;
    el.classList.add('anim');
  }

  flashDamageVignette() {
    if (!this.el.damageVignette) return;
    this.el.damageVignette.classList.remove('hit');
    void this.el.damageVignette.offsetWidth;
    this.el.damageVignette.classList.add('hit');
    clearTimeout(this._vignetteTimer);
    this._vignetteTimer = setTimeout(() => {
      if (this.el.damageVignette) this.el.damageVignette.classList.remove('hit');
    }, 340);
  }

  showChapterBanner(chapterNum, realmName, stageName) {
    if (!this.el.chapterBanner) return;
    const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI'];
    if (this.el.chapterBannerKicker) {
      this.el.chapterBannerKicker.textContent = 'CHAPTER ' + (numerals[chapterNum - 1] || chapterNum);
    }
    if (this.el.chapterBannerTitle) this.el.chapterBannerTitle.textContent = realmName;
    if (this.el.chapterBannerSub) this.el.chapterBannerSub.textContent = stageName;
    this.el.chapterBanner.classList.remove('hidden');
    clearTimeout(this._chapterBannerTimer);
    this._chapterBannerTimer = setTimeout(() => {
      if (this.el.chapterBanner) this.el.chapterBanner.classList.add('hidden');
    }, 3200);
  }

  showToast(message) {
    if (!this.el.toastContainer) return;
    const div = document.createElement('div');
    div.className = 'toast';
    div.textContent = message;
    this.el.toastContainer.appendChild(div);
    setTimeout(() => div.remove(), 2500);
  }
}
