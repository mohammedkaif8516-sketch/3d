import * as THREE from 'three';

export class ExplorationManager {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.active = false;
    this.levelData = null;
    this.biomeData = null;
    this.difficulty = null;

    this.anchors = [];
    this.sentinels = [];
    this.enemyOrbs = [];
    this.loreTablet = null;
    this.portal = null;
    this.portalUnlocked = false;
    this.portalTriggered = false;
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

    const accent = biomeData.accentLightColor || 0xb784ff;
    const hpMult = difficulty ? difficulty.enemyHpMult : 1.0;

    // 1. Destructible Corrupted Rune Anchors
    for (const def of levelData.anchors || []) {
      const group = new THREE.Group();
      group.position.set(def.x, 0, def.z);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.2, 0.7, 6),
        new THREE.MeshStandardMaterial({ color: 0x3b3648, roughness: 0.85 })
      );
      base.position.y = 0.35;
      base.castShadow = true;
      group.add(base);

      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: accent,
        emissiveIntensity: 1.7,
        roughness: 0.2
      });
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), crystalMat);
      crystal.scale.set(0.85, 1.55, 0.85);
      crystal.position.y = 1.95;
      crystal.castShadow = true;
      group.add(crystal);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.06, 6, 20),
        new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.72 })
      );
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = 1.8;
      group.add(ring);

      this.root.add(group);
      const maxHp = Math.round((levelData.anchorHp || 130) * hpMult);
      this.anchors.push({
        kind: 'anchor',
        group,
        crystal,
        crystalMat,
        ring,
        position: new THREE.Vector3(def.x, 0, def.z),
        radius: 1.35,
        hp: maxHp,
        maxHp,
        alive: true,
        hitFlash: 0
      });
    }

    // 2. Patrolling Elemental Sentinels
    for (const def of levelData.sentinels || []) {
      const group = new THREE.Group();
      group.position.set(def.x, 0, def.z);

      const shellMat = new THREE.MeshStandardMaterial({
        color: biomeData.groundAccent || 0x454964,
        emissive: accent,
        emissiveIntensity: 0.35,
        roughness: 0.45,
        metalness: 0.3
      });
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: accent,
        emissiveIntensity: 1.85,
        roughness: 0.15
      });

      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), coreMat);
      core.position.y = 1.75;
      core.castShadow = true;
      group.add(core);

      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.08, 6, 16), shellMat);
      halo.position.y = 1.75;
      group.add(halo);

      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.75, 5), shellMat);
      crown.position.y = 2.68;
      group.add(crown);

      this.root.add(group);
      const maxHp = Math.round((levelData.sentinelHp || 110) * hpMult);
      this.sentinels.push({
        kind: 'sentinel',
        group,
        core,
        halo,
        shellMat,
        coreMat,
        position: new THREE.Vector3(def.x, 0, def.z),
        homePos: new THREE.Vector3(def.x, 0, def.z),
        radius: 1.15,
        hp: maxHp,
        maxHp,
        alive: true,
        moveSpeed: levelData.sentinelSpeed || 4.1,
        attackCooldown: 1.4 + Math.random() * 1.4,
        telegraphTimer: 0,
        telegraphDir: new THREE.Vector3(0, 0, 1),
        burnTimer: 0,
        burnDps: 0,
        burnAccum: 0,
        slowTimer: 0,
        freezeTimer: 0,
        rootTimer: 0,
        hitFlash: 0,
        phase: Math.random() * Math.PI * 2
      });
    }

    // 3. Collectible Lore Tablet
    if (levelData.loreId && levelData.lorePos) {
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
      if (alreadyFound) {
        group.visible = false;
      }
    }

    // 4. Realm Portal (activates once Anchors & Sentinels are cleared)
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

  applyDifficulty(difficulty) {
    this.difficulty = difficulty;
    if (!this.active || !this.levelData || !difficulty) return;
    const hpMult = difficulty.enemyHpMult || 1.0;
    const anchorBase = this.levelData.anchorHp || 130;
    for (const a of this.anchors) {
      if (!a.alive) continue;
      const ratio = a.maxHp > 0 ? a.hp / a.maxHp : 1;
      a.maxHp = Math.round(anchorBase * hpMult);
      a.hp = Math.max(1, Math.round(a.maxHp * ratio));
    }
    const sentBase = this.levelData.sentinelHp || 110;
    for (const s of this.sentinels) {
      if (!s.alive) continue;
      const ratio = s.maxHp > 0 ? s.hp / s.maxHp : 1;
      s.maxHp = Math.round(sentBase * hpMult);
      s.hp = Math.max(1, Math.round(s.maxHp * ratio));
    }
  }

  getAliveTargets() {
    const out = [];
    for (const s of this.sentinels) if (s.alive) out.push(s);
    for (const a of this.anchors) if (a.alive) out.push(a);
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
    return t ? t.position : null;
  }

  findProjectileHit(pos, projRadius) {
    if (!this.active) return null;
    for (const t of this.getAliveTargets()) {
      const centerY = t.kind === 'anchor' ? 1.8 : 1.75;
      const dx = pos.x - t.position.x;
      const dy = pos.y - centerY;
      const dz = pos.z - t.position.z;
      const hitR = t.radius + projRadius + 0.3;
      if (dx * dx + dy * dy + dz * dz <= hitR * hitR) {
        return t;
      }
    }
    return null;
  }

  damageTarget(target, amount, statusEffects = [], particles = null, callbacks = {}) {
    if (!target || !target.alive) return { dealt: 0, killed: false };
    const dealt = Math.max(1, Math.round(amount));
    target.hp = Math.max(0, target.hp - dealt);
    target.hitFlash = 0.14;

    if (target.kind === 'sentinel' && Array.isArray(statusEffects)) {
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
      target.group.visible = false;
      const burstPos = new THREE.Vector3(target.position.x, 1.7, target.position.z);
      if (particles) {
        particles.spawnBurst(burstPos, {
          count: 26,
          color: this.biomeData ? this.biomeData.accentLightColor : 0xb784ff,
          secondaryColor: 0xf0be63,
          speed: 7.2,
          upward: 3.4,
          life: 0.65
        });
      }
      if (target.kind === 'anchor' && callbacks.onAnchorDestroyed) {
        callbacks.onAnchorDestroyed(target);
      } else if (target.kind === 'sentinel' && callbacks.onSentinelDefeated) {
        callbacks.onSentinelDefeated(target);
      }
      this._checkPortalUnlock(callbacks);
      return { dealt, killed: true };
    }

    return { dealt, killed: false };
  }

  damageInRadius(centerPos, radius, amount, statusEffects = [], particles = null, callbacks = {}) {
    let totalDealt = 0;
    let hits = 0;
    const hitEvents = [];
    for (const t of this.getAliveTargets()) {
      const dist = Math.hypot(t.position.x - centerPos.x, t.position.z - centerPos.z);
      if (dist <= radius + t.radius) {
        const res = this.damageTarget(t, amount, statusEffects, particles, callbacks);
        totalDealt += res.dealt;
        hits++;
        if (res.dealt > 0) {
          hitEvents.push({ x: t.position.x, z: t.position.z, dealt: res.dealt });
        }
      }
    }
    return { totalDealt, hits, hitEvents };
  }

  _checkPortalUnlock(callbacks) {
    if (this.portalUnlocked) return;
    const remAnchors = this.anchors.filter((a) => a.alive).length;
    const remSentinels = this.sentinels.filter((s) => s.alive).length;
    if (remAnchors === 0 && remSentinels === 0) {
      this.portalUnlocked = true;
      if (this.portal) {
        this.portal.frameMat.emissiveIntensity = 1.65;
        this.portal.coreMat.opacity = 0.68;
        this.portal.floorMat.opacity = 0.85;
      }
      if (callbacks.onPortalUnlocked) callbacks.onPortalUnlocked();
    }
  }

  getObjectiveText() {
    if (!this.active) return '';
    if (this.portalUnlocked) {
      return '✦ All threats cleared — Step into the Realm Portal!';
    }
    const remA = this.anchors.filter((a) => a.alive).length;
    const remS = this.sentinels.filter((s) => s.alive).length;
    const parts = [];
    if (this.anchors.length > 0) {
      parts.push('Anchors ' + (this.anchors.length - remA) + '/' + this.anchors.length);
    }
    if (this.sentinels.length > 0) {
      parts.push('Sentinels ' + (this.sentinels.length - remS) + '/' + this.sentinels.length);
    }
    if (this.loreTablet) {
      parts.push('Lore ' + (this.loreTablet.collected ? '1/1' : '0/1'));
    }
    return parts.join('  ·  ');
  }

  isPortalReady() {
    return this.active && this.portalUnlocked;
  }

  update(dt, player, arenaRadius, pillars, particles, callbacks, decoyPos = null) {
    if (!this.active) return;
    this.animTime += dt;

    // Animate Rune Anchors
    for (const a of this.anchors) {
      if (!a.alive) continue;
      a.crystal.rotation.y += dt * 1.4;
      a.crystal.position.y = 1.95 + Math.sin(this.animTime * 2.6 + a.position.x) * 0.16;
      a.ring.rotation.z += dt * 1.1;
      if (a.hitFlash > 0) {
        a.hitFlash = Math.max(0, a.hitFlash - dt);
        a.crystalMat.emissiveIntensity = a.hitFlash > 0 ? 3.6 : 1.7;
      }
    }

    // Update Sentinels
    const dmgMult = this.difficulty ? this.difficulty.enemyDamageMult : 1.0;
    const teleBonus = this.difficulty ? this.difficulty.telegraphBonus : 0;
    const aggroTarget = decoyPos || player.position;

    for (const s of this.sentinels) {
      if (!s.alive) continue;

      if (s.burnTimer > 0) {
        s.burnTimer = Math.max(0, s.burnTimer - dt);
        s.burnAccum += dt;
        if (s.burnAccum >= 0.5) {
          s.burnAccum -= 0.5;
          const res = this.damageTarget(s, s.burnDps * 0.5, [], particles, callbacks);
          if (res.dealt > 0 && callbacks.onBurnTick) callbacks.onBurnTick(res.dealt);
          if (!s.alive) continue;
        }
      }

      if (s.slowTimer > 0) s.slowTimer = Math.max(0, s.slowTimer - dt);
      if (s.rootTimer > 0) s.rootTimer = Math.max(0, s.rootTimer - dt);
      if (s.freezeTimer > 0) {
        s.freezeTimer = Math.max(0, s.freezeTimer - dt);
        s.shellMat.emissive.setHex(0x67d8ff);
        s.shellMat.emissiveIntensity = 0.85;
        continue;
      }

      const spdScale = s.slowTimer > 0 ? 0.6 : 1.0;
      const dx = aggroTarget.x - s.position.x;
      const dz = aggroTarget.z - s.position.z;
      const dist = Math.hypot(dx, dz) || 0.001;

      if (s.rootTimer <= 0 && s.telegraphTimer <= 0) {
        const spd = s.moveSpeed * spdScale;
        if (dist > 11.5) {
          s.position.x += (dx / dist) * spd * dt;
          s.position.z += (dz / dist) * spd * dt;
        } else if (dist < 6.0) {
          s.position.x -= (dx / dist) * spd * 0.55 * dt;
          s.position.z -= (dz / dist) * spd * 0.55 * dt;
        } else {
          // Orbit strafe
          s.position.x += (-dz / dist) * spd * 0.55 * dt;
          s.position.z += (dx / dist) * spd * 0.55 * dt;
        }
      }

      // Clamp sentinel inside arena and outside pillars
      const maxR = arenaRadius - s.radius - 0.8;
      const len = Math.hypot(s.position.x, s.position.z);
      if (len > maxR) {
        s.position.x = (s.position.x / len) * maxR;
        s.position.z = (s.position.z / len) * maxR;
      }
      for (const p of pillars) {
        const pdx = s.position.x - p.x;
        const pdz = s.position.z - p.z;
        const minD = p.radius + s.radius;
        const dSq = pdx * pdx + pdz * pdz;
        if (dSq < minD * minD && dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          s.position.x = p.x + (pdx / d) * minD;
          s.position.z = p.z + (pdz / d) * minD;
        }
      }

      s.group.position.set(s.position.x, 0, s.position.z);
      s.core.rotation.y += dt * 2.2;
      s.core.position.y = 1.75 + Math.sin(this.animTime * 3.2 + s.phase) * 0.2;
      s.halo.rotation.x += dt * 1.9;
      s.halo.rotation.y += dt * 1.3;

      // Ranged sentinel orb attack with pulsing telegraph scale
      if (s.telegraphTimer > 0) {
        s.telegraphTimer -= dt;
        s.coreMat.emissiveIntensity = 3.4;
        const pulse = 1.22 + Math.sin(this.animTime * 28) * 0.22;
        s.core.scale.setScalar(pulse);
        if (s.telegraphTimer <= 0) {
          s.coreMat.emissiveIntensity = 1.85;
          s.core.scale.setScalar(1.0);
          this._spawnEnemyOrb(
            new THREE.Vector3(s.position.x, 1.65, s.position.z),
            s.telegraphDir,
            Math.round((this.levelData.sentinelDamage || 13) * dmgMult),
            s
          );
          s.attackCooldown = Math.max(1.8, 3.0 + Math.random() * 1.2);
        }
      } else {
        s.core.scale.setScalar(1.0);
        s.attackCooldown -= dt * spdScale;
        if (s.attackCooldown <= 0 && dist < 24 && player.alive) {
          s.telegraphTimer = Math.max(0.45, 0.72 + teleBonus);
          s.telegraphDir.set(dx / dist, 0, dz / dist);
        }
      }

      if (s.hitFlash > 0) {
        s.hitFlash = Math.max(0, s.hitFlash - dt);
        s.shellMat.emissive.setHex(0xff8c42);
        s.shellMat.emissiveIntensity = 0.9;
      } else {
        s.shellMat.emissive.setHex(this.biomeData ? this.biomeData.accentLightColor : 0xb784ff);
        s.shellMat.emissiveIntensity = 0.35;
      }
    }

    // Update Sentinel Enemy Orbs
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
        const r = player.radius + 0.42;
        if (pdx * pdx + pdz * pdz <= r * r) {
          remove = true;
          if (callbacks.onHitPlayer) {
            callbacks.onHitPlayer(orb.damage, orb.owner);
          }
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

    // Animate & Collect Lore Tablet
    if (this.loreTablet && !this.loreTablet.collected) {
      this.loreTablet.tablet.rotation.y += dt * 1.3;
      this.loreTablet.tablet.position.y = 1.25 + Math.sin(this.animTime * 2.5) * 0.14;
      const dist = Math.hypot(
        player.position.x - this.loreTablet.position.x,
        player.position.z - this.loreTablet.position.z
      );
      if (dist <= 2.2) {
        this.loreTablet.collected = true;
        this.loreTablet.group.visible = false;
        if (callbacks.onCollectLore) {
          callbacks.onCollectLore(this.loreTablet.id, 30);
        }
      }
    }

    // Animate Portal & Detect Entry
    if (this.portal) {
      this.portal.frame.rotation.z += dt * (this.portalUnlocked ? 1.1 : 0.2);
      if (this.portalUnlocked && !this.portalTriggered) {
        this.portal.coreMat.opacity = 0.56 + Math.sin(this.animTime * 4) * 0.16;
        const dist = Math.hypot(
          player.position.x - this.portal.position.x,
          player.position.z - this.portal.position.z
        );
        if (dist <= 2.65) {
          this.portalTriggered = true;
          if (callbacks.onEnterPortal) callbacks.onEnterPortal();
        }
      }
    }
  }

  _spawnEnemyOrb(origin, dir, damage, owner) {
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
      speed: 14.5,
      traveled: 0,
      damage,
      owner
    });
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
    this.anchors = [];
    this.sentinels = [];
    this.enemyOrbs = [];
    this.loreTablet = null;
    this.portal = null;
    this.portalUnlocked = false;
    this.portalTriggered = false;
  }
}
