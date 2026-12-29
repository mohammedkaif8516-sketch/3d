## Phase 1 Files (Part 2 of 3: Core Engine, Audio, Input, Camera, Particles & Procedural Assets)

### `src/engine/GraphicsSettings.js`

```javascript
export const GRAPHICS_PRESETS = {
  low: {
    id: 'low',
    label: 'Low',
    description: 'Best for phones & integrated GPUs · 0.75x scale, no shadows or bloom, reduced foliage & particles.',
    resolutionScale: 0.75,
    maxDpr: 1.0,
    shadows: false,
    shadowMapSize: 512,
    particlesMax: 160,
    particleScale: 0.45,
    bloom: false,
    bloomStrength: 0,
    bloomThreshold: 0.9,
    bloomRadius: 0.2,
    drawDistance: 95,
    fogNear: 28,
    fogFar: 82,
    vegetationDensity: 0.35
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    description: 'Balanced 60 FPS for laptops · 1.0x scale, soft shadows, moderate particles, subtle bloom.',
    resolutionScale: 1.0,
    maxDpr: 1.5,
    shadows: true,
    shadowMapSize: 1024,
    particlesMax: 360,
    particleScale: 0.8,
    bloom: true,
    bloomStrength: 0.28,
    bloomThreshold: 0.82,
    bloomRadius: 0.35,
    drawDistance: 140,
    fogNear: 40,
    fogFar: 120,
    vegetationDensity: 0.72
  },
  high: {
    id: 'high',
    label: 'High',
    description: 'Full visual fidelity · Native sharpness, crisp 2048px shadows, dense forest & full spell bloom.',
    resolutionScale: 1.0,
    maxDpr: 2.0,
    shadows: true,
    shadowMapSize: 2048,
    particlesMax: 650,
    particleScale: 1.0,
    bloom: true,
    bloomStrength: 0.4,
    bloomThreshold: 0.76,
    bloomRadius: 0.48,
    drawDistance: 190,
    fogNear: 52,
    fogFar: 165,
    vegetationDensity: 1.0
  }
};

export function getPresetConfig(presetId) {
  return GRAPHICS_PRESETS[presetId] || GRAPHICS_PRESETS.medium;
}

export function detectDefaultPreset() {
  const isTouch =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0);
  const smallScreen =
    typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 720;
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const memory = typeof navigator !== 'undefined' ? navigator.deviceMemory || 4 : 4;

  let isSoftwareOrWeakGpu = false;
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const rendererStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '').toLowerCase();
        if (
          rendererStr.includes('swiftshader') ||
          rendererStr.includes('llvmpipe') ||
          rendererStr.includes('software') ||
          rendererStr.includes('mali-4') ||
          rendererStr.includes('adreno 3') ||
          rendererStr.includes('adreno 4')
        ) {
          isSoftwareOrWeakGpu = true;
        }
      }
      const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
      if (maxTex <= 2048) {
        isSoftwareOrWeakGpu = true;
      }
    }
  } catch {
    // Ignore probe errors and fall back to hardware heuristics
  }

  if (isSoftwareOrWeakGpu || (isTouch && smallScreen) || memory <= 4 || cores <= 4) {
    return 'low';
  }
  if (!isTouch && cores >= 8 && memory >= 8 && window.innerWidth >= 1200) {
    return 'high';
  }
  return 'medium';
}

```

### `src/engine/SaveManager.js`

