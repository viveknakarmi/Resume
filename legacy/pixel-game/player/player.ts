/**
 * player.ts
 *
 * Player state machine, vehicle modes (Foot, Bicycle, Car, Parachute, Jetpack),
 * weapon/tool firing (Payslips, Macro Blaster), and era outfits.
 */

import { PhysicsBody } from '../engine/physics';
import { InputManager } from '../engine/input';
import { AudioManager } from '../engine/audio';
import { PixelRenderer } from '../engine/renderer';
import {
  SPRITE_VIVEK_IDLE,
  SPRITE_VIVEK_RUN_1,
  SPRITE_VIVEK_RUN_2,
  SPRITE_VIVEK_JUMP,
  SPRITE_BICYCLE_RIDER,
  SPRITE_CAR,
  SPRITE_PARACHUTE,
  SPRITE_JETPACK,
} from '../sprites/index';

export type PlayerMode = 'FOOT' | 'BICYCLE' | 'CAR' | 'PARACHUTE' | 'BUILDER';

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: 'PAYSLIP' | 'MACRO_RAY';
  active: boolean;
}

export class Player implements PhysicsBody {
  // PhysicsBody fields
  public x = 40;
  public y = 180;
  public w = 14;
  public h = 20;
  public vx = 0;
  public vy = 0;
  public isGrounded = false;
  public gravityScale = 1.0;

  // Movement tuning
  public moveSpeed = 120;
  public jumpStrength = -250;
  public facingLeft = false;
  public mode: PlayerMode = 'FOOT';

  // Animation state
  private animTimer = 0;
  private animFrame = 0;

  // Carried item (for challenges like carrying statement to desk)
  public carriedItem: { id: string; type: string; label: string } | null = null;

  // Active projectiles
  public projectiles: Projectile[] = [];
  public shootCooldown = 0;

  constructor(startX = 40, startY = 180) {
    this.x = startX;
    this.y = startY;
  }

  setMode(newMode: PlayerMode) {
    this.mode = newMode;
    if (newMode === 'CAR') {
      this.w = 34;
      this.h = 18;
    } else if (newMode === 'BICYCLE') {
      this.w = 22;
      this.h = 20;
    } else {
      this.w = 14;
      this.h = 20;
    }
  }

