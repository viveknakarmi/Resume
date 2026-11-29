/**
 * ch6-manager.ts
 *
 * Chapter 6: 2021–2023 Payroll Manager, Consortio Group.
 * Dusk / Night executive skyline aesthetic.
 * Ability: VBA Macro Blaster — fire automated script beams.
 * Challenge: Macro Automation Raid — blast 8 rogue calculation bugs!
 */

import { Platform, TriggerZone, intersects } from '../engine/physics';
import { Player } from '../player/player';
import { PixelRenderer } from '../engine/renderer';
import { AudioManager } from '../engine/audio';
import { InputManager } from '../engine/input';
import {
  SPRITE_EXIT_DOOR,
  SPRITE_SKILL_PICKUP,
  SPRITE_BUG,
} from '../sprites/index';

export interface DataBug {
  id: string;
  x: number;
  y: number;
  vx: number;
  minX: number;
  maxX: number;
  alive: boolean;
}

export class Chapter6Manager {
  public width = 1600;
  public height = 270;
  public platforms: Platform[] = [];
  public triggers: TriggerZone[] = [];

  public score = 0;
  public targetScore = 8;
  public challengeWon = false;
  public doorOpen = false;
  public skillCollected = false;
  public bugs: DataBug[] = [];

  constructor() {
    this.buildLevel();
  }

  buildLevel() {
    this.platforms = [
      { x: 0, y: 230, w: 1600, h: 40, type: 'ground' },

      // Raised database server racks & ledger platforms
      { x: 260, y: 190, w: 120, h: 10, isOneWay: true },
      { x: 440, y: 165, w: 140, h: 10, isOneWay: true },
      { x: 650, y: 185, w: 130, h: 10, isOneWay: true },
      { x: 860, y: 160, w: 150, h: 10, isOneWay: true },
      { x: 1080, y: 185, w: 130, h: 10, isOneWay: true },
      { x: 1280, y: 165, w: 120, h: 10, isOneWay: true },
    ];

    // 8 rogue data calculation bugs patrolling platforms
    this.bugs = [
      { id: 'b-1', x: 280, y: 178, vx: 35, minX: 270, maxX: 360, alive: true },
      { id: 'b-2', x: 460, y: 153, vx: -40, minX: 450, maxX: 560, alive: true },
      { id: 'b-3', x: 520, y: 153, vx: 45, minX: 450, maxX: 560, alive: true },
      { id: 'b-4', x: 680, y: 173, vx: -35, minX: 660, maxX: 760, alive: true },
      { id: 'b-5', x: 890, y: 148, vx: 50, minX: 870, maxX: 990, alive: true },
      { id: 'b-6', x: 940, y: 148, vx: -45, minX: 870, maxX: 990, alive: true },
      { id: 'b-7', x: 1100, y: 173, vx: 40, minX: 1090, maxX: 1190, alive: true },
      { id: 'b-8', x: 1300, y: 153, vx: -35, minX: 1290, maxX: 1380, alive: true },
    ];

    this.triggers = [
      { id: 'skill-sql-vba', x: 920, y: 135, w: 16, h: 16, label: 'COLLECT: SQL/VBA' },
      { id: 'exit-door', x: 1480, y: 190, w: 30, h: 40, label: 'ENTER: DATA MANAGER (2023)' },
    ];
  }

