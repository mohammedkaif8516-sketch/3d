import { CHARACTERS, ENDINGS, STORY_SCENES } from '../data/dialogue.js';

// Phase 3 placeholder: manages chapter intros, dialogue scenes, lore pickups, and endings.
export class StorySystem {
  constructor() {
    this.characters = CHARACTERS;
    this.scenes = STORY_SCENES;
    this.endings = ENDINGS;
  }

  getScene(sceneId) {
    return this.scenes[sceneId] || null;
  }
}
