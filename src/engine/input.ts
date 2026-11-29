/**
 * input.ts
 *
 * Unified keyboard & touch input manager.
 * Tracks held state and single-frame justPressed triggers.
 */

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  interact: boolean;
  action: boolean;
  pause: boolean;
}

export class InputManager {
  private current: InputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    interact: false,
    action: false,
    pause: false,
  };

  private previous: InputState = { ...this.current };
  private touchActive = false;

  constructor() {
    this.setupKeyboardListeners();
    this.setupTouchListeners();
  }

  private setupKeyboardListeners() {
    window.addEventListener('keydown', (e) => {
      // Don't intercept inputs if user is typing in an input field (e.g. modals)
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') {
        return;
      }

      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          this.current.left = true;
          break;
        case 'ArrowRight':
        case 'KeyD':
          this.current.right = true;
          break;
        case 'ArrowUp':
        case 'KeyW':
          this.current.up = true;
          break;
        case 'ArrowDown':
        case 'KeyS':
          this.current.down = true;
          break;
        case 'Space':
        case 'KeyZ':
          this.current.jump = true;
          e.preventDefault();
          break;
        case 'KeyE':
        case 'Enter':
          this.current.interact = true;
          e.preventDefault();
          break;
        case 'KeyF':
        case 'KeyX':
          this.current.action = true;
          break;
        case 'Escape':
        case 'KeyP':
          this.current.pause = true;
          break;
      }
    });

    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          this.current.left = false;
          break;
        case 'ArrowRight':
        case 'KeyD':
          this.current.right = false;
          break;
        case 'ArrowUp':
        case 'KeyW':
          this.current.up = false;
          break;
        case 'ArrowDown':
        case 'KeyS':
          this.current.down = false;
          break;
        case 'Space':
        case 'KeyZ':
          this.current.jump = false;
          break;
        case 'KeyE':
        case 'Enter':
          this.current.interact = false;
          break;
        case 'KeyF':
        case 'KeyX':
          this.current.action = false;
          break;
        case 'Escape':
        case 'KeyP':
          this.current.pause = false;
          break;
      }
    });
  }

  private setupTouchListeners() {
    // Detect mobile touch
    const enableTouch = () => {
      this.touchActive = true;
      const touchControlsEl = document.getElementById('touch-controls');
      if (touchControlsEl) {
        touchControlsEl.style.display = 'flex';
      }
      window.removeEventListener('touchstart', enableTouch);
    };
    window.addEventListener('touchstart', enableTouch, { passive: true });

    const bindButton = (id: string, actionKey: keyof InputState) => {
      const el = document.getElementById(id);
      if (!el) return;

      const press = (ev: Event) => {
        ev.preventDefault();
        this.current[actionKey] = true;
      };

      const release = (ev: Event) => {
        ev.preventDefault();
        this.current[actionKey] = false;
      };

      el.addEventListener('touchstart', press, { passive: false });
      el.addEventListener('touchend', release, { passive: false });
      el.addEventListener('touchcancel', release, { passive: false });
      el.addEventListener('mousedown', press);
      el.addEventListener('mouseup', release);
      el.addEventListener('mouseleave', release);
    };

    bindButton('touch-left', 'left');
    bindButton('touch-right', 'right');
    bindButton('touch-jump', 'jump');
    bindButton('touch-interact', 'interact');
  }

  update() {
    this.previous = { ...this.current };
  }

  isDown(action: keyof InputState): boolean {
    return this.current[action];
  }

  justPressed(action: keyof InputState): boolean {
    return this.current[action] && !this.previous[action];
  }

  resetAll() {
    for (const key of Object.keys(this.current) as (keyof InputState)[]) {
      this.current[key] = false;
      this.previous[key] = false;
    }
  }

  get isTouchDevice(): boolean {
    return this.touchActive;
  }
}
