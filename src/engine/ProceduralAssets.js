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
  const length = vis.length || 1.15;

  const shaftGeo = new THREE.CylinderGeometry(0.032, 0.056, length, 8);
  const shaftMat = new THREE.MeshStandardMaterial({
    color: wandData.woodColor || 0x4e2d20,
    roughness: 0.74,
    metalness: 0.14
  });
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  shaft.position.y = length * 0.5;
  shaft.castShadow = true;
  group.add(shaft);

  const ringCount = vis.ringCount || 1;
  const ringMat = new THREE.MeshStandardMaterial({
    color: wandData.element === 'frost' ? 0xcceeff : 0xd9b36c,
    roughness: 0.3,
    metalness: 0.75
  });
  for (let i = 0; i < ringCount; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08 + i * 0.015, 0.016, 6, 14), ringMat);
    ring.position.y = length - 0.08 - i * 0.12;
    ring.rotation.x = Math.PI * 0.5;
    group.add(ring);
  }

  let crystalGeo;
  if (vis.crystalShape === 'icosahedron') {
    crystalGeo = new THREE.IcosahedronGeometry(0.115, 0);
  } else if (vis.crystalShape === 'dodecahedron') {
    crystalGeo = new THREE.DodecahedronGeometry(0.115, 0);
  } else {
    crystalGeo = new THREE.OctahedronGeometry(0.115, 0);
  }
  const crystalMat = new THREE.MeshStandardMaterial({
    color: wandData.accentColor || 0xffd166,
    emissive: wandData.color || 0xff6b2b,
    emissiveIntensity: 1.9,
    roughness: 0.15,
    metalness: 0.12
  });
  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.position.y = length + 0.11;
  group.add(crystal);

  // Element-specific ornament
  if (vis.ornament === 'radiant_halo' || vis.ornament === 'storm_coils') {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.018, 6, 18),
      new THREE.MeshBasicMaterial({ color: wandData.accentColor || 0xffffff })
    );
    halo.position.y = length + 0.11;
    halo.rotation.x = vis.ornament === 'radiant_halo' ? 0 : Math.PI * 0.35;
    group.add(halo);
  } else if (vis.ornament === 'frost_fins' || vis.ornament === 'shadow_blades') {
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.24, 4), crystalMat);
      fin.position.set(side * 0.11, length + 0.04, 0);
      fin.rotation.z = side * -0.45;
      group.add(fin);
    }
  } else if (vis.ornament === 'vine_crown') {
    const crown = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.09, 0.018, 24, 5, 2, 3),
      new THREE.MeshStandardMaterial({ color: 0x3fa85c, roughness: 0.6 })
    );
    crown.position.y = length - 0.02;
    group.add(crown);
  }

  const tipMarker = new THREE.Object3D();
  tipMarker.position.set(0, length + 0.2, 0);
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

export function createIngredientMesh(ingredientData) {
  const group = new THREE.Group();
  const col = ingredientData.color || 0x56d67a;

  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: col,
      emissiveIntensity: 1.7,
      roughness: 0.2
    })
  );
  orb.position.y = 0.72;
  group.add(orb);

  const ringGeo = new THREE.RingGeometry(0.45, 0.62, 20);
  ringGeo.rotateX(-Math.PI * 0.5);
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.55,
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
