import {
  CHARACTERS,
  ENDINGS,
  FINAL_CHOICE,
  LEVEL_INTRO_SCENES,
  LEVEL_VICTORY_SCENES,
  LORE_ENTRIES,
  LORE_ORDER,
  STORY_SCENES
} from '../data/dialogue.js';

export class StorySystem {
  constructor() {
    this.characters = CHARACTERS;
    this.scenes = STORY_SCENES;
    this.endings = ENDINGS;
    this.lore = LORE_ENTRIES;
    this.loreOrder = LORE_ORDER;
    this.finalChoice = FINAL_CHOICE;
  }

  getCharacter(speakerId) {
    return this.characters[speakerId] || {
      id: 'narrator',
      name: 'Chronicle',
      role: 'Elder Rune',
      accent: '#f0be63'
    };
  }

  getScene(sceneId) {
    return this.scenes[sceneId] || null;
  }

  hasSeenScene(saveState, sceneId) {
    const seen = saveState && saveState.progress && saveState.progress.seenScenes;
    return Array.isArray(seen) && seen.includes(sceneId);
  }

  markSceneSeen(saveState, sceneId) {
    if (!saveState || !saveState.progress || !sceneId) return;
    if (!Array.isArray(saveState.progress.seenScenes)) {
      saveState.progress.seenScenes = [];
    }
    if (!saveState.progress.seenScenes.includes(sceneId)) {
      saveState.progress.seenScenes.push(sceneId);
    }
  }

  getIntroSceneForLevel(levelId, saveState) {
    const sceneId = LEVEL_INTRO_SCENES[levelId];
    if (!sceneId || this.hasSeenScene(saveState, sceneId)) return null;
    return this.getScene(sceneId);
  }

  getVictorySceneForLevel(levelId, saveState) {
    const sceneId = LEVEL_VICTORY_SCENES[levelId];
    if (!sceneId || this.hasSeenScene(saveState, sceneId)) return null;
    return this.getScene(sceneId);
  }

  getLore(loreId) {
    return this.lore[loreId] || null;
  }

  getAllLore() {
    return this.loreOrder.map((id) => this.lore[id]);
  }

  getFinalChoice() {
    return this.finalChoice;
  }

  getEnding(endingId) {
    return this.endings[endingId] || null;
  }
}
