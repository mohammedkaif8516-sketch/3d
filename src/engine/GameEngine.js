import * as THREE from 'three';
import { BIOMES, CAMPAIGN_ORDER, DIFFICULTIES, LEVELS } from '../data/levels.js';
import { ExplorationManager } from '../world/ExplorationManager.js';
import { RealmHazardManager } from '../world/RealmHazardManager.js';
import { StorySystem } from '../systems/StorySystem.js';
import { DRAGONS } from '../data/dragons.js';
import { WANDS, WAND_ORDER } from '../data/wands.js';
import { RUNES, RUNE_ORDER } from '../data/runes.js';
import { INGREDIENT_ORDER, POTION_ORDER } from '../data/potions.js';
import { SPELLS } from '../data/spells.js';
import { RuneSystem } from '../systems/RuneSystem.js';
import { PotionSystem } from '../systems/PotionSystem.js';
import { createDecoyMesh, createLightningBoltMesh } from './ProceduralAssets.js';
import { getPresetConfig } from './GraphicsSettings.js';
import { Renderer } from './Renderer.js';
import { CameraRig } from './CameraRig.js';
import { InputManager } from './InputManager.js';
import { ParticleSystem } from './ParticleSystem.js';
import { ArenaBuilder } from '../world/ArenaBuilder.js';
import { Player } from '../entities/Player.js';
import { Dragon } from '../entities/Dragon.js';
import { Projectile } from '../entities/Projectile.js';

