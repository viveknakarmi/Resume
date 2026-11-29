/**
 * renderer.ts
 *
 * Gritty 1980s Arcade Beat 'Em Up Renderer (Double Dragon Style).
 * Features:
 * - 2.5D street alley perspective with depth (Z-plane),
 * - Distressed brick walls, fire escapes, chain-link fences, graffiti, roller doors,
 * - Conical sodium streetlights and neon puddle reflections,
 * - Chunky martial artist hero sprite (Vivek) with idle combat bounce, walk, punch, kick, and jump kick,
 * - Double Dragon Street Villains:
 *   * Street Thugs (Williams / Roper style with mohawk, biker vest, spiked wristbands)
 *   * Giant Boss (Abobo style heavyweight bruiser with massive muscles)
 * - Smashable wooden crates and industrial oil drums,
 * - Arcade hitsparks ('POW!', 'BAM!', 'KO!'), debris particles,
 * - Large high-contrast neon stage billboards for crystal-clear readability,
 * - Classic Double Dragon arcade top HUD (1UP, segmented health bar, STAGE, TIME, CREDIT).
 */

import { WorldLandmark } from '../story/chapters';
import { Platform, Ladder } from './physics';

export interface SmashableProp {
  id: string;
  type: 'crate' | 'drum';
  x: number;
  y: number; // 2.5D ground depth
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  label: string;
  landmarkId?: string;
  isDestroyed: boolean;
}

export interface VillainEnemy {
  id: string;
  name: string;
  type: 'thug' | 'boss'; // thug (Williams/Roper style), boss (Abobo style)
  stageRefId: string;
  x: number;
  y: number; // 2.5D street depth
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  state: 'patrol' | 'advance' | 'attack' | 'hit' | 'ko';
  facingLeft: boolean;
  attackTimer: number;
  hitTimer: number;
  koTimer: number;
  animTime: number;
}

export interface DroppedItem {
  id: string;
  type: 'coffee' | 'disc';
  x: number;
  y: number; // 2.5D street depth
  bobTimer: number;
  value: number; // HP restore (+3) or score points (+50000)
}

