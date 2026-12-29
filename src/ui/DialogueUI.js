// Phase 3: Skippable Dialogue Player, Lore Pickup / Codex Viewer & Final Choice Modal
export class DialogueUI {
  constructor() {
    this.isOpen = false;
    this.activeView = null; // dialogue | lore | choice
    this.currentScene = null;
    this.lineIndex = 0;
    this.storySystem = null;
    this.onComplete = null;
    this.handlers = { onUiClick: () => {} };

    this.dialogueModal = document.getElementById('dialogue-modal');
    this.sceneTitleEl = document.getElementById('dialogue-scene-title');
    this.progressEl = document.getElementById('dialogue-progress');
    this.avatarEl = document.getElementById('dialogue-avatar');
    this.speakerNameEl = document.getElementById('dialogue-speaker-name');
    this.speakerRoleEl = document.getElementById('dialogue-speaker-role');
    this.textEl = document.getElementById('dialogue-text');
    this.btnNext = document.getElementById('btn-dialogue-next');
    this.btnSkip = document.getElementById('btn-dialogue-skip');

    this.loreModal = document.getElementById('lore-modal');
    this.loreTitleEl = document.getElementById('lore-modal-title');
    this.loreBadgeEl = document.getElementById('lore-modal-badge');
    this.loreBodyEl = document.getElementById('lore-modal-body');
    this.btnCloseLore = document.getElementById('btn-close-lore');

    this.choiceModal = document.getElementById('choice-modal');
    this.choiceTitleEl = document.getElementById('choice-title');
    this.choicePromptEl = document.getElementById('choice-prompt');
    this.choiceOptionsEl = document.getElementById('choice-options');

    this._bindEvents();
  }

  bindHandlers(handlers) {
    this.handlers = { ...this.handlers, ...handlers };
  }

