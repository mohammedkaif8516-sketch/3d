import * as THREE from 'three';

const textureCache = new Map();

export function createSoftParticleTexture() {
  if (textureCache.has('soft_particle')) return textureCache.get('soft_particle');
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  grad.addColorStop(0.75, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  textureCache.set('soft_particle', tex);
  return tex;
}

export function createGroundTexture(baseHex, accentHex) {
  const key = `ground_${baseHex}_${accentHex}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const base = new THREE.Color(baseHex);
  const accent = new THREE.Color(accentHex);

  ctx.fillStyle = `#${base.getHexString()}`;
  ctx.fillRect(0, 0, 512, 512);

  // Organic mossy patches
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 8 + Math.random() * 34;
    ctx.fillStyle = i % 2 === 0
      ? `rgba(${Math.round(accent.r * 255)}, ${Math.round(accent.g * 255)}, ${Math.round(accent.b * 255)}, 0.16)`
      : 'rgba(10, 16, 14, 0.14)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle carved stone ring lines
  ctx.strokeStyle = 'rgba(220, 210, 245, 0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(256, 256, 48 + i * 38, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function createStoneTexture() {
  if (textureCache.has('stone')) return textureCache.get('stone');
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#474654';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const s = 2 + Math.random() * 10;
    const shade = 52 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 10})`;
    ctx.fillRect(x, y, s, s * 0.7);
  }

  ctx.strokeStyle = 'rgba(20, 18, 28, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 32; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set('stone', tex);
  return tex;
}

export function createRuneDiscTexture(hexColor = 0xb774ff) {
  const key = `rune_disc_${hexColor}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const col = `#${new THREE.Color(hexColor).getHexString()}`;

  ctx.clearRect(0, 0, 512, 512);
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;

  // Concentric runic circles
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.arc(256, 256, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(256, 256, 194, 0, Math.PI * 2);
  ctx.stroke();

  // Inner hexagram star
  ctx.globalAlpha = 0.5;
  for (let offset = 0; offset < 2; offset++) {
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (i * (Math.PI * 2)) / 3 + offset * (Math.PI / 3);
      const x = 256 + Math.cos(a) * 188;
      const y = 256 + Math.sin(a) * 188;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Radial rune ticks
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * 198, 256 + Math.sin(a) * 198);
    ctx.lineTo(256 + Math.cos(a) * 228, 256 + Math.sin(a) * 228);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function createWandMesh(wandData) {
  const group = new THREE.Group();
  const vis = wandData.visual || {};
  const length = vis.length || 1.18;
  const id = wandData.id || 'embertwig';

  const woodMat = new THREE.MeshStandardMaterial({
    color: wandData.woodColor || 0x4e2d20,
    roughness: 0.72,
    metalness: id === 'stormcaller' || id === 'umbral_needle' ? 0.38 : 0.12
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x241918,
    roughness: 0.88,
    metalness: 0.08
  });
  const metalColor =
    id === 'glacier_spire' ? 0xcceeff :
    id === 'stormcaller' ? 0xd99b52 :
    id === 'umbral_needle' ? 0x8f7eb5 :
    0xd9b36c;
  const metalMat = new THREE.MeshStandardMaterial({
    color: metalColor,
    roughness: 0.28,
    metalness: 0.78
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: wandData.accentColor || 0xffd166,
    emissive: wandData.color || 0xff6b2b,
    emissiveIntensity: 1.95,
    roughness: 0.16,
    metalness: 0.15
  });

  // Pommel orb & wrapped grip handle
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 1), metalMat);
  pommel.position.y = 0.03;
  group.add(pommel);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.26, 8), gripMat);
  grip.position.y = 0.17;
  grip.castShadow = true;
  group.add(grip);

  // Ribbed leather grip wraps
  for (let i = 0; i < 3; i++) {
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.057, 0.009, 5, 12), metalMat);
    wrap.rotation.x = Math.PI * 0.5;
    wrap.position.y = 0.09 + i * 0.08;
    group.add(wrap);
  }

  // Handguard collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.062, 0.06, 8), metalMat);
  collar.position.y = 0.32;
  group.add(collar);

  // Tapered carved wand shaft (gnarled segments for natural wands, sleek taper for forged wands)
  const shaftLen = length - 0.34;
  if (id === 'embertwig' || id === 'briarheart') {
    const segs = 3;
    const segLen = shaftLen / segs;
    for (let i = 0; i < segs; i++) {
      const rBot = 0.052 - i * 0.009;
      const rTop = 0.043 - i * 0.008;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segLen + 0.03, 7), woodMat);
      seg.position.y = 0.35 + segLen * (i + 0.5);
      seg.position.x = (i === 1 ? 0.018 : 0);
      seg.rotation.z = i === 0 ? -0.05 : i === 1 ? 0.06 : -0.03;
      seg.castShadow = true;
      group.add(seg);
    }
  } else {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.052, shaftLen, 8), woodMat);
    shaft.position.y = 0.35 + shaftLen * 0.5;
    shaft.castShadow = true;
    group.add(shaft);
  }

  // Tip socket cup
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.032, 0.08, 8), metalMat);
  cup.position.y = length - 0.01;
  group.add(cup);

  let crystal;
  if (id === 'embertwig') {
    // 3 curved charred prongs cradling a glowing ember core
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const prong = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.24, 5), woodMat);
      prong.position.set(Math.cos(a) * 0.075, length + 0.08, Math.sin(a) * 0.075);
      prong.rotation.z = Math.cos(a) * -0.35;
      prong.rotation.x = Math.sin(a) * 0.35;
      group.add(prong);
    }
    crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), crystalMat);
    crystal.scale.set(0.85, 1.35, 0.85);
    crystal.position.y = length + 0.12;
    group.add(crystal);
  } else if (id === 'glacier_spire') {
    // Crystalline cross-guard + elongated icicle spear tip
    for (const side of [-1, 1]) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.24, 5), crystalMat);
      shard.position.set(side * 0.11, length - 0.02, 0);
      shard.rotation.z = side * -1.15;
      group.add(shard);
    }
    crystal = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.34, 6), crystalMat);
    crystal.position.y = length + 0.16;
    group.add(crystal);
  } else if (id === 'stormcaller') {
    // Helical copper coils + twin forked lightning prongs around crackling orb
    for (let i = 0; i < 4; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.052 - i * 0.004, 0.011, 5, 12), metalMat);
      coil.position.y = 0.48 + i * 0.16;
      coil.rotation.x = Math.PI * 0.42;
      coil.rotation.y = i * 0.5;
      group.add(coil);
    }
    for (const side of [-1, 1]) {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.28, 6), metalMat);
      fork.position.set(side * 0.095, length + 0.1, 0);
      fork.rotation.z = side * -0.28;
      group.add(fork);
    }
    crystal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.095, 1), crystalMat);
    crystal.position.y = length + 0.13;
    group.add(crystal);
  } else if (id === 'briarheart') {
    // Spiralling vine wrap + leaf calyx petals cupping a glowing blossom
    const vineMat = new THREE.MeshStandardMaterial({ color: 0x3fa85c, roughness: 0.62 });
    for (let i = 0; i < 4; i++) {
      const a = i * 1.4;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 5), vineMat);
      leaf.position.set(Math.cos(a) * 0.06, 0.48 + i * 0.15, Math.sin(a) * 0.06);
      leaf.rotation.z = -0.65;
      leaf.rotation.y = a;
      group.add(leaf);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 4), vineMat);
      petal.position.set(Math.cos(a) * 0.075, length + 0.05, Math.sin(a) * 0.075);
      petal.rotation.z = Math.cos(a) * -0.75;
      petal.rotation.x = Math.sin(a) * 0.75;
      group.add(petal);
    }
    crystal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.105, 0), crystalMat);
    crystal.position.y = length + 0.11;
    group.add(crystal);
  } else if (id === 'umbral_needle') {
    // Crescent dark-silver guard + hovering obsidian crystal + cyan aura ring
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 6, 14, Math.PI * 1.2), metalMat);
    crescent.position.y = length + 0.04;
    crescent.rotation.z = Math.PI * 0.9;
    group.add(crescent);

    const aura = new THREE.Mesh(
      new THREE.TorusGeometry(0.155, 0.012, 6, 18),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    aura.position.y = length + 0.14;
    aura.rotation.x = Math.PI * 0.35;
    group.add(aura);

    crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), crystalMat);
    crystal.scale.set(0.72, 1.55, 0.72);
    crystal.position.y = length + 0.15;
    group.add(crystal);
  } else {
    // Dawnweaver: Sunburst collar + gilded halo framing a radiant star crystal
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.018, 6, 20), metalMat);
    halo.position.y = length + 0.14;
    group.add(halo);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.09, 4), metalMat);
      ray.position.set(Math.cos(a) * 0.19, length + 0.14 + Math.sin(a) * 0.19, 0);
      ray.rotation.z = a - Math.PI * 0.5;
      group.add(ray);
    }

    crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.105, 0), crystalMat);
    crystal.position.y = length + 0.14;
    group.add(crystal);
  }

  const tipMarker = new THREE.Object3D();
  tipMarker.position.set(0, length + 0.24, 0);
  group.add(tipMarker);

  return { group, crystal, tipMarker };
}

