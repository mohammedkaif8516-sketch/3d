import * as THREE from 'three';
import { INGREDIENTS, INGREDIENT_ORDER } from '../data/potions.js';
import {
  createGroundTexture,
  createIngredientMesh,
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
    this.rimLight = null;
    this.currentPresetId = 'medium';
    this.lightningTimer = 5.0;
    this.lightningFlash = 0;

    this.runeDisc = null;
    this.floatingCaps = [];
    this.pillars = [];
    this.ingredientNodes = [];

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
    this._buildIngredients(levelData, biomeData);
    this._buildVegetation(levelData, biomeData, presetConfig);
  }

  _buildIngredients(levelData, biomeData) {
    this.ingredientNodes = [];
    const r = (levelData.arenaRadius || 27) * 0.78;
    const spawns = (biomeData && Array.isArray(biomeData.herbs) && biomeData.herbs.length > 0)
      ? biomeData.herbs
      : ['sunleaf', 'dew_moss', 'frost_crystal', 'cinder_ash', 'abyss_pearl', 'storm_feather'];
    spawns.forEach((ingId, idx) => {
      const data = INGREDIENTS[ingId] || INGREDIENTS[INGREDIENT_ORDER[0]];
      const angle = (idx / spawns.length) * Math.PI * 2 + 0.35;
      const dist = r * (0.72 + (idx % 2) * 0.18);
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      const { group, orb } = createIngredientMesh(data);
      group.position.set(x, 0, z);
      this.root.add(group);
      this.ingredientNodes.push({
        id: ingId,
        data,
        x,
        z,
        group,
        orb,
        collected: false,
        respawnTimer: 0,
        phase: idx * 0.9
      });
    });
  }

  collectNearbyIngredients(playerPos, pickupRadius = 2.0, respawnSec = 26) {
    const picked = [];
    const rSq = pickupRadius * pickupRadius;
    for (const node of this.ingredientNodes) {
      if (node.collected) continue;
      const dx = playerPos.x - node.x;
      const dz = playerPos.z - node.z;
      if (dx * dx + dz * dz <= rSq) {
        node.collected = true;
        node.respawnTimer = respawnSec;
        node.group.visible = false;
        picked.push(node);
      }
    }
    return picked;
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

    const sunPositions = {
      enchanted_forest: [22, 34, 18],
      glacier: [-26, 30, 22],
      volcano: [16, 26, -22],
      sunken_ruins: [8, 38, 16],
      storm_peaks: [-20, 32, -16],
      void_citadel: [0, 36, -24]
    };
    const [sx, sy, sz] = sunPositions[biomeData.id] || [22, 34, 18];

    this.sunLight = new THREE.DirectionalLight(biomeData.sunColor, biomeData.sunIntensity);
    this.sunLight.position.set(sx, sy, sz);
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

    this.accentLight = new THREE.PointLight(biomeData.accentLightColor, 2.2, 44, 1.5);
    this.accentLight.position.set(0, biomeData.id === 'volcano' ? 3.5 : 6.5, -2);
    this.root.add(this.accentLight);

    // Secondary biome rim light (disabled on Low preset for performance)
    this.rimLight = new THREE.DirectionalLight(biomeData.accentLightColor, 0.55);
    this.rimLight.position.set(-sx * 0.8, 14, -sz * 0.8);
    this.rimLight.visible = presetConfig.id !== 'low';
    this.root.add(this.rimLight);

    this.currentPresetId = presetConfig.id || 'medium';
    this.lightningTimer = 4.5 + Math.random() * 4.0;
    this.lightningFlash = 0;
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
    const runeCol = biomeData.runeColor || biomeData.accentLightColor || 0xb774ff;
    const runeTex = createRuneDiscTexture(runeCol);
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
      const { group, cap } = createRunePillar(def.height, def.radius, biomeData.runeColor || biomeData.accentLightColor || 0xb774ff);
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

    let trunkGeo;
    let trunkMat;
    let canopyLowerGeo;
    let canopyUpperGeo;
    let canopyMat;
    let bushGeo;
    let bushMat;

    if (biomeData.id === 'glacier') {
      trunkGeo = new THREE.ConeGeometry(1.3, 6.8, 5);
      trunkGeo.translate(0, 3.4, 0);
      trunkMat = new THREE.MeshStandardMaterial({ color: 0x99d9f5, emissive: 0x2c6f91, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.15 });
      canopyLowerGeo = new THREE.ConeGeometry(0.85, 4.6, 5);
      canopyLowerGeo.translate(0.7, 2.3, 0.3);
      canopyUpperGeo = new THREE.OctahedronGeometry(0.95, 0);
      canopyUpperGeo.translate(0, 6.9, 0);
      canopyMat = new THREE.MeshStandardMaterial({ color: 0xdff7ff, emissive: 0x52d1ff, emissiveIntensity: 0.45, roughness: 0.18 });
      bushGeo = new THREE.DodecahedronGeometry(1.05, 0);
      bushGeo.translate(0, 0.45, 0);
      bushMat = new THREE.MeshStandardMaterial({ color: 0xcbe8f5, roughness: 0.72 });
    } else if (biomeData.id === 'volcano') {
      trunkGeo = new THREE.ConeGeometry(1.65, 7.2, 6);
      trunkGeo.translate(0, 3.6, 0);
      trunkMat = new THREE.MeshStandardMaterial({ color: 0x241d1f, roughness: 0.92 });
      canopyLowerGeo = new THREE.ConeGeometry(1.05, 4.8, 5);
      canopyLowerGeo.translate(-0.7, 2.4, 0.4);
      canopyUpperGeo = new THREE.OctahedronGeometry(0.7, 0);
      canopyUpperGeo.translate(0, 6.8, 0);
      canopyMat = new THREE.MeshStandardMaterial({ color: 0x3b2220, emissive: 0xff4d1a, emissiveIntensity: 0.9, roughness: 0.5 });
      bushGeo = new THREE.CylinderGeometry(0.55, 1.05, 1.2, 6);
      bushGeo.translate(0, 0.6, 0);
      bushMat = new THREE.MeshStandardMaterial({ color: 0x2c1b1a, emissive: 0xff5a1f, emissiveIntensity: 0.75, roughness: 0.75 });
    } else if (biomeData.id === 'sunken_ruins') {
      trunkGeo = new THREE.CylinderGeometry(0.65, 0.82, 6.2, 8);
      trunkGeo.translate(0, 3.1, 0);
      trunkMat = new THREE.MeshStandardMaterial({ color: 0x355c61, roughness: 0.84 });
      canopyLowerGeo = new THREE.BoxGeometry(2.1, 0.65, 1.6);
      canopyLowerGeo.translate(0, 6.3, 0);
      canopyUpperGeo = new THREE.OctahedronGeometry(0.75, 0);
      canopyUpperGeo.translate(0, 7.2, 0);
      canopyMat = new THREE.MeshStandardMaterial({ color: 0x4fd1c5, emissive: 0x249e96, emissiveIntensity: 0.65, roughness: 0.35 });
      bushGeo = new THREE.DodecahedronGeometry(0.95, 0);
      bushGeo.translate(0, 0.6, 0);
      bushMat = new THREE.MeshStandardMaterial({ color: 0x2c7873, emissive: 0x164a4c, emissiveIntensity: 0.4, roughness: 0.75 });
    } else if (biomeData.id === 'storm_peaks') {
      trunkGeo = new THREE.CylinderGeometry(0.35, 0.95, 7.6, 5);
      trunkGeo.translate(0, 3.8, 0);
      trunkMat = new THREE.MeshStandardMaterial({ color: 0x2c2f42, roughness: 0.85, metalness: 0.2 });
      canopyLowerGeo = new THREE.TorusGeometry(0.9, 0.12, 5, 12);
      canopyLowerGeo.rotateX(Math.PI * 0.5);
      canopyLowerGeo.translate(0, 6.2, 0);
      canopyUpperGeo = new THREE.OctahedronGeometry(0.85, 0);
      canopyUpperGeo.translate(0, 8.2, 0);
      canopyMat = new THREE.MeshStandardMaterial({ color: 0xe6d6ff, emissive: 0x9d73ff, emissiveIntensity: 1.1, roughness: 0.25 });
      bushGeo = new THREE.ConeGeometry(0.9, 1.9, 5);
      bushGeo.translate(0, 0.95, 0);
      bushMat = new THREE.MeshStandardMaterial({ color: 0x41465e, roughness: 0.88 });
    } else if (biomeData.id === 'void_citadel') {
      trunkGeo = new THREE.BoxGeometry(1.1, 5.4, 1.1);
      trunkGeo.translate(0, 4.6, 0);
      trunkMat = new THREE.MeshStandardMaterial({ color: 0x1c1429, emissive: 0x3b1a59, emissiveIntensity: 0.45, roughness: 0.5, metalness: 0.35 });
      canopyLowerGeo = new THREE.OctahedronGeometry(1.15, 0);
      canopyLowerGeo.translate(0, 8.4, 0);
      canopyUpperGeo = new THREE.TorusGeometry(1.35, 0.1, 5, 14);
      canopyUpperGeo.rotateX(Math.PI * 0.35);
      canopyUpperGeo.translate(0, 6.0, 0);
      canopyMat = new THREE.MeshStandardMaterial({ color: 0xf0c4ff, emissive: 0xe056ff, emissiveIntensity: 1.2, roughness: 0.2 });
      bushGeo = new THREE.OctahedronGeometry(0.75, 0);
      bushGeo.translate(0, 1.2, 0);
      bushMat = new THREE.MeshStandardMaterial({ color: 0x4f2a75, emissive: 0x8b3fd9, emissiveIntensity: 0.7, roughness: 0.4 });
    } else {
      trunkGeo = new THREE.CylinderGeometry(0.32, 0.55, 4.2, 6);
      trunkGeo.translate(0, 2.1, 0);
      trunkMat = new THREE.MeshStandardMaterial({
        color: biomeData.trunkColor || 0x3d2c24,
        roughness: 0.92
      });
      canopyLowerGeo = new THREE.ConeGeometry(2.35, 5.2, 7);
      canopyLowerGeo.translate(0, 5.2, 0);
      canopyUpperGeo = new THREE.ConeGeometry(1.75, 4.2, 7);
      canopyUpperGeo.translate(0, 7.6, 0);
      canopyMat = new THREE.MeshStandardMaterial({
        color: biomeData.treeColor || 0x274d36,
        roughness: 0.86
      });
      bushGeo = new THREE.DodecahedronGeometry(0.85, 0);
      bushGeo.translate(0, 0.55, 0);
      bushMat = new THREE.MeshStandardMaterial({
        color: biomeData.groundAccent || 0x35573c,
        roughness: 0.9
      });
    }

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
    this.currentPresetId = presetConfig.id || 'medium';
    if (this.rimLight) {
      this.rimLight.visible = this.currentPresetId !== 'low';
    }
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
    let lightningTriggered = false;
    const biomeId = this.currentBiome ? this.currentBiome.id : 'enchanted_forest';

    if (this.runeDisc) {
      this.runeDisc.rotation.z = elapsed * (biomeId === 'void_citadel' ? 0.14 : 0.08);
    }
    if (this.accentLight) {
      if (biomeId === 'volcano') {
        this.accentLight.intensity = 2.6 + Math.sin(elapsed * 4.2) * 0.6 + Math.sin(elapsed * 7.5) * 0.25;
      } else if (biomeId === 'sunken_ruins') {
        this.accentLight.intensity = 2.1 + Math.sin(elapsed * 1.7) * 0.45;
      } else if (biomeId === 'void_citadel') {
        this.accentLight.intensity = 2.35 + Math.sin(elapsed * 3.1) * 0.5;
      } else {
        this.accentLight.intensity = 2.0 + Math.sin(elapsed * 2.1) * 0.35;
      }
    }

    // Gentle periodic storm lightning pulse in Tempest Crags (Medium/High only)
    if (biomeId === 'storm_peaks' && this.sunLight && this.currentPresetId !== 'low') {
      const baseSun = this.currentBiome ? this.currentBiome.sunIntensity : 1.45;
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 6.5 + Math.random() * 6.5;
        this.lightningFlash = 0.24;
        lightningTriggered = true;
      }
      if (this.lightningFlash > 0) {
        this.lightningFlash = Math.max(0, this.lightningFlash - dt);
        const pulse = this.lightningFlash / 0.24;
        this.sunLight.intensity = baseSun + pulse * 1.15;
      } else {
        this.sunLight.intensity = baseSun;
      }
    }
    for (const item of this.floatingCaps) {
      item.mesh.position.y = item.baseY + Math.sin(elapsed * 2.2 + item.phase) * 0.22;
      item.mesh.rotation.y += dt * 0.9;
    }
    for (const node of this.ingredientNodes) {
      if (node.collected) {
        node.respawnTimer -= dt;
        if (node.respawnTimer <= 0) {
          node.collected = false;
          node.group.visible = true;
        }
      } else {
        node.orb.position.y = 0.72 + Math.sin(elapsed * 2.8 + node.phase) * 0.16;
        node.orb.rotation.y += dt * 1.8;
      }
    }
    return { lightningTriggered };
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
    this.ingredientNodes = [];
    this.treeTrunkInstanced = null;
    this.treeCanopyLowerInstanced = null;
    this.treeCanopyUpperInstanced = null;
    this.bushInstanced = null;
    this.rimLight = null;
  }
}
