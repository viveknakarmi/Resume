/**
 * ch4-consortio.ts
 *
 * Chapter 4: 2018–2021 Payroll Officer, Consortio Group.
 * Full 24-bit color begins! Sydney highway & skyline.
 * Vehicle unlocked: Corporate Sedan Car.
 * Challenge: Pay Run Highway — avoid overpayment hazards, hit 5 compliance checkpoints.
 */

import { Platform, TriggerZone, intersects } from '../engine/physics';
import { Player } from '../player/player';
import { PixelRenderer } from '../engine/renderer';
import { AudioManager } from '../engine/audio';
import { InputManager } from '../engine/input';
import {
  SPRITE_EXIT_DOOR,
  SPRITE_SKILL_PICKUP,
} from '../sprites/index';

export interface CheckpointGate {
  id: string;
  x: number;
  y: number;
  label: string;
  cleared: boolean;
}

export interface HazardCone {
  x: number;
  y: number;
  label: string;
}

export class Chapter4Consortio {
  public width = 1600;
  public height = 270;
  public platforms: Platform[] = [];
  public triggers: TriggerZone[] = [];

  public score = 0;
  public targetScore = 5;
  public challengeWon = false;
  public doorOpen = false;
  public skillCollected = false;

  public checkpoints: CheckpointGate[] = [];
  public hazards: HazardCone[] = [];

  constructor() {
    this.buildLevel();
  }