```javascript
import { detectDefaultPreset } from './GraphicsSettings.js';

const STORAGE_KEY = 'runewing_save_v1';
const SAVE_VERSION = 1;

export class SaveManager {
  constructor() {
    this.storageAvailable = this._checkStorage();
  }

  _checkStorage() {
    try {
      const testKey = '__runewing_test__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }

  createDefaultState(presetOverride = null) {
    const preset = presetOverride || detectDefaultPreset();
    return {
      version: SAVE_VERSION,
      hasStarted: false,
      difficulty: 'normal',
      settings: {
        graphicsPreset: preset,
        volume: 0.7,
        screenShake: true,
        showFps: false,
        forceTouchControls: false
      },
      player: {
        unlockedWands: ['embertwig'],
        equippedWand: 'embertwig',
        wandLevels: { embertwig: 1 },
        essence: 0,
        unlockedRunes: [],
        socketedRunes: { embertwig: [null, null] },
        ingredients: {},
        potions: {}
      },
      progress: {
        currentLevelId: 'forest_boss_1',
        completedLevels: [],
        shards: [],
        loreFound: [],
        victories: 0,
        bestTimes: {},
        ending: null
      },
      updatedAt: Date.now()
    };
  }

  load() {
    const fallback = this.createDefaultState();
    if (!this.storageAvailable) return fallback;

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        this.save(fallback);
        return fallback;
      }
      const parsed = JSON.parse(raw);
      return this._mergeWithDefaults(fallback, parsed);
    } catch {
      return fallback;
    }
  }

  _mergeWithDefaults(defaults, saved) {
    if (!saved || typeof saved !== 'object') return defaults;
    return {
      ...defaults,
      ...saved,
      version: SAVE_VERSION,
      settings: {
        ...defaults.settings,
        ...(saved.settings || {})
      },
      player: {
        ...defaults.player,
        ...(saved.player || {}),
        wandLevels: {
          ...defaults.player.wandLevels,
          ...((saved.player && saved.player.wandLevels) || {})
        },
        socketedRunes: {
          ...defaults.player.socketedRunes,
          ...((saved.player && saved.player.socketedRunes) || {})
        }
      },
      progress: {
        ...defaults.progress,
        ...(saved.progress || {}),
        bestTimes: {
          ...defaults.progress.bestTimes,
          ...((saved.progress && saved.progress.bestTimes) || {})
        }
      }
    };
  }

  save(state) {
    if (!this.storageAvailable) return false;
    try {
      const payload = {
        ...state,
        version: SAVE_VERSION,
        updatedAt: Date.now()
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  reset(preserveSettings = true, currentState = null) {
    const preset = preserveSettings && currentState ? currentState.settings.graphicsPreset : null;
    const fresh = this.createDefaultState(preset);
    if (preserveSettings && currentState && currentState.settings) {
      fresh.settings = { ...fresh.settings, ...currentState.settings };
    }
    if (this.storageAvailable) {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore removal errors
      }
    }
    this.save(fresh);
    return fresh;
  }

  hasProgress(state) {
    if (!state) return false;
    return Boolean(
      state.hasStarted ||
      (state.progress && state.progress.victories > 0) ||
      (state.player && state.player.essence > 0)
    );
  }
}

```

### `src/audio/AudioEngine.js`

