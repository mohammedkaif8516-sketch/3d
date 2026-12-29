import './style.css';
import { AudioEngine } from './audio/AudioEngine.js';
import { SaveManager } from './engine/SaveManager.js';
import { UIManager } from './ui/UIManager.js';
import { InventoryUI } from './ui/InventoryUI.js';
import { BrewingUI } from './ui/BrewingUI.js';
import { RealmMapUI } from './ui/RealmMapUI.js';
import { DialogueUI } from './ui/DialogueUI.js';
import { GameEngine } from './engine/GameEngine.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const saveManager = new SaveManager();
  const saveState = saveManager.load();

  const audio = new AudioEngine();
  audio.setVolume(saveState.settings.volume ?? 0.7);

  const ui = new UIManager();
  const inventoryUI = new InventoryUI();
  const brewingUI = new BrewingUI();
  const realmMapUI = new RealmMapUI();
  const dialogueUI = new DialogueUI();
  const engine = new GameEngine({
    canvas,
    audio,
    saveManager,
    saveState,
    ui,
    inventoryUI,
    brewingUI,
    realmMapUI,
    dialogueUI
  });

  dialogueUI.bindHandlers({
    onUiClick: () => audio.playUiClick()
  });

  realmMapUI.bindHandlers({
    onUiClick: () => audio.playUiClick(),
    onClose: () => engine.closeModals(),
    onSelectLevel: (lvlId) => engine.startRun(lvlId),
    onUnlockAllRealms: () => engine.unlockAllRealms()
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
  });

  ui.bindHandlers({
    onUiClick: () => audio.playUiClick(),
    onStartRun: () => engine.startRun('forest_exp_1'),
    onContinueRun: () => engine.continueRun(),
    onNextLevel: () => engine.startNextLevel(),
    onRestart: () => engine.restartRun(),
    onPause: () => engine.pause(),
    onResume: () => engine.resume(),
    onQuitToMenu: () => engine.returnToMenu(),
    onResetSave: () => engine.resetSave(),
    onToggleLockOn: () => engine.toggleLockOn(),
    onOpenInventory: () => engine.openInventory(),
    onOpenBrewing: () => engine.openBrewing(),
    onOpenRealmMap: () => engine.openRealmMap(),
    onOpenLoreCodex: () => engine.openLoreCodex(),
    onCycleWand: () => engine.cycleWand(1),
    onUsePotionSlot: (slotIdx) => engine.usePotionSlot(slotIdx),
    onSelectDifficulty: (diff) => engine.applyDifficulty(diff),
    onSelectPreset: (preset) => engine.applyGraphicsPreset(preset),
    onSettingsPatch: (patch) => engine.applySettingsPatch(patch)
  });

  ui.showMainMenu(saveState);
  engine.startLoop();

  // Save cleanly and auto-pause active combat if the tab is backgrounded or closed
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (engine.mode === 'playing') {
        engine.pause();
      }
      saveManager.save(engine.saveState);
    }
  });
}

bootstrap();
