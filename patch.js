import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = __dirname;
const BACKUP_DIR = path.join(ROOT, '.patch-backups', 'phase2');
const MANIFEST_PATH = path.join(BACKUP_DIR, 'manifest.json');

const args = new Set(process.argv.slice(2));
const IS_DRY_RUN = args.has('--dry-run');
const IS_ROLLBACK = args.has('--rollback');

// ---------------------------------------------------------------------------
// Utility: Line-based Diff (LCS) for --dry-run preview
// ---------------------------------------------------------------------------
function buildUnifiedDiff(relPath, oldText, newText) {
  const a = oldText.split('\n');
  const b = newText.split('\n');
  const maxLines = 1400;
  if (a.length > maxLines || b.length > maxLines) {
    return `--- a/${relPath}\n+++ b/${relPath}\n@@ Full file updated (${a.length} lines -> ${b.length} lines) @@\n`;
  }

  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length - 1;
  let endB = b.length - 1;
  while (endA >= start && endB >= start && a[endA] === b[endB]) {
    endA--;
    endB--;
  }

  const out = [`--- a/${relPath}`, `+++ b/${relPath}`];
  const ctx = 2;
  const headStart = Math.max(0, start - ctx);
  const tailEndA = Math.min(a.length - 1, endA + ctx);
  const tailEndB = Math.min(b.length - 1, endB + ctx);

  out.push(`@@ -${headStart + 1},${tailEndA - headStart + 1} +${headStart + 1},${tailEndB - headStart + 1} @@`);
  for (let i = headStart; i < start; i++) out.push(` ${a[i]}`);

  const removed = a.slice(start, endA + 1);
  const added = b.slice(start, endB + 1);
  const previewCap = 45;

  removed.slice(0, previewCap).forEach((line) => out.push(`-${line}`));
  if (removed.length > previewCap) out.push(`-... (${removed.length - previewCap} more removed lines)`);

  added.slice(0, previewCap).forEach((line) => out.push(`+${line}`));
  if (added.length > previewCap) out.push(`+... (${added.length - previewCap} more added lines)`);

  for (let i = endA + 1; i <= tailEndA; i++) out.push(` ${a[i]}`);
  return out.join('\n');
}

function countOccurrences(text, needle) {
  if (!needle) return 0;
  let count = 0;
  let pos = 0;
  while (true) {
    const idx = text.indexOf(needle, pos);
    if (idx === -1) break;
    count++;
    pos = idx + needle.length;
  }
  return count;
}

// ---------------------------------------------------------------------------
// Full-file replacement contents (Data files + Phase 2 placeholders)
// ---------------------------------------------------------------------------

const FILE_WANDS = `// Phase 2: All 6 Wands Implemented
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
`;

const FILE_SPELLS = `// Phase 2: All 12 Spells Implemented
export const SPELL_ELEMENTS = {
  fire: { label: 'Fire', color: 0xff6b2b },
  frost: { label: 'Frost', color: 0x67d8ff },
  storm: { label: 'Storm', color: 0xb784ff },
  nature: { label: 'Nature', color: 0x56d67a },
  shadow: { label: 'Shadow', color: 0x8b5cf6 },
  light: { label: 'Light', color: 0xffe082 }
};

export const SPELLS = {
  // Fire (Embertwig)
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
    statusEffect: { type: 'burn', dps: 7, duration: 3.5 },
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
    statusEffect: { type: 'burn', dps: 14, duration: 5.0 },
    description: 'Hurls a volatile orb of fire that detonates in a wide searing blast.'
  },

  // Frost (Glacier Spire)
  rime_shard: {
    id: 'rime_shard',
    name: 'Rime Shard',
    element: 'frost',
    type: 'projectile',
    damage: 22,
    manaCost: 6,
    cooldown: 0.34,
    speed: 35,
    radius: 0.32,
    range: 40,
    color: 0x67d8ff,
    trailColor: 0xdff8ff,
    aoeRadius: 0,
    statusEffect: { type: 'slow', factor: 0.62, duration: 3.4 },
    description: 'Hurls crystalline ice that slows dragon movement and attacks.'
  },
  permafrost_nova: {
    id: 'permafrost_nova',
    name: 'Permafrost Nova',
    element: 'frost',
    type: 'frost_nova',
    damage: 54,
    manaCost: 28,
    cooldown: 5.6,
    speed: 0,
    radius: 0.5,
    range: 18,
    color: 0x7ae2ff,
    trailColor: 0xffffff,
    aoeRadius: 11.5,
    statusEffect: { type: 'freeze', duration: 2.3 },
    description: 'Unleashes an expanding ring of glacial frost that freezes nearby dragons solid.'
  },

  // Storm (Stormcaller)
  arc_lash: {
    id: 'arc_lash',
    name: 'Arc Lash',
    element: 'storm',
    type: 'projectile',
    damage: 20,
    manaCost: 5,
    cooldown: 0.24,
    speed: 44,
    radius: 0.28,
    range: 42,
    color: 0xb784ff,
    trailColor: 0xefe0ff,
    aoeRadius: 0,
    statusEffect: null,
    description: 'Fires an ultra-fast bolt of crackling sky-iron lightning.'
  },
  tempest_chain: {
    id: 'tempest_chain',
    name: 'Tempest Chain',
    element: 'storm',
    type: 'chain_lightning',
    damage: 48,
    chainBonusPerPillar: 16,
    manaCost: 25,
    cooldown: 4.8,
    speed: 0,
    radius: 0.4,
    range: 34,
    color: 0xc89bff,
    trailColor: 0xffffff,
    aoeRadius: 16,
    statusEffect: { type: 'slow', factor: 0.78, duration: 2.0 },
    description: 'Calls instant lightning that arcs from the dragon to nearby rune pillars for amplified shock damage.'
  },

  // Nature (Briarheart)
  thorn_volley: {
    id: 'thorn_volley',
    name: 'Thorn Volley',
    element: 'nature',
    type: 'projectile',
    damage: 11,
    projectileCount: 3,
    spreadAngle: 0.14,
    manaCost: 7,
    cooldown: 0.38,
    speed: 31,
    radius: 0.24,
    range: 34,
    color: 0x56d67a,
    trailColor: 0xcaff9e,
    aoeRadius: 0,
    statusEffect: null,
    description: 'Fires a fan of three razor thorns woven from living briars.'
  },
  verdant_sanctuary: {
    id: 'verdant_sanctuary',
    name: 'Verdant Sanctuary',
    element: 'nature',
    type: 'sanctuary_root',
    damage: 34,
    healAmount: 24,
    manaCost: 30,
    cooldown: 7.5,
    speed: 0,
    radius: 0.5,
    range: 30,
    color: 0x56d67a,
    trailColor: 0xd4ff9e,
    aoeRadius: 5.5,
    statusEffect: { type: 'root', duration: 3.2 },
    description: 'Entangles the dragon in living roots while blooming a healing sanctuary beneath your feet.'
  },

  // Shadow (Umbral Needle)
  dusk_dart: {
    id: 'dusk_dart',
    name: 'Dusk Dart',
    element: 'shadow',
    type: 'projectile',
    damage: 25,
    critChance: 0.22,
    manaCost: 6,
    cooldown: 0.3,
    speed: 39,
    radius: 0.28,
    range: 39,
    color: 0x8b5cf6,
    trailColor: 0x22d3ee,
    aoeRadius: 0,
    statusEffect: null,
    description: 'Needles of twilight energy with heightened critical strike chance.'
  },
  mirage_step: {
    id: 'mirage_step',
    name: 'Mirage Step',
    element: 'shadow',
    type: 'shadow_blink',
    damage: 58,
    blinkDistance: 10.5,
    decoyDuration: 4.2,
    manaCost: 24,
    cooldown: 5.4,
    speed: 0,
    radius: 0.5,
    range: 14,
    color: 0x8b5cf6,
    trailColor: 0x22d3ee,
    aoeRadius: 5.8,
    statusEffect: null,
    description: 'Teleports swiftly through shadow, leaving an astral decoy that taunts the dragon and detonates.'
  },

  // Light (Dawnweaver)
  sunlance: {
    id: 'sunlance',
    name: 'Sunlance',
    element: 'light',
    type: 'projectile',
    damage: 27,
    manaCost: 7,
    cooldown: 0.35,
    speed: 42,
    radius: 0.34,
    range: 44,
    color: 0xffe082,
    trailColor: 0xffffff,
    aoeRadius: 0,
    statusEffect: null,
    description: 'A focused spear of dawnlight that flies true across the clearing.'
  },
  aegis_prism: {
    id: 'aegis_prism',
    name: 'Aegis Prism',
    element: 'light',
    type: 'light_reflect',
    damage: 46,
    shieldAmount: 42,
    duration: 5.5,
    manaCost: 28,
    cooldown: 7.2,
    speed: 0,
    radius: 0.5,
    range: 36,
    color: 0xffe082,
    trailColor: 0xffffff,
    aoeRadius: 0,
    statusEffect: null,
    description: 'Envelops Kaelen in a prismatic shield that absorbs hits and reflects radiant counter-lances.'
  }
};
`;

const FILE_RUNES = `// Phase 2: All 6 Runes & All 15 Two-Rune Combos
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
    modifiers: { extraProjectiles: 2, spreadAngle: 0.16, damageMult: 0.68 },
    description: 'Splits primary shots into +2 additional bolts in a tight fan.'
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
    effect: 'status_bonus',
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
`;

const FILE_POTIONS = `// Phase 2: Ingredients & All 5 Brewable Potions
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
`;

const FILE_RUNE_SYSTEM = `// Phase 2: Full Rune Socketing & 2-Rune Combo Resolver
import { RUNES, RUNE_COMBOS, RUNE_ORDER } from '../data/runes.js';

export class RuneSystem {
  constructor() {
    this.runes = RUNES;
    this.combos = RUNE_COMBOS;
    this.order = RUNE_ORDER;
  }

  getRune(runeId) {
    return this.runes[runeId] || null;
  }

  getSocketed(saveState, wandId) {
    if (!saveState.player.socketedRunes) saveState.player.socketedRunes = {};
    if (!Array.isArray(saveState.player.socketedRunes[wandId])) {
      saveState.player.socketedRunes[wandId] = [null, null];
    }
    return saveState.player.socketedRunes[wandId];
  }

  socketRune(saveState, wandId, slotIndex, runeId) {
    const slots = this.getSocketed(saveState, wandId);
    if (slotIndex < 0 || slotIndex > 1) return false;
    if (runeId === null) {
      slots[slotIndex] = null;
      return true;
    }
    if (!this.runes[runeId]) return false;
    if (!saveState.player.unlockedRunes.includes(runeId)) return false;

    // Prevent identical rune in both slots on the same wand
    const otherSlot = slotIndex === 0 ? 1 : 0;
    if (slots[otherSlot] === runeId) {
      slots[otherSlot] = null;
    }
    slots[slotIndex] = runeId;
    return true;
  }

  getActiveCombo(runeIdA, runeIdB) {
    if (!runeIdA || !runeIdB || runeIdA === runeIdB) return null;
    const sorted = [runeIdA, runeIdB].sort().join('+');
    return this.combos[sorted] || null;
  }

  computeModifiers(saveState, wandId) {
    const slots = this.getSocketed(saveState, wandId);
    const out = {
      slots: [...slots],
      damageMult: 1.0,
      cooldownMult: 1.0,
      projectileSpeedMult: 1.0,
      manaDiscount: 0.0,
      manaOnHit: 0,
      healOnSpecial: 0,
      extraProjectiles: 0,
      spreadAngle: 0,
      burnDurationMult: 1.0,
      bonusBurnDps: 0,
      chillOnHit: false,
      critChance: 0.0,
      critDamageMult: 1.5,
      aoeMult: 1.0,
      homingStrength: 0,
      combo: null
    };

    for (const rId of slots) {
      const r = this.runes[rId];
      if (!r || !r.modifiers) continue;
      const m = r.modifiers;
      if (m.damageMult) out.damageMult *= m.damageMult;
      if (m.cooldownMult) out.cooldownMult *= m.cooldownMult;
      if (m.projectileSpeedMult) out.projectileSpeedMult *= m.projectileSpeedMult;
      if (m.manaDiscount) out.manaDiscount += m.manaDiscount;
      if (m.manaOnHit) out.manaOnHit += m.manaOnHit;
      if (m.healOnSpecial) out.healOnSpecial += m.healOnSpecial;
      if (m.extraProjectiles) out.extraProjectiles += m.extraProjectiles;
      if (m.spreadAngle) out.spreadAngle = Math.max(out.spreadAngle, m.spreadAngle);
      if (m.burnDurationMult) out.burnDurationMult *= m.burnDurationMult;
      if (m.bonusBurnDps) out.bonusBurnDps += m.bonusBurnDps;
      if (m.chillOnHit) out.chillOnHit = true;
      if (m.critChance) out.critChance += m.critChance;
      if (m.aoeMult) out.aoeMult *= m.aoeMult;
    }

    const combo = this.getActiveCombo(slots[0], slots[1]);
    if (combo) {
      out.combo = combo;
      if (combo.homingStrength) out.homingStrength = combo.homingStrength;
      if (combo.extraCooldownMult) out.cooldownMult *= combo.extraCooldownMult;
      if (combo.extraManaOnHit) out.manaOnHit += combo.extraManaOnHit;
      if (combo.extraCritChance) out.critChance += combo.extraCritChance;
      if (combo.critBonusMult) out.critDamageMult += combo.critBonusMult;
    }

    out.manaDiscount = Math.min(0.45, out.manaDiscount);
    return out;
  }
}
`;