export function createMageMesh() {
  const root = new THREE.Group();

  const robeMat = new THREE.MeshStandardMaterial({
    color: 0x26294a,
    roughness: 0.78,
    metalness: 0.08
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd9a852,
    roughness: 0.4,
    metalness: 0.55
  });
  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x5c2d73,
    roughness: 0.72,
    side: THREE.DoubleSide
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe6c09e,
    roughness: 0.65
  });

  // Lower robe skirt
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.15, 10), robeMat);
  skirt.position.y = 0.58;
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  root.add(skirt);

  // Torso tunic
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.72, 10), robeMat);
  torso.position.y = 1.24;
  torso.castShadow = true;
  root.add(torso);

  // Gold belt sash
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.37, 0.11, 10), trimMat);
  belt.position.y = 1.02;
  root.add(belt);

  // Shoulder mantle
  const mantle = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.36, 10), cloakMat);
  mantle.position.y = 1.54;
  mantle.castShadow = true;
  root.add(mantle);

  // Flowing back cloak
  const cloak = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.1), cloakMat);
  cloak.position.set(0, 1.02, 0.31);
  cloak.rotation.x = 0.18;
  root.add(cloak);

  // Head + pointed mage hood/hat
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.84, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.05, 12), robeMat);
  hatBrim.position.y = 0.16;
  hatBrim.castShadow = true;
  headGroup.add(hatBrim);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.62, 10), robeMat);
  hatCone.position.set(0, 0.45, 0.04);
  hatCone.rotation.x = -0.18;
  hatCone.castShadow = true;
  headGroup.add(hatCone);

  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 10), trimMat);
  hatBand.position.y = 0.2;
  headGroup.add(hatBand);

  root.add(headGroup);

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.09, 0.45, 4, 8);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.42, 1.48, 0);
  const leftMesh = new THREE.Mesh(armGeo, robeMat);
  leftMesh.position.y = -0.22;
  leftMesh.castShadow = true;
  leftArm.add(leftMesh);
  root.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.42, 1.48, 0);
  const rightMesh = new THREE.Mesh(armGeo, robeMat);
  rightMesh.position.y = -0.22;
  rightMesh.castShadow = true;
  rightArm.add(rightMesh);

  const wandMount = new THREE.Group();
  wandMount.position.set(0, -0.45, -0.12);
  wandMount.rotation.x = -Math.PI * 0.42;
  rightArm.add(wandMount);
  root.add(rightArm);

  return {
    root,
    headGroup,
    leftArm,
    rightArm,
    wandMount,
    cloak
  };
}

