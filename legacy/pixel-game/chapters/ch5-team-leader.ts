/**
 * ch5-team-leader.ts
 *
 * Chapter 5: 2021 Payroll Team Leader, Consortio Group.
 * Multi-character squad coordination!
 * Ability: Team Followers — 3 teammates follow Vivek.
 * Challenge: Coordinated Release — guide teammates onto 3 pressure plates.
 */

import { Platform, TriggerZone, intersects } from '../engine/physics';
import { Player } from '../player/player';
import { PixelRenderer } from '../engine/renderer';
import { AudioManager } from '../engine/audio';
import { InputManager } from '../engine/input';
import {
  SPRITE_EXIT_DOOR,
  SPRITE_SKILL_PICKUP,
  SPRITE_TEAMMATE,
} from '../sprites/index';

export interface TeammateFollower {
  id: string;
  name: string;
  x: number;
  y: number;
  targetOffsetX: number;
  assignedPlate: number | null;
}

export interface PressurePlate {
  id: string;
  x: number;
  y: number;
  w: number;
  active: boolean;
}

export class Chapter5TeamLeader {
  public width = 1600;
  public height = 270;
  public platforms: Platform[] = [];
  public triggers: TriggerZone[] = [];

  public score = 0;
  public targetScore = 3;
  public challengeWon = false;
  public doorOpen = false;
  public skillCollected = false;

  public teammates: TeammateFollower[] = [];
  public plates: PressurePlate[] = [];

  constructor() {
    this.buildLevel();
  }

  buildLevel() {
    this.platforms = [
      // Main executive office floor
      { x: 0, y: 230, w: 1600, h: 40, type: 'ground' },

      // Raised security mezzanine levels
      { x: 300, y: 190, w: 110, h: 10, isOneWay: true },
      { x: 580, y: 170, w: 120, h: 10, isOneWay: true },
      { x: 880, y: 190, w: 110, h: 10, isOneWay: true },
      { x: 1160, y: 175, w: 140, h: 10, isOneWay: true },
    ];

    // 3 compliance security verification plates
    this.plates = [
      { id: 'plate-1', x: 335, y: 186, w: 36, active: false },
      { id: 'plate-2', x: 620, y: 166, w: 36, active: false },
      { id: 'plate-3', x: 915, y: 186, w: 36, active: false },
    ];

    // 3 team members who follow Vivek
    this.teammates = [
      { id: 'tm-1', name: 'ALEX', x: 100, y: 212, targetOffsetX: -24, assignedPlate: null },
      { id: 'tm-2', name: 'SAM', x: 80, y: 212, targetOffsetX: -44, assignedPlate: null },
      { id: 'tm-3', name: 'JORDAN', x: 60, y: 212, targetOffsetX: -64, assignedPlate: null },
    ];

    this.triggers = [
      { id: 'skill-leadership', x: 1220, y: 155, w: 16, h: 16, label: 'COLLECT: LEADERSHIP' },
      { id: 'exit-door', x: 1500, y: 190, w: 30, h: 40, label: 'ENTER: MANAGER (2021)' },
    ];
  }

  update(
    _dt: number,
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

    // Update teammates following player or holding plates
    for (const tm of this.teammates) {
      // If close to a plate and player presses T / action, assign them to hold it
      if (input.justPressed('action') || input.justPressed('interact')) {
        for (let i = 0; i < this.plates.length; i++) {
          const p = this.plates[i];
          if (Math.abs(player.x - p.x) < 40 && tm.assignedPlate === null) {
            tm.assignedPlate = i;
            audio.playMatchSuccess();
            break;
          }
        }
      }

      if (tm.assignedPlate !== null) {
        // Walk to assigned plate
        const targetX = this.plates[tm.assignedPlate].x + 10;
        const targetY = this.plates[tm.assignedPlate].y - 14;
        tm.x += (targetX - tm.x) * 0.1;
        tm.y = targetY;
      } else {
        // Follow player smoothly
        const targetX = player.x + (player.facingLeft ? -tm.targetOffsetX : tm.targetOffsetX);
        tm.x += (targetX - tm.x) * 0.08;
        tm.y = player.y + 2;
      }
    }

    // Check plate activation
    let activeCount = 0;
    for (let i = 0; i < this.plates.length; i++) {
      const p = this.plates[i];
      let triggered = false;

      // Check player
      if (intersects(player, { x: p.x, y: p.y - 4, w: p.w, h: 8 })) {
        triggered = true;
      }

      // Check teammates
      for (const tm of this.teammates) {
        if (Math.abs(tm.x - p.x) < 24 && Math.abs(tm.y - p.y) < 20) {
          triggered = true;
          break;
        }
      }

      p.active = triggered;
      if (triggered) activeCount++;
    }

    this.score = activeCount;

    if (this.score >= this.targetScore && !this.challengeWon) {
      this.challengeWon = true;
      this.doorOpen = true;
      audio.playDoorOpen();
      onShowDialogue('OPERATIONS VP', [
        'All 3 security verification plates held simultaneously!',
        'Outstanding team leadership. Payroll Manager promotion unlocked!',
      ]);
    }

    // Triggers
    for (const tr of this.triggers) {
      if (intersects(player, tr)) {
        if (tr.id === 'skill-leadership' && !this.skillCollected) {
          this.skillCollected = true;
          audio.playCollect();
          onCollectSkill('Team Leadership & Mentoring');
          onShowDialogue('SKILL UNLOCKED', [
            'Skill acquired: Team Leadership & Workflow Optimization!',
            'Established standardized SOPs and cross-training frameworks.',
          ]);
        } else if (tr.id === 'exit-door' && input.justPressed('interact')) {
          if (this.doorOpen || this.challengeWon) {
            audio.playDoorOpen();
            onOpenCard();
          } else {
            audio.playError();
            onShowDialogue('VERIFICATION LOCK', [
              `Hold all 3 verification plates together with your squad! (${this.score}/${this.targetScore} held)`,
            ]);
          }
        }
      }
    }
  }

