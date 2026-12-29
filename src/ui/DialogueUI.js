// Phase 3 placeholder: Skippable dialogue scene player and lore pickup viewer.
export class DialogueUI {
  constructor() {
    this.isOpen = false;
  }

  showScene() {
    this.isOpen = true;
  }

  hide() {
    this.isOpen = false;
  }
}