  buildLevel() {
    this.platforms = [
      // Multi-lane asphalt highway
      { x: 0, y: 220, w: 1600, h: 50, type: 'ground' },

      // Highway overpass ramps
      { x: 380, y: 180, w: 140, h: 10, isOneWay: true },
      { x: 720, y: 170, w: 160, h: 10, isOneWay: true },
      { x: 1080, y: 180, w: 140, h: 10, isOneWay: true },
    ];

    // 5 statutory compliance checkpoints
    this.checkpoints = [
      { id: 'cp-1', x: 320, y: 190, label: 'PAYG TAX AUDIT', cleared: false },
      { id: 'cp-2', x: 620, y: 190, label: 'SUPERANNUATION CLEARING', cleared: false },
      { id: 'cp-3', x: 920, y: 190, label: 'FAIR WORK COMPLIANCE', cleared: false },
      { id: 'cp-4', x: 1200, y: 190, label: 'DISBURSEMENT LEDGER', cleared: false },
      { id: 'cp-5', x: 1380, y: 190, label: 'STATUTORY LODGEMENT', cleared: false },
    ];

    // Overpayment road hazards to steer around / jump over
    this.hazards = [
      { x: 480, y: 210, label: 'OVERPAYMENT' },
      { x: 790, y: 210, label: 'DATA DISCREPANCY' },
      { x: 1040, y: 210, label: 'AWARD MISMATCH' },
    ];

    this.triggers = [
      { id: 'skill-recovery', x: 800, y: 140, w: 16, h: 16, label: 'COLLECT: RECOVERY MODEL' },
      { id: 'exit-door', x: 1520, y: 180, w: 30, h: 40, label: 'ENTER: TEAM LEADER (2021)' },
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
    if (player.mode !== 'CAR') {
      player.setMode('CAR');
    }

    // Checkpoint collection
    for (const cp of this.checkpoints) {
      if (cp.cleared) continue;
      if (intersects(player, { x: cp.x - 10, y: cp.y - 20, w: 30, h: 50 })) {
        cp.cleared = true;
        this.score++;
        audio.playMatchSuccess();

        if (this.score >= this.targetScore && !this.challengeWon) {
          this.challengeWon = true;
          this.doorOpen = true;
          audio.playDoorOpen();
          onShowDialogue('FINANCE DIRECTOR', [
            'All enterprise disbursements cleared on time!',
            'Zero statutory penalties. Promotion to Team Leader unlocked!',
          ]);
        }
      }
    }

    // Hazard bump check
    for (const h of this.hazards) {
      if (intersects(player, { x: h.x, y: h.y, w: 16, h: 14 })) {
        player.vx = -120; // Rebound
        audio.playError();
      }
    }

    // Triggers
    for (const tr of this.triggers) {
      if (intersects(player, tr)) {
        if (tr.id === 'skill-recovery' && !this.skillCollected) {
          this.skillCollected = true;
          audio.playCollect();
          onCollectSkill('Overpayment Recovery & Auditing');
          onShowDialogue('SKILL UNLOCKED', [
            'Skill acquired: Overpayment Recovery & Enterprise Auditing!',
            'Designed mathematical models for retroactive salary adjustments.',
          ]);
        } else if (tr.id === 'exit-door' && input.justPressed('interact')) {
          if (this.doorOpen || this.challengeWon) {
            audio.playDoorOpen();
            onOpenCard();
          } else {
            audio.playError();
            onShowDialogue('AUDIT GATES PENDING', [
              `Clear ${this.targetScore - this.score} more statutory checkpoint(s) on the highway!`,
            ]);
          }
        }
      }
    }
  }

  render(renderer: PixelRenderer, player: Player) {
    // Full color Sydney twilight sky
    renderer.clear('#1a365d');

    // Distant Sydney Skyline & Harbour Bridge arch
    for (let i = 0; i < 16; i++) {
      const bx = i * 110 - (player.x * 0.12) % 110;
      renderer.drawRect(bx, 80, 70, 140, '#1e293b');
      // Glowing office windows in full color
      for (let wy = 0; wy < 6; wy++) {
        renderer.drawRect(bx + 10, 95 + wy * 18, 14, 10, '#38bdf8');
        renderer.drawRect(bx + 38, 95 + wy * 18, 14, 10, '#f59e0b');
      }
    }

    // Highway banner
    renderer.drawRect(160, 50, 310, 24, '#0f172a');
    renderer.drawText('CONSORTIO PAYROLL HIGHWAY (2018-21)', 168, 58, '#38bdf8', 1);

    // Highway Asphalt
    renderer.drawRect(0, 220, this.width, 50, '#1e293b');
    // Dashed highway lane lines
    for (let hx = 0; hx < this.width; hx += 50) {
      renderer.drawRect(hx, 242, 24, 3, '#f59e0b');
    }

    // Overpass ramps
    for (const plat of this.platforms) {
      if (plat.isOneWay) {
        renderer.drawRect(plat.x, plat.y, plat.w, plat.h, '#334155');
        renderer.drawRect(plat.x, plat.y + 2, plat.w, 3, '#475569');
      }
    }

    // Hazards (Traffic Warning Cones)
    for (const h of this.hazards) {
      renderer.drawRect(h.x + 2, h.y, 10, 14, '#ef4444');
      renderer.drawRect(h.x + 4, h.y + 4, 6, 4, '#ffffff');
      renderer.drawText('HAZARD', h.x - 6, h.y - 10, '#ef4444', 0.65);
    }

    // Checkpoint Gates
    for (const cp of this.checkpoints) {
      if (cp.cleared) {
        renderer.drawRect(cp.x, 170, 6, 50, '#22c55e');
        renderer.drawText('CLEARED', cp.x - 12, 158, '#22c55e', 0.7);
      } else {
        renderer.drawRect(cp.x, 170, 6, 50, '#38bdf8');
        renderer.drawRect(cp.x - 10, 160, 26, 12, '#0f172a');
        renderer.drawText('AUDIT', cp.x - 8, 162, '#38bdf8', 0.65);
      }
    }

    // Skill Pickup
    if (!this.skillCollected) {
      renderer.drawSprite(SPRITE_SKILL_PICKUP.matrix, 800, 140, {
        'S': '#38bdf8',
        'L': '#ffffff',
      });
      renderer.drawText('RECOVERY', 788, 128, '#ffffff', 0.8);
    }

    // Exit Door
    renderer.drawSprite(SPRITE_EXIT_DOOR.matrix, 1520, 192, {
      'F': '#334155',
      'D': '#1e293b',
      'K': '#fbbf24',
    });
    renderer.drawText(
      this.doorOpen ? 'PROMOTION [OPEN]' : 'PROMOTION [LOCKED]',
      1480,
      180,
      this.doorOpen ? '#22c55e' : '#ef4444',
      0.8
    );

    // Chapter HUD
    renderer.drawRect(12, 12, 230, 24, '#0f172a');
    renderer.drawStrokeRect(12, 12, 230, 24, '#38bdf8', 1);
    renderer.drawText('CH 4: CORPORATE CAR (2018)', 18, 16, '#38bdf8', 0.9);
    renderer.drawText(`CHECKPOINTS: ${this.score}/${this.targetScore} [CRUISE SPEED]`, 18, 25, '#f59e0b', 0.75);
  }
}
