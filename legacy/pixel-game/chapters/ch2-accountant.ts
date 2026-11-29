/**
 * ch2-accountant.ts
 *
 * Chapter 2: 2015 Intern Assistant Accountant (Surry Hills).
 * 8-color EGA retro computer aesthetic.
 * Vehicle unlocked: Bicycle commute!
 * Challenge: BAS Deadline Dash — collect 5 missing receipts across desks.
 */

import { Platform, TriggerZone, intersects } from '../engine/physics';
import { Player } from '../player/player';
import { PixelRenderer } from '../engine/renderer';
import { AudioManager } from '../engine/audio';
import { InputManager } from '../engine/input';
import {
  SPRITE_OFFICE_DESK,
  SPRITE_EXIT_DOOR,
  SPRITE_SKILL_PICKUP,
  SPRITE_COWORKER,
} from '../sprites/index';

export interface ReceiptItem {
  id: string;
  x: number;
  y: number;
  label: string;
  collected: boolean;
}

export class Chapter2Accountant {
  public width = 1400;
  public height = 270;
  public platforms: Platform[] = [];
  public triggers: TriggerZone[] = [];

  public score = 0;
  public targetScore = 5;
  public challengeWon = false;
  public doorOpen = false;
  public skillCollected = false;
  public receipts: ReceiptItem[] = [];

  private readonly egaPalette: Record<string, string> = {
    'W': '#ffffff',
    'G': '#3cbcfc',
    'C': '#5c94fc',
    'K': '#000000',
    'D': '#885818',
    'L': '#000000',
    'F': '#3c5a96',
    'S': '#fc9838',
    'B': '#000000',
    'H': '#885818',
    'E': '#000000',
    'N': '#fc9838',
    'X': '#000000',
  };

  constructor() {
    this.buildLevel();
  }

