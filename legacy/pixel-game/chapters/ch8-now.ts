/**
 * ch8-now.ts
 *
 * Chapter 8: Present Day — Automated Solutions & Micro-Apps Specialist.
 * Hyper-vibrant future neon aesthetic.
 * Tool unlocked: Agentic Architect Jetpack (Free Flight)!
 * Side Areas: Education Quad, Skills Hub, Hobbies Arcade, Achievements Grand Tower.
 * Challenge: Agentic Workflow Synthesis — deploy 3 agentic micro-solutions!
 */

import { Platform, TriggerZone, intersects } from '../engine/physics';
import { Player } from '../player/player';
import { PixelRenderer } from '../engine/renderer';
import { AudioManager } from '../engine/audio';
import { InputManager } from '../engine/input';
import {
  SPRITE_SKILL_PICKUP,
  SPRITE_AGENT_CORE,
} from '../sprites/index';

export interface AgentCoreItem {
  id: string;
  x: number;
  y: number;
  title: string;
  subtitle: string;
  collected: boolean;
}

export class Chapter8Now {
  public width = 2000;
  public height = 270;
  public platforms: Platform[] = [];
  public triggers: TriggerZone[] = [];

  public score = 0;
  public targetScore = 3;
  public challengeWon = false;
  public beaconActive = false;
  public skillCollected = false;

  public agentCores: AgentCoreItem[] = [];

  constructor() {
    this.buildLevel();
  }

