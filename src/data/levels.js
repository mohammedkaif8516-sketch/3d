export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    label: 'Easy',
    enemyHpMult: 0.75,
    enemyDamageMult: 0.65,
    playerDamageMult: 1.12,
    dodgeCooldownMult: 0.85,
    telegraphBonus: 0.28,
    manaRegenMult: 1.3,
    herbRespawnSec: 20
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    enemyHpMult: 1.0,
    enemyDamageMult: 1.0,
    playerDamageMult: 1.0,
    dodgeCooldownMult: 1.0,
    telegraphBonus: 0.0,
    manaRegenMult: 1.0,
    herbRespawnSec: 26
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    enemyHpMult: 1.35,
    enemyDamageMult: 1.35,
    playerDamageMult: 0.95,
    dodgeCooldownMult: 1.08,
    telegraphBonus: -0.14,
    manaRegenMult: 0.9,
    herbRespawnSec: 32
  }
};

export const BIOMES = {
  enchanted_forest: {
    id: 'enchanted_forest',
    name: 'Whispering Thicket',
    skyTop: 0x111a2c,
    skyBottom: 0x263942,
    fogColor: 0x1b2b31,
    groundColor: 0x243b2c,
    groundAccent: 0x35573c,
    ambientColor: 0x6c8c9c,
    ambientIntensity: 0.72,
    sunColor: 0xffe0b2,
    sunIntensity: 1.55,
    accentLightColor: 0xa66bff,
    weather: 'fireflies',
    treeColor: 0x274d36,
    trunkColor: 0x3d2c24,
    runeColor: 0xb774ff,
    herbs: ['sunleaf', 'dew_moss', 'sunleaf', 'dew_moss', 'frost_crystal', 'cinder_ash']
  },
  glacier: {
    id: 'glacier',
    name: 'Frostveil Shelf',
    skyTop: 0x0e1c33,
    skyBottom: 0x3b6482,
    fogColor: 0x264459,
    groundColor: 0x7aa9c4,
    groundAccent: 0xbde2f5,
    ambientColor: 0x9ec9e6,
    ambientIntensity: 0.85,
    sunColor: 0xe6f7ff,
    sunIntensity: 1.5,
    accentLightColor: 0x52d1ff,
    weather: 'snow',
    runeColor: 0x67d8ff,
    herbs: ['frost_crystal', 'frost_crystal', 'dew_moss', 'sunleaf', 'frost_crystal', 'abyss_pearl']
  },
  volcano: {
    id: 'volcano',
    name: 'Cindermaw Caldera',
    skyTop: 0x1c0d10,
    skyBottom: 0x4d1f16,
    fogColor: 0x331612,
    groundColor: 0x2c2324,
    groundAccent: 0x59271b,
    ambientColor: 0x8a5248,
    ambientIntensity: 0.74,
    sunColor: 0xffa652,
    sunIntensity: 1.6,
    accentLightColor: 0xff5a1f,
    weather: 'embers',
    runeColor: 0xff6b2b,
    herbs: ['cinder_ash', 'cinder_ash', 'sunleaf', 'dew_moss', 'cinder_ash', 'storm_feather']
  },
  sunken_ruins: {
    id: 'sunken_ruins',
    name: 'Drowned Sanctum',
    skyTop: 0x091a24,
    skyBottom: 0x17444f,
    fogColor: 0x10313b,
    groundColor: 0x25444a,
    groundAccent: 0x3e6e70,
    ambientColor: 0x62a8ad,
    ambientIntensity: 0.78,
    sunColor: 0x9ef0eb,
    sunIntensity: 1.35,
    accentLightColor: 0x3df5d6,
    weather: 'mist',
    runeColor: 0x4fd1c5,
    herbs: ['abyss_pearl', 'abyss_pearl', 'dew_moss', 'frost_crystal', 'sunleaf', 'abyss_pearl']
  },
  storm_peaks: {
    id: 'storm_peaks',
    name: 'Tempest Crags',
    skyTop: 0x121324,
    skyBottom: 0x2c3352,
    fogColor: 0x1e2238,
    groundColor: 0x373a4a,
    groundAccent: 0x505670,
    ambientColor: 0x7b82ab,
    ambientIntensity: 0.76,
    sunColor: 0xd9d4ff,
    sunIntensity: 1.45,
    accentLightColor: 0x9d73ff,
    weather: 'rain',
    runeColor: 0xc084fc,
    herbs: ['storm_feather', 'storm_feather', 'sunleaf', 'dew_moss', 'cinder_ash', 'storm_feather']
  },
  void_citadel: {
    id: 'void_citadel',
    name: 'The Void Citadel',
    skyTop: 0x090612,
    skyBottom: 0x27133d,
    fogColor: 0x170b26,
    groundColor: 0x1f192b,
    groundAccent: 0x3e2a5c,
    ambientColor: 0x7a5ea8,
    ambientIntensity: 0.68,
    sunColor: 0xe6ccff,
    sunIntensity: 1.35,
    accentLightColor: 0xe056ff,
    weather: 'void_motes',
    runeColor: 0xd977ff,
    herbs: ['sunleaf', 'dew_moss', 'frost_crystal', 'cinder_ash', 'abyss_pearl', 'storm_feather']
  }
};