  buildLevel() {
    this.platforms = [
      // Ground floor (y = 230)
      { x: 0, y: 230, w: 1400, h: 40, type: 'ground' },

      // Surry Hills stairs and multi-floor accounting desks
      { x: 220, y: 200, w: 90, h: 10, isOneWay: true, type: 'desk' },
      { x: 380, y: 175, w: 100, h: 10, isOneWay: true, type: 'desk' },
      { x: 560, y: 155, w: 110, h: 10, isOneWay: true, type: 'desk' },
      { x: 740, y: 185, w: 90, h: 10, isOneWay: true, type: 'desk' },
      { x: 900, y: 165, w: 100, h: 10, isOneWay: true, type: 'desk' },
      { x: 1080, y: 195, w: 90, h: 10, isOneWay: true, type: 'desk' },
    ];

    // 5 expense receipts scattered across the accounting firm
    this.receipts = [
      { id: 'rec-1', x: 250, y: 180, label: 'OFFICE SUPPLIES $240', collected: false },
      { id: 'rec-2', x: 420, y: 155, label: 'CLIENT TRAVEL $380', collected: false },
      { id: 'rec-3', x: 610, y: 135, label: 'SOFTWARE LICENSE $520', collected: false },
      { id: 'rec-4', x: 770, y: 165, label: 'AUDIT ADVISORY $850', collected: false },
      { id: 'rec-5', x: 940, y: 145, label: 'EQUIPMENT LEASE $1200', collected: false },
    ];

    this.triggers = [
      { id: 'skill-myob', x: 1110, y: 175, w: 16, h: 16, label: 'COLLECT: MYOB DISK' },
      { id: 'exit-door', x: 1280, y: 190, w: 30, h: 40, label: 'ENTER: RASHAYS (2015)' },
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
    // Player automatically rides the unlocked commuter bicycle in this chapter
    if (player.mode !== 'BICYCLE') {
      player.setMode('BICYCLE');
    }

    // Receipt collection
    for (const rec of this.receipts) {
      if (rec.collected) continue;
      if (intersects(player, { x: rec.x - 6, y: rec.y - 6, w: 16, h: 16 })) {
        rec.collected = true;
        this.score++;
        audio.playCollect();

        if (this.score >= this.targetScore && !this.challengeWon) {
          this.challengeWon = true;
          this.doorOpen = true;
          audio.playMatchSuccess();
          onShowDialogue('MANAGING ACCOUNTANT', [
            'All expense receipts reconciled!',
            'BAS lodged with the ATO right on schedule. Head to the exit!',
          ]);
        }
      }
    }

    // Triggers
    for (const tr of this.triggers) {
      if (intersects(player, tr)) {
        if (tr.id === 'skill-myob' && !this.skillCollected) {
          this.skillCollected = true;
          audio.playCollect();
          onCollectSkill('MYOB Accounting');
          onShowDialogue('SKILL UNLOCKED', [
            'Skill acquired: MYOB Accounting & BAS Preparation!',
            'Added to your core competencies.',
          ]);
        } else if (tr.id === 'exit-door' && input.justPressed('interact')) {
          if (this.doorOpen || this.challengeWon) {
            audio.playDoorOpen();
            onOpenCard();
          } else {
            audio.playError();
            onShowDialogue('BAS AUDIT PENDING', [
              `Collect ${this.targetScore - this.score} more expense receipt(s) before closing the period!`,
            ]);
          }
        }
      }
    }
  }

  render(renderer: PixelRenderer, player: Player) {
    // 8-color EGA Sky & Victorian Terrace rooftops
    renderer.clear('#5c94fc');

    // Surry Hills brick buildings in background
    for (let i = 0; i < 12; i++) {
      const bx = i * 130 - (player.x * 0.2) % 130;
      renderer.drawRect(bx, 100, 75, 130, '#885818');
      renderer.drawRect(bx + 10, 80, 55, 20, '#3c5a96'); // Roof
      // Windows
      for (let wy = 0; wy < 4; wy++) {
        renderer.drawRect(bx + 12, 115 + wy * 20, 18, 12, '#3cbcfc');
        renderer.drawRect(bx + 44, 115 + wy * 20, 18, 12, '#3cbcfc');
      }
    }

    // Street banner
    renderer.drawRect(180, 60, 290, 24, '#3c5a96');
    renderer.drawText('SURRY HILLS ACCOUNTING (2015)', 190, 68, '#ffffff', 1);

    // Ground road
    renderer.drawRect(0, 230, this.width, 40, '#000000');
    // Road lane markings
    for (let rx = 0; rx < this.width; rx += 40) {
      renderer.drawRect(rx, 248, 20, 3, '#fc9838');
    }

    // Desks
    for (const plat of this.platforms) {
      if (plat.type === 'desk') {
        renderer.drawSprite(SPRITE_OFFICE_DESK.matrix, plat.x, plat.y, this.egaPalette);
      }
    }

    // Supervisor NPC
    renderer.drawSprite(SPRITE_COWORKER.matrix, 160, 210, this.egaPalette);
    renderer.drawText('ACCOUNTANT', 150, 196, '#000000', 0.8);

    // Receipts
    for (const rec of this.receipts) {
      if (rec.collected) continue;
      renderer.drawRect(rec.x, rec.y, 10, 12, '#ffffff');
      renderer.drawRect(rec.x + 2, rec.y + 2, 6, 2, '#5c94fc');
      renderer.drawRect(rec.x + 2, rec.y + 6, 6, 2, '#5c94fc');
      renderer.drawText('BAS', rec.x - 3, rec.y - 10, '#000000', 0.7);
    }

    // Skill Pickup
    if (!this.skillCollected) {
      renderer.drawSprite(SPRITE_SKILL_PICKUP.matrix, 1110, 175, this.egaPalette);
      renderer.drawText('MYOB', 1106, 162, '#000000', 0.8);
    }

    // Exit Door
    renderer.drawSprite(SPRITE_EXIT_DOOR.matrix, 1280, 202, this.egaPalette);
    renderer.drawText(
      this.doorOpen ? 'RASHAYS [OPEN]' : 'RASHAYS [LOCKED]',
      1260,
      190,
      this.doorOpen ? '#00a800' : '#f83800',
      0.8
    );

    // Chapter HUD
    renderer.drawRect(12, 12, 180, 24, '#000000');
    renderer.drawStrokeRect(12, 12, 180, 24, '#5c94fc', 1);
    renderer.drawText('CH 2: ASST ACCOUNTANT', 18, 16, '#ffffff', 0.9);
    renderer.drawText(`RECEIPTS COLLECTED: ${this.score}/${this.targetScore}`, 18, 25, '#fc9838', 0.8);
  }
}