export function createRunePillar(height = 5.4, radius = 1.4, runeColor = 0xb774ff) {
  const group = new THREE.Group();
  const stoneTex = createStoneTexture();

  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughness: 0.88,
    metalness: 0.08
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.15, radius * 1.25, 0.8, 7), stoneMat);
  base.position.y = 0.4;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.86, radius, height - 1.2, 7), stoneMat);
  shaft.position.y = height * 0.5 + 0.1;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  // Glowing carved rune band
  const runeBand = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.93, radius * 0.94, 0.42, 7),
    new THREE.MeshStandardMaterial({
      color: runeColor,
      emissive: runeColor,
      emissiveIntensity: 1.5,
      roughness: 0.25
    })
  );
  runeBand.position.y = height * 0.62;
  group.add(runeBand);

  // Floating crystal cap
  const cap = new THREE.Mesh(
    new THREE.OctahedronGeometry(radius * 0.45, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: runeColor,
      emissiveIntensity: 1.4,
      roughness: 0.2
    })
  );
  cap.position.y = height + 0.35;
  group.add(cap);

  return { group, cap };
}

export function createWarningRing(radius, color = 0xff6b57) {
  const group = new THREE.Group();

  const fillGeo = new THREE.CircleGeometry(radius, 36);
  fillGeo.rotateX(-Math.PI * 0.5);
  const fillMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const fill = new THREE.Mesh(fillGeo, fillMat);

  const borderGeo = new THREE.RingGeometry(Math.max(0.1, radius - 0.22), radius, 36);
  borderGeo.rotateX(-Math.PI * 0.5);
  const borderMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const border = new THREE.Mesh(borderGeo, borderMat);

  // Expanding progress ring
  const progGeo = new THREE.CircleGeometry(radius, 36);
  progGeo.rotateX(-Math.PI * 0.5);
  const progMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const progress = new THREE.Mesh(progGeo, progMat);
  progress.scale.set(0.05, 1, 0.05);

  group.add(fill, border, progress);
  group.position.y = 0.08;
  return { group, progress, fillMat, borderMat };
}

