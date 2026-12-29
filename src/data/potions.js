// Phase 2: Ingredients & All 5 Brewable Potions
export const INGREDIENTS = {
  sunleaf: { id: 'sunleaf', name: 'Sunleaf Petal', biome: 'enchanted_forest', color: 0xf7c948 },
  dew_moss: { id: 'dew_moss', name: 'Aether Dew Moss', biome: 'enchanted_forest', color: 0x56d67a },
  frost_crystal: { id: 'frost_crystal', name: 'Rime Crystal', biome: 'glacier', color: 0x67d8ff },
  cinder_ash: { id: 'cinder_ash', name: 'Volcanic Ash', biome: 'volcano', color: 0xff6b2b },
  abyss_pearl: { id: 'abyss_pearl', name: 'Sunken Pearl', biome: 'sunken_ruins', color: 0x4fd1c5 },
  storm_feather: { id: 'storm_feather', name: 'Gale Plume', biome: 'storm_peaks', color: 0xc084fc }
};

export const INGREDIENT_ORDER = [
  'sunleaf',
  'dew_moss',
  'frost_crystal',
  'cinder_ash',
  'abyss_pearl',
  'storm_feather'
];

export const POTIONS = {
  health_elixir: {
    id: 'health_elixir',
    hotkey: '1',
    shortName: 'HP',
    name: 'Crimson Vitality Draught',
    effect: 'heal',
    value: 45,
    duration: 0,
    color: '#e6495c',
    recipe: { dew_moss: 2, sunleaf: 1 },
    description: 'Restores 45 HP immediately.'
  },
  mana_tonic: {
    id: 'mana_tonic',
    hotkey: '2',
    shortName: 'MP',
    name: 'Azure Ley Tonic',
    effect: 'mana',
    value: 55,
    duration: 0,
    color: '#4690e6',
    recipe: { dew_moss: 1, frost_crystal: 1 },
    description: 'Restores 55 Mana immediately.'
  },
  quicksilver_brew: {
    id: 'quicksilver_brew',
    hotkey: '3',
    shortName: 'SPD',
    name: 'Quicksilver Brew',
    effect: 'speed',
    value: 1.35,
    duration: 14,
    color: '#54c489',
    recipe: { sunleaf: 1, storm_feather: 1 },
    description: 'Increases movement speed by 35% for 14 seconds.'
  },
  aegis_phial: {
    id: 'aegis_phial',
    hotkey: '4',
    shortName: 'SHD',
    name: 'Aegis Ward Phial',
    effect: 'shield',
    value: 45,
    duration: 18,
    color: '#f0be63',
    recipe: { abyss_pearl: 1, frost_crystal: 1 },
    description: 'Grants a 45-point runic barrier for 18 seconds.'
  },
  fury_tincture: {
    id: 'fury_tincture',
    hotkey: '5',
    shortName: 'DMG',
    name: 'Emberfury Tincture',
    effect: 'damage',
    value: 1.35,
    duration: 15,
    color: '#ff6b2b',
    recipe: { cinder_ash: 1, sunleaf: 2 },
    description: 'Boosts all spell damage by 35% for 15 seconds.'
  }
};

export const POTION_ORDER = [
  'health_elixir',
  'mana_tonic',
  'quicksilver_brew',
  'aegis_phial',
  'fury_tincture'
];