export class GameEngine {
  constructor({ canvas, audio, saveManager, saveState, ui, inventoryUI, brewingUI, realmMapUI, dialogueUI }) {
    this.canvas = canvas;
    this.audio = audio;
    this.saveManager = saveManager;
    this.saveState = saveState;
    this.ui = ui;
    this.inventoryUI = inventoryUI;
    this.brewingUI = brewingUI;
    this.realmMapUI = realmMapUI;
    this.dialogueUI = dialogueUI;
    this.storySystem = new StorySystem();
    this.runeSystem = new RuneSystem();
    this.potionSystem = new PotionSystem();
    this.activeDecoy = null;
    this.activeFxMeshes = [];
    this.modalOpen = null;
    this.modalReturnToPause = false;
    this.resumeGraceTimer = 0;
    this._wasRotateFrozen = false;

    this.presetConfig = getPresetConfig(saveState.settings.graphicsPreset);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      54,
      Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight),
      0.2,
      this.presetConfig.drawDistance
    );

    this.renderer = new Renderer(canvas, this.scene, this.camera, this.presetConfig);
    this.cameraRig = new CameraRig(this.camera);
    this.cameraRig.setScreenShakeEnabled(saveState.settings.screenShake);

    this.input = new InputManager(canvas);
    this.particles = new ParticleSystem(this.scene, this.presetConfig);
    this.arena = new ArenaBuilder(this.scene);
    this.exploration = new ExplorationManager(this.scene);
    this.hazards = new RealmHazardManager(this.scene);

    this.player = new Player(this.scene, saveState.player.equippedWand);
    this.dragon = null;
    this.projectiles = [];

    this.mode = 'menu'; // menu | playing | paused | ended
    this.modalReturnMode = 'playing';
    this.nextLevelId = null;
    const savedLvl = saveState.progress && saveState.progress.currentLevelId;
    this.currentLevel = LEVELS[savedLvl] || LEVELS.forest_exp_1;
    this.currentBiome = BIOMES[this.currentLevel.biomeId];
    this.difficulty = DIFFICULTIES[saveState.difficulty] || DIFFICULTIES.normal;

    this.lockOnEnabled = true;
    this.elapsed = 0;
    this.runTime = 0;
    this.damageDealtTotal = 0;
    this.ambientTimer = 0;

    this._lastFrameTime = performance.now();
    this._rafId = null;
    this._moveVec = new THREE.Vector3();

    this._loadLevel(this.currentLevel.id);

    window.addEventListener('resize', () => this.renderer.resize());
  }

  _loadLevel(levelId) {
    this._clearProjectiles();
    if (this.dragon) {
      this.dragon.dispose();
      this.dragon = null;
    }
    this.exploration.clear();

    this.currentLevel = LEVELS[levelId] || LEVELS.forest_exp_1;
    this.currentBiome = BIOMES[this.currentLevel.biomeId] || BIOMES.enchanted_forest;
    this.difficulty = DIFFICULTIES[this.saveState.difficulty] || DIFFICULTIES.normal;

    this.arena.build(this.currentLevel, this.currentBiome, this.presetConfig);
    this.hazards.loadLevel(
      this.currentLevel,
      this.currentBiome,
      this.difficulty,
      this.arena.getPillars(),
      this.presetConfig
    );
    this.particles.clear();

    this._clearTempWorldFx();
    this.potionSystem.resetBuffs();
    this._syncPlayerWand();
    this.player.reset(this.currentLevel.playerSpawn, this.difficulty);
    const dynLights = this.presetConfig.dynamicLights !== false;
    this.player.setDynamicLightEnabled(dynLights);

    if (this.currentLevel.type === 'boss' && this.currentLevel.dragonId && DRAGONS[this.currentLevel.dragonId]) {
      const dragonData = DRAGONS[this.currentLevel.dragonId];
      this.dragon = new Dragon(this.scene, dragonData, this.difficulty);
      this.dragon.reset(this.currentLevel.dragonSpawn, this.difficulty);
      this.dragon.setDynamicLightEnabled(dynLights);
      this.dragon.setPlayerWandElements(this._getUnlockedWandElements());
    } else {
      this.exploration.loadLevel(this.currentLevel, this.currentBiome, this.difficulty, this.saveState);
    }

    this.runTime = 0;
    this.damageDealtTotal = 0;
    this.lockOnEnabled = true;

    const focusPos = this.dragon
      ? this.dragon.position
      : new THREE.Vector3(0, 1.5, -10);
    this.cameraRig.snapTo(this.player.position, focusPos);
    this.ui.syncLevelHeader(this.currentLevel, this.dragon);
  }

  startRun(levelId = 'forest_exp_1') {
    const targetId = LEVELS[levelId] ? levelId : 'forest_exp_1';
    this.closeModals(false);
    this.audio.unlock();
    this.saveState.hasStarted = true;
    this.saveState.progress.currentLevelId = targetId;
    if (!this.saveState.progress.unlockedLevels.includes(targetId)) {
      this.saveState.progress.unlockedLevels.push(targetId);
    }
    this.saveManager.save(this.saveState);

    this._loadLevel(targetId);
    this.audio.startAmbient(this.currentBiome ? this.currentBiome.id : 'enchanted_forest');
    this.mode = 'playing';
    this.resumeGraceTimer = 0.5;
    this.input.setGameplayActive(true);
    this.input.updateTouchVisibility(this.saveState.settings.forceTouchControls);
    this.ui.showGameplayHud();
    this.ui.showChapterBanner(this.currentLevel.chapter || 1, this.currentBiome.name, this.currentLevel.name);

    const wName = this.player.wandData.name;
    if (this.dragon) {
      const dName = this.dragon.data.name;
      const weak = this.dragon.data.weakness
        ? this.dragon.data.weakness.charAt(0).toUpperCase() + this.dragon.data.weakness.slice(1)
        : '';
      this.ui.showToast(weak ? `${wName} ready · ${dName} is weak to ${weak}!` : `${wName} ready!`);
      this.audio.playDragonRoar();
    } else {
      this.ui.showToast(`${this.currentBiome.name} · ${this.exploration.getObjectiveHint()}`);
    }

    const introScene = this.storySystem.getIntroSceneForLevel(targetId, this.saveState);
    if (introScene && this.dialogueUI) {
      this.storySystem.markSceneSeen(this.saveState, introScene.id);
      this.saveManager.save(this.saveState);
      this._openStoryScene(introScene, null, true);
    }
  }

  continueRun() {
    const savedId = this.saveState.progress && this.saveState.progress.currentLevelId;
    this.startRun(LEVELS[savedId] ? savedId : 'forest_exp_1');
  }

  startNextLevel() {
    if (this.nextLevelId && LEVELS[this.nextLevelId]) {
      this.startRun(this.nextLevelId);
    } else {
      this.openRealmMap();
    }
  }

  restartRun() {
    this.startRun(this.currentLevel.id);
  }

  _getUnlockedWandElements() {
    const unlocked = (this.saveState.player && this.saveState.player.unlockedWands) || ['embertwig'];
    const elems = unlocked.map((id) => WANDS[id] && WANDS[id].element).filter(Boolean);
    return elems.length > 0 ? [...new Set(elems)] : ['fire'];
  }

  _syncPlayerWand() {
    const wid = this.saveState.player.equippedWand || 'embertwig';
    const lv = (this.saveState.player.wandLevels && this.saveState.player.wandLevels[wid]) || 1;
    const mods = this.runeSystem.computeModifiers(this.saveState, wid);
    this.player.equipWand(wid, lv, mods);
    if (this.dragon) {
      this.dragon.setPlayerWandElements(this._getUnlockedWandElements());
    }
  }

  openInventory() {
    if (this.mode === 'menu' || this.mode === 'ended' || this.ui.isSettingsOpen()) return;
    if (!this.modalOpen) {
      this.modalReturnToPause = this.mode === 'paused';
    }
    if (this.brewingUI) this.brewingUI.close();
    this.modalOpen = 'inventory';
    this.mode = 'paused';
    this.input.setGameplayActive(false);
    this.ui.hidePauseMenu();
    this.ui.hideReticle();
    if (this.inventoryUI) this.inventoryUI.open(this.saveState, this.runeSystem);
  }

  openBrewing() {
    if (this.mode === 'menu' || this.mode === 'ended' || this.ui.isSettingsOpen()) return;
    if (!this.modalOpen) {
      this.modalReturnToPause = this.mode === 'paused';
    }
    if (this.inventoryUI) this.inventoryUI.close();
    this.modalOpen = 'brewing';
    this.mode = 'paused';
    this.input.setGameplayActive(false);
    this.ui.hidePauseMenu();
    this.ui.hideReticle();
    if (this.brewingUI) this.brewingUI.open(this.saveState, this.potionSystem);
  }

  openRealmMap() {
    if (this.ui.isSettingsOpen()) return;
    if (!this.modalOpen) {
      this.modalReturnMode = this.mode;
      this.modalReturnToPause = this.mode === 'paused';
    }
    if (this.inventoryUI) this.inventoryUI.close();
    if (this.brewingUI) this.brewingUI.close();
    this.modalOpen = 'map';
    if (this.mode === 'playing') {
      this.mode = 'paused';
    }
    this.input.setGameplayActive(false);
    this.ui.hidePauseMenu();
    this.ui.hideReticle();
    if (this.realmMapUI) this.realmMapUI.open(this.saveState, this.currentLevel.id);
  }

  unlockAllRealms() {
    this.saveState.progress.unlockedLevels = [...CAMPAIGN_ORDER];
    this.saveManager.save(this.saveState);
    this.audio.playPickup();
    this.ui.showToast('All 6 Realms (18 Stages) unlocked!');
    if (this.realmMapUI && this.realmMapUI.isOpen) {
      this.realmMapUI.render(this.saveState, this.currentLevel.id);
    }
  }

  _openStoryScene(scene, onDone = null, resumeAfter = true) {
    if (!this.dialogueUI || !scene) {
      if (onDone) onDone();
      return;
    }
    this.input.setGameplayActive(false);
    this.ui.hideReticle();
    if (resumeAfter && this.mode === 'playing') {
      this.mode = 'paused';
    }
    this.dialogueUI.showScene(scene, this.storySystem, () => {
      if (resumeAfter && this.mode === 'paused') {
        this.mode = 'playing';
        this.resumeGraceTimer = 0.5;
        this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.55);
        this.input.setGameplayActive(true);
      }
      if (onDone) onDone();
    });
  }

  _openLorePickup(loreId) {
    const entry = this.storySystem.getLore(loreId);
    if (!this.dialogueUI || !entry) return;
    this.input.setGameplayActive(false);
    this.ui.hideReticle();
    if (this.mode === 'playing') {
      this.mode = 'paused';
    }
    this.dialogueUI.showLoreCard(entry, () => {
      if (this.mode === 'paused') {
        this.mode = 'playing';
        this.resumeGraceTimer = 0.5;
        this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.55);
        this.input.setGameplayActive(true);
      }
    });
  }

  openLoreCodex() {
    if (!this.dialogueUI || this.ui.isSettingsOpen()) return;
    const fromMap = this.modalOpen === 'map';
    const fromPause = !fromMap && this.mode === 'paused';
    if (this.realmMapUI) this.realmMapUI.close();
    if (this.inventoryUI) this.inventoryUI.close();
    if (this.brewingUI) this.brewingUI.close();
    this.ui.hidePauseMenu();
    this.ui.hideReticle();
    this.input.setGameplayActive(false);
    if (this.mode === 'playing') this.mode = 'paused';

    this.dialogueUI.showLoreCodex(this.saveState, this.storySystem, () => {
      if (fromMap) {
        this.openRealmMap();
      } else if (fromPause) {
        this.ui.showPauseMenu();
      } else if (this.mode === 'paused') {
        this.mode = 'playing';
        this.resumeGraceTimer = 0.5;
        this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.55);
        this.input.setGameplayActive(true);
      }
    });
  }

  _openFinalChoice(onChosen) {
    if (!this.dialogueUI) {
      if (onChosen) onChosen(null);
      return;
    }
    this.input.setGameplayActive(false);
    this.ui.hideReticle();
    this.dialogueUI.showFinalChoice(this.storySystem.getFinalChoice(), this.storySystem, (opt) => {
      if (onChosen) onChosen(opt);
    });
  }

  closeModals(allowResume = true) {
    if (this.inventoryUI) this.inventoryUI.close();
    if (this.brewingUI) this.brewingUI.close();
    if (this.realmMapUI) this.realmMapUI.close();
    if (this.dialogueUI) this.dialogueUI.hide();
    const hadModal = Boolean(this.modalOpen);
    const returnToPause = this.modalReturnToPause;
    const prevMode = this.modalReturnMode;
    this.modalOpen = null;
    this.modalReturnToPause = false;
    this.modalReturnMode = 'playing';
    if (hadModal && allowResume && this.mode === 'paused') {
      if (prevMode === 'menu' || prevMode === 'ended') {
        this.mode = prevMode;
      } else if (returnToPause) {
        this.ui.showPauseMenu();
      } else {
        this.mode = 'playing';
        this.resumeGraceTimer = 0.5;
        this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.55);
        this.input.setGameplayActive(true);
      }
    }
  }

  equipWand(wandId) {
    if (!this.saveState.player.unlockedWands.includes(wandId)) return;
    this.saveState.player.equippedWand = wandId;
    this._syncPlayerWand();
    this.saveManager.save(this.saveState);
    this.ui.showToast('Equipped ' + WANDS[wandId].name);
    if (this.inventoryUI && this.inventoryUI.isOpen) {
      this.inventoryUI.render(this.saveState, this.runeSystem);
    }
  }

  cycleWand(delta = 1) {
    const unlocked = this.saveState.player.unlockedWands || ['embertwig'];
    if (unlocked.length <= 1) return;
    const idx = unlocked.indexOf(this.saveState.player.equippedWand);
    const nextIdx = (idx + delta + unlocked.length) % unlocked.length;
    this.audio.playUiClick();
    this.equipWand(unlocked[nextIdx]);
  }

  unlockWand(wandId) {
    const w = WANDS[wandId];
    if (!w || this.saveState.player.unlockedWands.includes(wandId)) return;
    if ((this.saveState.player.essence || 0) < w.unlockCost) return;
    this.saveState.player.essence -= w.unlockCost;
    this.saveState.player.unlockedWands.push(wandId);
    this.saveState.player.wandLevels[wandId] = 1;
    this.saveState.player.equippedWand = wandId;
    this._syncPlayerWand();
    this.saveManager.save(this.saveState);
    this.audio.playPickup();
    this.ui.showToast('Attuned ' + w.name + '!');
    if (this.inventoryUI && this.inventoryUI.isOpen) {
      this.inventoryUI.render(this.saveState, this.runeSystem);
    }
  }

  upgradeWand(wandId) {
    const w = WANDS[wandId];
    if (!w) return;
    const curLv = this.saveState.player.wandLevels[wandId] || 1;
    const nextUpg = w.upgrades[curLv];
    if (!nextUpg || (this.saveState.player.essence || 0) < nextUpg.cost) return;
    this.saveState.player.essence -= nextUpg.cost;
    this.saveState.player.wandLevels[wandId] = nextUpg.level;
    this._syncPlayerWand();
    this.saveManager.save(this.saveState);
    this.audio.playPickup();
    this.ui.showToast(w.name + ' upgraded to ' + nextUpg.name + '!');
    if (this.inventoryUI && this.inventoryUI.isOpen) {
      this.inventoryUI.render(this.saveState, this.runeSystem);
    }
  }

  socketRune(wandId, slotIndex, runeId) {
    if (this.runeSystem.socketRune(this.saveState, wandId, slotIndex, runeId)) {
      this._syncPlayerWand();
      this.saveManager.save(this.saveState);
      const mods = this.runeSystem.computeModifiers(this.saveState, wandId);
      if (mods.combo) {
        this.ui.showToast('✦ Rune Combo Active: ' + mods.combo.name);
      }
      if (this.inventoryUI && this.inventoryUI.isOpen) {
        this.inventoryUI.render(this.saveState, this.runeSystem);
      }
    }
  }

  brewPotion(potionId) {
    if (this.potionSystem.brew(potionId, this.saveState)) {
      this.audio.playBrew();
      this.saveManager.save(this.saveState);
      if (this.brewingUI && this.brewingUI.isOpen) {
        this.brewingUI.render(this.saveState, this.potionSystem);
      }
    }
  }

  usePotionSlot(slotIndex) {
    if (this.mode !== 'playing') return;
    const potId = POTION_ORDER[slotIndex];
    if (!potId) return;
    const res = this.potionSystem.consume(potId, this.saveState, this.player);
    if (res.ok) {
      this.audio.playDrink();
      this.saveManager.save(this.saveState);
      this.ui.showToast('Drank ' + res.potion.name);
      this.particles.spawnBurst(
        new THREE.Vector3(this.player.position.x, 1.3, this.player.position.z),
        { count: 16, color: 0xffe082, speed: 3.6, upward: 2.5, life: 0.45 }
      );
      if (res.potion.effect === 'heal') {
        this._spawnCombatNumber(new THREE.Vector3(this.player.position.x, 2.3, this.player.position.z), '+' + res.potion.value + ' HP', 'heal');
      }
    } else if (res.reason === 'empty') {
      this.ui.showToast('No ' + res.potion.name + ' left — press B to brew!');
    } else if (res.reason === 'full_hp') {
      this.ui.showToast('HP is already full.');
    } else if (res.reason === 'full_mana') {
      this.ui.showToast('Mana is already full.');
    } else if (res.reason === 'full_shield') {
      this.ui.showToast('Runic barrier is already at maximum.');
    }
  }

  grantPhase2TestKit() {
    this.saveState.player.unlockedWands = [...WAND_ORDER];
    for (const wid of WAND_ORDER) {
      if (!this.saveState.player.wandLevels[wid]) this.saveState.player.wandLevels[wid] = 1;
    }
    this.saveState.player.unlockedRunes = [...RUNE_ORDER];
    this.saveState.player.essence = Math.max(this.saveState.player.essence || 0, 600);
    for (const ingId of INGREDIENT_ORDER) {
      this.saveState.player.ingredients[ingId] = Math.max(this.saveState.player.ingredients[ingId] || 0, 5);
    }
    for (const potId of POTION_ORDER) {
      this.saveState.player.potions[potId] = Math.max(this.saveState.player.potions[potId] || 0, 2);
    }
    this._syncPlayerWand();
    this.saveManager.save(this.saveState);
    this.audio.playPickup();
    this.ui.showToast('Test Kit granted: All 6 Wands, 6 Runes, Herbs & Potions!');
    if (this.inventoryUI && this.inventoryUI.isOpen) {
      this.inventoryUI.render(this.saveState, this.runeSystem);
    }
  }

  pause() {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    this.input.setGameplayActive(false);
    this.ui.showPauseMenu();
  }

  resume() {
    if (this.mode !== 'paused') return;
    if (this.ui.isSettingsOpen()) this.ui.closeSettings();
    if (this.modalOpen) this.closeModals(false);
    this.mode = 'playing';
    this.resumeGraceTimer = 0.5;
    this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.55);
    this.input.setGameplayActive(true);
    this.ui.hidePauseMenu();
  }

  returnToMenu() {
    this.closeModals(false);
    this.mode = 'menu';
    this.resumeGraceTimer = 0;
    this.input.setGameplayActive(false);
    this.audio.stopAmbient();
    this._loadLevel(this.currentLevel.id);
    this.ui.showMainMenu(this.saveState);
  }

  applyGraphicsPreset(presetId) {
    this.saveState.settings.graphicsPreset = presetId;
    this.presetConfig = getPresetConfig(presetId);

    this.renderer.applyPreset(this.presetConfig);
    this.arena.applyPreset(this.presetConfig);
    this.particles.applyPreset(this.presetConfig);
    if (this.hazards) this.hazards.applyPreset(this.presetConfig);
    const dynLights = this.presetConfig.dynamicLights !== false;
    if (this.player) this.player.setDynamicLightEnabled(dynLights);
    if (this.dragon) this.dragon.setDynamicLightEnabled(dynLights);
    this.saveManager.save(this.saveState);
  }

  applyDifficulty(diffId) {
    if (!DIFFICULTIES[diffId]) return;
    this.saveState.difficulty = diffId;
    this.difficulty = DIFFICULTIES[diffId];
    if (this.player) this.player.applyDifficulty(this.difficulty);
    if (this.dragon) this.dragon.applyDifficulty(this.difficulty);
    if (this.exploration) this.exploration.applyDifficulty(this.difficulty);
    if (this.hazards) this.hazards.applyDifficulty(this.difficulty);
    this.saveManager.save(this.saveState);
  }

  applySettingsPatch(patch) {
    Object.assign(this.saveState.settings, patch);
    if (typeof patch.volume === 'number') {
      this.audio.setVolume(patch.volume);
    }
    if (typeof patch.screenShake === 'boolean') {
      this.cameraRig.setScreenShakeEnabled(patch.screenShake);
    }
    if (typeof patch.forceTouchControls === 'boolean') {
      this.input.updateTouchVisibility(patch.forceTouchControls);
    }
    this.saveManager.save(this.saveState);
  }

  resetSave() {
    this.saveState = this.saveManager.reset(true, this.saveState);
    this.difficulty = DIFFICULTIES[this.saveState.difficulty] || DIFFICULTIES.normal;
    this.currentLevel = LEVELS.forest_exp_1;
    this.ui.syncSettingsUi(this.saveState);
    this.ui.showToast('Saved progress cleared.');
    this.returnToMenu();
  }

  toggleLockOn() {
    this.lockOnEnabled = !this.lockOnEnabled;
    this.audio.playUiClick();
    this.ui.showToast(this.lockOnEnabled ? 'Target Lock: ON' : 'Target Lock: OFF');
  }

  startLoop() {
    this._lastFrameTime = performance.now();
    const tick = (now) => {
      this._rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastFrameTime) / 1000));
      this._lastFrameTime = now;
      this._update(dt);
      this.renderer.render(dt);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _update(dt) {
    this.elapsed += dt;
    const actions = this.input.consumeFrameActions();

    if (actions.pausePressed) {
      if (this.dialogueUI && this.dialogueUI.isOpen) {
        this.dialogueUI.handleEscape();
        return;
      }
      if (this.ui.isSettingsOpen()) {
        this.ui.closeSettings();
        return;
      }
      if (this.modalOpen) {
        this.closeModals();
        return;
      }
      if (this.mode === 'playing') {
        this.pause();
        return;
      }
      if (this.mode === 'paused') {
        this.resume();
        return;
      }
    }

    const storyOpen = Boolean(this.dialogueUI && this.dialogueUI.isOpen);

    if (actions.inventoryPressed && !storyOpen && !this.ui.isSettingsOpen() && (this.mode === 'playing' || this.mode === 'paused')) {
      if (this.modalOpen === 'inventory') this.closeModals();
      else this.openInventory();
      return;
    }

    if (actions.brewingPressed && !storyOpen && !this.ui.isSettingsOpen() && (this.mode === 'playing' || this.mode === 'paused')) {
      if (this.modalOpen === 'brewing') this.closeModals();
      else this.openBrewing();
      return;
    }

    if (actions.mapPressed && !storyOpen && !this.ui.isSettingsOpen() && (this.mode === 'playing' || this.mode === 'paused')) {
      if (this.modalOpen === 'map') this.closeModals();
      else this.openRealmMap();
      return;
    }

    // Animate biome lighting & distinct weather particles
    const arenaFx = this.arena.update(dt, this.elapsed);
    if (arenaFx && arenaFx.lightningTriggered && this.mode === 'playing') {
      this.audio.playThunder();
      this.cameraRig.addShake(0.12, 0.18);
    }
    this.ambientTimer += dt;
    const weatherType = (this.currentBiome && this.currentBiome.weather) || 'fireflies';
    const weatherInterval = weatherType === 'rain' ? 0.08 : weatherType === 'snow' || weatherType === 'embers' ? 0.14 : 0.22;
    if (this.ambientTimer >= weatherInterval) {
      this.ambientTimer = 0;
      this.particles.spawnBiomeWeather(this.currentLevel.arenaRadius, weatherType);
    }

    if (this.mode === 'menu') {
      this.particles.update(dt);
      this.cameraRig.update(dt, this.player.position, null, 0, 0, true);
      return;
    }

    if (this.ui.isRotateLocked()) {
      if (this.mode === 'playing' && !this._wasRotateFrozen) {
        this._wasRotateFrozen = true;
        this.input.setGameplayActive(false);
        this.ui.hideReticle();
      }
      this.particles.update(dt);
      return;
    } else if (this._wasRotateFrozen) {
      this._wasRotateFrozen = false;
      if (this.mode === 'playing' && !this.modalOpen && !this.ui.isAnyOverlayOpen() && !(this.dialogueUI && this.dialogueUI.isOpen)) {
        this.resumeGraceTimer = 0.5;
        this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.55);
        this.input.setGameplayActive(true);
      }
    }

    if (this.mode !== 'playing' || this.modalOpen || this.ui.isAnyOverlayOpen() || (this.dialogueUI && this.dialogueUI.isOpen)) {
      this.particles.update(dt);
      return;
    }

    if (this.resumeGraceTimer > 0) {
      this.resumeGraceTimer = Math.max(0, this.resumeGraceTimer - dt);
    }

    this.runTime += dt;

    if (actions.lockTogglePressed) {
      this.toggleLockOn();
    }
    if (actions.cycleWandDelta !== 0) {
      this.cycleWand(actions.cycleWandDelta > 0 ? 1 : -1);
    }
    if (actions.potionSlotPressed >= 0) {
      this.usePotionSlot(actions.potionSlotPressed);
    }

    this.potionSystem.update(dt, this.player);
    this._updateTempWorldFx(dt);

    // Movement relative to camera basis
    this.input.sampleMovement();
    const { forward, right } = this.cameraRig.getMovementBasis();
    this._moveVec.set(0, 0, 0);
    this._moveVec.addScaledVector(right, this.input.moveX);
    this._moveVec.addScaledVector(forward, -this.input.moveZ);
    if (this._moveVec.lengthSq() > 1) this._moveVec.normalize();

    if (actions.dodgePressed) {
      if (this.player.tryDodge(this._moveVec)) {
        this.audio.playDodge();
        const combo = this.player.runeMods && this.player.runeMods.combo;
        if (combo && combo.effect === 'dodge_refund') {
          this.player.mana = Math.min(this.player.maxMana, this.player.mana + combo.manaOnDodge);
        }
        this.particles.spawnBurst(
          new THREE.Vector3(this.player.position.x, 0.6, this.player.position.z),
          { count: 12, color: 0xb784ff, speed: 4.5, upward: 1.5, life: 0.35 }
        );
      }
    }

    let lockTarget = null;
    if (this.lockOnEnabled) {
      if (this.dragon && this.dragon.alive) {
        lockTarget = this.dragon.position;
      } else if (this.exploration.active) {
        lockTarget = this.exploration.getNearestTargetPosition(this.player.position);
      }
    }

    const useTouchAim = this.input.isTouchDevice || this.saveState.settings.forceTouchControls;
    const aimPoint = this.cameraRig.getAimPoint(
      this.player.position,
      this.input.mouseNdc,
      lockTarget,
      useTouchAim
    );

    // Spell casting
    if (actions.specialPressed) {
      this._handleCast(true, aimPoint);
    } else if (actions.primaryPressed || actions.primaryHeld) {
      this._handleCast(false, aimPoint);
    }

    this.hazards.update(
      dt,
      this.player,
      this.currentLevel.arenaRadius,
      this._getHazardCallbacks(),
      this.resumeGraceTimer > 0
    );

    this.player.update(
      dt,
      this._moveVec,
      aimPoint,
      this.currentLevel.arenaRadius,
      this.arena.getPillars()
    );

    // Harvest nearby alchemy ingredients
    const herbRespawn = (this.difficulty && this.difficulty.herbRespawnSec) || 26;
    const picked = this.arena.collectNearbyIngredients(this.player.position, 2.1, herbRespawn);
    for (const node of picked) {
      this.potionSystem.addIngredient(this.saveState, node.id, 1);
      this.audio.playPickup();
      this.ui.showToast('Gathered ' + node.data.name);
      this.particles.spawnBurst(
        new THREE.Vector3(node.x, 0.8, node.z),
        { count: 12, color: node.data.color, speed: 3.8, upward: 2.2, life: 0.4 }
      );
    }
    if (picked.length > 0) {
      this.saveManager.save(this.saveState);
    }

    this._updateProjectiles(dt);

    if (this.dragon) {
      const decoyPos = this.activeDecoy ? this.activeDecoy.position : null;
      if (this.resumeGraceTimer <= 0) {
        this.dragon.update(dt, this.player, this.currentLevel.arenaRadius, this.particles, {
          onBurnTick: (dealt) => {
            this.damageDealtTotal += dealt;
          },
          onTelegraph: () => {
            this.audio.playDragonTelegraph();
          },
        onAttackExecute: (atk) => {
          this.audio.playDragonAttack(atk.type);
          const heavy = atk.type === 'meteors' || atk.type === 'donut' || atk.type === 'cross';
          this.cameraRig.addShake(heavy ? 0.44 : 0.28, 0.26);
        },
        onHitPlayer: (damage) => {
          const hitRes = this.player.takeDamage(damage);
          if (hitRes && hitRes.hit) {
            if (hitRes.reflected && this.dragon && this.dragon.alive) {
              this.audio.playReflect();
              const origin = this.player.getWandTipPosition();
              const dir = this.dragon.getHitCenter().sub(origin).normalize();
              const refProj = new Projectile(this.scene, SPELLS.sunlance, origin, dir, hitRes.reflectDamage / SPELLS.sunlance.damage, { speedMult: 1.35, runeMods: this.player.runeMods });
              this.projectiles.push(refProj);
              this.ui.showToast('✦ Aegis Prism reflected the strike!');
            }
            if (hitRes.hpDamaged) {
              this.audio.playPlayerHit();
              this.ui.flashDamageVignette();
              this.cameraRig.addShake(0.5, 0.28);
              this.particles.spawnBurst(
                new THREE.Vector3(this.player.position.x, 1.2, this.player.position.z),
                { count: 14, color: 0xff4d6d, speed: 5, upward: 2.5, life: 0.42 }
              );
            }
            if (!this.player.alive) {
              this._finishRun(false);
            }
          }
        },
        onPhaseShift: (phase) => {
          this.audio.playPhaseShift();
          this.cameraRig.addShake(0.65, 0.45);
          if (phase.announcement) {
            this.ui.showToast(phase.announcement);
          }
          if (this.dragon && this.dragon.shieldHp > 0) {
            const w = this.dragon.activeWeakness;
            const capW = w ? w.charAt(0).toUpperCase() + w.slice(1) : '';
            this.audio.playHazardWarn();
            this.ui.showToast(`🛡 ${this.dragon.shieldWardName} raised — Swap to ${capW}!`);
          }
          this.particles.spawnBurst(this.dragon.getHitCenter(), {
            count: 34,
            color: 0xc76bff,
            secondaryColor: 0xffd166,
            speed: 8.5,
            upward: 4.0,
            life: 0.75
          });
        }
        }, decoyPos, this.arena.getPillars());
      }

      if (!this.dragon.alive && this.mode === 'playing') {
        this._finishRun(true);
      }
    } else if (this.exploration.active && this.resumeGraceTimer <= 0) {
      const decoyPos = this.activeDecoy ? this.activeDecoy.position : null;
      this.exploration.update(
        dt,
        this.player,
        this.currentLevel.arenaRadius,
        this.arena.getPillars(),
        this.particles,
        this._getExplorationCallbacks(),
        decoyPos
      );
    }

    this.particles.update(dt);
    this.cameraRig.update(
      dt,
      this.player.position,
      lockTarget,
      actions.aimYawDelta,
      actions.aimPitchDelta,
      false
    );

    // Update reticle & HUD
    this._updateReticle(lockTarget, useTouchAim);
    this.ui.updateHud({
      player: this.player,
      dragon: this.dragon,
      lockOnEnabled: this.lockOnEnabled,
      fps: this.renderer.getFps(),
      showFps: this.saveState.settings.showFps,
      saveState: this.saveState,
      buffPills: [...this.potionSystem.getActiveBuffPills(this.player), ...this.hazards.getStatusPills()],
      objectiveText: this.exploration.getObjectiveText(),
      portalReady: this.exploration.isPortalReady(),
      objectiveMeter: this.exploration.getObjectiveMeter()
    });
  }

  _handleCast(isSpecial, aimPoint) {
    const previewSpell = isSpecial ? this.player.getSpecialSpell() : this.player.getPrimarySpell();
    if (isSpecial && previewSpell && previewSpell.type === 'chain_lightning' && this.player.specialCooldown <= 0) {
      const hasDragon = Boolean(this.dragon && this.dragon.alive);
      const nearExp = !hasDragon && this.exploration.active
        ? this.exploration.getNearestTarget(this.player.position, previewSpell.range + 1.5)
        : null;
      if (!hasDragon && !nearExp) {
        this.ui.showToast('Move closer to a target to cast Tempest Chain!');
        return;
      }
      if (hasDragon && this.player.position.distanceTo(this.dragon.position) > previewSpell.range + this.dragon.bodyRadius) {
        this.ui.showToast('Move closer to cast Tempest Chain!');
        return;
      }
    }

    const cast = this.player.tryCast(isSpecial);
    if (!cast) return;
    if (cast.insufficientMana) {
      if (isSpecial) this.ui.showToast('Not enough Mana!');
      return;
    }

    const spell = cast.spell;
    const rm = cast.runeMods;
    const combo = rm && rm.combo;

    if (isSpecial && combo) {
      if (combo.effect === 'special_speed') {
        this.potionSystem.grantTempSpeed(combo.speedBoost, combo.duration);
      } else if (combo.effect === 'special_shield') {
        this.player.grantShield(combo.shieldOnSpecial, 8, false);
      }
    }

    const origin = this.player.getWandTipPosition();
    const baseDir = aimPoint.clone().sub(origin);
    if (baseDir.lengthSq() < 0.01) {
      baseDir.set(-Math.sin(this.player.facingYaw), 0, -Math.cos(this.player.facingYaw));
    }
    baseDir.normalize();

    this.audio.playCast(spell.element, isSpecial);

    if (spell.type === 'frost_nova') {
      const radius = spell.aoeRadius * (rm ? rm.aoeMult : 1.0);
      this._spawnExpandingRingFx(this.player.position, radius, spell.color, 0.45);
      this.particles.spawnBurst(new THREE.Vector3(this.player.position.x, 1.0, this.player.position.z), {
        count: 34, color: spell.color, secondaryColor: 0xffffff, speed: 8.5, upward: 2.2, life: 0.55
      });
      if (this.dragon && this.dragon.alive) {
        const d = this.player.position.distanceTo(this.dragon.position);
        if (d <= radius + this.dragon.bodyRadius) {
          this._applySpellHitToDragon(spell, spell.damage * cast.damageMult, cast.isCrit, rm, true);
        }
      } else if (this.exploration.active) {
        this._applySpellAoEToExploration(spell, this.player.position, radius, spell.damage * cast.damageMult, cast.isCrit, rm, true);
      }
      this.cameraRig.addShake(0.28, 0.22);
      return;
    }

    if (spell.type === 'chain_lightning') {
      const chainRadius = spell.aoeRadius * (rm ? rm.aoeMult : 1.0);
      if (this.dragon && this.dragon.alive) {
        const dCenter = this.dragon.getHitCenter();
        this._spawnTempMesh(createLightningBoltMesh(origin, dCenter, spell.color), 0.28);
        let totalDmg = spell.damage;
        const pillars = this.arena.getPillars();
        let chains = 0;
        for (const p of pillars) {
          const pPos = new THREE.Vector3(p.x, 3.6, p.z);
          if (pPos.distanceTo(dCenter) <= chainRadius && chains < 3) {
            chains++;
            totalDmg += spell.chainBonusPerPillar || 14;
            this._spawnTempMesh(createLightningBoltMesh(dCenter, pPos, 0xffffff), 0.28);
            this.particles.spawnBurst(pPos, { count: 10, color: spell.color, speed: 4.5, upward: 1.5, life: 0.35 });
          }
        }
        this._applySpellHitToDragon(spell, totalDmg * cast.damageMult, cast.isCrit, rm, true);
        this.cameraRig.addShake(0.32, 0.22);
      } else if (this.exploration.active) {
        const primaryTarget = this.exploration.getNearestTarget(this.player.position, spell.range + 1.5);
        if (primaryTarget) {
          const tCenter = new THREE.Vector3(primaryTarget.position.x, 1.8, primaryTarget.position.z);
          this._spawnTempMesh(createLightningBoltMesh(origin, tCenter, spell.color), 0.28);
          this._applySpellToExplorationTarget(primaryTarget, spell, spell.damage * cast.damageMult, cast.isCrit, rm, true);
          let jumps = 0;
          for (const other of this.exploration.getAliveTargets()) {
            if (other === primaryTarget || jumps >= 2) continue;
            const oPos = new THREE.Vector3(other.position.x, 1.8, other.position.z);
            if (oPos.distanceTo(tCenter) <= chainRadius) {
              jumps++;
              this._spawnTempMesh(createLightningBoltMesh(tCenter, oPos, 0xffffff), 0.28);
              this._applySpellToExplorationTarget(other, spell, spell.damage * 0.85 * cast.damageMult, false, rm, true);
            }
          }
          this.cameraRig.addShake(0.28, 0.2);
        }
      }
      return;
    }

    if (spell.type === 'sanctuary_root') {
      this.player.heal(spell.healAmount || 24);
      this._spawnExpandingRingFx(this.player.position, spell.aoeRadius * (rm ? rm.aoeMult : 1.0), spell.color, 1.4);
      this.particles.spawnBurst(new THREE.Vector3(this.player.position.x, 1.0, this.player.position.z), {
        count: 24, color: spell.color, secondaryColor: 0xd4ff9e, speed: 4.2, upward: 3.4, life: 0.65, gravity: 0
      });
      if (
        this.dragon &&
        this.dragon.alive &&
        this.player.position.distanceTo(this.dragon.position) <= spell.range + this.dragon.bodyRadius
      ) {
        this._applySpellHitToDragon(spell, spell.damage * cast.damageMult, cast.isCrit, rm, true);
        this.ui.showToast(`${this.dragon.data.name} rooted by Verdant Sanctuary!`);
      } else if (this.exploration.active) {
        this._applySpellAoEToExploration(spell, this.player.position, spell.range * 0.65, spell.damage * cast.damageMult, cast.isCrit, rm, true);
      }
      return;
    }

    if (spell.type === 'shadow_blink') {
      this.audio.playTeleport();
      const oldPos = this.player.position.clone();
      this._spawnShadowDecoy(
        oldPos,
        spell.damage * cast.damageMult,
        spell.decoyDuration || 4.2,
        spell.aoeRadius * (rm ? rm.aoeMult : 1.0),
        cast.isCrit
      );
      const blinkDir = this._moveVec.lengthSq() > 0.05
        ? this._moveVec.clone().normalize()
        : new THREE.Vector3(baseDir.x, 0, baseDir.z).normalize();
      this.player.position.addScaledVector(blinkDir, spell.blinkDistance || 10.5);
      const maxR = this.currentLevel.arenaRadius - this.player.radius - 0.8;
      if (this.player.position.length() > maxR) this.player.position.setLength(maxR);
      for (const p of this.arena.getPillars()) {
        const dx = this.player.position.x - p.x;
        const dz = this.player.position.z - p.z;
        const minDist = p.radius + this.player.radius + 0.15;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDist * minDist) {
          const d = Math.sqrt(dSq) || 0.001;
          this.player.position.x = p.x + (dx / d) * minDist;
          this.player.position.z = p.z + (dz / d) * minDist;
        }
      }
      this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.45);
      this.particles.spawnBurst(new THREE.Vector3(this.player.position.x, 1.1, this.player.position.z), {
        count: 20, color: spell.color, secondaryColor: spell.trailColor, speed: 5.5, upward: 2, life: 0.4
      });
      return;
    }

    if (spell.type === 'light_reflect') {
      this.player.grantShield(spell.shieldAmount || 42, spell.duration || 5.5, true, spell.damage * cast.damageMult);
      this.audio.playReflect();
      this.particles.spawnBurst(new THREE.Vector3(this.player.position.x, 1.3, this.player.position.z), {
        count: 22, color: spell.color, secondaryColor: 0xffffff, speed: 4.5, upward: 2.2, life: 0.45, gravity: 0
      });
      return;
    }

    // Standard & Multi-projectile spells (including Split Prism rune)
    const baseCount = spell.projectileCount || 1;
    const totalCount = isSpecial ? baseCount : baseCount + (rm ? rm.extraProjectiles : 0);
    const spread = Math.max(spell.spreadAngle || 0, rm ? rm.spreadAngle : 0) || 0.14;

    for (let i = 0; i < totalCount; i++) {
      const offset = totalCount > 1 ? (i - (totalCount - 1) * 0.5) * spread : 0;
      const dir = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), offset);
      const boltCrit = totalCount > 1
        ? (cast.critChance > 0 && Math.random() < cast.critChance)
        : cast.isCrit;
      const boltMult = cast.baseDamageMult * (boltCrit ? cast.critDamageMult : 1.0);
      const proj = new Projectile(this.scene, spell, origin, dir, boltMult, {
        speedMult: rm ? rm.projectileSpeedMult : 1.0,
        aoeMult: rm ? rm.aoeMult : 1.0,
        homingStrength: rm ? rm.homingStrength : 0,
        isCrit: boltCrit,
        runeMods: rm
      });
      this.projectiles.push(proj);
    }

    this.particles.spawnBurst(origin, {
      count: isSpecial ? 14 : 6,
      color: spell.color,
      secondaryColor: spell.trailColor,
      speed: isSpecial ? 4.8 : 2.8,
      upward: 0.8,
      life: 0.25,
      gravity: 0
    });
    if (isSpecial) {
      this.cameraRig.addShake(0.22, 0.16);
    }
  }

  _applySpellHitToDragon(spell, rawDamage, isCrit, rm, isSpecial) {
    if (!this.dragon || !this.dragon.alive) return;
    const wasBurning = this.dragon.burnTimer > 0;
    const wasChilledOrFrozen = this.dragon.slowTimer > 0 || this.dragon.freezeTimer > 0;
    const wasImpaired = wasChilledOrFrozen || this.dragon.rootTimer > 0;
    const hitCenter = this.dragon.getHitCenter();

    let bonusDmg = 0;
    const combo = rm && rm.combo;
    if (combo) {
      if (combo.effect === 'burn_detonate' && wasBurning) {
        bonusDmg += combo.bonusDamage;
        this.particles.spawnBurst(hitCenter, {
          count: 14, color: 0xff6b2b, secondaryColor: 0xffe082, speed: 6.2, upward: 2.2, life: 0.4
        });
      }
      if (
        combo.effect === 'thermal_shock' &&
        wasChilledOrFrozen &&
        (spell.element === 'fire' || (rm && rm.bonusBurnDps > 0))
      ) {
        bonusDmg += combo.bonusDamage;
        this.particles.spawnBurst(hitCenter, {
          count: 14, color: 0x67d8ff, secondaryColor: 0xff7b39, speed: 6.4, upward: 2.4, life: 0.42
        });
      }
      if (combo.effect === 'status_bonus' && wasImpaired) {
        bonusDmg += combo.bonusDamage;
        this.particles.spawnBurst(hitCenter, {
          count: 14, color: 0xb784ff, secondaryColor: 0x67d8ff, speed: 6.4, upward: 2.4, life: 0.42
        });
      }
      if (combo.effect === 'crit_burn' && isCrit) {
        this.particles.spawnBurst(hitCenter, {
          count: 18, color: 0xb784ff, secondaryColor: 0xff6b2b, speed: 6.8, upward: 2.8, life: 0.48
        });
      }
      if (combo.effect === 'burn_heal' && wasBurning) this.player.heal(combo.healOnHit);
      if (combo.effect === 'crit_heal' && isCrit) this.player.heal(combo.healOnCrit);
      if (combo.effect === 'crit_cd_trim' && isCrit) {
        this.player.specialCooldown = Math.max(0, this.player.specialCooldown - combo.cdTrimOnCrit);
      }
    }

    const effects = [];
    if (spell.statusEffect) {
      const cloned = { ...spell.statusEffect };
      if (cloned.type === 'burn' && rm && rm.burnDurationMult) {
        cloned.duration *= rm.burnDurationMult;
      }
      effects.push(cloned);
    }
    if (rm && rm.bonusBurnDps > 0) {
      effects.push({ type: 'burn', dps: rm.bonusBurnDps, duration: 3.0 * (rm.burnDurationMult || 1) });
    }
    if (rm && rm.chillOnHit) {
      effects.push({ type: 'slow', factor: 0.75, duration: 2.6 });
    }

    const res = this.dragon.takeDamage(rawDamage + bonusDmg, spell.element, effects);
    this.damageDealtTotal += res.dealt;
    if (rm && rm.manaOnHit > 0) {
      this.player.mana = Math.min(this.player.maxMana, this.player.mana + rm.manaOnHit);
    }
    this.audio.playImpact(isSpecial || isCrit, res.isWeakness);
    if (isCrit) this.audio.playCritChime();

    if (res.shieldBroken) {
      this.audio.playReflect();
      this.cameraRig.addShake(0.55, 0.34);
      this.ui.flashBossAffinity(true, false, '✦ SHIELD BROKEN — STAGGERED!');
      this.ui.showToast(`✦ ${this.dragon.data.name}'s ward shattered! Bonus damage!`);
      this._spawnCombatNumber(hitCenter, '✦ BROKEN!', 'crit');
      this._spawnExpandingRingFx(this.dragon.position, 6.2, 0xf0be63, 0.45);
      this.particles.spawnBurst(hitCenter, {
        count: 34, color: 0xf0be63, secondaryColor: 0xffffff, speed: 8.2, upward: 3.4, life: 0.65
      });
    } else {
      if (res.isWeakness || res.isResistance) {
        this.ui.flashBossAffinity(res.isWeakness, res.isResistance);
      }
      const blockedShield = res.shieldAbsorbed && res.isResistance;
      const numKind = blockedShield ? 'blocked' : isCrit ? 'crit' : res.isWeakness ? 'weak' : res.isResistance ? 'resist' : 'normal';
      const numLabel = blockedShield ? '🛡 ' + res.dealt : isCrit ? '✦ ' + res.dealt : String(res.dealt);
      this._spawnCombatNumber(hitCenter, numLabel, numKind);
      if (isSpecial || isCrit || res.isWeakness) {
        this._spawnExpandingRingFx(this.dragon.position, isSpecial ? 4.4 : 2.8, spell.color, 0.34);
      }
      if (isSpecial) this.cameraRig.addShake(0.35, 0.22);
      else if (isCrit) this.cameraRig.addShake(0.14, 0.11);
    }

    if (res.phaseChanged) {
      this.audio.playPhaseShift();
      this.cameraRig.addShake(0.65, 0.45);
      if (this.dragon.phase.announcement) this.ui.showToast(this.dragon.phase.announcement);
      if (res.shieldActivated) {
        const capW = res.activeWeakness ? res.activeWeakness.charAt(0).toUpperCase() + res.activeWeakness.slice(1) : '';
        this.audio.playHazardWarn();
        this.ui.showToast(`🛡 ${res.shieldWardName} raised — Swap to ${capW}!`);
        this.particles.spawnBurst(hitCenter, {
          count: 28, color: 0x67d8ff, secondaryColor: 0xf0be63, speed: 7.5, upward: 3.0, life: 0.6
        });
      }
    }
  }

  _disposeObject3D(obj) {
    if (!obj) return;
    this.scene.remove(obj);
    obj.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    });
  }

  _spawnShadowDecoy(pos, damage, duration, aoeRadius, isCrit = false) {
    if (this.activeDecoy) {
      this._disposeObject3D(this.activeDecoy.mesh);
      this.activeDecoy = null;
    }
    const mesh = createDecoyMesh();
    mesh.position.set(pos.x, 0, pos.z);
    this.scene.add(mesh);
    this.activeDecoy = { mesh, position: pos.clone(), timer: duration, damage, aoeRadius, isCrit };
  }

  _spawnExpandingRingFx(pos, radius, color, duration) {
    const geo = new THREE.RingGeometry(Math.max(0.2, radius - 0.5), radius, 36);
    geo.rotateX(-Math.PI * 0.5);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, 0.14, pos.z);
    mesh.scale.set(0.15, 1, 0.15);
    this.scene.add(mesh);
    this.activeFxMeshes.push({ mesh, timer: duration, maxTime: duration, expand: true });
  }

  _spawnTempMesh(mesh, duration) {
    this.scene.add(mesh);
    this.activeFxMeshes.push({ mesh, timer: duration, maxTime: duration, expand: false });
  }

  _updateTempWorldFx(dt) {
    for (let i = this.activeFxMeshes.length - 1; i >= 0; i--) {
      const fx = this.activeFxMeshes[i];
      fx.timer -= dt;
      const t = 1 - Math.max(0, fx.timer / fx.maxTime);
      if (fx.expand) {
        const s = 0.15 + t * 0.85;
        fx.mesh.scale.set(s, 1, s);
      }
      if (fx.mesh.material) fx.mesh.material.opacity = (1 - t) * 0.8;
      if (fx.timer <= 0) {
        this.scene.remove(fx.mesh);
        if (fx.mesh.geometry) fx.mesh.geometry.dispose();
        if (fx.mesh.material) fx.mesh.material.dispose();
        this.activeFxMeshes.splice(i, 1);
      }
    }

    if (this.activeDecoy) {
      this.activeDecoy.timer -= dt;
      this.activeDecoy.mesh.rotation.y += dt * 3;
      const hitByDragon = this.dragon && this.dragon.alive &&
        this.dragon.position.distanceTo(this.activeDecoy.position) <= this.dragon.bodyRadius + 1.4;
      const nearExp = !this.dragon && this.exploration.active
        ? this.exploration.getNearestTarget(this.activeDecoy.position, 2.2)
        : null;
      if (this.activeDecoy.timer <= 0 || hitByDragon || nearExp) {
        const dPos = this.activeDecoy.position.clone();
        this.particles.spawnBurst(new THREE.Vector3(dPos.x, 1.2, dPos.z), {
          count: 32, color: 0x8b5cf6, secondaryColor: 0x22d3ee, speed: 7.5, upward: 3.5, life: 0.55
        });
        if (this.dragon && this.dragon.alive) {
          if (this.dragon.position.distanceTo(dPos) <= this.activeDecoy.aoeRadius + this.dragon.bodyRadius) {
            this._applySpellHitToDragon(SPELLS.mirage_step, this.activeDecoy.damage, Boolean(this.activeDecoy.isCrit), this.player.runeMods, true);
          }
        } else if (this.exploration.active) {
          this._applySpellAoEToExploration(SPELLS.mirage_step, dPos, this.activeDecoy.aoeRadius, this.activeDecoy.damage, Boolean(this.activeDecoy.isCrit), this.player.runeMods, true);
        }
        this._disposeObject3D(this.activeDecoy.mesh);
        this.activeDecoy = null;
      }
    }
  }

  _clearTempWorldFx() {
    for (const fx of this.activeFxMeshes) {
      this.scene.remove(fx.mesh);
      if (fx.mesh.geometry) fx.mesh.geometry.dispose();
      if (fx.mesh.material) fx.mesh.material.dispose();
    }
    this.activeFxMeshes = [];
    if (this.activeDecoy) {
      this._disposeObject3D(this.activeDecoy.mesh);
      this.activeDecoy = null;
    }
  }

  _getHazardCallbacks() {
    return {
      onHazardWarn: (msg) => {
        this.audio.playHazardWarn();
        this.ui.showToast(msg);
      },
      onHazardDamage: (damage, kind) => {
        const hitRes = this.player.takeDamage(damage);
        if (hitRes && hitRes.hit && hitRes.hpDamaged) {
          this.audio.playPlayerHit();
          this.ui.flashDamageVignette();
          this.cameraRig.addShake(kind === 'storm' ? 0.34 : 0.2, 0.18);
          this.particles.spawnBurst(
            new THREE.Vector3(this.player.position.x, 1.15, this.player.position.z),
            {
              count: 10,
              color: kind === 'poison' ? 0x56d67a : kind === 'lava' ? 0xff5a1f : kind === 'storm' ? 0xc084fc : 0x3df5d6,
              speed: 4.0,
              upward: 1.8,
              life: 0.36
            }
          );
          if (!this.player.alive && this.mode === 'playing') {
            this._finishRun(false);
          }
        }
      },
      onLightningStrike: (pos) => {
        this.audio.playThunder();
        this.cameraRig.addShake(0.24, 0.2);
        this.particles.spawnBurst(new THREE.Vector3(pos.x, 0.8, pos.z), {
          count: 18,
          color: 0xe9d5ff,
          secondaryColor: 0xffe066,
          speed: 6.2,
          upward: 2.8,
          life: 0.42
        });
      },
      onEnemyDamage: (x, z, radius, damage) => {
        const c = new THREE.Vector3(x, 0, z);
        if (this.dragon && this.dragon.alive) {
          if (Math.hypot(this.dragon.position.x - x, this.dragon.position.z - z) <= radius + this.dragon.bodyRadius) {
            const res = this.dragon.takeDamage(damage, 'storm');
            this.damageDealtTotal += res.dealt;
            this._spawnCombatNumber(this.dragon.getHitCenter(), '⚡ ' + res.dealt, res.isWeakness ? 'weak' : 'normal');
            if (res.phaseChanged && this.dragon.phase.announcement) {
              this.audio.playPhaseShift();
              this.ui.showToast(this.dragon.phase.announcement);
            }
          }
        } else if (this.exploration.active) {
          const res = this.exploration.damageInRadius(c, radius, damage, [], this.particles, this._getExplorationCallbacks());
          this.damageDealtTotal += res.totalDealt;
        }
      },
      onVoidFall: (safePos, damage) => {
        this.audio.playTeleport();
        this.player.position.x = safePos.x;
        this.player.position.z = safePos.z;
        const hitRes = this.player.takeDamage(damage);
        this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.65);
        this.ui.showToast('◇ Void floor collapsed! Returned to solid stone.');
        this.particles.spawnBurst(new THREE.Vector3(safePos.x, 1.2, safePos.z), {
          count: 18, color: 0xe056ff, secondaryColor: 0x22d3ee, speed: 5.2, upward: 2.2, life: 0.42
        });
        if (hitRes && hitRes.hpDamaged) {
          this.ui.flashDamageVignette();
          this.cameraRig.addShake(0.32, 0.22);
          if (!this.player.alive && this.mode === 'playing') {
            this._finishRun(false);
          }
        }
      }
    };
  }

  _getExplorationCallbacks() {
    return {
      onBurnTick: (dealt) => {
        this.damageDealtTotal += dealt;
      },
      onAnchorDestroyed: () => {
        this.saveState.player.essence += 15;
        this.saveManager.save(this.saveState);
        this.audio.playImpact(true, true);
        this.cameraRig.addShake(0.28, 0.2);
        this.ui.showToast('✦ Rune Anchor shattered (+15 Essence)');
      },
      onSentinelDefeated: () => {
        this.saveState.player.essence += 12;
        this.saveManager.save(this.saveState);
        this.audio.playImpact(true, false);
      },
      onPortalUnlocked: () => {
        this.audio.playPortalUnlock();
        this.ui.showToast('✦ Realm Portal unlocked! Step inside to advance.');
      },
      onPillarLit: (lit, total) => {
        this.audio.playPickup();
        this.ui.showToast(`✦ Rune Pillar lit (${lit}/${total})!`);
      },
      onPillarWrongOrder: (expectedNum) => {
        this.audio.playPlayerHit();
        this.ui.showToast(`Wrong pillar! Light Pillar #${expectedNum} (golden beacon) first.`);
      },
      onWaveSpawn: (wave, total) => {
        this.audio.playDragonTelegraph();
        this.ui.showToast(`⚠ Wave ${wave}/${total} approaching the Shrine!`);
      },
      onAllyHit: (allyName) => {
        this.audio.playImpact(false, false);
        this.ui.showToast(`⚠ ${allyName} is under attack!`);
      },
      onObjectiveFailed: (reason) => {
        if (this.mode === 'playing') {
          this._finishRun(false, reason);
        }
      },
      onCollectLore: (loreId, essenceReward) => {
        if (!this.saveState.progress.loreFound.includes(loreId)) {
          this.saveState.progress.loreFound.push(loreId);
        }
        this.saveState.player.essence += essenceReward;
        this.saveManager.save(this.saveState);
        this.audio.playLoreChime();
        this.ui.showToast(`✦ Lore Tablet discovered (+${essenceReward} Essence)`);
        this._openLorePickup(loreId);
      },
      onEnterPortal: () => {
        if (this.mode === 'playing') {
          this._finishRun(true);
        }
      },
      onHitPlayer: (damage, attacker) => {
        const hitRes = this.player.takeDamage(damage);
        if (hitRes && hitRes.hit) {
          if (hitRes.reflected) {
            const refTarget = (attacker && attacker.alive) ? attacker : this.exploration.getNearestTarget(this.player.position);
            if (refTarget) {
              this.audio.playReflect();
              const origin = this.player.getWandTipPosition();
              const targetCenter = new THREE.Vector3(refTarget.position.x, 1.75, refTarget.position.z);
              const dir = targetCenter.sub(origin).normalize();
              this.projectiles.push(
                new Projectile(this.scene, SPELLS.sunlance, origin, dir, hitRes.reflectDamage / SPELLS.sunlance.damage, {
                  speedMult: 1.35,
                  runeMods: this.player.runeMods
                })
              );
              this.ui.showToast('✦ Aegis Prism reflected the bolt!');
            }
          }
          if (hitRes.hpDamaged) {
            this.audio.playPlayerHit();
            this.ui.flashDamageVignette();
            this.cameraRig.addShake(0.38, 0.22);
            this.particles.spawnBurst(
              new THREE.Vector3(this.player.position.x, 1.2, this.player.position.z),
              { count: 12, color: 0xff4d6d, speed: 4.5, upward: 2.2, life: 0.38 }
            );
          }
          if (!this.player.alive) {
            this._finishRun(false);
          }
        }
      }
    };
  }

  _collectSpellEffects(spell, rm) {
    const effects = [];
    if (spell.statusEffect) {
      const cloned = { ...spell.statusEffect };
      if (cloned.type === 'burn' && rm && rm.burnDurationMult) cloned.duration *= rm.burnDurationMult;
      effects.push(cloned);
    }
    if (rm && rm.bonusBurnDps > 0) {
      effects.push({ type: 'burn', dps: rm.bonusBurnDps, duration: 3.0 * (rm.burnDurationMult || 1) });
    }
    if (rm && rm.chillOnHit) {
      effects.push({ type: 'slow', factor: 0.75, duration: 2.6 });
    }
    return effects;
  }

  _spawnCombatNumber(worldPos, text, kind = 'normal') {
    if (!worldPos) return;
    const proj = this.cameraRig.projectToScreen(worldPos);
    if (proj.visible) {
      this.ui.spawnFloatingText(proj.x, proj.y, text, kind);
    }
  }

  _applySpellToExplorationTarget(target, spell, rawDamage, isCrit, rm, isSpecial, hitOrigin = null) {
    const effects = this._collectSpellEffects(spell, rm);
    const res = this.exploration.damageTarget(
      target,
      rawDamage,
      effects,
      this.particles,
      this._getExplorationCallbacks(),
      hitOrigin || this.player.position,
      isSpecial
    );
    if (res.pillarHit) return;
    this.damageDealtTotal += res.dealt;
    if (res.dealt > 0) {
      const pos = new THREE.Vector3(target.position.x, 2.3, target.position.z);
      if (res.blocked) {
        this._spawnCombatNumber(pos, '🛡 ' + res.dealt, 'blocked');
      } else {
        this._spawnCombatNumber(pos, isCrit ? '✦ ' + res.dealt : String(res.dealt), isCrit ? 'crit' : 'normal');
        if (isSpecial || isCrit) {
          this._spawnExpandingRingFx(target.position, isSpecial ? 3.2 : 2.1, spell.color, 0.3);
        }
      }
    }
    if (rm && rm.manaOnHit > 0) {
      this.player.mana = Math.min(this.player.maxMana, this.player.mana + rm.manaOnHit);
    }
    const combo = rm && rm.combo;
    if (combo && isCrit) {
      if (combo.effect === 'crit_heal') this.player.heal(combo.healOnCrit);
      if (combo.effect === 'crit_cd_trim') {
        this.player.specialCooldown = Math.max(0, this.player.specialCooldown - combo.cdTrimOnCrit);
      }
    }
    this.audio.playImpact(isSpecial || isCrit, res.killed);
    if (isCrit) this.audio.playCritChime();
  }

  _applySpellAoEToExploration(spell, centerPos, radius, rawDamage, isCrit, rm, isSpecial) {
    const effects = this._collectSpellEffects(spell, rm);
    const res = this.exploration.damageInRadius(centerPos, radius, rawDamage, effects, this.particles, this._getExplorationCallbacks());
    this.damageDealtTotal += res.totalDealt;
    if (res.hits > 0 && rm && rm.manaOnHit > 0) {
      this.player.mana = Math.min(this.player.maxMana, this.player.mana + rm.manaOnHit * res.hits);
    }
    if (Array.isArray(res.hitEvents)) {
      for (const ev of res.hitEvents) {
        this._spawnCombatNumber(
          new THREE.Vector3(ev.x, 2.3, ev.z),
          isCrit ? '✦ ' + ev.dealt : String(ev.dealt),
          isCrit ? 'crit' : 'normal'
        );
      }
    }
    if (res.hits > 0) {
      this._spawnExpandingRingFx(centerPos, Math.min(radius, 5.2), spell.color, 0.34);
      this.audio.playImpact(isSpecial || isCrit, false);
      if (isCrit) this.audio.playCritChime();
    }
  }

  _updateProjectiles(dt) {
    const pillars = this.arena.getPillars();
    const dragonCenter = this.dragon && this.dragon.alive ? this.dragon.getHitCenter() : null;
    const expHomingTarget = !dragonCenter && this.exploration.active
      ? this.exploration.getNearestTarget(this.player.position)
      : null;
    const homingCenter = dragonCenter || (expHomingTarget
      ? new THREE.Vector3(expHomingTarget.position.x, 1.75, expHomingTarget.position.z)
      : null);

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.update(dt, this.particles, homingCenter);

      let hitDragon = false;
      let hitExpTarget = null;
      let hitPillar = false;

      if (p.alive && dragonCenter) {
        const hitDist = this.dragon.bodyRadius + p.radius + 0.35;
        if (p.position.distanceToSquared(dragonCenter) <= hitDist * hitDist) {
          hitDragon = true;
          p.alive = false;
        }
      } else if (p.alive && this.exploration.active) {
        const found = this.exploration.findProjectileHit(p.position, p.radius);
        if (found) {
          hitExpTarget = found;
          p.alive = false;
        }
      }

      if (p.alive) {
        for (const pil of pillars) {
          const dx = p.position.x - pil.x;
          const dz = p.position.z - pil.z;
          const r = pil.radius + p.radius;
          if (dx * dx + dz * dz <= r * r) {
            hitPillar = true;
            p.alive = false;
            break;
          }
        }
      }

      if (!p.alive) {
        const isSpecial = p.aoeRadius > 0;
        const hitPos = p.position.clone();

        if (!hitDragon && isSpecial && dragonCenter) {
          const splashDist = this.dragon.bodyRadius + p.aoeRadius;
          if (hitPos.distanceToSquared(dragonCenter) <= splashDist * splashDist) {
            hitDragon = true;
          }
        }

        if (hitDragon && this.dragon && this.dragon.alive) {
          this._applySpellHitToDragon(p.spell, p.damage, p.isCrit, p.extra.runeMods, isSpecial);
        } else if (this.exploration.active && (hitExpTarget || isSpecial)) {
          if (isSpecial) {
            this._applySpellAoEToExploration(p.spell, hitPos, p.aoeRadius, p.damage, p.isCrit, p.extra.runeMods, true);
          } else if (hitExpTarget) {
            this._applySpellToExplorationTarget(hitExpTarget, p.spell, p.damage, p.isCrit, p.extra.runeMods, false, hitPos);
          }
        } else if (hitPillar) {
          this.audio.playImpact(false, false);
        }

        this.particles.spawnBurst(hitPos, {
          count: isSpecial ? 30 : 12,
          color: p.spell.color,
          secondaryColor: p.spell.trailColor,
          speed: isSpecial ? 7.5 : 4.2,
          upward: isSpecial ? 3.2 : 1.8,
          life: isSpecial ? 0.6 : 0.36
        });

        p.dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  _updateReticle(lockTarget, useTouchAim) {
    if (lockTarget) {
      const proj = this.cameraRig.projectToScreen(
        new THREE.Vector3(lockTarget.x, lockTarget.y + 2.5, lockTarget.z)
      );
      this.ui.updateReticle(proj.x, proj.y, proj.visible, true);
    } else if (!useTouchAim) {
      this.ui.updateReticle(this.input.mouseScreen.x, this.input.mouseScreen.y, true, false);
    } else {
      this.ui.updateReticle(0, 0, false, false);
    }
  }

  _finishRun(victory, failReason = '') {
    this.mode = 'ended';
    this.input.setGameplayActive(false);

    this.nextLevelId = null;
    const unlockedRewards = [];
    if (victory) {
      this.audio.playVictory();
      const burstOrigin = this.dragon
        ? this.dragon.getHitCenter()
        : new THREE.Vector3(this.player.position.x, 1.8, this.player.position.z);
      this.particles.spawnBurst(burstOrigin, {
        count: 55,
        color: 0xf0be63,
        secondaryColor: 0xb784ff,
        speed: 9.0,
        upward: 5.5,
        life: 1.1
      });

      this.saveState.progress.victories += 1;
      this.saveState.player.essence += this.currentLevel.rewardEssence || 100;
      if (!this.saveState.progress.completedLevels.includes(this.currentLevel.id)) {
        this.saveState.progress.completedLevels.push(this.currentLevel.id);
      }

      // Unlock next campaign level sequentially
      const curIdx = CAMPAIGN_ORDER.indexOf(this.currentLevel.id);
      if (curIdx >= 0 && curIdx + 1 < CAMPAIGN_ORDER.length) {
        this.nextLevelId = CAMPAIGN_ORDER[curIdx + 1];
        if (!this.saveState.progress.unlockedLevels.includes(this.nextLevelId)) {
          this.saveState.progress.unlockedLevels.push(this.nextLevelId);
        }
        this.saveState.progress.currentLevelId = this.nextLevelId;
      }

      if (
        this.currentLevel.unlocksShard &&
        !this.saveState.progress.shards.includes(this.currentLevel.unlocksShard)
      ) {
        this.saveState.progress.shards.push(this.currentLevel.unlocksShard);
        unlockedRewards.push('✦ Elder Shard (' + this.saveState.progress.shards.length + '/6)');
      }

      // Auto-unlock chapter wand reward on boss clear
      if (
        this.currentLevel.unlocksWand &&
        WANDS[this.currentLevel.unlocksWand] &&
        !this.saveState.player.unlockedWands.includes(this.currentLevel.unlocksWand)
      ) {
        this.saveState.player.unlockedWands.push(this.currentLevel.unlocksWand);
        this.saveState.player.wandLevels[this.currentLevel.unlocksWand] = 1;
        unlockedRewards.push('🪄 Wand: ' + WANDS[this.currentLevel.unlocksWand].name);
        this.ui.showToast('✦ Unlocked Wand: ' + WANDS[this.currentLevel.unlocksWand].name + '!');
      }

      // Reward next locked rune on boss victories
      if (this.currentLevel.type === 'boss') {
        const nextRune = RUNE_ORDER.find((r) => !this.saveState.player.unlockedRunes.includes(r));
        if (nextRune) {
          this.saveState.player.unlockedRunes.push(nextRune);
          unlockedRewards.push(RUNES[nextRune].symbol + ' ' + RUNES[nextRune].name);
          this.ui.showToast('Unlocked ' + RUNES[nextRune].name + '!');
        }
      }

      const prevBest = this.saveState.progress.bestTimes[this.currentLevel.id];
      if (!prevBest || this.runTime < prevBest) {
        this.saveState.progress.bestTimes[this.currentLevel.id] = Number(this.runTime.toFixed(1));
      }
      this.saveManager.save(this.saveState);
    } else {
      this.audio.playDefeat();
    }

    const nextLvl = this.nextLevelId ? LEVELS[this.nextLevelId] : null;
    const showSummary = (endingObj = null) => {
      this.ui.showEndScreen({
        victory,
        runTime: this.runTime,
        damageDealt: this.damageDealtTotal,
        hpRemaining: Math.round(this.player.hp),
        difficulty: this.difficulty.label,
        rewardEssence: victory ? (this.currentLevel.rewardEssence || 100) : 0,
        levelName: this.currentLevel.name,
        isBoss: this.currentLevel.type === 'boss',
        bossName: this.dragon ? this.dragon.data.name : 'Guardian',
        nextLevelName: nextLvl ? nextLvl.name : '',
        endingTitle: endingObj ? endingObj.title : '',
        endingSummary: endingObj ? endingObj.summary : '',
        unlockedRewards,
        failReason
      });
    };

    if (victory && this.currentLevel.id === 'void_boss_1' && this.dialogueUI) {
      this._openFinalChoice((opt) => {
        if (!opt) {
          showSummary();
          return;
        }
        this.saveState.progress.ending = opt.endingId;
        this.saveManager.save(this.saveState);
        const endingObj = this.storySystem.getEnding(opt.endingId);
        const epilogueScene = this.storySystem.getScene(opt.sceneId);
        if (epilogueScene) {
          this._openStoryScene(epilogueScene, () => showSummary(endingObj), false);
        } else {
          showSummary(endingObj);
        }
      });
      return;
    }

    if (victory && this.dialogueUI) {
      const vScene = this.storySystem.getVictorySceneForLevel(this.currentLevel.id, this.saveState);
      if (vScene) {
        this.storySystem.markSceneSeen(this.saveState, vScene.id);
        this.saveManager.save(this.saveState);
        this._openStoryScene(vScene, () => showSummary(), false);
        return;
      }
    }

    showSummary();
  }

  _clearProjectiles() {
    for (const p of this.projectiles) p.dispose();
    this.projectiles = [];
  }
}