```javascript
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.volume = 0.7;
    this.ambientNodes = null;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this._createNoiseBuffer(1.5);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  _createNoiseBuffer(seconds) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _ensureReady() {
    if (!this.ctx || !this.masterGain) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.volume > 0.001;
  }

  playUiClick() {
    this.unlock();
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.055);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  playCast(element = 'fire', isSpecial = false) {
    this.unlock();
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;

    // Harmonic spell core
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isSpecial ? 'sawtooth' : 'triangle';

    const baseFreq = element === 'fire' ? (isSpecial ? 240 : 410) : 480;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(isSpecial ? 95 : 190, now + (isSpecial ? 0.34 : 0.16));

    gain.gain.setValueAtTime(isSpecial ? 0.22 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isSpecial ? 0.36 : 0.17));

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isSpecial ? 1900 : 2400, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + (isSpecial ? 0.34 : 0.15));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (isSpecial ? 0.38 : 0.18));

    // Whoosh noise burst
    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const nFilter = this.ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.setValueAtTime(isSpecial ? 900 : 1400, now);
      nFilter.Q.value = 1.4;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(isSpecial ? 0.18 : 0.09, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + (isSpecial ? 0.32 : 0.14));

      noise.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + (isSpecial ? 0.35 : 0.16));
    }
  }

  playImpact(isSpecial = false, isWeakness = false) {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isSpecial ? 170 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + (isSpecial ? 0.28 : 0.14));

    gain.gain.setValueAtTime(isSpecial ? 0.28 : 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isSpecial ? 0.3 : 0.15));

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (isSpecial ? 0.32 : 0.16));

    if (isWeakness) {
      const chime = this.ctx.createOscillator();
      const cGain = this.ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(660, now);
      chime.frequency.exponentialRampToValueAtTime(990, now + 0.12);
      cGain.gain.setValueAtTime(0.08, now);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      chime.connect(cGain);
      cGain.connect(this.masterGain);
      chime.start(now);
      chime.stop(now + 0.15);
    }
  }

  playDodge() {
    this.unlock();
    if (!this._ensureReady() || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + 0.14);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.2);
  }

  playPlayerHit() {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.22);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playDragonTelegraph() {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.35);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  playDragonRoar() {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.8);
    osc2.frequency.setValueAtTime(175, now);
    osc2.frequency.exponentialRampToValueAtTime(88, now + 0.8);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.82);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.88);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.9);
    osc2.stop(now + 0.9);
  }

  playDragonAttack(type = 'cone') {
    if (!this._ensureReady() || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const duration = type === 'cone' ? 0.55 : 0.32;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(type === 'meteors' ? 750 : 1200, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + duration + 0.04);
  }

  playPhaseShift() {
    this.playDragonRoar();
  }

  playVictory() {
    if (!this._ensureReady()) return;
    const notes = [392.0, 493.88, 587.33, 783.99];
    const now = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.11;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  playDefeat() {
    if (!this._ensureReady()) return;
    const notes = [329.63, 293.66, 246.94, 196.0];
    const now = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.14;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  startAmbient() {
    this.unlock();
    if (!this._ensureReady() || this.ambientNodes) return;

    const now = this.ctx.currentTime;
    const drone = this.ctx.createOscillator();
    const fifth = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    drone.type = 'sine';
    fifth.type = 'triangle';
    drone.frequency.value = 73.42; // D2
    fifth.frequency.value = 110.0; // A2

    filter.type = 'lowpass';
    filter.frequency.value = 260;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 1.4);

    drone.connect(filter);
    fifth.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    drone.start(now);
    fifth.start(now);
    this.ambientNodes = { drone, fifth, gain };
  }

  stopAmbient() {
    if (!this.ambientNodes || !this.ctx) return;
    const { drone, fifth, gain } = this.ambientNodes;
    const now = this.ctx.currentTime;
    gain.gain.setTargetAtTime(0.0001, now, 0.25);
    setTimeout(() => {
      try {
        drone.stop();
        fifth.stop();
      } catch {
        // Ignore already stopped oscillators
      }
    }, 500);
    this.ambientNodes = null;
  }
}

```

### `src/engine/Renderer.js`

