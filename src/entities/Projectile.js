import * as THREE from 'three';

export class Projectile {
  constructor(scene, spellData, origin, direction, damageMult = 1.0, extra = null) {
    this.scene = scene;
    this.spell = spellData;
    this.extra = extra || {};
    this.damage = spellData.damage * damageMult;
    this.speed = spellData.speed * (this.extra.speedMult || 1.0);
    this.radius = spellData.radius;
    this.maxDist = spellData.range;
    this.aoeRadius = (spellData.aoeRadius || 0) * (this.extra.aoeMult || 1.0);
    this.homingStrength = this.extra.homingStrength || 0;
    this.isCrit = Boolean(this.extra.isCrit);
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

    // Tapered directional spell ribbon tail
    const tailLen = spellData.aoeRadius > 0 ? this.radius * 4.4 : this.radius * 3.8;
    const tailGeo = new THREE.ConeGeometry(this.radius * 0.78, tailLen, 7, 1, true);
    tailGeo.translate(0, tailLen * 0.5, 0);
    const tailMat = new THREE.MeshBasicMaterial({
      color: spellData.trailColor || spellData.color,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    this.tail = new THREE.Mesh(tailGeo, tailMat);
    this._upAxis = new THREE.Vector3(0, 1, 0);
    this._backDir = new THREE.Vector3();
    this._orientTail();
    this.group.add(this.tail);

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

  _orientTail() {
    if (!this.tail) return;
    this._backDir.copy(this.direction).negate();
    this.tail.quaternion.setFromUnitVectors(this._upAxis, this._backDir);
  }

  update(dt, particles, targetPos = null) {
    if (!this.alive) return;

    if (this.homingStrength > 0 && targetPos) {
      const desired = targetPos.clone().sub(this.position).normalize();
      this.direction.lerp(desired, Math.min(1, this.homingStrength * dt)).normalize();
      this._orientTail();
    }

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
