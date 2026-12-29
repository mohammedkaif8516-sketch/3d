import * as THREE from 'three';
import {
  createVineCageMesh,
  createWarningCone,
  createWarningCross,
  createWarningDonut,
  createWarningFan,
  createWarningLine,
  createWarningRing
} from '../engine/ProceduralAssets.js';

const WARD_PROFILES = {
  fire: { wardName: 'Ember Ward', resists: 'fire', weak: 'frost', color: 0xff6b2b, hex: '#ff6b2b' },
  frost: { wardName: 'Glacial Ward', resists: 'frost', weak: 'fire', color: 0x67d8ff, hex: '#67d8ff' },
  storm: { wardName: 'Tempest Ward', resists: 'storm', weak: 'nature', color: 0xb784ff, hex: '#b784ff' },
  nature: { wardName: 'Briar Ward', resists: 'nature', weak: 'fire', color: 0x56d67a, hex: '#56d67a' },
  shadow: { wardName: 'Umbral Ward', resists: 'shadow', weak: 'light', color: 0xe056ff, hex: '#e056ff' },
  light: { wardName: 'Radiant Ward', resists: 'light', weak: 'shadow', color: 0xffe082, hex: '#ffe082' }
};

export class Dragon {
  constructor(scene, dragonData, difficultyConfig) {
    this.scene = scene;
    this.data = dragonData;
    this.difficulty = difficultyConfig;

    this.maxHp = Math.round(this.data.maxHp * difficultyConfig.enemyHpMult);
    this.hp = this.maxHp;
    this.alive = true;

    this.position = new THREE.Vector3(0, 0, -10);
    this.facingYaw = 0; // +Z forward in local space
    this.bodyRadius = this.data.bodyRadius || 2.6;

    this.currentPhaseIndex = 0;
    this.phase = this.data.phases[0];

    this.activeWeakness = this.data.weakness;
    this.activeResistance = this.data.resistance;
    this.playerWandElements = ['fire'];
    this.shieldHp = 0;
    this.shieldMaxHp = 0;
    this.shieldElement = null;
    this.shieldWardName = '';
    this.shieldColorHex = '#67d8ff';
    this.staggerTimer = 0;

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
    this.activeOrbs = [];
    this.crossBeamAngle = 0;
    this.crossBeamCount = 4;
    this.orbFanCount = 5;

    this.burnTimer = 0;
    this.burnDps = 0;
    this.burnTickAccum = 0;
    this.slowTimer = 0;
    this.slowFactor = 1.0;
    this.freezeTimer = 0;
    this.rootTimer = 0;

    this.hitFlashTimer = 0;
    this.recoilTimer = 0;
    this.recoilStrength = 0;
    this.animTime = 0;
    this.wingPhase = 0;
    this.warningText = '';

    this.parts = {};
    this.flashMaterials = [];
    this.mesh = this._buildDragonModel(this.data);
    this.vineCage = createVineCageMesh();
    this.mesh.add(this.vineCage);
    this.shieldMesh = this._buildWardShieldMesh();
    this.mesh.add(this.shieldMesh);
    this.mesh.position.copy(this.position);
    this.scene.add(this.mesh);
  }

  _buildDragonModel(dragonData) {
    const id = dragonData.id || 'sylvaris';
    const colors = dragonData.colors;
    const root = new THREE.Group();

    const primaryMat = new THREE.MeshStandardMaterial({
      color: colors.primary,
      roughness: id === 'kryovex' ? 0.32 : id === 'thalassar' ? 0.45 : 0.65,
      metalness: id === 'kryovex' ? 0.25 : id === 'voltara' || id === 'nyxarion' ? 0.28 : 0.12
    });
    const secondaryMat = new THREE.MeshStandardMaterial({
      color: colors.secondary,
      roughness: id === 'kryovex' ? 0.38 : 0.72,
      metalness: id === 'ignis_mor' ? 0.22 : 0.12
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: colors.belly,
      roughness: 0.72
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: colors.wingMembrane,
      emissive: colors.runeGlow,
      emissiveIntensity: id === 'nyxarion' || id === 'voltara' ? 0.38 : 0.25,
      roughness: id === 'kryovex' ? 0.25 : 0.55,
      transparent: id === 'thalassar',
      opacity: id === 'thalassar' ? 0.86 : 1.0,
      side: THREE.DoubleSide
    });
    const hornMat = new THREE.MeshStandardMaterial({
      color: colors.horns,
      emissive: id === 'kryovex' ? colors.runeGlow : 0x000000,
      emissiveIntensity: id === 'kryovex' ? 0.35 : 0,
      roughness: id === 'kryovex' ? 0.2 : 0.48,
      metalness: id === 'voltara' ? 0.65 : 0.18
    });
    const runeMat = new THREE.MeshStandardMaterial({
      color: 0xf7f0ff,
      emissive: colors.runeGlow,
      emissiveIntensity: 1.9,
      roughness: 0.2
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: colors.eyes });

    this.flashMaterials = [primaryMat, secondaryMat, bellyMat];
    this.runeMat = runeMat;

    // Main hovering body pivot
    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = id === 'voltara' || id === 'nyxarion' ? 2.65 : 2.4;
    root.add(bodyPivot);
    this.parts.bodyPivot = bodyPivot;

    // Torso proportions per dragon archetype
    const torsoRadius = id === 'ignis_mor' ? 1.38 : id === 'voltara' ? 0.98 : id === 'thalassar' ? 1.04 : 1.15;
    const torsoLen = id === 'thalassar' ? 2.85 : id === 'ignis_mor' ? 2.55 : 2.3;
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(torsoRadius, torsoLen, 6, 12), primaryMat);
    torso.rotation.x = Math.PI * 0.5;
    if (id === 'ignis_mor') torso.scale.set(1.16, 1.0, 0.94);
    torso.castShadow = true;
    bodyPivot.add(torso);

