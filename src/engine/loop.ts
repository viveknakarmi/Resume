/**
 * loop.ts
 *
 * Fixed-timestep game loop for deterministic physics and smooth rendering.
 * Runs physics update at 60 Hz (1/60s) with frame delta clamping.
 */

export interface GameLoopCallbacks {
  update: (dt: number) => void;
  render: (interpolation: number) => void;
}

export class GameLoop {
  private isRunning = false;
  private animFrameId: number | null = null;
  private lastTime = 0;
  private accumulator = 0;
  private readonly fixedStep = 1 / 60; // 60 updates per second
  private readonly maxFrameTime = 0.25; // Prevent spiral of death on lag

  constructor(private callbacks: GameLoopCallbacks) {}

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();
    this.accumulator = 0;

    const frame = (currentTime: number) => {
      if (!this.isRunning) return;

      let frameTime = (currentTime - this.lastTime) / 1000;
      if (frameTime > this.maxFrameTime) {
        frameTime = this.maxFrameTime;
      }
      this.lastTime = currentTime;
      this.accumulator += frameTime;

      while (this.accumulator >= this.fixedStep) {
        this.callbacks.update(this.fixedStep);
        this.accumulator -= this.fixedStep;
      }

      const interpolation = this.accumulator / this.fixedStep;
      this.callbacks.render(interpolation);

      this.animFrameId = requestAnimationFrame(frame);
    };

    this.animFrameId = requestAnimationFrame(frame);
  }

  stop() {
    this.isRunning = false;
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  get running(): boolean {
    return this.isRunning;
  }
}
