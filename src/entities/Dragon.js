import * as THREE from 'three';
import {
  createVineCageMesh,
  createWarningCone,
  createWarningLine,
  createWarningRing
} from '../engine/ProceduralAssets.js';

const FALLBACK_PALETTES = {
  frost: { primary: 0x3b7aa3, secondary: 0x1f415c, belly: 0x99d6f0, wingMembrane: 0x4ca9d9, horns: 0xe6f7ff, runeGlow: 0x67d8ff, eyes: 0xd9f7ff },
  fire: { primary: 0x6e241b, secondary: 0x3b1311, belly: 0x9c4524, wingMembrane: 0x8f2e17, horns: 0x4d3a36, runeGlow: 0xff6b2b, eyes: 0xffe066 },
  nature: { primary: 0x265f66, secondary: 0x153942, belly: 0x568d8c, wingMembrane: 0x1f4f5c, horns: 0xc2ded8, runeGlow: 0x3df5d6, eyes: 0x9ef0eb },
  storm: { primary: 0x3d3666, secondary: 0x211d3d, belly: 0x686599, wingMembrane: 0x503a8f, horns: 0xded6ff, runeGlow: 0xb784ff, eyes: 0xfff08a },
  shadow: { primary: 0x221633, secondary: 0x120b1f, belly: 0x463063, wingMembrane: 0x4d1d6b, horns: 0xc4b5fd, runeGlow: 0xe056ff, eyes: 0x22d3ee }
};

function normalizeDragonData(raw) {
  const pal = FALLBACK_PALETTES[raw.element] || FALLBACK_PALETTES.shadow;
  const glow = (raw.colors && raw.colors.runeGlow) || pal.runeGlow;
  return {
    moveSpeed: 5.4,
    turnSpeed: 2.8,
    scale: 1.04,
    bodyRadius: 2.6,
    weaknessMult: 1.35,
    resistanceMult: 0.65,
    colors: pal,
    phases: [
      { id: 1, label: 'Phase I', hpThreshold: 1.0, speedMult: 1.0, cooldownMult: 1.0, meteorCount: 2, announcement: null },
      { id: 2, label: 'Phase II · Awakened Shard', hpThreshold: 0.5, speedMult: 1.25, cooldownMult: 0.76, meteorCount: 4, announcement: raw.name + ' unleashes the Elder Shard!' }
    ],
    attacks: {
      breath: { id: 'breath', label: 'Elemental Breath', type: 'cone', minRange: 3.5, maxRange: 16, coneAngle: 0.68, telegraphTime: 1.1, activeTime: 0.72, damage: 21, cooldown: 5.2, warningColor: glow },
      sweep: { id: 'sweep', label: 'Wing & Tail Sweep', type: 'ring', minRange: 0, maxRange: 7.6, radius: 7.8, telegraphTime: 0.85, activeTime: 0.3, damage: 23, cooldown: 4.3, warningColor: 0xff6b57 },
      barrage: { id: 'barrage', label: 'Shard Barrage', type: 'meteors', minRange: 6, maxRange: 28, radius: 3.4, telegraphTime: 1.3, activeTime: 0.35, damage: 25, cooldown: 6.2, warningColor: glow },
      lunge: { id: 'lunge', label: 'Sovereign Lunge', type: 'lunge', minRange: 8, maxRange: 22, lungeDistance: 14, hitWidth: 3.7, telegraphTime: 0.98, activeTime: 0.55, damage: 22, cooldown: 6.5, warningColor: 0xff9f43 }
    },
    ...raw
  };
}

export class Dragon {
  constructor(scene, dragonData, difficultyConfig) {
    this.scene = scene;
    this.data = normalizeDragonData(dragonData);
    this.difficulty = difficultyConfig;

    this.maxHp = Math.round(this.data.maxHp * difficultyConfig.enemyHpMult);
    this.hp = this.maxHp;
    this.alive = true;

    this.position = new THREE.Vector3(0, 0, -10);
    this.facingYaw = 0; // +Z forward in local space
    this.bodyRadius = this.data.bodyRadius || 2.6;

    this.currentPhaseIndex = 0;
    this.phase = this.data.phases[0];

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
    this.slowTimer = 0;
    this.slowFactor = 1.0;
    this.freezeTimer = 0;
    this.rootTimer = 0;

    this.hitFlashTimer = 0;
    this.animTime = 0;
    this.wingPhase = 0;
    this.warningText = '';

    this.parts = {};
    this.flashMaterials = [];
    this.mesh = this._buildDragonModel(this.data.colors);
    this.vineCage = createVineCageMesh();
    this.mesh.add(this.vineCage);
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
    this.slowTimer = 0;
    this.slowFactor = 1.0;
    this.freezeTimer = 0;
    this.rootTimer = 0;
    if (this.vineCage) this.vineCage.visible = false;
    this.hitFlashTimer = 0;

    this.position.set(spawnPos.x, 0, spawnPos.z);
    this.facingYaw = 0;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.set(0, this.facingYaw, 0);
    this.mesh.scale.setScalar(this.data.scale || 1.0);
    this.mesh.visible = true;
  }

