/**
 * rashaysSpace.ts
 *
 * Walkable GTA-style indoor workplace environment for RASHAYS Dining HQ (2015-18).
 * Features:
 * - 5 interlinked rooms: Reception Lobby, Finance Office, Central Production Kitchen,
 *   Warehouse Logistics Dock, and Staff Breakroom.
 * - Staff NPCs with GTA-style dialogue cards:
 *   - Head Chef Marco (Central Kitchen)
 *   - Franchise Ops Manager Sarah (Lobby)
 *   - Logistics Supervisor Dave (Warehouse Dock)
 *   - Receptionist Chloe (Front Desk)
 * - Interactive Stations:
 *   - Vivek's Payroll Desk (100+ Staff Restaurant Award Pay Run)
 *   - Chef's Tasting Bench (Restores HP + Speed Boost)
 *   - Franchise Freight Logistics Board (+500 pts)
 *   - Coffee Machine (Speed Boost)
 *   - Exit Doors back to arcade street
 */

import { RetroChiptuneAudio } from './audio';

export interface StaffNPC {
  id: string;
  name: string;
  role: string;
  avatar: string;
  color: string;
  x: number;
  y: number;
  dialogueIndex: number;
  dialogues: string[];
}

export interface InteractiveStation {
  id: string;
  title: string;
  actionText: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  used: boolean;
}

export class RashaysSpace {
  public isCompleted = false;
  public totalScoreEarned = 0;
  private audio: RetroChiptuneAudio;

  // Space dimensions
  public readonly mapW = 800;
  public readonly mapH = 540;

  // Player state inside HQ
  public player = {
    x: 400,
    y: 460, // Starts inside reception lobby near entrance
    w: 24,
    h: 36,
    vx: 0,
    vy: 0,
    speed: 190,
    baseSpeed: 190,
    speedBoostTimer: 0,
    facingLeft: false,
    isMoving: false,
  };

  // Staff NPCs
  public readonly npcs: StaffNPC[] = [
    {
      id: 'chloe',
      name: 'Chloe',
      role: 'HQ Receptionist',
      avatar: '👩‍💼',
      color: '#f43f5e',
      x: 395,
      y: 380,
      dialogueIndex: 0,
      dialogues: [
        "Welcome to RASHAYS Head Office, Vivek! Franchise owners from Liverpool and Penrith called earlier.",
        "They're coming by this afternoon for the quarterly payroll & labor cost review.",
        "Your weekly roster forecasts have made store managers so much more organized!",
      ],
    },
    {
      id: 'marco',
      name: 'Chef Marco',
      role: 'Executive Central Chef',
      avatar: '👨‍🍳',
      color: '#ef4444',
      x: 340,
      y: 120,
      dialogueIndex: 0,
      dialogues: [
        "G'day Vivek! We prepped 4,000 signature chicken schnitzels & basting sauce for all 30 NSW venues today.",
        "Sunday penalty rates under the Restaurant Award can get tricky—make sure those kitchen roster timesheets balance!",
        "Don't forget to grab some fresh schnitzel from the tasting bench over there—it'll give you a boost!",
      ],
    },
    {
      id: 'sarah',
      name: 'Sarah',
      role: 'Franchise Operations Manager',
      avatar: '👩‍💻',
      color: '#3b82f6',
      x: 240,
      y: 400,
      dialogueIndex: 0,
      dialogues: [
        "Vivek, your custom Excel labor forecasting models saved our venue managers big time this week!",
        "Parramatta and Darling Harbour venues hit their revenue targets by rostering floor staff accurately during peak dinner rushes.",
        "The executives were really impressed by your zero-discrepancy payroll record.",
      ],
    },
    {
      id: 'dave',
      name: 'Dave',
      role: 'Warehouse Logistics Supervisor',
      avatar: '👷‍♂️',
      color: '#f59e0b',
      x: 650,
      y: 270,
      dialogueIndex: 0,
      dialogues: [
        "Overnight refrigerated delivery trucks are rolling out to 25 franchise restaurants across Sydney and Newcastle.",
        "Night shift logistics driver overtime is already reconciled on your desk. Top work, mate!",
        "Check out the freight board—all 30 franchise deliveries are running right on schedule.",
      ],
    },
  ];