  buildLevel() {
    this.platforms = [
      // Ground promenade
      { x: 0, y: 230, w: 2000, h: 40, type: 'ground' },

      // Education Quad Building (x: 200 - 380)
      { x: 220, y: 170, w: 140, h: 60 },
      { x: 220, y: 160, w: 140, h: 10, isOneWay: true },

      // Micro-App Agentic Workshop (x: 520 - 740)
      { x: 540, y: 140, w: 160, h: 90 },
      { x: 540, y: 130, w: 160, h: 10, isOneWay: true },

      // Hobbies & Arcade Pavilion (x: 900 - 1100)
      { x: 920, y: 160, w: 150, h: 70 },
      { x: 920, y: 150, w: 150, h: 10, isOneWay: true },

      // Achievements Grand Tower (x: 1300 - 1500)
      { x: 1320, y: 110, w: 160, h: 120 },
      { x: 1320, y: 100, w: 160, h: 10, isOneWay: true },

      // Final Career Beacon Altar (x: 1700 - 1900)
      { x: 1720, y: 150, w: 140, h: 80 },
      { x: 1720, y: 140, w: 140, h: 10, isOneWay: true },
    ];

    // 3 Agentic cores representing Vivek's actual daily work
    this.agentCores = [
      {
        id: 'core-agentic-apps',
        x: 600,
        y: 105,
        title: 'AGENTIC WORKFLOWS',
        subtitle: 'Internal Micro-Apps',
        collected: false,
      },
      {
        id: 'core-data-solutions',
        x: 1000,
        y: 125,
        title: 'AUTOMATED DATA',
        subtitle: 'Enterprise Solutions',
        collected: false,
      },
      {
        id: 'core-finance-payments',
        x: 1400,
        y: 75,
        title: 'MONTH-END & PAYMENTS',
        subtitle: '3rd-Party Clearing',
        collected: false,
      },
    ];

    this.triggers = [
      // Education inspection
      {
        id: 'trigger-education',
        x: 270,
        y: 130,
        w: 40,
        h: 40,
        label: 'CAMPUS: TAFE 2013 & UNSW 2020',
      },
      // Hobbies inspection
      {
        id: 'trigger-hobbies',
        x: 970,
        y: 120,
        w: 40,
        h: 40,
        label: 'ARCADE: CODING, HIKING & CHESS',
      },
      // Skill pickup
      {
        id: 'skill-agentic',
        x: 740,
        y: 210,
        w: 16,
        h: 16,
        label: 'COLLECT: AGENTIC AI SKILL',
      },
      // Beacon activation
      {
        id: 'beacon-terminal',
        x: 1770,
        y: 110,
        w: 40,
        h: 40,
        label: 'ACTIVATE: CAREER BEACON (E)',
      },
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
    if (player.mode !== 'BUILDER') {
      player.setMode('BUILDER');
    }

    // Agentic cores collection
    for (const core of this.agentCores) {
      if (core.collected) continue;
      if (intersects(player, { x: core.x - 10, y: core.y - 10, w: 32, h: 32 })) {
        core.collected = true;
        this.score++;
        audio.playMatchSuccess();

        onShowDialogue(core.title, [
          `Deployed: ${core.subtitle}!`,
          'Synthesizing agentic micro-apps and financial automation.',
        ]);

        if (this.score >= this.targetScore && !this.challengeWon) {
          this.challengeWon = true;
          this.beaconActive = true;
          audio.playDoorOpen();
        }
      }
    }

    // Triggers
    for (const tr of this.triggers) {
      if (intersects(player, tr)) {
        if (tr.id === 'skill-agentic' && !this.skillCollected) {
          this.skillCollected = true;
          audio.playCollect();
          onCollectSkill('Agentic AI & Micro-Apps');
          onShowDialogue('SKILL UNLOCKED', [
            'Skill acquired: Agentic Workflows & Micro-App Solutions!',
            'Building autonomous business tools and automated data pipelines.',
          ]);
        } else if (tr.id === 'trigger-education' && input.justPressed('interact')) {
          onShowDialogue('EDUCATION QUAD', [
            'Sydney TAFE (2013): Diploma in Accounting.',
            'UNSW (2020): Business Analytics Short Course.',
          ]);
        } else if (tr.id === 'trigger-hobbies' && input.justPressed('interact')) {
          onShowDialogue('HOBBIES PAVILION', [
            'Creative coding, Sydney bushwalking & national parks.',
            'Landscape photography and strategic board games with friends.',
          ]);
        } else if (tr.id === 'beacon-terminal' && input.justPressed('interact')) {
          if (this.beaconActive) {
            audio.playDoorOpen();
            onOpenCard();
          } else {
            audio.playError();
            onShowDialogue('BEACON POWER LOW', [
              `Deploy all 3 agentic cores across the campus to activate the beacon! (${this.score}/${this.targetScore})`,
            ]);
          }
        }
      }
    }
  }

  render(renderer: PixelRenderer, player: Player) {
    // Hyper-vibrant Future Neon Sky
    renderer.clear('#020024');

    // Distant cyber structures & beacon rays
    for (let i = 0; i < 18; i++) {
      const bx = i * 120 - (player.x * 0.1) % 120;
      renderer.drawRect(bx, 60, 80, 170, '#090979');
      for (let wy = 0; wy < 6; wy++) {
        renderer.drawRect(bx + 10, 75 + wy * 20, 14, 12, '#00d4ff');
        renderer.drawRect(bx + 35, 75 + wy * 20, 14, 12, '#38f8d4');
        renderer.drawRect(bx + 60, 75 + wy * 20, 10, 12, '#ff007f');
      }
    }

    // Sky banner
    renderer.drawRect(180, 20, 320, 24, '#000000');
    renderer.drawText('PRESENT DAY: AGENTIC WORKFLOWS (2024+)', 188, 28, '#38f8d4', 1);

    // Ground promenade
    renderer.drawRect(0, 230, this.width, 40, '#000000');
    renderer.drawRect(0, 230, this.width, 2, '#38f8d4');

    // Buildings & platforms
    for (const plat of this.platforms) {
      renderer.drawRect(plat.x, plat.y, plat.w, plat.h, '#090979');
      renderer.drawStrokeRect(plat.x, plat.y, plat.w, plat.h, '#00d4ff', 1);
    }

    // Building labels
    renderer.drawText('EDUCATION QUAD', 235, 146, '#ffe600', 0.8);
    renderer.drawText('MICRO-APPS LAB', 560, 116, '#38f8d4', 0.8);
    renderer.drawText('HOBBIES PAVILION', 935, 136, '#ff007f', 0.8);
    renderer.drawText('ACHIEVEMENTS TOWER', 1330, 86, '#00d4ff', 0.8);
    renderer.drawText('CAREER BEACON', 1740, 126, '#38f8d4', 0.8);

    // Agentic Cores
    for (const core of this.agentCores) {
      if (core.collected) continue;
      renderer.drawSprite(SPRITE_AGENT_CORE.matrix, core.x, core.y, {
        'A': '#00d4ff',
        'E': '#38f8d4',
        'G': '#ffffff',
      });
      renderer.drawText(core.title, core.x - 20, core.y - 12, '#38f8d4', 0.7);
    }

    // Skill Pickup
    if (!this.skillCollected) {
      renderer.drawSprite(SPRITE_SKILL_PICKUP.matrix, 740, 210, {
        'S': '#38f8d4',
        'L': '#ffffff',
      });
      renderer.drawText('AGENT AI', 730, 198, '#ffffff', 0.8);
    }

    // Final Beacon Hologram
    if (this.beaconActive) {
      renderer.drawRect(1785, 20, 8, 120, '#38f8d4');
      renderer.drawRect(1775, 40, 28, 4, '#ff007f');
      renderer.drawText('QUEST COMPLETE!', 1745, 10, '#ffe600', 1);
    }

    // Chapter HUD
    renderer.drawRect(12, 12, 240, 24, '#000000');
    renderer.drawStrokeRect(12, 12, 240, 24, '#38f8d4', 1);
    renderer.drawText('CH 8: AGENTIC SOLUTIONS (NOW)', 18, 16, '#38f8d4', 0.9);
    renderer.drawText(`CORES DEPLOYED: ${this.score}/${this.targetScore} [JETPACK ACTIVE]`, 18, 25, '#ffe600', 0.75);
  }
}
