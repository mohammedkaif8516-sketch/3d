// PHASE7_EXPLORATION_V2
import * as THREE from 'three';
import { createWarningLine, createWarningRing } from '../engine/ProceduralAssets.js';

const ARCHETYPE_BASE = {
  charger: { hp: 96, speed: 5.4, radius: 1.05, damageMult: 1.15 },
  shield_bearer: { hp: 145, speed: 3.3, radius: 1.25, damageMult: 1.05 },
  caster: { hp: 82, speed: 3.9, radius: 1.0, damageMult: 0.95 }
};

export class ExplorationManager {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.active = false;
    this.levelData = null;
    this.biomeData = null;
    this.difficulty = null;

    this.objectiveType = 'ambush';
    this.enemies = [];
    this.enemyOrbs = [];
    this.sequencePillars = [];
    this.pillarStep = 0;

    this.ambushRemaining = 0;
    this.ambushTotal = 45;
    this.ambushWaveTimer = 8;

    this.shrine = null;
    this.shrineWaves = [];
    this.shrineWaveIdx = 0;

    this.mentor = null;
    this.collapse = null;

    this.loreTablet = null;
    this.portal = null;
    this.portalUnlocked = false;
    this.portalTriggered = false;
    this.failed = false;
    this.animTime = 0;
  }

  loadLevel(levelData, biomeData, difficulty, saveState) {
    this.clear();
    if (!levelData || levelData.type !== 'exploration') return;

    this.active = true;
    this.levelData = levelData;
    this.biomeData = biomeData;
    this.difficulty = difficulty;
    this.portalUnlocked = false;
    this.portalTriggered = false;
    this.failed = false;

    const obj = levelData.objective || { type: 'ambush', duration: 40, waveInterval: 11 };
    this.objectiveType = obj.type;

    // Initial enemies
    for (const def of levelData.enemies || []) {
      this._spawnEnemy(def.kind || 'caster', def.x, def.z);
    }

    // Build objective-specific world elements
    if (this.objectiveType === 'light_pillars') {
      this._buildSequencePillars(obj.order || []);
    } else if (this.objectiveType === 'ambush') {
      this.ambushTotal = obj.duration || 45;
      this.ambushRemaining = this.ambushTotal;
      this.ambushWaveTimer = obj.waveInterval || 11;
    } else if (this.objectiveType === 'protect_shrine') {
      this._buildShrine(obj);
    } else if (this.objectiveType === 'escort_mentor') {
      this._buildMentor(obj);
    } else if (this.objectiveType === 'escape_collapse') {
      this._buildCollapsePath(obj);
    }

    this._buildLoreTablet(levelData, saveState);
    this._buildPortal(levelData, biomeData);

    // Escape stage opens the northern portal immediately
    if (this.objectiveType === 'escape_collapse') {
      this._unlockPortal(null);
    }
  }

  _spawnEnemy(kind, x, z) {
    const spec = ARCHETYPE_BASE[kind] || ARCHETYPE_BASE.caster;
    const hpMult = (this.difficulty ? this.difficulty.enemyHpMult : 1.0) * (this.levelData.enemyHpScale || 1.0);
    const maxHp = Math.round(spec.hp * hpMult);
    const accent = this.biomeData ? this.biomeData.accentLightColor : 0xb784ff;

    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: kind === 'charger' ? 0x6b2833 : kind === 'shield_bearer' ? 0x35465c : 0x3d315c,
      emissive: accent,
      emissiveIntensity: 0.25,
      roughness: 0.45,
      metalness: 0.35
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: kind === 'charger' ? 0xff6b4a : kind === 'shield_bearer' ? 0x67d8ff : accent,
      emissiveIntensity: 1.8,
      roughness: 0.18
    });

    let core;
    let shieldMesh = null;
    if (kind === 'charger') {
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.9, 1.5), bodyMat);
      chassis.position.y = 1.05;
      chassis.castShadow = true;
      group.add(chassis);

      core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), coreMat);
      core.position.set(0, 1.55, 0.2);
      group.add(core);

      const hornMat = new THREE.MeshStandardMaterial({ color: 0xf5d08a, roughness: 0.35, metalness: 0.4 });
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.05, 5), hornMat);
        horn.position.set(side * 0.44, 1.12, 1.05);
        horn.rotation.x = Math.PI * 0.42;
        horn.rotation.z = side * -0.18;
        group.add(horn);
      }
    } else if (kind === 'shield_bearer') {
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, 1.85, 8), bodyMat);
      torso.position.y = 1.05;
      torso.castShadow = true;
      group.add(torso);

      core = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), coreMat);
      core.position.y = 2.15;
      group.add(core);

      const shieldMat = new THREE.MeshStandardMaterial({
        color: 0x99e6ff,
        emissive: 0x4fb8e8,
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.82,
        roughness: 0.2,
        metalness: 0.4
      });
      shieldMesh = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.05, 0.22), shieldMat);
      shieldMesh.position.set(0, 1.2, 1.02);
      shieldMesh.castShadow = true;
      group.add(shieldMesh);
    } else {
      core = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), coreMat);
      core.position.y = 1.8;
      core.castShadow = true;
      group.add(core);

      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.08, 6, 16), bodyMat);
      halo.position.y = 1.8;
      group.add(halo);
      group.userData.halo = halo;

      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.72, 5), bodyMat);
      crown.position.y = 2.68;
      group.add(crown);
    }

    this.root.add(group);

    const enemy = {
      kind,
      group,
      core,
      bodyMat,
      coreMat,
      shieldMesh,
      position: new THREE.Vector3(x, 0, z),
      facingYaw: 0,
      radius: spec.radius,
      hp: maxHp,
      maxHp,
      alive: true,
      moveSpeed: spec.speed,
      damageMult: spec.damageMult,
      attackCooldown: 1.3 + Math.random() * 1.4,
      state: 'move', // move | telegraph | dash | stun
      stateTimer: 0,
      dashDir: new THREE.Vector3(0, 0, 1),
      dashHit: false,
      telegraphVisual: null,
      burnTimer: 0,
      burnDps: 0,
      burnAccum: 0,
      slowTimer: 0,
      freezeTimer: 0,
      rootTimer: 0,
      hitFlash: 0,
      phase: Math.random() * Math.PI * 2
    };
    this.enemies.push(enemy);
    return enemy;
  }

  _clearEnemyTelegraph(enemy) {
    if (!enemy.telegraphVisual) return;
    this.root.remove(enemy.telegraphVisual.group);
    enemy.telegraphVisual.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
    enemy.telegraphVisual = null;
  }

  _buildSequencePillars(positions) {
    this.sequencePillars = [];
    this.pillarStep = 0;

    positions.forEach((pos, idx) => {
      const group = new THREE.Group();
      group.position.set(pos.x, 0, pos.z);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.25, 0.75, 6),
        new THREE.MeshStandardMaterial({ color: 0x3b3648, roughness: 0.85 })
      );
      base.position.y = 0.38;
      group.add(base);

      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x625a7a,
        emissiveIntensity: 0.45,
        roughness: 0.25
      });
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), crystalMat);
      crystal.scale.set(0.82, 1.65, 0.82);
      crystal.position.y = 2.05;
      group.add(crystal);

      // Step pips orbiting the obelisk (1, 2, 3, or 4 glowing pips show order!)
      const pipMat = new THREE.MeshBasicMaterial({ color: 0xf0be63 });
      for (let p = 0; p <= idx; p++) {
        const a = (p / (idx + 1)) * Math.PI * 2;
        const pip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), pipMat);
        pip.position.set(Math.cos(a) * 1.18, 2.05, Math.sin(a) * 1.18);
        group.add(pip);
      }

      // Tall golden guide beacon visible ONLY on the currently active pillar
      const beaconMat = new THREE.MeshBasicMaterial({
        color: 0xf0be63,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.65, 11, 10, 1, true), beaconMat);
      beacon.position.y = 5.6;
      beacon.visible = idx === 0;
      group.add(beacon);

      const ringGeo = new THREE.RingGeometry(1.4, 1.75, 24);
      ringGeo.rotateX(-Math.PI * 0.5);
      const ringMat = new THREE.MeshBasicMaterial({
        color: idx === 0 ? 0xf0be63 : 0x6c6582,
        transparent: true,
        opacity: idx === 0 ? 0.85 : 0.35,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = 0.08;
      group.add(ring);

      this.root.add(group);
      this.sequencePillars.push({
        kind: 'seq_pillar',
        index: idx,
        group,
        crystal,
        crystalMat,
        beacon,
        ringMat,
        position: new THREE.Vector3(pos.x, 0, pos.z),
        radius: 1.45,
        lit: false,
        alive: true,
        wrongFlash: 0
      });
    });
    this._syncSequencePillarVisuals();
  }

  _syncSequencePillarVisuals() {
    for (const p of this.sequencePillars) {
      const isNext = !p.lit && p.index === this.pillarStep;
      p.beacon.visible = isNext;
      if (p.lit) {
        p.crystalMat.emissive.setHex(0x54c489);
        p.crystalMat.emissiveIntensity = 2.0;
        p.ringMat.color.setHex(0x54c489);
        p.ringMat.opacity = 0.78;
      } else if (isNext) {
        p.crystalMat.emissive.setHex(0xf0be63);
        p.crystalMat.emissiveIntensity = 1.9;
        p.ringMat.color.setHex(0xf0be63);
        p.ringMat.opacity = 0.9;
      } else {
        p.crystalMat.emissive.setHex(0x5d5673);
        p.crystalMat.emissiveIntensity = 0.45;
        p.ringMat.color.setHex(0x6c6582);
        p.ringMat.opacity = 0.32;
      }
    }
  }

  _tryIgnitePillar(pillar, particles, callbacks) {
    if (!pillar || pillar.lit) return false;
    if (pillar.index === this.pillarStep) {
      pillar.lit = true;
      pillar.alive = false;
      this.pillarStep += 1;
      this._syncSequencePillarVisuals();
      if (particles) {
        particles.spawnBurst(new THREE.Vector3(pillar.position.x, 2.2, pillar.position.z), {
          count: 28,
          color: 0xf0be63,
          secondaryColor: 0x54c489,
          speed: 6.5,
          upward: 3.4,
          life: 0.65
        });
      }
      if (callbacks && callbacks.onPillarLit) {
        callbacks.onPillarLit(this.pillarStep, this.sequencePillars.length);
      }
      if (this.pillarStep >= this.sequencePillars.length) {
        this._unlockPortal(callbacks);
      }
      return true;
    } else {
      pillar.wrongFlash = 0.45;
      if (callbacks && callbacks.onPillarWrongOrder) {
        callbacks.onPillarWrongOrder(this.pillarStep + 1);
      }
      return false;
    }
  }

  _buildShrine(obj) {
    const pos = obj.shrinePos || { x: 0, z: -2 };
    const maxHp = obj.shrineHp || 220;
    const group = new THREE.Group();
    group.position.set(pos.x, 0, pos.z);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.7, 2.1, 0.9, 8),
      new THREE.MeshStandardMaterial({ color: 0x4b475c, roughness: 0.8 })
    );
    plinth.position.y = 0.45;
    group.add(plinth);

    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xfff3d1,
      emissive: 0xf0be63,
      emissiveIntensity: 1.75,
      roughness: 0.2
    });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), crystalMat);
    crystal.scale.set(0.9, 1.5, 0.9);
    crystal.position.y = 2.4;
    group.add(crystal);

    const dome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.4, 1),
      new THREE.MeshBasicMaterial({ color: 0xf0be63, transparent: true, opacity: 0.22, wireframe: true })
    );
    dome.position.y = 1.9;
    group.add(dome);

    this.root.add(group);
    this.shrine = {
      group,
      crystal,
      crystalMat,
      dome,
      position: new THREE.Vector3(pos.x, 0, pos.z),
      radius: 2.15,
      hp: maxHp,
      maxHp,
      hitFlash: 0
    };
    this.shrineWaves = obj.waves || [];
    this.shrineWaveIdx = 0;
    this._spawnShrineWave(null);
  }

  _spawnShrineWave(callbacks) {
    if (this.shrineWaveIdx >= this.shrineWaves.length) return;
    const wave = this.shrineWaves[this.shrineWaveIdx];
    this.shrineWaveIdx += 1;
    for (const def of wave) {
      this._spawnEnemy(def.kind || 'charger', def.x, def.z);
    }
    if (callbacks && callbacks.onWaveSpawn) {
      callbacks.onWaveSpawn(this.shrineWaveIdx, this.shrineWaves.length);
    }
  }

  _buildMentor(obj) {
    const start = obj.startPos || { x: 0, z: 15 };
    const maxHp = obj.mentorHp || 210;
    const group = new THREE.Group();
    group.position.set(start.x, 0, start.z);

    const robeMat = new THREE.MeshStandardMaterial({ color: 0x45246b, roughness: 0.72 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xf0be63, roughness: 0.35, metalness: 0.6 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6c09e, roughness: 0.65 });

    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.25, 10), robeMat);
    skirt.position.y = 0.62;
    group.add(skirt);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.72, 10), robeMat);
    torso.position.y = 1.3;
    group.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8), skinMat);
    head.position.y = 1.9;
    group.add(head);

    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 14), trimMat);
    circlet.rotation.x = Math.PI * 0.5;
    circlet.position.y = 2.02;
    group.add(circlet);

    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.1, 6), trimMat);
    staff.position.set(0.42, 1.05, -0.15);
    group.add(staff);

    const staffGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xb784ff, emissiveIntensity: 1.9 })
    );
    staffGem.position.set(0.42, 2.22, -0.15);
    group.add(staffGem);

    const auraGeo = new THREE.RingGeometry(0.95, 1.15, 24);
    auraGeo.rotateX(-Math.PI * 0.5);
    const aura = new THREE.Mesh(
      auraGeo,
      new THREE.MeshBasicMaterial({ color: 0xb784ff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })
    );
    aura.position.y = 0.08;
    group.add(aura);

    this.root.add(group);
    this.mentor = {
      group,
      staffGem,
      aura,
      position: new THREE.Vector3(start.x, 0, start.z),
      radius: 0.85,
      hp: maxHp,
      maxHp,
      waypoints: (obj.waypoints || [{ x: 0, z: -18 }]).map((w) => new THREE.Vector3(w.x, 0, w.z)),
      wpIdx: 0,
      speed: 3.15,
      halted: false,
      arrived: false,
      hitFlash: 0
    };
  }

  _buildCollapsePath(obj) {
    const startZ = obj.startZ || 25;
    const endZ = obj.endZ || -18;
    const arenaR = this.levelData.arenaRadius || 27;

    const chasmGeo = new THREE.PlaneGeometry(arenaR * 2.1, 1);
    chasmGeo.rotateX(-Math.PI * 0.5);
    const chasmMat = new THREE.MeshBasicMaterial({
      color: this.biomeData && this.biomeData.id === 'volcano' ? 0x3b0b08 : 0x0c0918,
      transparent: true,
      opacity: 0.82,
      depthWrite: false
    });
    const chasmMesh = new THREE.Mesh(chasmGeo, chasmMat);
    chasmMesh.position.set(0, 0.06, startZ);
    this.root.add(chasmMesh);

    const edgeGeo = new THREE.PlaneGeometry(arenaR * 2.1, 2.2);
    edgeGeo.rotateX(-Math.PI * 0.5);
    const edgeMat = new THREE.MeshBasicMaterial({
      color: 0xff5a2b,
      transparent: true,
      opacity: 0.52,
      depthWrite: false
    });
    const edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);
    edgeMesh.position.set(0, 0.08, startZ);
    this.root.add(edgeMesh);

    this.collapse = {
      startZ,
      endZ,
      currentZ: startZ,
      speed: obj.speed || 1.5,
      chasmMesh,
      edgeMesh,
      damageTick: 0
    };
  }

  _buildLoreTablet(levelData, saveState) {
    if (!levelData.loreId || !levelData.lorePos) return;
    const alreadyFound =
      saveState &&
      saveState.progress &&
      Array.isArray(saveState.progress.loreFound) &&
      saveState.progress.loreFound.includes(levelData.loreId);

    const group = new THREE.Group();
    group.position.set(levelData.lorePos.x, 0, levelData.lorePos.z);

    const tablet = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 1.05, 0.16),
      new THREE.MeshStandardMaterial({
        color: 0x3a324f,
        emissive: 0xf0be63,
        emissiveIntensity: alreadyFound ? 0.3 : 1.25,
        roughness: 0.35
      })
    );
    tablet.position.y = 1.25;
    group.add(tablet);

    const auraGeo = new THREE.RingGeometry(0.7, 0.95, 24);
    auraGeo.rotateX(-Math.PI * 0.5);
    const aura = new THREE.Mesh(
      auraGeo,
      new THREE.MeshBasicMaterial({
        color: 0xf0be63,
        transparent: true,
        opacity: alreadyFound ? 0.25 : 0.72,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    aura.position.y = 0.08;
    group.add(aura);

    this.root.add(group);
    this.loreTablet = {
      id: levelData.loreId,
      group,
      tablet,
      position: new THREE.Vector3(levelData.lorePos.x, 0, levelData.lorePos.z),
      collected: alreadyFound
    };
    if (alreadyFound) group.visible = false;
  }

  _buildPortal(levelData, biomeData) {
    const accent = biomeData ? biomeData.accentLightColor : 0xb784ff;
    const pPos = levelData.portalPos || { x: 0, z: -21 };
    const portalGroup = new THREE.Group();
    portalGroup.position.set(pPos.x, 0, pPos.z);

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x4b465c,
      emissive: accent,
      emissiveIntensity: 0.15,
      roughness: 0.55,
      metalness: 0.35
    });
    const frame = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.24, 8, 28), frameMat);
    frame.position.y = 2.45;
    portalGroup.add(frame);

    const coreMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const coreDisc = new THREE.Mesh(new THREE.CircleGeometry(2.05, 28), coreMat);
    coreDisc.position.y = 2.45;
    portalGroup.add(coreDisc);

    const floorGeo = new THREE.RingGeometry(1.75, 2.35, 28);
    floorGeo.rotateX(-Math.PI * 0.5);
    const floorMat = new THREE.MeshBasicMaterial({
      color: 0xf0be63,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const floorRing = new THREE.Mesh(floorGeo, floorMat);
    floorRing.position.y = 0.07;
    portalGroup.add(floorRing);

    this.root.add(portalGroup);
    this.portal = {
      group: portalGroup,
      frame,
      frameMat,
      coreDisc,
      coreMat,
      floorRing,
      floorMat,
      position: new THREE.Vector3(pPos.x, 0, pPos.z)
    };
  }

  _unlockPortal(callbacks) {
    if (this.portalUnlocked) return;
    this.portalUnlocked = true;
    if (this.portal) {
      this.portal.frameMat.emissiveIntensity = 1.75;
      this.portal.coreMat.opacity = 0.72;
      this.portal.floorMat.opacity = 0.88;
    }
    if (callbacks && callbacks.onPortalUnlocked) callbacks.onPortalUnlocked();
  }

  applyDifficulty(difficulty) {
    this.difficulty = difficulty;
    if (!this.active || !this.levelData || !difficulty) return;
    const hpMult = (difficulty.enemyHpMult || 1.0) * (this.levelData.enemyHpScale || 1.0);
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const spec = ARCHETYPE_BASE[e.kind] || ARCHETYPE_BASE.caster;
      const ratio = e.maxHp > 0 ? e.hp / e.maxHp : 1;
      e.maxHp = Math.round(spec.hp * hpMult);
      e.hp = Math.max(1, Math.round(e.maxHp * ratio));
    }
  }

  getAliveTargets() {
    const out = [];
    for (const e of this.enemies) if (e.alive) out.push(e);
    return out;
  }

  getNearestTarget(fromPos, maxRange = Infinity) {
    if (!this.active) return null;
    let best = null;
    let bestDistSq = maxRange * maxRange;
    for (const t of this.getAliveTargets()) {
      const dSq = fromPos.distanceToSquared(t.position);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = t;
      }
    }
    return best;
  }

  getNearestTargetPosition(fromPos) {
    const t = this.getNearestTarget(fromPos);
    if (t) return t.position;
    if (this.objectiveType === 'light_pillars') {
      const nextP = this.sequencePillars[this.pillarStep];
      if (nextP && !nextP.lit) return nextP.position;
    }
    return null;
  }

  findProjectileHit(pos, projRadius) {
    if (!this.active) return null;
    for (const t of this.getAliveTargets()) {
      const centerY = t.kind === 'charger' ? 1.15 : 1.65;
      const dx = pos.x - t.position.x;
      const dy = pos.y - centerY;
      const dz = pos.z - t.position.z;
      const hitR = t.radius + projRadius + 0.32;
      if (dx * dx + dy * dy + dz * dz <= hitR * hitR) {
        return t;
      }
    }
    // Allow casting spells directly at unlit sequence pillars
    for (const p of this.sequencePillars) {
      if (p.lit) continue;
      const dx = pos.x - p.position.x;
      const dy = pos.y - 2.0;
      const dz = pos.z - p.position.z;
      const hitR = p.radius + projRadius + 0.35;
      if (dx * dx + dy * dy + dz * dz <= hitR * hitR) {
        return p;
      }
    }
    return null;
  }

  damageTarget(target, amount, statusEffects = [], particles = null, callbacks = {}, hitOrigin = null, isAoE = false) {
    if (!target) return { dealt: 0, killed: false, blocked: false };

    if (target.kind === 'seq_pillar') {
      this._tryIgnitePillar(target, particles, callbacks);
      return { dealt: 0, killed: false, blocked: false, pillarHit: true };
    }

    if (!target.alive) return { dealt: 0, killed: false, blocked: false };

    // Shield Bearer frontal shield blocks 80% of non-AoE shots when not frozen/stunned
    let blocked = false;
    let finalAmount = amount;
    if (
      target.kind === 'shield_bearer' &&
      !isAoE &&
      hitOrigin &&
      target.freezeTimer <= 0 &&
      target.state !== 'stun'
    ) {
      const toHitX = hitOrigin.x - target.position.x;
      const toHitZ = hitOrigin.z - target.position.z;
      const len = Math.hypot(toHitX, toHitZ) || 1;
      const fwdX = Math.sin(target.facingYaw);
      const fwdZ = Math.cos(target.facingYaw);
      const dot = (toHitX * fwdX + toHitZ * fwdZ) / len;
      if (dot > 0.35) {
        blocked = true;
        finalAmount = Math.max(1, amount * 0.2);
        if (particles) {
          particles.spawnBurst(new THREE.Vector3(target.position.x + fwdX * 1.1, 1.3, target.position.z + fwdZ * 1.1), {
            count: 10,
            color: 0x67d8ff,
            secondaryColor: 0xffffff,
            speed: 4.5,
            upward: 1.4,
            life: 0.3
          });
        }
      }
    }

    const dealt = Math.max(1, Math.round(finalAmount));
    target.hp = Math.max(0, target.hp - dealt);
    target.hitFlash = 0.14;

    if (!blocked && Array.isArray(statusEffects)) {
      for (const ef of statusEffects) {
        if (!ef) continue;
        if (ef.type === 'burn') {
          target.burnTimer = Math.max(target.burnTimer, ef.duration);
          target.burnDps = Math.max(target.burnDps, ef.dps);
        } else if (ef.type === 'slow') {
          target.slowTimer = Math.max(target.slowTimer, ef.duration);
        } else if (ef.type === 'freeze') {
          target.freezeTimer = Math.max(target.freezeTimer, ef.duration);
        } else if (ef.type === 'root') {
          target.rootTimer = Math.max(target.rootTimer, ef.duration);
        }
      }
    }

    if (target.hp <= 0) {
      target.alive = false;
      this._clearEnemyTelegraph(target);
      target.group.visible = false;
      if (particles) {
        particles.spawnBurst(new THREE.Vector3(target.position.x, 1.5, target.position.z), {
          count: 24,
          color: this.biomeData ? this.biomeData.accentLightColor : 0xb784ff,
          secondaryColor: 0xf0be63,
          speed: 7.0,
          upward: 3.2,
          life: 0.6
        });
      }
      if (callbacks && callbacks.onSentinelDefeated) {
        callbacks.onSentinelDefeated(target);
      }
      this._checkShrineWaveProgress(callbacks);
      return { dealt, killed: true, blocked };
    }

    return { dealt, killed: false, blocked };
  }

  damageInRadius(centerPos, radius, amount, statusEffects = [], particles = null, callbacks = {}) {
    let totalDealt = 0;
    let hits = 0;
    const hitEvents = [];
    for (const t of this.getAliveTargets()) {
      const dist = Math.hypot(t.position.x - centerPos.x, t.position.z - centerPos.z);
      if (dist <= radius + t.radius) {
        const res = this.damageTarget(t, amount, statusEffects, particles, callbacks, centerPos, true);
        totalDealt += res.dealt;
        hits++;
        if (res.dealt > 0) {
          hitEvents.push({ x: t.position.x, z: t.position.z, dealt: res.dealt });
        }
      }
    }
    return { totalDealt, hits, hitEvents };
  }

  _checkShrineWaveProgress(callbacks) {
    if (this.objectiveType !== 'protect_shrine' || this.portalUnlocked) return;
    const alive = this.getAliveTargets().length;
    if (alive <= 1 && this.shrineWaveIdx < this.shrineWaves.length) {
      this._spawnShrineWave(callbacks);
    } else if (alive === 0 && this.shrineWaveIdx >= this.shrineWaves.length) {
      this._unlockPortal(callbacks);
    }
  }

  getObjectiveHint() {
    if (this.objectiveType === 'light_pillars') return 'Light the glowing Rune Pillars in order (walk close or cast at the golden beacon)!';
    if (this.objectiveType === 'ambush') return 'Survive the ambush until the timer hits zero!';
    if (this.objectiveType === 'protect_shrine') return 'Defend the central Elder Shrine from incoming waves!';
    if (this.objectiveType === 'escort_mentor') return 'Escort Archmage Veyra safely to the northern Portal!';
    if (this.objectiveType === 'escape_collapse') return 'The ground is collapsing behind you — race to the northern Portal!';
    return 'Clear the threats to unlock the Realm Portal!';
  }

  getObjectiveText() {
    if (!this.active) return '';
    if (this.portalUnlocked && this.objectiveType !== 'escape_collapse') {
      return '✦ Objective Complete — Step into the Realm Portal!';
    }
    if (this.objectiveType === 'light_pillars') {
      return `Light Pillars in Order: ${this.pillarStep} / ${this.sequencePillars.length}`;
    }
    if (this.objectiveType === 'ambush') {
      return `Survive Ambush: ${this.ambushRemaining.toFixed(1)}s remaining`;
    }
    if (this.objectiveType === 'protect_shrine') {
      const rem = this.getAliveTargets().length;
      return `Protect Shrine · Wave ${this.shrineWaveIdx}/${this.shrineWaves.length} · Foes: ${rem}`;
    }
    if (this.objectiveType === 'escort_mentor') {
      const status = this.mentor && this.mentor.halted ? 'Veyra Halted — Clear Nearby Foes!' : 'Escort Archmage Veyra to the Portal';
      return status;
    }
    if (this.objectiveType === 'escape_collapse') {
      return '⚠ Escape the Collapsing Path — Reach the Northern Portal!';
    }
    return '';
  }

  getObjectiveMeter() {
    if (!this.active) return null;
    if (this.objectiveType === 'protect_shrine' && this.shrine) {
      const pct = (this.shrine.hp / Math.max(1, this.shrine.maxHp)) * 100;
      return {
        label: `Elder Shrine: ${Math.ceil(this.shrine.hp)} / ${this.shrine.maxHp} HP`,
        pct,
        kind: pct < 35 ? 'danger' : 'shrine'
      };
    }
    if (this.objectiveType === 'escort_mentor' && this.mentor) {
      const pct = (this.mentor.hp / Math.max(1, this.mentor.maxHp)) * 100;
      return {
        label: `Archmage Veyra: ${Math.ceil(this.mentor.hp)} / ${this.mentor.maxHp} HP`,
        pct,
        kind: pct < 35 ? 'danger' : 'mentor'
      };
    }
    if (this.objectiveType === 'ambush' && !this.portalUnlocked) {
      const pct = (this.ambushRemaining / Math.max(1, this.ambushTotal)) * 100;
      return {
        label: `Ambush Timer: ${this.ambushRemaining.toFixed(1)}s`,
        pct,
        kind: 'timer'
      };
    }
    if (this.objectiveType === 'escape_collapse' && this.collapse) {
      const total = Math.max(1, this.collapse.startZ - this.collapse.endZ);
      const pct = Math.max(0, Math.min(100, ((this.collapse.startZ - this.collapse.currentZ) / total) * 100));
      return {
        label: `Collapse Progress: ${Math.round(pct)}%`,
        pct,
        kind: pct > 70 ? 'danger' : 'timer'
      };
    }
    return null;
  }

  isPortalReady() {
    return this.active && this.portalUnlocked;
  }

  update(dt, player, arenaRadius, pillars, particles, callbacks, decoyPos = null) {
    if (!this.active || this.failed) return;
    this.animTime += dt;

    // 1. Objective-specific updates
    if (this.objectiveType === 'light_pillars') {
      for (const p of this.sequencePillars) {
        p.crystal.rotation.y += dt * (p.lit ? 2.6 : 1.3);
        if (p.wrongFlash > 0) {
          p.wrongFlash = Math.max(0, p.wrongFlash - dt);
          p.crystalMat.emissive.setHex(p.wrongFlash > 0 ? 0xff4d6d : 0x5d5673);
          p.crystalMat.emissiveIntensity = p.wrongFlash > 0 ? 2.5 : 0.45;
        }
        if (!p.lit && p.index === this.pillarStep) {
          const d = Math.hypot(player.position.x - p.position.x, player.position.z - p.position.z);
          if (d <= 2.7) {
            this._tryIgnitePillar(p, particles, callbacks);
          }
        }
      }
    } else if (this.objectiveType === 'ambush' && !this.portalUnlocked) {
      this.ambushRemaining = Math.max(0, this.ambushRemaining - dt);
      this.ambushWaveTimer -= dt;
      if (this.ambushWaveTimer <= 0 && this.ambushRemaining > 4) {
        const obj = this.levelData.objective || {};
        this.ambushWaveTimer = obj.waveInterval || 11;
        const alive = this.getAliveTargets().length;
        const roster = obj.waveRoster || ['charger', 'shield_bearer', 'caster'];
        const toSpawn = Math.max(0, Math.min(2, 5 - alive));
        for (let i = 0; i < toSpawn; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = (arenaRadius - 4.5);
          const kind = roster[Math.floor(Math.random() * roster.length)];
          this._spawnEnemy(kind, Math.cos(a) * r, Math.sin(a) * r);
        }
      }
      if (this.ambushRemaining <= 0) {
        for (const e of this.enemies) {
          if (!e.alive) continue;
          e.alive = false;
          this._clearEnemyTelegraph(e);
          e.group.visible = false;
          if (particles) {
            particles.spawnBurst(new THREE.Vector3(e.position.x, 1.5, e.position.z), {
              count: 14, color: 0xf0be63, speed: 5, upward: 2.5, life: 0.45
            });
          }
        }
        this._unlockPortal(callbacks);
      }
    } else if (this.objectiveType === 'protect_shrine' && this.shrine) {
      this.shrine.crystal.rotation.y += dt * 1.6;
      this.shrine.dome.rotation.y -= dt * 0.5;
      if (this.shrine.hitFlash > 0) {
        this.shrine.hitFlash = Math.max(0, this.shrine.hitFlash - dt);
        this.shrine.crystalMat.emissive.setHex(this.shrine.hitFlash > 0 ? 0xff4d6d : 0xf0be63);
      }
      this._checkShrineWaveProgress(callbacks);
    } else if (this.objectiveType === 'escort_mentor' && this.mentor && !this.mentor.arrived) {
      this.mentor.staffGem.rotation.y += dt * 2.5;
      const nearbyThreat = this.getAliveTargets().some(
        (e) => e.position.distanceTo(this.mentor.position) <= 9.5
      );
      this.mentor.halted = nearbyThreat;
      if (!nearbyThreat && this.mentor.wpIdx < this.mentor.waypoints.length) {
        const wp = this.mentor.waypoints[this.mentor.wpIdx];
        const dx = wp.x - this.mentor.position.x;
        const dz = wp.z - this.mentor.position.z;
        const d = Math.hypot(dx, dz);
        if (d <= 1.2) {
          this.mentor.wpIdx += 1;
          if (this.mentor.wpIdx >= this.mentor.waypoints.length) {
            this.mentor.arrived = true;
            this._unlockPortal(callbacks);
          }
        } else {
          this.mentor.position.x += (dx / d) * this.mentor.speed * dt;
          this.mentor.position.z += (dz / d) * this.mentor.speed * dt;
          this.mentor.group.rotation.y = Math.atan2(dx, dz);
        }
      }
      this.mentor.group.position.set(this.mentor.position.x, 0, this.mentor.position.z);
    } else if (this.objectiveType === 'escape_collapse' && this.collapse) {
      this.collapse.currentZ = Math.max(this.collapse.endZ, this.collapse.currentZ - this.collapse.speed * dt);
      const collapsedDepth = Math.max(0.5, this.collapse.startZ - this.collapse.currentZ);
      this.collapse.chasmMesh.scale.z = collapsedDepth;
      this.collapse.chasmMesh.position.z = this.collapse.currentZ + collapsedDepth * 0.5;
      this.collapse.edgeMesh.position.z = this.collapse.currentZ;

      if (player.position.z > this.collapse.currentZ - 0.6) {
        this.collapse.damageTick -= dt;
        if (this.collapse.damageTick <= 0) {
          this.collapse.damageTick = 0.65;
          if (callbacks && callbacks.onHitPlayer) {
            callbacks.onHitPlayer(16, null);
          }
        }
      } else {
        this.collapse.damageTick = 0;
      }
    }

    // 2. Enemy AI updates (Chargers, Shield Bearers, Ranged Casters)
    this._updateEnemies(dt, player, arenaRadius, pillars, particles, callbacks, decoyPos);
    this._updateEnemyOrbs(dt, player, pillars, particles, callbacks);

    // 3. Lore Tablet & Portal
    if (this.loreTablet && !this.loreTablet.collected) {
      this.loreTablet.tablet.rotation.y += dt * 1.3;
      this.loreTablet.tablet.position.y = 1.25 + Math.sin(this.animTime * 2.5) * 0.14;
      const dist = Math.hypot(player.position.x - this.loreTablet.position.x, player.position.z - this.loreTablet.position.z);
      if (dist <= 2.2) {
        this.loreTablet.collected = true;
        this.loreTablet.group.visible = false;
        if (callbacks && callbacks.onCollectLore) callbacks.onCollectLore(this.loreTablet.id, 30);
      }
    }

    if (this.portal) {
      this.portal.frame.rotation.z += dt * (this.portalUnlocked ? 1.1 : 0.2);
      if (this.portalUnlocked && !this.portalTriggered) {
        this.portal.coreMat.opacity = 0.56 + Math.sin(this.animTime * 4) * 0.16;
        const dist = Math.hypot(player.position.x - this.portal.position.x, player.position.z - this.portal.position.z);
        if (dist <= 2.7) {
          this.portalTriggered = true;
          if (callbacks && callbacks.onEnterPortal) callbacks.onEnterPortal();
        }
      }
    }
  }

  _damageObjectiveAlly(targetType, damage, callbacks) {
    if (targetType === 'shrine' && this.shrine) {
      this.shrine.hp = Math.max(0, this.shrine.hp - damage);
      this.shrine.hitFlash = 0.25;
      if (callbacks && callbacks.onAllyHit) callbacks.onAllyHit('Elder Shrine');
      if (this.shrine.hp <= 0 && !this.failed) {
        this.failed = true;
        if (callbacks && callbacks.onObjectiveFailed) {
          callbacks.onObjectiveFailed('The Elder Shrine was shattered! Intercept Chargers and Casters before they reach the Shrine.');
        }
      }
    } else if (targetType === 'mentor' && this.mentor) {
      this.mentor.hp = Math.max(0, this.mentor.hp - damage);
      this.mentor.hitFlash = 0.25;
      if (callbacks && callbacks.onAllyHit) callbacks.onAllyHit('Archmage Veyra');
      if (this.mentor.hp <= 0 && !this.failed) {
        this.failed = true;
        if (callbacks && callbacks.onObjectiveFailed) {
          callbacks.onObjectiveFailed('Archmage Veyra was overwhelmed! Clear blockers quickly to keep her safe.');
        }
      }
    }
  }

  _pickEnemyTarget(enemy, player, decoyPos) {
    if (decoyPos) return { pos: decoyPos, type: 'decoy', radius: 0.9 };
    const distPlayer = enemy.position.distanceTo(player.position);
    if (this.objectiveType === 'protect_shrine' && this.shrine && distPlayer > 6.5) {
      return { pos: this.shrine.position, type: 'shrine', radius: this.shrine.radius };
    }
    if (this.objectiveType === 'escort_mentor' && this.mentor && distPlayer > 6.5) {
      return { pos: this.mentor.position, type: 'mentor', radius: this.mentor.radius };
    }
    return { pos: player.position, type: 'player', radius: player.radius };
  }

  _updateEnemies(dt, player, arenaRadius, pillars, particles, callbacks, decoyPos) {
    const baseDmg = (this.levelData.enemyDamage || 13) * (this.difficulty ? this.difficulty.enemyDamageMult : 1.0);
    const teleBonus = this.difficulty ? this.difficulty.telegraphBonus : 0;

    for (const e of this.enemies) {
      if (!e.alive) continue;

      // Burn DoT
      if (e.burnTimer > 0) {
        e.burnTimer = Math.max(0, e.burnTimer - dt);
        e.burnAccum += dt;
        if (e.burnAccum >= 0.5) {
          e.burnAccum -= 0.5;
          const res = this.damageTarget(e, e.burnDps * 0.5, [], particles, callbacks, null, true);
          if (res.dealt > 0 && callbacks && callbacks.onBurnTick) callbacks.onBurnTick(res.dealt);
          if (!e.alive) continue;
        }
      }

      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
      if (e.rootTimer > 0) e.rootTimer = Math.max(0, e.rootTimer - dt);
      if (e.freezeTimer > 0) {
        e.freezeTimer = Math.max(0, e.freezeTimer - dt);
        e.bodyMat.emissive.setHex(0x67d8ff);
        e.bodyMat.emissiveIntensity = 0.85;
        continue;
      }

      const spdScale = e.slowTimer > 0 ? 0.6 : 1.0;
      const target = this._pickEnemyTarget(e, player, decoyPos);
      const dx = target.pos.x - e.position.x;
      const dz = target.pos.z - e.position.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const desiredYaw = Math.atan2(dx, dz);

      if (e.state === 'stun') {
        e.stateTimer -= dt;
        e.core.rotation.y += dt * 10;
        if (e.stateTimer <= 0) e.state = 'move';
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        const total = Math.max(0.45, (e.kind === 'charger' ? 0.85 : 0.72) + teleBonus);
        const prog = THREE.MathUtils.clamp(1 - e.stateTimer / total, 0.05, 1.0);
        if (e.telegraphVisual && e.telegraphVisual.progress) {
          if (e.kind === 'charger') e.telegraphVisual.progress.scale.set(1, 1, prog);
          else e.telegraphVisual.progress.scale.set(prog, 1, prog);
        }
        if (e.kind === 'caster') {
          e.core.scale.setScalar(1.2 + Math.sin(this.animTime * 28) * 0.22);
          e.coreMat.emissiveIntensity = 3.4;
        }
        if (e.stateTimer <= 0) {
          this._clearEnemyTelegraph(e);
          e.core.scale.setScalar(1.0);
          e.coreMat.emissiveIntensity = 1.8;

          if (e.kind === 'charger') {
            e.state = 'dash';
            e.stateTimer = 0.52;
            e.dashHit = false;
          } else if (e.kind === 'shield_bearer') {
            const slamDmg = Math.round(baseDmg * e.damageMult);
            if (dist <= 4.3 + target.radius) {
              if (target.type === 'player' && callbacks.onHitPlayer) callbacks.onHitPlayer(slamDmg, e);
              else if (target.type === 'shrine' || target.type === 'mentor') this._damageObjectiveAlly(target.type, slamDmg, callbacks);
            }
            if (particles) {
              particles.spawnBurst(new THREE.Vector3(e.position.x, 0.7, e.position.z), {
                count: 14, color: 0x67d8ff, speed: 5.5, upward: 1.5, life: 0.35
              });
            }
            e.state = 'move';
            e.attackCooldown = 2.6;
          } else {
            // Ranged Caster fires 1 orb (Ch 1–3) or 3-orb fan (Ch 4–6)
            const orbDmg = Math.round(baseDmg * e.damageMult);
            const count = (this.levelData.chapter || 1) >= 4 ? 3 : 1;
            const spread = 0.34;
            for (let i = 0; i < count; i++) {
              const offset = count > 1 ? (i - 1) * spread : 0;
              const ang = Math.atan2(e.dashDir.x, e.dashDir.z) + offset;
              this._spawnEnemyOrb(
                new THREE.Vector3(e.position.x, 1.7, e.position.z),
                new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang)),
                orbDmg,
                e,
                target.type
              );
            }
            e.state = 'move';
            e.attackCooldown = 2.6 + Math.random() * 1.1;
          }
        }
      } else if (e.state === 'dash') {
        e.stateTimer -= dt;
        const dashSpd = 17.5 * spdScale;
        if (e.rootTimer <= 0) {
          e.position.x += e.dashDir.x * dashSpd * dt;
          e.position.z += e.dashDir.z * dashSpd * dt;
        }
        // Check pillar slam stun
        let slammedPillar = false;
        for (const p of pillars) {
          const pdx = e.position.x - p.x;
          const pdz = e.position.z - p.z;
          const minD = p.radius + e.radius;
          if (pdx * pdx + pdz * pdz < minD * minD) {
            slammedPillar = true;
            break;
          }
        }
        if (slammedPillar) {
          e.state = 'stun';
          e.stateTimer = 1.8;
          e.attackCooldown = 2.4;
          if (particles) {
            particles.spawnBurst(new THREE.Vector3(e.position.x, 1.4, e.position.z), {
              count: 16, color: 0xf5d08a, speed: 5, upward: 2.2, life: 0.45
            });
          }
        } else if (!e.dashHit && dist <= e.radius + target.radius + 0.55) {
          e.dashHit = true;
          const dmg = Math.round(baseDmg * e.damageMult);
          if (target.type === 'player' && callbacks.onHitPlayer) callbacks.onHitPlayer(dmg, e);
          else if (target.type === 'shrine' || target.type === 'mentor') this._damageObjectiveAlly(target.type, dmg, callbacks);
        }
        if (e.state === 'dash' && e.stateTimer <= 0) {
          e.state = 'move';
          e.attackCooldown = 2.8 + Math.random() * 0.8;
        }
      } else {
        // Move & seek attack window
        e.facingYaw = desiredYaw;
        e.attackCooldown -= dt * spdScale;
        const spd = e.moveSpeed * spdScale;

        if (e.rootTimer <= 0) {
          if (e.kind === 'caster') {
            if (dist > 13.5) {
              e.position.x += (dx / dist) * spd * dt;
              e.position.z += (dz / dist) * spd * dt;
            } else if (dist < 6.5) {
              e.position.x -= (dx / dist) * spd * 0.6 * dt;
              e.position.z -= (dz / dist) * spd * 0.6 * dt;
            } else {
              e.position.x += (-dz / dist) * spd * 0.55 * dt;
              e.position.z += (dx / dist) * spd * 0.55 * dt;
            }
          } else if (dist > (e.kind === 'shield_bearer' ? 2.6 : 4.2)) {
            e.position.x += (dx / dist) * spd * dt;
            e.position.z += (dz / dist) * spd * dt;
          }
        }

        if (e.attackCooldown <= 0 && player.alive) {
          if (e.kind === 'charger' && dist <= 14.5) {
            e.state = 'telegraph';
            e.stateTimer = Math.max(0.5, 0.85 + teleBonus);
            e.dashDir.set(dx / dist, 0, dz / dist);
            const lane = createWarningLine(11.5, 2.2, 0xff5a45);
            lane.group.position.set(e.position.x, 0.09, e.position.z);
            lane.group.rotation.y = e.facingYaw;
            this.root.add(lane.group);
            e.telegraphVisual = lane;
          } else if (e.kind === 'shield_bearer' && dist <= 4.1 + target.radius) {
            e.state = 'telegraph';
            e.stateTimer = Math.max(0.48, 0.75 + teleBonus);
            const ring = createWarningRing(4.2, 0x67d8ff);
            ring.group.position.set(e.position.x, 0.09, e.position.z);
            this.root.add(ring.group);
            e.telegraphVisual = ring;
          } else if (e.kind === 'caster' && dist <= 24) {
            e.state = 'telegraph';
            e.stateTimer = Math.max(0.45, 0.72 + teleBonus);
            e.dashDir.set(dx / dist, 0, dz / dist);
          }
        }
      }

      // Clamp inside arena & outside pillars
      const maxR = arenaRadius - e.radius - 0.8;
      const len = Math.hypot(e.position.x, e.position.z);
      if (len > maxR) {
        e.position.x = (e.position.x / len) * maxR;
        e.position.z = (e.position.z / len) * maxR;
      }
      for (const p of pillars) {
        const pdx = e.position.x - p.x;
        const pdz = e.position.z - p.z;
        const minD = p.radius + e.radius;
        const dSq = pdx * pdx + pdz * pdz;
        if (dSq < minD * minD && dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          e.position.x = p.x + (pdx / d) * minD;
          e.position.z = p.z + (pdz / d) * minD;
        }
      }

      e.group.position.set(e.position.x, 0, e.position.z);
      e.group.rotation.y = e.facingYaw;
      e.core.rotation.y += dt * 2.2;
      if (e.group.userData.halo) {
        e.group.userData.halo.rotation.x += dt * 1.9;
        e.group.userData.halo.rotation.y += dt * 1.3;
      }

      if (e.hitFlash > 0) {
        e.hitFlash = Math.max(0, e.hitFlash - dt);
        e.bodyMat.emissive.setHex(0xff8c42);
        e.bodyMat.emissiveIntensity = 0.9;
      } else {
        e.bodyMat.emissive.setHex(this.biomeData ? this.biomeData.accentLightColor : 0xb784ff);
        e.bodyMat.emissiveIntensity = 0.25;
      }
    }
  }

  _spawnEnemyOrb(origin, dir, damage, owner, targetType = 'player') {
    const col = this.biomeData ? this.biomeData.accentLightColor : 0xd96bff;
    const mesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.34, 0),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: col,
        emissiveIntensity: 2.0,
        roughness: 0.2
      })
    );
    mesh.position.copy(origin);
    this.root.add(mesh);
    this.enemyOrbs.push({
      mesh,
      position: origin.clone(),
      dir: dir.clone().normalize(),
      speed: 14.8,
      traveled: 0,
      damage,
      owner,
      targetType
    });
  }

  _updateEnemyOrbs(dt, player, pillars, particles, callbacks) {
    for (let i = this.enemyOrbs.length - 1; i >= 0; i--) {
      const orb = this.enemyOrbs[i];
      const step = orb.speed * dt;
      orb.position.addScaledVector(orb.dir, step);
      orb.traveled += step;
      orb.mesh.position.copy(orb.position);
      orb.mesh.rotation.y += dt * 6;

      let remove = orb.traveled >= 30;
      if (!remove) {
        for (const p of pillars) {
          const pdx = orb.position.x - p.x;
          const pdz = orb.position.z - p.z;
          const r = p.radius + 0.35;
          if (pdx * pdx + pdz * pdz <= r * r) {
            remove = true;
            break;
          }
        }
      }
      if (!remove && player.alive) {
        const pdx = orb.position.x - player.position.x;
        const pdz = orb.position.z - player.position.z;
        const r = player.radius + 0.44;
        if (pdx * pdx + pdz * pdz <= r * r) {
          remove = true;
          if (callbacks && callbacks.onHitPlayer) callbacks.onHitPlayer(orb.damage, orb.owner);
        }
      }
      if (!remove && this.shrine) {
        const d = Math.hypot(orb.position.x - this.shrine.position.x, orb.position.z - this.shrine.position.z);
        if (d <= this.shrine.radius + 0.3) {
          remove = true;
          this._damageObjectiveAlly('shrine', orb.damage, callbacks);
        }
      }
      if (!remove && this.mentor) {
        const d = Math.hypot(orb.position.x - this.mentor.position.x, orb.position.z - this.mentor.position.z);
        if (d <= this.mentor.radius + 0.4) {
          remove = true;
          this._damageObjectiveAlly('mentor', orb.damage, callbacks);
        }
      }
      if (remove) {
        if (particles) {
          particles.spawnBurst(orb.position, {
            count: 8,
            color: this.biomeData ? this.biomeData.accentLightColor : 0xb784ff,
            speed: 3.5,
            upward: 1.2,
            life: 0.3
          });
        }
        this.root.remove(orb.mesh);
        orb.mesh.geometry.dispose();
        orb.mesh.material.dispose();
        this.enemyOrbs.splice(i, 1);
      }
    }
  }

  clear() {
    while (this.root.children.length > 0) {
      const child = this.root.children[0];
      this.root.remove(child);
      child.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
    this.active = false;
    this.enemies = [];
    this.enemyOrbs = [];
    this.sequencePillars = [];
    this.pillarStep = 0;
    this.shrine = null;
    this.shrineWaves = [];
    this.shrineWaveIdx = 0;
    this.mentor = null;
    this.collapse = null;
    this.loreTablet = null;
    this.portal = null;
    this.portalUnlocked = false;
    this.portalTriggered = false;
    this.failed = false;
  }
}
