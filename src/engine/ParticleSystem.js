import * as THREE from 'three';
import { createSoftParticleTexture } from './ProceduralAssets.js';

export class ParticleSystem {
  constructor(scene, presetConfig) {
    this.scene = scene;
    this.maxPool = 700;
    this.activeLimit = presetConfig.particlesMax;
    this.scaleFactor = presetConfig.particleScale;

    this.positions = new Float32Array(this.maxPool * 3);
    this.colors = new Float32Array(this.maxPool * 3);
    this.velocities = new Float32Array(this.maxPool * 3);
    this.lives = new Float32Array(this.maxPool);
    this.maxLives = new Float32Array(this.maxPool);
    this.gravities = new Float32Array(this.maxPool);
    this.baseColors = new Float32Array(this.maxPool * 3);
    this.cursor = 0;

    for (let i = 0; i < this.maxPool; i++) {
      this.positions[i * 3 + 1] = -999;
      this.lives[i] = 0;
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    this.material = new THREE.PointsMaterial({
      size: 0.62,
      map: createSoftParticleTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.scene.add(this.points);

    this._tmpColor = new THREE.Color();
  }

  applyPreset(presetConfig) {
    this.activeLimit = Math.min(this.maxPool, presetConfig.particlesMax);
    this.scaleFactor = presetConfig.particleScale;
    for (let i = this.activeLimit; i < this.maxPool; i++) {
      this.lives[i] = 0;
      this.positions[i * 3 + 1] = -999;
    }
    this.geometry.attributes.position.needsUpdate = true;
  }

  spawnOne(pos, vel, colorHex, life = 0.5, gravity = 0) {
    const idx = this.cursor % this.activeLimit;
    this.cursor = (this.cursor + 1) % this.activeLimit;

    const i3 = idx * 3;
    this.positions[i3] = pos.x;
    this.positions[i3 + 1] = pos.y;
    this.positions[i3 + 2] = pos.z;

    this.velocities[i3] = vel.x;
    this.velocities[i3 + 1] = vel.y;
    this.velocities[i3 + 2] = vel.z;

    this._tmpColor.setHex(colorHex);
    this.baseColors[i3] = this._tmpColor.r;
    this.baseColors[i3 + 1] = this._tmpColor.g;
    this.baseColors[i3 + 2] = this._tmpColor.b;

    this.colors[i3] = this._tmpColor.r;
    this.colors[i3 + 1] = this._tmpColor.g;
    this.colors[i3 + 2] = this._tmpColor.b;

    this.lives[idx] = life;
    this.maxLives[idx] = Math.max(0.05, life);
    this.gravities[idx] = gravity;
  }

  spawnBurst(origin, {
    count = 16,
    color = 0xff8a3d,
    secondaryColor = null,
    speed = 5.5,
    upward = 2.5,
    life = 0.55,
    spread = 0.3,
    gravity = -6.0
  } = {}) {
    const scaledCount = Math.max(2, Math.round(count * this.scaleFactor));
    const pos = new THREE.Vector3();
    const vel = new THREE.Vector3();

    for (let i = 0; i < scaledCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = speed * (0.45 + Math.random() * 0.75);

      pos.set(
        origin.x + (Math.random() - 0.5) * spread,
        origin.y + (Math.random() - 0.5) * spread,
        origin.z + (Math.random() - 0.5) * spread
      );
      vel.set(
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.abs(Math.cos(phi)) * spd * 0.7 + upward,
        Math.sin(phi) * Math.sin(theta) * spd
      );
      const hex = secondaryColor && Math.random() > 0.5 ? secondaryColor : color;
      this.spawnOne(pos, vel, hex, life * (0.7 + Math.random() * 0.5), gravity);
    }
  }

  spawnTrail(origin, color = 0xffc857, life = 0.28) {
    if (Math.random() > Math.max(0.35, this.scaleFactor)) return;
    const vel = {
      x: (Math.random() - 0.5) * 1.1,
      y: 0.4 + Math.random() * 0.9,
      z: (Math.random() - 0.5) * 1.1
    };
    this.spawnOne(origin, vel, color, life, -0.5);
  }

  spawnAmbientMote(arenaRadius, color = 0xb8ff8c) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random()) * arenaRadius * 0.95;
    const pos = {
      x: Math.cos(angle) * radius,
      y: 0.8 + Math.random() * 6.5,
      z: Math.sin(angle) * radius
    };
    const vel = {
      x: (Math.random() - 0.5) * 0.45,
      y: 0.15 + Math.random() * 0.35,
      z: (Math.random() - 0.5) * 0.45
    };
    this.spawnOne(pos, vel, color, 2.4 + Math.random() * 1.6, 0);
  }

  update(dt) {
    for (let i = 0; i < this.activeLimit; i++) {
      if (this.lives[i] <= 0) continue;

      this.lives[i] -= dt;
      const i3 = i * 3;
      if (this.lives[i] <= 0) {
        this.positions[i3 + 1] = -999;
        continue;
      }

      this.velocities[i3 + 1] += this.gravities[i] * dt;
      this.positions[i3] += this.velocities[i3] * dt;
      this.positions[i3 + 1] += this.velocities[i3 + 1] * dt;
      this.positions[i3 + 2] += this.velocities[i3 + 2] * dt;

      const fade = Math.max(0, this.lives[i] / this.maxLives[i]);
      this.colors[i3] = this.baseColors[i3] * fade;
      this.colors[i3 + 1] = this.baseColors[i3 + 1] * fade;
      this.colors[i3 + 2] = this.baseColors[i3 + 2] * fade;
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
  }

  clear() {
    for (let i = 0; i < this.maxPool; i++) {
      this.lives[i] = 0;
      this.positions[i * 3 + 1] = -999;
    }
    this.geometry.attributes.position.needsUpdate = true;
  }
}
