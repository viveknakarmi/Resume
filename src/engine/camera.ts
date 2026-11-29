/**
 * camera.ts
 *
 * 2D scrolling camera with smooth deadzone tracking and boundary clamping.
 */

export class Camera {
  public x = 0;
  public y = 0;
  public width = 480;
  public height = 270;

  public minX = 0;
  public maxX = 1600;
  public minY = 0;
  public maxY = 270;

  private targetX = 0;
  private targetY = 0;
  private smoothSpeed = 0.12;

  constructor(width = 480, height = 270) {
    this.width = width;
    this.height = height;
  }

  setBounds(minX: number, maxX: number, minY = 0, maxY = 270) {
    this.minX = minX;
    this.maxX = Math.max(minX + this.width, maxX);
    this.minY = minY;
    this.maxY = maxY;
  }

  follow(targetCenterX: number, targetCenterY: number, instant = false) {
    // Keep target roughly centered horizontally (offset by 1/3 to look ahead)
    this.targetX = targetCenterX - this.width * 0.4;
    this.targetY = targetCenterY - this.height * 0.6;

    if (instant) {
      this.x = this.targetX;
      this.y = this.targetY;
    } else {
      this.x += (this.targetX - this.x) * this.smoothSpeed;
      this.y += (this.targetY - this.y) * this.smoothSpeed;
    }

    // Clamp inside level bounds
    const maxScrollX = Math.max(0, this.maxX - this.width);
    const maxScrollY = Math.max(0, this.maxY - this.height);

    if (this.x < this.minX) this.x = this.minX;
    if (this.x > maxScrollX) this.x = maxScrollX;
    if (this.y < this.minY) this.y = this.minY;
    if (this.y > maxScrollY) this.y = maxScrollY;
  }

  screenToWorld(screenX: number, screenY: number): { x: number; y: number } {
    return {
      x: screenX + this.x,
      y: screenY + this.y,
    };
  }

  worldToScreen(worldX: number, worldY: number): { x: number; y: number } {
    return {
      x: worldX - this.x,
      y: worldY - this.y,
    };
  }
}