  render(renderer: PixelRenderer, player: Player) {
    // Executive daylight sky
    renderer.clear('#2563eb');

    // Corporate Headquarter Glass Tower Windows
    for (let i = 0; i < 16; i++) {
      const bx = i * 110 - (player.x * 0.15) % 110;
      renderer.drawRect(bx, 70, 75, 160, '#1e3a8a');
      for (let wy = 0; wy < 6; wy++) {
        renderer.drawRect(bx + 8, 85 + wy * 20, 24, 14, '#93c5fd');
        renderer.drawRect(bx + 40, 85 + wy * 20, 24, 14, '#93c5fd');
      }
    }

    // Executive Office Sign
    renderer.drawRect(180, 50, 310, 24, '#0f172a');
    renderer.drawText('PAYROLL TEAM OPERATIONS (2021)', 188, 58, '#fbbf24', 1);

    // Floor
    renderer.drawRect(0, 230, this.width, 40, '#1e293b');

    // Mezzanine platforms
    for (const plat of this.platforms) {
      if (plat.isOneWay) {
        renderer.drawRect(plat.x, plat.y, plat.w, plat.h, '#3b82f6');
        renderer.drawRect(plat.x, plat.y + 2, plat.w, 3, '#93c5fd');
      }
    }

    // Pressure Plates
    for (const p of this.plates) {
      renderer.drawRect(p.x, p.y, p.w, 4, p.active ? '#10b981' : '#f43f5e');
      renderer.drawText(
        p.active ? 'ACTIVE' : 'HOLD (T)',
        p.x - 2,
        p.y - 10,
        p.active ? '#10b981' : '#f43f5e',
        0.65
      );
    }

    // Teammates
    for (const tm of this.teammates) {
      renderer.drawSprite(SPRITE_TEAMMATE.matrix, tm.x, tm.y, {
        'H': '#1e293b',
        'S': '#fcd34d',
        'E': '#0f172a',
        'N': '#fcd34d',
        'T': '#0284c7',
        'C': '#ffffff',
        'P': '#334155',
        'B': '#0f172a',
      });
      renderer.drawText(tm.name, tm.x - 4, tm.y - 10, '#ffffff', 0.65);
    }

    // Skill Pickup
    if (!this.skillCollected) {
      renderer.drawSprite(SPRITE_SKILL_PICKUP.matrix, 1220, 155, {
        'S': '#fbbf24',
        'L': '#ffffff',
      });
      renderer.drawText('LEADER', 1210, 142, '#ffffff', 0.8);
    }

    // Exit Door
    renderer.drawSprite(SPRITE_EXIT_DOOR.matrix, 1500, 192, {
      'F': '#1e3a8a',
      'D': '#1e293b',
      'K': '#fbbf24',
    });
    renderer.drawText(
      this.doorOpen ? 'MANAGER [OPEN]' : 'MANAGER [LOCKED]',
      1465,
      180,
      this.doorOpen ? '#10b981' : '#f43f5e',
      0.8
    );

    // Chapter HUD
    renderer.drawRect(12, 12, 220, 24, '#0f172a');
    renderer.drawStrokeRect(12, 12, 220, 24, '#fbbf24', 1);
    renderer.drawText('CH 5: TEAM LEADER (2021)', 18, 16, '#fbbf24', 0.9);
    renderer.drawText(`PLATES HELD: ${this.score}/${this.targetScore} [SQUAD SYNC]`, 18, 25, '#ffffff', 0.75);
  }
}
