// Phase 2: All 6 Wands Implemented
export const WANDS = {
  embertwig: {
    id: 'embertwig',
    name: 'Embertwig',
    element: 'fire',
    color: 0xff6b2b,
    accentColor: 0xffd166,
    woodColor: 0x4e2d20,
    unlockChapter: 1,
    unlockCost: 0,
    implemented: true,
    primarySpellId: 'cinder_bolt',
    specialSpellId: 'solar_flare',
    runeSlots: 2,
    baseDamageMult: 1.0,
    visual: {
      length: 1.15,
      crystalShape: 'octahedron',
      ringCount: 1,
      ornament: 'embers'
    },
    upgrades: [
      { level: 1, name: 'Charred Branch', damageMult: 1.0, manaDiscount: 0.0, cost: 0 },
      { level: 2, name: 'Kindled Core', damageMult: 1.18, manaDiscount: 0.08, cost: 120 },
      { level: 3, name: 'Sunfire Conduit', damageMult: 1.38, manaDiscount: 0.15, cost: 260 }
    ],
    description: 'Carved from lightning-struck rowan wood. Channels searing bolts that ignite corrupted bark.'
  },
  glacier_spire: {
    id: 'glacier_spire',
    name: 'Glacier Spire',
    element: 'frost',
    color: 0x67d8ff,
    accentColor: 0xd9f7ff,
    woodColor: 0x35495e,
    unlockChapter: 2,
    unlockCost: 110,
    implemented: true,
    primarySpellId: 'rime_shard',
    specialSpellId: 'permafrost_nova',
    runeSlots: 2,
    baseDamageMult: 1.0,
    visual: {
      length: 1.2,
      crystalShape: 'icosahedron',
      ringCount: 2,
      ornament: 'frost_fins'
    },
    upgrades: [
      { level: 1, name: 'Frosted Glass', damageMult: 1.0, manaDiscount: 0.0, cost: 0 },
      { level: 2, name: 'Hoarfrost Prism', damageMult: 1.18, manaDiscount: 0.08, cost: 140 },
      { level: 3, name: 'Absolute Needle', damageMult: 1.38, manaDiscount: 0.15, cost: 300 }
    ],
    description: 'Chills foes on contact and freezes advancing predators in crystalline stasis.'
  },
  stormcaller: {
    id: 'stormcaller',
    name: 'Stormcaller',
    element: 'storm',
    color: 0xb784ff,
    accentColor: 0xf4e4ff,
    woodColor: 0x2d2a3d,
    unlockChapter: 3,
    unlockCost: 130,
    implemented: true,
    primarySpellId: 'arc_lash',
    specialSpellId: 'tempest_chain',
    runeSlots: 2,
    baseDamageMult: 1.0,
    visual: {
      length: 1.25,
      crystalShape: 'octahedron',
      ringCount: 3,
      ornament: 'storm_coils'
    },
    upgrades: [
      { level: 1, name: 'Copper Coil', damageMult: 1.0, manaDiscount: 0.0, cost: 0 },
      { level: 2, name: 'Fulminite Rod', damageMult: 1.2, manaDiscount: 0.08, cost: 160 },
      { level: 3, name: 'Skybreaker', damageMult: 1.4, manaDiscount: 0.16, cost: 340 }
    ],
    description: 'Crackling sky-iron conduit that leaps chain lightning between dragons and rune pillars.'
  },
  briarheart: {
    id: 'briarheart',
    name: 'Briarheart',
    element: 'nature',
    color: 0x56d67a,
    accentColor: 0xd4ff9e,
    woodColor: 0x3b4d2b,
    unlockChapter: 4,
    unlockCost: 150,
    implemented: true,
    primarySpellId: 'thorn_volley',
    specialSpellId: 'verdant_sanctuary',
    runeSlots: 2,
    baseDamageMult: 1.0,
    visual: {
      length: 1.18,
      crystalShape: 'dodecahedron',
      ringCount: 2,
      ornament: 'vine_crown'
    },
    upgrades: [
      { level: 1, name: 'Living Vine', damageMult: 1.0, manaDiscount: 0.0, cost: 0 },
      { level: 2, name: 'Elder Bough', damageMult: 1.18, manaDiscount: 0.1, cost: 180 },
      { level: 3, name: 'Worldroot Staff', damageMult: 1.36, manaDiscount: 0.18, cost: 360 }
    ],
    description: 'Fires thorn volleys, binds dragons in living roots, and mends the caster in a sanctuary ring.'
  },
  umbral_needle: {
    id: 'umbral_needle',
    name: 'Umbral Needle',
    element: 'shadow',
    color: 0x8b5cf6,
    accentColor: 0x22d3ee,
    woodColor: 0x1d1829,
    unlockChapter: 5,
    unlockCost: 170,
    implemented: true,
    primarySpellId: 'dusk_dart',
    specialSpellId: 'mirage_step',
    runeSlots: 2,
    baseDamageMult: 1.0,
    visual: {
      length: 1.12,
      crystalShape: 'octahedron',
      ringCount: 2,
      ornament: 'shadow_blades'
    },
    upgrades: [
      { level: 1, name: 'Obsidian Splinter', damageMult: 1.0, manaDiscount: 0.0, cost: 0 },
      { level: 2, name: 'Twilight Fang', damageMult: 1.2, manaDiscount: 0.1, cost: 210 },
      { level: 3, name: 'Voidweaver', damageMult: 1.42, manaDiscount: 0.18, cost: 400 }
    ],
    description: 'Blinks through shadow space, leaving an explosive astral decoy that draws dragon aggro.'
  },
  dawnweaver: {
    id: 'dawnweaver',
    name: 'Dawnweaver',
    element: 'light',
    color: 0xffe082,
    accentColor: 0xffffff,
    woodColor: 0x73634a,
    unlockChapter: 6,
    unlockCost: 190,
    implemented: true,
    primarySpellId: 'sunlance',
    specialSpellId: 'aegis_prism',
    runeSlots: 2,
    baseDamageMult: 1.0,
    visual: {
      length: 1.28,
      crystalShape: 'icosahedron',
      ringCount: 2,
      ornament: 'radiant_halo'
    },
    upgrades: [
      { level: 1, name: 'Gilded Focus', damageMult: 1.0, manaDiscount: 0.0, cost: 0 },
      { level: 2, name: 'Radiant Spindle', damageMult: 1.22, manaDiscount: 0.1, cost: 240 },
      { level: 3, name: 'Elder Dawn', damageMult: 1.45, manaDiscount: 0.2, cost: 460 }
    ],
    description: 'Projects a prismatic ward that absorbs dragon strikes and reflects radiant lances back.'
  }
};

export const WAND_ORDER = [
  'embertwig',
  'glacier_spire',
  'stormcaller',
  'briarheart',
  'umbral_needle',
  'dawnweaver'
];
