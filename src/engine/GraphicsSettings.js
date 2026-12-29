export const GRAPHICS_PRESETS = {
  low: {
    id: 'low',
    label: 'Low',
    description: 'Best for phones & integrated GPUs · 0.70x scale, no shadows/bloom/extra point lights, streamlined particles.',
    resolutionScale: 0.7,
    maxDpr: 1.0,
    shadows: false,
    shadowMapSize: 512,
    particlesMax: 120,
    particleScale: 0.4,
    bloom: false,
    bloomStrength: 0,
    bloomThreshold: 0.9,
    bloomRadius: 0.2,
    drawDistance: 90,
    fogNear: 26,
    fogFar: 78,
    vegetationDensity: 0.3,
    dynamicLights: false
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
    vegetationDensity: 0.72,
    dynamicLights: true
  },
  high: {
    id: 'high',
    label: 'High',
    description: 'Full visual fidelity · Native sharpness, crisp 2048px shadows, dense scenery & full spell bloom.',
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
    vegetationDensity: 1.0,
    dynamicLights: true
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