export function createWarningCone(length, halfAngle, color = 0xd96bff) {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.absarc(0, 0, length, -halfAngle, halfAngle, false);
  shape.lineTo(0, 0);

  const geo = new THREE.ShapeGeometry(shape, 18);
  geo.rotateX(-Math.PI * 0.5);
  // Rotate so +Z is forward for the cone
  geo.rotateY(-Math.PI * 0.5);

  const fillMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const fill = new THREE.Mesh(geo, fillMat);

  const progress = new THREE.Mesh(geo.clone(), new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    side: THREE.DoubleSide
  }));
  progress.scale.set(0.05, 1, 0.05);

  group.add(fill, progress);
  group.position.y = 0.09;
  return { group, progress, fillMat };
}

export function createWarningLine(length, width, color = 0xff9f43) {
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(width, length);
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, 0, length * 0.5);

  const fillMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const fill = new THREE.Mesh(geo, fillMat);

  const progress = new THREE.Mesh(geo.clone(), new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide
  }));
  progress.scale.set(1, 1, 0.05);

  group.add(fill, progress);
  group.position.y = 0.09;
  return { group, progress, fillMat };
}

export function createWarningDonut(innerRadius, outerRadius, color = 0x67d8ff) {
  const group = new THREE.Group();

  const fillGeo = new THREE.RingGeometry(innerRadius, outerRadius, 44);
  fillGeo.rotateX(-Math.PI * 0.5);
  const fillMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const fill = new THREE.Mesh(fillGeo, fillMat);

  const innerBorderGeo = new THREE.RingGeometry(Math.max(0.2, innerRadius - 0.18), innerRadius + 0.08, 44);
  innerBorderGeo.rotateX(-Math.PI * 0.5);
  const innerBorderMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const innerBorder = new THREE.Mesh(innerBorderGeo, innerBorderMat);

  const outerBorderGeo = new THREE.RingGeometry(Math.max(0.2, outerRadius - 0.22), outerRadius, 44);
  outerBorderGeo.rotateX(-Math.PI * 0.5);
  const outerBorderMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const outerBorder = new THREE.Mesh(outerBorderGeo, outerBorderMat);

  // Sweeping pulse ring scaled cleanly from innerRadius to outerRadius
  const sweepGeo = new THREE.RingGeometry(0.955, 1.0, 44);
  sweepGeo.rotateX(-Math.PI * 0.5);
  const sweepMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const sweepRing = new THREE.Mesh(sweepGeo, sweepMat);
  sweepRing.scale.set(innerRadius, 1, innerRadius);

  group.add(fill, innerBorder, outerBorder, sweepRing);
  group.position.y = 0.09;
  return { group, sweepRing, fillMat, innerRadius, outerRadius };
}

export function createWarningCross(length, width, beamCount = 4, color = 0xff6b2b) {
  const group = new THREE.Group();
  const progressMeshes = [];
  const count = Math.max(2, beamCount);

  for (let i = 0; i < count; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i / count) * Math.PI * 2;

    const geo = new THREE.PlaneGeometry(width, length);
    geo.rotateX(-Math.PI * 0.5);
    geo.translate(0, 0, length * 0.5);

    const fillMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const fill = new THREE.Mesh(geo, fillMat);

    const progMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const prog = new THREE.Mesh(geo.clone(), progMat);
    prog.scale.set(1, 1, 0.05);

    arm.add(fill, prog);
    group.add(arm);
    progressMeshes.push(prog);
  }

  group.position.y = 0.09;
  return { group, progressMeshes };
}

