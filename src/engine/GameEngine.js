import * as THREE from 'three';
import { BIOMES, DIFFICULTIES, LEVELS } from '../data/levels.js';
import { DRAGONS } from '../data/dragons.js';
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
  constructor({ canvas, audio, saveManager, saveState, ui }) {
    this.canvas = canvas;
    this.audio = audio;
    this.saveManager = saveManager;
    this.saveState = saveState;
    this.ui = ui;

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

    this.player.equipWand(
      this.saveState.player.equippedWand,
      this.saveState.player.wandLevels[this.saveState.player.equippedWand] || 1
    );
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
    this.audio.unlock();
    this.audio.startAmbient();
    this.saveState.hasStarted = true;
    this.saveState.progress.currentLevelId = levelId;
    this.saveManager.save(this.saveState);

    this._loadLevel(levelId);
    this.mode = 'playing';
    this.input.setGameplayActive(true);
    this.input.updateTouchVisibility(this.saveState.settings.forceTouchControls);
    this.ui.showGameplayHud();
    this.ui.showToast('Embertwig ready · Sylvaris is weak to Fire!');
    this.audio.playDragonRoar();
  }

  restartRun() {
    this.startRun(this.currentLevel.id);
  }

  pause() {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    this.input.setGameplayActive(false);
    this.ui.showPauseMenu();
  }

  resume() {
    if (this.mode !== 'paused') return;
    this.mode = 'playing';
    this.input.setGameplayActive(true);
    this.ui.hidePauseMenu();
  }

  returnToMenu() {
    this.mode = 'menu';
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
      if (this.mode === 'playing') {
        this.pause();
        return;
      }
      if (this.mode === 'paused') {
        this.resume();
        return;
      }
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

    if (this.mode !== 'playing') {
      this.particles.update(dt);
      return;
    }

    this.runTime += dt;

    if (actions.lockTogglePressed) {
      this.toggleLockOn();
    }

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

    this._updateProjectiles(dt);

    if (this.dragon) {
      this.dragon.update(dt, this.player, this.currentLevel.arenaRadius, this.particles, {
        onTelegraph: () => {
          this.audio.playDragonTelegraph();
        },
        onAttackExecute: (atk) => {
          this.audio.playDragonAttack(atk.type);
          this.cameraRig.addShake(atk.type === 'meteors' ? 0.42 : 0.28, 0.25);
        },
        onHitPlayer: (damage) => {
          if (this.player.takeDamage(damage)) {
            this.audio.playPlayerHit();
            this.cameraRig.addShake(0.5, 0.28);
            this.particles.spawnBurst(
              new THREE.Vector3(this.player.position.x, 1.2, this.player.position.z),
              { count: 14, color: 0xff4d6d, speed: 5, upward: 2.5, life: 0.42 }
            );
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
      });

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
      showFps: this.saveState.settings.showFps
    });
  }

  _handleCast(isSpecial, aimPoint) {
    const cast = this.player.tryCast(isSpecial);
    if (!cast) return;
    if (cast.insufficientMana) {
      if (isSpecial) this.ui.showToast('Not enough Mana!');
      return;
    }

    const origin = this.player.getWandTipPosition();
    const target = aimPoint.clone();
    const dir = target.sub(origin);
    if (dir.lengthSq() < 0.01) {
      dir.set(-Math.sin(this.player.facingYaw), 0, -Math.cos(this.player.facingYaw));
    }
    dir.normalize();

    const proj = new Projectile(this.scene, cast.spell, origin, dir, cast.damageMult);
    this.projectiles.push(proj);

    this.audio.playCast(cast.spell.element, isSpecial);
    this.particles.spawnBurst(origin, {
      count: isSpecial ? 14 : 6,
      color: cast.spell.color,
      secondaryColor: cast.spell.trailColor,
      speed: isSpecial ? 4.8 : 2.8,
      upward: 0.8,
      life: 0.25,
      gravity: 0
    });
    if (isSpecial) {
      this.cameraRig.addShake(0.22, 0.16);
    }
  }

  _updateProjectiles(dt) {
    const pillars = this.arena.getPillars();
    const dragonCenter = this.dragon && this.dragon.alive ? this.dragon.getHitCenter() : null;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.update(dt, this.particles);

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
        const isSpecial = p.spell.aoeRadius > 0;
        const hitPos = p.position.clone();

        // Check AoE splash even if projectile detonated near dragon or pillar
        if (!hitDragon && isSpecial && dragonCenter) {
          const splashDist = this.dragon.bodyRadius + p.spell.aoeRadius;
          if (hitPos.distanceToSquared(dragonCenter) <= splashDist * splashDist) {
            hitDragon = true;
          }
        }

        if (hitDragon && this.dragon && this.dragon.alive) {
          const res = this.dragon.takeDamage(p.damage, p.spell.element, p.spell.statusEffect);
          this.damageDealtTotal += res.dealt;
          this.audio.playImpact(isSpecial, res.isWeakness);
          if (isSpecial) {
            this.cameraRig.addShake(0.35, 0.22);
          }
          if (res.phaseChanged) {
            this.audio.playPhaseShift();
            this.cameraRig.addShake(0.65, 0.45);
            if (this.dragon.phase.announcement) {
              this.ui.showToast(this.dragon.phase.announcement);
            }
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
