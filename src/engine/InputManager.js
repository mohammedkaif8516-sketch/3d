export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();

    this.moveX = 0;
    this.moveZ = 0;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;

    this.aimYawDelta = 0;
    this.aimPitchDelta = 0;

    this.mouseNdc = { x: 0, y: 0 };
    this.mouseScreen = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };

    this.primaryHeld = false;
    this.primaryPressed = false;
    this.specialPressed = false;
    this.dodgePressed = false;
    this.lockTogglePressed = false;
    this.pausePressed = false;
    this.potionSlotPressed = -1;
    this.inventoryPressed = false;
    this.brewingPressed = false;
    this.mapPressed = false;
    this.cycleWandDelta = 0;

    this.gameplayActive = false;
    this.isTouchDevice =
      'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
    this.forceTouchControls = false;

    this._joyTouchId = null;
    this._joyOrigin = { x: 0, y: 0 };
    this._camTouchId = null;
    this._camLast = { x: 0, y: 0 };
    this._mouseDragActive = false;
    this._mouseLast = { x: 0, y: 0 };

    this._bindDomElements();
    this._bindKeyboardMouse();
    this._bindTouchControls();
  }

  _bindDomElements() {
    this.mobileRoot = document.getElementById('mobile-controls');
    this.joyZone = document.getElementById('touch-joystick-zone');
    this.joyKnob = document.getElementById('touch-joystick-knob');
    this.btnTouchPrimary = document.getElementById('btn-touch-primary');
    this.btnTouchSpecial = document.getElementById('btn-touch-special');
    this.btnTouchDodge = document.getElementById('btn-touch-dodge');
    this.btnTouchLock = document.getElementById('btn-touch-lock');
    this.btnTouchWand = document.getElementById('btn-touch-wand');
  }

  _bindKeyboardMouse() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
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
      if (!e.repeat && e.code === 'KeyM') {
        this.mapPressed = true;
        return;
      }
      if (!this.gameplayActive) return;

      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        if (e.code === 'Space' || e.code === 'ShiftLeft') this.dodgePressed = true;
        if (e.code === 'KeyQ' || e.code === 'KeyE') this.specialPressed = true;
        if (e.code === 'Tab' || e.code === 'KeyF') this.lockTogglePressed = true;
        if (e.code === 'KeyR') this.cycleWandDelta += 1;
        if (e.code === 'Digit1') this.potionSlotPressed = 0;
        if (e.code === 'Digit2') this.potionSlotPressed = 1;
        if (e.code === 'Digit3') this.potionSlotPressed = 2;
        if (e.code === 'Digit4') this.potionSlotPressed = 3;
        if (e.code === 'Digit5') this.potionSlotPressed = 4;
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.primaryHeld = false;
      this._joyTouchId = null;
      this._camTouchId = null;
      this._mouseDragActive = false;
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
      if (this.joyKnob) {
        this.joyKnob.style.transform = 'translate(-50%, -50%)';
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.canvas.addEventListener('wheel', (e) => {
      if (!this.gameplayActive) return;
      if (Math.abs(e.deltaY) > 6) {
        this.cycleWandDelta += e.deltaY > 0 ? 1 : -1;
      }
    }, { passive: true });

    window.addEventListener('mousemove', (e) => {
      this.mouseScreen.x = e.clientX;
      this.mouseScreen.y = e.clientY;
      this.mouseNdc.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      this.mouseNdc.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;

      if (this.gameplayActive && this._mouseDragActive) {
        const dx = e.clientX - this._mouseLast.x;
        const dy = e.clientY - this._mouseLast.y;
        this.aimYawDelta -= dx * 0.0055;
        this.aimPitchDelta += dy * 0.004;
      }
      this._mouseLast.x = e.clientX;
      this._mouseLast.y = e.clientY;
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.gameplayActive) return;
      if (e.button === 0) {
        this.primaryHeld = true;
        this.primaryPressed = true;
      } else if (e.button === 2) {
        this.specialPressed = true;
      } else if (e.button === 1) {
        this._mouseDragActive = true;
        this._mouseLast.x = e.clientX;
        this._mouseLast.y = e.clientY;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.primaryHeld = false;
      if (e.button === 1) this._mouseDragActive = false;
    });
  }

  _bindTouchControls() {
    if (this.joyZone && this.joyKnob) {
      const maxRadius = 40;

      const updateKnob = (clientX, clientY) => {
        const dx = clientX - this._joyOrigin.x;
        const dy = clientY - this._joyOrigin.y;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(dist, maxRadius);
        const angle = Math.atan2(dy, dx);
        const nx = dist > 4 ? (Math.cos(angle) * clamped) / maxRadius : 0;
        const ny = dist > 4 ? (Math.sin(angle) * clamped) / maxRadius : 0;

        this.touchMoveX = nx;
        this.touchMoveZ = ny;
        this.joyKnob.style.transform = `translate(calc(-50% + ${nx * maxRadius}px), calc(-50% + ${ny * maxRadius}px))`;
      };

      this.joyZone.addEventListener('touchstart', (e) => {
        if (!this.gameplayActive) return;
        e.preventDefault();
        const t = e.changedTouches[0];
        this._joyTouchId = t.identifier;
        const rect = this.joyZone.getBoundingClientRect();
        this._joyOrigin.x = rect.left + rect.width * 0.5;
        this._joyOrigin.y = rect.top + rect.height * 0.5;
        updateKnob(t.clientX, t.clientY);
      }, { passive: false });

      this.joyZone.addEventListener('touchmove', (e) => {
        if (this._joyTouchId === null) return;
        for (const t of e.changedTouches) {
          if (t.identifier === this._joyTouchId) {
            e.preventDefault();
            updateKnob(t.clientX, t.clientY);
            break;
          }
        }
      }, { passive: false });

      const endJoy = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === this._joyTouchId) {
            this._joyTouchId = null;
            this.touchMoveX = 0;
            this.touchMoveZ = 0;
            this.joyKnob.style.transform = 'translate(-50%, -50%)';
            break;
          }
        }
      };

      this.joyZone.addEventListener('touchend', endJoy);
      this.joyZone.addEventListener('touchcancel', endJoy);
    }

    // Touch camera orbit on open canvas space
    this.canvas.addEventListener('touchstart', (e) => {
      if (!this.gameplayActive) return;
      if (this._camTouchId !== null) return;
      const t = e.changedTouches[0];
      this._camTouchId = t.identifier;
      this._camLast.x = t.clientX;
      this._camLast.y = t.clientY;
    }, { passive: true });

    this.canvas.addEventListener('touchmove', (e) => {
      if (!this.gameplayActive || this._camTouchId === null) return;
      for (const t of e.changedTouches) {
        if (t.identifier === this._camTouchId) {
          const dx = t.clientX - this._camLast.x;
          const dy = t.clientY - this._camLast.y;
          this.aimYawDelta -= dx * 0.0065;
          this.aimPitchDelta += dy * 0.004;
          this._camLast.x = t.clientX;
          this._camLast.y = t.clientY;
          break;
        }
      }
    }, { passive: true });

    const endCam = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this._camTouchId) {
          this._camTouchId = null;
          break;
        }
      }
    };
    this.canvas.addEventListener('touchend', endCam);
    this.canvas.addEventListener('touchcancel', endCam);

    // Touch action buttons
    if (this.btnTouchPrimary) {
      const startPrimary = (e) => {
        e.preventDefault();
        if (!this.gameplayActive) return;
        this.primaryHeld = true;
        this.primaryPressed = true;
      };
      const stopPrimary = () => {
        this.primaryHeld = false;
      };
      this.btnTouchPrimary.addEventListener('touchstart', startPrimary, { passive: false });
      this.btnTouchPrimary.addEventListener('touchend', stopPrimary);
      this.btnTouchPrimary.addEventListener('touchcancel', stopPrimary);
      this.btnTouchPrimary.addEventListener('mousedown', startPrimary);
      window.addEventListener('mouseup', stopPrimary);
    }

    if (this.btnTouchSpecial) {
      const triggerSpecial = (e) => {
        e.preventDefault();
        if (this.gameplayActive) this.specialPressed = true;
      };
      this.btnTouchSpecial.addEventListener('touchstart', triggerSpecial, { passive: false });
      this.btnTouchSpecial.addEventListener('click', triggerSpecial);
    }

    if (this.btnTouchDodge) {
      const triggerDodge = (e) => {
        e.preventDefault();
        if (this.gameplayActive) this.dodgePressed = true;
      };
      this.btnTouchDodge.addEventListener('touchstart', triggerDodge, { passive: false });
      this.btnTouchDodge.addEventListener('click', triggerDodge);
    }

    if (this.btnTouchLock) {
      const triggerLock = (e) => {
        e.preventDefault();
        if (this.gameplayActive) this.lockTogglePressed = true;
      };
      this.btnTouchLock.addEventListener('touchstart', triggerLock, { passive: false });
      this.btnTouchLock.addEventListener('click', triggerLock);
    }

    if (this.btnTouchWand) {
      const triggerWand = (e) => {
        e.preventDefault();
        if (this.gameplayActive) this.cycleWandDelta += 1;
      };
      this.btnTouchWand.addEventListener('touchstart', triggerWand, { passive: false });
      this.btnTouchWand.addEventListener('click', triggerWand);
    }
  }

  setGameplayActive(active) {
    this.gameplayActive = active;
    if (!active) {
      this.keys.clear();
      this.primaryHeld = false;
      this._joyTouchId = null;
      this._camTouchId = null;
      this._mouseDragActive = false;
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
      if (this.joyKnob) {
        this.joyKnob.style.transform = 'translate(-50%, -50%)';
      }
    }
    this.updateTouchVisibility(this.forceTouchControls);
  }

  updateTouchVisibility(forceTouch) {
    this.forceTouchControls = Boolean(forceTouch);
    if (!this.mobileRoot) return;
    const shouldShow = this.gameplayActive && (this.isTouchDevice || this.forceTouchControls);
    this.mobileRoot.classList.toggle('hidden', !shouldShow);
  }

  sampleMovement() {
    let kx = 0;
    let kz = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kz += 1;

    // Keyboard camera yaw helpers (J / L)
    if (this.keys.has('KeyJ')) this.aimYawDelta += 0.032;
    if (this.keys.has('KeyL')) this.aimYawDelta -= 0.032;

    const combinedX = Math.abs(this.touchMoveX) > 0.05 ? this.touchMoveX : kx;
    const combinedZ = Math.abs(this.touchMoveZ) > 0.05 ? this.touchMoveZ : kz;
    const len = Math.hypot(combinedX, combinedZ);

    if (len > 1) {
      this.moveX = combinedX / len;
      this.moveZ = combinedZ / len;
    } else {
      this.moveX = combinedX;
      this.moveZ = combinedZ;
    }
  }

  consumeFrameActions() {
    const actions = {
      primaryPressed: this.primaryPressed,
      primaryHeld: this.primaryHeld,
      specialPressed: this.specialPressed,
      dodgePressed: this.dodgePressed,
      lockTogglePressed: this.lockTogglePressed,
      pausePressed: this.pausePressed,
      potionSlotPressed: this.potionSlotPressed,
      inventoryPressed: this.inventoryPressed,
      brewingPressed: this.brewingPressed,
      mapPressed: this.mapPressed,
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
    this.mapPressed = false;
    this.cycleWandDelta = 0;
    this.aimYawDelta = 0;
    this.aimPitchDelta = 0;

    return actions;
  }
}
