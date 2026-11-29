/**
 * ch1-cerno.ts
 *
 * Chapter 1: 2013 Intern at Cerno (St. Leonards).
 * 4-color Game Boy aesthetic.
 * Challenge: "Match It!" — Pair falling bank statements with matching Navision journals.
 */

import { Platform, TriggerZone, intersects } from '../engine/physics';
import { Player } from '../player/player';
import { PixelRenderer } from '../engine/renderer';
import { AudioManager } from '../engine/audio';
import { InputManager } from '../engine/input';
import {
  SPRITE_BANK_STATEMENT,
  SPRITE_NAVISION_TERMINAL,
  SPRITE_OFFICE_DESK,
  SPRITE_EXIT_DOOR,
  SPRITE_SKILL_PICKUP,
  SPRITE_COWORKER,
} from '../sprites/index';

export interface FallingStatement {
  id: string;
  x: number;
  y: number;
  vy: number;
  label: string;
  targetLedger: 'DEBIT' | 'CREDIT';
  active: boolean;
}

export interface NavisionTerminal {
  id: string;
  x: number;
  y: number;
  type: 'DEBIT' | 'CREDIT';
  label: string;
}

export class Chapter1Cerno {
  public width = 1200;
  public height = 270;
  public platforms: Platform[] = [];
  public triggers: TriggerZone[] = [];

  // Chapter state
  public score = 0;
  public targetScore = 4;
  public challengeWon = false;
  public doorOpen = false;
  public skillCollected = false;

  // Challenge entities
  public statements: FallingStatement[] = [];
  public terminals: NavisionTerminal[] = [];
  private spawnTimer = 0;

  // Dialogue trigger
  public introTriggered = false;

  // GB Palette Map for environment
  private readonly gbPalette: Record<string, string> = {
    // Basic
    'W': '#9bbc0f', // Lightest
    'G': '#8bac0f', // Light
    'C': '#306230', // Dark
    'K': '#0f380f', // Darkest
    'D': '#306230',
    'L': '#0f380f',
    'F': '#306230',
    'S': '#9bbc0f',
    'B': '#0f380f',
    'H': '#0f380f',
    'E': '#0f380f',
    'N': '#8bac0f',
    'X': '#0f380f',
  };

  constructor() {
    this.buildLevel();
  }

