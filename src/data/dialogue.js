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
        text: 'Sylvaris? The forest drake has guarded these roots for centuries.'
      },
      {
        speaker: 'veyra',
        text: 'Take Embertwig. Cleanse the corruption with fire—and watch for Dorian. He already hunts the shards for himself.'
      }
    ]
  },
  chapter1_victory: {
    id: 'chapter1_victory',
    chapter: 1,
    title: 'The Verdant Shard',
    lines: [
      {
        speaker: 'kaelen',
        text: 'The purple blight is fading from the canopy. One shard recovered—five remain across the realms.'
      }
    ]
  }
};

export const ENDINGS = {
  restore_seal: {
    id: 'restore_seal',
    title: 'The Restored Seal',
    summary: 'Kaelen mends the Elder Rune, honouring Archmage Veyra’s sacrifice and calming the six realms.'
  },
  unbound_age: {
    id: 'unbound_age',
    title: 'The Unbound Age',
    summary: 'Kaelen sides with Dorian to break the ancient cycle, freeing raw rune magic across an uncertain world.'
  }
};