  // Interactive Stations
  public stations: InteractiveStation[] = [
    {
      id: 'payroll-desk',
      title: "Vivek's Payroll Terminal",
      actionText: 'PROCESS 100+ STAFF PAYROLL',
      x: 100,
      y: 270,
      w: 64,
      h: 46,
      color: '#f59e0b',
      used: false,
    },
    {
      id: 'tasting-bench',
      title: "Chef's Tasting Bench",
      actionText: 'SAMPLE RASHAYS CHICKEN',
      x: 230,
      y: 150,
      w: 54,
      h: 36,
      color: '#ef4444',
      used: false,
    },
    {
      id: 'logistics-board',
      title: 'Franchise Freight Board',
      actionText: 'INSPECT STORE SHIPMENTS',
      x: 610,
      y: 140,
      w: 50,
      h: 32,
      color: '#3b82f6',
      used: false,
    },
    {
      id: 'coffee-machine',
      title: 'Staff Espresso Bar',
      actionText: 'BREW ESPRESSO',
      x: 450,
      y: 260,
      w: 36,
      h: 30,
      color: '#10b981',
      used: false,
    },
  ];

  // Active dialogue modal state
  public activeDialogue: {
    npc: StaffNPC;
    text: string;
  } | null = null;

  // Active Payroll mini-task overlay state
  public isPayrollModalOpen = false;
  public payrollSubStep = 0; // 0 = Reviewing award rates, 1 = Approved EFT run

  // Floating notifications & feedback
  private feedbackText: { text: string; color: string; timer: number; y: number } | null = null;
  private animTime = 0;

  // External hooks
  public onHealPlayer: () => void = () => {};
  public onExit: (earnedScore: number, isFinished: boolean) => void = () => {};

  constructor(audio: RetroChiptuneAudio) {
    this.audio = audio;
  }

  public reset() {
    this.player.x = 400;
    this.player.y = 460;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.speed = this.player.baseSpeed;
    this.player.speedBoostTimer = 0;
    this.activeDialogue = null;
    this.isPayrollModalOpen = false;
    this.payrollSubStep = 0;
    this.feedbackText = null;
    this.animTime = 0;
  }

  public update(dt: number, keys: { left: boolean; right: boolean; up: boolean; down: boolean }) {
    this.animTime += dt;

    // Speed boost countdown
    if (this.player.speedBoostTimer > 0) {
      this.player.speedBoostTimer -= dt;
      if (this.player.speedBoostTimer <= 0) {
        this.player.speed = this.player.baseSpeed;
      }
    }

    // Feedback message timer
    if (this.feedbackText) {
      this.feedbackText.timer -= dt;
      this.feedbackText.y -= dt * 25;
      if (this.feedbackText.timer <= 0) {
        this.feedbackText = null;
      }
    }

    // If dialogue or payroll modal is open, pause movement
    if (this.activeDialogue || this.isPayrollModalOpen) {
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.isMoving = false;
      return;
    }

    // Movement Physics
    this.player.vx = 0;
    this.player.vy = 0;

    if (keys.left) {
      this.player.vx = -this.player.speed;
      this.player.facingLeft = true;
    } else if (keys.right) {
      this.player.vx = this.player.speed;
      this.player.facingLeft = false;
    }

    if (keys.up) {
      this.player.vy = -this.player.speed;
    } else if (keys.down) {
      this.player.vy = this.player.speed;
    }

    // Normalize diagonal speed
    if (this.player.vx !== 0 && this.player.vy !== 0) {
      this.player.vx *= 0.7071;
      this.player.vy *= 0.7071;
    }

    this.player.x += this.player.vx * dt;
    this.player.y += this.player.vy * dt;
    this.player.isMoving = this.player.vx !== 0 || this.player.vy !== 0;

    // Room Boundaries & Wall Collision
    this.applyBoundaryCollisions();

    // Check Exit Doorway (Bottom of Reception: x: 360..440, y > 510)
    if (this.player.x >= 360 && this.player.x <= 440 && this.player.y >= 510) {
      this.onExit(this.totalScoreEarned, this.isCompleted);
    }
  }

