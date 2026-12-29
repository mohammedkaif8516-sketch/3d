## Phase 1 Files (Part 3 of 3: Arena, Entities, Game Engine, UI, Phase 2–3 Placeholders & Entry Point)

### `src/world/ArenaBuilder.js`

```javascript
import * as THREE from 'three';
import {
  createGroundTexture,
  createRuneDiscTexture,
  createRunePillar
} from '../engine/ProceduralAssets.js';

export class ArenaBuilder {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.sunLight = null;
    this.ambientLight = null;
    this.hemiLight = null;
    this.accentLight = null;

    this.runeDisc = null;
    this.floatingCaps = [];
    this.pillars = [];

    this.treeTrunkInstanced = null;
    this.treeCanopyLowerInstanced = null;
    this.treeCanopyUpperInstanced = null;
    this.bushInstanced = null;
    this.treeTransforms = [];
    this.bushTransforms = [];

    this.currentBiome = null;
    this.currentLevel = null;
  }

  build(levelData, biomeData, presetConfig) {
    this.clear();
    this.currentLevel = levelData;
    this.currentBiome = biomeData;

    this.scene.background = new THREE.Color(biomeData.skyTop);
    this.scene.fog = new THREE.Fog(
      biomeData.fogColor,
      presetConfig.fogNear,
      presetConfig.fogFar
    );

    this._buildSkyDome(biomeData);
    this._buildLights(biomeData, presetConfig);
    this._buildGround(levelData, biomeData);
    this._buildPillars(levelData, biomeData);
    this._buildVegetation(levelData, biomeData, presetConfig);
  }

  _buildSkyDome(biomeData) {
    const geo = new THREE.SphereGeometry(175, 24, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        topColor: { value: new THREE.Color(biomeData.skyTop) },
        bottomColor: { value: new THREE.Color(biomeData.skyBottom) }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          float t = clamp(h * 1.4 + 0.25, 0.0, 1.0);
          gl_FragColor = vec4(mix(bottomColor, topColor, pow(t, 0.75)), 1.0);
        }
      `
    });
    const sky = new THREE.Mesh(geo, mat);
    this.root.add(sky);
  }

  _buildLights(biomeData, presetConfig) {
    this.ambientLight = new THREE.AmbientLight(biomeData.ambientColor, biomeData.ambientIntensity);
    this.root.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(biomeData.skyBottom, biomeData.groundColor, 0.5);
    this.root.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(biomeData.sunColor, biomeData.sunIntensity);
    this.sunLight.position.set(22, 34, 18);
    this.sunLight.castShadow = Boolean(presetConfig.shadows);
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 95;
    const d = 34;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.mapSize.set(presetConfig.shadowMapSize, presetConfig.shadowMapSize);
    this.root.add(this.sunLight);

    this.accentLight = new THREE.PointLight(biomeData.accentLightColor, 2.2, 42, 1.5);
    this.accentLight.position.set(0, 6.5, -2);
    this.root.add(this.accentLight);
  }

  _buildGround(levelData, biomeData) {
    const tex = createGroundTexture(biomeData.groundColor, biomeData.groundAccent);
    const outerGround = new THREE.Mesh(
      new THREE.CircleGeometry(140, 48),
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.94,
        metalness: 0.02
      })
    );
    outerGround.rotation.x = -Math.PI * 0.5;
    outerGround.receiveShadow = true;
    this.root.add(outerGround);

    // Arena clearing border stones
    const r = levelData.arenaRadius;
    const borderRing = new THREE.Mesh(
      new THREE.RingGeometry(r - 0.55, r + 0.35, 64),
      new THREE.MeshStandardMaterial({
        color: 0x5d576e,
        emissive: biomeData.runeColor,
        emissiveIntensity: 0.25,
        roughness: 0.85,
        side: THREE.DoubleSide
      })
    );
    borderRing.rotation.x = -Math.PI * 0.5;
    borderRing.position.y = 0.03;
    this.root.add(borderRing);

    // Glowing Elder Rune circle at centre
    const runeTex = createRuneDiscTexture(biomeData.runeColor);
    this.runeDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.MeshBasicMaterial({
        map: runeTex,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.runeDisc.rotation.x = -Math.PI * 0.5;
    this.runeDisc.position.y = 0.04;
    this.root.add(this.runeDisc);
  }

  _buildPillars(levelData, biomeData) {
    this.pillars = [];
    this.floatingCaps = [];
    const defs = levelData.pillars || [];
    for (const def of defs) {
      const { group, cap } = createRunePillar(def.height, def.radius, biomeData.runeColor);
      group.position.set(def.x, 0, def.z);
      this.root.add(group);
      this.floatingCaps.push({ mesh: cap, baseY: cap.position.y, phase: Math.random() * Math.PI * 2 });
      this.pillars.push({ x: def.x, z: def.z, radius: def.radius * 1.15 });
    }
  }

  _buildVegetation(levelData, biomeData, presetConfig) {
    const maxTrees = 120;
    const maxBushes = 110;
    const arenaR = levelData.arenaRadius;

    this.treeTransforms = [];
    this.bushTransforms = [];

    // Deterministic seeded ring of forest trees outside the clearing
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < maxTrees; i++) {
      const angle = (i / maxTrees) * Math.PI * 2 + (rand() - 0.5) * 0.16;
      const dist = arenaR + 3.2 + rand() * 34;
      const scale = 0.85 + rand() * 0.95;
      this.treeTransforms.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        scale,
        rotY: rand() * Math.PI * 2
      });
    }

    for (let i = 0; i < maxBushes; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = arenaR + 0.9 + rand() * 14;
      const scale = 0.65 + rand() * 0.9;
      this.bushTransforms.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        scale,
        rotY: rand() * Math.PI * 2
      });
    }

    const trunkGeo = new THREE.CylinderGeometry(0.32, 0.55, 4.2, 6);
    trunkGeo.translate(0, 2.1, 0);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: biomeData.trunkColor || 0x3d2c24,
      roughness: 0.92
    });

    const canopyLowerGeo = new THREE.ConeGeometry(2.35, 5.2, 7);
    canopyLowerGeo.translate(0, 5.2, 0);
    const canopyUpperGeo = new THREE.ConeGeometry(1.75, 4.2, 7);
    canopyUpperGeo.translate(0, 7.6, 0);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: biomeData.treeColor || 0x274d36,
      roughness: 0.86
    });

    const bushGeo = new THREE.DodecahedronGeometry(0.85, 0);
    bushGeo.translate(0, 0.55, 0);
    const bushMat = new THREE.MeshStandardMaterial({
      color: biomeData.groundAccent || 0x35573c,
      roughness: 0.9
    });

    this.treeTrunkInstanced = new THREE.InstancedMesh(trunkGeo, trunkMat, maxTrees);
    this.treeCanopyLowerInstanced = new THREE.InstancedMesh(canopyLowerGeo, canopyMat, maxTrees);
    this.treeCanopyUpperInstanced = new THREE.InstancedMesh(canopyUpperGeo, canopyMat, maxTrees);
    this.bushInstanced = new THREE.InstancedMesh(bushGeo, bushMat, maxBushes);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < maxTrees; i++) {
      const t = this.treeTransforms[i];
      dummy.position.set(t.x, 0, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      this.treeTrunkInstanced.setMatrixAt(i, dummy.matrix);
      this.treeCanopyLowerInstanced.setMatrixAt(i, dummy.matrix);
      this.treeCanopyUpperInstanced.setMatrixAt(i, dummy.matrix);
    }

    for (let i = 0; i < maxBushes; i++) {
      const b = this.bushTransforms[i];
      dummy.position.set(b.x, 0, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.scale * 1.15, b.scale * 0.78, b.scale);
      dummy.updateMatrix();
      this.bushInstanced.setMatrixAt(i, dummy.matrix);
    }

    this.treeTrunkInstanced.castShadow = true;
    this.treeCanopyLowerInstanced.castShadow = true;
    this.treeCanopyUpperInstanced.castShadow = true;
    this.bushInstanced.receiveShadow = true;

    this.root.add(
      this.treeTrunkInstanced,
      this.treeCanopyLowerInstanced,
      this.treeCanopyUpperInstanced,
      this.bushInstanced
    );

    this.applyPreset(presetConfig);
  }

  applyPreset(presetConfig) {
    if (this.scene.fog && this.scene.fog.isFog) {
      this.scene.fog.near = presetConfig.fogNear;
      this.scene.fog.far = presetConfig.fogFar;
    }

    if (this.sunLight) {
      this.sunLight.castShadow = Boolean(presetConfig.shadows);
      if (
        this.sunLight.shadow.mapSize.x !== presetConfig.shadowMapSize ||
        this.sunLight.shadow.mapSize.y !== presetConfig.shadowMapSize
      ) {
        this.sunLight.shadow.mapSize.set(presetConfig.shadowMapSize, presetConfig.shadowMapSize);
        if (this.sunLight.shadow.map) {
          this.sunLight.shadow.map.dispose();
          this.sunLight.shadow.map = null;
        }
      }
    }

    const density = THREE.MathUtils.clamp(presetConfig.vegetationDensity, 0.2, 1.0);
    if (this.treeTrunkInstanced) {
      const treeCount = Math.max(18, Math.round(this.treeTransforms.length * density));
      this.treeTrunkInstanced.count = treeCount;
      this.treeCanopyLowerInstanced.count = treeCount;
      this.treeCanopyUpperInstanced.count = treeCount;
    }
    if (this.bushInstanced) {
      this.bushInstanced.count = Math.max(14, Math.round(this.bushTransforms.length * density));
    }
  }

  update(dt, elapsed) {
    if (this.runeDisc) {
      this.runeDisc.rotation.z = elapsed * 0.08;
    }
    if (this.accentLight) {
      this.accentLight.intensity = 2.0 + Math.sin(elapsed * 2.1) * 0.35;
    }
    for (const item of this.floatingCaps) {
      item.mesh.position.y = item.baseY + Math.sin(elapsed * 2.2 + item.phase) * 0.22;
      item.mesh.rotation.y += dt * 0.9;
    }
  }

  getPillars() {
    return this.pillars;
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
    this.pillars = [];
    this.floatingCaps = [];
    this.treeTrunkInstanced = null;
    this.treeCanopyLowerInstanced = null;
    this.treeCanopyUpperInstanced = null;
    this.bushInstanced = null;
  }
}

