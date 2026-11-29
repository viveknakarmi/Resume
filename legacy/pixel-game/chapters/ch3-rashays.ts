/**
 * ch3-rashays.ts
 *
 * Chapter 3: 2015–2018 Payroll Officer, RASHAYS Casual Dining.
 * 16-color warm dining room aesthetic.
 * Ability: Carry / Throw Payslips (Key F / Action / Space).
 * Challenge: Shift Rush Pay Run — deliver payslips to 6 restaurant employees.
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

export interface RestaurantStaff {
  id: string;
  x: number;
  y: number;
  roleTitle: string;
  paid: boolean;
}

export class Chapter3Rashays {
  public width = 1500;
  public height = 270;
  public platforms: Platform[] = [];
  public triggers: TriggerZone[] = [];

  public score = 0;
  public targetScore = 6;
  public challengeWon = false;
  public doorOpen = false;
  public skillCollected = false;
  public staffMembers: RestaurantStaff[] = [];

  private readonly warmPalette: Record<string, string> = {
    'W': '#ffffff',
    'G': '#e69c24',
    'C': '#c46849',
    'K': '#1f1412',
    'D': '#4a251b',
    'L': '#e69c24',
    'F': '#823c27',
    'S': '#f6d6bd',
    'B': '#1f1412',
    'H': '#4a251b',
    'E': '#1f1412',
    'N': '#f6d6bd',
    'T': '#c46849',
    'P': '#2c3e50',
    'X': '#1f1412',
  };

  constructor() {
    this.buildLevel();
  }

  buildLevel() {
    this.platforms = [
      // Restaurant floor
      { x: 0, y: 230, w: 1500, h: 40, type: 'ground' },

      // Dining booth platforms & kitchen counter pass
      { x: 260, y: 195, w: 110, h: 10, isOneWay: true, type: 'desk' },
      { x: 440, y: 175, w: 120, h: 10, isOneWay: true, type: 'desk' },
      { x: 640, y: 195, w: 100, h: 10, isOneWay: true, type: 'desk' },
      { x: 820, y: 170, w: 130, h: 10, isOneWay: true, type: 'desk' }, // Kitchen pass
      { x: 1040, y: 190, w: 110, h: 10, isOneWay: true, type: 'desk' },
      { x: 1220, y: 175, w: 90, h: 10, isOneWay: true, type: 'desk' },
    ];

    // 6 restaurant workers awaiting payslips
    this.staffMembers = [
      { id: 'staff-1', x: 300, y: 175, roleTitle: 'HEAD CHEF', paid: false },
      { id: 'staff-2', x: 490, y: 155, roleTitle: 'SOUS CHEF', paid: false },
      { id: 'staff-3', x: 680, y: 175, roleTitle: 'FLOOR MGR', paid: false },
      { id: 'staff-4', x: 880, y: 150, roleTitle: 'BARISTA', paid: false },
      { id: 'staff-5', x: 1090, y: 170, roleTitle: 'WAITER', paid: false },
      { id: 'staff-6', x: 1260, y: 155, roleTitle: 'HOST', paid: false },
    ];

    this.triggers = [
      { id: 'skill-excel', x: 990, y: 210, w: 16, h: 16, label: 'COLLECT: EXCEL MODELING' },
      { id: 'exit-door', x: 1400, y: 190, w: 30, h: 40, label: 'ENTER: CONSORTIO (2018)' },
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

    // Check collision between thrown payslips and restaurant staff
    for (const proj of player.projectiles) {
      if (!proj.active || proj.type !== 'PAYSLIP') continue;

      for (const staff of this.staffMembers) {
        if (staff.paid) continue;
        if (intersects({ x: proj.x, y: proj.y, w: 8, h: 6 }, { x: staff.x, y: staff.y, w: 16, h: 20 })) {
          staff.paid = true;
          proj.active = false;
          this.score++;
          audio.playMatchSuccess();

          if (this.score >= this.targetScore && !this.challengeWon) {
            this.challengeWon = true;
            this.doorOpen = true;
            audio.playDoorOpen();
            onShowDialogue('RESTAURANT GM', [
              'All staff payslips disbursed accurately!',
              'Award compliance verified. Next stop: Enterprise Corporate at Consortio!',
            ]);
          }
        }
      }
    }

    // Also allow close-proximity delivery by pressing Action / Interact
    for (const staff of this.staffMembers) {
      if (staff.paid) continue;
      if (intersects(player, { x: staff.x - 10, y: staff.y - 10, w: 36, h: 36 })) {
        if (input.justPressed('interact') || input.justPressed('action')) {
          staff.paid = true;
          this.score++;
          audio.playMatchSuccess();

          if (this.score >= this.targetScore && !this.challengeWon) {
            this.challengeWon = true;
            this.doorOpen = true;
            audio.playDoorOpen();
            onShowDialogue('RESTAURANT GM', [
              'All staff payslips disbursed accurately!',
              'Award compliance verified. Next stop: Enterprise Corporate at Consortio!',
            ]);
          }
        }
      }
    }

    // Triggers
    for (const tr of this.triggers) {
      if (intersects(player, tr)) {
        if (tr.id === 'skill-excel' && !this.skillCollected) {
          this.skillCollected = true;
          audio.playCollect();
          onCollectSkill('Advanced Excel & Formulas');
          onShowDialogue('SKILL UNLOCKED', [
            'Skill acquired: High-Volume Payroll & Advanced Excel!',
            'Mastered complex award rules and overtime penalty formulas.',
          ]);
        } else if (tr.id === 'exit-door' && input.justPressed('interact')) {
          if (this.doorOpen || this.challengeWon) {
            audio.playDoorOpen();
            onOpenCard();
          } else {
            audio.playError();
            onShowDialogue('PAY RUN PENDING', [
              `Deliver payslips to ${this.targetScore - this.score} more staff member(s)! (Press F to throw payslips)`,
            ]);
          }
        }
      }
    }
  }

  render(renderer: PixelRenderer, player: Player) {
    // 16-color Warm Restaurant Dining Wall
    renderer.clear('#f6d6bd');

    // Timber paneling and dining artwork in background
    for (let i = 0; i < 15; i++) {
      const tx = i * 110 - (player.x * 0.15) % 110;
      renderer.drawRect(tx, 120, 80, 110, '#c46849');
      renderer.drawRect(tx + 12, 135, 56, 40, '#823c27'); // Framed wall art
      renderer.drawRect(tx + 20, 142, 40, 26, '#e69c24');
    }

    // Restaurant Header Neon
    renderer.drawRect(200, 60, 260, 24, '#4a251b');
    renderer.drawText('RASHAYS CASUAL DINING (2015-18)', 208, 68, '#ffc75f', 1);

    // Hardwood floor
    renderer.drawRect(0, 230, this.width, 40, '#4a251b');
    for (let fx = 0; fx < this.width; fx += 30) {
      renderer.drawRect(fx, 230, 2, 40, '#1f1412');
    }

    // Dining tables & kitchen pass counters
    for (const plat of this.platforms) {
      if (plat.type === 'desk') {
        renderer.drawRect(plat.x, plat.y, plat.w, plat.h, '#823c27');
        renderer.drawRect(plat.x, plat.y + 2, plat.w, 4, '#c46849');
        // Table legs
        renderer.drawRect(plat.x + 8, plat.y + plat.h, 4, 30, '#4a251b');
        renderer.drawRect(plat.x + plat.w - 12, plat.y + plat.h, 4, 30, '#4a251b');
      }
    }

    // Restaurant staff waiting for pay
    for (const staff of this.staffMembers) {
      renderer.drawSprite(SPRITE_TEAMMATE.matrix, staff.x, staff.y, this.warmPalette);
      // Status badge
      if (staff.paid) {
        renderer.drawRect(staff.x - 8, staff.y - 12, 34, 10, '#27ae60');
        renderer.drawText('PAID OK', staff.x - 4, staff.y - 10, '#ffffff', 0.7);
      } else {
        renderer.drawRect(staff.x - 8, staff.y - 12, 34, 10, '#e74c3c');
        renderer.drawText(staff.roleTitle, staff.x - 6, staff.y - 10, '#ffffff', 0.65);
      }
    }

    // Skill Pickup
    if (!this.skillCollected) {
      renderer.drawSprite(SPRITE_SKILL_PICKUP.matrix, 990, 210, this.warmPalette);
      renderer.drawText('EXCEL', 986, 198, '#1f1412', 0.8);
    }

    // Exit Door
    renderer.drawSprite(SPRITE_EXIT_DOOR.matrix, 1400, 202, this.warmPalette);
    renderer.drawText(
      this.doorOpen ? 'CONSORTIO [OPEN]' : 'CONSORTIO [LOCKED]',
      1380,
      190,
      this.doorOpen ? '#27ae60' : '#e74c3c',
      0.8
    );

    // Chapter HUD
    renderer.drawRect(12, 12, 210, 24, '#1f1412');
    renderer.drawStrokeRect(12, 12, 210, 24, '#e69c24', 1);
    renderer.drawText('CH 3: RASHAYS PAYROLL', 18, 16, '#ffc75f', 0.9);
    renderer.drawText(`STAFF DELIVERED: ${this.score}/${this.targetScore} [F=THROW]`, 18, 25, '#ffffff', 0.75);
  }
}