    // Underbelly armour
    const belly = new THREE.Mesh(new THREE.BoxGeometry(torsoRadius * 1.28, 0.52, torsoLen + 0.3), bellyMat);
    belly.position.set(0, -torsoRadius * 0.68, 0.1);
    bodyPivot.add(belly);

    // Embedded Elder Rune shard in chest
    const chestRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), runeMat);
    chestRune.position.set(0, 0.14, torsoLen * 0.66);
    chestRune.scale.set(0.85, 1.28, 0.6);
    bodyPivot.add(chestRune);
    this.parts.chestRune = chestRune;

    // Dorsal ridge & flank anatomy per dragon
    if (id === 'kryovex') {
      // Jagged crystalline ice dorsal plates
      for (let i = 0; i < 5; i++) {
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.42 - i * 0.03, 0), hornMat);
        shard.scale.set(0.55, 2.1, 1.15);
        shard.position.set(0, 1.25, 1.05 - i * 0.65);
        shard.rotation.x = -0.28;
        bodyPivot.add(shard);
      }
    } else if (id === 'ignis_mor') {
      // Heavy magma shoulder plates & glowing volcanic rib vents
      for (const side of [-1, 1]) {
        const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), secondaryMat);
        pauldron.scale.set(0.95, 0.72, 1.1);
        pauldron.position.set(side * 1.35, 0.55, 0.9);
        bodyPivot.add(pauldron);
        for (let i = 0; i < 3; i++) {
          const vent = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.34), runeMat);
          vent.position.set(side * 1.48, 0.05, 0.65 - i * 0.72);
          bodyPivot.add(vent);
        }
      }
      for (let i = 0; i < 4; i++) {
        const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.95, 5), secondaryMat);
        ridge.position.set(0, 1.35, 0.95 - i * 0.72);
        ridge.rotation.x = -0.25;
        bodyPivot.add(ridge);
      }
    } else if (id === 'thalassar') {
      // Flowing luminous sea-coral dorsal fin crest
      for (let i = 0; i < 6; i++) {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.15 - i * 0.06, 4), runeMat);
        fin.scale.set(0.35, 1.0, 1.6);
        fin.position.set(0, 1.15, 1.3 - i * 0.58);
        fin.rotation.x = -0.52;
        bodyPivot.add(fin);
      }
    } else if (id === 'nyxarion') {
      // Floating rotating fractured Elder Rune Halo behind shoulders
      const haloGroup = new THREE.Group();
      haloGroup.position.set(0, 1.9, -0.35);
      const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.09, 6, 28), runeMat);
      haloGroup.add(outerHalo);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), runeMat);
        shard.position.set(Math.cos(a) * 2.55, Math.sin(a) * 2.55, 0);
        haloGroup.add(shard);
      }
      bodyPivot.add(haloGroup);
      this.parts.voidHalo = haloGroup;
    } else {
      // Sylvaris & Voltara dorsal spines
      for (let i = 0; i < 5; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, id === 'voltara' ? 1.15 : 0.95, 5), hornMat);
        spike.position.set(0, 1.12, 1.0 - i * 0.65);
        spike.rotation.x = id === 'voltara' ? -0.62 : -0.35;
        bodyPivot.add(spike);
      }
    }

    // Neck + Head
    const neckLen = id === 'thalassar' ? 2.5 : id === 'voltara' ? 2.15 : 1.85;
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.55, torsoLen * 0.72);
    bodyPivot.add(neckGroup);
    this.parts.neckGroup = neckGroup;

    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(id === 'ignis_mor' ? 0.68 : 0.48, id === 'ignis_mor' ? 0.88 : 0.7, neckLen, 8),
      primaryMat
    );
    neck.position.set(0, neckLen * 0.3, neckLen * 0.36);
    neck.rotation.x = id === 'thalassar' ? 0.62 : 0.72;
    neck.castShadow = true;
    neckGroup.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, neckLen * 0.62, neckLen * 0.76);
    neckGroup.add(headGroup);
    this.parts.headGroup = headGroup;

    const skullW = id === 'ignis_mor' ? 1.38 : id === 'voltara' ? 0.98 : 1.15;
    const skull = new THREE.Mesh(new THREE.BoxGeometry(skullW, 0.85, 1.55), secondaryMat);
    skull.castShadow = true;
    headGroup.add(skull);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(skullW * 0.72, 0.52, 1.25), primaryMat);
    snout.position.set(0, -0.1, 1.14);
    headGroup.add(snout);

    const jaw = new THREE.Mesh(new THREE.BoxGeometry(skullW * 0.66, 0.26, 1.15), bellyMat);
    jaw.position.set(0, -0.42, 0.92);
    headGroup.add(jaw);
    this.parts.jaw = jaw;

    // Glowing eyes
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), eyeMat);
    leftEye.position.set(-skullW * 0.4, 0.16, 0.58);
    const rightEye = leftEye.clone();
    rightEye.position.x = skullW * 0.4;
    headGroup.add(leftEye, rightEye);

    // Distinct Crown / Horn Silhouettes per Dragon
    if (id === 'sylvaris') {
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.75, 6), hornMat);
        horn.position.set(side * 0.48, 0.65, -0.45);
        horn.rotation.x = -0.82;
        horn.rotation.z = side * -0.28;
        headGroup.add(horn);

        // Antler side tine
        const tine = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.85, 5), hornMat);
        tine.position.set(side * 0.82, 0.85, -0.58);
        tine.rotation.x = -0.4;
        tine.rotation.z = side * -0.85;
        headGroup.add(tine);
      }
    } else if (id === 'kryovex') {
      // Three-prong crystalline sovereign crown
      const centerSpire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.9, 6), runeMat);
      centerSpire.position.set(0, 0.95, -0.28);
      centerSpire.rotation.x = -0.42;
      headGroup.add(centerSpire);
      for (const side of [-1, 1]) {
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.7, 6), hornMat);
        prong.position.set(side * 0.56, 0.72, -0.42);
        prong.rotation.x = -0.72;
        prong.rotation.z = side * -0.46;
        headGroup.add(prong);
      }
    } else if (id === 'ignis_mor') {
      // Heavy outward & forward-swept magma bull horns
      for (const side of [-1, 1]) {
        const baseH = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.1, 6), hornMat);
        baseH.position.set(side * 0.82, 0.48, -0.15);
        baseH.rotation.z = side * -1.15;
        headGroup.add(baseH);
        const tipH = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.2, 6), runeMat);
        tipH.position.set(side * 1.28, 0.82, 0.35);
        tipH.rotation.x = 0.85;
        tipH.rotation.z = side * -0.25;
        headGroup.add(tipH);
      }
    } else if (id === 'thalassar') {
      // Swept glowing aquatic ear-fin crests
      for (const side of [-1, 1]) {
        const finCrest = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.85, 4), wingMat);
        finCrest.scale.set(0.22, 1.0, 1.2);
        finCrest.position.set(side * 0.78, 0.32, -0.68);
        finCrest.rotation.x = -1.15;
        finCrest.rotation.z = side * -0.48;
        headGroup.add(finCrest);
      }
    } else if (id === 'voltara') {
      // Twin swept golden lightning-rod horns with conductor coils
      for (const side of [-1, 1]) {
        const rod = new THREE.Mesh(new THREE.ConeGeometry(0.14, 2.05, 6), hornMat);
        rod.position.set(side * 0.46, 0.74, -0.58);
        rod.rotation.x = -0.95;
        rod.rotation.z = side * -0.18;
        headGroup.add(rod);
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 5, 12), runeMat);
        coil.position.set(side * 0.56, 0.92, -0.82);
        coil.rotation.x = 0.65;
        headGroup.add(coil);
      }
    } else {
      // Nyxarion: Triple imperial obsidian crown horns
      const central = new THREE.Mesh(new THREE.ConeGeometry(0.22, 2.1, 6), runeMat);
      central.position.set(0, 1.05, -0.35);
      central.rotation.x = -0.5;
      headGroup.add(central);
      for (const side of [-1, 1]) {
        const outer = new THREE.Mesh(new THREE.ConeGeometry(0.2, 2.0, 6), hornMat);
        outer.position.set(side * 0.64, 0.85, -0.52);
        outer.rotation.x = -0.82;
        outer.rotation.z = side * -0.4;
        headGroup.add(outer);
      }
    }

    // Articulated Wings (distinct wing shapes per dragon)
    const buildWing = (side) => {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(side * (torsoRadius * 0.92), 0.55, 0.4);

      const spanMult = id === 'voltara' || id === 'nyxarion' ? 1.18 : id === 'ignis_mor' ? 1.08 : 1.0;
      const armBone = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 3.2 * spanMult, 6), secondaryMat);
      armBone.rotation.z = side * -Math.PI * 0.42;
      armBone.position.set(side * 1.45 * spanMult, 0.35, -0.15);
      wingPivot.add(armBone);

      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      if (id === 'kryovex') {
        // Angular crystalline diamond wing
        shape.lineTo(side * 3.4, 1.0);
        shape.lineTo(side * 5.6, 0.1);
        shape.lineTo(side * 3.8, -2.1);
        shape.lineTo(side * 1.5, -2.4);
        shape.lineTo(0, -1.5);
      } else if (id === 'thalassar') {
        // Sweeping manta sea-fin wing
        shape.lineTo(side * 2.8, 0.55);
        shape.lineTo(side * 5.1, -0.7);
        shape.lineTo(side * 4.2, -2.45);
        shape.lineTo(side * 2.0, -2.7);
        shape.lineTo(0, -1.9);
      } else if (id === 'voltara') {
        // Razor-swept high-speed storm wing
        shape.lineTo(side * 3.8, 1.15);
        shape.lineTo(side * 6.3, 0.2);
        shape.lineTo(side * 4.0, -1.55);
        shape.lineTo(side * 2.3, -1.1);
        shape.lineTo(side * 1.2, -1.85);
        shape.lineTo(0, -1.35);
      } else if (id === 'nyxarion') {
        // Broad imperial tattered void wing
        shape.lineTo(side * 3.6, 1.05);
        shape.lineTo(side * 6.2, -0.15);
        shape.lineTo(side * 4.8, -2.65);
        shape.lineTo(side * 3.2, -1.85);
        shape.lineTo(side * 1.8, -2.75);
        shape.lineTo(0, -1.8);
      } else {
        shape.lineTo(side * 3.1 * spanMult, 0.75);
        shape.lineTo(side * 5.2 * spanMult, -0.35);
        shape.lineTo(side * 3.4 * spanMult, -2.55);
        shape.lineTo(side * 1.6 * spanMult, -2.15);
        shape.lineTo(0, -1.65);
      }
      shape.closePath();

      const memGeo = new THREE.ShapeGeometry(shape);
      memGeo.rotateX(-Math.PI * 0.5);
      const membrane = new THREE.Mesh(memGeo, wingMat);
      membrane.position.set(0, 0.25, 0.3);
      membrane.castShadow = true;
      wingPivot.add(membrane);

      // Glowing wing rune vein
      const vein = new THREE.Mesh(new THREE.BoxGeometry(2.7 * spanMult, 0.08, 0.12), runeMat);
      vein.position.set(side * 2.1 * spanMult, 0.3, -0.4);
      vein.rotation.y = side * -0.25;
      wingPivot.add(vein);

      if (id === 'nyxarion') {
        const wingCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), runeMat);
        wingCrystal.position.set(side * 5.9, 0.45, -0.3);
        wingPivot.add(wingCrystal);
      }

      return wingPivot;
    };

    this.parts.leftWing = buildWing(-1);
    this.parts.rightWing = buildWing(1);
    bodyPivot.add(this.parts.leftWing, this.parts.rightWing);

    // Legs
    for (const side of [-1, 1]) {
      for (const zOff of [-1.05, 0.95]) {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(id === 'ignis_mor' ? 0.36 : 0.28, id === 'ignis_mor' ? 0.3 : 0.22, 1.8, 7),
          secondaryMat
        );
        leg.position.set(side * (torsoRadius * 0.8), -1.2, zOff);
        leg.castShadow = true;
        bodyPivot.add(leg);
      }
    }

    // Segmented Tail with distinct tail tips per dragon
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.1, -torsoLen * 0.72);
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
        if (id === 'ignis_mor') {
          const mace = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), secondaryMat);
          mace.position.z = -1.5;
          const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), runeMat);
          core.position.z = -1.5;
          segGroup.add(mace, core);
        } else if (id === 'thalassar') {
          for (const side of [-1, 1]) {
            const fluke = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.45, 4), wingMat);
            fluke.scale.set(1.0, 1.0, 0.2);
            fluke.position.set(side * 0.45, 0, -1.65);
            fluke.rotation.x = -Math.PI * 0.5;
            fluke.rotation.z = side * 0.55;
            segGroup.add(fluke);
          }
        } else if (id === 'voltara') {
          for (const side of [-1, 1]) {
            const prong = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.25, 5), runeMat);
            prong.position.set(side * 0.3, 0, -1.65);
            prong.rotation.x = -Math.PI * 0.5;
            prong.rotation.z = side * 0.35;
            segGroup.add(prong);
          }
        } else if (id === 'nyxarion') {
          const tailOrb = new THREE.Group();
          tailOrb.position.z = -1.75;
          tailOrb.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), runeMat));
          const orbRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 6, 16), runeMat);
          tailOrb.add(orbRing);
          segGroup.add(tailOrb);
          this.parts.tailOrb = tailOrb;
        } else if (id === 'kryovex') {
          const club = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), hornMat);
          club.scale.set(0.85, 0.85, 1.9);
          club.position.z = -1.65;
          segGroup.add(club);
        } else {
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.15, 5), runeMat);
          tip.rotation.x = -Math.PI * 0.5;
          tip.position.z = -1.55;
          segGroup.add(tip);
        }
      }

      parent.add(segGroup);
      tailSegments.push(segGroup);
      parent = segGroup;
    }
    this.parts.tailSegments = tailSegments;

    // Subtle dragon aura light
    this.auraLight = new THREE.PointLight(colors.runeGlow, 1.9, 18, 1.5);
    this.auraLight.position.set(0, 3.1, 1.2);
    root.add(this.auraLight);

    return root;
  }

  reset(spawnPos, difficultyConfig) {
    this.clearTelegraphs();
    this.clearOrbs();
    this.difficulty = difficultyConfig;
    this.maxHp = Math.round(this.data.maxHp * difficultyConfig.enemyHpMult);
    this.hp = this.maxHp;
    this.alive = true;

    this.currentPhaseIndex = 0;
    this.phase = this.data.phases[0];
    this.activeWeakness = this.data.weakness;
    this.activeResistance = this.data.resistance;
    this.shieldHp = 0;
    this.shieldMaxHp = 0;
    this.shieldElement = null;
    this.shieldWardName = '';
    this.staggerTimer = 0;
    if (this.shieldMesh) this.shieldMesh.visible = false;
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
    this.recoilTimer = 0;
    this.recoilStrength = 0;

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

  _buildWardShieldMesh() {
    const group = new THREE.Group();
    group.position.set(0, 2.5, 0.2);

    const r = (this.bodyRadius || 2.6) * 1.48;
    const outerMat = new THREE.MeshBasicMaterial({
      color: 0x67d8ff,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    const outer = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), outerMat);

    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x67d8ff,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const inner = new THREE.Mesh(new THREE.SphereGeometry(r * 0.94, 16, 12), innerMat);

    group.add(outer, inner);
    group.userData = { outerMat, innerMat };
    group.visible = false;
    return group;
  }

  setPlayerWandElements(elements) {
    if (Array.isArray(elements) && elements.length > 0) {
      this.playerWandElements = [...new Set(elements)];
    }
  }

  _activateElementalShield(phase) {
    if (!phase || !phase.shieldHp) return false;
    const owned = this.playerWandElements && this.playerWandElements.length > 0
      ? this.playerWandElements
      : ['fire'];

    const pool = (phase.shieldCandidates && phase.shieldCandidates.length > 0)
      ? phase.shieldCandidates
      : Object.keys(WARD_PROFILES);

    // Filter to wards whose counter-element the player actually owns
    let valid = pool.map((id) => WARD_PROFILES[id]).filter((w) => w && owned.includes(w.weak));
    if (valid.length === 0) {
      valid = Object.values(WARD_PROFILES).filter((w) => owned.includes(w.weak));
    }
    if (valid.length === 0) {
      valid = [WARD_PROFILES.nature];
    }

    // Prefer a ward that shifts the dragon's active weakness when player owns multiple wands
    const shifted = valid.filter((w) => w.weak !== this.activeWeakness);
    const pickList = shifted.length > 0 ? shifted : valid;
    const chosen = pickList[Math.floor(Math.random() * pickList.length)];

    const hpMult = this.difficulty ? this.difficulty.enemyHpMult : 1.0;
    this.shieldMaxHp = Math.round(phase.shieldHp * hpMult);
    this.shieldHp = this.shieldMaxHp;
    this.shieldElement = chosen.resists;
    this.shieldWardName = chosen.wardName;
    this.shieldColorHex = chosen.hex;
    this.activeWeakness = chosen.weak;
    this.activeResistance = chosen.resists;

    if (this.shieldMesh) {
      this.shieldMesh.visible = true;
      this.shieldMesh.userData.outerMat.color.setHex(chosen.color);
      this.shieldMesh.userData.innerMat.color.setHex(chosen.color);
    }
    return true;
  }

  _getTelegraphDuration(atk) {
    const phaseMult = (this.phase && this.phase.telegraphMult) || 1.0;
    const diffBonus = this.difficulty ? this.difficulty.telegraphBonus : 0;
    return Math.max(0.52, atk.telegraphTime * phaseMult + diffBonus);
  }

  setDynamicLightEnabled(enabled) {
    if (this.auraLight) {
      this.auraLight.visible = Boolean(enabled);
    }
  }

  getHitCenter() {
    return new THREE.Vector3(this.position.x, this.position.y + 2.5, this.position.z);
  }

  takeDamage(rawAmount, element = 'fire', statusEffect = null) {
    if (!this.alive) {
      return {
        dealt: 0,
        isWeakness: false,
        isResistance: false,
        phaseChanged: false,
        shieldBroken: false,
        shieldActivated: false,
        shieldAbsorbed: false
      };
    }

    let mult = 1.0;
    let isWeakness = false;
    let isResistance = false;
    let shieldBroken = false;
    let shieldActivated = false;
    let shieldAbsorbed = false;
    let dealt = 0;

    if (this.shieldHp > 0) {
      shieldAbsorbed = true;
      let shieldMult = 0.35;
      let hpBleed = 0;

      if (element && element === this.activeWeakness) {
        shieldMult = 1.85;
        hpBleed = 0.45;
        isWeakness = true;
      } else if (element && element === this.activeResistance) {
        shieldMult = 0.2;
        isResistance = true;
      } else if (element !== 'burn_dot') {
        isResistance = true;
      }

      const shieldDmg = Math.max(1, Math.round(rawAmount * shieldMult));
      const hpDmg = hpBleed > 0 ? Math.max(1, Math.round(rawAmount * hpBleed)) : 0;
      this.shieldHp = Math.max(0, this.shieldHp - shieldDmg);
      if (hpDmg > 0) this.hp = Math.max(1, this.hp - hpDmg);
      dealt = shieldDmg;
      mult = shieldMult;

      if (this.shieldHp <= 0) {
        shieldBroken = true;
        this.shieldElement = null;
        this.shieldWardName = '';
        this.activeWeakness = this.data.weakness;
        this.activeResistance = this.data.resistance;
        if (this.shieldMesh) this.shieldMesh.visible = false;
        this.staggerTimer = 2.3;
        this.clearTelegraphs();
        this.state = 'chase';
        this.activeAttack = null;
        this.decisionCooldown = 1.1;
        this.warningText = '✦ STAGGERED — BONUS DAMAGE!';
      }
    } else {
      if (element && element === this.activeWeakness) {
        mult = this.data.weaknessMult || 1.6;
        isWeakness = true;
      } else if (element && element === this.activeResistance) {
        mult = this.data.resistanceMult || 0.35;
        isResistance = true;
      } else if (element && element !== 'burn_dot') {
        mult = 0.78;
      }

      if (this.staggerTimer > 0) {
        mult *= 1.35;
      }

      dealt = Math.max(1, Math.round(rawAmount * mult));
      this.hp = Math.max(0, this.hp - dealt);
    }

    this.hitFlashTimer = 0.14;
    if (element !== 'burn_dot') {
      this.recoilTimer = shieldBroken ? 0.35 : isWeakness ? 0.24 : 0.14;
      this.recoilStrength = shieldBroken ? 1.35 : isWeakness ? 1.0 : 0.5;
    }

    const effects = Array.isArray(statusEffect) ? statusEffect : (statusEffect ? [statusEffect] : []);
    for (const ef of effects) {
      if (!ef) continue;
      if (ef.type === 'burn') {
        this.burnTimer = Math.max(this.burnTimer, ef.duration);
        this.burnDps = Math.max(this.burnDps, ef.dps * Math.max(0.5, mult));
      } else if (ef.type === 'slow') {
        this.slowTimer = Math.max(this.slowTimer, ef.duration);
        this.slowFactor = Math.min(this.slowFactor, ef.factor || 0.65);
      } else if (ef.type === 'freeze' && this.shieldHp <= 0) {
        this.freezeTimer = Math.max(this.freezeTimer, ef.duration);
        this.slowTimer = Math.max(this.slowTimer, ef.duration + 1.5);
        this.slowFactor = Math.min(this.slowFactor, 0.62);
      } else if (ef.type === 'root' && this.shieldHp <= 0) {
        this.rootTimer = Math.max(this.rootTimer, ef.duration);
      }
    }

    let phaseChanged = false;
    const hpRatio = this.hp / Math.max(1, this.maxHp);
    while (
      this.currentPhaseIndex + 1 < this.data.phases.length &&
      hpRatio <= this.data.phases[this.currentPhaseIndex + 1].hpThreshold &&
      this.hp > 0
    ) {
      this.currentPhaseIndex += 1;
      this.phase = this.data.phases[this.currentPhaseIndex];
      phaseChanged = true;
    }

    if (phaseChanged && this.hp > 0) {
      shieldActivated = this._activateElementalShield(this.phase);
    }

    if (this.hp <= 0) {
      this.alive = false;
      this.state = 'dead';
      this.shieldHp = 0;
      this.staggerTimer = 0;
      if (this.shieldMesh) this.shieldMesh.visible = false;
      this.warningText = '';
      this.clearTelegraphs();
      this.clearOrbs();
    }

    return {
      dealt,
      isWeakness,
      isResistance,
      phaseChanged,
      shieldBroken,
      shieldActivated,
      shieldAbsorbed,
      shieldWardName: this.shieldWardName,
      activeWeakness: this.activeWeakness,
      activeResistance: this.activeResistance
    };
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

  clearOrbs() {
    for (const orb of this.activeOrbs) {
      this.scene.remove(orb.mesh);
      if (orb.mesh.geometry) orb.mesh.geometry.dispose();
      if (orb.mesh.material) orb.mesh.material.dispose();
    }
    this.activeOrbs = [];
  }

  _spawnOrbFan(atk) {
    const count = Math.max(1, this.orbFanCount || atk.orbCount || 5);
    const spread = atk.spreadAngle || 1.35;
    const speed = (atk.orbSpeed || 16) * (this.phase.speedMult > 1.15 ? 1.08 : 1.0);
    const damage = Math.round(atk.damage * this.difficulty.enemyDamageMult);
    const col = atk.warningColor || this.data.colors.runeGlow;

    for (let i = 0; i < count; i++) {
      const offset = count > 1 ? ((i / (count - 1)) - 0.5) * spread : 0;
      const angle = this.facingYaw + offset;
      const dir = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle)).normalize();
      const origin = new THREE.Vector3(
        this.position.x + dir.x * (this.bodyRadius * 0.85),
        1.6,
        this.position.z + dir.z * (this.bodyRadius * 0.85)
      );

      const mesh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.42, 0),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: col,
          emissiveIntensity: 2.1,
          roughness: 0.2
        })
      );
      mesh.position.copy(origin);
      this.scene.add(mesh);

      this.activeOrbs.push({
        mesh,
        position: origin,
        dir,
        speed,
        traveled: 0,
        maxDist: atk.range || 30,
        damage,
        color: col,
        trailTimer: 0,
        atk
      });
    }
  }

  _updateOrbs(dt, player, pillars, arenaRadius, particles, callbacks) {
    for (let i = this.activeOrbs.length - 1; i >= 0; i--) {
      const orb = this.activeOrbs[i];
      const step = orb.speed * dt;
      orb.position.addScaledVector(orb.dir, step);
      orb.traveled += step;
      orb.mesh.position.copy(orb.position);
      orb.mesh.rotation.x += dt * 6;
      orb.mesh.rotation.y += dt * 7;

      orb.trailTimer += dt;
      if (orb.trailTimer >= 0.05 && particles) {
        orb.trailTimer = 0;
        particles.spawnTrail(orb.position, orb.color, 0.22);
      }

      let remove =
        orb.traveled >= orb.maxDist ||
        Math.hypot(orb.position.x, orb.position.z) > arenaRadius + 1.0;

      if (!remove) {
        for (const p of pillars) {
          const pdx = orb.position.x - p.x;
          const pdz = orb.position.z - p.z;
          const r = p.radius + 0.4;
          if (pdx * pdx + pdz * pdz <= r * r) {
            remove = true;
            break;
          }
        }
      }

      if (!remove && player && player.alive) {
        const pdx = orb.position.x - player.position.x;
        const pdz = orb.position.z - player.position.z;
        const r = player.radius + 0.52;
        if (pdx * pdx + pdz * pdz <= r * r) {
          remove = true;
          if (callbacks && callbacks.onHitPlayer) {
            callbacks.onHitPlayer(orb.damage, orb.atk);
          }
        }
      }

      if (remove) {
        if (particles) {
          particles.spawnBurst(orb.position, {
            count: 9,
            color: orb.color,
            secondaryColor: 0xffffff,
            speed: 3.8,
            upward: 1.4,
            life: 0.32
          });
        }
        this.scene.remove(orb.mesh);
        if (orb.mesh.geometry) orb.mesh.geometry.dispose();
        if (orb.mesh.material) orb.mesh.material.dispose();
        this.activeOrbs.splice(i, 1);
      }
    }
  }

  _selectAttack(distToPlayer) {
    const candidates = [];
    for (const atk of Object.values(this.data.attacks)) {
      if (atk.minPhase && this.phase.id < atk.minPhase) continue;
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
    this.stateTimer = this._getTelegraphDuration(atk);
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
    } else if (atk.type === 'donut') {
      const donut = createWarningDonut(atk.innerRadius, atk.outerRadius, atk.warningColor);
      donut.group.position.set(this.position.x, 0.1, this.position.z);
      this.scene.add(donut.group);
      this.telegraphVisuals.push({ ...donut, kind: 'donut' });
    } else if (atk.type === 'cross') {
      this.crossBeamCount = this.phase.beamCount || atk.beamCount || 4;
      this.crossBeamAngle = this.facingYaw;
      const cross = createWarningCross(atk.length || 24, atk.width || 3.2, this.crossBeamCount, atk.warningColor);
      cross.group.position.set(this.position.x, 0.1, this.position.z);
      cross.group.rotation.y = this.crossBeamAngle;
      this.scene.add(cross.group);
      this.telegraphVisuals.push({ ...cross, kind: 'cross' });
    } else if (atk.type === 'orb_fan') {
      this.orbFanCount = this.phase.orbCount || atk.orbCount || 5;
      const fan = createWarningFan(Math.min(16, atk.range || 26), atk.spreadAngle || 1.35, this.orbFanCount, atk.warningColor);
      fan.group.position.set(this.position.x, 0.1, this.position.z);
      fan.group.rotation.y = this.facingYaw;
      this.scene.add(fan.group);
      this.telegraphVisuals.push({ ...fan, kind: 'fan' });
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
    } else if (atk.type === 'donut') {
      const dist = Math.hypot(player.position.x - this.position.x, player.position.z - this.position.z);
      if (dist >= atk.innerRadius - player.radius * 0.25 && dist <= atk.outerRadius + player.radius * 0.35) {
        callbacks.onHitPlayer(damage, atk);
      }
    } else if (atk.type === 'cross') {
      const relX = player.position.x - this.position.x;
      const relZ = player.position.z - this.position.z;
      const beamLen = (atk.length || 24) + player.radius * 0.3;
      const halfW = (atk.width || 3.2) * 0.5 + player.radius * 0.3;
      for (let i = 0; i < this.crossBeamCount; i++) {
        const a = this.crossBeamAngle + (i / this.crossBeamCount) * Math.PI * 2;
        const ax = Math.sin(a);
        const az = Math.cos(a);
        const proj = relX * ax + relZ * az;
        const perp = Math.abs(relX * az - relZ * ax);
        if (proj >= -0.4 && proj <= beamLen && perp <= halfW) {
          callbacks.onHitPlayer(damage, atk);
          break;
        }
      }
    }
  }

  update(dt, player, arenaRadius, particles, callbacks, aggroTargetPos = null, pillars = []) {
    this.animTime += dt;

    // Handle defeat animation
    if (!this.alive) {
      const k = 1 - Math.exp(-3.2 * dt);
      this.mesh.position.y = THREE.MathUtils.lerp(this.mesh.position.y, -0.85, k);
      this.parts.bodyPivot.rotation.z = THREE.MathUtils.lerp(this.parts.bodyPivot.rotation.z, 0.62, k);
      this.parts.bodyPivot.rotation.x = THREE.MathUtils.lerp(this.parts.bodyPivot.rotation.x, 0.25, k);
      this.parts.leftWing.rotation.z = THREE.MathUtils.lerp(this.parts.leftWing.rotation.z, -0.45, k);
      this.parts.rightWing.rotation.z = THREE.MathUtils.lerp(this.parts.rightWing.rotation.z, 0.45, k);
      if (this.auraLight) this.auraLight.intensity = THREE.MathUtils.lerp(this.auraLight.intensity, 0, k);
      return;
    }

    if (this.activeOrbs.length > 0) {
      this._updateOrbs(dt, player, pillars, arenaRadius, particles, callbacks);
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
    if (this.shieldMesh && this.shieldMesh.visible) {
      this.shieldMesh.rotation.y += dt * 1.1;
      this.shieldMesh.rotation.x += dt * 0.45;
    }

    if (this.staggerTimer > 0) {
      this.staggerTimer = Math.max(0, this.staggerTimer - dt);
      const k = 1 - Math.exp(-8 * dt);
      this.parts.bodyPivot.position.y = THREE.MathUtils.lerp(this.parts.bodyPivot.position.y, 1.55, k);
      this.parts.bodyPivot.rotation.x = THREE.MathUtils.lerp(this.parts.bodyPivot.rotation.x, 0.34, k);
      this.parts.leftWing.rotation.z = THREE.MathUtils.lerp(this.parts.leftWing.rotation.z, -0.35, k);
      this.parts.rightWing.rotation.z = THREE.MathUtils.lerp(this.parts.rightWing.rotation.z, 0.35, k);
      for (const m of this.flashMaterials) {
        m.emissive.setHex(0xf0be63);
        m.emissiveIntensity = 0.35 + Math.sin(this.animTime * 16) * 0.2;
      }
      if (this.staggerTimer <= 0) {
        this.warningText = '';
        for (const m of this.flashMaterials) m.emissiveIntensity = 0;
      }
      return;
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
      const totalTime = this._getTelegraphDuration(atk);
      this.stateTimer -= dt;
      const progress = THREE.MathUtils.clamp(1 - this.stateTimer / totalTime, 0.05, 1.0);

      // Slowly track during early cone/lunge/orb_fan telegraph only
      if ((atk.type === 'cone' || atk.type === 'lunge' || atk.type === 'orb_fan') && progress < 0.35) {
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
        } else if (v.kind === 'donut') {
          const r = v.innerRadius + (v.outerRadius - v.innerRadius) * progress;
          v.sweepRing.scale.set(r, 1, r);
          v.fillMat.opacity = 0.16 + progress * 0.24;
        } else if (v.kind === 'cross' || v.kind === 'fan') {
          for (const pm of v.progressMeshes) {
            pm.scale.set(1, 1, progress);
          }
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
        if (atk.type === 'orb_fan') {
          this._spawnOrbFan(atk);
        }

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
          } else if (atk.type === 'donut') {
            const midR = (atk.innerRadius + atk.outerRadius) * 0.5;
            for (let i = 0; i < 16; i++) {
              const a = (i / 16) * Math.PI * 2;
              particles.spawnBurst(
                new THREE.Vector3(
                  this.position.x + Math.cos(a) * midR,
                  0.85,
                  this.position.z + Math.sin(a) * midR
                ),
                { count: 6, color: atk.warningColor, secondaryColor: 0xffffff, speed: 5.2, upward: 3.0, life: 0.55 }
              );
            }
          } else if (atk.type === 'cross') {
            const beamLen = atk.length || 24;
            for (let i = 0; i < this.crossBeamCount; i++) {
              const a = this.crossBeamAngle + (i / this.crossBeamCount) * Math.PI * 2;
              const ax = Math.sin(a);
              const az = Math.cos(a);
              for (let d = 3.5; d <= beamLen; d += 4.5) {
                particles.spawnBurst(
                  new THREE.Vector3(this.position.x + ax * d, 0.9, this.position.z + az * d),
                  { count: 5, color: atk.warningColor, secondaryColor: 0xffe082, speed: 4.5, upward: 2.8, life: 0.5 }
                );
              }
            }
          } else if (atk.type === 'orb_fan') {
            particles.spawnBurst(this.getHitCenter(), {
              count: 16,
              color: atk.warningColor,
              secondaryColor: 0xffffff,
              speed: 5.5,
              upward: 1.8,
              life: 0.42
            });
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

    // State-driven dragon wing, posture, head tracking & recoil animations
    const isLunging = this.state === 'active' && this.activeAttack && this.activeAttack.type === 'lunge';
    const isBreathing = this.state === 'active' && this.activeAttack && (this.activeAttack.type === 'cone' || this.activeAttack.type === 'orb_fan');
    const flapSpeed =
      this.state === 'telegraph' ? 8.2 :
      isLunging ? 2.2 :
      this.currentPhaseIndex >= 2 ? 6.6 :
      this.currentPhaseIndex > 0 ? 5.6 : 4.2;

    this.wingPhase += dt * flapSpeed;
    const wingAmp = isLunging ? 0.14 : this.state === 'telegraph' ? 0.62 : 0.5;
    const flapAngle = Math.sin(this.wingPhase) * wingAmp;
    const wingLift = this.state === 'telegraph' ? 0.34 : isLunging ? -0.18 : 0.16;
    const wingTuckY = isLunging ? 0.42 : this.state === 'telegraph' ? -0.18 : 0.0;
    const animSmooth = 1 - Math.exp(-9.0 * dt);

    this.parts.leftWing.rotation.z = THREE.MathUtils.lerp(this.parts.leftWing.rotation.z, flapAngle + wingLift, animSmooth);
    this.parts.rightWing.rotation.z = THREE.MathUtils.lerp(this.parts.rightWing.rotation.z, -flapAngle - wingLift, animSmooth);
    this.parts.leftWing.rotation.y = THREE.MathUtils.lerp(this.parts.leftWing.rotation.y, -wingTuckY, animSmooth);
    this.parts.rightWing.rotation.y = THREE.MathUtils.lerp(this.parts.rightWing.rotation.y, wingTuckY, animSmooth);

    const baseHoverY = this.data.id === 'voltara' || this.data.id === 'nyxarion' ? 2.65 : 2.4;
    const targetHoverY =
      (this.state === 'telegraph' ? baseHoverY + 0.52 : isLunging ? baseHoverY - 0.35 : baseHoverY) +
      Math.sin(this.wingPhase - 0.8) * (isLunging ? 0.1 : 0.3);
    const targetPitch =
      this.state === 'telegraph' ? -0.25 :
      isLunging ? 0.28 :
      isBreathing ? 0.1 : 0.04;

    this.parts.bodyPivot.position.y = THREE.MathUtils.lerp(this.parts.bodyPivot.position.y, targetHoverY, animSmooth);
    this.parts.bodyPivot.rotation.x = THREE.MathUtils.lerp(this.parts.bodyPivot.rotation.x, targetPitch, animSmooth);

    // Subtle neck/head target tracking + hit recoil
    if (this.recoilTimer > 0) this.recoilTimer = Math.max(0, this.recoilTimer - dt);
    const recoilPitch = this.recoilTimer > 0 ? -Math.sin((this.recoilTimer / 0.24) * Math.PI) * 0.28 * this.recoilStrength : 0;
    let relYaw = desiredYaw - this.facingYaw;
    while (relYaw > Math.PI) relYaw -= Math.PI * 2;
    while (relYaw < -Math.PI) relYaw += Math.PI * 2;
    const clampedYaw = THREE.MathUtils.clamp(relYaw, -0.45, 0.45);
    if (this.parts.neckGroup) {
      this.parts.neckGroup.rotation.y = THREE.MathUtils.lerp(this.parts.neckGroup.rotation.y, clampedYaw * 0.55, animSmooth);
      this.parts.neckGroup.rotation.x = THREE.MathUtils.lerp(this.parts.neckGroup.rotation.x, recoilPitch, 1 - Math.exp(-16 * dt));
    }
    if (this.parts.headGroup) {
      this.parts.headGroup.rotation.y = THREE.MathUtils.lerp(this.parts.headGroup.rotation.y, clampedYaw * 0.45, animSmooth);
    }

    const targetJaw =
      isBreathing ? 0.62 :
      this.state === 'telegraph' ? 0.46 :
      this.state === 'active' ? 0.36 : 0.08 + Math.sin(this.animTime * 2.2) * 0.03;
    this.parts.jaw.rotation.x = THREE.MathUtils.lerp(this.parts.jaw.rotation.x, targetJaw, animSmooth);

    this.parts.chestRune.rotation.y += dt * (this.currentPhaseIndex >= 2 ? 4.8 : this.currentPhaseIndex > 0 ? 3.5 : 1.6);
    if (this.parts.voidHalo) {
      this.parts.voidHalo.rotation.z += dt * (this.currentPhaseIndex >= 2 ? 2.4 : 1.15);
    }
    if (this.parts.tailOrb) {
      this.parts.tailOrb.rotation.y += dt * 3.0;
      this.parts.tailOrb.rotation.x += dt * 1.8;
    }
    if (this.auraLight) {
      const auraBase = this.state === 'telegraph' ? 2.9 : this.currentPhaseIndex >= 2 ? 2.7 : this.currentPhaseIndex > 0 ? 2.3 : 1.8;
      this.auraLight.intensity = auraBase + Math.sin(this.animTime * 5.2) * 0.38;
    }

    const tailAmp = this.state === 'telegraph' ? 0.34 : 0.24;
    for (let i = 0; i < this.parts.tailSegments.length; i++) {
      this.parts.tailSegments[i].rotation.y = Math.sin(this.animTime * 4.0 - i * 0.7) * tailAmp;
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
    this.clearOrbs();
    this.scene.remove(this.mesh);
    this.mesh.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  }
}
