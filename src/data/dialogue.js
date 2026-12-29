export const CHARACTERS = {
  kaelen: {
    id: 'kaelen',
    name: 'Kaelen Voss',
    role: 'Apprentice Rune-Mage',
    accent: '#f0be63'
  },
  veyra: {
    id: 'veyra',
    name: 'Archmage Veyra Solis',
    role: 'Keeper of the Elder Rune',
    accent: '#b784ff'
  },
  dorian: {
    id: 'dorian',
    name: 'Dorian Thorne',
    role: 'Rival Prodigy',
    accent: '#ff7066'
  }
};

export const STORY_SCENES = {
  chapter1_intro: {
    id: 'chapter1_intro',
    chapter: 1,
    title: 'Chapter I — The Fractured Canopy',
    lines: [
      {
        speaker: 'veyra',
        text: 'The Elder Rune shattered into six shards, Kaelen. The first fell into the Whispering Thicket and twisted its guardian.'
      },
      {
        speaker: 'kaelen',
        text: 'Sylvaris? The forest drake has sheltered these roots for centuries.'
      },
      {
        speaker: 'veyra',
        text: 'Clear the corrupted anchors with Embertwig and calm Sylvaris. Watch for Dorian—he already hunts the shards for himself.'
      }
    ]
  },
  chapter1_victory: {
    id: 'chapter1_victory',
    chapter: 1,
    title: 'The Verdant Shard',
    lines: [
      {
        speaker: 'dorian',
        text: 'Not bad for Veyra’s favourite errand-runner. You claimed the Verdant Shard—let us see if you survive the ice.'
      },
      {
        speaker: 'kaelen',
        text: 'Dorian! Why are you racing to take the shards instead of helping restore the seal?'
      },
      {
        speaker: 'dorian',
        text: 'Because I read what Veyra locked out of the library. Meet me on Frostveil Shelf when you are ready to wake up.'
      }
    ]
  },
  chapter2_intro: {
    id: 'chapter2_intro',
    chapter: 2,
    title: 'Chapter II — Frostveil Shelf',
    lines: [
      {
        speaker: 'veyra',
        text: 'Ignore Dorian’s provocations, Kaelen. The second shard froze the northern shelf and woke Kryovex.'
      },
      {
        speaker: 'kaelen',
        text: 'The frost feels unnatural—like the glacier itself is holding its breath around a cage.'
      },
      {
        speaker: 'veyra',
        text: 'Shatter the rime anchors and take the Glacier Spire if you need cold against fire ahead. Do not linger.'
      }
    ]
  },
  chapter2_victory: {
    id: 'chapter2_victory',
    chapter: 2,
    title: 'Echoes Under Ice',
    lines: [
      {
        speaker: 'kaelen',
        text: 'Wait—when Kryovex fell, the shard did not shatter like wild corruption. It chimed like a key turning in a lock.'
      },
      {
        speaker: 'dorian',
        text: 'Starting to hear it? Those dragons were never randomly cursed. Keep climbing to Cindermaw Caldera.'
      }
    ]
  },
  chapter3_intro: {
    id: 'chapter3_intro',
    chapter: 3,
    title: 'Chapter III — Cindermaw Caldera',
    lines: [
      {
        speaker: 'dorian',
        text: 'Smell the ash, Kaelen? Ignis-Mor has been burning in this pit for thirty years—ever since the night Veyra became Archmage.'
      },
      {
        speaker: 'kaelen',
        text: 'Are you claiming Veyra was here when the Elder Rune broke?'
      },
      {
        speaker: 'dorian',
        text: 'Check the rune anchors. Every single one carries the seal-work of the Citadel Order.'
      }
    ]
  },
  chapter3_victory: {
    id: 'chapter3_victory',
    chapter: 3,
    title: 'The Ember Shard',
    lines: [
      {
        speaker: 'kaelen',
        text: 'Three shards recovered. And Dorian was right—the glyphs inside Ignis-Mor’s chest were Archmage bindings.'
      },
      {
        speaker: 'veyra',
        text: 'Enough hesitation, Kaelen. The fourth shard sinks deeper in the Drowned Sanctum. Speak to me when the tide clears.'
      }
    ]
  },
  chapter4_intro: {
    id: 'chapter4_intro',
    chapter: 4,
    title: 'Chapter IV — Drowned Sanctum',
    lines: [
      {
        speaker: 'kaelen',
        text: 'Archmage Veyra, the carvings in the caldera matched your own staff sigil. What really happened to the Elder Rune?'
      },
      {
        speaker: 'veyra',
        text: 'Some truths crush apprentices before they are strong enough to bear them. Calm Thalassar first.'
      },
      {
        speaker: 'dorian',
        text: 'She will keep lying until the last lock opens. Dive into the Choir, Kaelen—the drowned stones remember everything.'
      }
    ]
  },
  chapter4_victory: {
    id: 'chapter4_victory',
    chapter: 4,
    title: 'Memory of the Choir',
    lines: [
      {
        speaker: 'kaelen',
        text: 'Thalassar’s memory showed me the night of the fracture. The Elder Rune did not break by accident.'
      },
      {
        speaker: 'veyra',
        text: 'Then climb to Tempest Crags, Kaelen. I will hide nothing more from you.'
      }
    ]
  },
  chapter5_intro: {
    id: 'chapter5_intro',
    chapter: 5,
    title: 'Chapter V — The Shattered Truth',
    lines: [
      {
        speaker: 'veyra',
        text: 'Thirty years ago, Nyxarion rose from the Void Citadel to unmake the realms. The intact Elder Rune could not hold it.'
      },
      {
        speaker: 'veyra',
        text: 'So I split the Rune myself—binding five fragments into the realm dragons as living locks, and sealing the sixth inside the Citadel.'
      },
      {
        speaker: 'kaelen',
        text: 'You turned five guardians into prison chains... and sent me to gather the shards so I could reforge the cage?'
      },
      {
        speaker: 'veyra',
        text: 'My strength is fading, Kaelen. Without a new Keeper to restore the seal, the Void spills into every realm.'
      },
      {
        speaker: 'dorian',
        text: 'Or we end her gilded prison forever! Once Nyxarion falls, shatter the shards and free rune magic from the Order’s chains.'
      }
    ]
  },
  chapter5_victory: {
    id: 'chapter5_victory',
    chapter: 5,
    title: 'Storm’s End',
    lines: [
      {
        speaker: 'kaelen',
        text: 'Five shards hum in unison. The bridge to the Void Citadel is open—and soon I must decide what kind of world comes next.'
      }
    ]
  },
  chapter6_intro: {
    id: 'chapter6_intro',
    chapter: 6,
    title: 'Chapter VI — The Void Citadel',
    lines: [
      {
        speaker: 'veyra',
        text: 'Beyond these broken halls waits Nyxarion, Vessel of the Broken Seal. Whatever you choose afterward, it must fall first.'
      },
      {
        speaker: 'dorian',
        text: 'For once, the Archmage and I agree. Bring down the Void dragon, Kaelen—then choose between her cage and our freedom.'
      }
    ]
  },
  chapter6_boss_intro: {
    id: 'chapter6_boss_intro',
    chapter: 6,
    title: 'Throne of the Broken Seal',
    lines: [
      {
        speaker: 'kaelen',
        text: 'All six shards burn in the air. Nyxarion—let us end this cycle once and for all!'
      }
    ]
  },
  ending_restore_seal: {
    id: 'ending_restore_seal',
    chapter: 6,
    title: 'Ending I — The Restored Seal',
    lines: [
      {
        speaker: 'kaelen',
        text: 'I will not gamble every realm on chaos, Dorian. Raise the shards—the Elder Rune will stand whole again.'
      },
      {
        speaker: 'veyra',
        text: 'Thank you, Kaelen. The dragons sleep in peace, and the seal holds for another age—this time without chains.'
      },
      {
        speaker: 'dorian',
        text: 'Hmph... stubborn to the end. Keep your watch well, Keeper. I will be watching if the Order ever falters.'
      }
    ]
  },
  ending_unbound_age: {
    id: 'ending_unbound_age',
    chapter: 6,
    title: 'Ending II — The Unbound Age',
    lines: [
      {
        speaker: 'kaelen',
        text: 'No more secret prisons, Veyra. No more guardians bound in pain. Let the Elder Rune dissolve back into the world.'
      },
      {
        speaker: 'dorian',
        text: 'Look at the sky! Raw rune-light pouring across all six realms—wild, dangerous, and finally free.'
      },
      {
        speaker: 'veyra',
        text: 'A perilous dawn, Kaelen... yet perhaps your generation is braver than mine. Walk carefully in the age you have made.'
      }
    ]
  }
};

