export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    label: 'Easy',
    enemyHpMult: 0.75,
    enemyDamageMult: 0.65,
    telegraphBonus: 0.28,
    manaRegenMult: 1.3
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    enemyHpMult: 1.0,
    enemyDamageMult: 1.0,
    telegraphBonus: 0.0,
    manaRegenMult: 1.0
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    enemyHpMult: 1.35,
    enemyDamageMult: 1.35,
    telegraphBonus: -0.14,
    manaRegenMult: 0.9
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
    runeColor: 0xb774ff
  },
  glacier: {
    id: 'glacier',
    name: 'Frostveil Shelf',
    skyTop: 0x0e1c33,
    skyBottom: 0x3b6482,
    fogColor: 0x264459,
    groundColor: 0x8bb8cf,
    groundAccent: 0xcbe8f5,
    ambientColor: 0x9ec9e6,
    ambientIntensity: 0.85,
    sunColor: 0xe6f7ff,
    sunIntensity: 1.5,
    accentLightColor: 0x52d1ff,
    weather: 'snow'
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
    ambientIntensity: 0.7,
    sunColor: 0xffa652,
    sunIntensity: 1.6,
    accentLightColor: 0xff5a1f,
    weather: 'embers'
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
    weather: 'mist'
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
    ambientIntensity: 0.75,
    sunColor: 0xd9d4ff,
    sunIntensity: 1.45,
    accentLightColor: 0x9d73ff,
    weather: 'rain'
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
    ambientIntensity: 0.65,
    sunColor: 0xe6ccff,
    sunIntensity: 1.3,
    accentLightColor: 0xe056ff,
    weather: 'void_motes'
  }
};

export const LEVELS = {
  forest_boss_1: {
    id: 'forest_boss_1',
    chapter: 1,
    biomeId: 'enchanted_forest',
    type: 'boss',
    implemented: true,
    name: 'Clearing of Cinders',
    subtitle: 'Whispering Thicket · Boss Trial',
    arenaRadius: 27,
    playerSpawn: { x: 0, z: 16 },
    dragonSpawn: { x: 0, z: -10 },
    dragonId: 'sylvaris',
    pillars: [
      { x: -13, z: -6, radius: 1.4, height: 5.5 },
      { x: 13, z: -6, radius: 1.4, height: 5.5 },
      { x: -14, z: 9, radius: 1.3, height: 4.8 },
      { x: 14, z: 9, radius: 1.3, height: 4.8 },
      { x: 0, z: -19, radius: 1.8, height: 6.8 }
    ],
    rewardEssence: 150,
    unlocksShard: 'shard_verdant'
  }
};

export const CAMPAIGN_ORDER = [
  'forest_boss_1'
];