  buildLevel() {
    this.platforms = [
      // Main Ground floor (y = 230, h = 40)
      { x: 0, y: 230, w: 1200, h: 40, type: 'ground' },

      // Cerno Exterior Building Steps
      { x: 180, y: 220, w: 60, h: 10, isOneWay: true },

      // Office interior desks & platforms
      { x: 340, y: 195, w: 70, h: 8, isOneWay: true, type: 'desk' },
      { x: 480, y: 180, w: 80, h: 8, isOneWay: true, type: 'desk' },
      { x: 640, y: 195, w: 70, h: 8, isOneWay: true, type: 'desk' },
      { x: 800, y: 170, w: 90, h: 8, isOneWay: true, type: 'shelf' },
    ];

    // Terminals for matching challenge
    this.terminals = [
      { id: 'term-debit', x: 360, y: 179, type: 'DEBIT', label: 'DEBIT LEDGER' },
      { id: 'term-credit', x: 660, y: 179, type: 'CREDIT', label: 'CREDIT LEDGER' },
    ];

    // Triggers
    this.triggers = [
      // Coworker / Supervisor dialogue
      {
        id: 'supervisor-chat',
        x: 260,
        y: 190,
        w: 30,
        h: 40,
        label: 'TALK: SUPERVISOR (E)',
      },
      // Navision skill pickup
      {
        id: 'skill-navision',
        x: 835,
        y: 154,
        w: 16,
        h: 16,
        label: 'COLLECT: NAVISION DISK (E)',
      },
      // Exit door
      {
        id: 'exit-door',
        x: 1080,
        y: 190,
        w: 30,
        h: 40,
        label: 'ENTER: 2015 ERA (E)',
      },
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
    // Intro dialogue prompt
    if (!this.introTriggered && player.x > 80) {
      this.introTriggered = true;
      onShowDialogue('VIVEK (2013)', [
        'First day at Cerno (St Leonards). Fresh diploma in hand.',
        "Bank statements are arriving! Let's match them to Navision.",
      ]);
    }

    // Spawn falling statements during challenge
    if (!this.challengeWon) {
      this.spawnTimer += dt;
      if (this.spawnTimer >= 3.0 && this.statements.length < 3) {
        this.spawnTimer = 0;
        this.spawnStatement();
      }
    }

    // Update statements
    for (const stmt of this.statements) {
      if (!stmt.active) continue;
      stmt.y += stmt.vy * dt;

      // Rest on ground if reaches bottom
      if (stmt.y > 218) {
        stmt.y = 218;
        stmt.vy = 0;
      }

      // Pickup statement by player
      if (!player.carriedItem && intersects(player, { x: stmt.x, y: stmt.y, w: 12, h: 14 })) {
        player.carriedItem = {
          id: stmt.id,
          type: stmt.targetLedger,
          label: stmt.label,
        };
        stmt.active = false;
        audio.playCollect();
      }
    }

    // Clean up inactive statements
    this.statements = this.statements.filter((s) => s.active);

    // Player interaction with Navision terminals
    for (const term of this.terminals) {
      const termRect = { x: term.x - 10, y: term.y - 10, w: 36, h: 36 };
      if (intersects(player, termRect)) {
        if (input.justPressed('interact')) {
          if (player.carriedItem) {
            if (player.carriedItem.type === term.type) {
              // Correct Match!
              this.score++;
              player.carriedItem = null;
              audio.playMatchSuccess();

              if (this.score >= this.targetScore && !this.challengeWon) {
                this.challengeWon = true;
                this.doorOpen = true;
                audio.playDoorOpen();
                onShowDialogue('SUPERVISOR', [
                  'Great job! All bank statements reconciled against Navision.',
                  'Head through the exit door to proceed to 2015!',
                ]);
              }
            } else {
              // Mismatch
              audio.playError();
            }
          }
        }
      }
    }

    // Check triggers
    for (const tr of this.triggers) {
      if (intersects(player, tr)) {
        if (tr.id === 'skill-navision' && !this.skillCollected) {
          if (input.justPressed('interact') || intersects(player, tr)) {
            this.skillCollected = true;
            audio.playCollect();
            onCollectSkill('Microsoft Navision');
            onShowDialogue('SKILL UNLOCKED', [
              'You acquired: Microsoft Navision proficiency!',
              'Enterprise ledger reconciliation added to skills bar.',
            ]);
          }
        } else if (tr.id === 'supervisor-chat' && input.justPressed('interact')) {
          onShowDialogue('SUPERVISOR', [
            'Welcome to Cerno, Vivek!',
            'Pick up the falling statements and match them to the correct Navision ledger.',
          ]);
        } else if (tr.id === 'exit-door' && input.justPressed('interact')) {
          if (this.doorOpen || this.challengeWon) {
            audio.playDoorOpen();
            onOpenCard();
          } else {
            audio.playError();
            onShowDialogue('DOOR LOCKED', [
              `Match ${this.targetScore - this.score} more statement(s) with Navision to unlock!`,
            ]);
          }
        }
      }
    }
  }

  private spawnStatement() {
    const isDebit = Math.random() > 0.5;
    const label = isDebit ? 'INVOICE PMT' : 'BANK FEE';
    this.statements.push({
      id: 'stmt-' + Math.random().toString(36).substring(2, 7),
      x: 420 + Math.random() * 260,
      y: 40,
      vy: 45, // Slow falling float
      label,
      targetLedger: isDebit ? 'DEBIT' : 'CREDIT',
      active: true,
    });
  }

  render(renderer: PixelRenderer, player: Player) {
    // Chapter 1 Game Boy 4-Color Palette:
    // Darkest: #0f380f, Dark: #306230, Light: #8bac0f, Lightest: #9bbc0f

    // 1. Sky & Backdrop (Game Boy background)
    renderer.clear('#9bbc0f');

    // 2. Distant St. Leonards Buildings (Parallax layer 1)
    for (let i = 0; i < 10; i++) {
      const bx = i * 140 - (player.x * 0.15) % 140;
      renderer.drawRect(bx, 110, 80, 120, '#8bac0f');
      // Windows
      for (let w = 0; w < 4; w++) {
        for (let wy = 0; wy < 6; wy++) {
          renderer.drawRect(bx + 12 + w * 16, 120 + wy * 14, 8, 8, '#9bbc0f');
        }
      }
    }

    // 3. Cerno Office Building Facade & Interior Transition
    const officeStartX = 240;
    renderer.drawRect(officeStartX, 60, 960, 170, '#8bac0f');
    renderer.drawStrokeRect(officeStartX, 60, 960, 170, '#306230', 2);

    // Office Sign
    renderer.drawRect(officeStartX + 20, 72, 220, 24, '#306230');
    renderer.drawText('CERNO - ST LEONARDS (2013)', officeStartX + 28, 80, '#9bbc0f', 1);

    // 4. Ground floor
    renderer.drawRect(0, 230, this.width, 40, '#306230');
    // Ground detail line
    renderer.drawRect(0, 230, this.width, 3, '#0f380f');

    // 5. Desks & Shelves
    for (const plat of this.platforms) {
      if (plat.type === 'desk') {
        renderer.drawSprite(SPRITE_OFFICE_DESK.matrix, plat.x, plat.y, this.gbPalette);
      } else if (plat.type === 'shelf') {
        renderer.drawRect(plat.x, plat.y, plat.w, plat.h, '#306230');
        renderer.drawStrokeRect(plat.x, plat.y, plat.w, plat.h, '#0f380f', 1);
        renderer.drawText('RECORDS', plat.x + 10, plat.y - 12, '#0f380f', 1);
      }
    }

    // 6. Supervisor NPC
    renderer.drawSprite(SPRITE_COWORKER.matrix, 265, 210, this.gbPalette);
    renderer.drawText('SUPERVISOR', 255, 196, '#0f380f', 0.8);

    // 7. Navision Terminals
    for (const term of this.terminals) {
      renderer.drawSprite(SPRITE_NAVISION_TERMINAL.matrix, term.x, term.y, this.gbPalette);
      renderer.drawRect(term.x - 8, term.y - 14, 34, 10, '#0f380f');
      renderer.drawText(term.type === 'DEBIT' ? 'DR LEDGER' : 'CR LEDGER', term.x - 6, term.y - 12, '#9bbc0f', 0.7);
    }

    // 8. Skill Pickup (Navision Disk)
    if (!this.skillCollected) {
      renderer.drawSprite(SPRITE_SKILL_PICKUP.matrix, 835, 154, this.gbPalette);
      renderer.drawText('NAVISION', 825, 142, '#0f380f', 0.8);
    }

    // 9. Falling Statement Sheets
    for (const stmt of this.statements) {
      if (!stmt.active) continue;
      renderer.drawSprite(SPRITE_BANK_STATEMENT.matrix, stmt.x, stmt.y, this.gbPalette);
      // Floating label
      renderer.drawRect(stmt.x - 14, stmt.y - 10, 40, 9, '#0f380f');
      renderer.drawText(stmt.targetLedger === 'DEBIT' ? 'INVOICE' : 'FEES', stmt.x - 12, stmt.y - 8, '#9bbc0f', 0.7);
    }

    // 10. Exit Door
    renderer.drawSprite(SPRITE_EXIT_DOOR.matrix, 1080, 202, this.gbPalette);
    renderer.drawText(
      this.doorOpen ? '2015 [OPEN]' : '2015 [LOCKED]',
      1064,
      190,
      this.doorOpen ? '#0f380f' : '#306230',
      0.8
    );

    // 11. Challenge Progress HUD in Game Boy Frame
    this.renderChapterHUD(renderer);
  }

  private renderChapterHUD(renderer: PixelRenderer) {
    // Floating challenge status banner
    renderer.drawRect(12, 12, 160, 24, '#0f380f');
    renderer.drawStrokeRect(12, 12, 160, 24, '#306230', 1);

    renderer.drawText('CH 1: CERNO INTERN', 18, 16, '#9bbc0f', 0.9);
    renderer.drawText(`RECONCILED: ${this.score}/${this.targetScore}`, 18, 25, '#8bac0f', 0.8);
  }
}
