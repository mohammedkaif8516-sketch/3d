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

    this.applyPreset(presetConfig);
  }

  _buildComposer() {
    if (this.composer) return;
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
    if (this.useComposer && !this.composer) {
      this._buildComposer();
    }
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