export function createWarningFan(length, spreadAngle, rayCount = 5, color = 0x3df5d6) {
  const group = new THREE.Group();
  const progressMeshes = [];
  const count = Math.max(1, rayCount);

  for (let i = 0; i < count; i++) {
    const offset = count > 1 ? ((i / (count - 1)) - 0.5) * spreadAngle : 0;
    const arm = new THREE.Group();
    arm.rotation.y = offset;

    const geo = new THREE.PlaneGeometry(0.68, length);
    geo.rotateX(-Math.PI * 0.5);
    geo.translate(0, 0, length * 0.5);

    const fillMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const fill = new THREE.Mesh(geo, fillMat);

    const progMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const prog = new THREE.Mesh(geo.clone(), progMat);
    prog.scale.set(1, 1, 0.05);

    arm.add(fill, prog);
    group.add(arm);
    progressMeshes.push(prog);
  }

  group.position.y = 0.09;
  return { group, progressMeshes };
}

export function createIngredientMesh(ingredientData) {
  const group = new THREE.Group();
  const id = ingredientData.id || 'sunleaf';
  const col = ingredientData.color || 0x56d67a;

  // Bobbing & rotating sculpted herb/ingredient cluster
  const orb = new THREE.Group();
  orb.position.y = 0.72;

  if (id === 'sunleaf') {
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x3b8f4c, roughness: 0.7 });
    const petalMat = new THREE.MeshStandardMaterial({
      color: 0xffd966,
      emissive: 0xf7b731,
      emissiveIntensity: 0.9,
      roughness: 0.35
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xff8c24,
      emissive: 0xff6b2b,
      emissiveIntensity: 1.2,
      roughness: 0.3
    });

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.42, 6), stemMat);
    stem.position.y = -0.22;
    orb.add(stem);

    for (const side of [-1, 1]) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 4), stemMat);
      leaf.position.set(side * 0.14, -0.22, 0);
      leaf.rotation.z = side * -1.05;
      orb.add(leaf);
    }

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), coreMat);
    core.position.y = 0.05;
    orb.add(core);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 4), petalMat);
      petal.position.set(Math.cos(a) * 0.2, 0.07, Math.sin(a) * 0.2);
      petal.rotation.z = Math.cos(a) * -1.15;
      petal.rotation.x = Math.sin(a) * 1.15;
      orb.add(petal);
    }
  } else if (id === 'dew_moss') {
    const mossMat = new THREE.MeshStandardMaterial({
      color: 0x2e8f52,
      emissive: 0x1b5933,
      emissiveIntensity: 0.55,
      roughness: 0.85
    });
    const dewMat = new THREE.MeshStandardMaterial({
      color: 0xb8fff0,
      emissive: 0x56f0a5,
      emissiveIntensity: 1.6,
      roughness: 0.12
    });

    const mounds = [
      [0, -0.06, 0, 0.32, 0.22],
      [-0.2, -0.1, 0.12, 0.22, 0.18],
      [0.2, -0.1, -0.1, 0.24, 0.17]
    ];
    for (const [x, y, z, rx, ry] of mounds) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(rx, 1), mossMat);
      m.scale.set(1, ry / rx, 1);
      m.position.set(x, y, z);
      orb.add(m);
    }
    const drops = [
      [0.05, 0.16, 0.04, 0.09],
      [-0.18, 0.09, 0.14, 0.075],
      [0.2, 0.08, -0.08, 0.07],
      [-0.06, 0.12, -0.16, 0.065]
    ];
    for (const [x, y, z, r] of drops) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), dewMat);
      d.position.set(x, y, z);
      orb.add(d);
    }
  } else if (id === 'frost_crystal') {
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xd9f7ff,
      emissive: 0x52c7f5,
      emissiveIntensity: 1.35,
      roughness: 0.12,
      metalness: 0.2
    });
    const spikes = [
      [0, 0.08, 0, 0.12, 0.62, 0, 0],
      [-0.17, -0.02, 0.08, 0.09, 0.42, 0.25, 0.38],
      [0.16, -0.04, -0.06, 0.095, 0.44, -0.2, -0.35],
      [0.04, -0.06, 0.17, 0.075, 0.34, 0.42, -0.1]
    ];
    for (const [x, y, z, r, h, rx, rz] of spikes) {
      const s = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), iceMat);
      s.position.set(x, y, z);
      s.rotation.set(rx, 0, rz);
      orb.add(s);
    }
  } else if (id === 'cinder_ash') {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x2f2628, roughness: 0.92 });
    const magmaMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xff5a1f,
      emissiveIntensity: 1.9,
      roughness: 0.25
    });
    const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), rockMat);
    mound.scale.set(1.15, 0.78, 1.15);
    mound.position.y = -0.06;
    orb.add(mound);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), magmaMat);
    core.position.y = 0.06;
    orb.add(core);

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), magmaMat);
      spark.position.set(Math.cos(a) * 0.2, 0.26 + i * 0.05, Math.sin(a) * 0.2);
      orb.add(spark);
    }
  } else if (id === 'abyss_pearl') {
    const shellMat = new THREE.MeshStandardMaterial({
      color: 0x2a767a,
      emissive: 0x16444a,
      emissiveIntensity: 0.5,
      roughness: 0.45,
      side: THREE.DoubleSide
    });
    const pearlMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x5ff5e6,
      emissiveIntensity: 1.4,
      roughness: 0.1,
      metalness: 0.25
    });

    const lowerShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
      shellMat
    );
    lowerShell.scale.set(1.1, 0.65, 1.0);
    lowerShell.position.y = -0.04;
    orb.add(lowerShell);

    const upperShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
      shellMat
    );
    upperShell.scale.set(1.08, 0.55, 0.95);
    upperShell.position.set(0, 0.08, -0.18);
    upperShell.rotation.x = -0.95;
    orb.add(upperShell);

    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), pearlMat);
    pearl.position.set(0, 0.04, 0.04);
    orb.add(pearl);
  } else {
    // storm_feather: Curved glowing quill feather
    const quillMat = new THREE.MeshStandardMaterial({
      color: 0xf5d08a,
      emissive: 0xd9a852,
      emissiveIntensity: 0.65,
      roughness: 0.35
    });
    const barbMat = new THREE.MeshStandardMaterial({
      color: 0xd8b4fe,
      emissive: 0x9d5cff,
      emissiveIntensity: 1.35,
      roughness: 0.3,
      side: THREE.DoubleSide
    });
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 0.72, 6), quillMat);
    spine.rotation.z = -0.42;
    orb.add(spine);

    const vane = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.56, 4), barbMat);
    vane.scale.set(1.0, 1.0, 0.24);
    vane.position.set(0.06, 0.1, 0);
    vane.rotation.z = -0.42;
    orb.add(vane);
  }

  group.add(orb);

  const ringGeo = new THREE.RingGeometry(0.45, 0.62, 20);
  ringGeo.rotateX(-Math.PI * 0.5);
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  ring.position.y = 0.06;
  group.add(ring);

  return { group, orb };
}

