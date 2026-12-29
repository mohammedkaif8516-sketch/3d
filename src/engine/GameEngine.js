import * as THREE from 'three';
import { BIOMES, DIFFICULTIES, LEVELS } from '../data/levels.js';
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
  constructor({ canvas, audio, saveManager, saveState, ui, inventoryUI, brewingUI }) {
    this.canvas = canvas;
    this.audio = audio;
    this.saveManager = saveManager;
    this.saveState = saveState;
    this.ui = ui;
    this.inventoryUI = inventoryUI;
    this.brewingUI = brewingUI;
    this.runeSystem = new RuneSystem();
    this.potionSystem = new PotionSystem();
    this.activeDecoy = null;
    this.activeFxMeshes = [];
    this.modalOpen = null;
    this.modalReturnToPause = false;
    this.resumeGraceTimer = 0;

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

    this.player = new Player(this.scene, saveState.player.equippedWand);
    this.dragon = null;
    this.projectiles = [];

    this.mode = 'menu'; // menu | playing | paused | ended
    this.currentLevel = LEVELS.forest_boss_1;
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

    this.currentLevel = LEVELS[levelId] || LEVELS.forest_boss_1;
    this.currentBiome = BIOMES[this.currentLevel.biomeId];
    this.difficulty = DIFFICULTIES[this.saveState.difficulty] || DIFFICULTIES.normal;

    this.arena.build(this.currentLevel, this.currentBiome, this.presetConfig);
    this.particles.clear();

    this._clearTempWorldFx();
    this.potionSystem.resetBuffs();
    this._syncPlayerWand();
    this.player.reset(this.currentLevel.playerSpawn, this.difficulty);

    const dragonData = DRAGONS[this.currentLevel.dragonId];
    this.dragon = new Dragon(this.scene, dragonData, this.difficulty);
    this.dragon.reset(this.currentLevel.dragonSpawn, this.difficulty);

    this.runTime = 0;
    this.damageDealtTotal = 0;
    this.lockOnEnabled = true;

    this.cameraRig.snapTo(this.player.position, this.dragon.position);
    this.ui.syncLevelHeader(this.currentLevel, this.dragon);
  }

  startRun(levelId = 'forest_boss_1') {
    this.closeModals(false);
    this.audio.unlock();
    this.audio.startAmbient();
    this.saveState.hasStarted = true;
    this.saveState.progress.currentLevelId = levelId;
    this.saveManager.save(this.saveState);

    this._loadLevel(levelId);
    this.mode = 'playing';
    this.resumeGraceTimer = 0.5;
    this.input.setGameplayActive(true);
    this.input.updateTouchVisibility(this.saveState.settings.forceTouchControls);
    this.ui.showGameplayHud();
    const wName = this.player.wandData.name;
    const dName = this.dragon ? this.dragon.data.name : 'Guardian';
    const weak = this.dragon && this.dragon.data.weakness
      ? this.dragon.data.weakness.charAt(0).toUpperCase() + this.dragon.data.weakness.slice(1)
      : '';
    this.ui.showToast(weak ? `${wName} ready · ${dName} is weak to ${weak}!` : `${wName} ready!`);
    this.audio.playDragonRoar();
  }

  restartRun() {
    this.startRun(this.currentLevel.id);
  }

  _syncPlayerWand() {
    const wid = this.saveState.player.equippedWand || 'embertwig';
    const lv = (this.saveState.player.wandLevels && this.saveState.player.wandLevels[wid]) || 1;
    const mods = this.runeSystem.computeModifiers(this.saveState, wid);
    this.player.equipWand(wid, lv, mods);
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

  closeModals(allowResume = true) {
    if (this.inventoryUI) this.inventoryUI.close();
    if (this.brewingUI) this.brewingUI.close();
    const hadModal = Boolean(this.modalOpen);
    const returnToPause = this.modalReturnToPause;
    this.modalOpen = null;
    this.modalReturnToPause = false;
    if (hadModal && allowResume && this.mode === 'paused') {
      if (returnToPause) {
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
    this.saveManager.save(this.saveState);
  }

  applyDifficulty(diffId) {
    if (!DIFFICULTIES[diffId]) return;
    this.saveState.difficulty = diffId;
    this.difficulty = DIFFICULTIES[diffId];
    if (this.player) this.player.applyDifficulty(this.difficulty);
    if (this.dragon) this.dragon.applyDifficulty(this.difficulty);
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

    if (actions.inventoryPressed && !this.ui.isSettingsOpen() && (this.mode === 'playing' || this.mode === 'paused')) {
      if (this.modalOpen === 'inventory') this.closeModals();
      else this.openInventory();
      return;
    }

    if (actions.brewingPressed && !this.ui.isSettingsOpen() && (this.mode === 'playing' || this.mode === 'paused')) {
      if (this.modalOpen === 'brewing') this.closeModals();
      else this.openBrewing();
      return;
    }

    // Always animate forest atmosphere and particles softly in menu
    this.arena.update(dt, this.elapsed);
    this.ambientTimer += dt;
    if (this.ambientTimer >= 0.22) {
      this.ambientTimer = 0;
      this.particles.spawnAmbientMote(this.currentLevel.arenaRadius, 0xd4ff8f);
    }

    if (this.mode === 'menu') {
      this.particles.update(dt);
      this.cameraRig.update(dt, this.player.position, null, 0, 0, true);
      return;
    }

    if (this.mode !== 'playing' || this.modalOpen || this.ui.isAnyOverlayOpen()) {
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

    const lockTarget = this.lockOnEnabled && this.dragon && this.dragon.alive
      ? this.dragon.position
      : null;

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

    this.player.update(
      dt,
      this._moveVec,
      aimPoint,
      this.currentLevel.arenaRadius,
      this.arena.getPillars()
    );

    // Harvest nearby alchemy ingredients
    const picked = this.arena.collectNearbyIngredients(this.player.position, 2.1);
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
          this.cameraRig.addShake(atk.type === 'meteors' ? 0.42 : 0.28, 0.25);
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
      buffPills: this.potionSystem.getActiveBuffPills(this.player)
    });
  }

  _handleCast(isSpecial, aimPoint) {
    const previewSpell = isSpecial ? this.player.getSpecialSpell() : this.player.getPrimarySpell();
    if (isSpecial && previewSpell && previewSpell.type === 'chain_lightning' && this.player.specialCooldown <= 0) {
      if (!this.dragon || !this.dragon.alive) return;
      if (this.player.position.distanceTo(this.dragon.position) > previewSpell.range + this.dragon.bodyRadius) {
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
      }
      this.cameraRig.addShake(0.28, 0.22);
      return;
    }

    if (spell.type === 'chain_lightning') {
      if (this.dragon && this.dragon.alive) {
        const dCenter = this.dragon.getHitCenter();
        this._spawnTempMesh(createLightningBoltMesh(origin, dCenter, spell.color), 0.28);
        let totalDmg = spell.damage;
        const chainRadius = spell.aoeRadius * (rm ? rm.aoeMult : 1.0);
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
    if (isSpecial) this.cameraRig.addShake(0.35, 0.22);
    if (res.phaseChanged) {
      this.audio.playPhaseShift();
      this.cameraRig.addShake(0.65, 0.45);
      if (this.dragon.phase.announcement) this.ui.showToast(this.dragon.phase.announcement);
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
      if (this.activeDecoy.timer <= 0 || hitByDragon) {
        const dPos = this.activeDecoy.position.clone();
        this.particles.spawnBurst(new THREE.Vector3(dPos.x, 1.2, dPos.z), {
          count: 32, color: 0x8b5cf6, secondaryColor: 0x22d3ee, speed: 7.5, upward: 3.5, life: 0.55
        });
        if (this.dragon && this.dragon.alive) {
          if (this.dragon.position.distanceTo(dPos) <= this.activeDecoy.aoeRadius + this.dragon.bodyRadius) {
            this._applySpellHitToDragon(SPELLS.mirage_step, this.activeDecoy.damage, Boolean(this.activeDecoy.isCrit), this.player.runeMods, true);
          }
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

  _updateProjectiles(dt) {
    const pillars = this.arena.getPillars();
    const dragonCenter = this.dragon && this.dragon.alive ? this.dragon.getHitCenter() : null;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.update(dt, this.particles, dragonCenter);

      let hitDragon = false;
      let hitPillar = false;

      if (p.alive && dragonCenter) {
        const hitDist = this.dragon.bodyRadius + p.radius + 0.35;
        if (p.position.distanceToSquared(dragonCenter) <= hitDist * hitDist) {
          hitDragon = true;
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

  _finishRun(victory) {
    this.mode = 'ended';
    this.input.setGameplayActive(false);

    if (victory) {
      this.audio.playVictory();
      this.particles.spawnBurst(this.dragon.getHitCenter(), {
        count: 55,
        color: 0xf0be63,
        secondaryColor: 0xb784ff,
        speed: 9.0,
        upward: 5.5,
        life: 1.1
      });

      this.saveState.progress.victories += 1;
      this.saveState.player.essence += this.currentLevel.rewardEssence;
      if (!this.saveState.progress.completedLevels.includes(this.currentLevel.id)) {
        this.saveState.progress.completedLevels.push(this.currentLevel.id);
      }
      if (
        this.currentLevel.unlocksShard &&
        !this.saveState.progress.shards.includes(this.currentLevel.unlocksShard)
      ) {
        this.saveState.progress.shards.push(this.currentLevel.unlocksShard);
      }
      // Reward next locked rune on victory
      const nextRune = RUNE_ORDER.find((r) => !this.saveState.player.unlockedRunes.includes(r));
      if (nextRune) {
        this.saveState.player.unlockedRunes.push(nextRune);
        this.ui.showToast('Unlocked ' + RUNES[nextRune].name + '!');
      }
      const prevBest = this.saveState.progress.bestTimes[this.currentLevel.id];
      if (!prevBest || this.runTime < prevBest) {
        this.saveState.progress.bestTimes[this.currentLevel.id] = Number(this.runTime.toFixed(1));
      }
      this.saveManager.save(this.saveState);
    } else {
      this.audio.playDefeat();
    }

    this.ui.showEndScreen({
      victory,
      runTime: this.runTime,
      damageDealt: this.damageDealtTotal,
      hpRemaining: Math.round(this.player.hp),
      difficulty: this.difficulty.label,
      rewardEssence: victory ? this.currentLevel.rewardEssence : 0
    });
  }

  _clearProjectiles() {
    for (const p of this.projectiles) p.dispose();
    this.projectiles = [];
  }
}