```

### `src/entities/Projectile.js`

```javascript
import * as THREE from 'three';

export class Projectile {
  constructor(scene, spellData, origin, direction, damageMult = 1.0) {
    this.scene = scene;
    this.spell = spellData;
    this.damage = spellData.damage * damageMult;
    this.speed = spellData.speed;
    this.radius = spellData.radius;
    this.maxDist = spellData.range;
    this.traveled = 0;
    this.alive = true;
    this.trailTimer = 0;

    this.direction = direction.clone().normalize();
    this.position = origin.clone();

    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    const coreGeo = new THREE.SphereGeometry(this.radius * 0.72, 10, 8);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xfff6d6
    });
    const core = new THREE.Mesh(coreGeo, coreMat);

    const shellGeo = new THREE.IcosahedronGeometry(this.radius, 1);
    const shellMat = new THREE.MeshStandardMaterial({
      color: spellData.color,
      emissive: spellData.color,
      emissiveIntensity: 2.2,
      roughness: 0.2,
      transparent: true,
      opacity: 0.88
    });
    this.shell = new THREE.Mesh(shellGeo, shellMat);

    this.group.add(core, this.shell);

    if (spellData.aoeRadius > 0) {
      const haloGeo = new THREE.TorusGeometry(this.radius * 1.15, 0.06, 6, 16);
      const haloMat = new THREE.MeshBasicMaterial({
        color: spellData.trailColor,
        transparent: true,
        opacity: 0.8
      });
      this.halo = new THREE.Mesh(haloGeo, haloMat);
      this.group.add(this.halo);
    }

    this.scene.add(this.group);
  }

  update(dt, particles) {
    if (!this.alive) return;

    const step = this.speed * dt;
    this.position.addScaledVector(this.direction, step);
    this.traveled += step;

    this.group.position.copy(this.position);
    this.shell.rotation.x += dt * 7;
    this.shell.rotation.y += dt * 9;
    if (this.halo) {
      this.halo.rotation.x += dt * 5;
      this.halo.rotation.z += dt * 6;
    }

    this.trailTimer += dt;
    if (this.trailTimer >= 0.025 && particles) {
      this.trailTimer = 0;
      particles.spawnTrail(this.position, this.spell.trailColor, 0.24);
    }

    if (this.traveled >= this.maxDist || this.position.y <= 0.15) {
      this.alive = false;
    }
  }

  dispose() {
    this.alive = false;
    this.scene.remove(this.group);
    this.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  }
}

```

### `src/entities/Player.js`

```javascript
import * as THREE from 'three';
import { WANDS } from '../data/wands.js';
import { SPELLS } from '../data/spells.js';
import { createMageMesh, createWandMesh } from '../engine/ProceduralAssets.js';

export class Player {
  constructor(scene, wandId = 'embertwig') {
    this.scene = scene;
    this.radius = 0.72;

    this.maxHp = 100;
    this.hp = 100;
    this.maxMana = 100;
    this.mana = 100;
    this.manaRegenRate = 11.5;

    this.moveSpeed = 8.4;
    this.dodgeSpeed = 18.5;
    this.dodgeDuration = 0.34;
    this.dodgeCooldownDuration = 1.1;
    this.dodgeTimer = 0;
    this.dodgeCooldown = 0;
    this.invulnTimer = 0;
    this.dodgeDir = new THREE.Vector3(0, 0, -1);

    this.primaryCooldown = 0;
    this.specialCooldown = 0;
    this.castAnimTimer = 0;
    this.hitFlashTimer = 0;
    this.walkCycle = 0;
    this.alive = true;

    this.wandId = wandId;
    this.wandLevel = 1;
    this.wandData = WANDS[wandId] || WANDS.embertwig;

    this.position = new THREE.Vector3(0, 0, 16);
    this.facingYaw = Math.PI;
    this._wandTipWorld = new THREE.Vector3();

    this.rig = createMageMesh();
    this.mesh = this.rig.root;
    this.mesh.position.copy(this.position);
    this.scene.add(this.mesh);

    this.wandVisual = null;
    this.equipWand(wandId, 1);

    // Soft glowing rune light at wand tip
    this.wandLight = new THREE.PointLight(this.wandData.color, 1.3, 9, 1.6);
    this.wandLight.position.set(0.45, 1.5, -0.5);
    this.mesh.add(this.wandLight);
  }

  equipWand(wandId, level = 1) {
    this.wandId = wandId;
    this.wandLevel = level;
    this.wandData = WANDS[wandId] || WANDS.embertwig;

    while (this.rig.wandMount.children.length > 0) {
      const c = this.rig.wandMount.children[0];
      this.rig.wandMount.remove(c);
    }
    this.wandVisual = createWandMesh(this.wandData);
    this.rig.wandMount.add(this.wandVisual.group);
    if (this.wandLight) {
      this.wandLight.color.setHex(this.wandData.color);
    }
  }

  reset(spawnPos, difficultyConfig) {
    this.hp = this.maxHp;
    this.mana = this.maxMana;
    this.manaRegenRate = 11.5 * (difficultyConfig ? difficultyConfig.manaRegenMult : 1.0);
    this.dodgeTimer = 0;
    this.dodgeCooldown = 0;
    this.invulnTimer = 0;
    this.primaryCooldown = 0;
    this.specialCooldown = 0;
    this.castAnimTimer = 0;
    this.hitFlashTimer = 0;
    this.alive = true;

    this.position.set(spawnPos.x, 0, spawnPos.z);
    this.facingYaw = 0;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.set(0, 0, 0);
    this.mesh.visible = true;
  }