export function createDecoyMesh() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x8b5cf6,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.5,
    transparent: true,
    opacity: 0.68,
    roughness: 0.2
  });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.55, 8), mat);
  body.position.y = 0.85;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat);
  head.position.y = 1.82;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.04, 6, 20),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.8 })
  );
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = 0.15;
  group.add(body, head, ring);
  return group;
}

export function createShieldMesh(color = 0xffe082) {
  const mesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.38, 1),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.28,
      wireframe: true,
      depthWrite: false
    })
  );
  mesh.position.y = 1.15;
  mesh.visible = false;
  return mesh;
}

export function createVineCageMesh() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x45c46a,
    emissive: 0x277a3f,
    emissiveIntensity: 0.7,
    roughness: 0.6
  });
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6 - i * 0.25, 0.12, 6, 20), mat);
    ring.rotation.x = Math.PI * 0.5 + (i - 1) * 0.18;
    ring.position.y = 0.9 + i * 0.85;
    group.add(ring);
  }
  group.visible = false;
  return group;
}

export function createLightningBoltMesh(start, end, color = 0xd8b4fe) {
  const points = [];
  const segs = 7;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = new THREE.Vector3().lerpVectors(start, end, t);
    if (i > 0 && i < segs) {
      p.x += (Math.random() - 0.5) * 1.15;
      p.y += (Math.random() - 0.5) * 0.85;
      p.z += (Math.random() - 0.5) * 1.15;
    }
    points.push(p);
  }
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 });
  return new THREE.Line(geo, mat);
}
