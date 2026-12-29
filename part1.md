## Design Plan & Phase Roadmap

**Runewing** is a third-person 3D action-fantasy browser game built on Three.js (ES modules) and Vite with zero external art or audio dependencies. Every visual asset—stylised characters, articulated winged dragons, runestones, trees, spell trails, and canvas textures—is generated procedurally, paired with a WebAudio synthesiser. All gameplay content (wands, spells, runes, potions, dragons, maps, levels, and story dialogue) lives in `src/data/` so later phases extend content without rewriting the engine.

**Story Outline (Original Cast)**

* **Protagonist:** Kaelen Voss, an apprentice rune-mage of the Aether Spire.
* **Mentor:** Archmage Veyra Solis, keeper of the fractured Elder Rune.
* **Rival:** Dorian Thorne, a gifted former initiate hunting the shards to claim their raw power.
* **Twist & Dual Endings:** In the final act inside the Void Citadel, Kaelen discovers Veyra deliberately shattered the Elder Rune decades ago to contain an older void-blight—binding the final shard to her own life force. One climactic choice branches into two endings: **The Restored Seal** (mend the Elder Rune at the cost of Veyra's life, healing the six realms) or **The Unbound Age** (join Dorian to shatter the seal forever and rewrite magic itself).

**Graphics & Performance Architecture**

* Three runtime-switchable presets (**Low**, **Medium**, **High**) modify renderer resolution scale, shadow maps, instanced vegetation count, particle budgets, draw/fog distance, and optional `UnrealBloomPass` post-processing **without reloading**.
* First launch auto-selects a preset using CPU threads, device memory, touch/viewport heuristics, and WebGL renderer limits, targeting 60 FPS on mid-range laptops and 30+ FPS on phones on Low.

**Six-Phase Roadmap**

1. **Phase 1 (Current):** Complete project skeleton, data registries, save system, runtime graphics presets, WebAudio synth, desktop + mobile controls, third-person camera with lock-on & dodge roll, **Embertwig** fire wand, and a full boss fight against **Sylvaris, the Thorn-Crowned** in the Enchanted Forest clearing.
2. **Phase 2:** Remaining 5 wands with upgrades, rune socketing + 2-rune combo effects, map ingredients, potion brewing, and Inventory/Wand/Brewing UI.
3. **Phase 3:** Full story arc, skippable dialogue scenes, chapter intros, lore pickups, final choice/dual endings, and all 6 biomes (12 exploration/puzzle levels + 6 boss arenas).
4. **Phase 4:** Remaining 5 dragons (`Kryovex`, `Ignis-Mor`, `Thalassar`, `Voltara`, `Nyxarion`) with multi-phase attack kits, weaknesses, resistances, and telegraphs.
5. **Phase 5:** Shader enhancements, weather systems per map, richer procedural animations, spell impact polish, and adaptive WebAudio music layers.
6. **Phase 6:** Difficulty tuning across Easy/Normal/Hard, mobile touch ergonomics, frame-pacing optimisations, and final bug fixes.

---

## Complete Folder Structure

```text
runewing/
├── index.html
├── package.json
├── vite.config.js
├── public/
│   └── favicon.svg
└── src/
    ├── main.js                      # App bootstrap, lifecycle, menu-to-gameplay orchestration
    ├── style.css                    # Stylised dark fantasy UI, HUD, menus, mobile controls
    ├── audio/
    │   └── AudioEngine.js           # Procedural WebAudio SFX & ambient soundscape
    ├── data/
    │   ├── dialogue.js              # Characters, chapter intros, dialogue scenes, lore & endings
    │   ├── dragons.js               # 6 dragon definitions, attacks, phases, weaknesses
    │   ├── levels.js                # Difficulty presets, 6 biome palettes, 18 campaign levels
    │   ├── potions.js               # Ingredients & 5 potion recipes
    │   ├── runes.js                 # Socketable runes & 2-rune combo definitions
    │   ├── spells.js                # Spell parameters, trails, AoE & status effects
    │   └── wands.js                 # 6 wands, unlock progression, stats & upgrade paths
    ├── engine/
    │   ├── CameraRig.js             # Third-person camera, aim lead, lock-on, screen shake
    │   ├── GameEngine.js            # Core loop, combat, collisions, telegraphs, level state
    │   ├── GraphicsSettings.js      # Low/Medium/High presets, auto-detection & live apply
    │   ├── InputManager.js          # Desktop keyboard/mouse + mobile virtual stick & buttons
    │   ├── ParticleSystem.js        # Pooled 3D particle system scaled by graphics preset
    │   ├── ProceduralAssets.js      # Canvas textures, wand/character/foliage/rune builders
    │   ├── Renderer.js              # Three.js WebGLRenderer, optional bloom pipeline, FPS tracker
    │   └── SaveManager.js           # localStorage persistence, schema versioning & reset
    ├── entities/
    │   ├── Dragon.js                # Articulated 3D dragon, wing flaps, telegraphs, AI & phases
    │   ├── Player.js                # Apprentice mage, movement, dodge roll, wand casting, stats
    │   └── Projectile.js            # Spell projectiles, trails, AoE detonations, DoT triggers
    ├── systems/
    │   ├── PotionSystem.js          # [Phase 2 placeholder] Gathering, brewing & timed buffs
    │   ├── RuneSystem.js            # [Phase 2 placeholder] Socketing & 2-rune combo resolver
    │   └── StorySystem.js           # [Phase 3 placeholder] Chapter flow, lore & ending flags
    ├── ui/
    │   ├── BrewingUI.js             # [Phase 2 placeholder] Cauldron brewing screen
    │   ├── DialogueUI.js            # [Phase 3 placeholder] Skippable dialogue & lore viewer
    │   ├── InventoryUI.js           # [Phase 2 placeholder] Wand selection, upgrades & runes
    │   └── UIManager.js             # Main menu, HUD, boss bar, pause, settings & end screens
    └── world/
        └── ArenaBuilder.js          # Procedural terrain, sky, lighting, instanced foliage & runes

```

---

## Phase 1 Files (Part 1 of 3: Project Config, Styling & Data Layer)

### `package.json`

```json
{
  "name": "runewing",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "three": "0.170.0"
  },
  "devDependencies": {
    "vite": "6.0.5"
  }
}

```

### `vite.config.js`

```javascript
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    host: true,
    port: 5173
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three']
        }
      }
    }
  }
});

```

### `public/favicon.svg`

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <radialGradient id="g" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="#f5b841" />
      <stop offset="55%" stop-color="#8b45c7" />
      <stop offset="100%" stop-color="#14101f" />
    </radialGradient>
  </defs>
  <rect width="64" height="64" rx="14" fill="url(#g)" />
  <path d="M32 9 L43 27 L55 24 L42 40 L47 55 L32 45 L17 55 L22 40 L9 24 L21 27 Z" fill="none" stroke="#fff3d1" stroke-width="2.6" stroke-linejoin="round" />
  <circle cx="32" cy="32" r="5" fill="#fff3d1" />
</svg>
```

### `index.html`

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="theme-color" content="#100d18" />
  <title>Runewing — Shards of the Elder Rune</title>
  <link rel="icon" type="image/svg+xml" href="./favicon.svg" />
</head>
<body>
  <canvas id="game-canvas"></canvas>

  <div id="ui-root">
    <!-- Reticle -->
    <div id="reticle" class="hidden" aria-hidden="true">
      <div class="reticle-ring"></div>
      <div class="reticle-dot"></div>
    </div>

    <!-- Main Menu -->
    <section id="main-menu" class="screen-overlay">
      <div class="menu-panel">
        <div class="emblem">✦</div>
        <h1 class="game-title">RUNEWING</h1>
        <p class="game-subtitle">Shards of the Elder Rune</p>

        <div class="difficulty-row" id="menu-difficulty" role="group" aria-label="Difficulty">
          <button type="button" class="pill-btn" data-diff="easy">Easy</button>
          <button type="button" class="pill-btn active" data-diff="normal">Normal</button>
          <button type="button" class="pill-btn" data-diff="hard">Hard</button>
        </div>

        <div class="menu-actions">
          <button type="button" id="btn-continue" class="btn-primary hidden">Continue Journey</button>
          <button type="button" id="btn-new-game" class="btn-primary">Begin Trial</button>
          <button type="button" id="btn-menu-settings" class="btn-secondary">Settings</button>
        </div>

        <p id="menu-save-info" class="save-info"></p>
        <p class="phase-tag">Phase 1 Playable Build · Enchanted Forest Boss Trial</p>
      </div>
    </section>

    <!-- In-Game HUD -->
    <section id="hud" class="hidden">
      <div id="fps-counter" class="hud-chip hidden">60 FPS</div>

      <div id="hud-top-center">
        <div id="level-banner" class="level-banner">Whispering Thicket · Clearing of Cinders</div>
        <div id="boss-bar-wrap" class="boss-bar-wrap hidden">
          <div class="boss-header">
            <span id="boss-name">Sylvaris</span>
            <span id="boss-title" class="boss-title">The Thorn-Crowned</span>
            <span id="boss-phase-badge" class="phase-badge">Phase I</span>
          </div>
          <div class="bar-track boss-track">
            <div id="boss-hp-fill" class="bar-fill boss-fill"></div>
            <span id="boss-hp-text" class="bar-label">900 / 900</span>
          </div>
          <div id="boss-warning" class="boss-warning hidden"></div>
        </div>
      </div>

      <div id="hud-top-right">
        <button type="button" id="btn-lockon-hud" class="hud-icon-btn" title="Toggle Lock-On (Tab)">
          ◎ <span id="lockon-state-text">Free</span>
        </button>
        <button type="button" id="btn-pause" class="hud-icon-btn" title="Pause (Esc)">❚❚</button>
      </div>

      <div id="hud-bottom-left">
        <div class="vital-group">
          <div class="bar-track hp-track">
            <div id="hp-fill" class="bar-fill hp-fill"></div>
            <span id="hp-text" class="bar-label">100 / 100 HP</span>
          </div>
          <div class="bar-track mana-track">
            <div id="mana-fill" class="bar-fill mana-fill"></div>
            <span id="mana-text" class="bar-label">100 / 100 MP</span>
          </div>
          <div class="bar-track stamina-track">
            <div id="stamina-fill" class="bar-fill stamina-fill"></div>
            <span class="bar-label small">Dodge</span>
          </div>
        </div>
        <div id="status-effects" class="status-row"></div>
      </div>

      <div id="hud-bottom-right">
        <div id="wand-card" class="wand-card">
          <div class="wand-card-top">
            <span id="wand-name" class="wand-name">Embertwig</span>
            <span id="wand-element" class="wand-elem">FIRE</span>
          </div>
          <div class="spell-slots">
            <div class="spell-slot">
              <span class="slot-key">LMB</span>
              <span id="primary-name" class="slot-name">Cinder Bolt</span>
              <span id="primary-cd" class="slot-cd">Ready</span>
            </div>
            <div class="spell-slot special">
              <span class="slot-key">RMB / Q</span>
              <span id="special-name" class="slot-name">Solar Flare</span>
              <span id="special-cd" class="slot-cd">Ready</span>
            </div>
          </div>
        </div>
        <div id="controls-hint" class="controls-hint">
          WASD Move · Mouse Aim · LMB Cast · RMB/Q Flare · Space Dodge · Tab Lock-On · Esc Pause
        </div>
      </div>

      <!-- Mobile Touch Controls -->
      <div id="mobile-controls" class="mobile-controls hidden">
        <div id="touch-joystick-zone" class="joystick-zone">
          <div id="touch-joystick-base" class="joystick-base">
            <div id="touch-joystick-knob" class="joystick-knob"></div>
          </div>
        </div>
        <div class="touch-actions">
          <button type="button" id="btn-touch-lock" class="touch-btn small">LOCK</button>
          <button type="button" id="btn-touch-dodge" class="touch-btn medium">DODGE</button>
          <button type="button" id="btn-touch-special" class="touch-btn medium special">FLARE</button>
          <button type="button" id="btn-touch-primary" class="touch-btn large primary">CAST</button>
        </div>
      </div>

      <div id="toast-container" class="toast-container"></div>
    </section>

    <!-- Pause Modal -->
    <section id="pause-menu" class="screen-overlay hidden">
      <div class="modal-panel">
        <h2>Paused</h2>
        <div class="modal-actions">
          <button type="button" id="btn-resume" class="btn-primary">Resume</button>
          <button type="button" id="btn-restart" class="btn-secondary">Restart Trial</button>
          <button type="button" id="btn-pause-settings" class="btn-secondary">Settings</button>
          <button type="button" id="btn-reset-save" class="btn-danger">Reset Saved Progress</button>
          <button type="button" id="btn-quit-menu" class="btn-secondary">Main Menu</button>
        </div>
      </div>
    </section>

    <!-- Settings Modal -->
    <section id="settings-modal" class="screen-overlay hidden">
      <div class="modal-panel wide">
        <h2>Settings</h2>

        <div class="setting-block">
          <label class="setting-label">Graphics Preset (Instant — No Reload)</label>
          <div class="pill-group" id="setting-preset">
            <button type="button" class="pill-btn" data-preset="low">Low</button>
            <button type="button" class="pill-btn" data-preset="medium">Medium</button>
            <button type="button" class="pill-btn" data-preset="high">High</button>
          </div>
          <p id="setting-preset-desc" class="setting-desc"></p>
        </div>

        <div class="setting-block">
          <label class="setting-label">Difficulty</label>
          <div class="pill-group" id="setting-difficulty">
            <button type="button" class="pill-btn" data-diff="easy">Easy</button>
            <button type="button" class="pill-btn" data-diff="normal">Normal</button>
            <button type="button" class="pill-btn" data-diff="hard">Hard</button>
          </div>
        </div>

        <div class="setting-block row-between">
          <label class="setting-label" for="setting-volume">Master Volume</label>
          <div class="range-wrap">
            <input type="range" id="setting-volume" min="0" max="100" value="70" />
            <span id="setting-volume-val">70%</span>
          </div>
        </div>

        <div class="setting-block row-between">
          <label class="setting-label" for="setting-shake">Screen Shake</label>
          <input type="checkbox" id="setting-shake" checked />
        </div>

        <div class="setting-block row-between">
          <label class="setting-label" for="setting-fps">Show FPS Counter</label>
          <input type="checkbox" id="setting-fps" />
        </div>

        <div class="setting-block row-between">
          <label class="setting-label" for="setting-touch-force">Always Show Touch Controls</label>
          <input type="checkbox" id="setting-touch-force" />
        </div>

        <div class="modal-actions">
          <button type="button" id="btn-close-settings" class="btn-primary">Done</button>
        </div>
      </div>
    </section>

    <!-- Victory / Defeat Modal -->
    <section id="end-modal" class="screen-overlay hidden">
      <div class="modal-panel">
        <h2 id="end-title">Shard Recovered</h2>
        <p id="end-subtitle" class="end-subtitle"></p>
        <div id="end-stats" class="end-stats"></div>
        <div class="modal-actions">
          <button type="button" id="btn-end-retry" class="btn-primary">Play Again</button>
          <button type="button" id="btn-end-menu" class="btn-secondary">Main Menu</button>
        </div>
      </div>
    </section>
  </div>

  <script type="module" src="/src/main.js"></script>
</body>
</html>

```

### `src/style.css`

```css
:root {
  --bg-deep: #0e0b16;
  --panel-bg: rgba(18, 14, 29, 0.88);
  --panel-border: rgba(196, 158, 255, 0.28);
  --gold: #f0be63;
  --gold-soft: rgba(240, 190, 99, 0.22);
  --violet: #9e6bff;
  --text-main: #f3eefc;
  --text-muted: #b2a6c7;
  --hp-color: #d94c5b;
  --mana-color: #4690e6;
  --stamina-color: #54c489;
  --boss-color: #a94ce0;
  --danger: #d94646;
  --radius: 12px;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}

html,
body {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--bg-deep);
  color: var(--text-main);
  font-family: "Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  touch-action: none;
}

#game-canvas {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

#ui-root {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 10;
}

.hidden {
  display: none !important;
}

/* Overlays & Panels */
.screen-overlay {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: radial-gradient(circle at 50% 35%, rgba(39, 25, 66, 0.65), rgba(10, 7, 17, 0.92));
  backdrop-filter: blur(6px);
  pointer-events: auto;
  z-index: 30;
}

.menu-panel,
.modal-panel {
  width: min(440px, 94vw);
  max-height: 92vh;
  overflow-y: auto;
  padding: 28px 26px;
  border-radius: 16px;
  background: var(--panel-bg);
  border: 1px solid var(--panel-border);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
  text-align: center;
}

.modal-panel.wide {
  width: min(520px, 94vw);
  text-align: left;
}

.modal-panel h2 {
  text-align: center;
  font-size: 1.5rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--gold);
  margin-bottom: 18px;
}

.emblem {
  font-size: 2rem;
  color: var(--gold);
  margin-bottom: 6px;
  text-shadow: 0 0 18px rgba(240, 190, 99, 0.45);
}

.game-title {
  font-size: clamp(2.1rem, 5vw, 2.8rem);
  letter-spacing: 0.18em;
  font-weight: 800;
  background: linear-gradient(180deg, #fff6dc 0%, #f0be63 60%, #b577ff 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.game-subtitle {
  color: var(--text-muted);
  font-size: 0.95rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  margin: 4px 0 22px;
}

.save-info {
  margin-top: 14px;
  font-size: 0.84rem;
  color: var(--text-muted);
  min-height: 1.1em;
}

.phase-tag {
  margin-top: 8px;
  font-size: 0.75rem;
  color: rgba(178, 166, 199, 0.72);
}

/* Buttons */
.menu-actions,
.modal-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 14px;
}

button {
  font-family: inherit;
  cursor: pointer;
  border: none;
  outline: none;
  transition: transform 0.12s ease, background 0.15s ease, border-color 0.15s ease;
}

button:active {
  transform: scale(0.97);
}

.btn-primary,
.btn-secondary,
.btn-danger {
  padding: 12px 18px;
  border-radius: 10px;
  font-size: 0.98rem;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.btn-primary {
  background: linear-gradient(135deg, #c6862e, #f0be63);
  color: #191224;
  box-shadow: 0 6px 18px rgba(240, 190, 99, 0.25);
}

.btn-primary:hover {
  filter: brightness(1.07);
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.06);
  color: var(--text-main);
  border: 1px solid var(--panel-border);
}

.btn-secondary:hover {
  background: rgba(158, 107, 255, 0.16);
}

.btn-danger {
  background: rgba(217, 70, 70, 0.16);
  color: #ff9c9c;
  border: 1px solid rgba(217, 70, 70, 0.45);
}

.btn-danger:hover {
  background: rgba(217, 70, 70, 0.28);
}

/* Pill groups */
.difficulty-row,
.pill-group {
  display: flex;
  gap: 8px;
  justify-content: center;
  margin-bottom: 10px;
}

.pill-btn {
  flex: 1;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--text-muted);
  font-size: 0.88rem;
  font-weight: 600;
}

.pill-btn.active {
  background: rgba(158, 107, 255, 0.26);
  border-color: var(--gold);
  color: #fff6dc;
}

/* Settings */
.setting-block {
  margin-bottom: 16px;
}

.setting-label {
  display: block;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-main);
  margin-bottom: 6px;
}

.setting-desc {
  font-size: 0.8rem;
  color: var(--text-muted);
  line-height: 1.4;
}

.row-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.row-between .setting-label {
  margin-bottom: 0;
}

.range-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
}

input[type="range"] {
  accent-color: var(--gold);
  width: 140px;
}

input[type="checkbox"] {
  width: 20px;
  height: 20px;
  accent-color: var(--gold);
  cursor: pointer;
}

/* HUD */
#hud {
  position: fixed;
  inset: 0;
  pointer-events: none;
}

.hud-chip {
  position: fixed;
  top: max(12px, env(safe-area-inset-top));
  left: max(12px, env(safe-area-inset-left));
  padding: 4px 10px;
  border-radius: 8px;
  background: rgba(14, 11, 22, 0.78);
  border: 1px solid var(--panel-border);
  font-size: 0.78rem;
  font-variant-numeric: tabular-nums;
  color: var(--gold);
}

#hud-top-center {
  position: fixed;
  top: max(12px, env(safe-area-inset-top));
  left: 50%;
  transform: translateX(-50%);
  width: min(520px, 70vw);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.level-banner {
  font-size: 0.76rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--text-muted);
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.85);
}

.boss-bar-wrap {
  width: 100%;
  background: rgba(14, 11, 22, 0.72);
  border: 1px solid var(--panel-border);
  border-radius: 10px;
  padding: 8px 12px;
}

.boss-header {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 5px;
}

#boss-name {
  font-weight: 700;
  font-size: 0.98rem;
  color: #fff3d6;
}

.boss-title {
  font-size: 0.8rem;
  color: var(--text-muted);
  flex: 1;
}

.phase-badge {
  font-size: 0.72rem;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(169, 76, 224, 0.28);
  border: 1px solid rgba(196, 158, 255, 0.45);
  color: #f4d6ff;
}

.boss-warning {
  margin-top: 5px;
  text-align: center;
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #ffb85c;
  animation: pulseWarn 0.6s ease-in-out infinite alternate;
}

@keyframes pulseWarn {
  from { opacity: 0.65; }
  to { opacity: 1; }
}

#hud-top-right {
  position: fixed;
  top: max(12px, env(safe-area-inset-top));
  right: max(12px, env(safe-area-inset-right));
  display: flex;
  gap: 8px;
  pointer-events: auto;
}

.hud-icon-btn {
  padding: 7px 12px;
  border-radius: 9px;
  background: rgba(18, 14, 29, 0.8);
  border: 1px solid var(--panel-border);
  color: var(--text-main);
  font-size: 0.84rem;
  font-weight: 600;
}

.hud-icon-btn.locked {
  border-color: var(--gold);
  color: var(--gold);
  background: rgba(240, 190, 99, 0.16);
}

#hud-bottom-left {
  position: fixed;
  bottom: max(14px, env(safe-area-inset-bottom));
  left: max(14px, env(safe-area-inset-left));
  width: min(270px, 44vw);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.vital-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
  background: rgba(14, 11, 22, 0.72);
  padding: 9px 10px;
  border-radius: 10px;
  border: 1px solid var(--panel-border);
}

.bar-track {
  position: relative;
  height: 18px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
}

.bar-track.boss-track {
  height: 16px;
}

.bar-track.stamina-track {
  height: 12px;
}

.bar-fill {
  height: 100%;
  width: 100%;
  transition: width 0.12s linear;
}

.hp-fill {
  background: linear-gradient(90deg, #a82c3c, var(--hp-color));
}

.mana-fill {
  background: linear-gradient(90deg, #2762b0, var(--mana-color));
}

.stamina-fill {
  background: linear-gradient(90deg, #2c8f5e, var(--stamina-color));
}

.boss-fill {
  background: linear-gradient(90deg, #742ab0, var(--boss-color), #e278ff);
}

.bar-label {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.74rem;
  font-weight: 700;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
  font-variant-numeric: tabular-nums;
}

.bar-label.small {
  font-size: 0.64rem;
}

.status-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.status-pill {
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 700;
  background: rgba(240, 120, 48, 0.25);
  border: 1px solid rgba(255, 166, 84, 0.55);
  color: #ffd7a8;
}

#hud-bottom-right {
  position: fixed;
  bottom: max(14px, env(safe-area-inset-bottom));
  right: max(14px, env(safe-area-inset-right));
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.wand-card {
  width: min(260px, 46vw);
  background: rgba(14, 11, 22, 0.78);
  border: 1px solid var(--panel-border);
  border-radius: 10px;
  padding: 9px 11px;
}

.wand-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.wand-name {
  font-weight: 700;
  font-size: 0.92rem;
  color: var(--gold);
}

.wand-elem {
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  padding: 2px 6px;
  border-radius: 5px;
  background: rgba(255, 107, 43, 0.22);
  color: #ffad78;
}

.spell-slots {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.spell-slot {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.76rem;
}

.slot-key {
  padding: 2px 5px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-muted);
  font-size: 0.68rem;
  font-weight: 700;
}

.slot-name {
  flex: 1;
  color: var(--text-main);
}

.slot-cd {
  font-variant-numeric: tabular-nums;
  color: var(--stamina-color);
  font-weight: 700;
}

.slot-cd.cooling {
  color: #ffb85c;
}

.controls-hint {
  font-size: 0.72rem;
  color: rgba(243, 238, 252, 0.72);
  background: rgba(14, 11, 22, 0.62);
  padding: 4px 8px;
  border-radius: 6px;
}

/* Reticle */
#reticle {
  position: fixed;
  width: 28px;
  height: 28px;
  margin-left: -14px;
  margin-top: -14px;
  pointer-events: none;
  z-index: 15;
}

.reticle-ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 1.5px solid rgba(240, 190, 99, 0.75);
}

.reticle-dot {
  position: absolute;
  width: 4px;
  height: 4px;
  left: 50%;
  top: 50%;
  margin: -2px;
  border-radius: 50%;
  background: #fff3d1;
}

#reticle.locked .reticle-ring {
  border-color: #ff6b4a;
  box-shadow: 0 0 10px rgba(255, 107, 74, 0.6);
}

/* Toasts */
.toast-container {
  position: fixed;
  top: 108px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: center;
  pointer-events: none;
  z-index: 25;
}

.toast {
  padding: 7px 14px;
  border-radius: 999px;
  background: rgba(18, 14, 29, 0.9);
  border: 1px solid var(--gold);
  color: #fff6dc;
  font-size: 0.84rem;
  font-weight: 600;
  animation: fadeToast 2.4s ease forwards;
}

@keyframes fadeToast {
  0% { opacity: 0; transform: translateY(8px); }
  12% { opacity: 1; transform: translateY(0); }
  82% { opacity: 1; }
  100% { opacity: 0; transform: translateY(-6px); }
}

/* End modal stats */
.end-subtitle {
  color: var(--text-muted);
  margin-bottom: 14px;
  line-height: 1.45;
}

.end-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 12px;
}

.stat-card {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 8px;
}

.stat-card span {
  display: block;
  font-size: 0.72rem;
  color: var(--text-muted);
}

.stat-card strong {
  font-size: 1rem;
  color: var(--gold);
}

/* Mobile Controls */
.mobile-controls {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 20;
}

.joystick-zone {
  position: fixed;
  left: max(18px, env(safe-area-inset-left));
  bottom: max(92px, calc(env(safe-area-inset-bottom) + 84px));
  width: 132px;
  height: 132px;
  pointer-events: auto;
  display: flex;
  align-items: center;
  justify-content: center;
}

.joystick-base {
  width: 112px;
  height: 112px;
  border-radius: 50%;
  background: rgba(18, 14, 29, 0.52);
  border: 2px solid rgba(196, 158, 255, 0.36);
  position: relative;
}

.joystick-knob {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #f5d08a, #b36df0);
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
}

.touch-actions {
  position: fixed;
  right: max(16px, env(safe-area-inset-right));
  bottom: max(96px, calc(env(safe-area-inset-bottom) + 86px));
  display: grid;
  grid-template-columns: repeat(2, auto);
  gap: 10px;
  align-items: end;
  justify-items: end;
  pointer-events: auto;
}

.touch-btn {
  border-radius: 50%;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: #fff6dc;
  background: rgba(18, 14, 29, 0.72);
  border: 2px solid rgba(196, 158, 255, 0.45);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.4);
}

.touch-btn.small {
  width: 54px;
  height: 54px;
  font-size: 0.66rem;
}

.touch-btn.medium {
  width: 64px;
  height: 64px;
  font-size: 0.68rem;
}

.touch-btn.large {
  width: 78px;
  height: 78px;
  font-size: 0.78rem;
}

.touch-btn.primary {
  background: radial-gradient(circle at 35% 35%, #f59c42, #b83b28);
  border-color: #ffd089;
}

.touch-btn.special {
  background: radial-gradient(circle at 35% 35%, #d67bff, #6828a8);
  border-color: #e6b8ff;
}

.touch-btn.active-lock {
  border-color: var(--gold);
  box-shadow: 0 0 14px rgba(240, 190, 99, 0.55);
}

@media (max-width: 780px) {
  .controls-hint {
    display: none;
  }

  #hud-bottom-left {
    width: 190px;
    bottom: max(10px, env(safe-area-inset-bottom));
  }

  .wand-card {
    width: 185px;
    padding: 7px 8px;
  }

  .slot-key {
    display: none;
  }

  #hud-top-center {
    width: min(340px, 66vw);
  }
}

```

### `src/data/wands.js`

```javascript
export const WANDS = {
  embertwig: {
    id: 'embertwig',
    name: 'Embertwig',
    element: 'fire',
    color: 0xff6b2b,
    accentColor: 0xffd166,
    woodColor: 0x4e2d20,
    unlockChapter: 1,
    implemented: true,
    primarySpellId: 'cinder_bolt',
    specialSpellId: 'solar_flare',
    runeSlots: 2,
    baseDamageMult: 1.0,
    visual: {
      length: 1.15,
      crystalShape: 'octahedron',
      ringCount: 1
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
    implemented: false,
    primarySpellId: 'rime_shard',
    specialSpellId: 'permafrost_nova',
    runeSlots: 2,
    baseDamageMult: 1.0,
    visual: { length: 1.2, crystalShape: 'icosahedron', ringCount: 1 },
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
    implemented: false,
    primarySpellId: 'arc_lash',
    specialSpellId: 'tempest_chain',
    runeSlots: 2,
    baseDamageMult: 1.0,
    visual: { length: 1.25, crystalShape: 'octahedron', ringCount: 2 },
    upgrades: [
      { level: 1, name: 'Copper Coil', damageMult: 1.0, manaDiscount: 0.0, cost: 0 },
      { level: 2, name: 'Fulminite Rod', damageMult: 1.2, manaDiscount: 0.08, cost: 160 },
      { level: 3, name: 'Skybreaker', damageMult: 1.4, manaDiscount: 0.16, cost: 340 }
    ],
    description: 'Crackling sky-iron conduit that leaps chain lightning between corrupted runes.'
  },
  briarheart: {
    id: 'briarheart',
    name: 'Briarheart',
    element: 'nature',
    color: 0x56d67a,
    accentColor: 0xd4ff9e,
    woodColor: 0x3b4d2b,
    unlockChapter: 4,
    implemented: false,
    primarySpellId: 'thorn_volley',
    specialSpellId: 'verdant_sanctuary',
    runeSlots: 2,
    baseDamageMult: 1.0,
    visual: { length: 1.18, crystalShape: 'dodecahedron', ringCount: 1 },
    upgrades: [
      { level: 1, name: 'Living Vine', damageMult: 1.0, manaDiscount: 0.0, cost: 0 },
      { level: 2, name: 'Elder Bough', damageMult: 1.18, manaDiscount: 0.1, cost: 180 },
      { level: 3, name: 'Worldroot Staff', damageMult: 1.36, manaDiscount: 0.18, cost: 360 }
    ],
    description: 'Binds targets in living roots while mending the caster with forest vitality.'
  },
  umbral_needle: {
    id: 'umbral_needle',
    name: 'Umbral Needle',
    element: 'shadow',
    color: 0x8b5cf6,
    accentColor: 0x22d3ee,
    woodColor: 0x1d1829,
    unlockChapter: 5,
    implemented: false,
    primarySpellId: 'dusk_dart',
    specialSpellId: 'mirage_step',
    runeSlots: 2,
    baseDamageMult: 1.0,
    visual: { length: 1.12, crystalShape: 'octahedron', ringCount: 2 },
    upgrades: [
      { level: 1, name: 'Obsidian Splinter', damageMult: 1.0, manaDiscount: 0.0, cost: 0 },
      { level: 2, name: 'Twilight Fang', damageMult: 1.2, manaDiscount: 0.1, cost: 210 },
      { level: 3, name: 'Voidweaver', damageMult: 1.42, manaDiscount: 0.18, cost: 400 }
    ],
    description: 'Slips through space via shadow-blinks, leaving explosive astral decoys behind.'
  },
  dawnweaver: {
    id: 'dawnweaver',
    name: 'Dawnweaver',
    element: 'light',
    color: 0xffe082,
    accentColor: 0xffffff,
    woodColor: 0x73634a,
    unlockChapter: 6,
    implemented: false,
    primarySpellId: 'sunlance',
    specialSpellId: 'aegis_prism',
    runeSlots: 2,
    baseDamageMult: 1.0,
    visual: { length: 1.28, crystalShape: 'icosahedron', ringCount: 2 },
    upgrades: [
      { level: 1, name: 'Gilded Focus', damageMult: 1.0, manaDiscount: 0.0, cost: 0 },
      { level: 2, name: 'Radiant Spindle', damageMult: 1.22, manaDiscount: 0.1, cost: 240 },
      { level: 3, name: 'Elder Dawn', damageMult: 1.45, manaDiscount: 0.2, cost: 460 }
    ],
    description: 'Projects a prismatic ward that absorbs dragonfire and reflects spells back at their source.'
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

```

### `src/data/spells.js`

```javascript
export const SPELL_ELEMENTS = {
  fire: { label: 'Fire', color: 0xff6b2b },
  frost: { label: 'Frost', color: 0x67d8ff },
  storm: { label: 'Storm', color: 0xb784ff },
  nature: { label: 'Nature', color: 0x56d67a },
  shadow: { label: 'Shadow', color: 0x8b5cf6 },
  light: { label: 'Light', color: 0xffe082 }
};

export const SPELLS = {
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
    knockback: 0,
    statusEffect: {
      type: 'burn',
      dps: 7,
      duration: 3.5
    },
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
    knockback: 4.5,
    statusEffect: {
      type: 'burn',
      dps: 14,
      duration: 5.0
    },
    description: 'Hurls a volatile orb of fire that detonates in a wide searing blast.'
  }
};

```

### `src/data/runes.js`

```javascript
export const RUNES = {
  ignis_echo: {
    id: 'ignis_echo',
    name: 'Rune of Echoing Ash',
    symbol: 'ᛟ',
    element: 'fire',
    color: 0xff7b39,
    modifiers: { damageMult: 1.12, burnDurationMult: 1.35 },
    description: 'Extends burn duration and deepens fire spell impact.'
  },
  zephyr_haste: {
    id: 'zephyr_haste',
    name: 'Rune of Swift Gale',
    symbol: 'ᚹ',
    element: 'storm',
    color: 0x99d6ff,
    modifiers: { cooldownMult: 0.85, projectileSpeedMult: 1.22 },
    description: 'Accelerates spell velocity and trims cast recovery.'
  },
  siphon_bloom: {
    id: 'siphon_bloom',
    name: 'Rune of Verdant Siphon',
    symbol: 'ᛒ',
    element: 'nature',
    color: 0x62e388,
    modifiers: { manaOnHit: 3, healOnSpecial: 6 },
    description: 'Draws stray essence from struck targets to restore mana.'
  },
  prism_split: {
    id: 'prism_split',
    name: 'Rune of Split Prism',
    symbol: 'ᛉ',
    element: 'light',
    color: 0xffe484,
    modifiers: { extraProjectiles: 2, spreadAngle: 0.18, damageMult: 0.68 },
    description: 'Divides primary bolts into a tri-beam volley.'
  }
};

export const RUNE_COMBOS = {
  'ignis_echo+zephyr_haste': {
    id: 'wildfire_surge',
    name: 'Wildfire Surge',
    description: 'Ignited targets erupt in a secondary ember burst when hit again.',
    bonusDamage: 18,
    aoeRadius: 3.2
  },
  'ignis_echo+prism_split': {
    id: 'cinder_fan',
    name: 'Cinder Fan',
    description: 'Tri-beam embers converge slightly toward locked targets.',
    homingStrength: 2.5
  },
  'siphon_bloom+zephyr_haste': {
    id: 'tempest_vitality',
    name: 'Tempest Vitality',
    description: 'Casting a special spell grants a short movement speed surge.',
    speedBoost: 1.2,
    duration: 3.0
  }
};

```

### `src/data/potions.js`

```javascript
export const INGREDIENTS = {
  sunleaf: { id: 'sunleaf', name: 'Sunleaf Petal', biome: 'enchanted_forest', color: 0xf7c948 },
  dew_moss: { id: 'dew_moss', name: 'Aether Dew Moss', biome: 'enchanted_forest', color: 0x56d67a },
  frost_crystal: { id: 'frost_crystal', name: 'Rime Crystal', biome: 'glacier', color: 0x67d8ff },
  cinder_ash: { id: 'cinder_ash', name: 'Volcanic Ash', biome: 'volcano', color: 0xff6b2b },
  abyss_pearl: { id: 'abyss_pearl', name: 'Sunken Pearl', biome: 'sunken_ruins', color: 0x4fd1c5 },
  storm_feather: { id: 'storm_feather', name: 'Gale Plume', biome: 'storm_peaks', color: 0xc084fc }
};

export const POTIONS = {
  health_elixir: {
    id: 'health_elixir',
    name: 'Crimson Vitality Draught',
    effect: 'heal',
    value: 45,
    duration: 0,
    color: 0xe6495c,
    recipe: { dew_moss: 2, sunleaf: 1 },
    description: 'Restores 45 HP immediately.'
  },
  mana_tonic: {
    id: 'mana_tonic',
    name: 'Azure Ley Tonic',
    effect: 'mana',
    value: 55,
    duration: 0,
    color: 0x4690e6,
    recipe: { dew_moss: 1, frost_crystal: 1 },
    description: 'Restores 55 Mana immediately.'
  },
  quicksilver_brew: {
    id: 'quicksilver_brew',
    name: 'Quicksilver Brew',
    effect: 'speed',
    value: 1.35,
    duration: 14,
    color: 0x54c489,
    recipe: { sunleaf: 1, storm_feather: 1 },
    description: 'Increases movement speed by 35% for 14 seconds.'
  },
  aegis_phial: {
    id: 'aegis_phial',
    name: 'Aegis Ward Phial',
    effect: 'shield',
    value: 45,
    duration: 18,
    color: 0xf0be63,
    recipe: { abyss_pearl: 1, frost_crystal: 1 },
    description: 'Grants a 45-point runic barrier for 18 seconds.'
  },
  fury_tincture: {
    id: 'fury_tincture',
    name: 'Emberfury Tincture',
    effect: 'damage',
    value: 1.35,
    duration: 15,
    color: 0xff6b2b,
    recipe: { cinder_ash: 1, sunleaf: 2 },
    description: 'Boosts all spell damage by 35% for 15 seconds.'
  }
};

```

### `src/data/dragons.js`

```javascript
export const DRAGONS = {
  sylvaris: {
    id: 'sylvaris',
    name: 'Sylvaris',
    title: 'The Thorn-Crowned',
    biome: 'enchanted_forest',
    implemented: true,
    element: 'nature',
    weakness: 'fire',
    resistance: 'nature',
    weaknessMult: 1.35,
    resistanceMult: 0.65,
    maxHp: 900,
    moveSpeed: 5.2,
    turnSpeed: 2.7,
    scale: 1.0,
    bodyRadius: 2.6,
    colors: {
      primary: 0x2f5e3d,
      secondary: 0x1c3525,
      belly: 0x627c54,
      wingMembrane: 0x4b2a5e,
      horns: 0xcab892,
      runeGlow: 0xc76bff,
      eyes: 0xffb347
    },
    phases: [
      {
        id: 1,
        label: 'Phase I',
        hpThreshold: 1.0,
        speedMult: 1.0,
        cooldownMult: 1.0,
        meteorCount: 2,
        announcement: null
      },
      {
        id: 2,
        label: 'Phase II · Corrupted Bloom',
        hpThreshold: 0.5,
        speedMult: 1.24,
        cooldownMult: 0.76,
        meteorCount: 4,
        announcement: 'Sylvaris awakens the Corrupted Bloom!'
      }
    ],
    attacks: {
      bramble_breath: {
        id: 'bramble_breath',
        label: 'Corrupted Bramble Breath',
        type: 'cone',
        minRange: 3.5,
        maxRange: 15.5,
        coneAngle: 0.68,
        telegraphTime: 1.15,
        activeTime: 0.75,
        damage: 19,
        cooldown: 5.4,
        warningColor: 0xd96bff
      },
      tail_sweep: {
        id: 'tail_sweep',
        label: 'Thorn Tail Sweep',
        type: 'ring',
        minRange: 0,
        maxRange: 7.4,
        radius: 7.6,
        telegraphTime: 0.85,
        activeTime: 0.3,
        damage: 22,
        cooldown: 4.4,
        warningColor: 0xff6b57
      },
      spore_meteor: {
        id: 'spore_meteor',
        label: 'Blight Spore Barrage',
        type: 'meteors',
        minRange: 6.0,
        maxRange: 28.0,
        radius: 3.3,
        telegraphTime: 1.35,
        activeTime: 0.35,
        damage: 24,
        cooldown: 6.4,
        warningColor: 0xbf5eff
      },
      wing_lunge: {
        id: 'wing_lunge',
        label: 'Predator Lunge',
        type: 'lunge',
        minRange: 8.0,
        maxRange: 21.0,
        lungeDistance: 13.5,
        hitWidth: 3.6,
        telegraphTime: 1.0,
        activeTime: 0.55,
        damage: 21,
        cooldown: 6.8,
        warningColor: 0xff9f43
      }
    }
  },
  kryovex: {
    id: 'kryovex',
    name: 'Kryovex',
    title: 'The Frostbound Sovereign',
    biome: 'glacier',
    implemented: false,
    element: 'frost',
    weakness: 'fire',
    resistance: 'frost',
    maxHp: 1150
  },
  ignis_mor: {
    id: 'ignis_mor',
    name: 'Ignis-Mor',
    title: 'Caldera Tyrant',
    biome: 'volcano',
    implemented: false,
    element: 'fire',
    weakness: 'frost',
    resistance: 'fire',
    maxHp: 1350
  },
  thalassar: {
    id: 'thalassar',
    name: 'Thalassar',
    title: 'Keeper of the Drowned Choir',
    biome: 'sunken_ruins',
    implemented: false,
    element: 'nature',
    weakness: 'storm',
    resistance: 'frost',
    maxHp: 1550
  },
  voltara: {
    id: 'voltara',
    name: 'Voltara',
    title: 'Tempest Matriarch',
    biome: 'storm_peaks',
    implemented: false,
    element: 'storm',
    weakness: 'nature',
    resistance: 'storm',
    maxHp: 1750
  },
  nyxarion: {
    id: 'nyxarion',
    name: 'Nyxarion',
    title: 'Vessel of the Broken Seal',
    biome: 'void_citadel',
    implemented: false,
    element: 'shadow',
    weakness: 'light',
    resistance: 'shadow',
    maxHp: 2100
  }
};

```

### `src/data/levels.js`

```javascript
export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    label: 'Easy',
    enemyHpMult: 0.75,
    enemyDamageMult: 0.65,
    telegraphBonus: 0.28,
    manaRegenMult: 1.3
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    enemyHpMult: 1.0,
    enemyDamageMult: 1.0,
    telegraphBonus: 0.0,
    manaRegenMult: 1.0
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    enemyHpMult: 1.35,
    enemyDamageMult: 1.35,
    telegraphBonus: -0.14,
    manaRegenMult: 0.9
  }
};

export const BIOMES = {
  enchanted_forest: {
    id: 'enchanted_forest',
    name: 'Whispering Thicket',
    skyTop: 0x111a2c,
    skyBottom: 0x263942,
    fogColor: 0x1b2b31,
    groundColor: 0x243b2c,
    groundAccent: 0x35573c,
    ambientColor: 0x6c8c9c,
    ambientIntensity: 0.72,
    sunColor: 0xffe0b2,
    sunIntensity: 1.55,
    accentLightColor: 0xa66bff,
    weather: 'fireflies',
    treeColor: 0x274d36,
    trunkColor: 0x3d2c24,
    runeColor: 0xb774ff
  },
  glacier: {
    id: 'glacier',
    name: 'Frostveil Shelf',
    skyTop: 0x0e1c33,
    skyBottom: 0x3b6482,
    fogColor: 0x264459,
    groundColor: 0x8bb8cf,
    groundAccent: 0xcbe8f5,
    ambientColor: 0x9ec9e6,
    ambientIntensity: 0.85,
    sunColor: 0xe6f7ff,
    sunIntensity: 1.5,
    accentLightColor: 0x52d1ff,
    weather: 'snow'
  },
  volcano: {
    id: 'volcano',
    name: 'Cindermaw Caldera',
    skyTop: 0x1c0d10,
    skyBottom: 0x4d1f16,
    fogColor: 0x331612,
    groundColor: 0x2c2324,
    groundAccent: 0x59271b,
    ambientColor: 0x8a5248,
    ambientIntensity: 0.7,
    sunColor: 0xffa652,
    sunIntensity: 1.6,
    accentLightColor: 0xff5a1f,
    weather: 'embers'
  },
  sunken_ruins: {
    id: 'sunken_ruins',
    name: 'Drowned Sanctum',
    skyTop: 0x091a24,
    skyBottom: 0x17444f,
    fogColor: 0x10313b,
    groundColor: 0x25444a,
    groundAccent: 0x3e6e70,
    ambientColor: 0x62a8ad,
    ambientIntensity: 0.78,
    sunColor: 0x9ef0eb,
    sunIntensity: 1.35,
    accentLightColor: 0x3df5d6,
    weather: 'mist'
  },
  storm_peaks: {
    id: 'storm_peaks',
    name: 'Tempest Crags',
    skyTop: 0x121324,
    skyBottom: 0x2c3352,
    fogColor: 0x1e2238,
    groundColor: 0x373a4a,
    groundAccent: 0x505670,
    ambientColor: 0x7b82ab,
    ambientIntensity: 0.75,
    sunColor: 0xd9d4ff,
    sunIntensity: 1.45,
    accentLightColor: 0x9d73ff,
    weather: 'rain'
  },
  void_citadel: {
    id: 'void_citadel',
    name: 'The Void Citadel',
    skyTop: 0x090612,
    skyBottom: 0x27133d,
    fogColor: 0x170b26,
    groundColor: 0x1f192b,
    groundAccent: 0x3e2a5c,
    ambientColor: 0x7a5ea8,
    ambientIntensity: 0.65,
    sunColor: 0xe6ccff,
    sunIntensity: 1.3,
    accentLightColor: 0xe056ff,
    weather: 'void_motes'
  }
};

export const LEVELS = {
  forest_boss_1: {
    id: 'forest_boss_1',
    chapter: 1,
    biomeId: 'enchanted_forest',
    type: 'boss',
    implemented: true,
    name: 'Clearing of Cinders',
    subtitle: 'Whispering Thicket · Boss Trial',
    arenaRadius: 27,
    playerSpawn: { x: 0, z: 16 },
    dragonSpawn: { x: 0, z: -10 },
    dragonId: 'sylvaris',
    pillars: [
      { x: -13, z: -6, radius: 1.4, height: 5.5 },
      { x: 13, z: -6, radius: 1.4, height: 5.5 },
      { x: -14, z: 9, radius: 1.3, height: 4.8 },
      { x: 14, z: 9, radius: 1.3, height: 4.8 },
      { x: 0, z: -19, radius: 1.8, height: 6.8 }
    ],
    rewardEssence: 150,
    unlocksShard: 'shard_verdant'
  }
};

export const CAMPAIGN_ORDER = [
  'forest_boss_1'
];

```

### `src/data/dialogue.js`

```javascript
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

```

---

**Remaining Phase 1 files (ready in the next messages):**

* **Part 2 of 3:** `src/engine/GraphicsSettings.js`, `src/engine/SaveManager.js`, `src/audio/AudioEngine.js`, `src/engine/Renderer.js`, `src/engine/InputManager.js`, `src/engine/CameraRig.js`, `src/engine/ParticleSystem.js`, `src/engine/ProceduralAssets.js`
* **Part 3 of 3:** `src/world/ArenaBuilder.js`, `src/entities/Projectile.js`, `src/entities/Player.js`, `src/entities/Dragon.js`, `src/engine/GameEngine.js`, `src/ui/UIManager.js`, `src/ui/InventoryUI.js`, `src/ui/BrewingUI.js`, `src/ui/DialogueUI.js`, `src/systems/RuneSystem.js`, `src/systems/PotionSystem.js`, `src/systems/StorySystem.js`, `src/main.js`, plus install/run/build commands and the Phase 1 test checklist.

Type **continue** for Part 2 of 3.