  update(dt: number, input: InputManager, audio: AudioManager) {
    if (this.shootCooldown > 0) {
      this.shootCooldown -= dt;
    }

    // Horizontal Movement
    let moveDir = 0;
    if (input.isDown('left')) moveDir -= 1;
    if (input.isDown('right')) moveDir += 1;

    let targetSpeed = moveDir * this.moveSpeed;

    // Speed modifiers by mode
    if (this.mode === 'BICYCLE') {
      targetSpeed = moveDir * 210;
    } else if (this.mode === 'CAR') {
      targetSpeed = moveDir * 280;
    } else if (this.mode === 'BUILDER') {
      targetSpeed = moveDir * 180;
    }

    this.vx = targetSpeed;

    if (moveDir < 0) this.facingLeft = true;
    if (moveDir > 0) this.facingLeft = false;

    // Jump logic
    if (input.justPressed('jump') && this.isGrounded) {
      this.vy = this.jumpStrength;
      this.isGrounded = false;
      audio.playJump();
    }

    // Variable jump height
    if (!input.isDown('jump') && this.vy < -60 && this.mode !== 'BUILDER') {
      this.vy *= 0.65;
    }

    // Parachute slow-fall mode (Chapter 7)
    if (this.mode === 'PARACHUTE') {
      if (!this.isGrounded && input.isDown('jump')) {
        if (this.vy > 35) this.vy = 35; // Gliding downwards gracefully
      }
    }

    // Builder Jetpack thrust (Chapter 8)
    if (this.mode === 'BUILDER') {
      if (input.isDown('jump') || input.isDown('up')) {
        this.vy = -180; // Fly upward
        this.isGrounded = false;
      }
    }

    // Projectile Firing (Payslip in Ch3, Macro Ray in Ch6)
    if (input.justPressed('action') && this.shootCooldown <= 0) {
      this.fireProjectile(audio);
    }

    // Update projectiles
    for (const proj of this.projectiles) {
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      if (proj.x < 0 || proj.x > 3000 || proj.y < 0 || proj.y > 300) {
        proj.active = false;
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.active);

    // Animation frames update
    if (!this.isGrounded) {
      this.animFrame = 3; // Jump sprite
    } else if (Math.abs(this.vx) > 5) {
      this.animTimer += dt;
      if (this.animTimer >= 0.12) {
        this.animTimer = 0;
        this.animFrame = (this.animFrame + 1) % 3;
      }
    } else {
      this.animFrame = 0; // Idle
      this.animTimer = 0;
    }
  }

  fireProjectile(audio: AudioManager) {
    const dir = this.facingLeft ? -1 : 1;
    this.shootCooldown = 0.25;

    // If in Manager mode: fire Macro Ray
    // If in RASHAYS mode: throw Payslip
    const isMacro = this.mode === 'FOOT' && this.y < 300; // Will be determined by active challenge
    this.projectiles.push({
      x: this.x + (this.facingLeft ? -8 : this.w + 2),
      y: this.y + 6,
      vx: dir * 320,
      vy: -20,
      type: isMacro ? 'MACRO_RAY' : 'PAYSLIP',
      active: true,
    });
    audio.playJump();
  }

  getPaletteMap(chapterNumber: number): Record<string, string> {
    if (chapterNumber === 1) {
      // Game Boy 4-Color Green
      return {
        'H': '#0f380f',
        'S': '#8bac0f',
        'F': '#8bac0f',
        'E': '#0f380f',
        'N': '#8bac0f',
        'T': '#9bbc0f',
        'C': '#306230',
        'L': '#0f380f',
        'P': '#306230',
        'B': '#0f380f',
        'M': '#306230',
        'W': '#0f380f',
      };
    } else if (chapterNumber === 2) {
      // 8-color EGA accountant
      return {
        'H': '#885818',
        'S': '#fc9838',
        'F': '#fc9838',
        'E': '#000000',
        'N': '#fc9838',
        'T': '#ffffff',
        'C': '#5c94fc',
        'L': '#3cbcfc',
        'P': '#3c5a96',
        'B': '#000000',
        'M': '#000000',
        'W': '#3cbcfc',
      };
    } else if (chapterNumber === 3) {
      // 16-color warm RASHAYS
      return {
        'H': '#4a251b',
        'S': '#f6d6bd',
        'F': '#f6d6bd',
        'E': '#1f1412',
        'N': '#f6d6bd',
        'T': '#c46849',
        'C': '#823c27',
        'L': '#e69c24',
        'P': '#2c3e50',
        'B': '#1f1412',
        'M': '#e69c24',
        'W': '#bdc3c7',
      };
    } else if (chapterNumber >= 7) {
      // Cyberpunk neon
      return {
        'H': '#00f6ff',
        'S': '#ffc75f',
        'F': '#ffc75f',
        'E': '#7928ca',
        'N': '#ffc75f',
        'T': '#7928ca',
        'C': '#ff0080',
        'L': '#00f6ff',
        'P': '#100a2b',
        'B': '#00f6ff',
        'M': '#00f6ff',
        'W': '#ff0080',
        'Y': '#ffe600',
      };
    } else {
      // Modern corporate
      return {
        'H': '#271c19',
        'S': '#f8c291',
        'F': '#f8c291',
        'E': '#0c2461',
        'N': '#f8c291',
        'T': '#4a69bd',
        'C': '#1e3799',
        'L': '#e55039',
        'P': '#2f3542',
        'B': '#1e272e',
        'M': '#334155',
        'W': '#0f172a',
      };
    }
  }

  render(renderer: PixelRenderer, chapterNumber: number) {
    const palette = this.getPaletteMap(chapterNumber);

    if (this.mode === 'BICYCLE') {
      renderer.drawSprite(
        SPRITE_BICYCLE_RIDER.matrix,
        this.x,
        this.y,
        palette,
        1,
        this.facingLeft
      );
    } else if (this.mode === 'CAR') {
      const carPal = {
        'C': '#2563eb', // Car body blue
        'G': '#93c5fd', // Glass
        'L': '#fbbf24', // Headlights
        'W': '#0f172a', // Tires
        'R': '#e2e8f0', // Hubcaps
      };
      renderer.drawSprite(SPRITE_CAR.matrix, this.x, this.y, carPal, 1, this.facingLeft);
    } else {
      let activeSprite = SPRITE_VIVEK_IDLE;
      if (this.animFrame === 1) activeSprite = SPRITE_VIVEK_RUN_1;
      else if (this.animFrame === 2) activeSprite = SPRITE_VIVEK_RUN_2;
      else if (this.animFrame === 3) activeSprite = SPRITE_VIVEK_JUMP;

      // Parachute canopy above player if gliding
      if (this.mode === 'PARACHUTE' && !this.isGrounded && this.vy > 0) {
        const parachutePal = {
          'P': '#00f6ff',
          'S': '#ffffff',
        };
        renderer.drawSprite(SPRITE_PARACHUTE.matrix, this.x - 7, this.y - 18, parachutePal);
      }

      // Jetpack on back if builder mode
      if (this.mode === 'BUILDER') {
        const jetpackPal = {
          'M': '#475569',
          'C': '#00ddeb',
          'N': '#0f172a',
          'F': '#ff007f',
          'Y': '#ffe600',
        };
        renderer.drawSprite(
          SPRITE_JETPACK.matrix,
          this.x + (this.facingLeft ? 6 : -8),
          this.y + 2,
          jetpackPal
        );
      }

      renderer.drawSprite(
        activeSprite.matrix,
        this.x,
        this.y,
        palette,
        1,
        this.facingLeft
      );
    }

    // Carried item
    if (this.carriedItem) {
      renderer.drawRect(
        this.x + (this.facingLeft ? -4 : 6),
        this.y - 8,
        10,
        6,
        chapterNumber === 1 ? '#9bbc0f' : '#ffffff'
      );
      renderer.drawText(
        this.carriedItem.type === 'DEBIT' ? 'DR' : 'CR',
        this.x + (this.facingLeft ? -3 : 7),
        this.y - 7,
        chapterNumber === 1 ? '#0f380f' : '#000000',
        0.8
      );
    }

    // Render active projectiles
    for (const proj of this.projectiles) {
      if (proj.type === 'PAYSLIP') {
        renderer.drawRect(proj.x, proj.y, 8, 6, '#ffffff');
        renderer.drawText('PAY', proj.x + 1, proj.y + 1, '#1e293b', 0.6);
      } else {
        renderer.drawRect(proj.x, proj.y, 10, 3, '#e53170');
        renderer.drawRect(proj.x + 2, proj.y - 1, 6, 5, '#ff8906');
      }
    }
  }
}
