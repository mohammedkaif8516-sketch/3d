export const SPELL_ELEMENTS = {
  fire: { label: 'Fire', color: 0xff6b2b },
  frost: { label: 'Frost', color: 0x67d8ff },
  storm: { label: 'Storm', color: 0xb784ff },
  nature: { label: 'Nature', color: 0x56d67a },
  shadow: { label: 'Shadow', color: 0x8b5cf6 },
  light: { label: 'Light', color: 0xffe082 }
};

export const SPELLS = {
  cinder_bolt: {
    id: 'cinder_bolt',
    name: 'Cinder Bolt',
    element: 'fire',
    type: 'projectile',
    damage: 24,
    manaCost: 6,
    cooldown: 0.32,
    speed: 32,
    radius: 0.34,
    range: 38,
    color: 0xff6a24,
    trailColor: 0xffc857,
    aoeRadius: 0,
    knockback: 0,
    statusEffect: {
      type: 'burn',
      dps: 7,
      duration: 3.5
    },
    description: 'Launches a swift lance of ember that scorches targets over time.'
  },
  solar_flare: {
    id: 'solar_flare',
    name: 'Solar Flare',
    element: 'fire',
    type: 'burst_projectile',
    damage: 62,
    manaCost: 26,
    cooldown: 4.5,
    speed: 24,
    radius: 0.62,
    range: 34,
    color: 0xff9b26,
    trailColor: 0xfff08a,
    aoeRadius: 4.6,
    knockback: 4.5,
    statusEffect: {
      type: 'burn',
      dps: 14,
      duration: 5.0
    },
    description: 'Hurls a volatile orb of fire that detonates in a wide searing blast.'
  }
};
