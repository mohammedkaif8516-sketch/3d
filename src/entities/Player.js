import * as THREE from 'three';
import { WANDS } from '../data/wands.js';
import { SPELLS } from '../data/spells.js';
import { createMageMesh, createShieldMesh, createWandMesh } from '../engine/ProceduralAssets.js';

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
    this.baseDodgeCooldownDuration = 1.1;
    this.dodgeCooldownDuration = 1.1;
    this.playerDamageMult = 1.0;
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

    this.shieldHp = 0;
    this.maxShieldHp = 0;
    this.shieldTimer = 0;
    this.reflectTimer = 0;
    this.reflectDamage = 0;
    this.speedBuffMult = 1.0;
    this.damageBuffMult = 1.0;
    this.hazardSlowMult = 1.0;
    this.onIce = false;
    this.iceVelX = 0;
    this.iceVelZ = 0;
    this.extPushX = 0;
    this.extPushZ = 0;
    this.groundOffsetY = 0;
    this.runeMods = null;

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

    this.shieldMesh = createShieldMesh(0xffe082);
    this.mesh.add(this.shieldMesh);
  }

  equipWand(wandId, level = 1, runeMods = null) {
    this.wandId = wandId;
    this.wandLevel = level;
    this.wandData = WANDS[wandId] || WANDS.embertwig;
    if (runeMods) this.runeMods = runeMods;

    while (this.rig.wandMount.children.length > 0) {
      const c = this.rig.wandMount.children[0];
      this.rig.wandMount.remove(c);
      c.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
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
    this.applyDifficulty(difficultyConfig);
    this.dodgeTimer = 0;
    this.dodgeCooldown = 0;
    this.invulnTimer = 0;
    this.primaryCooldown = 0;
    this.specialCooldown = 0;
    this.castAnimTimer = 0;
    this.hitFlashTimer = 0;
    this.shieldHp = 0;
    this.maxShieldHp = 0;
    this.shieldTimer = 0;
    this.reflectTimer = 0;
    this.speedBuffMult = 1.0;
    this.damageBuffMult = 1.0;
    this.hazardSlowMult = 1.0;
    this.onIce = false;
    this.iceVelX = 0;
    this.iceVelZ = 0;
    this.extPushX = 0;
    this.extPushZ = 0;
    this.groundOffsetY = 0;
    if (this.shieldMesh) this.shieldMesh.visible = false;
    this.alive = true;

    this.position.set(spawnPos.x, 0, spawnPos.z);
    this.facingYaw = 0;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.set(0, 0, 0);
    this.mesh.visible = true;
  }

  applyDifficulty(difficultyConfig) {
    this.manaRegenRate = 11.5 * (difficultyConfig ? difficultyConfig.manaRegenMult : 1.0);
    this.dodgeCooldownDuration =
      this.baseDodgeCooldownDuration *
      (difficultyConfig && difficultyConfig.dodgeCooldownMult ? difficultyConfig.dodgeCooldownMult : 1.0);
    this.playerDamageMult =
      difficultyConfig && difficultyConfig.playerDamageMult ? difficultyConfig.playerDamageMult : 1.0;
  }

  setDynamicLightEnabled(enabled) {
    if (this.wandLight) {
      this.wandLight.visible = Boolean(enabled);
    }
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

  getSpellManaCost(spell) {
    if (!spell) return 0;
    const upg = this.getUpgradeStats();
    const rm = this.runeMods;
    const manaDisc = Math.min(0.55, (upg.manaDiscount || 0) + (rm ? rm.manaDiscount : 0));
    return Math.max(1, Math.round(spell.manaCost * (1 - manaDisc)));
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
    const rm = this.runeMods;
    const cost = this.getSpellManaCost(spell);
    if (this.mana < cost) return { insufficientMana: true };

    const cdMult = rm ? rm.cooldownMult : 1.0;
    this.mana -= cost;
    if (isSpecial) {
      this.specialCooldown = spell.cooldown * cdMult;
      if (rm && rm.healOnSpecial > 0) this.heal(rm.healOnSpecial);
    } else {
      this.primaryCooldown = spell.cooldown * cdMult;
    }
    this.castAnimTimer = isSpecial ? 0.34 : 0.18;

    const critChance = (spell.critChance || 0) + (rm ? rm.critChance : 0);
    const critDamageMult = rm ? rm.critDamageMult : 1.5;
    const isCrit = critChance > 0 && Math.random() < critChance;
    const critMult = isCrit ? critDamageMult : 1.0;
    const runeDmg = (rm ? rm.damageMult : 1.0) * (!isSpecial && rm ? rm.primaryDamageMult : 1.0);
    const baseDamageMult =
      (this.wandData.baseDamageMult || 1.0) *
      (upg.damageMult || 1.0) *
      runeDmg *
      this.damageBuffMult *
      this.playerDamageMult;

    return {
      spell,
      isCrit,
      critChance,
      critDamageMult,
      runeMods: rm,
      baseDamageMult,
      damageMult: baseDamageMult * critMult
    };
  }

  heal(amount) {
    if (!this.alive || amount <= 0) return;
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  grantShield(amount, duration = 12, reflect = false, reflectDamage = 45) {
    this.shieldHp = Math.min(90, this.shieldHp + amount);
    this.maxShieldHp = Math.max(this.maxShieldHp, this.shieldHp);
    this.shieldTimer = Math.max(this.shieldTimer, duration);
    if (reflect) {
      this.reflectTimer = Math.max(this.reflectTimer, duration);
      this.reflectDamage = reflectDamage;
    }
    if (this.shieldMesh) {
      this.shieldMesh.visible = true;
      this.shieldMesh.material.color.setHex(reflect ? 0xffe082 : 0x7ae2ff);
      this.shieldMesh.material.emissive.setHex(reflect ? 0xffe082 : 0x7ae2ff);
    }
  }

  takeDamage(amount) {
    if (!this.alive || this.invulnTimer > 0) return { hit: false, reflected: false, reflectDamage: 0 };
    const reflected = this.reflectTimer > 0;
    const refDmg = this.reflectDamage;

    let remaining = amount;
    if (this.shieldHp > 0) {
      const absorbed = Math.min(this.shieldHp, remaining);
      this.shieldHp -= absorbed;
      remaining -= absorbed;
      if (this.shieldHp <= 0 && this.shieldMesh) {
        this.shieldMesh.visible = false;
        this.reflectTimer = 0;
      }
    }

    this.invulnTimer = 0.55;
    if (remaining > 0) {
      this.hp = Math.max(0, this.hp - remaining);
      this.hitFlashTimer = 0.25;
      if (this.hp <= 0) this.alive = false;
      return { hit: true, reflected, reflectDamage: refDmg, hpDamaged: true };
    }
    return { hit: true, reflected, reflectDamage: refDmg, hpDamaged: false };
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

    if (this.shieldTimer > 0) {
      this.shieldTimer = Math.max(0, this.shieldTimer - dt);
      if (this.shieldTimer <= 0) {
        this.shieldHp = 0;
        this.reflectTimer = 0;
      }
    }
    if (this.reflectTimer > 0) {
      this.reflectTimer = Math.max(0, this.reflectTimer - dt);
    }
    if (this.shieldMesh) {
      this.shieldMesh.visible = this.shieldHp > 0;
      if (this.shieldMesh.visible) {
        this.shieldMesh.rotation.y += dt * 1.4;
      }
    }

    // Horizontal movement or dodge roll (supports sliding ice, poison slow & raised islands)
    const effSpeed = this.moveSpeed * this.speedBuffMult * this.hazardSlowMult;
    if (this.dodgeTimer > 0) {
      this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
      const t = 1 - this.dodgeTimer / this.dodgeDuration;
      this.position.addScaledVector(this.dodgeDir, this.dodgeSpeed * dt);
      this.iceVelX = this.dodgeDir.x * effSpeed * 0.55;
      this.iceVelZ = this.dodgeDir.z * effSpeed * 0.55;
      this.facingYaw = Math.atan2(-this.dodgeDir.x, -this.dodgeDir.z);
      this.mesh.rotation.x = Math.sin(t * Math.PI) * 0.95;
      this.mesh.position.y = this.groundOffsetY + Math.sin(t * Math.PI) * 0.55;
    } else {
      this.mesh.rotation.x = THREE.MathUtils.lerp(this.mesh.rotation.x, 0, 1 - Math.exp(-14 * dt));
      this.mesh.position.y = this.groundOffsetY;

      const moving = moveVec.lengthSq() > 0.002;
      if (this.onIce) {
        const targetVx = moving ? moveVec.x * effSpeed * 1.12 : 0;
        const targetVz = moving ? moveVec.z * effSpeed * 1.12 : 0;
        const grip = moving ? 2.5 : 1.05;
        const alpha = 1 - Math.exp(-grip * dt);
        this.iceVelX += (targetVx - this.iceVelX) * alpha;
        this.iceVelZ += (targetVz - this.iceVelZ) * alpha;
        this.position.x += this.iceVelX * dt;
        this.position.z += this.iceVelZ * dt;
        if (moving) {
          this.walkCycle += dt * 9;
          this.mesh.position.y = this.groundOffsetY + Math.abs(Math.sin(this.walkCycle)) * 0.06;
        }
      } else if (moving) {
        this.iceVelX = moveVec.x * effSpeed;
        this.iceVelZ = moveVec.z * effSpeed;
        this.position.addScaledVector(moveVec, effSpeed * dt);
        this.walkCycle += dt * 11;
        this.mesh.position.y = this.groundOffsetY + Math.abs(Math.sin(this.walkCycle)) * 0.1;
      } else {
        this.iceVelX = 0;
        this.iceVelZ = 0;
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

    // External realm hazard push (e.g., Drowned Sanctum Tidal Flood)
    if (this.extPushX !== 0 || this.extPushZ !== 0) {
      this.position.x += this.extPushX * dt;
      this.position.z += this.extPushZ * dt;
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
