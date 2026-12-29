// Phase 2: All 6 Runes & All 15 Two-Rune Combos
export const RUNES = {
  ignis_echo: {
    id: 'ignis_echo',
    name: 'Rune of Echoing Ash',
    symbol: 'ᛟ',
    element: 'fire',
    color: 0xff7b39,
    modifiers: { damageMult: 1.12, burnDurationMult: 1.35, bonusBurnDps: 5 },
    description: '+12% spell damage and imbues hits with lingering ember burn.'
  },
  zephyr_haste: {
    id: 'zephyr_haste',
    name: 'Rune of Swift Gale',
    symbol: 'ᚹ',
    element: 'storm',
    color: 0x99d6ff,
    modifiers: { cooldownMult: 0.84, projectileSpeedMult: 1.22 },
    description: '-16% spell cooldowns and +22% faster projectile velocity.'
  },
  siphon_bloom: {
    id: 'siphon_bloom',
    name: 'Rune of Verdant Siphon',
    symbol: 'ᛒ',
    element: 'nature',
    color: 0x62e388,
    modifiers: { manaOnHit: 4, healOnSpecial: 6 },
    description: 'Restores +4 Mana on spell hits and +6 HP when casting specials.'
  },
  prism_split: {
    id: 'prism_split',
    name: 'Rune of Split Prism',
    symbol: 'ᛉ',
    element: 'light',
    color: 0xffe484,
    modifiers: { extraProjectiles: 2, spreadAngle: 0.16, primaryDamageMult: 0.68 },
    description: 'Splits primary shots into +2 additional bolts in a tight fan (0.68x per bolt).'
  },
  frost_bind: {
    id: 'frost_bind',
    name: 'Rune of Rime Anchor',
    symbol: 'ᛜ',
    element: 'frost',
    color: 0x67d8ff,
    modifiers: { chillOnHit: true, manaDiscount: 0.12 },
    description: 'Chills struck foes (-25% speed) and cuts spell Mana costs by 12%.'
  },
  void_pulse: {
    id: 'void_pulse',
    name: 'Rune of Astral Pulse',
    symbol: 'ᛇ',
    element: 'shadow',
    color: 0xb784ff,
    modifiers: { critChance: 0.18, aoeMult: 1.25 },
    description: '+18% critical hit chance (1.5x damage) and +25% AoE blast radius.'
  }
};

export const RUNE_ORDER = [
  'ignis_echo',
  'zephyr_haste',
  'siphon_bloom',
  'prism_split',
  'frost_bind',
  'void_pulse'
];

// Canonical alphabetically sorted key pairs (all 15 pairs of the 6 runes)
export const RUNE_COMBOS = {
  'ignis_echo+zephyr_haste': {
    id: 'wildfire_surge',
    name: 'Wildfire Surge',
    effect: 'burn_detonate',
    bonusDamage: 18,
    description: 'Hitting a burning target triggers a searing secondary ember burst (+18 dmg).'
  },
  'ignis_echo+siphon_bloom': {
    id: 'cinder_sap',
    name: 'Cinder Sap',
    effect: 'burn_heal',
    healOnHit: 3,
    description: 'Burning hits siphon warmth back to Kaelen (+3 HP per hit).'
  },
  'ignis_echo+prism_split': {
    id: 'cinder_fan',
    name: 'Cinder Fan',
    effect: 'homing',
    homingStrength: 3.4,
    description: 'Split projectiles curve smoothly toward locked targets.'
  },
  'frost_bind+ignis_echo': {
    id: 'thermal_shock',
    name: 'Thermal Shock',
    effect: 'thermal_shock',
    bonusDamage: 22,
    description: 'Striking a chilled or frozen target with fire energy deals +22 shock damage.'
  },
  'ignis_echo+void_pulse': {
    id: 'solar_eclipse',
    name: 'Solar Eclipse',
    effect: 'crit_burn',
    critBonusMult: 0.3,
    description: 'Critical hits deal +30% extra damage and flare with violet fire.'
  },
  'siphon_bloom+zephyr_haste': {
    id: 'tempest_vitality',
    name: 'Tempest Vitality',
    effect: 'special_speed',
    speedBoost: 1.24,
    duration: 3.5,
    description: 'Casting any special spell grants +24% movement speed for 3.5s.'
  },
  'prism_split+zephyr_haste': {
    id: 'gale_barrage',
    name: 'Gale Barrage',
    effect: 'fast_volley',
    extraCooldownMult: 0.88,
    description: 'Trims an additional 12% off primary and special spell cooldowns.'
  },
  'frost_bind+zephyr_haste': {
    id: 'blizzard_step',
    name: 'Blizzard Step',
    effect: 'dodge_refund',
    manaOnDodge: 14,
    description: 'Dodge rolling restores +14 Mana in a rush of crisp wind.'
  },
  'void_pulse+zephyr_haste': {
    id: 'rift_tempo',
    name: 'Rift Tempo',
    effect: 'crit_cd_trim',
    cdTrimOnCrit: 0.6,
    description: 'Critical hits shave 0.6s off your special spell cooldown.'
  },
  'prism_split+siphon_bloom': {
    id: 'pollen_shower',
    name: 'Pollen Shower',
    effect: 'extra_mana',
    extraManaOnHit: 2,
    description: 'Each split bolt restores an extra +2 Mana on impact.'
  },
  'frost_bind+siphon_bloom': {
    id: 'glacial_dew',
    name: 'Glacial Dew',
    effect: 'special_shield',
    shieldOnSpecial: 14,
    description: 'Casting a special spell weaves a 14-point frost ward around Kaelen.'
  },
  'siphon_bloom+void_pulse': {
    id: 'umbral_harvest',
    name: 'Umbral Harvest',
    effect: 'crit_heal',
    healOnCrit: 6,
    description: 'Critical strikes restore +6 HP immediately.'
  },
  'frost_bind+prism_split': {
    id: 'hailstorm_prism',
    name: 'Hailstorm Prism',
    effect: 'homing',
    homingStrength: 2.8,
    description: 'Split frost-touched bolts bend subtly toward targets.'
  },
  'prism_split+void_pulse': {
    id: 'astral_constellation',
    name: 'Astral Constellation',
    effect: 'bonus_crit',
    extraCritChance: 0.12,
    description: 'Adds +12% critical strike chance across every split projectile.'
  },
  'frost_bind+void_pulse': {
    id: 'shatter_void',
    name: 'Shatter Void',
    effect: 'status_bonus',
    bonusDamage: 24,
    description: 'Hits against chilled, frozen, or rooted foes rupture for +24 void damage.'
  }
};
