import './style.css';
import { AudioEngine } from './audio/AudioEngine.js';
import { SaveManager } from './engine/SaveManager.js';
import { UIManager } from './ui/UIManager.js';
import { GameEngine } from './engine/GameEngine.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const saveManager = new SaveManager();
  const saveState = saveManager.load();

  const audio = new AudioEngine();
  audio.setVolume(saveState.settings.volume ?? 0.7);

  const ui = new UIManager();
  const engine = new GameEngine({
    canvas,
    audio,
    saveManager,
    saveState,
    ui
  });

  ui.bindHandlers({
    onUiClick: () => audio.playUiClick(),
    onStartRun: () => engine.startRun('forest_boss_1'),
    onRestart: () => engine.restartRun(),
    onPause: () => engine.pause(),
    onResume: () => engine.resume(),
    onQuitToMenu: () => engine.returnToMenu(),
    onResetSave: () => engine.resetSave(),
    onToggleLockOn: () => engine.toggleLockOn(),
    onSelectDifficulty: (diff) => engine.applyDifficulty(diff),
    onSelectPreset: (preset) => engine.applyGraphicsPreset(preset),
    onSettingsPatch: (patch) => engine.applySettingsPatch(patch)
  });

  ui.showMainMenu(saveState);
  engine.startLoop();

  // Save cleanly if the tab is backgrounded or closed
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      saveManager.save(engine.saveState);
    }
  });
}

bootstrap();