export const LEVEL_INTRO_SCENES = {
  forest_exp_1: 'chapter1_intro',
  glacier_exp_1: 'chapter2_intro',
  volcano_exp_1: 'chapter3_intro',
  ruins_exp_1: 'chapter4_intro',
  storm_exp_1: 'chapter5_intro',
  void_exp_1: 'chapter6_intro',
  void_boss_1: 'chapter6_boss_intro'
};

export const LEVEL_VICTORY_SCENES = {
  forest_boss_1: 'chapter1_victory',
  glacier_boss_1: 'chapter2_victory',
  volcano_boss_1: 'chapter3_victory',
  ruins_boss_1: 'chapter4_victory',
  storm_boss_1: 'chapter5_victory'
};

export const LORE_ENTRIES = {
  lore_forest_1: {
    id: 'lore_forest_1',
    chapter: 1,
    realm: 'Whispering Thicket',
    title: 'Bark-Carved Oath',
    text: 'Before the fracture, the Elder Rune sang through the canopy. Sylvaris let mages gather Sunleaf petals beneath its boughs in peace.'
  },
  lore_forest_2: {
    id: 'lore_forest_2',
    chapter: 1,
    realm: 'Whispering Thicket',
    title: 'Dorian’s Discarded Note',
    text: '“Veyra calls it blight, yet the roots grew in perfect hexagonal wards around the shard. Corruption does not measure angles.” — D.T.'
  },
  lore_glacier_1: {
    id: 'lore_glacier_1',
    chapter: 2,
    realm: 'Frostveil Shelf',
    title: 'Surveyor’s Ice-Log',
    text: 'The shelf froze overnight thirty winters ago. Every frost spire leans inward toward the Sovereign’s basin like iron filings around a lodestone.'
  },
  lore_glacier_2: {
    id: 'lore_glacier_2',
    chapter: 2,
    realm: 'Frostveil Shelf',
    title: 'Choir Resonance Fragment',
    text: 'When the wind blows across the rime pillars, a single chord repeats—the same sealing cadence taught to senior Archmages.'
  },
  lore_volcano_1: {
    id: 'lore_volcano_1',
    chapter: 3,
    realm: 'Cindermaw Caldera',
    title: 'Forgemaster’s Ledger',
    text: 'Three rune-anchors were forged here from volcanic iron under sealed Archmage orders. Their purpose was listed only as “Containment.”'
  },
  lore_volcano_2: {
    id: 'lore_volcano_2',
    chapter: 3,
    realm: 'Cindermaw Caldera',
    title: 'Scorched Order Seal',
    text: 'Half-melted wax stamped with Veyra Solis’s sunburst emblem. Someone stood at the rim of the caldera the night Ignis-Mor raged.'
  },
  lore_ruins_1: {
    id: 'lore_ruins_1',
    chapter: 4,
    realm: 'Drowned Sanctum',
    title: 'Sunken Canticle',
    text: 'The Drowned Choir sang to keep the sea-gate closed. When the shard descended, their bells struck six times—one for each living lock.'
  },
  lore_ruins_2: {
    id: 'lore_ruins_2',
    chapter: 4,
    realm: 'Drowned Sanctum',
    title: 'Veyra’s Unsent Confession',
    text: '“Forgive me, Thalassar. You did not ask to become a bolt upon the Void’s door. If a kinder mage comes after me, let them judge me.”'
  },
  lore_storm_1: {
    id: 'lore_storm_1',
    chapter: 5,
    realm: 'Tempest Crags',
    title: 'Sky-Iron Chronometer',
    text: 'The lightning storms above Tempest Crags surge every time one of the lower shards is removed—as if a distant tether is snapping free.'
  },
  lore_storm_2: {
    id: 'lore_storm_2',
    chapter: 5,
    realm: 'Tempest Crags',
    title: 'Dorian’s Manifesto',
    text: '“An order that cages dragons in secret will cage mages next. Break the Elder Rune completely and let no single Keeper rule the ley-lines.”'
  },
  lore_void_1: {
    id: 'lore_void_1',
    chapter: 6,
    realm: 'The Void Citadel',
    title: 'Epitaph of the First Keeper',
    text: 'Before Veyra, seven Keepers held the Void at bay. None survived the weight of an unbroken Elder Rune for more than a single lifetime.'
  },
  lore_void_2: {
    id: 'lore_void_2',
    chapter: 6,
    realm: 'The Void Citadel',
    title: 'The Sixth Shard’s Whisper',
    text: 'A seal protects by narrowing what can exist; an unbound tide frees all things, wonder and ruin alike. Choose with open eyes.'
  }
};