  getPrimarySpell() {
    return SPELLS[this.wandData.primarySpellId];
  }

  getSpecialSpell() {
    return SPELLS[this.wandData.specialSpellId];
  }

  getUpgradeStats() {
    const upgrades = this.wandData.upgrades || [];
    return upgrades[Math.min(upgrades.length - 1, Math.max(0, this.wandLevel - 1))] || {
      damageMult: 1.0,
      manaDiscount: 0
    };
  }

  getWandTipPosition() {
    if (this.wandVisual && this.wandVisual.tipMarker) {
      this.mesh.updateMatrixWorld(true);
      this.wandVisual.tipMarker.getWorldPosition(this._wandTipWorld);
      return this._wandTipWorld.clone();
    }
    return new THREE.Vector3(this.position.x, this.position.y + 1.5, this.position.z);
  }

  tryDodge(moveDir) {
    if (!this.alive || this.dodgeTimer > 0 || this.dodgeCooldown > 0) return false;

    if (moveDir.lengthSq() > 0.01) {
      this.dodgeDir.copy(moveDir).normalize();
    } else {
      this.dodgeDir.set(-Math.sin(this.facingYaw), 0, -Math.cos(this.facingYaw)).normalize();
    }

    this.dodgeTimer = this.dodgeDuration;
    this.dodgeCooldown = this.dodgeCooldownDuration;
    this.invulnTimer = this.dodgeDuration + 0.08;
    return true;
  }

  tryCast(isSpecial) {
    if (!this.alive || this.dodgeTimer > 0.08) return null;

    const spell = isSpecial ? this.getSpecialSpell() : this.getPrimarySpell();
    if (!spell) return null;

    const cd = isSpecial ? this.specialCooldown : this.primaryCooldown;
    if (cd > 0) return null;

    const upg = this.getUpgradeStats();
    const cost = Math.max(1, Math.round(spell.manaCost * (1 - (upg.manaDiscount || 0))));
    if (this.mana < cost) return { insufficientMana: true };

    this.mana -= cost;
    if (isSpecial) {
      this.specialCooldown = spell.cooldown;
    } else {
      this.primaryCooldown = spell.cooldown;
    }
    this.castAnimTimer = isSpecial ? 0.34 : 0.18;

    return {
      spell,
      damageMult: (this.wandData.baseDamageMult || 1.0) * (upg.damageMult || 1.0)
    };
  }

  takeDamage(amount) {
    if (!this.alive || this.invulnTimer > 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.55;
    this.hitFlashTimer = 0.25;
    if (this.hp <= 0) {
      this.alive = false;
    }
    return true;
  }

  update(dt, moveVec, aimPoint, arenaRadius, pillars) {
    if (!this.alive) return;

    this.mana = Math.min(this.maxMana, this.mana + this.manaRegenRate * dt);
    this.primaryCooldown = Math.max(0, this.primaryCooldown - dt);
    this.specialCooldown = Math.max(0, this.specialCooldown - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.castAnimTimer = Math.max(0, this.castAnimTimer - dt);
    this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);

    // Horizontal movement or dodge roll
    if (this.dodgeTimer > 0) {
      this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
      const t = 1 - this.dodgeTimer / this.dodgeDuration;
      this.position.addScaledVector(this.dodgeDir, this.dodgeSpeed * dt);
      this.facingYaw = Math.atan2(-this.dodgeDir.x, -this.dodgeDir.z);
      this.mesh.rotation.x = Math.sin(t * Math.PI) * 0.95;
      this.mesh.position.y = Math.sin(t * Math.PI) * 0.55;
    } else {
      this.mesh.rotation.x = THREE.MathUtils.lerp(this.mesh.rotation.x, 0, 1 - Math.exp(-14 * dt));
      this.mesh.position.y = 0;

      const moving = moveVec.lengthSq() > 0.002;
      if (moving) {
        this.position.addScaledVector(moveVec, this.moveSpeed * dt);
        this.walkCycle += dt * 11;
        this.mesh.position.y = Math.abs(Math.sin(this.walkCycle)) * 0.1;
      }

      if (aimPoint) {
        const dx = aimPoint.x - this.position.x;
        const dz = aimPoint.z - this.position.z;
        if (dx * dx + dz * dz > 0.05) {
          const targetYaw = Math.atan2(-dx, -dz);
          let diff = targetYaw - this.facingYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.facingYaw += diff * (1 - Math.exp(-14 * dt));
        }
      }
    }

    // Clamp to arena boundary
    const maxR = arenaRadius - this.radius - 0.35;
    const distSq = this.position.x * this.position.x + this.position.z * this.position.z;
    if (distSq > maxR * maxR) {
      const dist = Math.sqrt(distSq);
      this.position.x = (this.position.x / dist) * maxR;
      this.position.z = (this.position.z / dist) * maxR;
    }

    // Resolve pillar collisions
    for (const p of pillars) {
      const dx = this.position.x - p.x;
      const dz = this.position.z - p.z;
      const minDist = p.radius + this.radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDist * minDist && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const push = minDist - d;
        this.position.x += (dx / d) * push;
        this.position.z += (dz / d) * push;
      }
    }

    this.mesh.position.x = this.position.x;
    this.mesh.position.z = this.position.z;
    this.mesh.rotation.y = this.facingYaw;

    // Subtle arm, cloak and crystal animations
    const castRaise = this.castAnimTimer > 0 ? Math.sin((this.castAnimTimer / 0.34) * Math.PI) * 0.95 : 0;
    this.rig.rightArm.rotation.x = -0.35 - castRaise;
    this.rig.leftArm.rotation.x = Math.sin(this.walkCycle) * 0.25;
    this.rig.cloak.rotation.x = 0.18 + (moveVec.lengthSq() > 0.01 ? 0.22 : 0) + Math.sin(this.walkCycle * 0.7) * 0.06;

    if (this.wandVisual && this.wandVisual.crystal) {
      this.wandVisual.crystal.rotation.y += dt * 2.5;
      this.wandVisual.crystal.rotation.x += dt * 1.4;
    }

    // Blink briefly when invulnerable from damage
    if (this.hitFlashTimer > 0) {
      this.mesh.visible = Math.floor(this.hitFlashTimer * 28) % 2 === 0;
    } else {
      this.mesh.visible = true;
    }
  }
}

```

### `src/entities/Dragon.js`

```javascript
import * as THREE from 'three';
import {
  createWarningCone,
  createWarningLine,
  createWarningRing
} from '../engine/ProceduralAssets.js';

export class Dragon {
  constructor(scene, dragonData, difficultyConfig) {
    this.scene = scene;
    this.data = dragonData;
    this.difficulty = difficultyConfig;

    this.maxHp = Math.round(dragonData.maxHp * difficultyConfig.enemyHpMult);
    this.hp = this.maxHp;
    this.alive = true;

    this.position = new THREE.Vector3(0, 0, -10);
    this.facingYaw = 0; // +Z forward in local space
    this.bodyRadius = dragonData.bodyRadius || 2.6;

    this.currentPhaseIndex = 0;
    this.phase = dragonData.phases[0];

    this.state = 'chase'; // chase | telegraph | active | recover | dead
    this.stateTimer = 0;
    this.decisionCooldown = 1.4;
    this.activeAttack = null;
    this.attackHasDealtDamage = false;
    this.attackCooldowns = {};
    this.lungeStart = new THREE.Vector3();
    this.lungeEnd = new THREE.Vector3();
    this.meteorTargets = [];
    this.telegraphVisuals = [];

    this.burnTimer = 0;
    this.burnDps = 0;
    this.burnTickAccum = 0;

    this.hitFlashTimer = 0;
    this.animTime = 0;
    this.wingPhase = 0;
    this.warningText = '';

    this.parts = {};
    this.flashMaterials = [];
    this.mesh = this._buildDragonModel(dragonData.colors);
    this.mesh.position.copy(this.position);
    this.scene.add(this.mesh);
  }