const FILE_POTION_SYSTEM = `// Phase 2: Full Potion Brewing, Inventory & Timed Buffs
import { INGREDIENTS, INGREDIENT_ORDER, POTIONS, POTION_ORDER } from '../data/potions.js';

export class PotionSystem {
  constructor() {
    this.ingredients = INGREDIENTS;
    this.ingredientOrder = INGREDIENT_ORDER;
    this.potions = POTIONS;
    this.potionOrder = POTION_ORDER;

    this.activeBuffs = {
      speed: { remaining: 0, value: 1.0, label: 'Quicksilver' },
      damage: { remaining: 0, value: 1.0, label: 'Emberfury' },
      shield: { remaining: 0, value: 0, label: 'Aegis Ward' }
    };
  }

  resetBuffs() {
    this.activeBuffs.speed.remaining = 0;
    this.activeBuffs.speed.value = 1.0;
    this.activeBuffs.damage.remaining = 0;
    this.activeBuffs.damage.value = 1.0;
    this.activeBuffs.shield.remaining = 0;
    this.activeBuffs.shield.value = 0;
  }

  addIngredient(saveState, ingredientId, qty = 1) {
    if (!this.ingredients[ingredientId]) return false;
    if (!saveState.player.ingredients) saveState.player.ingredients = {};
    saveState.player.ingredients[ingredientId] = (saveState.player.ingredients[ingredientId] || 0) + qty;
    return true;
  }

  canBrew(potionId, saveState) {
    const recipe = this.potions[potionId]?.recipe;
    if (!recipe) return false;
    const pouch = saveState.player.ingredients || {};
    return Object.entries(recipe).every(([ingId, qty]) => (pouch[ingId] || 0) >= qty);
  }

  brew(potionId, saveState) {
    if (!this.canBrew(potionId, saveState)) return false;
    const recipe = this.potions[potionId].recipe;
    const pouch = saveState.player.ingredients;
    for (const [ingId, qty] of Object.entries(recipe)) {
      pouch[ingId] -= qty;
    }
    if (!saveState.player.potions) saveState.player.potions = {};
    saveState.player.potions[potionId] = (saveState.player.potions[potionId] || 0) + 1;
    return true;
  }

  consume(potionId, saveState, player) {
    const potion = this.potions[potionId];
    if (!potion || !player || !player.alive) return { ok: false, reason: 'unavailable' };

    const count = (saveState.player.potions && saveState.player.potions[potionId]) || 0;
    if (count <= 0) return { ok: false, reason: 'empty', potion };

    if (potion.effect === 'heal' && player.hp >= player.maxHp - 0.5) {
      return { ok: false, reason: 'full_hp', potion };
    }
    if (potion.effect === 'mana' && player.mana >= player.maxMana - 0.5) {
      return { ok: false, reason: 'full_mana', potion };
    }

    saveState.player.potions[potionId] = count - 1;

    if (potion.effect === 'heal') {
      player.heal(potion.value);
    } else if (potion.effect === 'mana') {
      player.mana = Math.min(player.maxMana, player.mana + potion.value);
    } else if (potion.effect === 'speed') {
      this.activeBuffs.speed.remaining = Math.max(this.activeBuffs.speed.remaining, potion.duration);
      this.activeBuffs.speed.value = potion.value;
    } else if (potion.effect === 'damage') {
      this.activeBuffs.damage.remaining = Math.max(this.activeBuffs.damage.remaining, potion.duration);
      this.activeBuffs.damage.value = potion.value;
    } else if (potion.effect === 'shield') {
      this.activeBuffs.shield.remaining = potion.duration;
      this.activeBuffs.shield.value = potion.value;
      player.grantShield(potion.value, potion.duration, false);
    }

    return { ok: true, potion };
  }

  grantTempSpeed(mult, duration) {
    if (mult >= this.activeBuffs.speed.value || this.activeBuffs.speed.remaining <= 0) {
      this.activeBuffs.speed.value = mult;
    }
    this.activeBuffs.speed.remaining = Math.max(this.activeBuffs.speed.remaining, duration);
  }

  update(dt, player) {
    for (const key of ['speed', 'damage', 'shield']) {
      const b = this.activeBuffs[key];
      if (b.remaining > 0) {
        b.remaining = Math.max(0, b.remaining - dt);
        if (b.remaining <= 0) {
          b.value = key === 'shield' ? 0 : 1.0;
        }
      }
    }
    if (player) {
      player.speedBuffMult = this.activeBuffs.speed.remaining > 0 ? this.activeBuffs.speed.value : 1.0;
      player.damageBuffMult = this.activeBuffs.damage.remaining > 0 ? this.activeBuffs.damage.value : 1.0;
    }
  }

  getActiveBuffPills(player) {
    const pills = [];
    if (this.activeBuffs.speed.remaining > 0) {
      pills.push({ text: '⚡ Haste ' + this.activeBuffs.speed.remaining.toFixed(1) + 's', kind: 'speed' });
    }
    if (this.activeBuffs.damage.remaining > 0) {
      pills.push({ text: '🔥 Fury ' + this.activeBuffs.damage.remaining.toFixed(1) + 's', kind: 'damage' });
    }
    if (player && player.shieldHp > 0) {
      const label = player.reflectTimer > 0 ? '✦ Prism Shield' : '🛡 Ward';
      pills.push({ text: label + ' (' + Math.ceil(player.shieldHp) + ')', kind: 'shield' });
    }
    return pills;
  }
}
`;

const FILE_INVENTORY_UI = `// Phase 2: Full Wand Selection, Upgrade & Rune Socketing Grimoire UI
import { WANDS, WAND_ORDER } from '../data/wands.js';
import { SPELLS } from '../data/spells.js';
import { RUNES, RUNE_ORDER } from '../data/runes.js';

export class InventoryUI {
  constructor() {
    this.isOpen = false;
    this.activeSlotIndex = 0;
    this.handlers = null;

    this.modal = document.getElementById('inventory-modal');
    this.essenceEl = document.getElementById('inv-essence');
    this.wandsGrid = document.getElementById('inv-wands-grid');
    this.socketsWrap = document.getElementById('inv-rune-sockets');
    this.comboBox = document.getElementById('inv-combo-box');
    this.runesList = document.getElementById('inv-runes-list');
    this.btnClose = document.getElementById('btn-close-inventory');
    this.btnTestKit = document.getElementById('btn-grant-test-kit');
  }

  bindHandlers(handlers) {
    this.handlers = handlers;
    if (this.btnClose) {
      this.btnClose.addEventListener('click', () => {
        handlers.onUiClick();
        handlers.onClose();
      });
    }
    if (this.btnTestKit) {
      this.btnTestKit.addEventListener('click', () => {
        handlers.onUiClick();
        handlers.onGrantTestKit();
      });
    }
  }

  open(saveState, runeSystem) {
    this.isOpen = true;
    this.render(saveState, runeSystem);
    if (this.modal) this.modal.classList.remove('hidden');
  }

  close() {
    this.isOpen = false;
    if (this.modal) this.modal.classList.add('hidden');
  }

  render(saveState, runeSystem) {
    if (!this.modal || !saveState) return;
    if (this.essenceEl) {
      this.essenceEl.textContent = String(saveState.player.essence || 0);
    }

    const equippedId = saveState.player.equippedWand;
    const unlockedWands = saveState.player.unlockedWands || ['embertwig'];
    const wandLevels = saveState.player.wandLevels || {};

    // Render Wands Grid
    if (this.wandsGrid) {
      this.wandsGrid.innerHTML = '';
      for (const wandId of WAND_ORDER) {
        const w = WANDS[wandId];
        const unlocked = unlockedWands.includes(wandId);
        const equipped = equippedId === wandId;
        const lv = wandLevels[wandId] || 1;
        const primary = SPELLS[w.primarySpellId];
        const special = SPELLS[w.specialSpellId];
        const nextUpg = w.upgrades[lv] || null;
        const hex = '#' + w.color.toString(16).padStart(6, '0');

        const card = document.createElement('div');
        card.className = 'grimoire-card' + (equipped ? ' equipped' : '') + (!unlocked ? ' locked' : '');
        card.innerHTML =
          '<div class="grimoire-card-head">' +
            '<span class="wand-dot" style="background:' + hex + '"></span>' +
            '<strong>' + w.name + '</strong>' +
            '<span class="elem-tag">' + w.element.toUpperCase() + (unlocked ? ' · Lv ' + lv : '') + '</span>' +
          '</div>' +
          '<p class="grimoire-desc">' + w.description + '</p>' +
          '<div class="grimoire-spells">' +
            '<span><strong>LMB:</strong> ' + (primary ? primary.name : '-') + '</span>' +
            '<span><strong>RMB:</strong> ' + (special ? special.name : '-') + '</span>' +
          '</div>' +
          '<div class="grimoire-actions"></div>';

        const actionsEl = card.querySelector('.grimoire-actions');
        if (!unlocked) {
          const btnUnlock = document.createElement('button');
          btnUnlock.type = 'button';
          btnUnlock.className = 'btn-secondary mini-btn';
          const canAfford = (saveState.player.essence || 0) >= w.unlockCost;
          btnUnlock.disabled = !canAfford;
          btnUnlock.textContent = 'Attune (' + w.unlockCost + ' Essence)';
          btnUnlock.addEventListener('click', () => {
            this.handlers.onUiClick();
            this.handlers.onUnlockWand(wandId);
          });
          actionsEl.appendChild(btnUnlock);
        } else {
          const btnEquip = document.createElement('button');
          btnEquip.type = 'button';
          btnEquip.className = equipped ? 'btn-primary mini-btn' : 'btn-secondary mini-btn';
          btnEquip.textContent = equipped ? 'Equipped' : 'Equip';
          btnEquip.disabled = equipped;
          btnEquip.addEventListener('click', () => {
            this.handlers.onUiClick();
            this.handlers.onEquipWand(wandId);
          });
          actionsEl.appendChild(btnEquip);

          if (nextUpg) {
            const btnUpg = document.createElement('button');
            btnUpg.type = 'button';
            btnUpg.className = 'btn-secondary mini-btn';
            const canAfford = (saveState.player.essence || 0) >= nextUpg.cost;
            btnUpg.disabled = !canAfford;
            btnUpg.textContent = 'Upgrade Lv' + nextUpg.level + ' (' + nextUpg.cost + ')';
            btnUpg.addEventListener('click', () => {
              this.handlers.onUiClick();
              this.handlers.onUpgradeWand(wandId);
            });
            actionsEl.appendChild(btnUpg);
          } else {
            const maxTag = document.createElement('span');
            maxTag.className = 'max-badge';
            maxTag.textContent = 'MAX LV';
            actionsEl.appendChild(maxTag);
          }
        }

        this.wandsGrid.appendChild(card);
      }
    }

    // Render Rune Sockets for Equipped Wand
    const mods = runeSystem.computeModifiers(saveState, equippedId);
    const slots = mods.slots;

    if (this.socketsWrap) {
      this.socketsWrap.innerHTML = '';
      slots.forEach((runeId, idx) => {
        const rune = runeId ? RUNES[runeId] : null;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rune-slot-btn' + (this.activeSlotIndex === idx ? ' selected' : '');
        btn.innerHTML = rune
          ? '<span class="rune-sym">' + rune.symbol + '</span><span>' + rune.name + '</span>'
          : '<span class="rune-sym">◇</span><span>Socket ' + (idx + 1) + ' (Empty)</span>';
        btn.addEventListener('click', () => {
          this.handlers.onUiClick();
          this.activeSlotIndex = idx;
          this.render(saveState, runeSystem);
        });
        this.socketsWrap.appendChild(btn);
      });

      const btnClear = document.createElement('button');
      btnClear.type = 'button';
      btnClear.className = 'btn-secondary mini-btn';
      btnClear.textContent = 'Clear Slot';
      btnClear.addEventListener('click', () => {
        this.handlers.onUiClick();
        this.handlers.onSocketRune(equippedId, this.activeSlotIndex, null);
      });
      this.socketsWrap.appendChild(btnClear);
    }

    // Combo Box
    if (this.comboBox) {
      if (mods.combo) {
        this.comboBox.className = 'combo-box active';
        this.comboBox.innerHTML =
          '<strong>✦ Combo Active: ' + mods.combo.name + '</strong>' +
          '<p>' + mods.combo.description + '</p>';
      } else {
        this.comboBox.className = 'combo-box';
        this.comboBox.innerHTML =
          '<strong>No 2-Rune Combo Active</strong>' +
          '<p>Socket two different runes into ' + WANDS[equippedId].name + ' to unlock a combo effect.</p>';
      }
    }

    // Available Runes List
    if (this.runesList) {
      this.runesList.innerHTML = '';
      const unlockedRunes = saveState.player.unlockedRunes || [];
      for (const rId of RUNE_ORDER) {
        const r = RUNES[rId];
        const owned = unlockedRunes.includes(rId);
        const isInSlot = slots.includes(rId);
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'rune-chip' + (isInSlot ? ' socketed' : '') + (!owned ? ' locked' : '');
        row.disabled = !owned;
        row.innerHTML =
          '<span class="rune-sym">' + r.symbol + '</span>' +
          '<div class="rune-info"><strong>' + r.name + (owned ? '' : ' (Locked)') + '</strong><span>' + r.description + '</span></div>';
        row.addEventListener('click', () => {
          this.handlers.onUiClick();
          this.handlers.onSocketRune(equippedId, this.activeSlotIndex, rId);
        });
        this.runesList.appendChild(row);
      }
    }
  }
}
`;

const FILE_BREWING_UI = `// Phase 2: Cauldron Potion Brewing UI
import { INGREDIENTS, INGREDIENT_ORDER, POTIONS, POTION_ORDER } from '../data/potions.js';

export class BrewingUI {
  constructor() {
    this.isOpen = false;
    this.handlers = null;

    this.modal = document.getElementById('brewing-modal');
    this.pouchEl = document.getElementById('brew-ingredients-pouch');
    this.recipesEl = document.getElementById('brew-recipes-list');
    this.btnClose = document.getElementById('btn-close-brewing');
  }

  bindHandlers(handlers) {
    this.handlers = handlers;
    if (this.btnClose) {
      this.btnClose.addEventListener('click', () => {
        handlers.onUiClick();
        handlers.onClose();
      });
    }
  }

  open(saveState, potionSystem) {
    this.isOpen = true;
    this.render(saveState, potionSystem);
    if (this.modal) this.modal.classList.remove('hidden');
  }

  close() {
    this.isOpen = false;
    if (this.modal) this.modal.classList.add('hidden');
  }

  render(saveState, potionSystem) {
    if (!this.modal || !saveState) return;
    const pouch = saveState.player.ingredients || {};
    const ownedPotions = saveState.player.potions || {};

    if (this.pouchEl) {
      this.pouchEl.innerHTML = '';
      for (const ingId of INGREDIENT_ORDER) {
        const ing = INGREDIENTS[ingId];
        const qty = pouch[ingId] || 0;
        const hex = '#' + ing.color.toString(16).padStart(6, '0');
        const chip = document.createElement('div');
        chip.className = 'ing-chip' + (qty > 0 ? '' : ' empty');
        chip.innerHTML =
          '<span class="wand-dot" style="background:' + hex + '"></span>' +
          '<span>' + ing.name + '</span>' +
          '<strong>×' + qty + '</strong>';
        this.pouchEl.appendChild(chip);
      }
    }

    if (this.recipesEl) {
      this.recipesEl.innerHTML = '';
      for (const potId of POTION_ORDER) {
        const pot = POTIONS[potId];
        const qty = ownedPotions[potId] || 0;
        const canBrew = potionSystem.canBrew(potId, saveState);

        const reqParts = Object.entries(pot.recipe).map(([ingId, need]) => {
          const have = pouch[ingId] || 0;
          const ok = have >= need;
          return '<span class="req-pill ' + (ok ? 'ok' : 'miss') + '">' +
            INGREDIENTS[ingId].name + ' ' + have + '/' + need + '</span>';
        }).join('');

        const row = document.createElement('div');
        row.className = 'recipe-card';
        row.innerHTML =
          '<div class="recipe-head">' +
            '<span class="potion-swatch" style="background:' + pot.color + '">' + pot.hotkey + '</span>' +
            '<div class="recipe-meta">' +
              '<strong>' + pot.name + '</strong>' +
              '<span>' + pot.description + '</span>' +
            '</div>' +
            '<span class="owned-badge">Owned: ' + qty + '</span>' +
          '</div>' +
          '<div class="recipe-footer">' +
            '<div class="req-row">' + reqParts + '</div>' +
            '<button type="button" class="btn-primary mini-btn brew-btn">Brew</button>' +
          '</div>';

        const btnBrew = row.querySelector('.brew-btn');
        btnBrew.disabled = !canBrew;
        btnBrew.addEventListener('click', () => {
          this.handlers.onBrew(potId);
        });

        this.recipesEl.appendChild(row);
      }
    }
  }
}
`;

// ---------------------------------------------------------------------------
// Patch Specification Table
// ---------------------------------------------------------------------------

