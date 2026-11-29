/**
 * ch7-data.ts
 *
 * Chapter 7: 2023–Present Data Manager, Consortio Group.
 * Neon cyberpunk cloudscape aesthetic.
 * Ability: Parachute Data Glide — leap from tower and float through data streams.
 * Challenge: BigQuery Stream Glide — catch 7 streaming BigQuery SQL packets.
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

export interface DataStreamPacket {
  id: string;
  x: number;
  y: number;
  label: string;
  collected: boolean;
}

export class Chapter7Data {
  public width = 1700;
  public height = 270;
  public platforms: Platform[] = [];
  public triggers: TriggerZone[] = [];

  public score = 0;
  public targetScore = 7;
  public challengeWon = false;
  public doorOpen = false;
  public skillCollected = false;
  public packets: DataStreamPacket[] = [];

  constructor() {
    this.buildLevel();
  }

  buildLevel() {
    this.platforms = [
      { x: 0, y: 230, w: 1700, h: 40, type: 'ground' },

      // Analytics Tower Launchpad (x: 80 - 240, high elevation y = 90)
      { x: 60, y: 90, w: 140, h: 140 }, // Tall launch tower
      { x: 60, y: 80, w: 140, h: 10, isOneWay: true },

      // Floating cloud platforms along the data stream
      { x: 300, y: 130, w: 100, h: 10, isOneWay: true },
      { x: 480, y: 155, w: 110, h: 10, isOneWay: true },
      { x: 680, y: 140, w: 120, h: 10, isOneWay: true },
      { x: 890, y: 165, w: 110, h: 10, isOneWay: true },
      { x: 1090, y: 145, w: 120, h: 10, isOneWay: true },
      { x: 1300, y: 175, w: 110, h: 10, isOneWay: true },
    ];

    // 7 BigQuery SQL streaming packets in the air
    this.packets = [
      { id: 'pkt-1', x: 260, y: 105, label: 'SQL QUERY', collected: false },
      { id: 'pkt-2', x: 420, y: 125, label: 'BIGQUERY LAKE', collected: false },
      { id: 'pkt-3', x: 610, y: 110, label: 'DATA MODEL', collected: false },
      { id: 'pkt-4', x: 800, y: 135, label: 'ETL PIPELINE', collected: false },
      { id: 'pkt-5', x: 1010, y: 120, label: 'KPI AGGREGATION', collected: false },
      { id: 'pkt-6', x: 1210, y: 145, label: 'REALTIME STREAM', collected: false },
      { id: 'pkt-7', x: 1420, y: 155, label: 'LOOKER DASHBOARD', collected: false },
    ];

    this.triggers = [
      { id: 'skill-bigquery', x: 1350, y: 155, w: 16, h: 16, label: 'COLLECT: BIGQUERY/LOOKER' },
      { id: 'exit-door', x: 1580, y: 190, w: 30, h: 40, label: 'ENTER: MODERN ERA (2024+)' },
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
    if (player.mode !== 'PARACHUTE') {
      player.setMode('PARACHUTE');
    }

    // Packet collection
    for (const pkt of this.packets) {
      if (pkt.collected) continue;
      if (intersects(player, { x: pkt.x - 8, y: pkt.y - 8, w: 24, h: 24 })) {
        pkt.collected = true;
        this.score++;
        audio.playMatchSuccess();

        if (this.score >= this.targetScore && !this.challengeWon) {
          this.challengeWon = true;
          this.doorOpen = true;
          audio.playDoorOpen();
          onShowDialogue('CHIEF DATA OFFICER', [
            'All BigQuery streams connected live to Looker Studio!',
            'Over 100 enterprise dashboards deployed. Head into the Modern Era!',
          ]);
        }
      }
    }

    // Triggers
    for (const tr of this.triggers) {
      if (intersects(player, tr)) {
        if (tr.id === 'skill-bigquery' && !this.skillCollected) {
          this.skillCollected = true;
          audio.playCollect();
          onCollectSkill('Google BigQuery & Looker Studio');
          onShowDialogue('SKILL UNLOCKED', [
            'Skill acquired: Google BigQuery & Looker Studio Architecture!',
            'Architected scalable cloud data warehouses and executive dashboards.',
          ]);
        } else if (tr.id === 'exit-door' && input.justPressed('interact')) {
          if (this.doorOpen || this.challengeWon) {
            audio.playDoorOpen();
            onOpenCard();
          } else {
            audio.playError();
            onShowDialogue('DATA PIPELINE PENDING', [
              `Catch ${this.targetScore - this.score} more BigQuery data stream node(s)! (Hold Space in air to parachute glide)`,
            ]);
          }
        }
      }
    }
  }

  render(renderer: PixelRenderer, player: Player) {
    // Neon Cyberpunk Sky
    renderer.clear('#0a0a1f');

    // Floating Looker Studio Dashboard Holograms in the sky
    for (let i = 0; i < 14; i++) {
      const hx = i * 130 - (player.x * 0.1) % 130;
      renderer.drawRect(hx, 60, 90, 50, '#100a2b');
      renderer.drawStrokeRect(hx, 60, 90, 50, '#7928ca', 1);
      // Dashboard bars / charts
      renderer.drawRect(hx + 10, 75, 12, 25, '#00f6ff');
      renderer.drawRect(hx + 28, 70, 12, 30, '#ff0080');
      renderer.drawRect(hx + 46, 80, 12, 20, '#79ffe1');
      renderer.drawRect(hx + 64, 66, 12, 34, '#00dfd8');
    }

    // Header sign
    renderer.drawRect(180, 30, 310, 24, '#050510');
    renderer.drawText('BIGQUERY & LOOKER DATA CLOUD (2023)', 188, 38, '#00f6ff', 1);

    // Ground
    renderer.drawRect(0, 230, this.width, 40, '#050510');
    renderer.drawRect(0, 230, this.width, 2, '#00f6ff');

    // Launch tower & cloud platforms
    for (const plat of this.platforms) {
      renderer.drawRect(plat.x, plat.y, plat.w, plat.h, '#1e0854');
      renderer.drawStrokeRect(plat.x, plat.y, plat.w, plat.h, '#00f6ff', 1);
    }

    // Streaming data nodes
    for (const pkt of this.packets) {
      if (pkt.collected) continue;
      renderer.drawRect(pkt.x, pkt.y, 14, 14, '#00f6ff');
      renderer.drawRect(pkt.x + 3, pkt.y + 3, 8, 8, '#79ffe1');
      renderer.drawText(pkt.label, pkt.x - 14, pkt.y - 10, '#00f6ff', 0.65);
    }

    // Skill Pickup
    if (!this.skillCollected) {
      renderer.drawSprite(SPRITE_SKILL_PICKUP.matrix, 1350, 155, {
        'S': '#00f6ff',
        'L': '#ffffff',
      });
      renderer.drawText('BIGQUERY', 1338, 142, '#ffffff', 0.8);
    }

    // Exit Door
    renderer.drawSprite(SPRITE_EXIT_DOOR.matrix, 1580, 192, {
      'F': '#1e0854',
      'D': '#050510',
      'K': '#00f6ff',
    });
    renderer.drawText(
      this.doorOpen ? 'NOW [OPEN]' : 'NOW [LOCKED]',
      1555,
      180,
      this.doorOpen ? '#00f6ff' : '#ff0080',
      0.8
    );

    // Chapter HUD
    renderer.drawRect(12, 12, 230, 24, '#050510');
    renderer.drawStrokeRect(12, 12, 230, 24, '#00f6ff', 1);
    renderer.drawText('CH 7: DATA MANAGER (2023)', 18, 16, '#00f6ff', 0.9);
    renderer.drawText(`BIGQUERY NODES: ${this.score}/${this.targetScore} [SPACE=GLIDE]`, 18, 25, '#79ffe1', 0.75);
  }
}