  _bindEvents() {
    if (this.btnNext) {
      this.btnNext.addEventListener('click', () => {
        this.handlers.onUiClick();
        this.advanceLine();
      });
    }
    if (this.btnSkip) {
      this.btnSkip.addEventListener('click', () => {
        this.handlers.onUiClick();
        this._finishDialogue();
      });
    }
    if (this.btnCloseLore) {
      this.btnCloseLore.addEventListener('click', () => {
        this.handlers.onUiClick();
        this._finishLore();
      });
    }
    window.addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      if (this.activeView === 'dialogue' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        this.handlers.onUiClick();
        this.advanceLine();
      } else if (this.activeView === 'lore' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        this.handlers.onUiClick();
        this._finishLore();
      }
    });
  }

  showScene(scene, storySystem, onComplete = null) {
    if (!scene || !Array.isArray(scene.lines) || scene.lines.length === 0) {
      if (onComplete) onComplete();
      return;
    }
    this.hide(false);
    this.isOpen = true;
    this.activeView = 'dialogue';
    this.currentScene = scene;
    this.storySystem = storySystem;
    this.lineIndex = 0;
    this.onComplete = onComplete;

    this._renderDialogueLine();
    if (this.dialogueModal) this.dialogueModal.classList.remove('hidden');
  }

  _renderDialogueLine() {
    if (!this.currentScene) return;
    const total = this.currentScene.lines.length;
    const line = this.currentScene.lines[this.lineIndex];
    const speaker = this.storySystem
      ? this.storySystem.getCharacter(line.speaker)
      : { name: line.speaker, role: '', accent: '#f0be63' };

    if (this.sceneTitleEl) this.sceneTitleEl.textContent = this.currentScene.title || 'Chronicle';
    if (this.progressEl) this.progressEl.textContent = (this.lineIndex + 1) + ' / ' + total;
    if (this.speakerNameEl) {
      this.speakerNameEl.textContent = speaker.name;
      this.speakerNameEl.style.color = speaker.accent;
    }
    if (this.speakerRoleEl) this.speakerRoleEl.textContent = speaker.role || '';
    if (this.avatarEl) {
      this.avatarEl.textContent = speaker.name.charAt(0).toUpperCase();
      this.avatarEl.style.borderColor = speaker.accent;
      this.avatarEl.style.color = speaker.accent;
    }
    if (this.textEl) this.textEl.textContent = line.text;
    if (this.btnNext) {
      this.btnNext.textContent = this.lineIndex + 1 >= total ? 'Continue' : 'Next ▸';
    }
  }

  advanceLine() {
    if (this.activeView !== 'dialogue' || !this.currentScene) return;
    if (this.lineIndex + 1 < this.currentScene.lines.length) {
      this.lineIndex += 1;
      this._renderDialogueLine();
    } else {
      this._finishDialogue();
    }
  }

  _finishDialogue() {
    const cb = this.onComplete;
    this.hide(false);
    if (cb) cb();
  }

  showLoreCard(loreEntry, onComplete = null) {
    if (!loreEntry) {
      if (onComplete) onComplete();
      return;
    }
    this.hide(false);
    this.isOpen = true;
    this.activeView = 'lore';
    this.onComplete = onComplete;

    if (this.loreTitleEl) this.loreTitleEl.textContent = loreEntry.title;
    if (this.loreBadgeEl) this.loreBadgeEl.textContent = 'Ch. ' + loreEntry.chapter + ' · ' + loreEntry.realm;
    if (this.loreBodyEl) {
      this.loreBodyEl.innerHTML =
        '<div class="lore-single-card">' +
          '<p>' + loreEntry.text + '</p>' +
          '<span class="lore-saved-note">✦ Recorded in your Lore Codex</span>' +
        '</div>';
    }
    if (this.btnCloseLore) this.btnCloseLore.textContent = 'Continue';
    if (this.loreModal) this.loreModal.classList.remove('hidden');
  }

  showLoreCodex(saveState, storySystem, onComplete = null) {
    this.hide(false);
    this.isOpen = true;
    this.activeView = 'lore';
    this.onComplete = onComplete;

    const found = (saveState && saveState.progress && saveState.progress.loreFound) || [];
    const allLore = storySystem ? storySystem.getAllLore() : [];

    if (this.loreTitleEl) this.loreTitleEl.textContent = 'Lore Codex';
    if (this.loreBadgeEl) this.loreBadgeEl.textContent = 'Discovered: ' + found.length + ' / ' + allLore.length;

    if (this.loreBodyEl) {
      const list = document.createElement('div');
      list.className = 'lore-codex-list';
      for (const entry of allLore) {
        const unlocked = found.includes(entry.id);
        const card = document.createElement('div');
        card.className = 'lore-codex-item' + (unlocked ? '' : ' locked');
        card.innerHTML =
          '<div class="lore-codex-head">' +
            '<strong>' + (unlocked ? entry.title : 'Undiscovered Tablet') + '</strong>' +
            '<span>Ch. ' + entry.chapter + ' · ' + entry.realm + '</span>' +
          '</div>' +
          '<p>' + (unlocked ? entry.text : 'Explore ' + entry.realm + ' to uncover this Elder Rune tablet.') + '</p>';
        list.appendChild(card);
      }
      this.loreBodyEl.innerHTML = '';
      this.loreBodyEl.appendChild(list);
    }

    if (this.btnCloseLore) this.btnCloseLore.textContent = 'Close Codex';
    if (this.loreModal) this.loreModal.classList.remove('hidden');
  }

  _finishLore() {
    const cb = this.onComplete;
    this.hide(false);
    if (cb) cb();
  }

  showFinalChoice(choiceData, storySystem, onChoose) {
    this.hide(false);
    this.isOpen = true;
    this.activeView = 'choice';
    this.onComplete = null;

    if (this.choiceTitleEl) this.choiceTitleEl.textContent = choiceData.title;
    if (this.choicePromptEl) this.choicePromptEl.textContent = choiceData.prompt;

    if (this.choiceOptionsEl) {
      this.choiceOptionsEl.innerHTML = '';
      for (const opt of choiceData.options) {
        const speaker = storySystem ? storySystem.getCharacter(opt.speaker) : { accent: '#f0be63' };
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-card';
        btn.style.borderColor = speaker.accent + '88';
        btn.innerHTML =
          '<span class="choice-tag" style="color:' + speaker.accent + '">' + opt.tag + '</span>' +
          '<strong>' + opt.label + '</strong>' +
          '<p>' + opt.description + '</p>';
        btn.addEventListener('click', () => {
          this.handlers.onUiClick();
          this.hide(false);
          if (onChoose) onChoose(opt);
        });
        this.choiceOptionsEl.appendChild(btn);
      }
    }

    if (this.choiceModal) this.choiceModal.classList.remove('hidden');
  }

  handleEscape() {
    if (!this.isOpen) return;
    if (this.activeView === 'dialogue') {
      this._finishDialogue();
    } else if (this.activeView === 'lore') {
      this._finishLore();
    }
    // Final choice intentionally cannot be dismissed with Escape
  }

  hide(clearCallback = true) {
    this.isOpen = false;
    this.activeView = null;
    this.currentScene = null;
    if (clearCallback) this.onComplete = null;
    if (this.dialogueModal) this.dialogueModal.classList.add('hidden');
    if (this.loreModal) this.loreModal.classList.add('hidden');
    if (this.choiceModal) this.choiceModal.classList.add('hidden');
  }
}