```javascript
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export class Renderer {
  constructor(canvas, scene, camera, presetConfig) {
    this.canvas = canvas;
    this.scene = scene;
    this.camera = camera;
    this.preset = presetConfig;

    this.webgl = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.webgl.outputColorSpace = THREE.SRGBColorSpace;
    this.webgl.toneMapping = THREE.ACESFilmicToneMapping;
    this.webgl.toneMappingExposure = 1.05;
    this.webgl.shadowMap.type = THREE.PCFSoftShadowMap;

    this.composer = null;
    this.bloomPass = null;
    this.useComposer = false;

    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.currentFps = 60;

    this._buildComposer();
    this.applyPreset(presetConfig);
  }

  _buildComposer() {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);

    this.composer = new EffectComposer(this.webgl);
    const renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      this.preset.bloomStrength,
      this.preset.bloomRadius,
      this.preset.bloomThreshold
    );
    const outputPass = new OutputPass();

    this.composer.addPass(renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(outputPass);
  }

  applyPreset(presetConfig) {
    this.preset = presetConfig;

    const dpr = Math.min(window.devicePixelRatio || 1, presetConfig.maxDpr) * presetConfig.resolutionScale;
    this.webgl.setPixelRatio(Math.max(0.5, dpr));

    const prevShadows = this.webgl.shadowMap.enabled;
    this.webgl.shadowMap.enabled = Boolean(presetConfig.shadows);
    if (prevShadows !== this.webgl.shadowMap.enabled) {
      this.webgl.shadowMap.needsUpdate = true;
      this.scene.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => { m.needsUpdate = true; });
          } else {
            obj.material.needsUpdate = true;
          }
        }
      });
    }

    this.useComposer = Boolean(presetConfig.bloom);
    if (this.bloomPass) {
      this.bloomPass.strength = presetConfig.bloomStrength;
      this.bloomPass.radius = presetConfig.bloomRadius;
      this.bloomPass.threshold = presetConfig.bloomThreshold;
    }

    this.camera.far = presetConfig.drawDistance;
    this.camera.updateProjectionMatrix();

    if (this.scene.fog && this.scene.fog.isFog) {
      this.scene.fog.near = presetConfig.fogNear;
      this.scene.fog.far = presetConfig.fogFar;
    }

    this.resize();
  }

  resize() {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, this.preset.maxDpr) * this.preset.resolutionScale;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.webgl.setPixelRatio(Math.max(0.5, dpr));
    this.webgl.setSize(width, height, false);

    if (this.composer) {
      this.composer.setPixelRatio(Math.max(0.5, dpr));
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
    }
  }

  render(dt) {
    this.fpsAccum += dt;
    this.fpsFrames += 1;
    if (this.fpsAccum >= 0.4) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    if (this.useComposer && this.composer) {
      this.composer.render();
    } else {
      this.webgl.render(this.scene, this.camera);
    }
  }

  getFps() {
    return this.currentFps;
  }

  dispose() {
    if (this.composer) {
      this.composer.dispose();
    }
    this.webgl.dispose();
  }
}

```

### `src/engine/InputManager.js`