  private applyBoundaryCollisions() {
    // Outer walls
    const minX = 40;
    const maxX = this.mapW - 40;
    const minY = 50;
    const maxY = this.mapH - 30;

    this.player.x = Math.max(minX, Math.min(maxX, this.player.x));
    this.player.y = Math.max(minY, Math.min(maxY, this.player.y));
  }

  // --- INTERACTION CHECKS ---

  public getNearbyNPC(): StaffNPC | null {
    for (const npc of this.npcs) {
      const dx = this.player.x - npc.x;
      const dy = this.player.y - npc.y;
      if (Math.hypot(dx, dy) < 55) {
        return npc;
      }
    }
    return null;
  }

  public getNearbyStation(): InteractiveStation | null {
    for (const st of this.stations) {
      const cx = st.x + st.w / 2;
      const cy = st.y + st.h / 2;
      const dx = this.player.x - cx;
      const dy = this.player.y - cy;
      if (Math.hypot(dx, dy) < 55) {
        return st;
      }
    }
    return null;
  }

  public interact() {
    // 1. If dialogue is active, advance or close it
    if (this.activeDialogue) {
      const npc = this.activeDialogue.npc;
      npc.dialogueIndex++;
      if (npc.dialogueIndex < npc.dialogues.length) {
        this.activeDialogue.text = npc.dialogues[npc.dialogueIndex];
        this.audio.playTalkChime();
      } else {
        this.activeDialogue = null;
        npc.dialogueIndex = 0;
      }
      return;
    }

    // 2. If payroll modal is open, advance or close it
    if (this.isPayrollModalOpen) {
      if (this.payrollSubStep === 0) {
        this.payrollSubStep = 1;
        this.totalScoreEarned += 1500;
        this.isCompleted = true;
        this.audio.playTerminalChime();
        this.audio.playVictory();
        this.feedbackText = {
          text: '🏆 +1,500 PTS: 100+ STAFF PAYROLL PROCESSED!',
          color: '#fbbf24',
          timer: 2.2,
          y: 0,
        };
      } else {
        this.isPayrollModalOpen = false;
        this.payrollSubStep = 0;
      }
      return;
    }

    // 3. Check for nearby NPC to talk to
    const nearbyNPC = this.getNearbyNPC();
    if (nearbyNPC) {
      this.audio.playTalkChime();
      this.activeDialogue = {
        npc: nearbyNPC,
        text: nearbyNPC.dialogues[nearbyNPC.dialogueIndex],
      };
      return;
    }

    // 4. Check for nearby Station to interact with
    const nearbyStation = this.getNearbyStation();
    if (nearbyStation) {
      this.activateStation(nearbyStation);
      return;
    }
  }

  private activateStation(st: InteractiveStation) {
    if (st.id === 'payroll-desk') {
      this.isPayrollModalOpen = true;
      this.payrollSubStep = 0;
      this.audio.playMouseClick();
    } else if (st.id === 'tasting-bench') {
      this.audio.playCookingSizzle();
      this.player.speed = 260; // Speed boost
      this.player.speedBoostTimer = 10;
      this.onHealPlayer();
      st.used = true;
      this.feedbackText = {
        text: '🍗 HEALTH RESTORED & SPEED BOOST (10s)!',
        color: '#22c55e',
        timer: 2.0,
        y: 0,
      };
    } else if (st.id === 'coffee-machine') {
      this.audio.playCoffeeBrew();
      this.player.speed = 260;
      this.player.speedBoostTimer = 12;
      this.feedbackText = {
        text: '☕ ESPRESSO BREWED: SPEED BOOST (12s)!',
        color: '#10b981',
        timer: 2.0,
        y: 0,
      };
    } else if (st.id === 'logistics-board') {
      this.audio.playMouseClick();
      if (!st.used) {
        st.used = true;
        this.totalScoreEarned += 500;
        this.feedbackText = {
          text: '📋 +500 PTS: 30 FRANCHISE SHIPMENTS VERIFIED!',
          color: '#38bdf8',
          timer: 2.0,
          y: 0,
        };
      } else {
        this.feedbackText = {
          text: '✔ ALL FRANCHISE DELIVERIES ON SCHEDULE',
          color: '#38bdf8',
          timer: 1.5,
          y: 0,
        };
      }
    }
  }

