// PHASE7_HAZARDS_V1
import * as THREE from 'three';

const SAFE_ISLANDS_LAYOUT = [
  { x: 0, z: 16, r: 4.5 },
  { x: -11, z: 4, r: 4.2 },
  { x: 11, z: 4, r: 4.2 },
  { x: -10, z: -8, r: 4.2 },
  { x: 10, z: -8, r: 4.2 },
  { x: 0, z: -18, r: 4.6 }
];

const VOID_TILE_COORDS = [
  { x: -8.5, z: 8.5 },
  { x: 8.5, z: 8.5 },
  { x: -12.5, z: 0 },
  { x: 12.5, z: 0 },
  { x: -8.5, z: -8.5 },
  { x: 8.5, z: -8.5 },
  { x: 0, z: 10.5 },
  { x: 0, z: -5.5 }
];

export class RealmHazardManager {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.active = false;
    this.hazardType = null;
    this.biomeId = null;
    this.levelData = null;
    this.difficulty = null;
    this.presetId = 'medium';
    this.pillars = [];
    this.animTime = 0;

    // Forest: Poison Pools
    this.pools = [];
    this.poolSpawnTimer = 2.6;
    this.poisonTickTimer = 0;
    this.playerInPoison = false;

    // Glacier: Sliding Ice
    this.icePatches = [];
    this.playerOnIce = false;

    // Volcano: Rising Lava + Safe Islands
    this.safeIslands = [];
    this.lavaMesh = null;
    this.lavaEdgeMat = null;
    this.lavaState = 'calm'; // calm | warn | surge
    this.lavaTimer = 8.0;
    this.lavaTickTimer = 0;
    this.playerOnIsland = false;

    // Sunken Ruins: Tidal Floods
    this.floodState = 'calm'; // calm | warn | surge
    this.floodTimer = 7.5;
    this.floodDir = { x: 1, z: 0, label: 'East' };
    this.floodProgress = 0;
    this.floodHitThisWave = false;
    this.floodPlane = null;
    this.floodWall = null;
    this.playerBraced = false;

    // Storm Peaks: Sky Lightning
    this.strikes = [];
    this.strikeBolts = [];
    this.strikeSpawnTimer = 2.4;