  applyDifficulty(difficultyConfig) {
    if (!difficultyConfig) return;
    const hpRatio = this.maxHp > 0 ? this.hp / this.maxHp : 1;
    this.difficulty = difficultyConfig;
    this.maxHp = Math.round(this.data.maxHp * difficultyConfig.enemyHpMult);
    if (this.alive) {
      this.hp = Math.max(1, Math.round(this.maxHp * hpRatio));
    }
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

    const effects = Array.isArray(statusEffect) ? statusEffect : (statusEffect ? [statusEffect] : []);
    for (const ef of effects) {
      if (!ef) continue;
      if (ef.type === 'burn') {
        this.burnTimer = Math.max(this.burnTimer, ef.duration);
        this.burnDps = Math.max(this.burnDps, ef.dps * mult);
      } else if (ef.type === 'slow') {
        this.slowTimer = Math.max(this.slowTimer, ef.duration);
        this.slowFactor = Math.min(this.slowFactor, ef.factor || 0.65);
      } else if (ef.type === 'freeze') {
        this.freezeTimer = Math.max(this.freezeTimer, ef.duration);
        this.slowTimer = Math.max(this.slowTimer, ef.duration + 1.5);
        this.slowFactor = Math.min(this.slowFactor, 0.62);
      } else if (ef.type === 'root') {
        this.rootTimer = Math.max(this.rootTimer, ef.duration);
      }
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
      const dist = Math.max(0.5, this.lungeStart.distanceTo(this.lungeEnd));
      const line = createWarningLine(dist, atk.hitWidth, atk.warningColor);
      line.group.position.set(this.position.x, 0.1, this.position.z);
      line.group.rotation.y = this.facingYaw;
      this.scene.add(line.group);
      this.telegraphVisuals.push({ ...line, kind: 'line', initialLength: dist });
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

  update(dt, player, arenaRadius, particles, callbacks, aggroTargetPos = null, pillars = []) {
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
        if (res.dealt > 0 && callbacks && callbacks.onBurnTick) {
          callbacks.onBurnTick(res.dealt);
        }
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

    // Status timers
    if (this.slowTimer > 0) {
      this.slowTimer = Math.max(0, this.slowTimer - dt);
      if (this.slowTimer <= 0) this.slowFactor = 1.0;
    }
    if (this.rootTimer > 0) {
      this.rootTimer = Math.max(0, this.rootTimer - dt);
    }
    if (this.vineCage) {
      this.vineCage.visible = this.rootTimer > 0;
      if (this.vineCage.visible) this.vineCage.rotation.y += dt * 0.8;
    }
    if (this.freezeTimer > 0) {
      this.freezeTimer = Math.max(0, this.freezeTimer - dt);
      for (const m of this.flashMaterials) {
        m.emissive.setHex(0x67d8ff);
        m.emissiveIntensity = 0.65;
      }
      return;
    }

    const spdScale = this.slowTimer > 0 ? this.slowFactor : 1.0;

    // Cooldown ticks
    for (const key of Object.keys(this.attackCooldowns)) {
      this.attackCooldowns[key] = Math.max(0, this.attackCooldowns[key] - dt * spdScale);
    }
    this.decisionCooldown = Math.max(0, this.decisionCooldown - dt * spdScale);

    const targetPos = aggroTargetPos || player.position;
    const dx = targetPos.x - this.position.x;
    const dz = targetPos.z - this.position.z;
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
      const moveSpd = this.data.moveSpeed * this.phase.speedMult * spdScale;
      if (this.rootTimer <= 0) {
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
      }

      if (this.decisionCooldown <= 0 && player.alive) {
        const chosen = this._selectAttack(distToPlayer);
        if (chosen) {
          this._beginAttack(chosen, targetPos, arenaRadius, callbacks);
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
        if (atk.type === 'lunge') {
          const dir = new THREE.Vector3(Math.sin(this.facingYaw), 0, Math.cos(this.facingYaw)).normalize();
          this.lungeStart.copy(this.position);
          this.lungeEnd.copy(this.position).addScaledVector(dir, atk.lungeDistance);
          const maxR = arenaRadius - this.bodyRadius - 1.0;
          if (this.lungeEnd.length() > maxR) {
            this.lungeEnd.setLength(maxR);
          }
          const newDist = Math.max(0.5, this.lungeStart.distanceTo(this.lungeEnd));
          for (const v of this.telegraphVisuals) {
            v.group.rotation.y = this.facingYaw;
            if (v.initialLength) {
              v.group.scale.z = newDist / v.initialLength;
            }
          }
        } else {
          for (const v of this.telegraphVisuals) {
            v.group.rotation.y = this.facingYaw;
          }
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
        if (this.rootTimer <= 0) {
          this.position.lerpVectors(this.lungeStart, this.lungeEnd, t);
        }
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

    // Resolve stone pillar collisions
    for (const p of pillars) {
      const pdx = this.position.x - p.x;
      const pdz = this.position.z - p.z;
      const minDist = p.radius + this.bodyRadius * 0.78;
      const dSq = pdx * pdx + pdz * pdz;
      if (dSq < minDist * minDist && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const push = minDist - d;
        this.position.x += (pdx / d) * push;
        this.position.z += (pdz / d) * push;
      }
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
    } else if (this.slowTimer > 0) {
      for (const m of this.flashMaterials) {
        m.emissive.setHex(0x45b8e6);
        m.emissiveIntensity = 0.28;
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