  public handleKey(key: string): boolean {
    const k = key.toLowerCase();
    if (k === 'escape') {
      if (this.activeDialogue) {
        this.activeDialogue = null;
        return true;
      }
      if (this.isPayrollModalOpen) {
        this.isPayrollModalOpen = false;
        return true;
      }
      this.onExit(this.totalScoreEarned, this.isCompleted);
      return true;
    }

    if (k === 'e' || k === ' ' || k === 'enter' || k === 'j') {
      this.interact();
      return true;
    }

    return false;
  }

  public handleClick(x: number, y: number): boolean {
    if (this.activeDialogue || this.isPayrollModalOpen) {
      this.interact();
      return true;
    }

    // Tap/Click to walk or interact
    const nearbyNPC = this.getNearbyNPC();
    const nearbyStation = this.getNearbyStation();
    if (nearbyNPC || nearbyStation) {
      this.interact();
      return true;
    }

    // Move player toward click
    this.player.x = Math.max(50, Math.min(this.mapW - 50, x));
    this.player.y = Math.max(60, Math.min(this.mapH - 40, y));
    return true;
  }

  // --- RENDERING ---

  public render(ctx: CanvasRenderingContext2D, width: number, height: number) {
    ctx.save();

    // Scale and center map to viewport
    const scale = Math.min(width / this.mapW, height / this.mapH);
    const offsetX = (width - this.mapW * scale) / 2;
    const offsetY = (height - this.mapH * scale) / 2;

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // 1. FLOOR PLAN & ROOMS
    this.renderFloorplan(ctx);

    // 2. WALLS & ROOM LABELS
    this.renderWallsAndSignage(ctx);

    // 3. INTERACTIVE STATIONS & FURNITURE
    this.renderStationsAndFurniture(ctx);

    // 4. STAFF NPCs
    this.renderStaffNPCs(ctx);

    // 5. PLAYER (VIVEK)
    this.renderPlayer(ctx);

    // 6. PROXIMITY INTERACTION PROMPTS
    this.renderProximityPrompts(ctx);

    // 7. GTA DIALOGUE CARD OVERLAY
    if (this.activeDialogue) {
      this.renderDialogueCard(ctx);
    }

    // 8. PAYROLL RUN MODAL OVERLAY
    if (this.isPayrollModalOpen) {
      this.renderPayrollModal(ctx);
    }

    // 9. FLOATING FEEDBACK TEXT
    if (this.feedbackText) {
      ctx.save();
      ctx.font = '900 15px "Courier New", monospace';
      ctx.fillStyle = this.feedbackText.color;
      ctx.shadowColor = this.feedbackText.color;
      ctx.shadowBlur = 10;
      ctx.textAlign = 'center';
      ctx.fillText(this.feedbackText.text, this.mapW / 2, this.mapH / 2 + this.feedbackText.y);
      ctx.restore();
    }

    // 10. TOP STATUS BANNER
    this.renderTopBanner(ctx);

    ctx.restore();
  }

  private renderFloorplan(ctx: CanvasRenderingContext2D) {
    // Overall Base
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, this.mapW, this.mapH);