  update(
    dt: number,
    player: Player,
    input: InputManager,
    audio: AudioManager,
    onOpenCard: () => void,
    onCollectSkill: (skillName: string) => void,
    onShowDialogue: (speaker: string, lines: string[]) => void
  ) {
    if (player.mode !== 'FOOT') {
      player.setMode('FOOT');
    }

    // Update crawling bugs
    for (const b of this.bugs) {
      if (!b.alive) continue;
      b.x += b.vx * dt;
      if (b.x < b.minX) {
        b.x = b.minX;
        b.vx = Math.abs(b.vx);
      } else if (b.x > b.maxX) {
        b.x = b.maxX;
        b.vx = -Math.abs(b.vx);
      }
    }

    // Check projectile collision with bugs
    for (const proj of player.projectiles) {
      if (!proj.active) continue;

      for (const b of this.bugs) {
        if (!b.alive) continue;
        if (intersects({ x: proj.x, y: proj.y, w: 10, h: 6 }, { x: b.x, y: b.y, w: 14, h: 12 })) {
          b.alive = false;
          proj.active = false;
          this.score++;
          audio.playMatchSuccess();

          if (this.score >= this.targetScore && !this.challengeWon) {
            this.challengeWon = true;
            this.doorOpen = true;
            audio.playDoorOpen();
            onShowDialogue('MANAGING DIRECTOR', [
              'All calculation bugs automated away!',
              'VBA pipelines saved 20% processing time. Data Manager era unlocked!',
            ]);
          }
        }
      }
    }

    // Triggers
    for (const tr of this.triggers) {
      if (intersects(player, tr)) {
        if (tr.id === 'skill-sql-vba' && !this.skillCollected) {
          this.skillCollected = true;
          audio.playCollect();
          onCollectSkill('SQL Querying & VBA Automation');
          onShowDialogue('SKILL UNLOCKED', [
            'Skill acquired: SQL Querying & VBA Automation!',
            'Automated complex payroll pipelines saving hundreds of hours.',
          ]);
        } else if (tr.id === 'exit-door' && input.justPressed('interact')) {
          if (this.doorOpen || this.challengeWon) {
            audio.playDoorOpen();
            onOpenCard();
          } else {
            audio.playError();
            onShowDialogue('AUTOMATION PENDING', [
              `Blast ${this.targetScore - this.score} more data bug(s) with your VBA macro! (Press F / Action to shoot)`,
            ]);
          }
        }
      }
    }
  }

  render(renderer: PixelRenderer, player: Player) {
    // Dusk / Night executive skyline
    renderer.clear('#18122B');

    // Night buildings with magenta / orange illuminated windows
    for (let i = 0; i < 16; i++) {
      const bx = i * 110 - (player.x * 0.14) % 110;
      renderer.drawRect(bx, 75, 75, 155, '#393053');
      for (let wy = 0; wy < 6; wy++) {
        renderer.drawRect(bx + 10, 90 + wy * 18, 16, 10, '#e53170');
        renderer.drawRect(bx + 40, 90 + wy * 18, 16, 10, '#ff8906');
      }
    }

    // Manager Level Sign
    renderer.drawRect(180, 50, 310, 24, '#0f0e17');
    renderer.drawText('PAYROLL AUTOMATION SUITE (2021-23)', 188, 58, '#e53170', 1);

    // Floor
    renderer.drawRect(0, 230, this.width, 40, '#0f0e17');

    // Server rack platforms
    for (const plat of this.platforms) {
      if (plat.isOneWay) {
        renderer.drawRect(plat.x, plat.y, plat.w, plat.h, '#443C68');
        renderer.drawRect(plat.x, plat.y + 2, plat.w, 3, '#635985');
      }
    }

    // Bugs
    for (const b of this.bugs) {
      if (!b.alive) continue;
      renderer.drawSprite(SPRITE_BUG.matrix, b.x, b.y, {
        'L': '#ff8906',
        'E': '#ffffff',
        'R': '#e53170',
      });
      renderer.drawText('ERROR', b.x - 4, b.y - 10, '#e53170', 0.65);
    }

    // Skill Pickup
    if (!this.skillCollected) {
      renderer.drawSprite(SPRITE_SKILL_PICKUP.matrix, 920, 135, {
        'S': '#e53170',
        'L': '#ffffff',
      });
      renderer.drawText('VBA/SQL', 908, 122, '#ffffff', 0.8);
    }

    // Exit Door
    renderer.drawSprite(SPRITE_EXIT_DOOR.matrix, 1480, 192, {
      'F': '#443C68',
      'D': '#0f0e17',
      'K': '#ff8906',
    });
    renderer.drawText(
      this.doorOpen ? 'DATA ERA [OPEN]' : 'DATA ERA [LOCKED]',
      1445,
      180,
      this.doorOpen ? '#ff8906' : '#e53170',
      0.8
    );

    // Chapter HUD
    renderer.drawRect(12, 12, 230, 24, '#0f0e17');
    renderer.drawStrokeRect(12, 12, 230, 24, '#e53170', 1);
    renderer.drawText('CH 6: PAYROLL MANAGER (2021)', 18, 16, '#e53170', 0.9);
    renderer.drawText(`BUGS AUTOMATED: ${this.score}/${this.targetScore} [F=MACRO SHOOT]`, 18, 25, '#ff8906', 0.75);
  }
}
