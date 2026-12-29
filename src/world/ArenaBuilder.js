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
    this._buildIngredients(levelData);
    this._buildVegetation(levelData, biomeData, presetConfig);
  }

  _buildIngredients(levelData) {
    this.ingredientNodes = [];
    const r = (levelData.arenaRadius || 27) * 0.78;
    // Place 8 glowing harvestable alchemy ingredients around the clearing
    const spawns = [
      'sunleaf', 'dew_moss', 'frost_crystal', 'cinder_ash',
      'abyss_pearl', 'storm_feather', 'sunleaf', 'dew_moss'
    ];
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

  collectNearbyIngredients(playerPos, pickupRadius = 2.0) {
    const picked = [];
    const rSq = pickupRadius * pickupRadius;
    for (const node of this.ingredientNodes) {
      if (node.collected) continue;
      const dx = playerPos.x - node.x;
      const dz = playerPos.z - node.z;
      if (dx * dx + dz * dz <= rSq) {
        node.collected = true;
        node.respawnTimer = 26;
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
  }
}
