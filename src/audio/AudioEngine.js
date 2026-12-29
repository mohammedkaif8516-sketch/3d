export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.volume = 0.7;
    this.ambientNodes = null;
    this.currentAmbientBiome = null;
    this.desiredAmbientBiome = null;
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
    if (this.volume > 0.001 && !this.ambientNodes && this.desiredAmbientBiome) {
      this.startAmbient(this.desiredAmbientBiome);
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

    const elemFreqMap = {
      fire: isSpecial ? 240 : 410,
      frost: isSpecial ? 620 : 780,
      storm: isSpecial ? 320 : 590,
      nature: isSpecial ? 350 : 490,
      shadow: isSpecial ? 190 : 300,
      light: isSpecial ? 520 : 720
    };
    const baseFreq = elemFreqMap[element] || 460;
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

    if (type === 'donut') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.42);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.46);
    } else if (type === 'cross') {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(72, now + 0.46);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(980, now);
      filter.Q.value = 1.4;
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (type === 'orb_fan') {
      [440, 554.37, 659.25].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const t = now + idx * 0.04;
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.72, t + 0.18);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.22);
      });
    }

    const duration = type === 'cone' ? 0.55 : type === 'cross' ? 0.44 : 0.32;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(type === 'meteors' ? 750 : type === 'donut' ? 1600 : 1200, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(type === 'orb_fan' ? 0.12 : 0.24, now);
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

  startAmbient(biomeId = 'enchanted_forest') {
    this.desiredAmbientBiome = biomeId;
    this.unlock();
    if (!this._ensureReady()) return;
    if (this.ambientNodes && this.currentAmbientBiome === biomeId) return;
    if (this.ambientNodes) this.stopAmbient(false);

    const profiles = {
      enchanted_forest: { f1: 73.42, f2: 110.0, t1: 'sine', t2: 'triangle', cutoff: 260, vol: 0.042, noiseVol: 0, noiseFreq: 600 },
      glacier: { f1: 146.83, f2: 220.0, t1: 'sine', t2: 'sine', cutoff: 420, vol: 0.028, noiseVol: 0.018, noiseFreq: 1350 },
      volcano: { f1: 55.0, f2: 82.41, t1: 'triangle', t2: 'sawtooth', cutoff: 175, vol: 0.046, noiseVol: 0.024, noiseFreq: 180 },
      sunken_ruins: { f1: 65.41, f2: 98.0, t1: 'sine', t2: 'sine', cutoff: 210, vol: 0.044, noiseVol: 0.014, noiseFreq: 360 },
      storm_peaks: { f1: 82.41, f2: 123.47, t1: 'triangle', t2: 'sine', cutoff: 290, vol: 0.032, noiseVol: 0.028, noiseFreq: 1050 },
      void_citadel: { f1: 69.3, f2: 98.0, t1: 'sine', t2: 'triangle', cutoff: 340, vol: 0.042, noiseVol: 0.012, noiseFreq: 780 }
    };
    const cfg = profiles[biomeId] || profiles.enchanted_forest;
    const now = this.ctx.currentTime;
    const sources = [];

    const drone = this.ctx.createOscillator();
    const fifth = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    drone.type = cfg.t1;
    fifth.type = cfg.t2;
    drone.frequency.value = cfg.f1;
    fifth.frequency.value = cfg.f2;

    filter.type = 'lowpass';
    filter.frequency.value = cfg.cutoff;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(cfg.vol, now + 1.2);

    drone.connect(filter);
    fifth.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    drone.start(now);
    fifth.start(now);
    sources.push(drone, fifth);

    let noiseGain = null;
    if (cfg.noiseVol > 0 && this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      noise.loop = true;

      const nFilter = this.ctx.createBiquadFilter();
      nFilter.type = cfg.noiseFreq < 300 ? 'lowpass' : 'bandpass';
      nFilter.frequency.value = cfg.noiseFreq;
      nFilter.Q.value = 1.2;

      noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, now);
      noiseGain.gain.linearRampToValueAtTime(cfg.noiseVol, now + 1.4);

      noise.connect(nFilter);
      nFilter.connect(noiseGain);
      noiseGain.connect(this.masterGain);
      noise.start(now);
      sources.push(noise);
    }

    this.currentAmbientBiome = biomeId;
    this.ambientNodes = { sources, gain, noiseGain };
  }

  stopAmbient(clearDesired = true) {
    if (clearDesired) this.desiredAmbientBiome = null;
    if (!this.ambientNodes || !this.ctx) return;
    const { sources, gain, noiseGain } = this.ambientNodes;
    const now = this.ctx.currentTime;
    gain.gain.setTargetAtTime(0.0001, now, 0.22);
    if (noiseGain) noiseGain.gain.setTargetAtTime(0.0001, now, 0.22);
    setTimeout(() => {
      for (const src of sources) {
        try {
          src.stop();
        } catch {
          // Ignore already stopped sources
        }
      }
    }, 480);
    this.ambientNodes = null;
    this.currentAmbientBiome = null;
  }

  playPickup() {
    this.unlock();
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    [587.33, 880].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.06);
      gain.gain.setValueAtTime(0.11, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.17);
    });
  }

  playBrew() {
    this.unlock();
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    [340, 460, 620].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.07;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.35, t + 0.11);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  playDrink() {
    this.unlock();
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.18);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playTeleport() {
    this.unlock();
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.2);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playReflect() {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    [660, 990, 1320].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.03);
      gain.gain.setValueAtTime(0.12, now + i * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.03 + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.03);
      osc.stop(now + i * 0.03 + 0.24);
    });
  }

  playThunder() {
    if (!this._ensureReady() || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.exponentialRampToValueAtTime(65, now + 1.15);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 1.3);
  }

  playCritChime() {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77, now);
    osc.frequency.exponentialRampToValueAtTime(1479.98, now + 0.11);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playPortalUnlock() {
    this.unlock();
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    [392.0, 523.25, 659.25, 783.99].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.08;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  playLoreChime() {
    this.unlock();
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 987.77].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  playHazardWarn() {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.36);
  }
}