export const CHAPTER_ORDER = [
  { chapter: 1, biomeId: 'enchanted_forest', subtitle: 'Enchanted Forest', levels: ['forest_exp_1', 'forest_exp_2', 'forest_boss_1'] },
  { chapter: 2, biomeId: 'glacier', subtitle: 'Frozen Shelf', levels: ['glacier_exp_1', 'glacier_exp_2', 'glacier_boss_1'] },
  { chapter: 3, biomeId: 'volcano', subtitle: 'Volcanic Caldera', levels: ['volcano_exp_1', 'volcano_exp_2', 'volcano_boss_1'] },
  { chapter: 4, biomeId: 'sunken_ruins', subtitle: 'Sunken Ruins', levels: ['ruins_exp_1', 'ruins_exp_2', 'ruins_boss_1'] },
  { chapter: 5, biomeId: 'storm_peaks', subtitle: 'Storm Peaks', levels: ['storm_exp_1', 'storm_exp_2', 'storm_boss_1'] },
  { chapter: 6, biomeId: 'void_citadel', subtitle: 'Void Citadel', levels: ['void_exp_1', 'void_exp_2', 'void_boss_1'] }
];

const EXP_PILLARS_A = [
  { x: -11, z: -4, radius: 1.35, height: 5.2 },
  { x: 11, z: -4, radius: 1.35, height: 5.2 },
  { x: -12, z: 9, radius: 1.25, height: 4.6 },
  { x: 12, z: 9, radius: 1.25, height: 4.6 }
];

const EXP_PILLARS_B = [
  { x: 0, z: 0, radius: 1.5, height: 5.8 },
  { x: -14, z: -8, radius: 1.35, height: 5.2 },
  { x: 14, z: -8, radius: 1.35, height: 5.2 },
  { x: -13, z: 10, radius: 1.3, height: 4.8 },
  { x: 13, z: 10, radius: 1.3, height: 4.8 }
];

const BOSS_PILLARS = [
  { x: -13, z: -6, radius: 1.4, height: 5.5 },
  { x: 13, z: -6, radius: 1.4, height: 5.5 },
  { x: -14, z: 9, radius: 1.3, height: 4.8 },
  { x: 14, z: 9, radius: 1.3, height: 4.8 },
  { x: 0, z: -19, radius: 1.8, height: 6.8 }
];