```javascript
export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();

    this.moveX = 0;
    this.moveZ = 0;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;

    this.aimYawDelta = 0;
    this.aimPitchDelta = 0;

    this.mouseNdc = { x: 0, y: 0 };
    this.mouseScreen = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };

    this.primaryHeld = false;
    this.primaryPressed = false;
    this.specialPressed = false;
    this.dodgePressed = false;
    this.lockTogglePressed = false;
    this.pausePressed = false;

    this.gameplayActive = false;
    this.isTouchDevice =
      'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
    this.forceTouchControls = false;

    this._joyTouchId = null;
    this._joyOrigin = { x: 0, y: 0 };
    this._camTouchId = null;
    this._camLast = { x: 0, y: 0 };
    this._mouseDragActive = false;
    this._mouseLast = { x: 0, y: 0 };

    this._bindDomElements();
    this._bindKeyboardMouse();
    this._bindTouchControls();
  }

  _bindDomElements() {
    this.mobileRoot = document.getElementById('mobile-controls');
    this.joyZone = document.getElementById('touch-joystick-zone');
    this.joyKnob = document.getElementById('touch-joystick-knob');
    this.btnTouchPrimary = document.getElementById('btn-touch-primary');
    this.btnTouchSpecial = document.getElementById('btn-touch-special');
    this.btnTouchDodge = document.getElementById('btn-touch-dodge');
    this.btnTouchLock = document.getElementById('btn-touch-lock');
  }

  _bindKeyboardMouse() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        this.pausePressed = true;
        return;
      }
      if (!this.gameplayActive) return;

      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        if (e.code === 'Space' || e.code === 'ShiftLeft') this.dodgePressed = true;
        if (e.code === 'KeyQ' || e.code === 'KeyE') this.specialPressed = true;
        if (e.code === 'Tab' || e.code === 'KeyF') this.lockTogglePressed = true;
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.primaryHeld = false;
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('mousemove', (e) => {
      this.mouseScreen.x = e.clientX;
      this.mouseScreen.y = e.clientY;
      this.mouseNdc.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      this.mouseNdc.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;

      if (this.gameplayActive && this._mouseDragActive) {
        const dx = e.clientX - this._mouseLast.x;
        const dy = e.clientY - this._mouseLast.y;
        this.aimYawDelta -= dx * 0.0055;
        this.aimPitchDelta += dy * 0.004;
      }
      this._mouseLast.x = e.clientX;
      this._mouseLast.y = e.clientY;
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.gameplayActive) return;
      if (e.button === 0) {
        this.primaryHeld = true;
        this.primaryPressed = true;
      } else if (e.button === 2) {
        this.specialPressed = true;
      } else if (e.button === 1) {
        this._mouseDragActive = true;
        this._mouseLast.x = e.clientX;
        this._mouseLast.y = e.clientY;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.primaryHeld = false;
      if (e.button === 1) this._mouseDragActive = false;
    });
  }

  _bindTouchControls() {
    if (this.joyZone && this.joyKnob) {
      const maxRadius = 40;

      const updateKnob = (clientX, clientY) => {
        const dx = clientX - this._joyOrigin.x;
        const dy = clientY - this._joyOrigin.y;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(dist, maxRadius);
        const angle = Math.atan2(dy, dx);
        const nx = dist > 4 ? (Math.cos(angle) * clamped) / maxRadius : 0;
        const ny = dist > 4 ? (Math.sin(angle) * clamped) / maxRadius : 0;

        this.touchMoveX = nx;
        this.touchMoveZ = ny;
        this.joyKnob.style.transform = `translate(calc(-50% + ${nx * maxRadius}px), calc(-50% + ${ny * maxRadius}px))`;
      };

      this.joyZone.addEventListener('touchstart', (e) => {
        if (!this.gameplayActive) return;
        e.preventDefault();
        const t = e.changedTouches[0];
        this._joyTouchId = t.identifier;
        const rect = this.joyZone.getBoundingClientRect();
        this._joyOrigin.x = rect.left + rect.width * 0.5;
        this._joyOrigin.y = rect.top + rect.height * 0.5;
        updateKnob(t.clientX, t.clientY);
      }, { passive: false });

      this.joyZone.addEventListener('touchmove', (e) => {
        if (this._joyTouchId === null) return;
        for (const t of e.changedTouches) {
          if (t.identifier === this._joyTouchId) {
            e.preventDefault();
            updateKnob(t.clientX, t.clientY);
            break;
          }
        }
      }, { passive: false });

      const endJoy = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === this._joyTouchId) {
            this._joyTouchId = null;
            this.touchMoveX = 0;
            this.touchMoveZ = 0;
            this.joyKnob.style.transform = 'translate(-50%, -50%)';
            break;
          }
        }
      };

      this.joyZone.addEventListener('touchend', endJoy);
      this.joyZone.addEventListener('touchcancel', endJoy);
    }

    // Touch camera orbit on open canvas space
    this.canvas.addEventListener('touchstart', (e) => {
      if (!this.gameplayActive) return;
      if (this._camTouchId !== null) return;
      const t = e.changedTouches[0];
      this._camTouchId = t.identifier;
      this._camLast.x = t.clientX;
      this._camLast.y = t.clientY;
    }, { passive: true });

    this.canvas.addEventListener('touchmove', (e) => {
      if (!this.gameplayActive || this._camTouchId === null) return;
      for (const t of e.changedTouches) {
        if (t.identifier === this._camTouchId) {
          const dx = t.clientX - this._camLast.x;
          const dy = t.clientY - this._camLast.y;
          this.aimYawDelta -= dx * 0.0065;
          this.aimPitchDelta += dy * 0.004;
          this._camLast.x = t.clientX;
          this._camLast.y = t.clientY;
          break;
        }
      }
    }, { passive: true });

    const endCam = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this._camTouchId) {
          this._camTouchId = null;
          break;
        }
      }
    };
    this.canvas.addEventListener('touchend', endCam);
    this.canvas.addEventListener('touchcancel', endCam);

    // Touch action buttons
    if (this.btnTouchPrimary) {
      const startPrimary = (e) => {
        e.preventDefault();
        if (!this.gameplayActive) return;
        this.primaryHeld = true;
        this.primaryPressed = true;
      };
      const stopPrimary = () => {
        this.primaryHeld = false;
      };
      this.btnTouchPrimary.addEventListener('touchstart', startPrimary, { passive: false });
      this.btnTouchPrimary.addEventListener('touchend', stopPrimary);
      this.btnTouchPrimary.addEventListener('touchcancel', stopPrimary);
      this.btnTouchPrimary.addEventListener('mousedown', startPrimary);
      window.addEventListener('mouseup', stopPrimary);
    }

    if (this.btnTouchSpecial) {
      const triggerSpecial = (e) => {
        e.preventDefault();
        if (this.gameplayActive) this.specialPressed = true;
      };
      this.btnTouchSpecial.addEventListener('touchstart', triggerSpecial, { passive: false });
      this.btnTouchSpecial.addEventListener('click', triggerSpecial);
    }

    if (this.btnTouchDodge) {
      const triggerDodge = (e) => {
        e.preventDefault();
        if (this.gameplayActive) this.dodgePressed = true;
      };
      this.btnTouchDodge.addEventListener('touchstart', triggerDodge, { passive: false });
      this.btnTouchDodge.addEventListener('click', triggerDodge);
    }

    if (this.btnTouchLock) {
      const triggerLock = (e) => {
        e.preventDefault();
        if (this.gameplayActive) this.lockTogglePressed = true;
      };
      this.btnTouchLock.addEventListener('touchstart', triggerLock, { passive: false });
      this.btnTouchLock.addEventListener('click', triggerLock);
    }
  }

  setGameplayActive(active) {
    this.gameplayActive = active;
    if (!active) {
      this.keys.clear();
      this.primaryHeld = false;
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
      if (this.joyKnob) {
        this.joyKnob.style.transform = 'translate(-50%, -50%)';
      }
    }
    this.updateTouchVisibility(this.forceTouchControls);
  }

  updateTouchVisibility(forceTouch) {
    this.forceTouchControls = Boolean(forceTouch);
    if (!this.mobileRoot) return;
    const shouldShow = this.gameplayActive && (this.isTouchDevice || this.forceTouchControls);
    this.mobileRoot.classList.toggle('hidden', !shouldShow);
  }

  sampleMovement() {
    let kx = 0;
    let kz = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kz += 1;

    // Keyboard camera yaw helpers (J / L)
    if (this.keys.has('KeyJ')) this.aimYawDelta += 0.032;
    if (this.keys.has('KeyL')) this.aimYawDelta -= 0.032;

    const combinedX = Math.abs(this.touchMoveX) > 0.05 ? this.touchMoveX : kx;
    const combinedZ = Math.abs(this.touchMoveZ) > 0.05 ? this.touchMoveZ : kz;
    const len = Math.hypot(combinedX, combinedZ);

    if (len > 1) {
      this.moveX = combinedX / len;
      this.moveZ = combinedZ / len;
    } else {
      this.moveX = combinedX;
      this.moveZ = combinedZ;
    }
  }

  consumeFrameActions() {
    const actions = {
      primaryPressed: this.primaryPressed,
      primaryHeld: this.primaryHeld,
      specialPressed: this.specialPressed,
      dodgePressed: this.dodgePressed,
      lockTogglePressed: this.lockTogglePressed,
      pausePressed: this.pausePressed,
      aimYawDelta: this.aimYawDelta,
      aimPitchDelta: this.aimPitchDelta
    };

    this.primaryPressed = false;
    this.specialPressed = false;
    this.dodgePressed = false;
    this.lockTogglePressed = false;
    this.pausePressed = false;
    this.aimYawDelta = 0;
    this.aimPitchDelta = 0;

    return actions;
  }
}

```