const PATCHES = [
  // 1. Data files & Phase 2 placeholder upgrades
  {
    file: 'src/data/wands.js',
    mode: 'replace-file',
    expected: ['export const WANDS = {', 'export const WAND_ORDER = [', 'embertwig: {'],
    alreadyMarker: '// Phase 2: All 6 Wands Implemented',
    content: FILE_WANDS
  },
  {
    file: 'src/data/spells.js',
    mode: 'replace-file',
    expected: ['export const SPELLS = {', 'cinder_bolt: {', 'solar_flare: {'],
    alreadyMarker: '// Phase 2: All 12 Spells Implemented',
    content: FILE_SPELLS
  },
  {
    file: 'src/data/runes.js',
    mode: 'replace-file',
    expected: ['export const RUNES = {', 'export const RUNE_COMBOS = {'],
    alreadyMarker: '// Phase 2: All 6 Runes & All 15 Two-Rune Combos',
    content: FILE_RUNES
  },
  {
    file: 'src/data/potions.js',
    mode: 'replace-file',
    expected: ['export const INGREDIENTS = {', 'export const POTIONS = {'],
    alreadyMarker: '// Phase 2: Ingredients & All 5 Brewable Potions',
    content: FILE_POTIONS
  },
  {
    file: 'src/systems/RuneSystem.js',
    mode: 'replace-file',
    expected: ['// Phase 2 placeholder: manages wand rune socketing and 2-rune combo effects.'],
    alreadyMarker: '// Phase 2: Full Rune Socketing & 2-Rune Combo Resolver',
    content: FILE_RUNE_SYSTEM
  },
  {
    file: 'src/systems/PotionSystem.js',
    mode: 'replace-file',
    expected: ['// Phase 2 placeholder: manages ingredient gathering, brewing, and timed potion buffs.'],
    alreadyMarker: '// Phase 2: Full Potion Brewing, Inventory & Timed Buffs',
    content: FILE_POTION_SYSTEM
  },
  {
    file: 'src/ui/InventoryUI.js',
    mode: 'replace-file',
    expected: ['// Phase 2 placeholder: Wand selection, upgrade path, and rune socketing modal.'],
    alreadyMarker: '// Phase 2: Full Wand Selection, Upgrade & Rune Socketing Grimoire UI',
    content: FILE_INVENTORY_UI
  },
  {
    file: 'src/ui/BrewingUI.js',
    mode: 'replace-file',
    expected: ['// Phase 2 placeholder: Cauldron potion brewing interface.'],
    alreadyMarker: '// Phase 2: Cauldron Potion Brewing UI',
    content: FILE_BREWING_UI
  },

  // 2. index.html
  {
    file: 'index.html',
    mode: 'edits',
    alreadyMarker: 'id="inventory-modal"',
    edits: [
      {
        search: `        <p class="phase-tag">Phase 1 Playable Build · Enchanted Forest Boss Trial</p>`,
        replace: `        <p class="phase-tag">Phase 2 Build · 6 Wands, Runes, Combos & Alchemy</p>`
      },
      {
        search: `      <div id="hud-top-right">
        <button type="button" id="btn-lockon-hud" class="hud-icon-btn" title="Toggle Lock-On (Tab)">
          ◎ <span id="lockon-state-text">Free</span>
        </button>
        <button type="button" id="btn-pause" class="hud-icon-btn" title="Pause (Esc)">❚❚</button>
      </div>`,
        replace: `      <div id="hud-top-right">
        <button type="button" id="btn-inventory-hud" class="hud-icon-btn" title="Grimoire: Wands & Runes (I)">✦ Wands</button>
        <button type="button" id="btn-brewing-hud" class="hud-icon-btn" title="Alchemy Cauldron (B)">⚗ Brew</button>
        <button type="button" id="btn-lockon-hud" class="hud-icon-btn" title="Toggle Lock-On (Tab)">
          ◎ <span id="lockon-state-text">Free</span>
        </button>
        <button type="button" id="btn-pause" class="hud-icon-btn" title="Pause (Esc)">❚❚</button>
      </div>`
      },
      {
        search: `          <div class="bar-track hp-track">
            <div id="hp-fill" class="bar-fill hp-fill"></div>
            <span id="hp-text" class="bar-label">100 / 100 HP</span>
          </div>`,
        replace: `          <div class="bar-track hp-track">
            <div id="hp-fill" class="bar-fill hp-fill"></div>
            <div id="shield-fill" class="bar-fill shield-fill"></div>
            <span id="hp-text" class="bar-label">100 / 100 HP</span>
          </div>`
      },
      {
        search: `        <div id="status-effects" class="status-row"></div>
      </div>

      <div id="hud-bottom-right">`,
        replace: `        <div id="potion-belt" class="potion-belt"></div>
        <div id="status-effects" class="status-row"></div>
      </div>

      <div id="hud-bottom-right">`
      },
      {
        search: `        <div id="wand-card" class="wand-card">`,
        replace: `        <div id="wand-card" class="wand-card interactive-card" title="Click or press R to cycle unlocked wands">`
      },
      {
        search: `        <div id="controls-hint" class="controls-hint">
          WASD Move · Mouse Aim · LMB Cast · RMB/Q Flare · Space Dodge · Tab Lock-On · Esc Pause
        </div>`,
        replace: `        <div id="controls-hint" class="controls-hint">
          WASD Move · LMB/RMB Cast · Space Dodge · R Swap Wand · 1-5 Potions · I Grimoire · B Brew · Tab Lock
        </div>`
      },
      {
        search: `          <button type="button" id="btn-pause-settings" class="btn-secondary">Settings</button>`,
        replace: `          <button type="button" id="btn-pause-inventory" class="btn-secondary">Wands & Runes (I)</button>
          <button type="button" id="btn-pause-brewing" class="btn-secondary">Brewing Cauldron (B)</button>
          <button type="button" id="btn-pause-settings" class="btn-secondary">Settings</button>`
      },
      {
        search: `        <div class="modal-actions">
          <button type="button" id="btn-end-retry" class="btn-primary">Play Again</button>
          <button type="button" id="btn-end-menu" class="btn-secondary">Main Menu</button>
        </div>
      </div>
    </section>
  </div>`,
        replace: `        <div class="modal-actions">
          <button type="button" id="btn-end-retry" class="btn-primary">Play Again</button>
          <button type="button" id="btn-end-menu" class="btn-secondary">Main Menu</button>
        </div>
      </div>
    </section>

    <!-- Inventory / Grimoire Modal (Phase 2) -->
    <section id="inventory-modal" class="screen-overlay hidden">
      <div class="modal-panel xwide">
        <div class="modal-top-bar">
          <h2>Runewing Grimoire</h2>
          <span class="essence-pill">✦ Essence: <strong id="inv-essence">0</strong></span>
        </div>

        <h3 class="section-subhead">Wands & Upgrades</h3>
        <div id="inv-wands-grid" class="grimoire-grid"></div>

        <h3 class="section-subhead">Equipped Wand Rune Sockets</h3>
        <div id="inv-rune-sockets" class="rune-sockets-row"></div>
        <div id="inv-combo-box" class="combo-box"></div>
        <div id="inv-runes-list" class="runes-grid"></div>

        <div class="modal-actions row-actions">
          <button type="button" id="btn-grant-test-kit" class="btn-secondary">Grant Phase 2 Test Kit</button>
          <button type="button" id="btn-close-inventory" class="btn-primary">Done</button>
        </div>
      </div>
    </section>

    <!-- Brewing Cauldron Modal (Phase 2) -->
    <section id="brewing-modal" class="screen-overlay hidden">
      <div class="modal-panel xwide">
        <div class="modal-top-bar">
          <h2>Alchemy Cauldron</h2>
          <span class="essence-pill">Collect glowing herbs in the clearing</span>
        </div>

        <h3 class="section-subhead">Ingredient Pouch</h3>
        <div id="brew-ingredients-pouch" class="ing-pouch"></div>

        <h3 class="section-subhead">Potion Recipes (Keys 1–5)</h3>
        <div id="brew-recipes-list" class="recipes-list"></div>

        <div class="modal-actions">
          <button type="button" id="btn-close-brewing" class="btn-primary">Close Cauldron</button>
        </div>
      </div>
    </section>
  </div>`
      }
    ]
  },

  // 3. src/style.css
  {
    file: 'src/style.css',
    mode: 'edits',
    alreadyMarker: '/* Phase 2 Styles */',
    edits: [
      {
        search: `  #hud-top-center {
    width: min(340px, 66vw);
  }
}`,
        replace: `  #hud-top-center {
    width: min(340px, 66vw);
  }
}

/* Phase 2 Styles */
.shield-fill {
  position: absolute;
  top: 0;
  left: 0;
  background: linear-gradient(90deg, rgba(240, 190, 99, 0.55), rgba(255, 240, 178, 0.85));
  pointer-events: none;
  width: 0%;
}

.interactive-card {
  pointer-events: auto;
  cursor: pointer;
}

.interactive-card:hover {
  border-color: var(--gold);
}

.potion-belt {
  display: flex;
  gap: 5px;
  pointer-events: auto;
}

.potion-slot-btn {
  flex: 1;
  min-width: 44px;
  padding: 5px 4px;
  border-radius: 8px;
  background: rgba(14, 11, 22, 0.82);
  border: 1px solid var(--panel-border);
  color: var(--text-main);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  font-size: 0.68rem;
}

.potion-slot-btn:hover:not(:disabled) {
  border-color: var(--gold);
}

.potion-slot-btn:disabled {
  opacity: 0.42;
  cursor: default;
}

.potion-slot-key {
  font-size: 0.62rem;
  color: var(--text-muted);
}

.potion-slot-count {
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.status-pill.speed {
  background: rgba(84, 196, 137, 0.25);
  border-color: rgba(84, 196, 137, 0.6);
  color: #b8ffe0;
}

.status-pill.damage {
  background: rgba(255, 107, 43, 0.25);
  border-color: rgba(255, 145, 77, 0.65);
  color: #ffd7b8;
}

.status-pill.shield {
  background: rgba(240, 190, 99, 0.24);
  border-color: rgba(240, 190, 99, 0.7);
  color: #fff2c2;
}

.status-pill.frost {
  background: rgba(103, 216, 255, 0.24);
  border-color: rgba(103, 216, 255, 0.65);
  color: #d9f7ff;
}

.status-pill.root {
  background: rgba(86, 214, 122, 0.24);
  border-color: rgba(86, 214, 122, 0.65);
  color: #d4ffdf;
}

.modal-panel.xwide {
  width: min(760px, 95vw);
  text-align: left;
  padding: 22px;
}

.modal-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.modal-top-bar h2 {
  margin-bottom: 0;
  text-align: left;
}

.essence-pill {
  padding: 5px 11px;
  border-radius: 999px;
  background: rgba(240, 190, 99, 0.14);
  border: 1px solid rgba(240, 190, 99, 0.4);
  color: #ffebc0;
  font-size: 0.82rem;
}

.section-subhead {
  font-size: 0.82rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text-muted);
  margin: 14px 0 8px;
}

.grimoire-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(215px, 1fr));
  gap: 10px;
}

.grimoire-card {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.grimoire-card.equipped {
  border-color: var(--gold);
  background: rgba(240, 190, 99, 0.08);
}

.grimoire-card.locked {
  opacity: 0.82;
}

.grimoire-card-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.9rem;
}

.wand-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.elem-tag {
  margin-left: auto;
  font-size: 0.66rem;
  padding: 2px 6px;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.09);
  color: var(--text-muted);
}

.grimoire-desc {
  font-size: 0.76rem;
  color: var(--text-muted);
  line-height: 1.35;
}

.grimoire-spells {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 0.73rem;
  color: #e6dcf7;
}

.grimoire-actions {
  display: flex;
  gap: 6px;
  margin-top: auto;
  padding-top: 4px;
  align-items: center;
}

.mini-btn {
  padding: 6px 10px;
  font-size: 0.76rem;
  border-radius: 7px;
}

.mini-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

.max-badge {
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--gold);
  margin-left: auto;
}

.rune-sockets-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
}

.rune-slot-btn {
  flex: 1;
  min-width: 165px;
  padding: 9px 12px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: var(--text-main);
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.84rem;
  font-weight: 600;
}

.rune-slot-btn.selected {
  border-color: var(--gold);
  background: rgba(158, 107, 255, 0.2);
}

.rune-sym {
  font-size: 1.25rem;
  color: var(--gold);
  width: 24px;
  text-align: center;
}

.combo-box {
  padding: 9px 12px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px dashed rgba(255, 255, 255, 0.18);
  margin-bottom: 10px;
  font-size: 0.82rem;
}

.combo-box.active {
  background: rgba(158, 107, 255, 0.16);
  border: 1px solid var(--gold);
}

.combo-box p {
  margin-top: 3px;
  color: var(--text-muted);
  font-size: 0.78rem;
}

.runes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(215px, 1fr));
  gap: 7px;
}

.rune-chip {
  text-align: left;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--text-main);
  display: flex;
  align-items: center;
  gap: 8px;
}

.rune-chip.socketed {
  border-color: var(--violet);
  background: rgba(158, 107, 255, 0.18);
}

.rune-chip.locked {
  opacity: 0.45;
  cursor: default;
}

.rune-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.rune-info strong {
  font-size: 0.78rem;
}

.rune-info span {
  font-size: 0.7rem;
  color: var(--text-muted);
}

.row-actions {
  flex-direction: row;
  justify-content: space-between;
}

.ing-pouch {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.ing-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.14);
  font-size: 0.78rem;
}

.ing-chip.empty {
  opacity: 0.5;
}

.recipes-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.recipe-card {
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.12);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.recipe-head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.potion-swatch {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  color: #130e1d;
  font-size: 0.82rem;
  flex-shrink: 0;
}

.recipe-meta {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.recipe-meta strong {
  font-size: 0.88rem;
}

.recipe-meta span {
  font-size: 0.75rem;
  color: var(--text-muted);
}

.owned-badge {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--gold);
}

.recipe-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.req-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.req-pill {
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 0.72rem;
}

.req-pill.ok {
  background: rgba(84, 196, 137, 0.18);
  color: #a8ffd0;
}

.req-pill.miss {
  background: rgba(217, 70, 70, 0.16);
  color: #ffaaaa;
}`
      }
    ]
  },

  // 4. src/engine/SaveManager.js
  {
    file: 'src/engine/SaveManager.js',
    mode: 'edits',
    alreadyMarker: '// Phase 2 starter runes & alchemy pouch',
    edits: [
      {
        search: `      player: {
        unlockedWands: ['embertwig'],
        equippedWand: 'embertwig',
        wandLevels: { embertwig: 1 },
        essence: 0,
        unlockedRunes: [],
        socketedRunes: { embertwig: [null, null] },
        ingredients: {},
        potions: {}
      },`,
        replace: `      // Phase 2 starter runes & alchemy pouch
      player: {
        unlockedWands: ['embertwig'],
        equippedWand: 'embertwig',
        wandLevels: { embertwig: 1 },
        essence: 0,
        unlockedRunes: ['ignis_echo', 'zephyr_haste'],
        socketedRunes: { embertwig: [null, null] },
        ingredients: { sunleaf: 3, dew_moss: 3, frost_crystal: 1 },
        potions: { health_elixir: 1, mana_tonic: 1 }
      },`
      },
      {
        search: `      player: {
        ...defaults.player,
        ...(saved.player || {}),
        wandLevels: {
          ...defaults.player.wandLevels,
          ...((saved.player && saved.player.wandLevels) || {})
        },
        socketedRunes: {
          ...defaults.player.socketedRunes,
          ...((saved.player && saved.player.socketedRunes) || {})
        }
      },`,
        replace: `      player: {
        ...defaults.player,
        ...(saved.player || {}),
        unlockedRunes:
          saved.player && Array.isArray(saved.player.unlockedRunes) && saved.player.unlockedRunes.length > 0
            ? saved.player.unlockedRunes
            : defaults.player.unlockedRunes,
        ingredients:
          saved.player && saved.player.ingredients && Object.keys(saved.player.ingredients).length > 0
            ? saved.player.ingredients
            : { ...defaults.player.ingredients },
        potions:
          saved.player && saved.player.potions && Object.keys(saved.player.potions).length > 0
            ? saved.player.potions
            : { ...defaults.player.potions },
        wandLevels: {
          ...defaults.player.wandLevels,
          ...((saved.player && saved.player.wandLevels) || {})
        },
        socketedRunes: {
          ...defaults.player.socketedRunes,
          ...((saved.player && saved.player.socketedRunes) || {})
        }
      },`
      }
    ]
  },

  // 5. src/audio/AudioEngine.js
  {
    file: 'src/audio/AudioEngine.js',
    mode: 'edits',
    alreadyMarker: 'playPickup()',
    edits: [
      {
        search: `    const baseFreq = element === 'fire' ? (isSpecial ? 240 : 410) : 480;`,
        replace: `    const elemFreqMap = {
      fire: isSpecial ? 240 : 410,
      frost: isSpecial ? 620 : 780,
      storm: isSpecial ? 320 : 590,
      nature: isSpecial ? 350 : 490,
      shadow: isSpecial ? 190 : 300,
      light: isSpecial ? 520 : 720
    };
    const baseFreq = elemFreqMap[element] || 460;`
      },
      {
        search: `    this.ambientNodes = null;
  }
}`,
        replace: `    this.ambientNodes = null;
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
}`
      }
    ]
  },

  // 6. src/engine/ProceduralAssets.js
  {
    file: 'src/engine/ProceduralAssets.js',
    mode: 'edits',
    alreadyMarker: 'export function createIngredientMesh(',
    edits: [
      {
        search: `export function createWandMesh(wandData) {
  const group = new THREE.Group();
  const length = (wandData.visual && wandData.visual.length) || 1.15;

  const shaftGeo = new THREE.CylinderGeometry(0.032, 0.055, length, 8);
  const shaftMat = new THREE.MeshStandardMaterial({
    color: wandData.woodColor || 0x4e2d20,
    roughness: 0.78,
    metalness: 0.1
  });
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  shaft.position.y = length * 0.5;
  shaft.castShadow = true;
  group.add(shaft);

  // Decorative collar ring
  const ringGeo = new THREE.TorusGeometry(0.085, 0.018, 6, 14);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xd9b36c,
    roughness: 0.35,
    metalness: 0.7
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = length - 0.08;
  ring.rotation.x = Math.PI * 0.5;
  group.add(ring);

  // Glowing crystal focus tip
  const crystalGeo = new THREE.OctahedronGeometry(0.11, 0);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: wandData.accentColor || 0xffd166,
    emissive: wandData.color || 0xff6b2b,
    emissiveIntensity: 1.8,
    roughness: 0.15,
    metalness: 0.1
  });
  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.position.y = length + 0.1;
  group.add(crystal);

  const tipMarker = new THREE.Object3D();
  tipMarker.position.set(0, length + 0.18, 0);
  group.add(tipMarker);

  return { group, crystal, tipMarker };
}`,
        replace: `export function createWandMesh(wandData) {
  const group = new THREE.Group();
  const vis = wandData.visual || {};
  const length = vis.length || 1.15;

  const shaftGeo = new THREE.CylinderGeometry(0.032, 0.056, length, 8);
  const shaftMat = new THREE.MeshStandardMaterial({
    color: wandData.woodColor || 0x4e2d20,
    roughness: 0.74,
    metalness: 0.14
  });
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  shaft.position.y = length * 0.5;
  shaft.castShadow = true;
  group.add(shaft);

  const ringCount = vis.ringCount || 1;
  const ringMat = new THREE.MeshStandardMaterial({
    color: wandData.element === 'frost' ? 0xcceeff : 0xd9b36c,
    roughness: 0.3,
    metalness: 0.75
  });
  for (let i = 0; i < ringCount; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08 + i * 0.015, 0.016, 6, 14), ringMat);
    ring.position.y = length - 0.08 - i * 0.12;
    ring.rotation.x = Math.PI * 0.5;
    group.add(ring);
  }

  let crystalGeo;
  if (vis.crystalShape === 'icosahedron') {
    crystalGeo = new THREE.IcosahedronGeometry(0.115, 0);
  } else if (vis.crystalShape === 'dodecahedron') {
    crystalGeo = new THREE.DodecahedronGeometry(0.115, 0);
  } else {
    crystalGeo = new THREE.OctahedronGeometry(0.115, 0);
  }
  const crystalMat = new THREE.MeshStandardMaterial({
    color: wandData.accentColor || 0xffd166,
    emissive: wandData.color || 0xff6b2b,
    emissiveIntensity: 1.9,
    roughness: 0.15,
    metalness: 0.12
  });
  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.position.y = length + 0.11;
  group.add(crystal);

  // Element-specific ornament
  if (vis.ornament === 'radiant_halo' || vis.ornament === 'storm_coils') {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.018, 6, 18),
      new THREE.MeshBasicMaterial({ color: wandData.accentColor || 0xffffff })
    );
    halo.position.y = length + 0.11;
    halo.rotation.x = vis.ornament === 'radiant_halo' ? 0 : Math.PI * 0.35;
    group.add(halo);
  } else if (vis.ornament === 'frost_fins' || vis.ornament === 'shadow_blades') {
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.24, 4), crystalMat);
      fin.position.set(side * 0.11, length + 0.04, 0);
      fin.rotation.z = side * -0.45;
      group.add(fin);
    }
  } else if (vis.ornament === 'vine_crown') {
    const crown = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.09, 0.018, 24, 5, 2, 3),
      new THREE.MeshStandardMaterial({ color: 0x3fa85c, roughness: 0.6 })
    );
    crown.position.y = length - 0.02;
    group.add(crown);
  }

  const tipMarker = new THREE.Object3D();
  tipMarker.position.set(0, length + 0.2, 0);
  group.add(tipMarker);

  return { group, crystal, tipMarker };
}`
      },
      {
        search: `  progress.scale.set(1, 1, 0.05);

  group.add(fill, progress);
  group.position.y = 0.09;
  return { group, progress, fillMat };
}`,
        replace: `  progress.scale.set(1, 1, 0.05);

  group.add(fill, progress);
  group.position.y = 0.09;
  return { group, progress, fillMat };
}

export function createIngredientMesh(ingredientData) {
  const group = new THREE.Group();
  const col = ingredientData.color || 0x56d67a;

  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: col,
      emissiveIntensity: 1.7,
      roughness: 0.2
    })
  );
  orb.position.y = 0.72;
  group.add(orb);

  const ringGeo = new THREE.RingGeometry(0.45, 0.62, 20);
  ringGeo.rotateX(-Math.PI * 0.5);
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  ring.position.y = 0.06;
  group.add(ring);

  return { group, orb };
}

export function createDecoyMesh() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x8b5cf6,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.5,
    transparent: true,
    opacity: 0.68,
    roughness: 0.2
  });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.55, 8), mat);
  body.position.y = 0.85;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat);
  head.position.y = 1.82;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.04, 6, 20),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.8 })
  );
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = 0.15;
  group.add(body, head, ring);
  return group;
}

export function createShieldMesh(color = 0xffe082) {
  const mesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.38, 1),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.28,
      wireframe: true,
      depthWrite: false
    })
  );
  mesh.position.y = 1.15;
  mesh.visible = false;
  return mesh;
}

export function createVineCageMesh() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x45c46a,
    emissive: 0x277a3f,
    emissiveIntensity: 0.7,
    roughness: 0.6
  });
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6 - i * 0.25, 0.12, 6, 20), mat);
    ring.rotation.x = Math.PI * 0.5 + (i - 1) * 0.18;
    ring.position.y = 0.9 + i * 0.85;
    group.add(ring);
  }
  group.visible = false;
  return group;
}

export function createLightningBoltMesh(start, end, color = 0xd8b4fe) {
  const points = [];
  const segs = 7;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = new THREE.Vector3().lerpVectors(start, end, t);
    if (i > 0 && i < segs) {
      p.x += (Math.random() - 0.5) * 1.15;
      p.y += (Math.random() - 0.5) * 0.85;
      p.z += (Math.random() - 0.5) * 1.15;
    }
    points.push(p);
  }
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 });
  return new THREE.Line(geo, mat);
}`
      }
    ]
  },

  // 7. src/engine/InputManager.js
  {
    file: 'src/engine/InputManager.js',
    mode: 'edits',
    alreadyMarker: 'this.potionSlotPressed',
    edits: [
      {
        search: `    this.lockTogglePressed = false;
    this.pausePressed = false;

    this.gameplayActive = false;`,
        replace: `    this.lockTogglePressed = false;
    this.pausePressed = false;
    this.potionSlotPressed = -1;
    this.inventoryPressed = false;
    this.brewingPressed = false;
    this.cycleWandDelta = 0;

    this.gameplayActive = false;`
      },
      {
        search: `      if (e.code === 'Escape') {
        this.pausePressed = true;
        return;
      }
      if (!this.gameplayActive) return;`,
        replace: `      if (e.code === 'Escape') {
        this.pausePressed = true;
        return;
      }
      if (!e.repeat && e.code === 'KeyI') {
        this.inventoryPressed = true;
        return;
      }
      if (!e.repeat && e.code === 'KeyB') {
        this.brewingPressed = true;
        return;
      }
      if (!this.gameplayActive) return;`
      },
      {
        search: `        if (e.code === 'Tab' || e.code === 'KeyF') this.lockTogglePressed = true;
      }
      this.keys.add(e.code);`,
        replace: `        if (e.code === 'Tab' || e.code === 'KeyF') this.lockTogglePressed = true;
        if (e.code === 'KeyR') this.cycleWandDelta += 1;
        if (e.code === 'Digit1') this.potionSlotPressed = 0;
        if (e.code === 'Digit2') this.potionSlotPressed = 1;
        if (e.code === 'Digit3') this.potionSlotPressed = 2;
        if (e.code === 'Digit4') this.potionSlotPressed = 3;
        if (e.code === 'Digit5') this.potionSlotPressed = 4;
      }
      this.keys.add(e.code);`
      },
      {
        search: `    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());`,
        replace: `    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.canvas.addEventListener('wheel', (e) => {
      if (!this.gameplayActive) return;
      if (Math.abs(e.deltaY) > 6) {
        this.cycleWandDelta += e.deltaY > 0 ? 1 : -1;
      }
    }, { passive: true });`
      },
      {
        search: `      lockTogglePressed: this.lockTogglePressed,
      pausePressed: this.pausePressed,
      aimYawDelta: this.aimYawDelta,
      aimPitchDelta: this.aimPitchDelta
    };

    this.primaryPressed = false;
    this.specialPressed = false;
    this.dodgePressed = false;
    this.lockTogglePressed = false;
    this.pausePressed = false;
    this.aimYawDelta = 0;
    this.aimPitchDelta = 0;`,
        replace: `      lockTogglePressed: this.lockTogglePressed,
      pausePressed: this.pausePressed,
      potionSlotPressed: this.potionSlotPressed,
      inventoryPressed: this.inventoryPressed,
      brewingPressed: this.brewingPressed,
      cycleWandDelta: this.cycleWandDelta,
      aimYawDelta: this.aimYawDelta,
      aimPitchDelta: this.aimPitchDelta
    };

    this.primaryPressed = false;
    this.specialPressed = false;
    this.dodgePressed = false;
    this.lockTogglePressed = false;
    this.pausePressed = false;
    this.potionSlotPressed = -1;
    this.inventoryPressed = false;
    this.brewingPressed = false;
    this.cycleWandDelta = 0;
    this.aimYawDelta = 0;
    this.aimPitchDelta = 0;`
      }
    ]
  },

  // 8. src/world/ArenaBuilder.js
  {
    file: 'src/world/ArenaBuilder.js',
    mode: 'edits',
    alreadyMarker: 'collectNearbyIngredients(',
    edits: [
      {
        search: `import {
  createGroundTexture,
  createRuneDiscTexture,
  createRunePillar
} from '../engine/ProceduralAssets.js';`,
        replace: `import { INGREDIENTS, INGREDIENT_ORDER } from '../data/potions.js';
import {
  createGroundTexture,
  createIngredientMesh,
  createRuneDiscTexture,
  createRunePillar
} from '../engine/ProceduralAssets.js';`
      },
      {
        search: `    this.floatingCaps = [];
    this.pillars = [];`,
        replace: `    this.floatingCaps = [];
    this.pillars = [];
    this.ingredientNodes = [];`
      },
      {
        search: `    this._buildPillars(levelData, biomeData);
    this._buildVegetation(levelData, biomeData, presetConfig);
  }`,
        replace: `    this._buildPillars(levelData, biomeData);
    this._buildIngredients(levelData);
    this._buildVegetation(levelData, biomeData, presetConfig);
  }

  _buildIngredients(levelData) {
    this.ingredientNodes = [];
    const r = (levelData.arenaRadius || 27) * 0.78;
    // Place 8 glowing harvestable alchemy ingredients around the clearing
    const spawns = [
      'sunleaf', 'dew_moss', 'frost_crystal', 'cinder_ash',
      'abyss_pearl', 'storm_feather', 'sunleaf', 'dew_moss'
    ];
    spawns.forEach((ingId, idx) => {
      const data = INGREDIENTS[ingId] || INGREDIENTS[INGREDIENT_ORDER[0]];
      const angle = (idx / spawns.length) * Math.PI * 2 + 0.35;
      const dist = r * (0.72 + (idx % 2) * 0.18);
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      const { group, orb } = createIngredientMesh(data);
      group.position.set(x, 0, z);
      this.root.add(group);
      this.ingredientNodes.push({
        id: ingId,
        data,
        x,
        z,
        group,
        orb,
        collected: false,
        respawnTimer: 0,
        phase: idx * 0.9
      });
    });
  }

  collectNearbyIngredients(playerPos, pickupRadius = 2.0) {
    const picked = [];
    const rSq = pickupRadius * pickupRadius;
    for (const node of this.ingredientNodes) {
      if (node.collected) continue;
      const dx = playerPos.x - node.x;
      const dz = playerPos.z - node.z;
      if (dx * dx + dz * dz <= rSq) {
        node.collected = true;
        node.respawnTimer = 26;
        node.group.visible = false;
        picked.push(node);
      }
    }
    return picked;
  }`
      },
      {
        search: `    for (const item of this.floatingCaps) {
      item.mesh.position.y = item.baseY + Math.sin(elapsed * 2.2 + item.phase) * 0.22;
      item.mesh.rotation.y += dt * 0.9;
    }
  }`,
        replace: `    for (const item of this.floatingCaps) {
      item.mesh.position.y = item.baseY + Math.sin(elapsed * 2.2 + item.phase) * 0.22;
      item.mesh.rotation.y += dt * 0.9;
    }
    for (const node of this.ingredientNodes) {
      if (node.collected) {
        node.respawnTimer -= dt;
        if (node.respawnTimer <= 0) {
          node.collected = false;
          node.group.visible = true;
        }
      } else {
        node.orb.position.y = 0.72 + Math.sin(elapsed * 2.8 + node.phase) * 0.16;
        node.orb.rotation.y += dt * 1.8;
      }
    }
  }`
      },
      {
        search: `    this.pillars = [];
    this.floatingCaps = [];
    this.treeTrunkInstanced = null;`,
        replace: `    this.pillars = [];
    this.floatingCaps = [];
    this.ingredientNodes = [];
    this.treeTrunkInstanced = null;`
      }
    ]
  },

  // 9. src/entities/Projectile.js
  {
    file: 'src/entities/Projectile.js',
    mode: 'edits',
    alreadyMarker: 'this.homingStrength',
    edits: [
      {
        search: `  constructor(scene, spellData, origin, direction, damageMult = 1.0) {
    this.scene = scene;
    this.spell = spellData;
    this.damage = spellData.damage * damageMult;
    this.speed = spellData.speed;
    this.radius = spellData.radius;
    this.maxDist = spellData.range;`,
        replace: `  constructor(scene, spellData, origin, direction, damageMult = 1.0, extra = null) {
    this.scene = scene;
    this.spell = spellData;
    this.extra = extra || {};
    this.damage = spellData.damage * damageMult;
    this.speed = spellData.speed * (this.extra.speedMult || 1.0);
    this.radius = spellData.radius;
    this.maxDist = spellData.range;
    this.aoeRadius = (spellData.aoeRadius || 0) * (this.extra.aoeMult || 1.0);
    this.homingStrength = this.extra.homingStrength || 0;
    this.isCrit = Boolean(this.extra.isCrit);`
      },
      {
        search: `  update(dt, particles) {
    if (!this.alive) return;

    const step = this.speed * dt;`,
        replace: `  update(dt, particles, targetPos = null) {
    if (!this.alive) return;

    if (this.homingStrength > 0 && targetPos) {
      const desired = targetPos.clone().sub(this.position).normalize();
      this.direction.lerp(desired, Math.min(1, this.homingStrength * dt)).normalize();
    }

    const step = this.speed * dt;`
      }
    ]
  },

  // 10. src/entities/Player.js
  {
    file: 'src/entities/Player.js',
    mode: 'edits',
    alreadyMarker: 'grantShield(',
    edits: [
      {
        search: `import { createMageMesh, createWandMesh } from '../engine/ProceduralAssets.js';`,
        replace: `import { createMageMesh, createShieldMesh, createWandMesh } from '../engine/ProceduralAssets.js';`
      },
      {
        search: `    this.walkCycle = 0;
    this.alive = true;`,
        replace: `    this.walkCycle = 0;
    this.alive = true;

    this.shieldHp = 0;
    this.maxShieldHp = 0;
    this.shieldTimer = 0;
    this.reflectTimer = 0;
    this.reflectDamage = 0;
    this.speedBuffMult = 1.0;
    this.damageBuffMult = 1.0;
    this.runeMods = null;`
      },
      {
        search: `    // Soft glowing rune light at wand tip
    this.wandLight = new THREE.PointLight(this.wandData.color, 1.3, 9, 1.6);
    this.wandLight.position.set(0.45, 1.5, -0.5);
    this.mesh.add(this.wandLight);
  }`,
        replace: `    // Soft glowing rune light at wand tip
    this.wandLight = new THREE.PointLight(this.wandData.color, 1.3, 9, 1.6);
    this.wandLight.position.set(0.45, 1.5, -0.5);
    this.mesh.add(this.wandLight);

    this.shieldMesh = createShieldMesh(0xffe082);
    this.mesh.add(this.shieldMesh);
  }`
      },
      {
        search: `  equipWand(wandId, level = 1) {
    this.wandId = wandId;
    this.wandLevel = level;
    this.wandData = WANDS[wandId] || WANDS.embertwig;`,
        replace: `  equipWand(wandId, level = 1, runeMods = null) {
    this.wandId = wandId;
    this.wandLevel = level;
    this.wandData = WANDS[wandId] || WANDS.embertwig;
    if (runeMods) this.runeMods = runeMods;`
      },
      {
        search: `    this.castAnimTimer = 0;
    this.hitFlashTimer = 0;
    this.alive = true;`,
        replace: `    this.castAnimTimer = 0;
    this.hitFlashTimer = 0;
    this.shieldHp = 0;
    this.maxShieldHp = 0;
    this.shieldTimer = 0;
    this.reflectTimer = 0;
    this.speedBuffMult = 1.0;
    this.damageBuffMult = 1.0;
    if (this.shieldMesh) this.shieldMesh.visible = false;
    this.alive = true;`
      },
      {
        search: `    const upg = this.getUpgradeStats();
    const cost = Math.max(1, Math.round(spell.manaCost * (1 - (upg.manaDiscount || 0))));
    if (this.mana < cost) return { insufficientMana: true };

    this.mana -= cost;
    if (isSpecial) {
      this.specialCooldown = spell.cooldown;
    } else {
      this.primaryCooldown = spell.cooldown;
    }
    this.castAnimTimer = isSpecial ? 0.34 : 0.18;

    return {
      spell,
      damageMult: (this.wandData.baseDamageMult || 1.0) * (upg.damageMult || 1.0)
    };`,
        replace: `    const upg = this.getUpgradeStats();
    const rm = this.runeMods;
    const manaDisc = Math.min(0.55, (upg.manaDiscount || 0) + (rm ? rm.manaDiscount : 0));
    const cost = Math.max(1, Math.round(spell.manaCost * (1 - manaDisc)));
    if (this.mana < cost) return { insufficientMana: true };

    const cdMult = rm ? rm.cooldownMult : 1.0;
    this.mana -= cost;
    if (isSpecial) {
      this.specialCooldown = spell.cooldown * cdMult;
      if (rm && rm.healOnSpecial > 0) this.heal(rm.healOnSpecial);
    } else {
      this.primaryCooldown = spell.cooldown * cdMult;
    }
    this.castAnimTimer = isSpecial ? 0.34 : 0.18;

    const critChance = (spell.critChance || 0) + (rm ? rm.critChance : 0);
    const isCrit = critChance > 0 && Math.random() < critChance;
    const critMult = isCrit ? (rm ? rm.critDamageMult : 1.5) : 1.0;
    const runeDmg = rm ? rm.damageMult : 1.0;

    return {
      spell,
      isCrit,
      runeMods: rm,
      damageMult: (this.wandData.baseDamageMult || 1.0) * (upg.damageMult || 1.0) * runeDmg * this.damageBuffMult * critMult
    };`
      },
      {
        search: `  takeDamage(amount) {
    if (!this.alive || this.invulnTimer > 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.55;
    this.hitFlashTimer = 0.25;
    if (this.hp <= 0) {
      this.alive = false;
    }
    return true;
  }`,
        replace: `  heal(amount) {
    if (!this.alive || amount <= 0) return;
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  grantShield(amount, duration = 12, reflect = false, reflectDamage = 45) {
    this.shieldHp = Math.min(90, Math.max(this.shieldHp, amount));
    this.maxShieldHp = Math.max(this.maxShieldHp, this.shieldHp);
    this.shieldTimer = Math.max(this.shieldTimer, duration);
    if (reflect) {
      this.reflectTimer = Math.max(this.reflectTimer, duration);
      this.reflectDamage = reflectDamage;
    }
    if (this.shieldMesh) {
      this.shieldMesh.visible = true;
      this.shieldMesh.material.color.setHex(reflect ? 0xffe082 : 0x7ae2ff);
      this.shieldMesh.material.emissive.setHex(reflect ? 0xffe082 : 0x7ae2ff);
    }
  }

  takeDamage(amount) {
    if (!this.alive || this.invulnTimer > 0) return { hit: false, reflected: false, reflectDamage: 0 };
    const reflected = this.reflectTimer > 0;
    const refDmg = this.reflectDamage;

    let remaining = amount;
    if (this.shieldHp > 0) {
      const absorbed = Math.min(this.shieldHp, remaining);
      this.shieldHp -= absorbed;
      remaining -= absorbed;
      if (this.shieldHp <= 0 && this.shieldMesh) {
        this.shieldMesh.visible = false;
        this.reflectTimer = 0;
      }
    }

    this.invulnTimer = 0.55;
    if (remaining > 0) {
      this.hp = Math.max(0, this.hp - remaining);
      this.hitFlashTimer = 0.25;
      if (this.hp <= 0) this.alive = false;
      return { hit: true, reflected, reflectDamage: refDmg, hpDamaged: true };
    }
    return { hit: true, reflected, reflectDamage: refDmg, hpDamaged: false };
  }`
      },
      {
        search: `    this.castAnimTimer = Math.max(0, this.castAnimTimer - dt);
    this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);`,
        replace: `    this.castAnimTimer = Math.max(0, this.castAnimTimer - dt);
    this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);

    if (this.shieldTimer > 0) {
      this.shieldTimer = Math.max(0, this.shieldTimer - dt);
      if (this.shieldTimer <= 0) {
        this.shieldHp = 0;
      }
    }
    if (this.reflectTimer > 0) {
      this.reflectTimer = Math.max(0, this.reflectTimer - dt);
    }
    if (this.shieldMesh) {
      this.shieldMesh.visible = this.shieldHp > 0;
      if (this.shieldMesh.visible) {
        this.shieldMesh.rotation.y += dt * 1.4;
      }
    }`
      },
      {
        search: `      if (moving) {
        this.position.addScaledVector(moveVec, this.moveSpeed * dt);`,
        replace: `      if (moving) {
        this.position.addScaledVector(moveVec, this.moveSpeed * this.speedBuffMult * dt);`
      }
    ]
  },

  // 11. src/entities/Dragon.js
  {
    file: 'src/entities/Dragon.js',
    mode: 'edits',
    alreadyMarker: 'this.freezeTimer',
    edits: [
      {
        search: `import {
  createWarningCone,
  createWarningLine,
  createWarningRing
} from '../engine/ProceduralAssets.js';`,
        replace: `import {
  createVineCageMesh,
  createWarningCone,
  createWarningLine,
  createWarningRing
} from '../engine/ProceduralAssets.js';`
      },
      {
        search: `    this.burnTimer = 0;
    this.burnDps = 0;
    this.burnTickAccum = 0;`,
        replace: `    this.burnTimer = 0;
    this.burnDps = 0;
    this.burnTickAccum = 0;
    this.slowTimer = 0;
    this.slowFactor = 1.0;
    this.freezeTimer = 0;
    this.rootTimer = 0;`
      },
      {
        search: `    this.mesh = this._buildDragonModel(dragonData.colors);
    this.mesh.position.copy(this.position);
    this.scene.add(this.mesh);`,
        replace: `    this.mesh = this._buildDragonModel(dragonData.colors);
    this.vineCage = createVineCageMesh();
    this.mesh.add(this.vineCage);
    this.mesh.position.copy(this.position);
    this.scene.add(this.mesh);`
      },
      {
        search: `    this.burnTimer = 0;
    this.burnDps = 0;
    this.hitFlashTimer = 0;`,
        replace: `    this.burnTimer = 0;
    this.burnDps = 0;
    this.slowTimer = 0;
    this.slowFactor = 1.0;
    this.freezeTimer = 0;
    this.rootTimer = 0;
    if (this.vineCage) this.vineCage.visible = false;
    this.hitFlashTimer = 0;`
      },
      {
        search: `    if (statusEffect && statusEffect.type === 'burn') {
      this.burnTimer = Math.max(this.burnTimer, statusEffect.duration);
      this.burnDps = Math.max(this.burnDps, statusEffect.dps * mult);
    }`,
        replace: `    const effects = Array.isArray(statusEffect) ? statusEffect : (statusEffect ? [statusEffect] : []);
    for (const ef of effects) {
      if (!ef) continue;
      if (ef.type === 'burn') {
        this.burnTimer = Math.max(this.burnTimer, ef.duration);
        this.burnDps = Math.max(this.burnDps, ef.dps * mult);
      } else if (ef.type === 'slow') {
        this.slowTimer = Math.max(this.slowTimer, ef.duration);
        this.slowFactor = Math.min(this.slowFactor, ef.factor || 0.65);
      } else if (ef.type === 'freeze') {
        this.freezeTimer = Math.max(this.freezeTimer, ef.duration);
        this.slowTimer = Math.max(this.slowTimer, ef.duration + 1.5);
        this.slowFactor = Math.min(this.slowFactor, 0.62);
      } else if (ef.type === 'root') {
        this.rootTimer = Math.max(this.rootTimer, ef.duration);
      }
    }`
      },
      {
        search: `  update(dt, player, arenaRadius, particles, callbacks) {
    this.animTime += dt;`,
        replace: `  update(dt, player, arenaRadius, particles, callbacks, aggroTargetPos = null) {
    this.animTime += dt;`
      },
      {
        search: `    // Cooldown ticks
    for (const key of Object.keys(this.attackCooldowns)) {
      this.attackCooldowns[key] = Math.max(0, this.attackCooldowns[key] - dt);
    }
    this.decisionCooldown = Math.max(0, this.decisionCooldown - dt);

    const dx = player.position.x - this.position.x;
    const dz = player.position.z - this.position.z;`,
        replace: `    // Status timers
    if (this.slowTimer > 0) {
      this.slowTimer = Math.max(0, this.slowTimer - dt);
      if (this.slowTimer <= 0) this.slowFactor = 1.0;
    }
    if (this.rootTimer > 0) {
      this.rootTimer = Math.max(0, this.rootTimer - dt);
    }
    if (this.vineCage) {
      this.vineCage.visible = this.rootTimer > 0;
      if (this.vineCage.visible) this.vineCage.rotation.y += dt * 0.8;
    }
    if (this.freezeTimer > 0) {
      this.freezeTimer = Math.max(0, this.freezeTimer - dt);
      for (const m of this.flashMaterials) {
        m.emissive.setHex(0x67d8ff);
        m.emissiveIntensity = 0.65;
      }
      return;
    }

    const spdScale = this.slowTimer > 0 ? this.slowFactor : 1.0;

    // Cooldown ticks
    for (const key of Object.keys(this.attackCooldowns)) {
      this.attackCooldowns[key] = Math.max(0, this.attackCooldowns[key] - dt * spdScale);
    }
    this.decisionCooldown = Math.max(0, this.decisionCooldown - dt * spdScale);

    const targetPos = aggroTargetPos || player.position;
    const dx = targetPos.x - this.position.x;
    const dz = targetPos.z - this.position.z;`
      },
      {
        search: `      const moveSpd = this.data.moveSpeed * this.phase.speedMult;
      if (distToPlayer > desiredRange) {
        this.position.x += Math.sin(this.facingYaw) * moveSpd * dt;
        this.position.z += Math.cos(this.facingYaw) * moveSpd * dt;
      } else if (distToPlayer < 4.5) {
        this.position.x -= Math.sin(this.facingYaw) * moveSpd * 0.45 * dt;
        this.position.z -= Math.cos(this.facingYaw) * moveSpd * 0.45 * dt;
      } else {
        // Gentle strafe orbit
        const strafe = this.currentPhaseIndex > 0 ? 0.55 : 0.35;
        this.position.x += Math.cos(this.facingYaw) * moveSpd * strafe * dt;
        this.position.z -= Math.sin(this.facingYaw) * moveSpd * strafe * dt;
      }`,
        replace: `      const moveSpd = this.data.moveSpeed * this.phase.speedMult * spdScale;
      if (this.rootTimer <= 0) {
        if (distToPlayer > desiredRange) {
          this.position.x += Math.sin(this.facingYaw) * moveSpd * dt;
          this.position.z += Math.cos(this.facingYaw) * moveSpd * dt;
        } else if (distToPlayer < 4.5) {
          this.position.x -= Math.sin(this.facingYaw) * moveSpd * 0.45 * dt;
          this.position.z -= Math.cos(this.facingYaw) * moveSpd * 0.45 * dt;
        } else {
          // Gentle strafe orbit
          const strafe = this.currentPhaseIndex > 0 ? 0.55 : 0.35;
          this.position.x += Math.cos(this.facingYaw) * moveSpd * strafe * dt;
          this.position.z -= Math.sin(this.facingYaw) * moveSpd * strafe * dt;
        }
      }`
      },
      {
        search: `        if (chosen) {
          this._beginAttack(chosen, player.position, arenaRadius, callbacks);
        }`,
        replace: `        if (chosen) {
          this._beginAttack(chosen, targetPos, arenaRadius, callbacks);
        }`
      },
      {
        search: `      if (atk.type === 'lunge') {
        const t = THREE.MathUtils.clamp(1 - this.stateTimer / Math.max(0.05, atk.activeTime), 0, 1);
        this.position.lerpVectors(this.lungeStart, this.lungeEnd, t);`,
        replace: `      if (atk.type === 'lunge') {
        const t = THREE.MathUtils.clamp(1 - this.stateTimer / Math.max(0.05, atk.activeTime), 0, 1);
        if (this.rootTimer <= 0) {
          this.position.lerpVectors(this.lungeStart, this.lungeEnd, t);
        }`
      },
      {
        search: `    } else {
      for (const m of this.flashMaterials) {
        m.emissiveIntensity = 0;
      }
    }`,
        replace: `    } else if (this.slowTimer > 0) {
      for (const m of this.flashMaterials) {
        m.emissive.setHex(0x45b8e6);
        m.emissiveIntensity = 0.28;
      }
    } else {
      for (const m of this.flashMaterials) {
        m.emissiveIntensity = 0;
      }
    }`
      }
    ]
  },

  // 12. src/engine/GameEngine.js
  {
    file: 'src/engine/GameEngine.js',
    mode: 'edits',
    alreadyMarker: 'this.runeSystem = new RuneSystem()',
    edits: [
      {
        search: `import { BIOMES, DIFFICULTIES, LEVELS } from '../data/levels.js';
import { DRAGONS } from '../data/dragons.js';`,
        replace: `import { BIOMES, DIFFICULTIES, LEVELS } from '../data/levels.js';
import { DRAGONS } from '../data/dragons.js';
import { WANDS, WAND_ORDER } from '../data/wands.js';
import { RUNES, RUNE_ORDER } from '../data/runes.js';
import { INGREDIENT_ORDER, POTION_ORDER } from '../data/potions.js';
import { SPELLS } from '../data/spells.js';
import { RuneSystem } from '../systems/RuneSystem.js';
import { PotionSystem } from '../systems/PotionSystem.js';
import { createDecoyMesh, createLightningBoltMesh } from './ProceduralAssets.js';`
      },
      {
        search: `  constructor({ canvas, audio, saveManager, saveState, ui }) {
    this.canvas = canvas;
    this.audio = audio;
    this.saveManager = saveManager;
    this.saveState = saveState;
    this.ui = ui;`,
        replace: `  constructor({ canvas, audio, saveManager, saveState, ui, inventoryUI, brewingUI }) {
    this.canvas = canvas;
    this.audio = audio;
    this.saveManager = saveManager;
    this.saveState = saveState;
    this.ui = ui;
    this.inventoryUI = inventoryUI;
    this.brewingUI = brewingUI;
    this.runeSystem = new RuneSystem();
    this.potionSystem = new PotionSystem();
    this.activeDecoy = null;
    this.activeFxMeshes = [];
    this.modalOpen = null;`
      },
      {
        search: `    this.player.equipWand(
      this.saveState.player.equippedWand,
      this.saveState.player.wandLevels[this.saveState.player.equippedWand] || 1
    );
    this.player.reset(this.currentLevel.playerSpawn, this.difficulty);`,
        replace: `    this._clearTempWorldFx();
    this.potionSystem.resetBuffs();
    this._syncPlayerWand();
    this.player.reset(this.currentLevel.playerSpawn, this.difficulty);`
      },
      {
        search: `  pause() {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    this.input.setGameplayActive(false);
    this.ui.showPauseMenu();
  }`,
        replace: `  _syncPlayerWand() {
    const wid = this.saveState.player.equippedWand || 'embertwig';
    const lv = (this.saveState.player.wandLevels && this.saveState.player.wandLevels[wid]) || 1;
    const mods = this.runeSystem.computeModifiers(this.saveState, wid);
    this.player.equipWand(wid, lv, mods);
  }

  openInventory() {
    if (this.mode === 'menu' || this.mode === 'ended') return;
    this.closeModals();
    this.modalOpen = 'inventory';
    this.mode = 'paused';
    this.input.setGameplayActive(false);
    this.ui.hidePauseMenu();
    if (this.inventoryUI) this.inventoryUI.open(this.saveState, this.runeSystem);
  }

  openBrewing() {
    if (this.mode === 'menu' || this.mode === 'ended') return;
    this.closeModals();
    this.modalOpen = 'brewing';
    this.mode = 'paused';
    this.input.setGameplayActive(false);
    this.ui.hidePauseMenu();
    if (this.brewingUI) this.brewingUI.open(this.saveState, this.potionSystem);
  }

  closeModals() {
    if (this.inventoryUI) this.inventoryUI.close();
    if (this.brewingUI) this.brewingUI.close();
    if (this.modalOpen) {
      this.modalOpen = null;
      if (this.mode === 'paused') {
        this.mode = 'playing';
        this.input.setGameplayActive(true);
      }
    }
  }

  equipWand(wandId) {
    if (!this.saveState.player.unlockedWands.includes(wandId)) return;
    this.saveState.player.equippedWand = wandId;
    this._syncPlayerWand();
    this.saveManager.save(this.saveState);
    this.ui.showToast('Equipped ' + WANDS[wandId].name);
    if (this.inventoryUI && this.inventoryUI.isOpen) {
      this.inventoryUI.render(this.saveState, this.runeSystem);
    }
  }

  cycleWand(delta = 1) {
    const unlocked = this.saveState.player.unlockedWands || ['embertwig'];
    if (unlocked.length <= 1) return;
    const idx = unlocked.indexOf(this.saveState.player.equippedWand);
    const nextIdx = (idx + delta + unlocked.length) % unlocked.length;
    this.audio.playUiClick();
    this.equipWand(unlocked[nextIdx]);
  }

  unlockWand(wandId) {
    const w = WANDS[wandId];
    if (!w || this.saveState.player.unlockedWands.includes(wandId)) return;
    if ((this.saveState.player.essence || 0) < w.unlockCost) return;
    this.saveState.player.essence -= w.unlockCost;
    this.saveState.player.unlockedWands.push(wandId);
    this.saveState.player.wandLevels[wandId] = 1;
    this.saveState.player.equippedWand = wandId;
    this._syncPlayerWand();
    this.saveManager.save(this.saveState);
    this.audio.playPickup();
    this.ui.showToast('Attuned ' + w.name + '!');
    if (this.inventoryUI && this.inventoryUI.isOpen) {
      this.inventoryUI.render(this.saveState, this.runeSystem);
    }
  }

  upgradeWand(wandId) {
    const w = WANDS[wandId];
    if (!w) return;
    const curLv = this.saveState.player.wandLevels[wandId] || 1;
    const nextUpg = w.upgrades[curLv];
    if (!nextUpg || (this.saveState.player.essence || 0) < nextUpg.cost) return;
    this.saveState.player.essence -= nextUpg.cost;
    this.saveState.player.wandLevels[wandId] = nextUpg.level;
    this._syncPlayerWand();
    this.saveManager.save(this.saveState);
    this.audio.playPickup();
    this.ui.showToast(w.name + ' upgraded to ' + nextUpg.name + '!');
    if (this.inventoryUI && this.inventoryUI.isOpen) {
      this.inventoryUI.render(this.saveState, this.runeSystem);
    }
  }

  socketRune(wandId, slotIndex, runeId) {
    if (this.runeSystem.socketRune(this.saveState, wandId, slotIndex, runeId)) {
      this._syncPlayerWand();
      this.saveManager.save(this.saveState);
      const mods = this.runeSystem.computeModifiers(this.saveState, wandId);
      if (mods.combo) {
        this.ui.showToast('✦ Rune Combo Active: ' + mods.combo.name);
      }
      if (this.inventoryUI && this.inventoryUI.isOpen) {
        this.inventoryUI.render(this.saveState, this.runeSystem);
      }
    }
  }

  brewPotion(potionId) {
    if (this.potionSystem.brew(potionId, this.saveState)) {
      this.audio.playBrew();
      this.saveManager.save(this.saveState);
      if (this.brewingUI && this.brewingUI.isOpen) {
        this.brewingUI.render(this.saveState, this.potionSystem);
      }
    }
  }

  usePotionSlot(slotIndex) {
    if (this.mode !== 'playing') return;
    const potId = POTION_ORDER[slotIndex];
    if (!potId) return;
    const res = this.potionSystem.consume(potId, this.saveState, this.player);
    if (res.ok) {
      this.audio.playDrink();
      this.saveManager.save(this.saveState);
      this.ui.showToast('Drank ' + res.potion.name);
      this.particles.spawnBurst(
        new THREE.Vector3(this.player.position.x, 1.3, this.player.position.z),
        { count: 16, color: 0xffe082, speed: 3.6, upward: 2.5, life: 0.45 }
      );
    } else if (res.reason === 'empty') {
      this.ui.showToast('No ' + res.potion.name + ' left — press B to brew!');
    } else if (res.reason === 'full_hp') {
      this.ui.showToast('HP is already full.');
    } else if (res.reason === 'full_mana') {
      this.ui.showToast('Mana is already full.');
    }
  }

  grantPhase2TestKit() {
    this.saveState.player.unlockedWands = [...WAND_ORDER];
    for (const wid of WAND_ORDER) {
      if (!this.saveState.player.wandLevels[wid]) this.saveState.player.wandLevels[wid] = 1;
    }
    this.saveState.player.unlockedRunes = [...RUNE_ORDER];
    this.saveState.player.essence = Math.max(this.saveState.player.essence || 0, 600);
    for (const ingId of INGREDIENT_ORDER) {
      this.saveState.player.ingredients[ingId] = Math.max(this.saveState.player.ingredients[ingId] || 0, 5);
    }
    for (const potId of POTION_ORDER) {
      this.saveState.player.potions[potId] = Math.max(this.saveState.player.potions[potId] || 0, 2);
    }
    this._syncPlayerWand();
    this.saveManager.save(this.saveState);
    this.audio.playPickup();
    this.ui.showToast('Test Kit granted: All 6 Wands, 6 Runes, Herbs & Potions!');
    if (this.inventoryUI && this.inventoryUI.isOpen) {
      this.inventoryUI.render(this.saveState, this.runeSystem);
    }
  }

  pause() {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    this.input.setGameplayActive(false);
    this.ui.showPauseMenu();
  }`
      },
      {
        search: `    if (actions.pausePressed) {
      if (this.mode === 'playing') {
        this.pause();
        return;
      }
      if (this.mode === 'paused') {
        this.resume();
        return;
      }
    }`,
        replace: `    if (actions.pausePressed) {
      if (this.modalOpen) {
        this.closeModals();
        return;
      }
      if (this.mode === 'playing') {
        this.pause();
        return;
      }
      if (this.mode === 'paused') {
        this.resume();
        return;
      }
    }

    if (actions.inventoryPressed && (this.mode === 'playing' || this.modalOpen === 'inventory')) {
      if (this.modalOpen === 'inventory') this.closeModals();
      else this.openInventory();
      return;
    }

    if (actions.brewingPressed && (this.mode === 'playing' || this.modalOpen === 'brewing')) {
      if (this.modalOpen === 'brewing') this.closeModals();
      else this.openBrewing();
      return;
    }`
      },
      {
        search: `    if (actions.lockTogglePressed) {
      this.toggleLockOn();
    }`,
        replace: `    if (actions.lockTogglePressed) {
      this.toggleLockOn();
    }
    if (actions.cycleWandDelta !== 0) {
      this.cycleWand(actions.cycleWandDelta > 0 ? 1 : -1);
    }
    if (actions.potionSlotPressed >= 0) {
      this.usePotionSlot(actions.potionSlotPressed);
    }

    this.potionSystem.update(dt, this.player);
    this._updateTempWorldFx(dt);`
      },
      {
        search: `    if (actions.dodgePressed) {
      if (this.player.tryDodge(this._moveVec)) {
        this.audio.playDodge();`,
        replace: `    if (actions.dodgePressed) {
      if (this.player.tryDodge(this._moveVec)) {
        this.audio.playDodge();
        const combo = this.player.runeMods && this.player.runeMods.combo;
        if (combo && combo.effect === 'dodge_refund') {
          this.player.mana = Math.min(this.player.maxMana, this.player.mana + combo.manaOnDodge);
        }`
      },
      {
        search: `    this.player.update(
      dt,
      this._moveVec,
      aimPoint,
      this.currentLevel.arenaRadius,
      this.arena.getPillars()
    );

    this._updateProjectiles(dt);`,
        replace: `    this.player.update(
      dt,
      this._moveVec,
      aimPoint,
      this.currentLevel.arenaRadius,
      this.arena.getPillars()
    );

    // Harvest nearby alchemy ingredients
    const picked = this.arena.collectNearbyIngredients(this.player.position, 2.1);
    for (const node of picked) {
      this.potionSystem.addIngredient(this.saveState, node.id, 1);
      this.audio.playPickup();
      this.ui.showToast('Gathered ' + node.data.name);
      this.particles.spawnBurst(
        new THREE.Vector3(node.x, 0.8, node.z),
        { count: 12, color: node.data.color, speed: 3.8, upward: 2.2, life: 0.4 }
      );
    }

    this._updateProjectiles(dt);`
      },
      {
        search: `    if (this.dragon) {
      this.dragon.update(dt, this.player, this.currentLevel.arenaRadius, this.particles, {
        onTelegraph: () => {
          this.audio.playDragonTelegraph();
        },
        onAttackExecute: (atk) => {
          this.audio.playDragonAttack(atk.type);
          this.cameraRig.addShake(atk.type === 'meteors' ? 0.42 : 0.28, 0.25);
        },
        onHitPlayer: (damage) => {
          if (this.player.takeDamage(damage)) {
            this.audio.playPlayerHit();
            this.cameraRig.addShake(0.5, 0.28);
            this.particles.spawnBurst(
              new THREE.Vector3(this.player.position.x, 1.2, this.player.position.z),
              { count: 14, color: 0xff4d6d, speed: 5, upward: 2.5, life: 0.42 }
            );
            if (!this.player.alive) {
              this._finishRun(false);
            }
          }
        },`,
        replace: `    if (this.dragon) {
      const decoyPos = this.activeDecoy ? this.activeDecoy.position : null;
      this.dragon.update(dt, this.player, this.currentLevel.arenaRadius, this.particles, {
        onTelegraph: () => {
          this.audio.playDragonTelegraph();
        },
        onAttackExecute: (atk) => {
          this.audio.playDragonAttack(atk.type);
          this.cameraRig.addShake(atk.type === 'meteors' ? 0.42 : 0.28, 0.25);
        },
        onHitPlayer: (damage) => {
          const hitRes = this.player.takeDamage(damage);
          if (hitRes && hitRes.hit) {
            if (hitRes.reflected && this.dragon && this.dragon.alive) {
              this.audio.playReflect();
              const origin = this.player.getWandTipPosition();
              const dir = this.dragon.getHitCenter().sub(origin).normalize();
              const refProj = new Projectile(this.scene, SPELLS.sunlance, origin, dir, hitRes.reflectDamage / SPELLS.sunlance.damage, { speedMult: 1.35 });
              this.projectiles.push(refProj);
              this.ui.showToast('✦ Aegis Prism reflected the strike!');
            }
            if (hitRes.hpDamaged) {
              this.audio.playPlayerHit();
              this.cameraRig.addShake(0.5, 0.28);
              this.particles.spawnBurst(
                new THREE.Vector3(this.player.position.x, 1.2, this.player.position.z),
                { count: 14, color: 0xff4d6d, speed: 5, upward: 2.5, life: 0.42 }
              );
            }
            if (!this.player.alive) {
              this._finishRun(false);
            }
          }
        },`
      },
      {
        search: `          this.particles.spawnBurst(this.dragon.getHitCenter(), {
            count: 34,
            color: 0xc76bff,
            secondaryColor: 0xffd166,
            speed: 8.5,
            upward: 4.0,
            life: 0.75
          });
        }
      });`,
        replace: `          this.particles.spawnBurst(this.dragon.getHitCenter(), {
            count: 34,
            color: 0xc76bff,
            secondaryColor: 0xffd166,
            speed: 8.5,
            upward: 4.0,
            life: 0.75
          });
        }
      }, decoyPos);`
      },
      {
        search: `    this.ui.updateHud({
      player: this.player,
      dragon: this.dragon,
      lockOnEnabled: this.lockOnEnabled,
      fps: this.renderer.getFps(),
      showFps: this.saveState.settings.showFps
    });`,
        replace: `    this.ui.updateHud({
      player: this.player,
      dragon: this.dragon,
      lockOnEnabled: this.lockOnEnabled,
      fps: this.renderer.getFps(),
      showFps: this.saveState.settings.showFps,
      saveState: this.saveState,
      buffPills: this.potionSystem.getActiveBuffPills(this.player)
    });`
      },
      {
        search: `  _handleCast(isSpecial, aimPoint) {
    const cast = this.player.tryCast(isSpecial);
    if (!cast) return;
    if (cast.insufficientMana) {
      if (isSpecial) this.ui.showToast('Not enough Mana!');
      return;
    }

    const origin = this.player.getWandTipPosition();
    const target = aimPoint.clone();
    const dir = target.sub(origin);
    if (dir.lengthSq() < 0.01) {
      dir.set(-Math.sin(this.player.facingYaw), 0, -Math.cos(this.player.facingYaw));
    }
    dir.normalize();

    const proj = new Projectile(this.scene, cast.spell, origin, dir, cast.damageMult);
    this.projectiles.push(proj);

    this.audio.playCast(cast.spell.element, isSpecial);
    this.particles.spawnBurst(origin, {
      count: isSpecial ? 14 : 6,
      color: cast.spell.color,
      secondaryColor: cast.spell.trailColor,
      speed: isSpecial ? 4.8 : 2.8,
      upward: 0.8,
      life: 0.25,
      gravity: 0
    });
    if (isSpecial) {
      this.cameraRig.addShake(0.22, 0.16);
    }
  }`,
        replace: `  _handleCast(isSpecial, aimPoint) {
    const cast = this.player.tryCast(isSpecial);
    if (!cast) return;
    if (cast.insufficientMana) {
      if (isSpecial) this.ui.showToast('Not enough Mana!');
      return;
    }

    const spell = cast.spell;
    const rm = cast.runeMods;
    const combo = rm && rm.combo;

    if (isSpecial && combo) {
      if (combo.effect === 'special_speed') {
        this.potionSystem.grantTempSpeed(combo.speedBoost, combo.duration);
      } else if (combo.effect === 'special_shield') {
        this.player.grantShield(combo.shieldOnSpecial, 8, false);
      }
    }

    const origin = this.player.getWandTipPosition();
    const baseDir = aimPoint.clone().sub(origin);
    if (baseDir.lengthSq() < 0.01) {
      baseDir.set(-Math.sin(this.player.facingYaw), 0, -Math.cos(this.player.facingYaw));
    }
    baseDir.normalize();

    this.audio.playCast(spell.element, isSpecial);

    if (spell.type === 'frost_nova') {
      const radius = spell.aoeRadius * (rm ? rm.aoeMult : 1.0);
      this._spawnExpandingRingFx(this.player.position, radius, spell.color, 0.45);
      this.particles.spawnBurst(new THREE.Vector3(this.player.position.x, 1.0, this.player.position.z), {
        count: 34, color: spell.color, secondaryColor: 0xffffff, speed: 8.5, upward: 2.2, life: 0.55
      });
      if (this.dragon && this.dragon.alive) {
        const d = this.player.position.distanceTo(this.dragon.position);
        if (d <= radius + this.dragon.bodyRadius) {
          this._applySpellHitToDragon(spell, spell.damage * cast.damageMult, cast.isCrit, rm, true);
        }
      }
      this.cameraRig.addShake(0.28, 0.22);
      return;
    }

    if (spell.type === 'chain_lightning') {
      if (this.dragon && this.dragon.alive) {
        const dCenter = this.dragon.getHitCenter();
        this._spawnTempMesh(createLightningBoltMesh(origin, dCenter, spell.color), 0.28);
        let totalDmg = spell.damage;
        const pillars = this.arena.getPillars();
        let chains = 0;
        for (const p of pillars) {
          const pPos = new THREE.Vector3(p.x, 3.6, p.z);
          if (pPos.distanceTo(dCenter) <= spell.aoeRadius && chains < 3) {
            chains++;
            totalDmg += spell.chainBonusPerPillar || 14;
            this._spawnTempMesh(createLightningBoltMesh(dCenter, pPos, 0xffffff), 0.28);
            this.particles.spawnBurst(pPos, { count: 10, color: spell.color, speed: 4.5, upward: 1.5, life: 0.35 });
          }
        }
        this._applySpellHitToDragon(spell, totalDmg * cast.damageMult, cast.isCrit, rm, true);
        this.cameraRig.addShake(0.32, 0.22);
      }
      return;
    }

    if (spell.type === 'sanctuary_root') {
      this.player.heal(spell.healAmount || 24);
      this._spawnExpandingRingFx(this.player.position, spell.aoeRadius, spell.color, 1.4);
      this.particles.spawnBurst(new THREE.Vector3(this.player.position.x, 1.0, this.player.position.z), {
        count: 24, color: spell.color, secondaryColor: 0xd4ff9e, speed: 4.2, upward: 3.4, life: 0.65, gravity: 0
      });
      if (this.dragon && this.dragon.alive) {
        this._applySpellHitToDragon(spell, spell.damage * cast.damageMult, cast.isCrit, rm, true);
        this.ui.showToast('Sylvaris rooted by Verdant Sanctuary!');
      }
      return;
    }

    if (spell.type === 'shadow_blink') {
      this.audio.playTeleport();
      const oldPos = this.player.position.clone();
      this._spawnShadowDecoy(oldPos, spell.damage * cast.damageMult, spell.decoyDuration || 4.2, spell.aoeRadius * (rm ? rm.aoeMult : 1.0));
      const blinkDir = this._moveVec.lengthSq() > 0.05
        ? this._moveVec.clone().normalize()
        : new THREE.Vector3(baseDir.x, 0, baseDir.z).normalize();
      this.player.position.addScaledVector(blinkDir, spell.blinkDistance || 10.5);
      const maxR = this.currentLevel.arenaRadius - this.player.radius - 0.8;
      if (this.player.position.length() > maxR) this.player.position.setLength(maxR);
      this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.45);
      this.particles.spawnBurst(new THREE.Vector3(this.player.position.x, 1.1, this.player.position.z), {
        count: 20, color: spell.color, secondaryColor: spell.trailColor, speed: 5.5, upward: 2, life: 0.4
      });
      return;
    }

    if (spell.type === 'light_reflect') {
      this.player.grantShield(spell.shieldAmount || 42, spell.duration || 5.5, true, spell.damage * cast.damageMult);
      this.audio.playReflect();
      this.particles.spawnBurst(new THREE.Vector3(this.player.position.x, 1.3, this.player.position.z), {
        count: 22, color: spell.color, secondaryColor: 0xffffff, speed: 4.5, upward: 2.2, life: 0.45, gravity: 0
      });
      return;
    }

    // Standard & Multi-projectile spells (including Split Prism rune)
    const baseCount = spell.projectileCount || 1;
    const totalCount = isSpecial ? baseCount : baseCount + (rm ? rm.extraProjectiles : 0);
    const spread = Math.max(spell.spreadAngle || 0, rm ? rm.spreadAngle : 0) || 0.14;

    for (let i = 0; i < totalCount; i++) {
      const offset = totalCount > 1 ? (i - (totalCount - 1) * 0.5) * spread : 0;
      const dir = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), offset);
      const proj = new Projectile(this.scene, spell, origin, dir, cast.damageMult, {
        speedMult: rm ? rm.projectileSpeedMult : 1.0,
        aoeMult: rm ? rm.aoeMult : 1.0,
        homingStrength: rm ? rm.homingStrength : 0,
        isCrit: cast.isCrit,
        runeMods: rm
      });
      this.projectiles.push(proj);
    }

    this.particles.spawnBurst(origin, {
      count: isSpecial ? 14 : 6,
      color: spell.color,
      secondaryColor: spell.trailColor,
      speed: isSpecial ? 4.8 : 2.8,
      upward: 0.8,
      life: 0.25,
      gravity: 0
    });
    if (isSpecial) {
      this.cameraRig.addShake(0.22, 0.16);
    }
  }

  _applySpellHitToDragon(spell, rawDamage, isCrit, rm, isSpecial) {
    if (!this.dragon || !this.dragon.alive) return;
    const wasBurning = this.dragon.burnTimer > 0;
    const wasImpaired = this.dragon.slowTimer > 0 || this.dragon.freezeTimer > 0 || this.dragon.rootTimer > 0;

    let bonusDmg = 0;
    const combo = rm && rm.combo;
    if (combo) {
      if (combo.effect === 'burn_detonate' && wasBurning) bonusDmg += combo.bonusDamage;
      if (combo.effect === 'status_bonus' && wasImpaired) bonusDmg += combo.bonusDamage;
      if (combo.effect === 'burn_heal' && wasBurning) this.player.heal(combo.healOnHit);
      if (combo.effect === 'crit_heal' && isCrit) this.player.heal(combo.healOnCrit);
      if (combo.effect === 'crit_cd_trim' && isCrit) {
        this.player.specialCooldown = Math.max(0, this.player.specialCooldown - combo.cdTrimOnCrit);
      }
    }

    const effects = [];
    if (spell.statusEffect) {
      const cloned = { ...spell.statusEffect };
      if (cloned.type === 'burn' && rm && rm.burnDurationMult) {
        cloned.duration *= rm.burnDurationMult;
      }
      effects.push(cloned);
    }
    if (rm && rm.bonusBurnDps > 0) {
      effects.push({ type: 'burn', dps: rm.bonusBurnDps, duration: 3.0 * (rm.burnDurationMult || 1) });
    }
    if (rm && rm.chillOnHit) {
      effects.push({ type: 'slow', factor: 0.75, duration: 2.6 });
    }

    const res = this.dragon.takeDamage(rawDamage + bonusDmg, spell.element, effects);
    this.damageDealtTotal += res.dealt;
    if (rm && rm.manaOnHit > 0) {
      this.player.mana = Math.min(this.player.maxMana, this.player.mana + rm.manaOnHit);
    }
    this.audio.playImpact(isSpecial || isCrit, res.isWeakness);
    if (isSpecial) this.cameraRig.addShake(0.35, 0.22);
    if (res.phaseChanged) {
      this.audio.playPhaseShift();
      this.cameraRig.addShake(0.65, 0.45);
      if (this.dragon.phase.announcement) this.ui.showToast(this.dragon.phase.announcement);
    }
  }

  _spawnShadowDecoy(pos, damage, duration, aoeRadius) {
    if (this.activeDecoy) {
      this.scene.remove(this.activeDecoy.mesh);
      this.activeDecoy = null;
    }
    const mesh = createDecoyMesh();
    mesh.position.set(pos.x, 0, pos.z);
    this.scene.add(mesh);
    this.activeDecoy = { mesh, position: pos.clone(), timer: duration, damage, aoeRadius };
  }

  _spawnExpandingRingFx(pos, radius, color, duration) {
    const geo = new THREE.RingGeometry(Math.max(0.2, radius - 0.5), radius, 36);
    geo.rotateX(-Math.PI * 0.5);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, 0.14, pos.z);
    mesh.scale.set(0.15, 1, 0.15);
    this.scene.add(mesh);
    this.activeFxMeshes.push({ mesh, timer: duration, maxTime: duration, expand: true });
  }

  _spawnTempMesh(mesh, duration) {
    this.scene.add(mesh);
    this.activeFxMeshes.push({ mesh, timer: duration, maxTime: duration, expand: false });
  }

  _updateTempWorldFx(dt) {
    for (let i = this.activeFxMeshes.length - 1; i >= 0; i--) {
      const fx = this.activeFxMeshes[i];
      fx.timer -= dt;
      const t = 1 - Math.max(0, fx.timer / fx.maxTime);
      if (fx.expand) {
        const s = 0.15 + t * 0.85;
        fx.mesh.scale.set(s, 1, s);
      }
      if (fx.mesh.material) fx.mesh.material.opacity = (1 - t) * 0.8;
      if (fx.timer <= 0) {
        this.scene.remove(fx.mesh);
        if (fx.mesh.geometry) fx.mesh.geometry.dispose();
        if (fx.mesh.material) fx.mesh.material.dispose();
        this.activeFxMeshes.splice(i, 1);
      }
    }

    if (this.activeDecoy) {
      this.activeDecoy.timer -= dt;
      this.activeDecoy.mesh.rotation.y += dt * 3;
      const hitByDragon = this.dragon && this.dragon.alive &&
        this.dragon.position.distanceTo(this.activeDecoy.position) <= this.dragon.bodyRadius + 1.4;
      if (this.activeDecoy.timer <= 0 || hitByDragon) {
        const dPos = this.activeDecoy.position.clone();
        this.particles.spawnBurst(new THREE.Vector3(dPos.x, 1.2, dPos.z), {
          count: 32, color: 0x8b5cf6, secondaryColor: 0x22d3ee, speed: 7.5, upward: 3.5, life: 0.55
        });
        if (this.dragon && this.dragon.alive) {
          if (this.dragon.position.distanceTo(dPos) <= this.activeDecoy.aoeRadius + this.dragon.bodyRadius) {
            this._applySpellHitToDragon(SPELLS.mirage_step, this.activeDecoy.damage, false, this.player.runeMods, true);
          }
        }
        this.scene.remove(this.activeDecoy.mesh);
        this.activeDecoy = null;
      }
    }
  }

  _clearTempWorldFx() {
    for (const fx of this.activeFxMeshes) {
      this.scene.remove(fx.mesh);
      if (fx.mesh.geometry) fx.mesh.geometry.dispose();
      if (fx.mesh.material) fx.mesh.material.dispose();
    }
    this.activeFxMeshes = [];
    if (this.activeDecoy) {
      this.scene.remove(this.activeDecoy.mesh);
      this.activeDecoy = null;
    }
  }`
      },
      {
        search: `    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.update(dt, this.particles);`,
        replace: `    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.update(dt, this.particles, dragonCenter);`
      },
      {
        search: `      if (!p.alive) {
        const isSpecial = p.spell.aoeRadius > 0;
        const hitPos = p.position.clone();

        // Check AoE splash even if projectile detonated near dragon or pillar
        if (!hitDragon && isSpecial && dragonCenter) {
          const splashDist = this.dragon.bodyRadius + p.spell.aoeRadius;
          if (hitPos.distanceToSquared(dragonCenter) <= splashDist * splashDist) {
            hitDragon = true;
          }
        }

        if (hitDragon && this.dragon && this.dragon.alive) {
          const res = this.dragon.takeDamage(p.damage, p.spell.element, p.spell.statusEffect);
          this.damageDealtTotal += res.dealt;
          this.audio.playImpact(isSpecial, res.isWeakness);
          if (isSpecial) {
            this.cameraRig.addShake(0.35, 0.22);
          }
          if (res.phaseChanged) {
            this.audio.playPhaseShift();
            this.cameraRig.addShake(0.65, 0.45);
            if (this.dragon.phase.announcement) {
              this.ui.showToast(this.dragon.phase.announcement);
            }
          }
        } else if (hitPillar) {`,
        replace: `      if (!p.alive) {
        const isSpecial = p.aoeRadius > 0;
        const hitPos = p.position.clone();

        if (!hitDragon && isSpecial && dragonCenter) {
          const splashDist = this.dragon.bodyRadius + p.aoeRadius;
          if (hitPos.distanceToSquared(dragonCenter) <= splashDist * splashDist) {
            hitDragon = true;
          }
        }

        if (hitDragon && this.dragon && this.dragon.alive) {
          this._applySpellHitToDragon(p.spell, p.damage, p.isCrit, p.extra.runeMods, isSpecial);
        } else if (hitPillar) {`
      },
      {
        search: `      if (
        this.currentLevel.unlocksShard &&
        !this.saveState.progress.shards.includes(this.currentLevel.unlocksShard)
      ) {
        this.saveState.progress.shards.push(this.currentLevel.unlocksShard);
      }`,
        replace: `      if (
        this.currentLevel.unlocksShard &&
        !this.saveState.progress.shards.includes(this.currentLevel.unlocksShard)
      ) {
        this.saveState.progress.shards.push(this.currentLevel.unlocksShard);
      }
      // Reward next locked rune on victory
      const nextRune = RUNE_ORDER.find((r) => !this.saveState.player.unlockedRunes.includes(r));
      if (nextRune) {
        this.saveState.player.unlockedRunes.push(nextRune);
        this.ui.showToast('Unlocked ' + RUNES[nextRune].name + '!');
      }`
      }
    ]
  },

  // 13. src/ui/UIManager.js
  {
    file: 'src/ui/UIManager.js',
    mode: 'edits',
    alreadyMarker: 'potionBelt:',
    edits: [
      {
        search: `import { GRAPHICS_PRESETS } from '../engine/GraphicsSettings.js';`,
        replace: `import { GRAPHICS_PRESETS } from '../engine/GraphicsSettings.js';
import { POTIONS, POTION_ORDER } from '../data/potions.js';`
      },
      {
        search: `      btnLockOnHud: document.getElementById('btn-lockon-hud'),
      lockOnStateText: document.getElementById('lockon-state-text'),
      btnPause: document.getElementById('btn-pause'),
      btnTouchLock: document.getElementById('btn-touch-lock'),

      hpFill: document.getElementById('hp-fill'),
      hpText: document.getElementById('hp-text'),
      manaFill: document.getElementById('mana-fill'),
      manaText: document.getElementById('mana-text'),
      staminaFill: document.getElementById('stamina-fill'),
      statusEffects: document.getElementById('status-effects'),

      wandName: document.getElementById('wand-name'),`,
        replace: `      btnInventoryHud: document.getElementById('btn-inventory-hud'),
      btnBrewingHud: document.getElementById('btn-brewing-hud'),
      btnLockOnHud: document.getElementById('btn-lockon-hud'),
      lockOnStateText: document.getElementById('lockon-state-text'),
      btnPause: document.getElementById('btn-pause'),
      btnTouchLock: document.getElementById('btn-touch-lock'),

      hpFill: document.getElementById('hp-fill'),
      shieldFill: document.getElementById('shield-fill'),
      hpText: document.getElementById('hp-text'),
      manaFill: document.getElementById('mana-fill'),
      manaText: document.getElementById('mana-text'),
      staminaFill: document.getElementById('stamina-fill'),
      potionBelt: document.getElementById('potion-belt'),
      statusEffects: document.getElementById('status-effects'),

      wandCard: document.getElementById('wand-card'),
      wandName: document.getElementById('wand-name'),`
      },
      {
        search: `      btnPauseSettings: document.getElementById('btn-pause-settings'),`,
        replace: `      btnPauseInventory: document.getElementById('btn-pause-inventory'),
      btnPauseBrewing: document.getElementById('btn-pause-brewing'),
      btnPauseSettings: document.getElementById('btn-pause-settings'),`
      },
      {
        search: `    click(this.el.btnPause, () => handlers.onPause());
    click(this.el.btnLockOnHud, () => handlers.onToggleLockOn());

    click(this.el.btnResume, () => handlers.onResume());
    click(this.el.btnRestart, () => handlers.onRestart());
    click(this.el.btnPauseSettings, () => this.openSettings('pause'));`,
        replace: `    click(this.el.btnInventoryHud, () => handlers.onOpenInventory());
    click(this.el.btnBrewingHud, () => handlers.onOpenBrewing());
    click(this.el.wandCard, () => handlers.onCycleWand());
    click(this.el.btnPause, () => handlers.onPause());
    click(this.el.btnLockOnHud, () => handlers.onToggleLockOn());

    click(this.el.btnResume, () => handlers.onResume());
    click(this.el.btnRestart, () => handlers.onRestart());
    click(this.el.btnPauseInventory, () => handlers.onOpenInventory());
    click(this.el.btnPauseBrewing, () => handlers.onOpenBrewing());
    click(this.el.btnPauseSettings, () => this.openSettings('pause'));

    this._onUsePotionSlot = handlers.onUsePotionSlot;
    this._buildPotionBelt();`
      },
      {
        search: `  updateHud({ player, dragon, lockOnEnabled, fps, showFps }) {`,
        replace: `  _buildPotionBelt() {
    if (!this.el.potionBelt) return;
    this.el.potionBelt.innerHTML = '';
    this._potionSlotEls = [];
    POTION_ORDER.forEach((potId, idx) => {
      const p = POTIONS[potId];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'potion-slot-btn';
      btn.title = p.name + ' (' + p.hotkey + ')';
      btn.innerHTML =
        '<span class="potion-slot-key">' + p.hotkey + '·' + p.shortName + '</span>' +
        '<span class="potion-slot-count" style="color:' + p.color + '">0</span>';
      btn.addEventListener('click', () => {
        if (this._onUsePotionSlot) this._onUsePotionSlot(idx);
      });
      this.el.potionBelt.appendChild(btn);
      this._potionSlotEls.push({ btn, countEl: btn.querySelector('.potion-slot-count'), potId });
    });
  }

  updateHud({ player, dragon, lockOnEnabled, fps, showFps, saveState, buffPills = [] }) {`
      },
      {
        search: `    this.el.hpFill.style.width = \`\${hpPct}%\`;
    this.el.hpText.textContent = \`\${Math.ceil(player.hp)} / \${player.maxHp} HP\`;`,
        replace: `    this.el.hpFill.style.width = \`\${hpPct}%\`;
    if (this.el.shieldFill) {
      const shPct = Math.min(100, (player.shieldHp / Math.max(1, player.maxHp)) * 100);
      this.el.shieldFill.style.width = \`\${shPct}%\`;
    }
    const shText = player.shieldHp > 0 ? \` (+\${Math.ceil(player.shieldHp)})\` : '';
    this.el.hpText.textContent = \`\${Math.ceil(player.hp)} / \${player.maxHp} HP\${shText}\`;

    if (saveState && this._potionSlotEls) {
      const pots = saveState.player.potions || {};
      for (const slot of this._potionSlotEls) {
        const qty = pots[slot.potId] || 0;
        slot.countEl.textContent = String(qty);
        slot.btn.disabled = qty <= 0;
      }
    }`
      },
      {
        search: `      this.el.statusEffects.innerHTML = dragon.burnTimer > 0
        ? \`<span class="status-pill">🔥 Sylvaris Burning (\${dragon.burnTimer.toFixed(1)}s)</span>\`
        : '';`,
        replace: `      const pills = buffPills.map((b) => \`<span class="status-pill \${b.kind}">\${b.text}</span>\`);
      if (dragon.burnTimer > 0) {
        pills.push(\`<span class="status-pill">🔥 Burn (\${dragon.burnTimer.toFixed(1)}s)</span>\`);
      }
      if (dragon.freezeTimer > 0) {
        pills.push(\`<span class="status-pill frost">❄ Frozen (\${dragon.freezeTimer.toFixed(1)}s)</span>\`);
      } else if (dragon.slowTimer > 0) {
        pills.push(\`<span class="status-pill frost">❄ Chilled (\${dragon.slowTimer.toFixed(1)}s)</span>\`);
      }
      if (dragon.rootTimer > 0) {
        pills.push(\`<span class="status-pill root">🌿 Rooted (\${dragon.rootTimer.toFixed(1)}s)</span>\`);
      }
      this.el.statusEffects.innerHTML = pills.join('');`
      }
    ]
  },

  // 14. src/main.js
  {
    file: 'src/main.js',
    mode: 'edits',
    alreadyMarker: 'new InventoryUI()',
    edits: [
      {
        search: `import { UIManager } from './ui/UIManager.js';
import { GameEngine } from './engine/GameEngine.js';`,
        replace: `import { UIManager } from './ui/UIManager.js';
import { InventoryUI } from './ui/InventoryUI.js';
import { BrewingUI } from './ui/BrewingUI.js';
import { GameEngine } from './engine/GameEngine.js';`
      },
      {
        search: `  const ui = new UIManager();
  const engine = new GameEngine({
    canvas,
    audio,
    saveManager,
    saveState,
    ui
  });`,
        replace: `  const ui = new UIManager();
  const inventoryUI = new InventoryUI();
  const brewingUI = new BrewingUI();
  const engine = new GameEngine({
    canvas,
    audio,
    saveManager,
    saveState,
    ui,
    inventoryUI,
    brewingUI
  });

  inventoryUI.bindHandlers({
    onUiClick: () => audio.playUiClick(),
    onClose: () => engine.closeModals(),
    onEquipWand: (wandId) => engine.equipWand(wandId),
    onUnlockWand: (wandId) => engine.unlockWand(wandId),
    onUpgradeWand: (wandId) => engine.upgradeWand(wandId),
    onSocketRune: (wandId, slotIdx, runeId) => engine.socketRune(wandId, slotIdx, runeId),
    onGrantTestKit: () => engine.grantPhase2TestKit()
  });

  brewingUI.bindHandlers({
    onUiClick: () => audio.playUiClick(),
    onClose: () => engine.closeModals(),
    onBrew: (potionId) => engine.brewPotion(potionId)
  });`
      },
      {
        search: `    onToggleLockOn: () => engine.toggleLockOn(),
    onSelectDifficulty: (diff) => engine.applyDifficulty(diff),`,
        replace: `    onToggleLockOn: () => engine.toggleLockOn(),
    onOpenInventory: () => engine.openInventory(),
    onOpenBrewing: () => engine.openBrewing(),
    onCycleWand: () => engine.cycleWand(1),
    onUsePotionSlot: (slotIdx) => engine.usePotionSlot(slotIdx),
    onSelectDifficulty: (diff) => engine.applyDifficulty(diff),`
      }
    ]
  }
];