export const LEVELS = {
  // PHASE7_LEVELS_V2
  // Chapter 1 — Whispering Thicket
  forest_exp_1: {
    id: 'forest_exp_1',
    chapter: 1,
    biomeId: 'enchanted_forest',
    type: 'exploration',
    implemented: true,
    name: 'Sunlit Canopy Path',
    subtitle: 'Ch. I · Light Pillars in Order',
    arenaRadius: 26,
    playerSpawn: { x: 0, z: 18 },
    portalPos: { x: 0, z: -20 },
    loreId: 'lore_forest_1',
    lorePos: { x: -16, z: 2 },
    pillars: EXP_PILLARS_A,
    objective: {
      type: 'light_pillars',
      order: [
        { x: -11, z: 6 },
        { x: 11, z: -2 },
        { x: 0, z: -13 }
      ]
    },
    enemyHpScale: 1.0,
    enemyDamage: 11,
    enemies: [
      { kind: 'charger', x: -6, z: -5 },
      { kind: 'caster', x: 8, z: 3 }
    ],
    rewardEssence: 85
  },
  forest_exp_2: {
    id: 'forest_exp_2',
    chapter: 1,
    biomeId: 'enchanted_forest',
    type: 'exploration',
    implemented: true,
    name: 'Blighted Root Hollow',
    subtitle: 'Ch. I · Survive Timed Ambush',
    arenaRadius: 27,
    playerSpawn: { x: 0, z: 14 },
    portalPos: { x: 0, z: -21 },
    loreId: 'lore_forest_2',
    lorePos: { x: 16, z: -1 },
    pillars: EXP_PILLARS_B,
    objective: {
      type: 'ambush',
      duration: 42,
      waveInterval: 11,
      waveRoster: ['charger', 'shield_bearer', 'caster']
    },
    enemyHpScale: 1.08,
    enemyDamage: 12,
    enemies: [
      { kind: 'charger', x: -9, z: -8 },
      { kind: 'shield_bearer', x: 9, z: -8 },
      { kind: 'caster', x: 0, z: -14 }
    ],
    rewardEssence: 100
  },
  forest_boss_1: {
    id: 'forest_boss_1',
    chapter: 1,
    biomeId: 'enchanted_forest',
    type: 'boss',
    implemented: true,
    name: 'Clearing of Cinders',
    subtitle: 'Ch. I · Whispering Thicket Boss',
    arenaRadius: 27,
    playerSpawn: { x: 0, z: 16 },
    dragonSpawn: { x: 0, z: -10 },
    dragonId: 'sylvaris',
    pillars: BOSS_PILLARS,
    rewardEssence: 150,
    unlocksShard: 'shard_verdant',
    unlocksWand: 'glacier_spire'
  },

  // Chapter 2 — Frostveil Shelf
  glacier_exp_1: {
    id: 'glacier_exp_1',
    chapter: 2,
    biomeId: 'glacier',
    type: 'exploration',
    implemented: true,
    name: 'Rimeglass Ridge',
    subtitle: 'Ch. II · Protect the Shrine',
    arenaRadius: 26,
    playerSpawn: { x: 0, z: 15 },
    portalPos: { x: 0, z: -20 },
    loreId: 'lore_glacier_1',
    lorePos: { x: -16, z: 4 },
    pillars: EXP_PILLARS_A,
    objective: {
      type: 'protect_shrine',
      shrinePos: { x: 0, z: -2 },
      shrineHp: 220,
      waves: [
        [
          { kind: 'charger', x: -13, z: -12 },
          { kind: 'shield_bearer', x: 13, z: -12 },
          { kind: 'caster', x: 0, z: -16 }
        ],
        [
          { kind: 'charger', x: -15, z: 5 },
          { kind: 'charger', x: 15, z: 5 },
          { kind: 'caster', x: 0, z: -16 }
        ]
      ]
    },
    enemyHpScale: 1.18,
    enemyDamage: 13,
    enemies: [],
    rewardEssence: 105
  },
  glacier_exp_2: {
    id: 'glacier_exp_2',
    chapter: 2,
    biomeId: 'glacier',
    type: 'exploration',
    implemented: true,
    name: 'Frozen Choir Cavern',
    subtitle: 'Ch. II · Escort Archmage Veyra',
    arenaRadius: 27,
    playerSpawn: { x: -3, z: 18 },
    portalPos: { x: 0, z: -21 },
    loreId: 'lore_glacier_2',
    lorePos: { x: 16, z: -4 },
    pillars: EXP_PILLARS_B,
    objective: {
      type: 'escort_mentor',
      mentorHp: 210,
      startPos: { x: 0, z: 15 },
      waypoints: [
        { x: -7, z: 6 },
        { x: 7, z: -6 },
        { x: 0, z: -18 }
      ]
    },
    enemyHpScale: 1.24,
    enemyDamage: 14,
    enemies: [
      { kind: 'charger', x: -10, z: 3 },
      { kind: 'shield_bearer', x: 8, z: -5 },
      { kind: 'caster', x: -6, z: -14 },
      { kind: 'charger', x: 9, z: -13 }
    ],
    rewardEssence: 120
  },
  glacier_boss_1: {
    id: 'glacier_boss_1',
    chapter: 2,
    biomeId: 'glacier',
    type: 'boss',
    implemented: true,
    name: "Sovereign's Glacier",
    subtitle: 'Ch. II · Frostveil Shelf Boss',
    arenaRadius: 27,
    playerSpawn: { x: 0, z: 16 },
    dragonSpawn: { x: 0, z: -10 },
    dragonId: 'kryovex',
    pillars: BOSS_PILLARS,
    rewardEssence: 180,
    unlocksShard: 'shard_frost',
    unlocksWand: 'stormcaller'
  },

  // Chapter 3 — Cindermaw Caldera
  volcano_exp_1: {
    id: 'volcano_exp_1',
    chapter: 3,
    biomeId: 'volcano',
    type: 'exploration',
    implemented: true,
    name: 'Ashfall Causeway',
    subtitle: 'Ch. III · Escape Collapsing Path',
    arenaRadius: 27,
    playerSpawn: { x: 0, z: 19 },
    portalPos: { x: 0, z: -21 },
    loreId: 'lore_volcano_1',
    lorePos: { x: -12, z: -2 },
    pillars: EXP_PILLARS_A,
    objective: {
      type: 'escape_collapse',
      startZ: 25,
      endZ: -18,
      speed: 1.45
    },
    enemyHpScale: 1.3,
    enemyDamage: 15,
    enemies: [
      { kind: 'charger', x: -6, z: 4 },
      { kind: 'shield_bearer', x: 6, z: -4 },
      { kind: 'caster', x: -5, z: -13 },
      { kind: 'charger', x: 5, z: -14 }
    ],
    rewardEssence: 125
  },
  volcano_exp_2: {
    id: 'volcano_exp_2',
    chapter: 3,
    biomeId: 'volcano',
    type: 'exploration',
    implemented: true,
    name: 'Obsidian Crucible',
    subtitle: 'Ch. III · Protect the Shrine',
    arenaRadius: 27,
    playerSpawn: { x: 0, z: 16 },
    portalPos: { x: 0, z: -21 },
    loreId: 'lore_volcano_2',
    lorePos: { x: 16, z: 5 },
    pillars: EXP_PILLARS_B,
    objective: {
      type: 'protect_shrine',
      shrinePos: { x: 0, z: -1 },
      shrineHp: 240,
      waves: [
        [
          { kind: 'shield_bearer', x: -12, z: -11 },
          { kind: 'charger', x: 12, z: -11 },
          { kind: 'caster', x: 0, z: -16 }
        ],
        [
          { kind: 'shield_bearer', x: 0, z: -16 },
          { kind: 'charger', x: -14, z: 4 },
          { kind: 'caster', x: 14, z: 4 },
          { kind: 'charger', x: 10, z: -12 }
        ]
      ]
    },
    enemyHpScale: 1.38,
    enemyDamage: 16,
    enemies: [],
    rewardEssence: 140
  },
  volcano_boss_1: {
    id: 'volcano_boss_1',
    chapter: 3,
    biomeId: 'volcano',
    type: 'boss',
    implemented: true,
    name: "Tyrant's Maw",
    subtitle: 'Ch. III · Cindermaw Caldera Boss',
    arenaRadius: 28,
    playerSpawn: { x: 0, z: 16 },
    dragonSpawn: { x: 0, z: -10 },
    dragonId: 'ignis_mor',
    pillars: BOSS_PILLARS,
    rewardEssence: 210,
    unlocksShard: 'shard_ember',
    unlocksWand: 'briarheart'
  },

  // Chapter 4 — Drowned Sanctum
  ruins_exp_1: {
    id: 'ruins_exp_1',
    chapter: 4,
    biomeId: 'sunken_ruins',
    type: 'exploration',
    implemented: true,
    name: 'Tidal Colonnade',
    subtitle: 'Ch. IV · Light Choir Pillars',
    arenaRadius: 27,
    playerSpawn: { x: 0, z: 18 },
    portalPos: { x: 0, z: -20 },
    loreId: 'lore_ruins_1',
    lorePos: { x: -16, z: 2 },
    pillars: EXP_PILLARS_A,
    objective: {
      type: 'light_pillars',
      order: [
        { x: -12, z: 8 },
        { x: 12, z: 6 },
        { x: -10, z: -11 },
        { x: 10, z: -12 }
      ]
    },
    enemyHpScale: 1.45,
    enemyDamage: 16,
    enemies: [
      { kind: 'shield_bearer', x: 0, z: 2 },
      { kind: 'caster', x: -9, z: -6 },
      { kind: 'charger', x: 9, z: -7 }
    ],
    rewardEssence: 145
  },
  ruins_exp_2: {
    id: 'ruins_exp_2',
    chapter: 4,
    biomeId: 'sunken_ruins',
    type: 'exploration',
    implemented: true,
    name: 'Sunken Reliquary',
    subtitle: 'Ch. IV · Survive Flood Ambush',
    arenaRadius: 27,
    playerSpawn: { x: 0, z: 15 },
    portalPos: { x: 0, z: -21 },
    loreId: 'lore_ruins_2',
    lorePos: { x: 16, z: -3 },
    pillars: EXP_PILLARS_B,
    objective: {
      type: 'ambush',
      duration: 50,
      waveInterval: 11,
      waveRoster: ['shield_bearer', 'caster', 'charger']
    },
    enemyHpScale: 1.52,
    enemyDamage: 17,
    enemies: [
      { kind: 'shield_bearer', x: -10, z: -9 },
      { kind: 'caster', x: 10, z: -9 },
      { kind: 'charger', x: 0, z: -14 }
    ],
    rewardEssence: 160
  },
  ruins_boss_1: {
    id: 'ruins_boss_1',
    chapter: 4,
    biomeId: 'sunken_ruins',
    type: 'boss',
    implemented: true,
    name: 'The Drowned Choir',
    subtitle: 'Ch. IV · Drowned Sanctum Boss',
    arenaRadius: 28,
    playerSpawn: { x: 0, z: 16 },
    dragonSpawn: { x: 0, z: -10 },
    dragonId: 'thalassar',
    pillars: BOSS_PILLARS,
    rewardEssence: 240,
    unlocksShard: 'shard_tide',
    unlocksWand: 'umbral_needle'
  },

  // Chapter 5 — Tempest Crags
  storm_exp_1: {
    id: 'storm_exp_1',
    chapter: 5,
    biomeId: 'storm_peaks',
    type: 'exploration',
    implemented: true,
    name: 'Gale Spire Trail',
    subtitle: 'Ch. V · Escort Archmage Veyra',
    arenaRadius: 27,
    playerSpawn: { x: 3, z: 18 },
    portalPos: { x: 0, z: -20 },
    loreId: 'lore_storm_1',
    lorePos: { x: -15, z: -4 },
    pillars: EXP_PILLARS_A,
    objective: {
      type: 'escort_mentor',
      mentorHp: 230,
      startPos: { x: 0, z: 15 },
      waypoints: [
        { x: 8, z: 5 },
        { x: -8, z: -6 },
        { x: 0, z: -18 }
      ]
    },
    enemyHpScale: 1.6,
    enemyDamage: 18,
    enemies: [
      { kind: 'charger', x: 9, z: 2 },
      { kind: 'caster', x: -10, z: 0 },
      { kind: 'shield_bearer', x: -6, z: -8 },
      { kind: 'caster', x: 8, z: -14 }
    ],
    rewardEssence: 165
  },
  storm_exp_2: {
    id: 'storm_exp_2',
    chapter: 5,
    biomeId: 'storm_peaks',
    type: 'exploration',
    implemented: true,
    name: 'Fulminite Bridge',
    subtitle: 'Ch. V · Escape Collapsing Bridge',
    arenaRadius: 28,
    playerSpawn: { x: 0, z: 20 },
    portalPos: { x: 0, z: -21 },
    loreId: 'lore_storm_2',
    lorePos: { x: 13, z: 1 },
    pillars: EXP_PILLARS_B,
    objective: {
      type: 'escape_collapse',
      startZ: 26,
      endZ: -18,
      speed: 1.65
    },
    enemyHpScale: 1.68,
    enemyDamage: 19,
    enemies: [
      { kind: 'charger', x: -7, z: 6 },
      { kind: 'caster', x: 8, z: 2 },
      { kind: 'shield_bearer', x: 0, z: -7 },
      { kind: 'charger', x: -6, z: -14 },
      { kind: 'caster', x: 7, z: -15 }
    ],
    rewardEssence: 180
  },
  storm_boss_1: {
    id: 'storm_boss_1',
    chapter: 5,
    biomeId: 'storm_peaks',
    type: 'boss',
    implemented: true,
    name: "Matriarch's Eyrie",
    subtitle: 'Ch. V · Tempest Crags Boss',
    arenaRadius: 28,
    playerSpawn: { x: 0, z: 16 },
    dragonSpawn: { x: 0, z: -10 },
    dragonId: 'voltara',
    pillars: BOSS_PILLARS,
    rewardEssence: 270,
    unlocksShard: 'shard_tempest',
    unlocksWand: 'dawnweaver'
  },

  // Chapter 6 — The Void Citadel
  void_exp_1: {
    id: 'void_exp_1',
    chapter: 6,
    biomeId: 'void_citadel',
    type: 'exploration',
    implemented: true,
    name: 'Shattered Promenade',
    subtitle: 'Ch. VI · Light Seal Obelisks',
    arenaRadius: 28,
    playerSpawn: { x: 0, z: 19 },
    portalPos: { x: 0, z: -21 },
    loreId: 'lore_void_1',
    lorePos: { x: -16, z: 1 },
    pillars: EXP_PILLARS_A,
    objective: {
      type: 'light_pillars',
      order: [
        { x: -13, z: 9 },
        { x: 13, z: 9 },
        { x: -12, z: -12 },
        { x: 12, z: -12 }
      ]
    },
    enemyHpScale: 1.75,
    enemyDamage: 19,
    enemies: [
      { kind: 'shield_bearer', x: -7, z: 0 },
      { kind: 'caster', x: 8, z: 0 },
      { kind: 'charger', x: 0, z: -9 },
      { kind: 'caster', x: 0, z: -15 }
    ],
    rewardEssence: 195
  },
  void_exp_2: {
    id: 'void_exp_2',
    chapter: 6,
    biomeId: 'void_citadel',
    type: 'exploration',
    implemented: true,
    name: 'Hall of Echoing Seals',
    subtitle: 'Ch. VI · Protect the Final Shrine',
    arenaRadius: 28,
    playerSpawn: { x: 0, z: 16 },
    portalPos: { x: 0, z: -21 },
    loreId: 'lore_void_2',
    lorePos: { x: 16, z: -2 },
    pillars: EXP_PILLARS_B,
    objective: {
      type: 'protect_shrine',
      shrinePos: { x: 0, z: -2 },
      shrineHp: 260,
      waves: [
        [
          { kind: 'shield_bearer', x: -13, z: -11 },
          { kind: 'charger', x: 13, z: -11 },
          { kind: 'caster', x: 0, z: -17 }
        ],
        [
          { kind: 'charger', x: -15, z: 5 },
          { kind: 'shield_bearer', x: 15, z: 5 },
          { kind: 'caster', x: -8, z: -15 },
          { kind: 'caster', x: 8, z: -15 }
        ],
        [
          { kind: 'shield_bearer', x: -10, z: -13 },
          { kind: 'shield_bearer', x: 10, z: -13 },
          { kind: 'charger', x: 0, z: 10 },
          { kind: 'caster', x: 0, z: -18 }
        ]
      ]
    },
    enemyHpScale: 1.85,
    enemyDamage: 20,
    enemies: [],
    rewardEssence: 215
  },
  void_boss_1: {
    id: 'void_boss_1',
    chapter: 6,
    biomeId: 'void_citadel',
    type: 'boss',
    implemented: true,
    name: 'Throne of the Broken Seal',
    subtitle: 'Ch. VI · The Void Citadel Boss',
    arenaRadius: 29,
    playerSpawn: { x: 0, z: 17 },
    dragonSpawn: { x: 0, z: -10 },
    dragonId: 'nyxarion',
    pillars: BOSS_PILLARS,
    rewardEssence: 350,
    unlocksShard: 'shard_void'
  }
};

export const CAMPAIGN_ORDER = [
  'forest_exp_1', 'forest_exp_2', 'forest_boss_1',
  'glacier_exp_1', 'glacier_exp_2', 'glacier_boss_1',
  'volcano_exp_1', 'volcano_exp_2', 'volcano_boss_1',
  'ruins_exp_1', 'ruins_exp_2', 'ruins_boss_1',
  'storm_exp_1', 'storm_exp_2', 'storm_boss_1',
  'void_exp_1', 'void_exp_2', 'void_boss_1'
];
