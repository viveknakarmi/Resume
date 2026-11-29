/**
 * physics.ts
 *
 * AABB collision detection, platform collision resolution,
 * gravity, velocity, and jump mechanics.
 * Strictly decoupled from drawing code.
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Platform extends Rect {
  id?: string;
  isOneWay?: boolean;
  type?: 'ground' | 'desk' | 'scaffold' | 'shelf' | 'crate' | 'container' | 'rooftop' | 'catwalk';
}

export interface Ladder extends Rect {
  id: string;
  stageRefId?: string;
  label?: string;
}

export interface TriggerZone extends Rect {
  id: string;
  label: string;
  onEnter?: () => void;
  onInteract?: () => void;
}

export function intersects(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function isNearLadder(body: Rect, ladder: Ladder, margin = 18): boolean {
  return (
    body.x + body.w > ladder.x - margin &&
    body.x < ladder.x + ladder.w + margin &&
    body.y + body.h >= ladder.y &&
    body.y <= ladder.y + ladder.h
  );
}

export interface PhysicsBody extends Rect {
  vx: number;
  vy: number;
  isGrounded: boolean;
  gravityScale: number;
  isClimbing?: boolean;
}

export class PhysicsEngine {
  public gravity = 700; // pixels per sec^2
  public maxFallSpeed = 400;

  updateBody(
    body: PhysicsBody,
    platforms: Platform[],
    dt: number,
    levelBounds: { minX: number; maxX: number; maxY: number },
    activeLadder?: Ladder | null
  ) {
    // 1. Ladder Climbing Physics
    if (body.isClimbing && activeLadder) {
      body.isGrounded = false;
      body.vx = 0;
      // Vertically climb without gravity
      body.y += body.vy * dt;

      // Center horizontally on ladder
      const targetX = activeLadder.x + activeLadder.w / 2 - body.w / 2;
      body.x += (targetX - body.x) * 0.2;

      // Clamp vertical bounds of ladder
      if (body.y < activeLadder.y - body.h * 0.5) {
        body.y = activeLadder.y - body.h * 0.5;
        body.isClimbing = false;
        body.isGrounded = true;
      } else if (body.y + body.h > activeLadder.y + activeLadder.h + 5) {
        body.y = activeLadder.y + activeLadder.h - body.h;
        body.isClimbing = false;
      }
      return;
    }

    // Apply gravity
    body.vy += this.gravity * body.gravityScale * dt;
    if (body.vy > this.maxFallSpeed) {
      body.vy = this.maxFallSpeed;
    }

    // Horizontal Movement
    body.x += body.vx * dt;

    // Horizontal Level Bounds
    if (body.x < levelBounds.minX) {
      body.x = levelBounds.minX;
      body.vx = 0;
    } else if (body.x + body.w > levelBounds.maxX) {
      body.x = levelBounds.maxX - body.w;
      body.vx = 0;
    }

    // Solid horizontal platform collisions (non-oneway)
    for (const plat of platforms) {
      if (plat.isOneWay) continue;
      if (intersects(body, plat)) {
        if (body.vx > 0) {
          body.x = plat.x - body.w;
        } else if (body.vx < 0) {
          body.x = plat.x + plat.w;
        }
        body.vx = 0;
      }
    }

    // Vertical Movement
    const oldY = body.y;
    body.y += body.vy * dt;
    body.isGrounded = false;

    // Platform collisions
    for (const plat of platforms) {
      // Check if intersecting horizontally
      const xOverlap = body.x + body.w > plat.x && body.x < plat.x + plat.w;
      if (!xOverlap) continue;

      if (plat.isOneWay) {
        // One-way platform: only land if falling and previous bottom was above or at platform top
        const wasAbove = oldY + body.h <= plat.y + 3;
        const nowInside = body.y + body.h >= plat.y && body.y + body.h <= plat.y + plat.h + 8;
        if (body.vy >= 0 && wasAbove && nowInside) {
          body.y = plat.y - body.h;
          body.vy = 0;
          body.isGrounded = true;
        }
      } else {
        // Solid block vertical collision
        if (intersects(body, plat)) {
          if (body.vy > 0) {
            // Landing on ground
            body.y = plat.y - body.h;
            body.vy = 0;
            body.isGrounded = true;
          } else if (body.vy < 0) {
            // Hitting ceiling
            body.y = plat.y + plat.h;
            body.vy = 0;
          }
        }
      }
    }

    // Ground floor fallback check
    const floorY = levelBounds.maxY - body.h;
    if (body.y >= floorY) {
      body.y = floorY;
      body.vy = 0;
      body.isGrounded = true;
    }
  }
}