    // Void Citadel: Vanishing Floors
    this.voidTiles = [];
    this.voidCycleTimer = 3.2;
  }

  loadLevel(levelData, biomeData, difficulty, pillars = [], presetConfig = null) {
    this.clear();
    if (!levelData || !biomeData) return;

    this.active = true;
    this.levelData = levelData;
    this.biomeId = biomeData.id;
    this.difficulty = difficulty;
    this.pillars = pillars || [];
    this.presetId = (presetConfig && presetConfig.id) || 'medium';

    const map = {
      enchanted_forest: 'poison_pools',
      glacier: 'sliding_ice',
      volcano: 'rising_lava',
      sunken_ruins: 'tidal_floods',
      storm_peaks: 'sky_lightning',
      void_citadel: 'vanishing_floors'
    };
    this.hazardType = map[biomeData.id] || null;

    if (this.hazardType === 'sliding_ice') {
      this._buildIcePatches();
    } else if (this.hazardType === 'rising_lava') {
      this._buildLavaArena(levelData.arenaRadius || 27);
    } else if (this.hazardType === 'tidal_floods') {
      this._buildFloodMeshes(levelData.arenaRadius || 27);
    } else if (this.hazardType === 'vanishing_floors') {
      this._buildVoidTiles();
    }
  }

  applyDifficulty(difficulty) {
    this.difficulty = difficulty;
  }

  applyPreset(presetConfig) {
    this.presetId = (presetConfig && presetConfig.id) || 'medium';
  }

  _buildIcePatches() {
    const sheets = [
      { x: -8, z: 4, r: 8.6 },
      { x: 8, z: -2, r: 9.2 },
      { x: 0, z: -12, r: 7.4 },
      { x: 0, z: 12, r: 7.2 }
    ];
    for (const sh of sheets) {
      const group = new THREE.Group();
      group.position.set(sh.x, 0.045, sh.z);

      const discGeo = new THREE.CircleGeometry(sh.r, 28);
      discGeo.rotateX(-Math.PI * 0.5);
      const discMat = new THREE.MeshStandardMaterial({
        color: 0xaee8ff,
        emissive: 0x3daee0,
        emissiveIntensity: 0.25,
        roughness: 0.14,
        metalness: 0.22,
        transparent: true,
        opacity: 0.52,
        depthWrite: false
      });
      const disc = new THREE.Mesh(discGeo, discMat);
      group.add(disc);

      const rimGeo = new THREE.RingGeometry(sh.r - 0.22, sh.r, 28);
      rimGeo.rotateX(-Math.PI * 0.5);
      const rim = new THREE.Mesh(
        rimGeo,
        new THREE.MeshBasicMaterial({
          color: 0xdff8ff,
          transparent: true,
          opacity: 0.65,
          depthWrite: false
        })
      );
      rim.position.y = 0.01;
      group.add(rim);

      this.root.add(group);
      this.icePatches.push({ x: sh.x, z: sh.z, r: sh.r });
    }
  }

  _buildLavaArena(arenaRadius) {
    // 6 raised safe basalt islands with glowing amber edges
    for (const isl of SAFE_ISLANDS_LAYOUT) {
      const height = 0.52;
      const group = new THREE.Group();
      group.position.set(isl.x, 0, isl.z);

      const stone = new THREE.Mesh(
        new THREE.CylinderGeometry(isl.r, isl.r + 0.35, height, 12),
        new THREE.MeshStandardMaterial({
          color: 0x3d3336,
          roughness: 0.88,
          metalness: 0.08
        })
      );
      stone.position.y = height * 0.5;
      stone.receiveShadow = true;
      group.add(stone);

      const rimGeo = new THREE.RingGeometry(isl.r - 0.28, isl.r + 0.02, 24);
      rimGeo.rotateX(-Math.PI * 0.5);
      const rim = new THREE.Mesh(
        rimGeo,
        new THREE.MeshBasicMaterial({
          color: 0xf5b841,
          transparent: true,
          opacity: 0.82,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      rim.position.y = height + 0.02;
      group.add(rim);

      this.root.add(group);
      this.safeIslands.push({ x: isl.x, z: isl.z, r: isl.r, height });
    }

    // Rising lava sheet
    const lavaGeo = new THREE.CircleGeometry(arenaRadius + 1.5, 40);
    lavaGeo.rotateX(-Math.PI * 0.5);
    const lavaMat = new THREE.MeshBasicMaterial({
      color: 0xff4f1a,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    this.lavaMesh = new THREE.Mesh(lavaGeo, lavaMat);
    this.lavaMesh.position.y = 0.05;
    this.lavaEdgeMat = lavaMat;
    this.root.add(this.lavaMesh);
    this.lavaState = 'calm';
    this.lavaTimer = 8.0;
  }

  _buildFloodMeshes(arenaRadius) {
    const planeGeo = new THREE.CircleGeometry(arenaRadius + 0.8, 36);
    planeGeo.rotateX(-Math.PI * 0.5);
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0x2ec4b6,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    this.floodPlane = new THREE.Mesh(planeGeo, planeMat);
    this.floodPlane.position.y = 0.08;
    this.root.add(this.floodPlane);

    const wallGeo = new THREE.BoxGeometry(arenaRadius * 2.1, 2.2, 1.4);
    const wallMat = new THREE.MeshBasicMaterial({
      color: 0x7df9e8,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    this.floodWall = new THREE.Mesh(wallGeo, wallMat);
    this.floodWall.position.y = 1.1;
    this.root.add(this.floodWall);
    this.floodState = 'calm';
    this.floodTimer = 7.2;
  }

  _buildVoidTiles() {
    const size = 5.4;
    for (const coord of VOID_TILE_COORDS) {
      const group = new THREE.Group();
      group.position.set(coord.x, 0.05, coord.z);

      const tileMat = new THREE.MeshStandardMaterial({
        color: 0x3a2657,
        emissive: 0x9e4bff,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.55,
        roughness: 0.5
      });
      const tile = new THREE.Mesh(new THREE.PlaneGeometry(size, size), tileMat);
      tile.rotation.x = -Math.PI * 0.5;
      group.add(tile);

      const borderGeo = new THREE.RingGeometry(size * 0.44, size * 0.5, 4);
      borderGeo.rotateX(-Math.PI * 0.5);
      borderGeo.rotateY(Math.PI * 0.25);
      const borderMat = new THREE.MeshBasicMaterial({
        color: 0xd977ff,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const border = new THREE.Mesh(borderGeo, borderMat);
      border.position.y = 0.015;
      group.add(border);

      this.root.add(group);
      this.voidTiles.push({
        x: coord.x,
        z: coord.z,
        halfSize: size * 0.5,
        tile,
        tileMat,
        borderMat,
        state: 'solid', // solid | warn | gone
        timer: 0
      });
    }
    this.voidCycleTimer = 3.2;
  }

  _disposeGroup(group) {
    if (!group) return;
    this.root.remove(group);
    group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }

  _resetPlayerFlags(player) {
    if (!player) return;
    player.hazardSlowMult = 1.0;
    player.onIce = false;
    player.extPushX = 0;
    player.extPushZ = 0;
    player.groundOffsetY = 0;
  }

  _spawnPoisonPool(playerPos, arenaRadius) {
    const maxPools = this.presetId === 'low' ? 2 : 3;
    if (this.pools.length >= maxPools) return;

    const angle = Math.random() * Math.PI * 2;
    const dist = 2.5 + Math.random() * 6.5;
    let x = playerPos.x + Math.cos(angle) * dist;
    let z = playerPos.z + Math.sin(angle) * dist;
    const maxR = arenaRadius - 4.2;
    const len = Math.hypot(x, z);
    if (len > maxR) {
      x = (x / len) * maxR;
      z = (z / len) * maxR;
    }
    const radius = 3.3;

    const group = new THREE.Group();
    group.position.set(x, 0.06, z);

    const fillGeo = new THREE.CircleGeometry(radius, 28);
    fillGeo.rotateX(-Math.PI * 0.5);
    const fillMat = new THREE.MeshBasicMaterial({
      color: 0x52c45e,
      transparent: true,
      opacity: 0.16,
      depthWrite: false
    });
    const fill = new THREE.Mesh(fillGeo, fillMat);

    const ringGeo = new THREE.RingGeometry(radius - 0.22, radius, 28);
    ringGeo.rotateX(-Math.PI * 0.5);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.8,
      depthWrite: false
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.01;

    const progGeo = new THREE.CircleGeometry(radius, 28);
    progGeo.rotateX(-Math.PI * 0.5);
    const progMat = new THREE.MeshBasicMaterial({
      color: 0x82f29c,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });
    const prog = new THREE.Mesh(progGeo, progMat);
    prog.scale.set(0.05, 1, 0.05);

    group.add(fill, ring, prog);
    this.root.add(group);
    this.pools.push({
      x,
      z,
      radius,
      group,
      fillMat,
      ringMat,
      prog,
      state: 'telegraph',
      timer: 1.25
    });
  }

  _spawnLightningStrike(playerPos, arenaRadius) {
    const count = this.presetId === 'low' ? 1 : 2;
    for (let i = 0; i < count; i++) {
      let x = playerPos.x;
      let z = playerPos.z;
      if (i > 0) {
        const a = Math.random() * Math.PI * 2;
        const d = 5.5 + Math.random() * 8.5;
        x += Math.cos(a) * d;
        z += Math.sin(a) * d;
      }
      const maxR = arenaRadius - 3.2;
      const len = Math.hypot(x, z);
      if (len > maxR) {
        x = (x / len) * maxR;
        z = (z / len) * maxR;
      }
      const radius = 3.1;

      const group = new THREE.Group();
      group.position.set(x, 0.08, z);

      const borderGeo = new THREE.RingGeometry(radius - 0.24, radius, 28);
      borderGeo.rotateX(-Math.PI * 0.5);
      const borderMat = new THREE.MeshBasicMaterial({
        color: 0xffe066,
        transparent: true,
        opacity: 0.88,
        depthWrite: false
      });
      const border = new THREE.Mesh(borderGeo, borderMat);

      const progGeo = new THREE.CircleGeometry(radius, 28);
      progGeo.rotateX(-Math.PI * 0.5);
      const progMat = new THREE.MeshBasicMaterial({
        color: 0xc084fc,
        transparent: true,
        opacity: 0.28,
        depthWrite: false
      });
      const prog = new THREE.Mesh(progGeo, progMat);
      prog.scale.set(0.05, 1, 0.05);

      group.add(border, prog);
      this.root.add(group);
      this.strikes.push({ x, z, radius, group, prog, timer: 1.25, maxTime: 1.25 });
    }
  }

  _spawnLightningBoltVisual(x, z) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xf4e8ff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.56, 18, 6), mat);
    mesh.position.set(x, 9, z);
    this.root.add(mesh);
    this.strikeBolts.push({ mesh, mat, timer: 0.24 });
  }

  _isShelteredFromWave(playerPos, dirX, dirZ) {
    for (const p of this.pillars) {
      const toPX = playerPos.x - p.x;
      const toPZ = playerPos.z - p.z;
      const along = toPX * dirX + toPZ * dirZ;
      const perp = Math.abs(toPX * dirZ - toPZ * dirX);
      if (along > 0 && along < p.radius + 3.4 && perp <= p.radius + 0.65) {
        return true;
      }
    }
    return false;
  }

  update(dt, player, arenaRadius, callbacks = {}, inGrace = false) {
    if (!this.active || !this.hazardType || !player) return;
    this.animTime += dt;
    this._resetPlayerFlags(player);

    const dmgMult = this.difficulty ? this.difficulty.enemyDamageMult : 1.0;

    if (this.hazardType === 'poison_pools') {
      this._updatePoisonPools(dt, player, arenaRadius, dmgMult, callbacks, inGrace);
    } else if (this.hazardType === 'sliding_ice') {
      this._updateSlidingIce(player);
    } else if (this.hazardType === 'rising_lava') {
      this._updateRisingLava(dt, player, dmgMult, callbacks, inGrace);
    } else if (this.hazardType === 'tidal_floods') {
      this._updateTidalFloods(dt, player, arenaRadius, dmgMult, callbacks, inGrace);
    } else if (this.hazardType === 'sky_lightning') {
      this._updateSkyLightning(dt, player, arenaRadius, dmgMult, callbacks, inGrace);
    } else if (this.hazardType === 'vanishing_floors') {
      this._updateVanishingFloors(dt, player, dmgMult, callbacks, inGrace);
    }
  }

  _updatePoisonPools(dt, player, arenaRadius, dmgMult, callbacks, inGrace) {
    this.poolSpawnTimer -= dt;
    if (this.poolSpawnTimer <= 0 && !inGrace) {
      this.poolSpawnTimer = this.presetId === 'low' ? 5.6 : 4.4;
      this._spawnPoisonPool(player.position, arenaRadius);
    }

    let inPool = false;
    for (let i = this.pools.length - 1; i >= 0; i--) {
      const p = this.pools[i];
      p.timer -= dt;
      if (p.state === 'telegraph') {
        const prog = THREE.MathUtils.clamp(1 - p.timer / 1.25, 0.05, 1.0);
        p.prog.scale.set(prog, 1, prog);
        if (p.timer <= 0) {
          p.state = 'active';
          p.timer = 8.2;
          p.fillMat.color.setHex(0x69d64f);
          p.fillMat.opacity = 0.42;
          p.ringMat.color.setHex(0xc084fc);
          p.prog.scale.set(1, 1, 1);
        }
      } else {
        p.fillMat.opacity = 0.34 + Math.sin(this.animTime * 4 + i) * 0.09;
        const d = Math.hypot(player.position.x - p.x, player.position.z - p.z);
        if (d <= p.radius + player.radius * 0.2) inPool = true;
        if (p.timer <= 0) {
          this._disposeGroup(p.group);
          this.pools.splice(i, 1);
        }
      }
    }

    this.playerInPoison = inPool;
    if (inPool) {
      player.hazardSlowMult = 0.78;
      this.poisonTickTimer -= dt;
      if (this.poisonTickTimer <= 0 && !inGrace) {
        this.poisonTickTimer = 0.78;
        if (callbacks.onHazardDamage) {
          callbacks.onHazardDamage(Math.max(4, Math.round(7 * dmgMult)), 'poison');
        }
      }
    } else {
      this.poisonTickTimer = 0.25;
    }
  }

  _updateSlidingIce(player) {
    let onIce = false;
    for (const sh of this.icePatches) {
      const d = Math.hypot(player.position.x - sh.x, player.position.z - sh.z);
      if (d <= sh.r) {
        onIce = true;
        break;
      }
    }
    this.playerOnIce = onIce;
    player.onIce = onIce;
  }

  _updateRisingLava(dt, player, dmgMult, callbacks, inGrace) {
    let onIsland = false;
    for (const isl of this.safeIslands) {
      const d = Math.hypot(player.position.x - isl.x, player.position.z - isl.z);
      if (d <= isl.r + 0.15) {
        onIsland = true;
        player.groundOffsetY = isl.height;
        break;
      }
    }
    this.playerOnIsland = onIsland;

    this.lavaTimer -= dt;
    if (this.lavaState === 'calm') {
      this.lavaEdgeMat.opacity = 0.0;
      if (this.lavaTimer <= 0) {
        this.lavaState = 'warn';
        this.lavaTimer = 2.4;
        if (callbacks.onHazardWarn) callbacks.onHazardWarn('⚠ Lava rising! Move onto an Amber Island!');
      }
    } else if (this.lavaState === 'warn') {
      const t = 1 - Math.max(0, this.lavaTimer / 2.4);
      this.lavaEdgeMat.opacity = 0.12 + Math.sin(this.animTime * 12) * 0.08 + t * 0.2;
      this.lavaMesh.position.y = 0.06 + t * 0.12;
      if (this.lavaTimer <= 0) {
        this.lavaState = 'surge';
        this.lavaTimer = 4.6;
        this.lavaTickTimer = 0.25;
      }
    } else {
      this.lavaMesh.position.y = 0.34;
      this.lavaEdgeMat.opacity = 0.62 + Math.sin(this.animTime * 7) * 0.08;
      if (!onIsland && !inGrace) {
        this.lavaTickTimer -= dt;
        if (this.lavaTickTimer <= 0) {
          this.lavaTickTimer = 0.62;
          if (callbacks.onHazardDamage) {
            callbacks.onHazardDamage(Math.max(6, Math.round(11 * dmgMult)), 'lava');
          }
        }
      }
      if (this.lavaTimer <= 0) {
        this.lavaState = 'calm';
        this.lavaTimer = 8.4;
        this.lavaMesh.position.y = 0.05;
        this.lavaEdgeMat.opacity = 0.0;
      }
    }
  }

  _updateTidalFloods(dt, player, arenaRadius, dmgMult, callbacks, inGrace) {
    this.playerBraced = false;
    this.floodTimer -= dt;

    if (this.floodState === 'calm') {
      this.floodPlane.material.opacity = 0;
      this.floodWall.material.opacity = 0;
      if (this.floodTimer <= 0) {
        const dirs = [
          { x: 1, z: 0, label: 'East' },
          { x: -1, z: 0, label: 'West' },
          { x: 0, z: 1, label: 'South' },
          { x: 0, z: -1, label: 'North' }
        ];
        this.floodDir = dirs[Math.floor(Math.random() * dirs.length)];
        this.floodState = 'warn';
        this.floodTimer = 1.9;
        this.floodHitThisWave = false;
        if (callbacks.onHazardWarn) {
          callbacks.onHazardWarn('⚠ Tidal Flood sweeping ' + this.floodDir.label + '! Brace behind a pillar!');
        }
      }
    } else if (this.floodState === 'warn') {
      this.floodPlane.material.opacity = 0.14 + Math.sin(this.animTime * 11) * 0.06;
      if (this.floodTimer <= 0) {
        this.floodState = 'surge';
        this.floodTimer = 3.0;
        this.floodProgress = 0;
      }
    } else {
      this.floodProgress = THREE.MathUtils.clamp(1 - this.floodTimer / 3.0, 0, 1);
      const span = arenaRadius * 2.0;
      const offset = -arenaRadius + this.floodProgress * span;
      this.floodWall.position.set(this.floodDir.x * offset, 1.1, this.floodDir.z * offset);
      this.floodWall.rotation.y = Math.atan2(this.floodDir.x, this.floodDir.z);
      this.floodWall.material.opacity = 0.48;
      this.floodPlane.material.opacity = 0.28;

      const braced = this._isShelteredFromWave(player.position, this.floodDir.x, this.floodDir.z);
      this.playerBraced = braced;
      if (!braced && !inGrace) {
        player.extPushX = this.floodDir.x * 7.6;
        player.extPushZ = this.floodDir.z * 7.6;
        const pProj = player.position.x * this.floodDir.x + player.position.z * this.floodDir.z;
        if (!this.floodHitThisWave && Math.abs(pProj - offset) < 2.2) {
          this.floodHitThisWave = true;
          if (callbacks.onHazardDamage) {
            callbacks.onHazardDamage(Math.max(4, Math.round(7 * dmgMult)), 'flood');
          }
        }
      }

      if (this.floodTimer <= 0) {
        this.floodState = 'calm';
        this.floodTimer = 7.6;
        this.floodPlane.material.opacity = 0;
        this.floodWall.material.opacity = 0;
      }
    }
  }

  _updateSkyLightning(dt, player, arenaRadius, dmgMult, callbacks, inGrace) {
    this.strikeSpawnTimer -= dt;
    if (this.strikeSpawnTimer <= 0 && !inGrace) {
      this.strikeSpawnTimer = this.presetId === 'low' ? 3.5 : 2.8;
      this._spawnLightningStrike(player.position, arenaRadius);
    }

    for (let i = this.strikes.length - 1; i >= 0; i--) {
      const s = this.strikes[i];
      s.timer -= dt;
      const prog = THREE.MathUtils.clamp(1 - s.timer / s.maxTime, 0.05, 1.0);
      s.prog.scale.set(prog, 1, prog);
      if (s.timer <= 0) {
        this._spawnLightningBoltVisual(s.x, s.z);
        if (callbacks.onLightningStrike) callbacks.onLightningStrike({ x: s.x, y: 1.5, z: s.z });

        const dPlayer = Math.hypot(player.position.x - s.x, player.position.z - s.z);
        if (dPlayer <= s.radius + player.radius * 0.25 && !inGrace) {
          if (callbacks.onHazardDamage) {
            callbacks.onHazardDamage(Math.max(8, Math.round(14 * dmgMult)), 'storm');
          }
        }
        if (callbacks.onEnemyDamage) {
          callbacks.onEnemyDamage(s.x, s.z, s.radius + 0.5, 30);
        }
        this._disposeGroup(s.group);
        this.strikes.splice(i, 1);
      }
    }

    for (let i = this.strikeBolts.length - 1; i >= 0; i--) {
      const b = this.strikeBolts[i];
      b.timer -= dt;
      b.mat.opacity = Math.max(0, b.timer / 0.24);
      if (b.timer <= 0) {
        this.root.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mat.dispose();
        this.strikeBolts.splice(i, 1);
      }
    }
  }

  _updateVanishingFloors(dt, player, dmgMult, callbacks, inGrace) {
    this.voidCycleTimer -= dt;
    if (this.voidCycleTimer <= 0 && !inGrace) {
      this.voidCycleTimer = 4.2;
      const solid = this.voidTiles.filter((t) => t.state === 'solid');
      const count = Math.min(solid.length, this.presetId === 'low' ? 2 : 3);
      for (let i = 0; i < count; i++) {
        const idx = Math.floor(Math.random() * solid.length);
        const picked = solid.splice(idx, 1)[0];
        picked.state = 'warn';
        picked.timer = 1.65;
      }
    }

    for (const t of this.voidTiles) {
      if (t.state === 'warn') {
        t.timer -= dt;
        t.tileMat.emissiveIntensity = 0.9 + Math.sin(this.animTime * 22) * 0.5;
        t.tileMat.opacity = 0.65;
        t.borderMat.color.setHex(0xff5cf0);
        t.borderMat.opacity = 0.92;
        if (t.timer <= 0) {
          t.state = 'gone';
          t.timer = 3.4;
          t.tile.visible = false;
          t.borderMat.color.setHex(0x2a143d);
          t.borderMat.opacity = 0.78;
        }
      } else if (t.state === 'gone') {
        t.timer -= dt;
        const inTile =
          Math.abs(player.position.x - t.x) <= t.halfSize - 0.15 &&
          Math.abs(player.position.z - t.z) <= t.halfSize - 0.15;
        if (inTile && !inGrace) {
          const d = Math.hypot(t.x, t.z) || 1;
          const safePos = {
            x: t.x - (t.x / d) * (t.halfSize + 1.8),
            z: t.z - (t.z / d) * (t.halfSize + 1.8)
          };
          if (callbacks.onVoidFall) callbacks.onVoidFall(safePos, Math.max(6, Math.round(10 * dmgMult)));
        }
        if (t.timer <= 0) {
          t.state = 'solid';
          t.tile.visible = true;
          t.tileMat.emissiveIntensity = 0.35;
          t.tileMat.opacity = 0.55;
          t.borderMat.color.setHex(0xd977ff);
          t.borderMat.opacity = 0.42;
        }
      }
    }
  }

  getStatusPills() {
    if (!this.active || !this.hazardType) return [];
    const pills = [];
    if (this.hazardType === 'poison_pools' && this.playerInPoison) {
      pills.push({ text: '☠ Poison Pool', kind: 'poison' });
    } else if (this.hazardType === 'sliding_ice' && this.playerOnIce) {
      pills.push({ text: '❄ Sliding Ice', kind: 'ice' });
    } else if (this.hazardType === 'rising_lava') {
      if (this.lavaState === 'surge') {
        pills.push({ text: this.playerOnIsland ? '🛡 Safe Island' : '🌋 Lava Burn!', kind: this.playerOnIsland ? 'shield' : 'lava' });
      } else if (this.lavaState === 'warn') {
        pills.push({ text: '⚠ Lava Rising', kind: 'lava' });
      }
    } else if (this.hazardType === 'tidal_floods') {
      if (this.floodState === 'surge') {
        pills.push({ text: this.playerBraced ? '⚓ Braced' : '🌊 Tidal Surge', kind: this.playerBraced ? 'shield' : 'flood' });
      } else if (this.floodState === 'warn') {
        pills.push({ text: '⚠ Flood Incoming', kind: 'flood' });
      }
    } else if (this.hazardType === 'vanishing_floors') {
      const anyWarn = this.voidTiles.some((t) => t.state === 'warn' || t.state === 'gone');
      if (anyWarn) pills.push({ text: '◇ Void Tiles Shifting', kind: 'void' });
    }
    return pills;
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
    this.hazardType = null;
    this.pools = [];
    this.icePatches = [];
    this.safeIslands = [];
    this.lavaMesh = null;
    this.lavaEdgeMat = null;
    this.floodPlane = null;
    this.floodWall = null;
    this.strikes = [];
    this.strikeBolts = [];
    this.voidTiles = [];
    this.playerInPoison = false;
    this.playerOnIce = false;
    this.playerOnIsland = false;
    this.playerBraced = false;
  }
}
