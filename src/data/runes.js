export const RUNES = {
  ignis_echo: {
    id: 'ignis_echo',
    name: 'Rune of Echoing Ash',
    symbol: 'ᛟ',
    element: 'fire',
    color: 0xff7b39,
    modifiers: { damageMult: 1.12, burnDurationMult: 1.35 },
    description: 'Extends burn duration and deepens fire spell impact.'
  },
  zephyr_haste: {
    id: 'zephyr_haste',
    name: 'Rune of Swift Gale',
    symbol: 'ᚹ',
    element: 'storm',
    color: 0x99d6ff,
    modifiers: { cooldownMult: 0.85, projectileSpeedMult: 1.22 },
    description: 'Accelerates spell velocity and trims cast recovery.'
  },
  siphon_bloom: {
    id: 'siphon_bloom',
    name: 'Rune of Verdant Siphon',
    symbol: 'ᛒ',
    element: 'nature',
    color: 0x62e388,
    modifiers: { manaOnHit: 3, healOnSpecial: 6 },
    description: 'Draws stray essence from struck targets to restore mana.'
  },
  prism_split: {
    id: 'prism_split',
    name: 'Rune of Split Prism',
    symbol: 'ᛉ',
    element: 'light',
    color: 0xffe484,
    modifiers: { extraProjectiles: 2, spreadAngle: 0.18, damageMult: 0.68 },
    description: 'Divides primary bolts into a tri-beam volley.'
  }
};

export const RUNE_COMBOS = {
  'ignis_echo+zephyr_haste': {
    id: 'wildfire_surge',
    name: 'Wildfire Surge',
    description: 'Ignited targets erupt in a secondary ember burst when hit again.',
    bonusDamage: 18,
    aoeRadius: 3.2
  },
  'ignis_echo+prism_split': {
    id: 'cinder_fan',
    name: 'Cinder Fan',
    description: 'Tri-beam embers converge slightly toward locked targets.',
    homingStrength: 2.5
  },
  'siphon_bloom+zephyr_haste': {
    id: 'tempest_vitality',
    name: 'Tempest Vitality',
    description: 'Casting a special spell grants a short movement speed surge.',
    speedBoost: 1.2,
    duration: 3.0
  }
};