  _buildDragonModel(colors) {
    const root = new THREE.Group();

    const primaryMat = new THREE.MeshStandardMaterial({
      color: colors.primary,
      roughness: 0.65,
      metalness: 0.12
    });
    const secondaryMat = new THREE.MeshStandardMaterial({
      color: colors.secondary,
      roughness: 0.72,
      metalness: 0.1
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: colors.belly,
      roughness: 0.78
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: colors.wingMembrane,
      emissive: colors.runeGlow,
      emissiveIntensity: 0.25,
      roughness: 0.55,
      side: THREE.DoubleSide
    });
    const hornMat = new THREE.MeshStandardMaterial({
      color: colors.horns,
      roughness: 0.55,
      metalness: 0.18
    });
    const runeMat = new THREE.MeshStandardMaterial({
      color: 0xf7dcff,
      emissive: colors.runeGlow,
      emissiveIntensity: 1.9,
      roughness: 0.2
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: colors.eyes });

    this.flashMaterials = [primaryMat, secondaryMat, bellyMat];
    this.runeMat = runeMat;

    // Main hovering body pivot
    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = 2.4;
    root.add(bodyPivot);
    this.parts.bodyPivot = bodyPivot;

    // Torso
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(1.15, 2.3, 6, 12), primaryMat);
    torso.rotation.x = Math.PI * 0.5;
    torso.castShadow = true;
    bodyPivot.add(torso);