export interface HitEffect {
  x: number;
  y: number;
  text: string;
  color: string;
  scale: number;
  alpha: number;
  life: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export class ArcadeWorldRenderer {
  public ctx: CanvasRenderingContext2D;
  public dpr = 1;
  public width = 1280;
  public height = 720;

  // Hit effects and smash debris particles
  public hitEffects: HitEffect[] = [];
  public particles: Particle[] = [];

  // Screen shake
  public screenShakeTimer = 0;
  public screenShakeIntensity = 0;

  constructor(public canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2D canvas context');
    this.ctx = ctx;

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  screenShake(intensity: number = 8, duration: number = 0.25) {
    this.screenShakeIntensity = intensity;
    this.screenShakeTimer = duration;
  }

  applyScreenShake() {
    if (this.screenShakeTimer > 0 && this.screenShakeIntensity > 0) {
      const offsetX = (Math.random() - 0.5) * this.screenShakeIntensity * 2;
      const offsetY = (Math.random() - 0.5) * this.screenShakeIntensity * 2;
      this.ctx.translate(offsetX, offsetY);
    }
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.width = rect.width || window.innerWidth;
    this.height = rect.height || window.innerHeight;

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);

    this.ctx.resetTransform?.();
    this.ctx.scale(this.dpr, this.dpr);
  }

  /**
   * Spawn a classic comic arcade hit spark ('POW!', 'BAM!', 'KO!')
   */
  spawnHitSpark(x: number, y: number, text: string = 'POW!') {
    const colors = ['#fde047', '#ef4444', '#38bdf8', '#fbbf24', '#f43f5e'];
    const color = colors[Math.floor(Math.random() * colors.length)];

    this.hitEffects.push({
      x,
      y,
      text,
      color,
      scale: text === 'KO!' ? 2.5 : 1.9,
      alpha: 1.0,
      life: text === 'KO!' ? 0.7 : 0.45,
    });

    // Splinters, blood/hit sparks, and debris sparks
    const count = text === 'KO!' ? 22 : 14;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 260 + 80;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 80,
        size: Math.random() * 5 + 3,
        color: Math.random() > 0.4 ? '#f59e0b' : '#ef4444',
        life: 0.55,
        maxLife: 0.55,
      });
    }
  }

  updateVFX(dt: number) {
    // Update hit sparks
    for (let i = this.hitEffects.length - 1; i >= 0; i--) {
      const h = this.hitEffects[i];
      h.life -= dt;
      h.y -= 25 * dt;
      h.scale += dt * 0.7;
      h.alpha = Math.max(0, h.life / 0.45);
      if (h.life <= 0) {
        this.hitEffects.splice(i, 1);
      }
    }

    // Update debris particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 450 * dt; // gravity
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // Decay screen shake
    if (this.screenShakeTimer > 0) {
      this.screenShakeTimer -= dt;
      if (this.screenShakeTimer <= 0) {
        this.screenShakeIntensity = 0;
      }
    }
  }

  renderCityStreet(cameraX: number, worldWidth: number) {
    this.renderDoubleDragonStreet(cameraX, worldWidth);
  }

  /**
  /**
   * Render Gritty Cyber-Tech Double Dragon 2.5D Action City Street
   * Sidewalk (Y=280-320) and full-viewport Asphalt Roadway (Y=324 to this.height)
   */
  renderDoubleDragonStreet(cameraX: number, _worldWidth: number) {
    const ctx = this.ctx;
    const viewH = Math.max(this.height, 720);

    // 1. Gritty Dystopian / Twilight Sky (Y = 0 to 200)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 200);
    skyGrad.addColorStop(0, '#07070d');
    skyGrad.addColorStop(0.5, '#190e20');
    skyGrad.addColorStop(1, '#251224');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.width, 200);

    // Distant gritty tenements / factory silhouettes (Parallax background)
    ctx.fillStyle = '#0f0a17';
    for (let i = 0; i < 35; i++) {
      const bx = i * 130 - cameraX * 0.15;
      if (bx < -150 || bx > this.width + 150) continue;
      const bh = 90 + ((i * 37) % 55);
      ctx.fillRect(bx, 195 - bh, 85, bh);
      if (i % 3 === 0) {
        ctx.fillRect(bx + 35, 195 - bh - 22, 4, 22);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(bx + 34, 195 - bh - 24, 6, 4);
        ctx.fillStyle = '#0f0a17';
      }
    }

    // 2. Gritty Weathered Red-Brown Brick Warehouse Facades (Y = 80 to 280)
    const wallY = 80;
    const wallH = 200;
    ctx.fillStyle = '#221413';
    ctx.fillRect(0, wallY, this.width, wallH);

    // Brick pattern
    ctx.strokeStyle = '#160c0b';
    ctx.lineWidth = 1;
    for (let by = wallY; by < wallY + wallH; by += 16) {
      ctx.beginPath();
      ctx.moveTo(0, by);
      ctx.lineTo(this.width, by);
      ctx.stroke();

      const offset = (by / 16) % 2 === 0 ? 0 : 16;
      for (let bx = -(cameraX % 32) + offset; bx < this.width + 32; bx += 32) {
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx, by + 16);
        ctx.stroke();
      }
    }

    // Industrial Corrugated Roller Shutter Doors on warehouse back-wall
    for (let rx = -(cameraX % 420); rx < this.width + 420; rx += 420) {
      ctx.fillStyle = '#181e26';
      ctx.fillRect(rx + 60, wallY + 50, 130, 150);
      ctx.strokeStyle = '#2d3748';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx + 60, wallY + 50, 130, 150);

      // Horizontal metal slats
      ctx.strokeStyle = '#0d131d';
      for (let sy = wallY + 58; sy < wallY + 200; sy += 12) {
        ctx.beginPath();
        ctx.moveTo(rx + 62, sy);
        ctx.lineTo(rx + 188, sy);
        ctx.stroke();
      }
    }

    // 3. Elevated Concrete Sidewalk with Stone Slabs & Curb (Y = 280 to 320)
    const curbY = 320;
    ctx.fillStyle = '#272b38';
    ctx.fillRect(0, 280, this.width, 40);

    // Sidewalk paving slabs (vertical score lines every 90px)
    ctx.strokeStyle = '#1b1d26';
    ctx.lineWidth = 1.5;
    for (let sx = -(cameraX % 90); sx < this.width + 90; sx += 90) {
      ctx.beginPath();
      ctx.moveTo(sx, 280);
      ctx.lineTo(sx, curbY - 4);
      ctx.stroke();
    }

    // Raised 3D Curb Stone (Y = 316 to 322)
    ctx.fillStyle = '#42495d';
    ctx.fillRect(0, curbY - 4, this.width, 4); // Curb top highlight
    ctx.fillStyle = '#1e212b';
    ctx.fillRect(0, curbY, this.width, 4);     // Curb bevel face
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(0, curbY + 4, this.width, 4); // Drop shadow onto asphalt

    // Storm drain grates along the curb every 320px
    for (let gx = 120 - (cameraX % 320); gx < this.width + 320; gx += 320) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(gx, curbY + 2, 44, 10);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(gx, curbY + 2, 44, 10);
      for (let sl = gx + 6; sl < gx + 42; sl += 6) {
        ctx.beginPath();
        ctx.moveTo(sl, curbY + 3);
        ctx.lineTo(sl, curbY + 11);
        ctx.stroke();
      }
    }

    // 4. Authentic Double Dragon 2.5D Asphalt Roadway (Spanning Y = 324 to full viewport height)
    const streetGrad = ctx.createLinearGradient(0, curbY + 4, 0, viewH);
    streetGrad.addColorStop(0, '#1c1f2b');
    streetGrad.addColorStop(0.2, '#171924');
    streetGrad.addColorStop(0.65, '#12141d');
    streetGrad.addColorStop(1, '#0e0f15');
    ctx.fillStyle = streetGrad;
    ctx.fillRect(0, curbY + 4, this.width, viewH - (curbY + 4));

    // Perspective asphalt texture / paving guide lines widening toward foreground
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
    ctx.lineWidth = 1.5;
    const depthLines = [350, 385, 425, 470, 520, 575, 635, 700, 770, 850];
    for (const gy of depthLines) {
      if (gy >= viewH) break;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(this.width, gy);
      ctx.stroke();
    }

    // Yellow Double Center Line (Y = 440 and 446)
    ctx.fillStyle = '#eab308';
    for (let lx = -(cameraX % 90); lx < this.width + 90; lx += 90) {
      ctx.fillRect(lx, 440, 54, 3);
      ctx.fillRect(lx, 446, 54, 3);
    }

    // Broken White Lane Markings (Y = 520)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    for (let wx = 45 - (cameraX % 110); wx < this.width + 110; wx += 110) {
      ctx.fillRect(wx, 520, 60, 3);
    }

    // Cast-iron Manhole Covers on the street every 480px
    for (let mx = 240 - (cameraX % 480); mx < this.width + 480; mx += 480) {
      ctx.save();
      ctx.fillStyle = '#151922';
      ctx.beginPath();
      ctx.ellipse(mx + 20, 480, 22, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2d3748';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Neon Puddle Reflections across the street
    const puddles = [
      { x: 340, y: 370, w: 90, h: 20, color: 'rgba(0, 240, 255, 0.22)' },
      { x: 880, y: 480, w: 120, h: 24, color: 'rgba(244, 63, 94, 0.22)' },
      { x: 1450, y: 390, w: 110, h: 22, color: 'rgba(56, 248, 212, 0.22)' },
      { x: 2100, y: 460, w: 130, h: 26, color: 'rgba(245, 158, 11, 0.22)' },
      { x: 2750, y: 380, w: 100, h: 20, color: 'rgba(168, 85, 247, 0.22)' },
    ];

    for (const p of puddles) {
      const px = p.x - cameraX;
      if (px < -150 || px > this.width + 150) continue;
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(px + p.w / 2, p.y + p.h / 2, p.w / 2, p.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Conical Sodium Vapor Streetlights illuminating the 2.5D pavement
    const streetLights = [
      { x: 420, y: 190 },
      { x: 1020, y: 190 },
      { x: 1680, y: 190 },
      { x: 2320, y: 190 },
      { x: 2980, y: 190 },
    ];

    for (const sl of streetLights) {
      const sx = sl.x - cameraX;
      if (sx < -200 || sx > this.width + 200) continue;

      ctx.save();
      // Lamp pole on sidewalk
      ctx.fillStyle = '#334155';
      ctx.fillRect(sx, sl.y, 8, curbY - sl.y);

      // Overhanging curved lamp arm
      ctx.beginPath();
      ctx.moveTo(sx + 4, sl.y);
      ctx.lineTo(sx - 24, sl.y - 20);
      ctx.lineTo(sx - 34, sl.y - 12);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#334155';
      ctx.stroke();

      // Glowing yellow lamp head
      ctx.fillStyle = '#fde047';
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(sx - 30, sl.y - 10, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Ambient cone light pool casting across the street
      const coneGrad = ctx.createRadialGradient(
        sx - 30,
        430,
        10,
        sx - 30,
        430,
        150
      );
      coneGrad.addColorStop(0, 'rgba(253, 224, 71, 0.16)');
      coneGrad.addColorStop(0.65, 'rgba(253, 224, 71, 0.04)');
      coneGrad.addColorStop(1, 'transparent');

      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.ellipse(sx - 30, 430, 150, 55, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  /**
   * Render Large, Highly-Readable Stage Billboards & Distinct Architectural Motifs for Each Component
   */
  renderLandmarks(landmarks: WorldLandmark[], cameraX: number, playerX: number, playerY: number) {
    const ctx = this.ctx;

    for (const lm of landmarks) {
      const sx = lm.x - cameraX;
      if (sx < -340 || sx > this.width + 340) continue;

      const isNearby =
        Math.abs(playerX - (lm.x + lm.w / 2)) < lm.w * 0.75 &&
        playerY >= 300 &&
        playerY <= 650;

      const buildingBottomY = 320;

      ctx.save();

      if (lm.type === 'education') {
        // === 1. CLASSICAL COLLEGIATE CAMPUS (UNSW & TAFE) ===
        // Classical stone facade sitting on sidewalk
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(sx, lm.y + 30, lm.w, buildingBottomY - (lm.y + 30));

        // Triangular Classical Pediment Roof
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.moveTo(sx - 10, lm.y + 30);
        ctx.lineTo(sx + lm.w / 2, lm.y - 12);
        ctx.lineTo(sx + lm.w + 10, lm.y + 30);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Collegiate Crest / Seal inside pediment
        ctx.font = '16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🎓', sx + lm.w / 2, lm.y + 18);

        // 3 Classical Greek/Roman Fluted Pillars
        const colW = 14;
        const colH = buildingBottomY - (lm.y + 30);
        const colPositions = [sx + 10, sx + lm.w / 2 - colW / 2, sx + lm.w - 10 - colW];
        for (const colX of colPositions) {
          // Column capital
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(colX - 3, lm.y + 30, colW + 6, 6);
          // Column body
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(colX, lm.y + 36, colW, colH - 42);
          // Column fluting
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(colX + 4, lm.y + 36, 2, colH - 42);
          ctx.fillRect(colX + 8, lm.y + 36, 2, colH - 42);
          // Column base
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(colX - 3, buildingBottomY - 6, colW + 6, 6);
        }

        // Arched Library Doorway with warm amber glow
        const archW = 46;
        const archH = 68;
        const archX = sx + lm.w / 2 - archW / 2;
        const archY = buildingBottomY - archH;
        ctx.fillStyle = '#78350f';
        ctx.fillRect(archX, archY + 16, archW, archH - 16);
        ctx.beginPath();
        ctx.arc(sx + lm.w / 2, archY + 16, archW / 2, Math.PI, 0);
        ctx.fill();

        // Warm interior library glow
        ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
        ctx.beginPath();
        ctx.arc(sx + lm.w / 2, archY + 18, archW / 2 - 4, Math.PI, 0);
        ctx.lineTo(archX + archW - 4, buildingBottomY - 2);
        ctx.lineTo(archX + 4, buildingBottomY - 2);
        ctx.closePath();
        ctx.fill();

      } else if (lm.type === 'skills') {
        // === 2. CYBERPUNK NEON RETRO ARCADE CABINET BUILDING ===
        // Deep purple cabinet body sitting on sidewalk
        ctx.fillStyle = '#1e1138';
        ctx.fillRect(sx, lm.y + 30, lm.w, buildingBottomY - (lm.y + 30));
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(sx, lm.y + 30, lm.w, buildingBottomY - (lm.y + 30));

        // Giant CRT Arcade Monitor screen
        const screenW = lm.w - 24;
        const screenH = 90;
        const screenX = sx + 12;
        const screenY = lm.y + 44;
        ctx.fillStyle = '#05030a';
        ctx.fillRect(screenX, screenY, screenW, screenH);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(screenX, screenY, screenW, screenH);

        // Animated matrix rain / green phosphor scanlines on CRT
        const scanOffset = (Date.now() * 0.04) % 12;
        ctx.fillStyle = '#22c55e';
        ctx.font = '8px monospace';
        ctx.textAlign = 'left';
        for (let row = 0; row < 5; row++) {
          const charRow = ['AI_AGENT::RUN', 'SQL_OPT>>99.4%', 'VBA_AUTO_CLOSE', 'LOOKER_DASH_LIVE', 'GOV_COMPLIANCE'][row];
          ctx.fillText(charRow, screenX + 6, screenY + 18 + row * 15 + (scanOffset * 0.3));
        }

        // Arcade Control Deck
        const deckY = screenY + screenH + 10;
        ctx.fillStyle = '#2e1065';
        ctx.fillRect(sx + 8, deckY, lm.w - 16, 36);
        ctx.strokeStyle = '#ec4899';
        ctx.strokeRect(sx + 8, deckY, lm.w - 16, 36);

        // Glowing Joysticks & Action Buttons
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(sx + 28, deckY + 16, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(sx + lm.w - 38, deckY + 12, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.arc(sx + lm.w - 24, deckY + 12, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(sx + lm.w - 31, deckY + 24, 5, 0, Math.PI * 2);
        ctx.fill();

        // 25¢ Glowing Coin Slots
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(sx + lm.w / 2 - 20, deckY + 44, 40, buildingBottomY - (deckY + 44));
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(sx + lm.w / 2 - 12, deckY + 52, 6, 18);
        ctx.fillRect(sx + lm.w / 2 + 6, deckY + 52, 6, 18);

      } else if (lm.type === 'hobbies') {
        // === 3. SCENIC NATURE & EXPEDITION PARK PAVILION ===
        // Natural cedar timber pavilion base sitting on sidewalk
        ctx.fillStyle = '#14532d';
        ctx.fillRect(sx + 15, lm.y + 40, lm.w - 30, buildingBottomY - (lm.y + 40));

        // Lush Pine & Eucalyptus Foliage Canopy above
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(sx + 20, lm.y + 20, 36, 0, Math.PI * 2);
        ctx.arc(sx + lm.w / 2, lm.y - 4, 46, 0, Math.PI * 2);
        ctx.arc(sx + lm.w - 20, lm.y + 20, 36, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(sx + 30, lm.y + 14, 24, 0, Math.PI * 2);
        ctx.arc(sx + lm.w / 2, lm.y - 12, 32, 0, Math.PI * 2);
        ctx.arc(sx + lm.w - 30, lm.y + 14, 24, 0, Math.PI * 2);
        ctx.fill();

        // Timber Pergola Beams & Trail Marker
        ctx.fillStyle = '#78350f';
        ctx.fillRect(sx + 10, lm.y + 50, 8, buildingBottomY - (lm.y + 50));
        ctx.fillRect(sx + lm.w - 18, lm.y + 50, 8, buildingBottomY - (lm.y + 50));
        ctx.fillRect(sx + 6, lm.y + 56, lm.w - 12, 10);

        // Wooden Trail Signpost
        ctx.fillStyle = '#92400e';
        ctx.fillRect(sx + lm.w / 2 - 6, buildingBottomY - 40, 12, 40);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(sx + lm.w / 2 - 42, buildingBottomY - 32, 84, 24);
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx + lm.w / 2 - 42, buildingBottomY - 32, 84, 24);
        ctx.font = '800 9px monospace';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText('🥾 BLUE MTNS', sx + lm.w / 2, buildingBottomY - 21);
        ctx.fillText('📸 CHESS & CODE', sx + lm.w / 2, buildingBottomY - 11);

      } else if (lm.type === 'project') {
        // === 4. HIGH-TECH SIGNATURE PROJECTS LAB & HANGAR ===
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(sx, lm.y + 40, lm.w, buildingBottomY - (lm.y + 40));
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(sx, lm.y + 40, lm.w, buildingBottomY - (lm.y + 40));

        // High-tech glass bay with laser server racks
        const bayW = lm.w - 24;
        const bayH = 80;
        const bayX = sx + 12;
        const bayY = lm.y + 54;
        ctx.fillStyle = '#020617';
        ctx.fillRect(bayX, bayY, bayW, bayH);
        ctx.strokeStyle = '#00f0ff';
        ctx.strokeRect(bayX, bayY, bayW, bayH);

        // Glowing server LEDs & Rocket Motif
        ctx.font = '28px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🚀', sx + lm.w / 2, bayY + 50);

        // Heavy reinforced blast doors
        const doorW = 54;
        const doorH = 68;
        const doorX = sx + lm.w / 2 - doorW / 2;
        const doorY = buildingBottomY - doorH;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(doorX, doorY, doorW, doorH);
        ctx.strokeStyle = '#38bdf8';
        ctx.strokeRect(doorX, doorY, doorW, doorH);

        for (let dy = doorY + 8; dy < buildingBottomY; dy += 10) {
          ctx.fillStyle = '#0ea5e9';
          ctx.fillRect(doorX + 4, dy, doorW - 8, 3);
        }

      } else {
        // === 5. INDUSTRIAL RETRO MARTIAL ARTS DOJO / BRICK WAREHOUSE (CAREER ROLES) ===
        ctx.fillStyle = '#14141d';
        ctx.fillRect(sx, lm.y + 40, lm.w, buildingBottomY - (lm.y + 40));

        // Heavy Steel Gate / Dojo Roller Door sitting on sidewalk
        const doorW = 54;
        const doorH = 70;
        const doorX = sx + lm.w / 2 - doorW / 2;
        const doorY = buildingBottomY - doorH;

        if (lm.id === 'mark-cerno') {
          // Open Time Machine Doorway into 2013 Cerno Office!
          const glowGrad = ctx.createLinearGradient(doorX, doorY, doorX, buildingBottomY);
          glowGrad.addColorStop(0, '#064e3b');
          glowGrad.addColorStop(0.5, '#10b981');
          glowGrad.addColorStop(1, '#34d399');
          ctx.fillStyle = glowGrad;
          ctx.fillRect(doorX, doorY, doorW, doorH);

          // Office desk & CRT monitor silhouette inside doorway
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(doorX + 8, buildingBottomY - 22, doorW - 16, 22); // desk
          ctx.fillRect(doorX + 16, buildingBottomY - 38, 22, 16); // CRT monitor
          ctx.fillStyle = '#38bdf8'; // glowing Navision screen
          ctx.fillRect(doorX + 18, buildingBottomY - 36, 18, 12);

          // Glowing door frame
          ctx.strokeStyle = isNearby ? '#34d399' : '#10b981';
          ctx.lineWidth = isNearby ? 3.5 : 2;
          ctx.strokeRect(doorX, doorY, doorW, doorH);
        } else if (lm.id === 'mark-rashays') {
          // Open Time Machine Doorway into RASHAYS Dining HQ & Kitchen!
          const glowGrad = ctx.createLinearGradient(doorX, doorY, doorX, buildingBottomY);
          glowGrad.addColorStop(0, '#78350f');
          glowGrad.addColorStop(0.5, '#f59e0b');
          glowGrad.addColorStop(1, '#fef08a');
          ctx.fillStyle = glowGrad;
          ctx.fillRect(doorX, doorY, doorW, doorH);

          // Chef hat & restaurant counter silhouette inside doorway
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(doorX + 6, buildingBottomY - 24, doorW - 12, 24); // counter
          ctx.beginPath();
          ctx.arc(doorX + doorW / 2, buildingBottomY - 36, 12, 0, Math.PI * 2); // Chef silhouette
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.font = '14px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('👨‍🍳', doorX + doorW / 2, buildingBottomY - 26);

          // Glowing door frame
          ctx.strokeStyle = isNearby ? '#fbbf24' : '#f59e0b';
          ctx.lineWidth = isNearby ? 3.5 : 2;
          ctx.strokeRect(doorX, doorY, doorW, doorH);
        } else {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(doorX, doorY, doorW, doorH);
          ctx.strokeStyle = isNearby ? '#00f0ff' : lm.color;
          ctx.lineWidth = isNearby ? 3 : 2;
          ctx.strokeRect(doorX, doorY, doorW, doorH);

          // Door industrial slats & hazard caution stripes
          for (let dy = doorY + 8; dy < buildingBottomY; dy += 12) {
            ctx.fillStyle = (Math.floor(dy / 12) % 2 === 0) ? '#f59e0b' : '#1e293b';
            ctx.fillRect(doorX + 2, dy, doorW - 4, 6);
          }
        }
      }

      // === HIGH-VISIBILITY ILLUMINATED BILLBOARD / MARQUEE ===
      const boardW = Math.max(190, lm.w + 20);
      const boardH = 48;
      const boardX = sx + lm.w / 2 - boardW / 2;
      const boardY = lm.y - 12;

      // Dark glass marquee backing
      ctx.fillStyle = 'rgba(5, 8, 18, 0.96)';
      ctx.fillRect(boardX, boardY, boardW, boardH);

      // Glowing border
      ctx.strokeStyle = isNearby ? '#00f0ff' : lm.color;
      ctx.lineWidth = isNearby ? 2.5 : 1.5;
      if (isNearby) {
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 14;
      }
      ctx.strokeRect(boardX, boardY, boardW, boardH);

      // Line 1: Icon + Title
      ctx.font = '900 12px "Courier New", monospace';
      ctx.fillStyle = isNearby ? '#ffffff' : lm.color;
      ctx.textAlign = 'center';
      ctx.fillText(`${lm.iconSymbol} ${lm.title.toUpperCase()}`, sx + lm.w / 2, boardY + 20);

      // Line 2: Sub-badge
      ctx.font = '700 9px sans-serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(lm.tooltip.toUpperCase(), sx + lm.w / 2, boardY + 36);
      ctx.shadowBlur = 0;

      // Proximity interaction halo on the street
      if (isNearby) {
        const pulse = 1 + Math.sin(Date.now() * 0.009) * 0.12;
        let inspectionText = 'INSPECTING WORKPLACE';
        let badgeColor = '#00f0ff';
        let badgeTextColor = '#05070e';
        let badgeW = 140;

        if (lm.id === 'mark-cerno') {
          inspectionText = '⏳ [E] ENTER 2013 CERNO DESK';
          badgeColor = '#10b981';
          badgeTextColor = '#ffffff';
          badgeW = 180;
        } else if (lm.id === 'mark-rashays') {
          inspectionText = '⏳ [E] ENTER RASHAYS HQ';
          badgeColor = '#f59e0b';
          badgeTextColor = '#05070e';
          badgeW = 180;
        } else if (lm.type === 'education') {
          inspectionText = '🎓 VIEWING EDUCATION';
        } else if (lm.type === 'skills') {
          inspectionText = '⚡ EXPLORING SKILLS';
        } else if (lm.type === 'hobbies') {
          inspectionText = '🎯 EXPLORING HOBBIES';
        } else if (lm.type === 'project') {
          inspectionText = '🚀 VIEWING PROJECTS';
        }

        ctx.fillStyle = badgeColor;
        ctx.fillRect(sx + lm.w / 2 - badgeW / 2, buildingBottomY - 95, badgeW, 20);
        ctx.font = '900 10px sans-serif';
        ctx.fillStyle = badgeTextColor;
        ctx.fillText(inspectionText, sx + lm.w / 2, buildingBottomY - 81);

        ctx.strokeStyle = badgeColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(sx + lm.w / 2, buildingBottomY + 35, 36 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  /**
   * Render Interactive Climbable Ladders connecting multi-tier platforms
   */
  renderLadders(ladders: Ladder[], cameraX: number, playerX: number, playerY: number) {
    const ctx = this.ctx;

    for (const lad of ladders) {
      const sx = lad.x - cameraX;
      if (sx < -60 || sx > this.width + 60) continue;

      ctx.save();

      // Vertical side rails (high-tech brushed steel with safety yellow accents)
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx, lad.y, 4, lad.h);
      ctx.fillRect(sx + lad.w - 4, lad.y, 4, lad.h);

      ctx.fillStyle = '#eab308';
      ctx.fillRect(sx + 1, lad.y, 2, lad.h);
      ctx.fillRect(sx + lad.w - 3, lad.y, 2, lad.h);

      // Horizontal rungs every 14px
      const rungSpacing = 14;
      for (let ry = lad.y + 6; ry < lad.y + lad.h; ry += rungSpacing) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(sx + 2, ry - 1, lad.w - 4, 4);

        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(sx + 3, ry, lad.w - 6, 2);

        // Anti-slip grip teeth
        ctx.fillStyle = '#fde047';
        ctx.fillRect(sx + 6, ry, lad.w - 12, 1.5);
      }

      // Top mounting brackets & safety handles
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sx + 2, lad.y, 6, Math.PI, Math.PI * 1.5);
      ctx.arc(sx + lad.w - 2, lad.y, 6, Math.PI * 1.5, Math.PI * 2);
      ctx.stroke();

      // Proximity Prompt: show "[▲ CLIMB]" if player is near
      const isNear =
        playerX + 28 > lad.x - 22 &&
        playerX < lad.x + lad.w + 22 &&
        playerY + 46 >= lad.y - 10 &&
        playerY <= lad.y + lad.h + 20;

      if (isNear) {
        const pulse = 1 + Math.sin(Date.now() * 0.008) * 0.15;
        ctx.save();
        ctx.translate(sx + lad.w / 2, lad.y - 16);
        ctx.scale(pulse, pulse);

        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(-36, -10, 72, 20);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-36, -10, 72, 20);

        ctx.font = '900 9.5px "Courier New", monospace';
        ctx.fillStyle = '#05070e';
        ctx.textAlign = 'center';
        ctx.fillText('▲ CLIMB [W]', 0, 4);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  /**
   * Render Multi-Tier Solid Jumpable Platforms (Containers, Catwalks, Rooftops)
   */
  renderPlatforms(platforms: Platform[], cameraX: number) {
    const ctx = this.ctx;

    for (const plat of platforms) {
      if (plat.type === 'ground') continue; // Ground drawn by street renderer
      const sx = plat.x - cameraX;
      if (sx < -plat.w - 50 || sx > this.width + 50) continue;

      ctx.save();

      if (plat.type === 'container') {
        // High-Tech Industrial Shipping Container (e.g. at Y = 480 to 540)
        const grad = ctx.createLinearGradient(sx, plat.y, sx, plat.y + plat.h);
        grad.addColorStop(0, '#1e293b');
        grad.addColorStop(0.5, '#0f172a');
        grad.addColorStop(1, '#090d16');
        ctx.fillStyle = grad;
        ctx.fillRect(sx, plat.y, plat.w, plat.h);

        // Border & reinforced corners
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, plat.y, plat.w, plat.h);

        // Vertical corrugation slats
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.lineWidth = 1.5;
        for (let cx = sx + 12; cx < sx + plat.w - 6; cx += 16) {
          ctx.beginPath();
          ctx.moveTo(cx, plat.y + 4);
          ctx.lineTo(cx, plat.y + plat.h - 4);
          ctx.stroke();
        }

        // Top walking surface with safety chevron stripes
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(sx, plat.y, plat.w, 4);

        // Warning & Tech ID text
        ctx.font = '900 8.5px "Courier New", monospace';
        ctx.fillStyle = '#38bdf8';
        ctx.textAlign = 'center';
        ctx.fillText('⚡ HIGH DENSITY DATA POD', sx + plat.w / 2, plat.y + plat.h / 2 + 3);
      } else if (plat.type === 'catwalk') {
        // Steel Fire Escape / Industrial Walkway Catwalk (e.g. at Y = 360 to 400)
        ctx.fillStyle = '#334155';
        ctx.fillRect(sx, plat.y, plat.w, plat.h);

        // Grated mesh surface
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1;
        for (let gx = sx; gx <= sx + plat.w; gx += 8) {
          ctx.beginPath();
          ctx.moveTo(gx, plat.y);
          ctx.lineTo(gx, plat.y + plat.h);
          ctx.stroke();
        }

        // Safety yellow front lip
        ctx.fillStyle = '#eab308';
        ctx.fillRect(sx, plat.y, plat.w, 3);

        // Safety Railing
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, plat.y - 22);
        ctx.lineTo(sx + plat.w, plat.y - 22);
        ctx.moveTo(sx, plat.y - 11);
        ctx.lineTo(sx + plat.w, plat.y - 11);
        ctx.stroke();

        for (let rx = sx; rx <= sx + plat.w; rx += 32) {
          ctx.beginPath();
          ctx.moveTo(rx, plat.y - 24);
          ctx.lineTo(rx, plat.y);
          ctx.stroke();
        }
      } else if (plat.type === 'rooftop') {
        // Skyscraper Rooftop / Server Vault Top (e.g. at Y = 220 to 250)
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(sx, plat.y, plat.w, plat.h);

        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, plat.y, plat.w, plat.h);

        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(sx, plat.y, plat.w, 4);

        // Flashing rooftop red safety beacon
        const beaconPulse = Math.sin(Date.now() * 0.006) > 0 ? '#ef4444' : '#7f1d1d';
        ctx.fillStyle = beaconPulse;
        ctx.fillRect(sx + 10, plat.y - 12, 6, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + 12, plat.y - 10, 2, 3);
        ctx.strokeStyle = '#334155';
        ctx.strokeRect(sx + 10, plat.y - 4, 6, 4);

        // Server ventilation grill
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(sx + plat.w - 50, plat.y + 4, 40, plat.h - 8);
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx + plat.w - 50, plat.y + 4, 40, plat.h - 8);
      } else if (plat.type === 'crate') {
        // High-Tech Solid Crate
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(sx, plat.y, plat.w, plat.h);
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, plat.y, plat.w, plat.h);

        ctx.fillStyle = '#eab308';
        ctx.fillRect(sx, plat.y, plat.w, 3);
      }

      ctx.restore();
    }
  }

  /**
   * Render Comic Multi-Hit Action Combo Counter
   */
  renderComboHUD(comboHits: number, animTime: number) {
    if (comboHits < 2) return;

    const ctx = this.ctx;
    ctx.save();

    const isMobile = this.width < 720;
    const comboX = isMobile ? this.width * 0.5 : this.width * 0.35;
    const comboY = isMobile ? 120 : 135;

    const pulse = 1.0 + Math.sin(animTime * 14) * 0.12;
    ctx.translate(comboX, comboY);
    ctx.scale(pulse, pulse);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = comboHits >= 5 ? '#f43f5e' : comboHits >= 3 ? '#fbbf24' : '#38bdf8';
    ctx.lineWidth = 2.5;

    ctx.beginPath();
    ctx.roundRect(-75, -20, 150, 40, 10);
    ctx.fill();
    ctx.stroke();

    ctx.font = '900 20px "Impact", "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = comboHits >= 5 ? '#f43f5e' : comboHits >= 3 ? '#fde047' : '#00f0ff';
    ctx.fillText(`⚡ ${comboHits} HITS! ⚡`, 0, 4);

    ctx.font = '900 10px "Courier New", monospace';
    ctx.fillStyle = '#ffffff';
    let label = 'COMBO!';
    if (comboHits >= 6) label = '★ UNSTOPPABLE! ★';
    else if (comboHits >= 4) label = '★ MEGA COMBO! ★';
    else if (comboHits >= 3) label = 'RISING DRAGON!';
    ctx.fillText(label, 0, 16);

    ctx.restore();
  }

  /**
   * Render Smashable Cargo Crates & Oil Drums
   */
  renderSmashables(props: SmashableProp[], cameraX: number) {
    const ctx = this.ctx;

    for (const p of props) {
      if (p.isDestroyed) continue;
      const sx = p.x - cameraX;
      if (sx < -100 || sx > this.width + 100) continue;

      ctx.save();
      // Drop Shadow on pavement
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.ellipse(sx + p.w / 2, p.y + p.h - 4, p.w * 0.55, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      if (p.type === 'crate') {
        // Wooden Cargo Crate
        ctx.fillStyle = '#78350f';
        ctx.fillRect(sx, p.y, p.w, p.h);

        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 3;
        ctx.strokeRect(sx, p.y, p.w, p.h);

        ctx.beginPath();
        ctx.moveTo(sx + 3, p.y + 3);
        ctx.lineTo(sx + p.w - 3, p.y + p.h - 3);
        ctx.moveTo(sx + p.w - 3, p.y + 3);
        ctx.lineTo(sx + 3, p.y + p.h - 3);
        ctx.stroke();

        ctx.font = '900 8.5px sans-serif';
        ctx.fillStyle = '#fef3c7';
        ctx.textAlign = 'center';
        ctx.fillText(p.label, sx + p.w / 2, p.y + p.h / 2 + 3);
      } else {
        // Industrial Steel Oil Drum
        const drumGrad = ctx.createLinearGradient(sx, p.y, sx + p.w, p.y);
        drumGrad.addColorStop(0, '#7f1d1d');
        drumGrad.addColorStop(0.5, '#ef4444');
        drumGrad.addColorStop(1, '#991b1b');

        ctx.fillStyle = drumGrad;
        ctx.fillRect(sx, p.y, p.w, p.h);
        ctx.strokeStyle = '#450a0a';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, p.y, p.w, p.h);

        ctx.fillStyle = '#fee2e2';
        ctx.fillRect(sx + 2, p.y + p.h * 0.33, p.w - 4, 3);
        ctx.fillRect(sx + 2, p.y + p.h * 0.66, p.w - 4, 3);

        ctx.font = '900 9px sans-serif';
        ctx.fillStyle = '#fbbf24';
        ctx.textAlign = 'center';
        ctx.fillText('⚠ ' + p.label, sx + p.w / 2, p.y + p.h / 2 + 3);
      }

      ctx.font = '700 8px sans-serif';
      ctx.fillStyle = '#38bdf8';
      ctx.textAlign = 'center';
      ctx.fillText('[PUNCH / KICK]', sx + p.w / 2, p.y - 6);

      ctx.restore();
    }
  }

  /**
   * Render Double Dragon Street Villains & Bosses
   */
  renderVillain(v: VillainEnemy, cameraX: number) {
    if (v.state === 'ko' && v.koTimer > 1.2) return; // Disappear after KO fade

    const ctx = this.ctx;
    const sx = v.x - cameraX;

    ctx.save();
    ctx.translate(sx, v.y);
    if (v.facingLeft) {
      ctx.scale(-1, 1);
    }

    // Shadow on street
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.ellipse(0, 2, v.type === 'boss' ? 26 : 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const isHit = v.state === 'hit';
    const isAttacking = v.state === 'attack';
    const isKO = v.state === 'ko';

    if (v.type === 'boss') {
      // === GIANT ABOBO STYLE HEAVYWEIGHT BRUISER BOSS ===
      ctx.scale(1.7, 1.7);

      if (isKO) {
        // Knocked down flat pose
        ctx.rotate((v.facingLeft ? -45 : 45) * Math.PI / 180);
      }

      // Massive Legs & Boots
      ctx.fillStyle = isHit ? '#ffffff' : '#7f1d1d'; // Crimson trunks
      ctx.fillRect(-12, -18, 24, 10);
      ctx.fillStyle = '#0f172a'; // Combat boots
      ctx.fillRect(-10, -8, 8, 8);
      ctx.fillRect(2, -8, 8, 8);

      // Huge Muscular Torso & Arms
      ctx.fillStyle = isHit ? '#ffffff' : '#f97316'; // Tan muscular skin
      ctx.fillRect(-14, -38, 28, 20); // Chest & Abs
      // Huge Pecs lines
      ctx.fillStyle = '#c2410c';
      ctx.fillRect(-12, -34, 11, 2);
      ctx.fillRect(1, -34, 11, 2);

      // Giant Arms & Spiked Armbands
      ctx.fillStyle = isHit ? '#ffffff' : '#f97316';
      if (isAttacking) {
        // Double Hammer Fist smash!
        ctx.fillRect(10, -42, 18, 14);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(14, -36, 4, 6);
      } else {
        ctx.fillRect(-18, -36, 8, 18);
        ctx.fillRect(10, -36, 8, 18);
        ctx.fillStyle = '#0f172a'; // Spiked wristbands
        ctx.fillRect(-18, -26, 8, 4);
        ctx.fillRect(10, -26, 8, 4);
      }

      // Bald Bruiser Head & Mean Scowl
      ctx.fillStyle = isHit ? '#ffffff' : '#f97316';
      ctx.beginPath();
      ctx.arc(0, -46, 9, 0, Math.PI * 2);
      ctx.fill();

      // Menacing Eyes & Thick Brow
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-6, -49, 12, 3); // Heavy brow
      ctx.fillRect(1, -47, 3, 2); // Eye
    } else {
      // === STREET THUG (WILLIAMS / ROPER STYLE) ===
      ctx.scale(1.5, 1.5);

      if (isKO) {
        ctx.rotate((v.facingLeft ? -50 : 50) * Math.PI / 180);
      }

      // Legs & Boots
      ctx.fillStyle = isHit ? '#ffffff' : '#15803d'; // Green street punk trousers
      ctx.fillRect(-7, -16, 6, 16);
      ctx.fillRect(1, -16, 6, 16);
      ctx.fillStyle = '#0f172a'; // Boots
      ctx.fillRect(-7, -2, 8, 5);
      ctx.fillRect(1, -2, 8, 5);

      // Torso & Leather Punk Vest
      ctx.fillStyle = isHit ? '#ffffff' : '#18181b'; // Black biker leather vest
      ctx.fillRect(-9, -32, 18, 16);
      ctx.fillStyle = isHit ? '#ffffff' : '#fed7aa'; // Exposed chest
      ctx.fillRect(-4, -32, 8, 8);

      // Arms & Spiked Wristbands
      ctx.fillStyle = isHit ? '#ffffff' : '#fed7aa';
      if (isAttacking) {
        // Forward jab / lead hook!
        ctx.fillRect(4, -30, 18, 6);
        ctx.fillStyle = '#0f172a'; // Spiked wristband
        ctx.fillRect(14, -31, 4, 8);
      } else {
        ctx.fillRect(-12, -30, 5, 14);
        ctx.fillRect(7, -30, 5, 14);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-12, -22, 5, 3);
        ctx.fillRect(7, -22, 5, 3);
      }

      // Head & Punk Mohawk Hair
      ctx.fillStyle = isHit ? '#ffffff' : '#fed7aa';
      ctx.beginPath();
      ctx.arc(0, -38, 7.5, 0, Math.PI * 2);
      ctx.fill();

      // Bright Pink / Purple Punk Mohawk
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(0, -42, 7, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.fillRect(-3, -46, 6, 6); // Mohawk spikes

      // Sneering eye
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2, -39, 2.5, 2);
    }

    ctx.restore();

    // Health Bar above Villain Head
    if (!isKO) {
      ctx.save();
      const hbW = v.type === 'boss' ? 70 : 44;
      const hbX = sx - hbW / 2;
      const hbY = v.y - (v.type === 'boss' ? 95 : 75);

      // Background
      ctx.fillStyle = '#000000';
      ctx.fillRect(hbX, hbY, hbW, 6);

      // Health fill
      const hpRatio = Math.max(0, v.hp / v.maxHp);
      ctx.fillStyle = v.type === 'boss' ? '#ef4444' : '#eab308';
      ctx.fillRect(hbX, hbY, hbW * hpRatio, 6);

      // Border
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(hbX, hbY, hbW, 6);

      // Villain Name Tag
      ctx.font = '900 8.5px "Courier New", monospace';
      ctx.fillStyle = v.type === 'boss' ? '#f43f5e' : '#fbbf24';
      ctx.textAlign = 'center';
      ctx.fillText(v.name.toUpperCase(), sx, hbY - 3);

      ctx.restore();
    }
  }

  /**
   * Render Vivek in Double Dragon Arcade Martial Artist Style
   * With Iconic Red Headband, Royal Blue Vest, White Wrist Wraps, Fighting Stance & Combos
   */
  renderPlayerBrawler(
    x: number,
    y: number,
    jumpY: number,
    vx: number,
    vy: number,
    facingLeft: boolean,
    isGrounded: boolean,
    animTime: number,
    cameraX: number,
    attackState: {
      isAttacking: boolean;
      attackType: 'punch' | 'kick' | 'jumpKick' | 'jab' | 'cross' | 'uppercut' | 'roundhouse' | 'diveKick';
      progress: number;
    },
    isHurt: boolean = false,
    invincibleTimer: number = 0,
    isClimbing: boolean = false
  ) {
    const ctx = this.ctx;
    const sx = x - cameraX;
    const renderY = y + jumpY;

    ctx.save();
    ctx.translate(sx, renderY);
    ctx.scale(facingLeft ? -1.6 : 1.6, 1.6);

    // Invulnerability flashing
    if (invincibleTimer > 0 && Math.floor(animTime * 32) % 2 === 0) {
      ctx.globalAlpha = 0.35;
    }

    // 1. Perspective Shadow (when not climbing)
    if (!isClimbing) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      const shadowScale = Math.max(0.35, 1 - Math.abs(jumpY) / 180);
      ctx.ellipse(0, -jumpY + 2, 18 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Movement & Idle Bounce
    const isMoving = Math.abs(vx) > 5 || Math.abs(vy) > 5;
    const bounce = isGrounded && !isMoving && !isClimbing ? Math.sin(animTime * 8) * 2.5 : 0;
    const walkSwing = isMoving && !isClimbing ? Math.sin(animTime * 14) * 10 : 0;
    const torsoY = -34 + bounce;

    // === SPECIAL STATE: LADDER CLIMBING ===
    if (isClimbing) {
      const climbCycle = Math.sin(animTime * 14);

      // Back of Legs grasping rungs
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-8, -14 + climbCycle * 5, 6, 14);
      ctx.fillRect(2, -14 - climbCycle * 5, 6, 14);

      // Blue Martial Arts Vest (Back view)
      ctx.fillStyle = isHurt ? '#ef4444' : '#2563eb';
      ctx.fillRect(-11, torsoY, 22, 19);

      // Black belt around waist
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-12, torsoY + 15, 24, 5);

      // Arms reaching up to rungs with white wrist wraps
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(-12, torsoY - 8 - climbCycle * 6, 5, 14);
      ctx.fillRect(7, torsoY - 8 + climbCycle * 6, 5, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-12, torsoY - 11 - climbCycle * 6, 5, 4);
      ctx.fillRect(7, torsoY - 11 + climbCycle * 6, 5, 4);

      // Head (Back of dark styled hair)
      const headY = torsoY - 14;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, headY, 9, 0, Math.PI * 2);
      ctx.fill();

      // Red Headband knot tied at back with fluttering tails
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-8, headY - 2, 16, 4);
      const climbTail = Math.sin(animTime * 10) * 3;
      ctx.fillRect(-4, headY + 1, 4, 8 + climbTail);
      ctx.fillRect(1, headY + 1, 4, 9 - climbTail);

      ctx.restore();
      return;
    }

    // === LEGS & COMBAT BOOTS ===
    ctx.fillStyle = '#1e293b'; // Navy martial arts trousers

    if (!isGrounded) {
      if (attackState.isAttacking && attackState.attackType === 'diveKick') {
        // AERIAL 45° DIVE KICK!
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, -18, 28, 9);
        ctx.fillStyle = '#0f172a'; // Boot
        ctx.fillRect(26, -20, 13, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(37, -19, 3, 9);

        // Trailing leg
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-14, -10, 12, 8);
      } else if (attackState.isAttacking && attackState.attackType === 'jumpKick') {
        // FLYING JUMP KICK POSE!
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, -14, 26, 9);
        ctx.fillStyle = '#0f172a'; // Boot
        ctx.fillRect(24, -15, 12, 11);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(34, -14, 3, 9);

        // Trailing leg tucked in
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-14, -8, 12, 8);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-16, -2, 8, 8);
      } else {
        // Mid-air Jump legs (tucked brawler jump)
        ctx.fillRect(-8, -12, 7, 14);
        ctx.fillRect(3, -16, 7, 14);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-8, 2, 9, 6);
        ctx.fillRect(3, -2, 9, 6);
      }
    } else if (attackState.isAttacking && (attackState.attackType === 'roundhouse' || attackState.attackType === 'kick')) {
      // HIGH ROUNDHOUSE FINISHER KICK!
      ctx.fillRect(-8, -16, 7, 18);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-8, 2, 10, 6);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, -26, 26, 8);
      ctx.fillStyle = '#0f172a'; // Boot
      ctx.fillRect(24, -28, 12, 10);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(34, -27, 4, 8);
    } else {
      // Ground Idle / Walk
      ctx.save();
      ctx.translate(-5, -16);
      ctx.rotate((-walkSwing * Math.PI) / 180);
      ctx.fillRect(-4, 0, 7, 16);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-4, 14, 10, 6);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-2, 14, 2, 3);
      ctx.restore();

      ctx.save();
      ctx.translate(5, -16);
      ctx.rotate((walkSwing * Math.PI) / 180);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-3, 0, 7, 16);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-3, 14, 10, 6);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-1, 14, 2, 3);
      ctx.restore();
    }

    // === TORSO: ICONIC DOUBLE DRAGON ROYAL BLUE VEST ===
    ctx.fillStyle = isHurt
      ? Math.floor(animTime * 24) % 2 === 0
        ? '#ffffff'
        : '#ef4444'
      : '#2563eb'; // Royal Blue Double Dragon Billy Lee vest
    ctx.fillRect(-11, torsoY, 22, 19);

    // Deep V-neck opening exposing muscular chest
    ctx.fillStyle = '#fed7aa'; // Skin tone
    ctx.beginPath();
    ctx.moveTo(-5, torsoY);
    ctx.lineTo(0, torsoY + 12);
    ctx.lineTo(5, torsoY);
    ctx.closePath();
    ctx.fill();

    // Black Martial Arts Belt / Sash with Red Knot
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-12, torsoY + 15, 24, 5);
    ctx.fillStyle = '#ef4444'; // Red belt knot
    ctx.fillRect(-3, torsoY + 14, 6, 7);

    // === ARMS & MULTI-HIT COMBO STRIKES ===
    ctx.fillStyle = '#fed7aa'; // Muscular skin tone

    if (attackState.isAttacking) {
      if (attackState.attackType === 'jab' || attackState.attackType === 'punch') {
        // FAST STRAIGHT JAB (Combo 1)
        ctx.fillRect(-12, torsoY + 2, 7, 12);
        ctx.fillStyle = '#ffffff'; // White wrist wrap
        ctx.fillRect(-12, torsoY + 11, 7, 4);

        ctx.fillStyle = '#fed7aa';
        ctx.fillRect(0, torsoY + 3, 24, 7);
        ctx.fillStyle = '#ffffff'; // White wrist wrap
        ctx.fillRect(18, torsoY + 2, 5, 9);
        ctx.fillStyle = '#fed7aa'; // Fist
        ctx.fillRect(23, torsoY + 2, 7, 9);

        // Hit motion blur
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.fillRect(27, torsoY + 4, 10, 2);
      } else if (attackState.attackType === 'cross') {
        // HEAVY POWER CROSS (Combo 2)
        ctx.fillRect(-14, torsoY + 1, 8, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-14, torsoY + 11, 8, 4);

        ctx.fillStyle = '#fed7aa';
        ctx.fillRect(0, torsoY + 4, 26, 8);
        ctx.fillStyle = '#ffffff'; // White wrap
        ctx.fillRect(20, torsoY + 3, 6, 10);
        ctx.fillStyle = '#ef4444'; // Red power punch aura / glove
        ctx.fillRect(25, torsoY + 3, 8, 10);

        // Power spark
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(31, torsoY + 2, 10, 4);
      } else if (attackState.attackType === 'uppercut') {
        // RISING DRAGON UPPERCUT! (Combo 3 Finisher)
        ctx.fillRect(-12, torsoY + 6, 7, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-12, torsoY + 14, 7, 4);

        ctx.fillStyle = '#fed7aa';
        ctx.fillRect(4, torsoY - 14, 8, 22);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(4, torsoY - 18, 8, 5);
        ctx.fillStyle = '#fde047'; // Golden rising fist
        ctx.fillRect(3, torsoY - 24, 10, 10);

        // Golden rising arc trail
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(8, torsoY - 8, 16, Math.PI * 0.5, Math.PI * 1.5, true);
        ctx.stroke();
      } else if (attackState.attackType === 'diveKick') {
        ctx.fillRect(-14, torsoY - 4, 6, 14);
        ctx.fillRect(6, torsoY + 4, 6, 12);
      } else {
        ctx.fillRect(-14, torsoY - 4, 6, 14);
        ctx.fillRect(6, torsoY + 4, 6, 12);
      }
    } else {
      // Classic Double Dragon Guard Stance (Fists raised with white wraps, bobbing)
      // Rear guard arm
      ctx.fillRect(-14, torsoY + 2, 6, 12);
      ctx.fillStyle = '#ffffff'; // White wrist wrap
      ctx.fillRect(-14, torsoY + 11, 6, 4);
      ctx.fillStyle = '#fed7aa'; // Fist
      ctx.fillRect(-14, torsoY + 13, 6, 5);

      // Forward lead arm
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(7, torsoY - 2, 7, 12);
      ctx.fillStyle = '#ffffff'; // White wrist wrap
      ctx.fillRect(7, torsoY + 7, 7, 4);
      ctx.fillStyle = '#fed7aa'; // Fist
      ctx.fillRect(8, torsoY + 9, 7, 6);
    }

    // === HEAD, FACE & ICONIC RED HEADBAND ===
    const headY = torsoY - 14;

    // Muscular Neck
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(-3, torsoY - 3, 6, 5);

    // Head / Face
    ctx.beginPath();
    ctx.arc(0, headY, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Dark Spiky 80s Brawler Hair
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, headY - 3, 9, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
    ctx.fillRect(-9, headY - 5, 4, 6);
    ctx.fillRect(6, headY - 5, 3, 4);

    // Determined Martial Artist Eyes
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(2, headY - 1, 3, 2.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, headY - 1, 1, 1);

    // ICONIC BRIGHT RED DOUBLE DRAGON HEADBAND ACROSS FOREHEAD
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-9, headY - 4, 18, 4);

    // Headband knot & flowing ribbon tails fluttering behind in the wind
    const tailWave = Math.sin(animTime * 10) * 3;
    ctx.fillRect(-16, headY - 3 + tailWave, 8, 3.5);
    ctx.fillRect(-23, headY - 2 - tailWave, 8, 3);
    // Extra fluttering ribbon fold for depth
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-15, headY - 1.5 + tailWave, 5, 2);

    ctx.restore();
  }

  /**
   * Render Comic Hit Sparks & Debris Particles
   */
  renderVFX(cameraX: number) {
    const ctx = this.ctx;

    // Debris
    for (const p of this.particles) {
      const px = p.x - cameraX;
      ctx.fillStyle = p.color;
      ctx.fillRect(px, p.y, p.size, p.size);
    }

    // Comic Hit Texts ('POW!', 'BAM!', 'KO!')
    for (const h of this.hitEffects) {
      const hx = h.x - cameraX;
      ctx.save();
      ctx.translate(hx, h.y);
      ctx.scale(h.scale, h.scale);
      ctx.globalAlpha = h.alpha;

      ctx.font = '900 18px "Impact", "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000000';
      ctx.fillText(h.text, 2, 2);
      ctx.fillStyle = h.color;
      ctx.fillText(h.text, 0, 0);

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.strokeText(h.text, 0, 0);

      ctx.restore();
    }
  }

  /**
   * Render Dropped Items (Coffee Mugs for HP, Golden Data Discs for Score)
   */
  renderDroppedItems(items: DroppedItem[], cameraX: number) {
    const ctx = this.ctx;

    for (const item of items) {
      const sx = item.x - cameraX;
      if (sx < -40 || sx > this.width + 40) continue;

      const bobY = Math.sin(item.bobTimer * 6) * 3;
      const renderY = item.y + bobY;

      ctx.save();
      ctx.translate(sx, renderY);

      // Shadow on street
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 12, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      if (item.type === 'coffee') {
        // Steaming Ceramic Coffee Mug
        // Golden glowing aura
        ctx.fillStyle = 'rgba(234, 179, 8, 0.25)';
        ctx.beginPath();
        ctx.arc(0, -10, 16, 0, Math.PI * 2);
        ctx.fill();

        // White ceramic mug
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-7, -16, 14, 14);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-7, -16, 14, 14);

        // Handle
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(8, -9, 4, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();

        // Hot coffee inside top
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-5, -16, 10, 3);

        // Red medical cross / coffee badge
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-1.5, -12, 3, 7);
        ctx.fillRect(-3.5, -10, 7, 3);

        // Rising steam curls
        const steamShift = Math.sin(item.bobTimer * 8) * 2;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-3 + steamShift, -18);
        ctx.quadraticCurveTo(-1, -22, -3 - steamShift, -26);
        ctx.moveTo(3 - steamShift, -18);
        ctx.quadraticCurveTo(5, -22, 3 + steamShift, -26);
        ctx.stroke();

        // Floating label
        ctx.font = '900 8.5px "Courier New", monospace';
        ctx.fillStyle = '#fde047';
        ctx.textAlign = 'center';
        ctx.fillText('+3 HP COFFEE', 0, -28);
      } else {
        // Golden Data Disc (+50,000 Score)
        // Cyan glowing aura
        ctx.fillStyle = 'rgba(0, 240, 255, 0.25)';
        ctx.beginPath();
        ctx.arc(0, -10, 16, 0, Math.PI * 2);
        ctx.fill();

        // Golden rotating disc
        const spinW = Math.max(3, Math.abs(Math.cos(item.bobTimer * 4)) * 14);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.ellipse(0, -10, spinW, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Center hub
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(0, -10, spinW * 0.35, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Gleam spark
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-2, -12, 3, 3);

        // Floating label
        ctx.font = '900 8.5px "Courier New", monospace';
        ctx.fillStyle = '#38bdf8';
        ctx.textAlign = 'center';
        ctx.fillText('+50K DATA', 0, -26);
      }

      ctx.restore();
    }
  }

  /**
   * Render Special Move VFX (Whirlwind, Lightning, Hyper Beam)
   */
  renderSpecialMoveEffect(
    type: 'whirlwind' | 'lightning' | 'hyperbeam',
    x: number,
    y: number,
    facingLeft: boolean,
    progress: number,
    cameraX: number
  ) {
    const ctx = this.ctx;
    const sx = x - cameraX;

    ctx.save();

    if (type === 'whirlwind') {
      // VBA Whirlwind Kick: 360 Hurricane Spin
      ctx.translate(sx, y - 20);
      const radius = 65 * Math.sin(progress * Math.PI);
      const angle = progress * Math.PI * 8;

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, radius, angle, angle + Math.PI * 1.4);
      ctx.stroke();

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.7, -angle, -angle + Math.PI * 1.2);
      ctx.stroke();

      ctx.font = '900 13px "Impact", "Arial Black", sans-serif';
      ctx.fillStyle = '#38bdf8';
      ctx.textAlign = 'center';
      ctx.fillText('★ VBA WHIRLWIND KICK! ★', 0, -radius - 12);
    } else if (type === 'lightning') {
      // BigQuery Lightning Fist: Electric arcs & high voltage sparks
      ctx.translate(sx, y - 30);
      const dir = facingLeft ? -1 : 1;
      const reach = 140 * Math.sin(progress * Math.PI);

      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let i = 1; i <= 6; i++) {
        const segX = (reach / 6) * i * dir;
        const segY = (Math.random() - 0.5) * 40;
        ctx.lineTo(segX, segY);
      }
      ctx.stroke();

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = '900 13px "Impact", "Arial Black", sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'center';
      ctx.fillText('⚡ BIGQUERY LIGHTNING STRIKE! ⚡', (reach / 2) * dir, -30);
    } else if (type === 'hyperbeam') {
      // Agentic AI Hyper Beam: Gigantic full-screen horizontal energy beam!
      const dir = facingLeft ? -1 : 1;
      const startX = sx + (facingLeft ? -20 : 20);
      const beamY = y - 30;
      const beamW = dir === 1 ? this.width - startX + 100 : startX + 100;
      const beamH = 45 * Math.sin(progress * Math.PI);

      // Outer Glow
      const glowGrad = ctx.createLinearGradient(0, beamY - beamH, 0, beamY + beamH);
      glowGrad.addColorStop(0, 'rgba(236, 72, 153, 0)');
      glowGrad.addColorStop(0.5, 'rgba(0, 240, 255, 0.75)');
      glowGrad.addColorStop(1, 'rgba(236, 72, 153, 0)');
      ctx.fillStyle = glowGrad;

      if (dir === 1) {
        ctx.fillRect(startX, beamY - beamH, beamW, beamH * 2);
      } else {
        ctx.fillRect(0, beamY - beamH, startX, beamH * 2);
      }

      // Core Solid Laser
      ctx.fillStyle = '#ffffff';
      const coreH = beamH * 0.45;
      if (dir === 1) {
        ctx.fillRect(startX, beamY - coreH, beamW, coreH * 2);
      } else {
        ctx.fillRect(0, beamY - coreH, startX, coreH * 2);
      }

      // Huge Neon Banner
      ctx.font = '900 18px "Impact", "Arial Black", sans-serif';
      ctx.fillStyle = '#00f0ff';
      ctx.textAlign = 'center';
      ctx.fillText('⚡⚡ AGENTIC AI HYPER BEAM! ⚡⚡', this.width / 2, beamY - beamH - 12);
    }

    ctx.restore();
  }

  /**
   * Render Arcade "GO! ➔" Flashing Progression Indicator
   */
  renderArcadeGoArrow(animTime: number) {
    const ctx = this.ctx;
    const isMobile = this.width < 720;
    const arrowX = this.width - (isMobile ? 70 : 110);
    const arrowY = isMobile ? 115 : 125;
    const pulse = Math.sin(animTime * 10);
    const bounceX = Math.sin(animTime * 12) * 6;

    ctx.save();
    ctx.translate(arrowX + bounceX, arrowY);

    // Flashing glowing badge
    ctx.fillStyle = pulse > 0 ? '#eab308' : '#ef4444';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;

    ctx.beginPath();
    ctx.roundRect(-42, -16, 84, 32, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = '900 15px "Impact", "Arial Black", sans-serif';
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.fillText('GO! ➔', 0, 5);

    ctx.restore();
  }

  /**
   * Render Authentic Arcade Continue / Revive Countdown Screen
   */
  renderContinueOverlay(countdownSeconds: number) {
    const ctx = this.ctx;
    ctx.save();

    // Dark red arcade vignette overlay
    ctx.fillStyle = 'rgba(20, 3, 7, 0.88)';
    ctx.fillRect(0, 0, this.width, this.height);

    const countInt = Math.max(0, Math.ceil(countdownSeconds));

    ctx.textAlign = 'center';
    ctx.font = '900 38px "Impact", "Arial Black", sans-serif';
    ctx.fillStyle = '#ef4444';
    ctx.fillText('CONTINUE?', this.width / 2, this.height * 0.38);

    ctx.font = '900 84px "Impact", "Arial Black", sans-serif';
    ctx.fillStyle = countInt % 2 === 0 ? '#fde047' : '#ffffff';
    ctx.fillText(countInt.toString(), this.width / 2, this.height * 0.54);

    ctx.font = '900 15px "Courier New", monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('PRESS [SPACE] OR TAP TO INSERT COIN & REVIVE', this.width / 2, this.height * 0.66);

    ctx.font = '700 13px sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Career milestones & achievements are preserved!', this.width / 2, this.height * 0.72);

    ctx.restore();
  }

  /**
   * Render Epic Victory Screen upon defeating Stage 8 Monolith
   */
  renderVictoryScreen(score: number, timeBonus: number, totalKOs: number, animTime: number) {
    const ctx = this.ctx;
    ctx.save();

    // Semi-transparent celebratory backdrop
    ctx.fillStyle = 'rgba(10, 15, 30, 0.92)';
    ctx.fillRect(0, 0, this.width, this.height);

    // Confetti / Fireworks
    for (let i = 0; i < 40; i++) {
      const cx = (i * 47 + animTime * 120) % this.width;
      const cy = (i * 29 + Math.sin(animTime * 3 + i) * 60) % (this.height * 0.85);
      ctx.fillStyle = i % 3 === 0 ? '#fde047' : i % 2 === 0 ? '#38bdf8' : '#ec4899';
      ctx.fillRect(cx, cy, 6, 6);
    }

    ctx.textAlign = 'center';

    // Banner
    ctx.font = '900 30px "Impact", "Arial Black", sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('★ CAREER QUEST MASTERED! ★', this.width / 2, this.height * 0.26);

    ctx.font = '900 16px "Courier New", monospace';
    ctx.fillStyle = '#00f0ff';
    ctx.fillText('THE OPERATIONAL MONOLITH HAS BEEN DEFEATED!', this.width / 2, this.height * 0.34);

    ctx.font = '700 13px sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('All 8 Corporate Eras Liberated into Automated Harmony', this.width / 2, this.height * 0.40);

    // Stats Box
    const boxW = Math.min(420, this.width - 40);
    const boxX = this.width / 2 - boxW / 2;
    const boxY = this.height * 0.45;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.fillRect(boxX, boxY, boxW, 115);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxW, 115);

    ctx.font = '900 12.5px "Courier New", monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'left';
    ctx.fillText(`TOTAL SCORE:     ${score.toLocaleString()} PTS`, boxX + 20, boxY + 28);
    ctx.fillText(`TIME REMAINING:  ${timeBonus} SECONDS`, boxX + 20, boxY + 52);
    ctx.fillText(`VILLAINS KO'D:   ${totalKOs} THUGS & MONOLITH`, boxX + 20, boxY + 74);

    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'left';
    ctx.fillText('RANK: S-RANK SOLUTIONS ARCHITECT', boxX + 20, boxY + 98);

    // Prompt
    ctx.textAlign = 'center';
    ctx.font = '900 13px "Courier New", monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('[VIEW DOSSIER / PDF OR TAP TO FREE ROAM]', this.width / 2, this.height * 0.76);

    ctx.restore();
  }

  renderArcadeHUD(
    score: number,
    currentStageTitle: string,
    timeSeconds: number,
    playerHp: number = 10,
    playerMaxHp: number = 10,
    specialReady: boolean = true,
    specialName: string = 'VBA SPIN',
    bossEnemy?: VillainEnemy | null
  ) {
    this.renderDoubleDragonHUD(score, currentStageTitle, timeSeconds, playerHp, playerMaxHp, specialReady, specialName, bossEnemy);
  }

  /**
   * Action Platformer Arcade Top HUD (Responsive for Desktop & Mobile)
   */
  renderDoubleDragonHUD(
    score: number,
    currentStageTitle: string,
    timeSeconds: number,
    playerHp: number = 10,
    playerMaxHp: number = 10,
    specialReady: boolean = true,
    specialName: string = 'VBA SPIN',
    bossEnemy?: VillainEnemy | null
  ) {
    const ctx = this.ctx;

    ctx.save();

    const isMobile = this.width < 720;
    const hudY = isMobile ? 44 : 50;
    const hudH = isMobile ? 36 : 42;

    ctx.fillStyle = 'rgba(5, 7, 14, 0.95)';
    ctx.fillRect(0, hudY, this.width, hudH);
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0, hudY, this.width, hudH);

    if (isMobile) {
      // Compact Mobile 2-Line Arcade HUD
      // Line 1: 1UP + SCORE (Left) | STAGE (Right)
      ctx.font = '900 10.5px "Courier New", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ef4444';
      ctx.fillText('1UP', 8, hudY + 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(score.toString().padStart(6, '0'), 34, hudY + 14);

      ctx.fillStyle = '#00f0ff';
      ctx.textAlign = 'right';
      const cleanStage = currentStageTitle.replace(/^STAGE:\s*/i, '').slice(0, 22);
      ctx.fillText(cleanStage.toUpperCase(), this.width - 8, hudY + 14);

      // Line 2: VIVEK LIFE (Left) | SPEC / BOSS / TIME (Right)
      ctx.textAlign = 'left';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('LIFE', 8, hudY + 29);

      const numBlocks = 6;
      const filledBlocks = Math.ceil((playerHp / playerMaxHp) * numBlocks);
      for (let i = 0; i < numBlocks; i++) {
        if (i < filledBlocks) {
          ctx.fillStyle = playerHp <= 2 ? (Math.floor(Date.now() / 150) % 2 === 0 ? '#ef4444' : '#eab308') : '#00f0ff';
        } else {
          ctx.fillStyle = '#1e293b';
        }
        ctx.fillRect(40 + i * 7, hudY + 21, 5, 9);
      }

      // Special Ready Indicator
      ctx.font = '900 9px "Courier New", monospace';
      ctx.fillStyle = specialReady ? '#ec4899' : '#64748b';
      ctx.fillText(specialReady ? 'SP:RDY' : 'SP:CHG', 90, hudY + 29);

      // Boss Bar or Time
      ctx.textAlign = 'right';
      if (bossEnemy && bossEnemy.state !== 'ko') {
        ctx.fillStyle = '#ef4444';
        ctx.fillText('BOSS', this.width - 50, hudY + 29);
        const bossHpRatio = Math.max(0, bossEnemy.hp / bossEnemy.maxHp);
        ctx.fillRect(this.width - 44, hudY + 21, 36 * bossHpRatio, 8);
      } else {
        ctx.fillStyle = '#ef4444';
        ctx.fillText('TIME', this.width - 32, hudY + 29);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(timeSeconds.toString().padStart(2, '0'), this.width - 8, hudY + 29);
      }
    } else {
      // Desktop Full Arcade Top Marquee
      ctx.font = '900 13px "Courier New", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ef4444';
      ctx.fillText('1UP', 18, hudY + 16);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(score.toString().padStart(6, '0'), 50, hudY + 16);

      ctx.fillStyle = '#eab308';
      ctx.fillText('HIGH', 126, hudY + 16);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('999990', 164, hudY + 16);

      ctx.fillStyle = '#38bdf8';
      ctx.fillText('VIVEK', 18, hudY + 33);

      // Segmented Life Gauge (10 blocks)
      for (let i = 0; i < 10; i++) {
        if (i < playerHp) {
          ctx.fillStyle = playerHp <= 3 ? (Math.floor(Date.now() / 150) % 2 === 0 ? '#ef4444' : '#eab308') : '#00f0ff';
        } else {
          ctx.fillStyle = '#1e293b';
        }
        ctx.fillRect(66 + i * 8, hudY + 24, 6, 11);
      }

      // Stage Title
      ctx.font = '900 12px "Courier New", monospace';
      ctx.fillStyle = '#00f0ff';
      ctx.textAlign = 'center';
      ctx.fillText(`STAGE: ${currentStageTitle.toUpperCase()}`, this.width / 2, hudY + 16);

      // Special Ability Indicator
      ctx.font = '900 10px "Courier New", monospace';
      ctx.fillStyle = specialReady ? '#ec4899' : '#64748b';
      ctx.fillText(`SPECIAL [L]: ${specialReady ? specialName + ' (READY)' : 'CHARGING...'}`, this.width / 2, hudY + 33);

      // Boss Bar on Right if active
      if (bossEnemy && bossEnemy.state !== 'ko') {
        ctx.textAlign = 'right';
        ctx.font = '900 11px "Courier New", monospace';
        ctx.fillStyle = '#f43f5e';
        ctx.fillText(`BOSS: ${bossEnemy.name.slice(0, 16).toUpperCase()}`, this.width - 150, hudY + 16);

        const bRatio = Math.max(0, bossEnemy.hp / bossEnemy.maxHp);
        ctx.fillStyle = '#000000';
        ctx.fillRect(this.width - 140, hudY + 22, 115, 12);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(this.width - 140, hudY + 22, 115 * bRatio, 12);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(this.width - 140, hudY + 22, 115, 12);
      } else {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ef4444';
        ctx.fillText('TIME', this.width - 140, hudY + 26);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(timeSeconds.toString().padStart(2, '0'), this.width - 110, hudY + 26);

        ctx.fillStyle = '#10b981';
        ctx.fillText('CREDIT 02', this.width - 20, hudY + 26);
      }
    }

    ctx.restore();
  }
}