### `src/engine/CameraRig.js`

```javascript
import * as THREE from 'three';

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.yaw = 0;
    this.pitch = 0.42;
    this.distance = 13.5;

    this.currentPos = new THREE.Vector3(0, 8, 26);
    this.currentLookAt = new THREE.Vector3(0, 1.8, 0);
    this.desiredPos = new THREE.Vector3();
    this.desiredLookAt = new THREE.Vector3();

    this.shakeTime = 0;
    this.shakeDuration = 0.001;
    this.shakeIntensity = 0;
    this.screenShakeEnabled = true;

    this._raycaster = new THREE.Raycaster();
    this._aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.4);
    this._hitPoint = new THREE.Vector3();
    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);
  }

  setScreenShakeEnabled(enabled) {
    this.screenShakeEnabled = Boolean(enabled);
    if (!this.screenShakeEnabled) {
      this.shakeTime = 0;
    }
  }

  addShake(intensity = 0.35, duration = 0.25) {
    if (!this.screenShakeEnabled) return;
    if (intensity >= this.shakeIntensity || this.shakeTime <= 0) {
      this.shakeIntensity = intensity;
      this.shakeDuration = Math.max(0.05, duration);
      this.shakeTime = this.shakeDuration;
    }
  }

  snapTo(playerPos, targetPos = null) {
    if (targetPos) {
      const dx = targetPos.x - playerPos.x;
      const dz = targetPos.z - playerPos.z;
      this.yaw = Math.atan2(-dx, -dz);
    } else {
      this.yaw = 0;
    }
    this.pitch = 0.42;
    this._computeDesired(playerPos, targetPos);
    this.currentPos.copy(this.desiredPos);
    this.currentLookAt.copy(this.desiredLookAt);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLookAt);
  }

  _computeDesired(playerPos, lockTargetPos) {
    const horizDist = Math.cos(this.pitch) * this.distance;
    const vertDist = Math.sin(this.pitch) * this.distance + 2.4;

    this.desiredPos.set(
      playerPos.x + Math.sin(this.yaw) * horizDist,
      playerPos.y + vertDist,
      playerPos.z + Math.cos(this.yaw) * horizDist
    );

    if (lockTargetPos) {
      this.desiredLookAt.set(
        playerPos.x * 0.62 + lockTargetPos.x * 0.38,
        playerPos.y * 0.55 + (lockTargetPos.y + 1.8) * 0.45,
        playerPos.z * 0.62 + lockTargetPos.z * 0.38
      );
    } else {
      this.desiredLookAt.set(
        playerPos.x - Math.sin(this.yaw) * 4.0,
        playerPos.y + 2.1,
        playerPos.z - Math.cos(this.yaw) * 4.0
      );
    }
  }

  update(dt, playerPos, lockTargetPos, yawDelta, pitchDelta, isMenuOrbit = false) {
    if (isMenuOrbit) {
      this.yaw += dt * 0.18;
      this.pitch = 0.34;
      this._computeDesired(new THREE.Vector3(0, 1.5, 0), null);
      this.desiredPos.multiplyScalar(1.45);
      this.currentPos.lerp(this.desiredPos, 1 - Math.exp(-3 * dt));
      this.currentLookAt.lerp(new THREE.Vector3(0, 3.0, -4), 1 - Math.exp(-3 * dt));
      this.camera.position.copy(this.currentPos);
      this.camera.lookAt(this.currentLookAt);
      return;
    }

    if (lockTargetPos) {
      const dx = lockTargetPos.x - playerPos.x;
      const dz = lockTargetPos.z - playerPos.z;
      const targetYaw = Math.atan2(-dx, -dz);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * (1 - Math.exp(-5.5 * dt));
    } else {
      this.yaw += yawDelta;
    }

    this.pitch = THREE.MathUtils.clamp(this.pitch + pitchDelta, 0.22, 0.85);
    this._computeDesired(playerPos, lockTargetPos);

    const smooth = 1 - Math.exp(-8.5 * dt);
    this.currentPos.lerp(this.desiredPos, smooth);
    this.currentLookAt.lerp(this.desiredLookAt, smooth);

    this.camera.position.copy(this.currentPos);

    if (this.shakeTime > 0 && this.screenShakeEnabled) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const decay = this.shakeTime / this.shakeDuration;
      const mag = this.shakeIntensity * decay;
      this.camera.position.x += (Math.random() - 0.5) * mag * 2;
      this.camera.position.y += (Math.random() - 0.5) * mag * 1.6;
      this.camera.position.z += (Math.random() - 0.5) * mag * 2;
    }

    this.camera.lookAt(this.currentLookAt);
  }

  getMovementBasis() {
    this._forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
    this._right.crossVectors(this._forward, this._up).normalize();
    return { forward: this._forward, right: this._right };
  }

  getAimPoint(playerPos, mouseNdc, lockTargetPos, isTouchActive) {
    if (lockTargetPos) {
      return new THREE.Vector3(lockTargetPos.x, lockTargetPos.y + 2.2, lockTargetPos.z);
    }

    if (isTouchActive) {
      const { forward } = this.getMovementBasis();
      return new THREE.Vector3(
        playerPos.x + forward.x * 20,
        playerPos.y + 1.6,
        playerPos.z + forward.z * 20
      );
    }

    this._raycaster.setFromCamera(mouseNdc, this.camera);
    const hit = this._raycaster.ray.intersectPlane(this._aimPlane, this._hitPoint);
    if (hit) {
      return this._hitPoint.clone();
    }
    const { forward } = this.getMovementBasis();
    return new THREE.Vector3(
      playerPos.x + forward.x * 20,
      playerPos.y + 1.5,
      playerPos.z + forward.z * 20
    );
  }

  projectToScreen(worldPos) {
    const v = worldPos.clone().project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight,
      visible: v.z >= -1 && v.z <= 1
    };
  }
}

```