    // Underbelly armour
    const belly = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.55, 2.6), bellyMat);
    belly.position.set(0, -0.78, 0.1);
    bodyPivot.add(belly);

    // Corrupted Elder Rune shard embedded in chest
    const chestRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), runeMat);
    chestRune.position.set(0, 0.12, 1.55);
    chestRune.scale.set(0.85, 1.25, 0.6);
    bodyPivot.add(chestRune);
    this.parts.chestRune = chestRune;

    // Dorsal thorn spikes along spine
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 5), hornMat);
      spike.position.set(0, 1.15, 1.0 - i * 0.65);
      spike.rotation.x = -0.35;
      bodyPivot.add(spike);
    }

    // Neck + Head
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.55, 1.75);
    bodyPivot.add(neckGroup);
    this.parts.neckGroup = neckGroup;

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.72, 1.85, 8), primaryMat);
    neck.position.set(0, 0.55, 0.65);
    neck.rotation.x = 0.72;
    neck.castShadow = true;
    neckGroup.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.15, 1.45);
    neckGroup.add(headGroup);
    this.parts.headGroup = headGroup;

    const skull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 1.55), secondaryMat);
    skull.castShadow = true;
    headGroup.add(skull);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.52, 1.2), primaryMat);
    snout.position.set(0, -0.1, 1.12);
    headGroup.add(snout);

    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.26, 1.15), bellyMat);
    jaw.position.set(0, -0.42, 0.9);
    headGroup.add(jaw);
    this.parts.jaw = jaw;

    // Glowing eyes
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), eyeMat);
    leftEye.position.set(-0.46, 0.16, 0.58);
    const rightEye = leftEye.clone();
    rightEye.position.x = 0.46;
    headGroup.add(leftEye, rightEye);

    // Swept thorn crown horns
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.65, 6), hornMat);
      horn.position.set(side * 0.48, 0.62, -0.45);
      horn.rotation.x = -0.82;
      horn.rotation.z = side * -0.28;
      headGroup.add(horn);
    }

    // Articulated Wings
    const buildWing = (side) => {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(side * 1.05, 0.55, 0.4);

      const armBone = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 3.2, 6), secondaryMat);
      armBone.rotation.z = side * -Math.PI * 0.42;
      armBone.position.set(side * 1.45, 0.35, -0.15);
      wingPivot.add(armBone);

      // Wing membrane shape
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(side * 3.1, 0.75);
      shape.lineTo(side * 5.2, -0.35);
      shape.lineTo(side * 3.4, -2.55);
      shape.lineTo(side * 1.6, -2.15);
      shape.lineTo(0, -1.65);
      shape.closePath();

      const memGeo = new THREE.ShapeGeometry(shape);
      memGeo.rotateX(-Math.PI * 0.5);
      const membrane = new THREE.Mesh(memGeo, wingMat);
      membrane.position.set(0, 0.25, 0.3);
      membrane.castShadow = true;
      wingPivot.add(membrane);

      // Glowing wing rune vein
      const vein = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.12), runeMat);
      vein.position.set(side * 2.1, 0.3, -0.4);
      vein.rotation.y = side * -0.25;
      wingPivot.add(vein);

      return wingPivot;
    };

    this.parts.leftWing = buildWing(-1);
    this.parts.rightWing = buildWing(1);
    bodyPivot.add(this.parts.leftWing, this.parts.rightWing);

    // Legs
    for (const side of [-1, 1]) {
      for (const zOff of [-1.05, 0.95]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 1.8, 7), secondaryMat);
        leg.position.set(side * 0.92, -1.2, zOff);
        leg.castShadow = true;
        bodyPivot.add(leg);
      }
    }

    // Segmented Tail
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.1, -1.75);
    bodyPivot.add(tailPivot);
    this.parts.tailPivot = tailPivot;

    const tailSegments = [];
    let parent = tailPivot;
    for (let i = 0; i < 4; i++) {
      const segGroup = new THREE.Group();
      segGroup.position.set(0, 0, i === 0 ? 0 : -1.25);
      const radiusTop = 0.55 - i * 0.1;
      const radiusBot = Math.max(0.12, radiusTop - 0.12);
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(radiusBot, radiusTop, 1.35, 7),
        i % 2 === 0 ? primaryMat : secondaryMat
      );
      seg.rotation.x = Math.PI * 0.5;
      seg.position.z = -0.62;
      seg.castShadow = true;
      segGroup.add(seg);

      if (i === 3) {
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.15, 5), runeMat);
        tip.rotation.x = -Math.PI * 0.5;
        tip.position.z = -1.55;
        segGroup.add(tip);
      }

      parent.add(segGroup);
      tailSegments.push(segGroup);
      parent = segGroup;
    }
    this.parts.tailSegments = tailSegments;

    // Subtle dragon aura light
    this.auraLight = new THREE.PointLight(colors.runeGlow, 1.8, 16, 1.5);
    this.auraLight.position.set(0, 3.0, 1.2);
    root.add(this.auraLight);

    return root;
  }

  reset(spawnPos, difficultyConfig) {
    this.clearTelegraphs();
    this.difficulty = difficultyConfig;
    this.maxHp = Math.round(this.data.maxHp * difficultyConfig.enemyHpMult);
    this.hp = this.maxHp;
    this.alive = true;

    this.currentPhaseIndex = 0;
    this.phase = this.data.phases[0];
    this.state = 'chase';
    this.stateTimer = 0;
    this.decisionCooldown = 1.6;
    this.activeAttack = null;
    this.attackHasDealtDamage = false;
    this.attackCooldowns = {};
    this.warningText = '';
    this.burnTimer = 0;
    this.burnDps = 0;
    this.hitFlashTimer = 0;

    this.position.set(spawnPos.x, 0, spawnPos.z);
    this.facingYaw = 0;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.set(0, this.facingYaw, 0);
    this.mesh.scale.setScalar(this.data.scale || 1.0);
    this.mesh.visible = true;
  }

  getHitCenter() {
    return new THREE.Vector3(this.position.x, this.position.y + 2.5, this.position.z);
  }

  takeDamage(rawAmount, element = 'fire', statusEffect = null) {
    if (!this.alive) return { dealt: 0, isWeakness: false, isResistance: false, phaseChanged: false };

    let mult = 1.0;
    let isWeakness = false;
    let isResistance = false;
    if (element && element === this.data.weakness) {
      mult = this.data.weaknessMult || 1.35;
      isWeakness = true;
    } else if (element && element === this.data.resistance) {
      mult = this.data.resistanceMult || 0.65;
      isResistance = true;
    }

    const dealt = Math.max(1, Math.round(rawAmount * mult));
    this.hp = Math.max(0, this.hp - dealt);
    this.hitFlashTimer = 0.14;

    if (statusEffect && statusEffect.type === 'burn') {
      this.burnTimer = Math.max(this.burnTimer, statusEffect.duration);
      this.burnDps = Math.max(this.burnDps, statusEffect.dps * mult);
    }

    let phaseChanged = false;
    const hpRatio = this.hp / Math.max(1, this.maxHp);
    if (
      this.currentPhaseIndex + 1 < this.data.phases.length &&
      hpRatio <= this.data.phases[this.currentPhaseIndex + 1].hpThreshold &&
      this.hp > 0
    ) {
      this.currentPhaseIndex += 1;
      this.phase = this.data.phases[this.currentPhaseIndex];
      phaseChanged = true;
    }

    if (this.hp <= 0) {
      this.alive = false;
      this.state = 'dead';
      this.warningText = '';
      this.clearTelegraphs();
    }

    return { dealt, isWeakness, isResistance, phaseChanged };
  }

  clearTelegraphs() {
    for (const v of this.telegraphVisuals) {
      this.scene.remove(v.group);
      v.group.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
    }
    this.telegraphVisuals = [];
  }

  _selectAttack(distToPlayer) {
    const candidates = [];
    for (const atk of Object.values(this.data.attacks)) {
      const cd = this.attackCooldowns[atk.id] || 0;
      if (cd > 0) continue;
      if (distToPlayer >= atk.minRange && distToPlayer <= atk.maxRange) {
        candidates.push(atk);
      }
    }
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  _beginAttack(atk, playerPos, arenaRadius, callbacks) {
    this.activeAttack = atk;
    this.attackHasDealtDamage = false;
    this.state = 'telegraph';
    this.stateTimer = Math.max(0.45, atk.telegraphTime + this.difficulty.telegraphBonus);
    this.warningText = atk.label;
    this.clearTelegraphs();

    if (callbacks.onTelegraph) callbacks.onTelegraph(atk);

    if (atk.type === 'cone') {
      const cone = createWarningCone(atk.maxRange, atk.coneAngle, atk.warningColor);
      cone.group.position.set(this.position.x, 0.1, this.position.z);
      cone.group.rotation.y = this.facingYaw;
      this.scene.add(cone.group);
      this.telegraphVisuals.push({ ...cone, kind: 'cone' });
    } else if (atk.type === 'ring') {
      const ring = createWarningRing(atk.radius, atk.warningColor);
      ring.group.position.set(this.position.x, 0.1, this.position.z);
      this.scene.add(ring.group);
      this.telegraphVisuals.push({ ...ring, kind: 'ring' });
    } else if (atk.type === 'lunge') {
      const dir = new THREE.Vector3(Math.sin(this.facingYaw), 0, Math.cos(this.facingYaw)).normalize();
      this.lungeStart.copy(this.position);
      this.lungeEnd.copy(this.position).addScaledVector(dir, atk.lungeDistance);
      const maxR = arenaRadius - this.bodyRadius - 1.0;
      if (this.lungeEnd.length() > maxR) {
        this.lungeEnd.setLength(maxR);
      }
      const dist = this.lungeStart.distanceTo(this.lungeEnd);
      const line = createWarningLine(dist, atk.hitWidth, atk.warningColor);
      line.group.position.set(this.position.x, 0.1, this.position.z);
      line.group.rotation.y = this.facingYaw;
      this.scene.add(line.group);
      this.telegraphVisuals.push({ ...line, kind: 'line' });
    } else if (atk.type === 'meteors') {
      this.meteorTargets = [];
      const count = this.phase.meteorCount || 2;
      for (let i = 0; i < count; i++) {
        const target = new THREE.Vector3();
        if (i === 0) {
          target.set(playerPos.x, 0, playerPos.z);
        } else {
          const angle = Math.random() * Math.PI * 2;
          const dist = 4.5 + Math.random() * 8.5;
          target.set(playerPos.x + Math.cos(angle) * dist, 0, playerPos.z + Math.sin(angle) * dist);
        }
        const maxR = arenaRadius - atk.radius - 0.5;
        if (target.length() > maxR) target.setLength(maxR);
        this.meteorTargets.push(target);

        const ring = createWarningRing(atk.radius, atk.warningColor);
        ring.group.position.set(target.x, 0.1, target.z);
        this.scene.add(ring.group);
        this.telegraphVisuals.push({ ...ring, kind: 'ring' });
      }
    }
  }

  _resolveAttackDamage(atk, player, callbacks) {
    const damage = Math.round(atk.damage * this.difficulty.enemyDamageMult);

    if (atk.type === 'ring') {
      const dist = Math.hypot(player.position.x - this.position.x, player.position.z - this.position.z);
      if (dist <= atk.radius + player.radius * 0.4) {
        callbacks.onHitPlayer(damage, atk);
      }
    } else if (atk.type === 'cone') {
      const dx = player.position.x - this.position.x;
      const dz = player.position.z - this.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= atk.maxRange + 0.4) {
        const fwdX = Math.sin(this.facingYaw);
        const fwdZ = Math.cos(this.facingYaw);
        const dot = (dx * fwdX + dz * fwdZ) / Math.max(0.001, dist);
        if (Math.acos(THREE.MathUtils.clamp(dot, -1, 1)) <= atk.coneAngle) {
          callbacks.onHitPlayer(damage, atk);
        }
      }
    } else if (atk.type === 'meteors') {
      for (const m of this.meteorTargets) {
        const dist = Math.hypot(player.position.x - m.x, player.position.z - m.z);
        if (dist <= atk.radius + player.radius * 0.35) {
          callbacks.onHitPlayer(damage, atk);
          break;
        }
      }
    } else if (atk.type === 'lunge') {
      const dist = Math.hypot(player.position.x - this.position.x, player.position.z - this.position.z);
      if (dist <= this.bodyRadius + player.radius + 0.55) {
        callbacks.onHitPlayer(damage, atk);
      }
    }
  }

  update(dt, player, arenaRadius, particles, callbacks) {
    this.animTime += dt;

    // Handle defeat animation
    if (!this.alive) {
      this.mesh.position.y = THREE.MathUtils.lerp(this.mesh.position.y, -0.7, 1 - Math.exp(-3 * dt));
      this.parts.bodyPivot.rotation.z = THREE.MathUtils.lerp(this.parts.bodyPivot.rotation.z, 0.55, 1 - Math.exp(-3 * dt));
      return;
    }

    // Burn damage over time
    if (this.burnTimer > 0) {
      this.burnTimer = Math.max(0, this.burnTimer - dt);
      this.burnTickAccum += dt;
      if (this.burnTickAccum >= 0.5) {
        this.burnTickAccum -= 0.5;
        const tickDmg = this.burnDps * 0.5;
        const res = this.takeDamage(tickDmg, 'burn_dot');
        if (particles) {
          particles.spawnBurst(this.getHitCenter(), {
            count: 5,
            color: 0xff6b2b,
            secondaryColor: 0xffd166,
            speed: 2.5,
            upward: 2.5,
            life: 0.45,
            gravity: 0
          });
        }
        if (res.phaseChanged && callbacks.onPhaseShift) {
          callbacks.onPhaseShift(this.phase);
        }
        if (!this.alive) return;
      }
    }

    // Cooldown ticks
    for (const key of Object.keys(this.attackCooldowns)) {
      this.attackCooldowns[key] = Math.max(0, this.attackCooldowns[key] - dt);
    }
    this.decisionCooldown = Math.max(0, this.decisionCooldown - dt);

    const dx = player.position.x - this.position.x;
    const dz = player.position.z - this.position.z;
    const distToPlayer = Math.hypot(dx, dz);
    const desiredYaw = Math.atan2(dx, dz);

    const turnTowardPlayer = (speedMult = 1.0) => {
      let diff = desiredYaw - this.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const maxTurn = this.data.turnSpeed * this.phase.speedMult * speedMult * dt;
      this.facingYaw += THREE.MathUtils.clamp(diff, -maxTurn, maxTurn);
    };

    if (this.state === 'chase') {
      turnTowardPlayer(1.0);
      const desiredRange = 9.0;
      const moveSpd = this.data.moveSpeed * this.phase.speedMult;
      if (distToPlayer > desiredRange) {
        this.position.x += Math.sin(this.facingYaw) * moveSpd * dt;
        this.position.z += Math.cos(this.facingYaw) * moveSpd * dt;
      } else if (distToPlayer < 4.5) {
        this.position.x -= Math.sin(this.facingYaw) * moveSpd * 0.45 * dt;
        this.position.z -= Math.cos(this.facingYaw) * moveSpd * 0.45 * dt;
      } else {
        // Gentle strafe orbit
        const strafe = this.currentPhaseIndex > 0 ? 0.55 : 0.35;
        this.position.x += Math.cos(this.facingYaw) * moveSpd * strafe * dt;
        this.position.z -= Math.sin(this.facingYaw) * moveSpd * strafe * dt;
      }

      if (this.decisionCooldown <= 0 && player.alive) {
        const chosen = this._selectAttack(distToPlayer);
        if (chosen) {
          this._beginAttack(chosen, player.position, arenaRadius, callbacks);
        } else {
          this.decisionCooldown = 0.5;
        }
      }
    } else if (this.state === 'telegraph') {
      const atk = this.activeAttack;
      const totalTime = Math.max(0.45, atk.telegraphTime + this.difficulty.telegraphBonus);
      this.stateTimer -= dt;
      const progress = THREE.MathUtils.clamp(1 - this.stateTimer / totalTime, 0.05, 1.0);

      // Slowly track during early cone/lunge telegraph only
      if ((atk.type === 'cone' || atk.type === 'lunge') && progress < 0.35) {
        turnTowardPlayer(0.45);
        for (const v of this.telegraphVisuals) {
          v.group.rotation.y = this.facingYaw;
        }
      }

      for (const v of this.telegraphVisuals) {
        if (v.kind === 'line') {
          v.progress.scale.set(1, 1, progress);
        } else {
          v.progress.scale.set(progress, 1, progress);
        }
      }

      if (this.stateTimer <= 0) {
        this.state = 'active';
        this.stateTimer = atk.activeTime;
        this.attackHasDealtDamage = false;
        this.clearTelegraphs();
        if (callbacks.onAttackExecute) callbacks.onAttackExecute(atk, this);

        // Visual bursts for attack execution
        if (particles) {
          if (atk.type === 'meteors') {
            for (const m of this.meteorTargets) {
              particles.spawnBurst(new THREE.Vector3(m.x, 0.6, m.z), {
                count: 28,
                color: atk.warningColor,
                secondaryColor: 0x62e388,
                speed: 7.5,
                upward: 4.5,
                life: 0.7
              });
            }
          } else if (atk.type === 'ring') {
            for (let i = 0; i < 12; i++) {
              const a = (i / 12) * Math.PI * 2;
              particles.spawnBurst(
                new THREE.Vector3(
                  this.position.x + Math.cos(a) * (atk.radius * 0.65),
                  0.8,
                  this.position.z + Math.sin(a) * (atk.radius * 0.65)
                ),
                { count: 5, color: atk.warningColor, speed: 5, upward: 2, life: 0.45 }
              );
            }
          } else if (atk.type === 'cone') {
            const fwd = new THREE.Vector3(Math.sin(this.facingYaw), 0, Math.cos(this.facingYaw));
            for (let d = 3; d <= atk.maxRange; d += 3) {
              const p = this.position.clone().addScaledVector(fwd, d);
              p.y = 1.4;
              particles.spawnBurst(p, {
                count: 8,
                color: atk.warningColor,
                secondaryColor: 0x45d678,
                speed: 4.8,
                upward: 1.5,
                life: 0.55
              });
            }
          }
        }
      }
    } else if (this.state === 'active') {
      const atk = this.activeAttack;
      this.stateTimer -= dt;

      if (atk.type === 'lunge') {
        const t = THREE.MathUtils.clamp(1 - this.stateTimer / Math.max(0.05, atk.activeTime), 0, 1);
        this.position.lerpVectors(this.lungeStart, this.lungeEnd, t);
        if (!this.attackHasDealtDamage) {
          const dist = Math.hypot(player.position.x - this.position.x, player.position.z - this.position.z);
          if (dist <= this.bodyRadius + player.radius + 0.55) {
            this.attackHasDealtDamage = true;
            this._resolveAttackDamage(atk, player, callbacks);
          }
        }
      } else if (!this.attackHasDealtDamage) {
        this.attackHasDealtDamage = true;
        this._resolveAttackDamage(atk, player, callbacks);
      }

      if (this.stateTimer <= 0) {
        this.attackCooldowns[atk.id] = atk.cooldown * this.phase.cooldownMult;
        this.state = 'recover';
        this.stateTimer = 0.72 * this.phase.cooldownMult;
        this.warningText = '';
      }
    } else if (this.state === 'recover') {
      this.stateTimer -= dt;
      turnTowardPlayer(0.6);
      if (this.stateTimer <= 0) {
        this.state = 'chase';
        this.activeAttack = null;
        this.decisionCooldown = (0.95 + Math.random() * 0.65) * this.phase.cooldownMult;
      }
    }

    // Keep dragon inside arena
    const maxR = arenaRadius - this.bodyRadius - 0.8;
    const len = Math.hypot(this.position.x, this.position.z);
    if (len > maxR) {
      this.position.x = (this.position.x / len) * maxR;
      this.position.z = (this.position.z / len) * maxR;
    }

    this.mesh.position.set(this.position.x, 0, this.position.z);
    this.mesh.rotation.y = this.facingYaw;

    // Wing flap, hover bob, jaw & tail wave animations
    const flapSpeed = this.state === 'telegraph' ? 7.8 : this.currentPhaseIndex > 0 ? 5.6 : 4.2;
    this.wingPhase += dt * flapSpeed;
    const flapAngle = Math.sin(this.wingPhase) * 0.52;
    this.parts.leftWing.rotation.z = flapAngle + 0.16;
    this.parts.rightWing.rotation.z = -flapAngle - 0.16;

    this.parts.bodyPivot.position.y = 2.4 + Math.sin(this.wingPhase - 0.8) * 0.32;
    this.parts.bodyPivot.rotation.x = this.state === 'telegraph' ? -0.18 : 0.04;
    this.parts.jaw.rotation.x = this.state === 'telegraph' || this.state === 'active' ? 0.45 : 0.08;
    this.parts.chestRune.rotation.y += dt * (this.currentPhaseIndex > 0 ? 3.5 : 1.6);

    for (let i = 0; i < this.parts.tailSegments.length; i++) {
      this.parts.tailSegments[i].rotation.y = Math.sin(this.animTime * 3.8 - i * 0.7) * 0.24;
    }

    // Hit flash feedback
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      const intensity = this.hitFlashTimer > 0 ? 0.75 : 0;
      for (const m of this.flashMaterials) {
        m.emissive.setHex(0xff8c42);
        m.emissiveIntensity = intensity;
      }
    } else {
      for (const m of this.flashMaterials) {
        m.emissiveIntensity = 0;
      }
    }

    // Phase 2 rune glow pulse
    if (this.runeMat) {
      const baseGlow = this.currentPhaseIndex > 0 ? 2.6 : 1.7;
      this.runeMat.emissiveIntensity = baseGlow + Math.sin(this.animTime * 5) * 0.5;
    }
  }

  dispose() {
    this.clearTelegraphs();
    this.scene.remove(this.mesh);
    this.mesh.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  }
}