export const LORE_ORDER = Object.keys(LORE_ENTRIES);

export const FINAL_CHOICE = {
  title: 'The Fate of the Elder Rune',
  prompt: 'Nyxarion falls silent and all six shards hover before you. Archmage Veyra asks you to mend the Seal; Dorian urges you to shatter the cycle forever.',
  options: [
    {
      id: 'restore_seal',
      endingId: 'restore_seal',
      sceneId: 'ending_restore_seal',
      speaker: 'veyra',
      label: 'Restore the Elder Seal',
      tag: 'Side with Archmage Veyra',
      description: 'Mend the six shards into a calm, gentler seal—protecting the realms and letting the guardians rest.'
    },
    {
      id: 'unbound_age',
      endingId: 'unbound_age',
      sceneId: 'ending_unbound_age',
      speaker: 'dorian',
      label: 'Shatter the Cycle',
      tag: 'Side with Dorian Thorne',
      description: 'Dissolve the Elder Rune across the sky—freeing raw magic from the Order’s control forever.'
    }
  ]
};

export const ENDINGS = {
  restore_seal: {
    id: 'restore_seal',
    title: 'The Restored Seal',
    summary: 'Kaelen mends the Elder Rune, honouring Archmage Veyra’s vigilance and calming the six realms without chaining their guardians.'
  },
  unbound_age: {
    id: 'unbound_age',
    title: 'The Unbound Age',
    summary: 'Kaelen sides with Dorian to break the ancient cycle, releasing radiant rune magic across an untamed, free world.'
  }
};