    // Room 1: Reception & Lobby (South: x: 180..620, y: 340..520)
    ctx.fillStyle = '#1e293b'; // Polished dark slate tile
    ctx.fillRect(180, 340, 440, 180);

    // Tile grid lines in lobby
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let lx = 180; lx <= 620; lx += 40) {
      ctx.beginPath();
      ctx.moveTo(lx, 340);
      ctx.lineTo(lx, 520);
      ctx.stroke();
    }
    for (let ly = 340; ly <= 520; ly += 40) {
      ctx.beginPath();
      ctx.moveTo(180, ly);
      ctx.lineTo(620, ly);
      ctx.stroke();
    }

    // Room 2: Finance & Payroll Office (West: x: 40..180, y: 220..520)
    ctx.fillStyle = '#0f172a'; // Corporate Navy carpet
    ctx.fillRect(40, 220, 140, 300);

    // Room 3: Central Production Kitchen (North: x: 180..520, y: 50..250)
    ctx.fillStyle = '#451a03'; // Warm terracotta quarry tile
    ctx.fillRect(180, 50, 340, 200);

    // Room 4: Central Warehouse Logistics Dock (East: x: 520..760, y: 50..460)
    ctx.fillStyle = '#334155'; // Industrial polished concrete
    ctx.fillRect(520, 50, 240, 410);

    // Room 5: Staff Breakroom & Amenities (Center: x: 180..520, y: 250..340)
    ctx.fillStyle = '#27170a'; // Timber oak parquet
    ctx.fillRect(180, 250, 340, 90);
  }

  private renderWallsAndSignage(ctx: CanvasRenderingContext2D) {
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;

    // Outer Perimeter Wall
    ctx.strokeRect(40, 50, this.mapW - 80, this.mapH - 70);

    // Internal Dividing Walls
    ctx.beginPath();
    // West office dividing wall with door gap
    ctx.moveTo(180, 220);
    ctx.lineTo(180, 310);
    ctx.moveTo(180, 370);
    ctx.lineTo(180, 520);

    // Kitchen dividing wall with door gap
    ctx.moveTo(180, 250);
    ctx.lineTo(320, 250);
    ctx.moveTo(380, 250);
    ctx.lineTo(520, 250);

    // Warehouse dividing wall with door gap
    ctx.moveTo(520, 50);
    ctx.lineTo(520, 190);
    ctx.moveTo(520, 250);
    ctx.lineTo(520, 460);

    // Breakroom to Lobby dividing wall with door gap
    ctx.moveTo(180, 340);
    ctx.lineTo(340, 340);
    ctx.moveTo(460, 340);
    ctx.lineTo(520, 340);
    ctx.stroke();

    // Signage: RASHAYS illuminated neon header in Reception
    ctx.font = '900 13px "Courier New", monospace';
    ctx.fillStyle = '#ef4444';
    ctx.textAlign = 'center';
    ctx.fillText('🍽️ RASHAYS CASUAL DINING — NSW HEADQUARTERS & CENTRAL KITCHEN', this.mapW / 2, 362);

    // Room Name Badges
    ctx.font = '700 9px monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('💼 FINANCE & PAYROLL OFFICE', 110, 238);
    ctx.fillText('🍳 CENTRAL PRODUCTION KITCHEN', 350, 70);
    ctx.fillText('📦 LOGISTICS & WAREHOUSE DEPOT', 640, 70);
    ctx.fillText('☕ STAFF BREAKROOM & ESPRESSO', 350, 268);

    // Double Exit Doors at Bottom of Reception
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(360, this.mapH - 26, 80, 16);
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(360, this.mapH - 26, 80, 16);

    ctx.font = '800 8.5px sans-serif';
    ctx.fillStyle = '#00f0ff';
    ctx.fillText('🚪 EXIT TO STREET', 400, this.mapH - 14);
  }

  private renderStationsAndFurniture(ctx: CanvasRenderingContext2D) {
    // 1. Reception Counter Desk (Lobby)
    ctx.fillStyle = '#475569';
    ctx.fillRect(350, 395, 90, 24);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(350, 395, 90, 24);
    ctx.fillStyle = '#fff';
    ctx.font = '700 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RECEPTION', 395, 410);

    // 2. Vivek's Payroll Desk (Finance Room)
    const stPay = this.stations[0];
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(stPay.x, stPay.y, stPay.w, stPay.h);
    ctx.strokeStyle = stPay.used ? '#10b981' : '#f59e0b';
    ctx.lineWidth = 2;
    ctx.strokeRect(stPay.x, stPay.y, stPay.w, stPay.h);

    // Dual monitors on desk
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(stPay.x + 8, stPay.y + 6, 20, 12);
    ctx.fillRect(stPay.x + 34, stPay.y + 6, 20, 12);

    ctx.font = '700 7.5px sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('PAYROLL DESK', stPay.x + stPay.w / 2, stPay.y + 32);

    // 3. Chef's Stainless Steel Tasting Bench (Kitchen)
    const stTaste = this.stations[1];
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(stTaste.x, stTaste.y, stTaste.w, stTaste.h);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.strokeRect(stTaste.x, stTaste.y, stTaste.w, stTaste.h);

    ctx.font = '700 7.5px sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('🍗 TASTING BENCH', stTaste.x + stTaste.w / 2, stTaste.y + 22);

    // Kitchen Commercial Stoves & Griddles
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(390, 90, 110, 40);
    ctx.strokeStyle = '#64748b';
    ctx.strokeRect(390, 90, 110, 40);

    // Burners & Steam
    for (let bx = 405; bx <= 485; bx += 26) {
      ctx.beginPath();
      ctx.arc(bx, 110, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#f97316';
      ctx.fill();
    }

    // 4. Warehouse Pallet Crates & Logistics Board (Warehouse)
    ctx.fillStyle = '#78350f';
    ctx.fillRect(680, 100, 50, 40);
    ctx.fillRect(680, 160, 50, 40);
    ctx.fillRect(680, 320, 50, 50);

    const stLog = this.stations[2];
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(stLog.x, stLog.y, stLog.w, stLog.h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(stLog.x, stLog.y, stLog.w, stLog.h);

    ctx.font = '700 7.5px sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('📦 FREIGHT', stLog.x + stLog.w / 2, stLog.y + 20);

    // Forklift (Warehouse)
    ctx.fillStyle = '#eab308';
    ctx.fillRect(570, 330, 44, 28);
    ctx.fillStyle = '#000';
    ctx.fillRect(614, 334, 16, 6);
    ctx.fillRect(614, 346, 16, 6);

    // 5. Espresso Machine & Dining Table (Breakroom)
    const stCoffee = this.stations[3];
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(stCoffee.x, stCoffee.y, stCoffee.w, stCoffee.h);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(stCoffee.x, stCoffee.y, stCoffee.w, stCoffee.h);

    ctx.font = '700 7px sans-serif';
    ctx.fillStyle = '#4ade80';
    ctx.fillText('☕ ESPRESSO', stCoffee.x + stCoffee.w / 2, stCoffee.y + 18);
  }

  private renderStaffNPCs(ctx: CanvasRenderingContext2D) {
    for (const npc of this.npcs) {
      // NPC Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.beginPath();
      ctx.ellipse(npc.x, npc.y + 14, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // NPC Body / Apron / Shirt
      ctx.fillStyle = npc.color;
      ctx.fillRect(npc.x - 8, npc.y - 12, 16, 22);

      // Head / Face
      ctx.beginPath();
      ctx.arc(npc.x, npc.y - 18, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#fed7aa';
      ctx.fill();

      // Emoji Avatar Icon above head
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(npc.avatar, npc.x, npc.y - 32);

      // Name label
      ctx.font = '800 8.5px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(npc.name, npc.x, npc.y + 26);
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.player;

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 16, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Player body (Blue jeans & burgundy/black jacket)
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(p.x - 9, p.y, 18, 14); // Legs

    ctx.fillStyle = '#831843';
    ctx.fillRect(p.x - 10, p.y - 14, 20, 16); // Torso

    // Head
    ctx.beginPath();
    ctx.arc(p.x, p.y - 20, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#fcd34d';
    ctx.fill();

    // Hair
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 23, 9, Math.PI, 0);
    ctx.fill();

    // Player name badge
    ctx.font = '800 9px monospace';
    ctx.fillStyle = '#00f0ff';
    ctx.textAlign = 'center';
    ctx.fillText('VIVEK (YOU)', p.x, p.y - 34);
  }

  private renderProximityPrompts(ctx: CanvasRenderingContext2D) {
    const nearbyNPC = this.getNearbyNPC();
    if (nearbyNPC && !this.activeDialogue) {
      const pulse = 1 + Math.sin(Date.now() * 0.01) * 0.1;
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(nearbyNPC.x - 60, nearbyNPC.y - 58, 120, 18);
      ctx.font = '900 9px sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(`[E] TALK TO ${nearbyNPC.name.toUpperCase()}`, nearbyNPC.x, nearbyNPC.y - 46);

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5 * pulse;
      ctx.strokeRect(nearbyNPC.x - 60, nearbyNPC.y - 58, 120, 18);
      return;
    }

    const nearbyStation = this.getNearbyStation();
    if (nearbyStation && !this.isPayrollModalOpen) {
      const cx = nearbyStation.x + nearbyStation.w / 2;
      const cy = nearbyStation.y - 12;

      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(cx - 70, cy - 18, 140, 18);
      ctx.font = '900 8.5px sans-serif';
      ctx.fillStyle = '#05070e';
      ctx.textAlign = 'center';
      ctx.fillText(`[E] ${nearbyStation.actionText}`, cx, cy - 6);

      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - 70, cy - 18, 140, 18);
    }
  }

  private renderDialogueCard(ctx: CanvasRenderingContext2D) {
    if (!this.activeDialogue) return;

    const cardW = this.mapW - 80;
    const cardH = 110;
    const cardX = 40;
    const cardY = this.mapH - cardH - 16;

    // Card background drop shadow
    ctx.fillStyle = 'rgba(5, 8, 18, 0.96)';
    ctx.fillRect(cardX, cardY, cardW, cardH);
    ctx.strokeStyle = this.activeDialogue.npc.color;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cardX, cardY, cardW, cardH);

    // Avatar Box (Left)
    const avaSize = 80;
    const avaX = cardX + 16;
    const avaY = cardY + 15;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(avaX, avaY, avaSize, avaSize);
    ctx.strokeStyle = '#475569';
    ctx.strokeRect(avaX, avaY, avaSize, avaSize);

    ctx.font = '42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.activeDialogue.npc.avatar, avaX + avaSize / 2, avaY + 54);

    // NPC Name & Role Badge
    ctx.font = '900 13px sans-serif';
    ctx.fillStyle = this.activeDialogue.npc.color;
    ctx.textAlign = 'left';
    ctx.fillText(this.activeDialogue.npc.name, avaX + avaSize + 16, cardY + 28);

    ctx.font = '700 9.5px monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`// ${this.activeDialogue.npc.role.toUpperCase()}`, avaX + avaSize + 16, cardY + 44);

    // Dialogue speech text
    ctx.font = '500 11px sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`"${this.activeDialogue.text}"`, avaX + avaSize + 16, cardY + 70);

    // Footer instructions
    ctx.font = '800 8.5px monospace';
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'right';
    ctx.fillText('[SPACE / E] CONTINUE  |  [ESC] CLOSE', cardX + cardW - 16, cardY + cardH - 12);
  }

  private renderPayrollModal(ctx: CanvasRenderingContext2D) {
    const modalW = 540;
    const modalH = 340;
    const modalX = this.mapW / 2 - modalW / 2;
    const modalY = this.mapH / 2 - modalH / 2;

    // Backdrop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(0, 0, this.mapW, this.mapH);

    // Modal Card
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(modalX, modalY, modalW, modalH);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(modalX, modalY, modalW, modalH);

    // Header
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(modalX, modalY, modalW, 36);
    ctx.font = '900 12px monospace';
    ctx.fillStyle = '#05070e';
    ctx.textAlign = 'left';
    ctx.fillText('🍽️ RASHAYS WEEKLY PAYROLL RUN — RESTAURANT INDUSTRY AWARD', modalX + 16, modalY + 23);

    // Sub-header
    ctx.font = '700 9.5px sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('100+ HOSPITALITY STAFF (BAR, KITCHEN, WAITSTAFF, DRIVERS)', modalX + 16, modalY + 58);

    // Roster Audit Grid
    const gridY = modalY + 70;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(modalX + 16, gridY, modalW - 32, 130);

    ctx.font = '700 9.5px monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('CLASSIFICATION         STAFF    BASE/HR   SUNDAY(150%)   TOTAL GROSS', modalX + 26, gridY + 24);

    ctx.font = '500 9px monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('Food & Beverage Level 2   45      $24.50       $36.75       $34,200.00', modalX + 26, gridY + 46);
    ctx.fillText('Commercial Kitchen Level 3 35      $26.80       $40.20       $31,500.00', modalX + 26, gridY + 66);
    ctx.fillText('Logistics & Delivery Crew  20      $25.20       $37.80       $18,800.00', modalX + 26, gridY + 86);

    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(modalX + 26, gridY + 96);
    ctx.lineTo(modalX + modalW - 42, gridY + 96);
    ctx.stroke();

    ctx.font = '900 10.5px monospace';
    ctx.fillStyle = '#4ade80';
    ctx.fillText('TOTAL PAYROLL DISBURSEMENT: 100 STAFF       $84,500.00 EFT ✔', modalX + 26, gridY + 116);

    // Fair Work Compliance Note
    ctx.font = 'italic 9px sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('• Verified under Fair Work Australia Restaurant Industry Award & Superannuation Guarantee (9.5%).', modalX + 16, modalY + 224);

    // Interactive Action Button
    const btnW = 320;
    const btnH = 40;
    const btnX = modalX + modalW / 2 - btnW / 2;
    const btnY = modalY + modalH - 56;

    ctx.fillStyle = this.payrollSubStep === 1 ? '#065f46' : '#b45309';
    ctx.fillRect(btnX, btnY, btnW, btnH);
    ctx.strokeStyle = this.payrollSubStep === 1 ? '#34d399' : '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(btnX, btnY, btnW, btnH);

    ctx.font = '900 11px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    const label = this.payrollSubStep === 1
      ? '✔ PAYROLL PROCESSED & LODGED [CLOSE]'
      : '⚡ APPROVE 100+ STAFF PAYROLL BATCH [SPACE / ENTER]';
    ctx.fillText(label, btnX + btnW / 2, btnY + 25);
  }

  private renderTopBanner(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(7, 10, 20, 0.9)';
    ctx.fillRect(0, 0, this.mapW, 36);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 36);
    ctx.lineTo(this.mapW, 36);
    ctx.stroke();

    ctx.font = '900 11px "Courier New", monospace';
    ctx.fillStyle = '#f59e0b';
    ctx.textAlign = 'left';
    ctx.fillText('📍 RASHAYS CASUAL DINING HQ (2015-18) // ACCOUNTS & PAYROLL ADMINISTRATOR', 16, 22);

    ctx.font = '700 10px sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'right';
    const boostText = this.player.speedBoostTimer > 0 ? `SPEED BOOST (${Math.ceil(this.player.speedBoostTimer)}s) ⚡` : '';
    ctx.fillText(`SCORE: +${this.totalScoreEarned} PTS   ${boostText}   |   [ESC] EXIT`, this.mapW - 16, 22);
  }
}