```

### `src/engine/GameEngine.js`

```javascript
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

```

### `src/ui/UIManager.js`

```javascript
import { GRAPHICS_PRESETS } from '../engine/GraphicsSettings.js';

export class UIManager {
  constructor() {
    this.el = {
      reticle: document.getElementById('reticle'),
      mainMenu: document.getElementById('main-menu'),
      menuDifficulty: document.getElementById('menu-difficulty'),
      btnContinue: document.getElementById('btn-continue'),
      btnNewGame: document.getElementById('btn-new-game'),
      btnMenuSettings: document.getElementById('btn-menu-settings'),
      menuSaveInfo: document.getElementById('menu-save-info'),

      hud: document.getElementById('hud'),
      fpsCounter: document.getElementById('fps-counter'),
      levelBanner: document.getElementById('level-banner'),
      bossBarWrap: document.getElementById('boss-bar-wrap'),
      bossName: document.getElementById('boss-name'),
      bossTitle: document.getElementById('boss-title'),
      bossPhaseBadge: document.getElementById('boss-phase-badge'),
      bossHpFill: document.getElementById('boss-hp-fill'),
      bossHpText: document.getElementById('boss-hp-text'),
      bossWarning: document.getElementById('boss-warning'),

      btnLockOnHud: document.getElementById('btn-lockon-hud'),
      lockOnStateText: document.getElementById('lockon-state-text'),
      btnPause: document.getElementById('btn-pause'),
      btnTouchLock: document.getElementById('btn-touch-lock'),

      hpFill: document.getElementById('hp-fill'),
      hpText: document.getElementById('hp-text'),
      manaFill: document.getElementById('mana-fill'),
      manaText: document.getElementById('mana-text'),
      staminaFill: document.getElementById('stamina-fill'),
      statusEffects: document.getElementById('status-effects'),

      wandName: document.getElementById('wand-name'),
      wandElement: document.getElementById('wand-element'),
      primaryName: document.getElementById('primary-name'),
      primaryCd: document.getElementById('primary-cd'),
      specialName: document.getElementById('special-name'),
      specialCd: document.getElementById('special-cd'),

      toastContainer: document.getElementById('toast-container'),

      pauseMenu: document.getElementById('pause-menu'),
      btnResume: document.getElementById('btn-resume'),
      btnRestart: document.getElementById('btn-restart'),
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
      endStats: document.getElementById('end-stats'),
      btnEndRetry: document.getElementById('btn-end-retry'),
      btnEndMenu: document.getElementById('btn-end-menu')
    };

    this.settingsReturnTarget = 'menu';
  }