// ---------------------------------------------------------------------------
// Rollback Handler
// ---------------------------------------------------------------------------
function runRollback() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    console.error('[ROLLBACK FAILED] No Phase 2 backup manifest found at:', MANIFEST_PATH);
    process.exit(1);
  }
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  for (const rel of manifest.modified || []) {
    const src = path.join(BACKUP_DIR, rel);
    const dst = path.join(ROOT, rel);
    if (!fs.existsSync(src)) {
      console.error('[ROLLBACK ERROR] Missing backup file:', src);
      process.exit(1);
    }
    fs.copyFileSync(src, dst);
    console.log('[RESTORED]', rel);
  }
  for (const rel of manifest.created || []) {
    const dst = path.join(ROOT, rel);
    if (fs.existsSync(dst)) {
      fs.unlinkSync(dst);
      console.log('[REMOVED]', rel);
    }
  }
  console.log('\nPhase 2 rollback complete.');
}

// ---------------------------------------------------------------------------
// Main Preflight + Apply Engine
// ---------------------------------------------------------------------------
function runPatch() {
  const plan = [];
  const errors = [];

  for (const patch of PATCHES) {
    const absPath = path.join(ROOT, patch.file);
    if (!fs.existsSync(absPath)) {
      errors.push(`${patch.file}: file not found.`);
      continue;
    }

    const original = fs.readFileSync(absPath, 'utf8').replace(/\r\n/g, '\n');

    if (patch.alreadyMarker && original.includes(patch.alreadyMarker)) {
      plan.push({ file: patch.file, absPath, status: 'already', original, next: original });
      continue;
    }

    if (patch.mode === 'replace-file') {
      let ok = true;
      for (const sig of patch.expected || []) {
        if (!original.includes(sig)) {
          errors.push(`${patch.file}: missing expected signature -> ${JSON.stringify(sig)}`);
          ok = false;
        }
      }
      if (ok) {
        plan.push({ file: patch.file, absPath, status: 'modify', original, next: patch.content });
      }
    } else if (patch.mode === 'edits') {
      let working = original;
      let ok = true;
      for (let i = 0; i < patch.edits.length; i++) {
        const ed = patch.edits[i];
        const count = countOccurrences(working, ed.search);
        if (count === 0) {
          errors.push(`${patch.file} (edit #${i + 1}): expected anchor not found -> ${JSON.stringify(ed.search.slice(0, 72))}`);
          ok = false;
        } else if (count > 1) {
          errors.push(`${patch.file} (edit #${i + 1}): anchor matched ${count} times (must match once) -> ${JSON.stringify(ed.search.slice(0, 72))}`);
          ok = false;
        } else {
          working = working.replace(ed.search, ed.replace);
        }
      }
      if (ok) {
        plan.push({ file: patch.file, absPath, status: 'modify', original, next: working });
      }
    }
  }

  if (errors.length > 0) {
    console.error('\n[PREFLIGHT FAILED] Zero files were modified:\n');
    for (const err of errors) console.error('  ✗', err);
    process.exit(1);
  }

  const toModify = plan.filter((p) => p.status === 'modify');
  const alreadyDone = plan.filter((p) => p.status === 'already');

  if (IS_DRY_RUN) {
    console.log('=== Phase 2 Dry Run (no files will be written) ===\n');
    for (const p of alreadyDone) {
      console.log(`[ALREADY APPLIED] ${p.file}`);
    }
    for (const p of toModify) {
      console.log(`\n[MODIFY] ${p.file}`);
      console.log(buildUnifiedDiff(p.file, p.original, p.next));
    }
    console.log(`\nSummary: ${toModify.length} to modify, ${alreadyDone.length} already applied, 0 errors.`);
    return;
  }

  if (toModify.length === 0) {
    console.log('Phase 2 patch is already applied to all files. Nothing to do.');
    return;
  }

  // Backup original files only if not already backed up from an earlier run
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const existingManifest = fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    : { modified: [], created: [] };

  for (const p of toModify) {
    const backupTarget = path.join(BACKUP_DIR, p.file);
    if (!fs.existsSync(backupTarget)) {
      fs.mkdirSync(path.dirname(backupTarget), { recursive: true });
      fs.writeFileSync(backupTarget, p.original, 'utf8');
      if (!existingManifest.modified.includes(p.file)) {
        existingManifest.modified.push(p.file);
      }
    }
  }
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(existingManifest, null, 2), 'utf8');

  // Apply verified writes
  for (const p of toModify) {
    fs.writeFileSync(p.absPath, p.next, 'utf8');
    console.log('[UPDATED]', p.file);
  }
  for (const p of alreadyDone) {
    console.log('[SKIPPED - ALREADY APPLIED]', p.file);
  }

  console.log(`\nPhase 2 applied cleanly (${toModify.length} files updated).`);
  console.log('Backups saved to .patch-backups/phase2/ (run "node patch-phase2.js --rollback" to undo).');
}

if (IS_ROLLBACK) {
  runRollback();
} else {
  runPatch();
}