### `src/engine/ParticleSystem.js`

```javascript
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

```

### `src/engine/ProceduralAssets.js`

```javascript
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
  const length = (wandData.visual && wandData.visual.length) || 1.15;

  const shaftGeo = new THREE.CylinderGeometry(0.032, 0.055, length, 8);
  const shaftMat = new THREE.MeshStandardMaterial({
    color: wandData.woodColor || 0x4e2d20,
    roughness: 0.78,
    metalness: 0.1
  });
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  shaft.position.y = length * 0.5;
  shaft.castShadow = true;
  group.add(shaft);

  // Decorative collar ring
  const ringGeo = new THREE.TorusGeometry(0.085, 0.018, 6, 14);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xd9b36c,
    roughness: 0.35,
    metalness: 0.7
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = length - 0.08;
  ring.rotation.x = Math.PI * 0.5;
  group.add(ring);

  // Glowing crystal focus tip
  const crystalGeo = new THREE.OctahedronGeometry(0.11, 0);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: wandData.accentColor || 0xffd166,
    emissive: wandData.color || 0xff6b2b,
    emissiveIntensity: 1.8,
    roughness: 0.15,
    metalness: 0.1
  });
  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.position.y = length + 0.1;
  group.add(crystal);

  const tipMarker = new THREE.Object3D();
  tipMarker.position.set(0, length + 0.18, 0);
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

```

---

**Remaining Phase 1 files (Part 3 of 3):**

* `src/world/ArenaBuilder.js`, `src/entities/Projectile.js`, `src/entities/Player.js`, `src/entities/Dragon.js`, `src/engine/GameEngine.js`, `src/ui/UIManager.js`, Phase 2/3 stubs (`InventoryUI.js`, `BrewingUI.js`, `DialogueUI.js`, `RuneSystem.js`, `PotionSystem.js`, `StorySystem.js`), `src/main.js`, plus install/run/build commands and the Phase 1 test checklist.