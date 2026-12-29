export const DRAGONS = {
  sylvaris: {
    id: 'sylvaris',
    name: 'Sylvaris',
    title: 'The Thorn-Crowned',
    biome: 'enchanted_forest',
    implemented: true,
    element: 'nature',
    weakness: 'fire',
    resistance: 'nature',
    weaknessMult: 1.35,
    resistanceMult: 0.65,
    maxHp: 900,
    moveSpeed: 5.2,
    turnSpeed: 2.7,
    scale: 1.0,
    bodyRadius: 2.6,
    colors: {
      primary: 0x2f5e3d,
      secondary: 0x1c3525,
      belly: 0x627c54,
      wingMembrane: 0x4b2a5e,
      horns: 0xcab892,
      runeGlow: 0xc76bff,
      eyes: 0xffb347
    },
    phases: [
      {
        id: 1,
        label: 'Phase I',
        hpThreshold: 1.0,
        speedMult: 1.0,
        cooldownMult: 1.0,
        meteorCount: 2,
        announcement: null
      },
      {
        id: 2,
        label: 'Phase II · Corrupted Bloom',
        hpThreshold: 0.5,
        speedMult: 1.24,
        cooldownMult: 0.76,
        meteorCount: 4,
        announcement: 'Sylvaris awakens the Corrupted Bloom!'
      }
    ],
    attacks: {
      bramble_breath: {
        id: 'bramble_breath',
        label: 'Corrupted Bramble Breath',
        type: 'cone',
        minRange: 3.5,
        maxRange: 15.5,
        coneAngle: 0.68,
        telegraphTime: 1.15,
        activeTime: 0.75,
        damage: 19,
        cooldown: 5.4,
        warningColor: 0xd96bff
      },
      tail_sweep: {
        id: 'tail_sweep',
        label: 'Thorn Tail Sweep',
        type: 'ring',
        minRange: 0,
        maxRange: 7.4,
        radius: 7.6,
        telegraphTime: 0.85,
        activeTime: 0.3,
        damage: 22,
        cooldown: 4.4,
        warningColor: 0xff6b57
      },
      spore_meteor: {
        id: 'spore_meteor',
        label: 'Blight Spore Barrage',
        type: 'meteors',
        minRange: 6.0,
        maxRange: 28.0,
        radius: 3.3,
        telegraphTime: 1.35,
        activeTime: 0.35,
        damage: 24,
        cooldown: 6.4,
        warningColor: 0xbf5eff
      },
      wing_lunge: {
        id: 'wing_lunge',
        label: 'Predator Lunge',
        type: 'lunge',
        minRange: 8.0,
        maxRange: 21.0,
        lungeDistance: 13.5,
        hitWidth: 3.6,
        telegraphTime: 1.0,
        activeTime: 0.55,
        damage: 21,
        cooldown: 6.8,
        warningColor: 0xff9f43
      }
    }
  },
  kryovex: {
    id: 'kryovex',
    name: 'Kryovex',
    title: 'The Frostbound Sovereign',
    biome: 'glacier',
    implemented: false,
    element: 'frost',
    weakness: 'fire',
    resistance: 'frost',
    maxHp: 1150
  },
  ignis_mor: {
    id: 'ignis_mor',
    name: 'Ignis-Mor',
    title: 'Caldera Tyrant',
    biome: 'volcano',
    implemented: false,
    element: 'fire',
    weakness: 'frost',
    resistance: 'fire',
    maxHp: 1350
  },
  thalassar: {
    id: 'thalassar',
    name: 'Thalassar',
    title: 'Keeper of the Drowned Choir',
    biome: 'sunken_ruins',
    implemented: false,
    element: 'nature',
    weakness: 'storm',
    resistance: 'frost',
    maxHp: 1550
  },
  voltara: {
    id: 'voltara',
    name: 'Voltara',
    title: 'Tempest Matriarch',
    biome: 'storm_peaks',
    implemented: false,
    element: 'storm',
    weakness: 'nature',
    resistance: 'storm',
    maxHp: 1750
  },
  nyxarion: {
    id: 'nyxarion',
    name: 'Nyxarion',
    title: 'Vessel of the Broken Seal',
    biome: 'void_citadel',
    implemented: false,
    element: 'shadow',
    weakness: 'light',
    resistance: 'shadow',
    maxHp: 2100
  }
};