  bindHandlers(handlers) {
    const click = (node, fn) => {
      if (!node) return;
      node.addEventListener('click', () => {
        handlers.onUiClick();
        fn();
      });
    };

    click(this.el.btnContinue, () => handlers.onStartRun());
    click(this.el.btnNewGame, () => handlers.onStartRun());
    click(this.el.btnMenuSettings, () => this.openSettings('menu'));
    click(this.el.btnPause, () => handlers.onPause());
    click(this.el.btnLockOnHud, () => handlers.onToggleLockOn());

    click(this.el.btnResume, () => handlers.onResume());
    click(this.el.btnRestart, () => handlers.onRestart());
    click(this.el.btnPauseSettings, () => this.openSettings('pause'));
    click(this.el.btnQuitMenu, () => handlers.onQuitToMenu());
    click(this.el.btnResetSave, () => {
      if (window.confirm('Reset all saved progress, victories, and essence? Graphics settings will be kept.')) {
        handlers.onResetSave();
      }
    });

    click(this.el.btnCloseSettings, () => this.closeSettings());
    click(this.el.btnEndRetry, () => handlers.onRestart());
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

  showMainMenu(saveState) {
    this.el.mainMenu.classList.remove('hidden');
    this.el.hud.classList.add('hidden');
    this.el.pauseMenu.classList.add('hidden');
    this.el.settingsModal.classList.add('hidden');
    this.el.endModal.classList.add('hidden');
    this.el.reticle.classList.add('hidden');

    const hasProg =
      saveState.hasStarted ||
      saveState.progress.victories > 0 ||
      saveState.player.essence > 0;

    this.el.btnContinue.classList.toggle('hidden', !hasProg);
    this.el.btnNewGame.textContent = hasProg ? 'Replay Forest Trial' : 'Begin Trial';

    const best = saveState.progress.bestTimes.forest_boss_1;
    const presetLabel = (GRAPHICS_PRESETS[saveState.settings.graphicsPreset] || GRAPHICS_PRESETS.medium).label;
    if (saveState.progress.victories > 0) {
      this.el.menuSaveInfo.textContent =
        `Shards: ${saveState.progress.shards.length}/6 · Essence: ${saveState.player.essence}` +
        (best ? ` · Best Time: ${best}s` : '') +
        ` · Graphics: ${presetLabel}`;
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
      this.el.bossBarWrap.classList.remove('hidden');
      this.el.bossName.textContent = dragon.data.name;
      this.el.bossTitle.textContent = dragon.data.title;
    } else {
      this.el.bossBarWrap.classList.add('hidden');
    }
  }

  updateHud({ player, dragon, lockOnEnabled, fps, showFps }) {
    if (showFps) {
      this.el.fpsCounter.classList.remove('hidden');
      this.el.fpsCounter.textContent = `${fps} FPS`;
    } else {
      this.el.fpsCounter.classList.add('hidden');
    }

    // Player vitals
    const hpPct = (player.hp / Math.max(1, player.maxHp)) * 100;
    const mpPct = (player.mana / Math.max(1, player.maxMana)) * 100;
    const dodgeReadyPct = player.dodgeCooldown <= 0
      ? 100
      : (1 - player.dodgeCooldown / player.dodgeCooldownDuration) * 100;

    this.el.hpFill.style.width = `${hpPct}%`;
    this.el.hpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp} HP`;

    this.el.manaFill.style.width = `${mpPct}%`;
    this.el.manaText.textContent = `${Math.floor(player.mana)} / ${player.maxMana} MP`;

    this.el.staminaFill.style.width = `${Math.max(0, Math.min(100, dodgeReadyPct))}%`;

    // Wand card
    const primary = player.getPrimarySpell();
    const special = player.getSpecialSpell();
    this.el.wandName.textContent = player.wandData.name;
    this.el.wandElement.textContent = player.wandData.element.toUpperCase();
    if (primary) {
      this.el.primaryName.textContent = primary.name;
      const cooling = player.primaryCooldown > 0.02;
      this.el.primaryCd.textContent = cooling ? `${player.primaryCooldown.toFixed(1)}s` : `${primary.manaCost} MP`;
      this.el.primaryCd.classList.toggle('cooling', cooling);
    }
    if (special) {
      this.el.specialName.textContent = special.name;
      const cooling = player.specialCooldown > 0.02;
      this.el.specialCd.textContent = cooling ? `${player.specialCooldown.toFixed(1)}s` : `${special.manaCost} MP`;
      this.el.specialCd.classList.toggle('cooling', cooling);
    }

    // Lock-on indicator
    this.el.btnLockOnHud.classList.toggle('locked', lockOnEnabled);
    this.el.lockOnStateText.textContent = lockOnEnabled ? 'Locked' : 'Free';
    if (this.el.btnTouchLock) {
      this.el.btnTouchLock.classList.toggle('active-lock', lockOnEnabled);
    }

    // Dragon bar + burn status
    if (dragon) {
      const bPct = (dragon.hp / Math.max(1, dragon.maxHp)) * 100;
      this.el.bossHpFill.style.width = `${bPct}%`;
      this.el.bossHpText.textContent = `${Math.ceil(dragon.hp)} / ${dragon.maxHp}`;
      this.el.bossPhaseBadge.textContent = dragon.phase.label;

      if (dragon.warningText) {
        this.el.bossWarning.classList.remove('hidden');
        this.el.bossWarning.textContent = `⚠ ${dragon.warningText}`;
      } else {
        this.el.bossWarning.classList.add('hidden');
      }

      this.el.statusEffects.innerHTML = dragon.burnTimer > 0
        ? `<span class="status-pill">🔥 Sylvaris Burning (${dragon.burnTimer.toFixed(1)}s)</span>`
        : '';
    }
  }

  updateReticle(x, y, visible, locked) {
    this.el.reticle.classList.toggle('hidden', !visible);
    if (!visible) return;
    this.el.reticle.classList.toggle('locked', locked);
    this.el.reticle.style.left = `${x}px`;
    this.el.reticle.style.top = `${y}px`;
  }

  showEndScreen({ victory, runTime, damageDealt, hpRemaining, difficulty, rewardEssence }) {
    this.el.endModal.classList.remove('hidden');
    this.el.reticle.classList.add('hidden');

    this.el.endTitle.textContent = victory ? 'Verdant Shard Recovered' : 'Overwhelmed by Blight';
    this.el.endSubtitle.textContent = victory
      ? 'Sylvaris falls silent as the corruption lifts from the Whispering Thicket. Your progress has been saved.'
      : 'Watch the purple ground telegraphs and press Space (or Dodge) right before impact.';

    this.el.endStats.innerHTML = `
      <div class="stat-card"><span>Time</span><strong>${runTime.toFixed(1)}s</strong></div>
      <div class="stat-card"><span>Damage Dealt</span><strong>${damageDealt}</strong></div>
      <div class="stat-card"><span>HP Remaining</span><strong>${hpRemaining}</strong></div>
      <div class="stat-card"><span>${victory ? 'Essence Gained' : 'Difficulty'}</span><strong>${victory ? `+${rewardEssence}` : difficulty}</strong></div>
    `;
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

```

### `src/systems/RuneSystem.js`

```javascript
import { RUNES, RUNE_COMBOS } from '../data/runes.js';

// Phase 2 placeholder: manages wand rune socketing and 2-rune combo effects.
export class RuneSystem {
  constructor() {
    this.runes = RUNES;
    this.combos = RUNE_COMBOS;
  }

  getActiveCombo(runeIdA, runeIdB) {
    if (!runeIdA || !runeIdB) return null;
    const key1 = `${runeIdA}+${runeIdB}`;
    const key2 = `${runeIdB}+${runeIdA}`;
    return this.combos[key1] || this.combos[key2] || null;
  }
}

```

### `src/systems/PotionSystem.js`

```javascript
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

```

### `src/systems/StorySystem.js`

```javascript
import { CHARACTERS, ENDINGS, STORY_SCENES } from '../data/dialogue.js';

// Phase 3 placeholder: manages chapter intros, dialogue scenes, lore pickups, and endings.
export class StorySystem {
  constructor() {
    this.characters = CHARACTERS;
    this.scenes = STORY_SCENES;
    this.endings = ENDINGS;
  }

  getScene(sceneId) {
    return this.scenes[sceneId] || null;
  }
}

```

### `src/ui/InventoryUI.js`

```javascript
// Phase 2 placeholder: Wand selection, upgrade path, and rune socketing modal.
export class InventoryUI {
  constructor() {
    this.isOpen = false;
  }

  open() {
    this.isOpen = true;
  }

  close() {
    this.isOpen = false;
  }
}

```

### `src/ui/BrewingUI.js`

```javascript
// Phase 2 placeholder: Cauldron potion brewing interface.
export class BrewingUI {
  constructor() {
    this.isOpen = false;
  }

  open() {
    this.isOpen = true;
  }

  close() {
    this.isOpen = false;
  }
}

```

### `src/ui/DialogueUI.js`

```javascript
// Phase 3 placeholder: Skippable dialogue scene player and lore pickup viewer.
export class DialogueUI {
  constructor() {
    this.isOpen = false;
  }

  showScene() {
    this.isOpen = true;
  }

  hide() {
    this.isOpen = false;
  }
}

```

### `src/main.js`

```javascript
import './style.css';
import { AudioEngine } from './audio/AudioEngine.js';
import { SaveManager } from './engine/SaveManager.js';
import { UIManager } from './ui/UIManager.js';
import { GameEngine } from './engine/GameEngine.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const saveManager = new SaveManager();
  const saveState = saveManager.load();

  const audio = new AudioEngine();
  audio.setVolume(saveState.settings.volume ?? 0.7);

  const ui = new UIManager();
  const engine = new GameEngine({
    canvas,
    audio,
    saveManager,
    saveState,
    ui
  });

  ui.bindHandlers({
    onUiClick: () => audio.playUiClick(),
    onStartRun: () => engine.startRun('forest_boss_1'),
    onRestart: () => engine.restartRun(),
    onPause: () => engine.pause(),
    onResume: () => engine.resume(),
    onQuitToMenu: () => engine.returnToMenu(),
    onResetSave: () => engine.resetSave(),
    onToggleLockOn: () => engine.toggleLockOn(),
    onSelectDifficulty: (diff) => engine.applyDifficulty(diff),
    onSelectPreset: (preset) => engine.applyGraphicsPreset(preset),
    onSettingsPatch: (patch) => engine.applySettingsPatch(patch)
  });

  ui.showMainMenu(saveState);
  engine.startLoop();

  // Save cleanly if the tab is backgrounded or closed
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      saveManager.save(engine.saveState);
    }
  });
}

bootstrap();

```

---

## Install, Run & Build Commands

From inside your `runewing/` directory:

```bash
npm install
npm run dev

```

To create a production bundle and preview it locally:

```bash
npm run build
npm run preview

```

---

## Phase 1 Test Checklist

* **Boot & Auto-Preset:** Open the app in a browser; verify the animated Enchanted Forest clearing orbits behind the Main Menu and an auto-selected graphics preset (`Low`, `Medium`, or `High`) is shown in the save info line.
* **Difficulty & Start:** Select `Easy`, `Normal`, or `Hard` on the Main Menu and click **Begin Trial**; verify the HUD, Sylvaris boss bar, and Embertwig wand card appear cleanly.
* **Movement & Dodge Roll:** Move with `WASD`/Arrow keys, dodge with `Space`/`Shift` (verify brief roll, stamina bar recharge, and invulnerability through a telegraphed hit).
* **Aim, Lock-On & Casting:**
* Press `Tab` (or click the top-right lock-on button) to toggle between Target Lock and Free Mouse Aim.
* Cast **Cinder Bolt** (`LMB`) and **Solar Flare** (`RMB` / `Q`); confirm mana drains, regenerates, cooldowns count down, projectiles leave trails, and `Sylvaris Burning` DoT ticks on Sylvaris.


* **Dragon Boss Mechanics:** Confirm Sylvaris flaps wings, telegraphs attacks on the ground (purple cone breath, red tail sweep ring, spore meteor circles, orange lunge lane) with a HUD warning banner, and shifts into **Phase II · Corrupted Bloom** at 50% HP.
* **Live Graphics Switching (No Reload):** Open `Esc` → **Settings**, switch between `Low`, `Medium`, and `High`, toggle **Show FPS Counter** and **Screen Shake**, and verify tree density, shadows, bloom, and resolution scale update immediately without reloading.
* **Mobile Controls:** Toggle **Always Show Touch Controls** in Settings (or open DevTools mobile emulation) and verify the virtual joystick, camera drag, and `CAST`, `FLARE`, `DODGE`, `LOCK` buttons all work.
* **Save & Reset:** Defeat Sylvaris (or quit after starting), reload the page, confirm **Continue Journey** and saved Shard/Essence/Best Time appear; then use `Pause` → **Reset Saved Progress** and confirm progress clears while settings remain intact.

Test this Phase 1 build and let me know when you approve—I will then deliver `patch-phase2.js` (with `--dry-run`, backups, and `--rollback`) for all 6 wands, runes + combos, potions, inventory, and brewing.