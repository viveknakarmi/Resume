/**
 * rashaysDollhouse.ts
 *
 * 2.5D Dollhouse Cutaway Scene for RASHAYS Dining HQ (2015-18).
 *
 * Tone: Dry workplace comedy. No inspirational language or "journey" slogans.
 * Presentation:
 * - Dollhouse cutaway cross-section view of the office.
 * - Same retro 2.5D arcade controls as the street (A/D walk, W/S depth, E interact).
 * - One room, one desk area, three interactive stations.
 * - Dynamic quiet room states: desk declutters, phone ringing stops, screen tidies as stations finish.
 * - 3 Dry workplace comedy NPCs (HR Manager, Operations Manager, Restaurant Manager).
 * - Cinematic exit beat connecting to subsequent career eras.
 */

import { RetroChiptuneAudio } from './audio';

export interface DollhouseNPC {
  id: string;
  name: string;
  role: string;
  avatar: string;
  x: number;
  y: number;
  dialogue: string;
}

export interface StationState {
  id: 'invoicing' | 'fairwork' | 'payroll';
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  isUnlocked: boolean;
  isCompleted: boolean;
  lockReason: string;
}

export class RashaysDollhouse {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;
  private audio?: RetroChiptuneAudio;

  // Space dimensions (matches canvas viewport)
  public readonly width = 960;
  public readonly height = 540;

  // Player position inside dollhouse room (2.5D movement)
  public player = {
    x: 100,
    y: 430, // Y between 370 (back wall) and 480 (foreground)
    w: 26,
    h: 46,
    vx: 0,
    vy: 0,
    speed: 180,
    facingLeft: false,
    isMoving: false,
    animTime: 0,
  };

  public bounds = {
    minX: 70,
    maxX: 890,
    minY: 370,
    maxY: 480,
  };

  // Progression & Quiet Room State
  public stationsCompleted = {
    invoicing: false,
    fairwork: false,
    payroll: false,
  };

  public streetUnlocks = {
    invoicing: true,
    fairwork: true,
    payroll: true,
  };

  // Ambient phone ringing
  private phoneRingTimer = 3.0;
  private isPhoneRinging = false;
  private phoneRingSoundTimer = 0;

  // Active Interactive Station UI
  public activeModal: 'none' | 'invoicing' | 'fairwork' | 'payroll' | 'exit_beat' = 'none';

  // Invoicing Station State
  public invoicingPhase: 'idle' | 'manual_holding' | 'macro_ready' | 'importing' | 'completed' = 'idle';
  public manualHoldProgress = 0;
  public manualHoldErrorText: string | null = null;
  public errorTimer = 0;

  // Fair Work Station State
  public fairWorkSelectedOption: number | null = null;
  public fairWorkFeedback: string | null = null;

  // Payroll Station State
  public payrollPaidCount = 0;
  public payrollDeadline = 0; // 0 to 100%
  public payrollNames = [
    'Sarah (Ops)', 'Dave (Logistics)', 'Marco (Head Chef)', 'Chloe (Reception)',
    'Liam (Liverpool)', 'Emma (Parramatta)', 'Jack (Penrith)', 'Noah (Darling Hbr)',
    'Olivia (Rhodes)', 'Lucas (Campbelltown)', 'Ava (Castle Hill)', 'Ethan (Macarthur)',
    'Mia (Merrylands)', 'Oliver (Belconnen)', 'Zoe (Tuggeranong)'
  ];

  // Exit Beat State
  public exitBeatTimer = 0;
  public exitBeatStage: 'macro_scroll' | 'payroll_sheet' | 'ai_prompt' | 'door_open' = 'macro_scroll';

  // NPCs (3 Dry Workplace Lines)
  public readonly npcs: DollhouseNPC[] = [
    {
      id: 'hr_mgr',
      name: 'HR Manager',
      role: 'Head of People & Culture',
      avatar: '📁',
      x: 320,
      y: 390,
      dialogue: 'It used to be six different forms. Now it is one.',
    },
    {
      id: 'ops_mgr',
      name: 'Operations Manager',
      role: 'Regional Operations',
      avatar: '☕',
      x: 520,
      y: 395,
      dialogue: "I haven't had a call about invoices in weeks.",
    },
    {
      id: 'store_mgr',
      name: 'Restaurant Manager',
      role: 'Liverpool Venue',
      avatar: '📋',
      x: 140,
      y: 435,
      dialogue: 'Mine arrived before I asked.',
    },
  ];

  public activeNPCDialogue: { npc: DollhouseNPC; timer: number } | null = null;
  public nearbyInteractable: string | null = null;

  // Callbacks
  public onExit?: (earnedScore: number, isFinished: boolean) => void;
  public totalScoreEarned = 0;
  public isFinished = false;

  constructor(canvas: HTMLCanvasElement, audio?: RetroChiptuneAudio) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not get 2D canvas context');
    this.ctx = context;
    this.audio = audio;
  }

  // -----------------------------------------------------------------
  // UPDATE LOOP
  // -----------------------------------------------------------------
  public update(dt: number, input: { left: boolean; right: boolean; up: boolean; down: boolean; interact?: boolean }) {
    this.player.animTime += dt;

    // Handle Exit Beat Cutscene
    if (this.activeModal === 'exit_beat') {
      this.updateExitBeat(dt);
      return;
    }

    // Modal Active: Player frozen while interacting
    if (this.activeModal !== 'none') {
      this.updateActiveModal(dt, input);
      return;
    }

    // NPC Dialogue Timer
    if (this.activeNPCDialogue) {
      this.activeNPCDialogue.timer -= dt;
      if (this.activeNPCDialogue.timer <= 0) {
        this.activeNPCDialogue = null;
      }
    }

    // Ambient Phone Ringing (Slows down or stops as stations finish)
    this.updatePhoneRinging(dt);

    // 2.5D Movement Input
    let mx = 0;
    let my = 0;
    if (input.left) mx -= 1;
    if (input.right) mx += 1;
    if (input.up) my -= 1;
    if (input.down) my += 1;

    this.player.isMoving = mx !== 0 || my !== 0;

    if (this.player.isMoving) {
      const len = Math.hypot(mx, my);
      this.player.vx = (mx / len) * this.player.speed;
      this.player.vy = (my / len) * this.player.speed;
      if (mx < 0) this.player.facingLeft = true;
      if (mx > 0) this.player.facingLeft = false;
    } else {
      this.player.vx = 0;
      this.player.vy = 0;
    }

    this.player.x += this.player.vx * dt;
    this.player.y += this.player.vy * dt;

    // Bounds clamping
    this.player.x = Math.max(this.bounds.minX, Math.min(this.bounds.maxX, this.player.x));
    this.player.y = Math.max(this.bounds.minY, Math.min(this.bounds.maxY, this.player.y));

    // Check Proximities for Interactions
    this.checkProximities();

    // Auto-Trigger Exit Beat once all 3 stations are completed
    if (
      this.stationsCompleted.invoicing &&
      this.stationsCompleted.fairwork &&
      this.stationsCompleted.payroll &&
      !this.isFinished &&
      this.activeModal === 'none'
    ) {
      this.triggerExitBeat();
    }
  }

  private updatePhoneRinging(dt: number) {
    if (this.stationsCompleted.fairwork) {
      // Station 2 completed: Phone ringing stops completely
      this.isPhoneRinging = false;
      return;
    }

    // Station 1 completed: Rings less often (10s interval vs 3.5s)
    const interval = this.stationsCompleted.invoicing ? 10.0 : 3.5;
    this.phoneRingTimer -= dt;

    if (this.phoneRingTimer <= 0) {
      this.isPhoneRinging = true;
      this.phoneRingSoundTimer = 1.2;
      this.phoneRingTimer = interval;
    }

    if (this.isPhoneRinging) {
      this.phoneRingSoundTimer -= dt;
      if (this.phoneRingSoundTimer <= 0) {
        this.isPhoneRinging = false;
      }
    }
  }

  private checkProximities() {
    this.nearbyInteractable = null;

    // Check Door (Return to street)
    if (this.player.x <= 95) {
      this.nearbyInteractable = 'door';
      return;
    }

    // Check NPCs
    for (const npc of this.npcs) {
      if (Math.hypot(this.player.x - npc.x, this.player.y - npc.y) < 48) {
        this.nearbyInteractable = 'npc_' + npc.id;
        return;
      }
    }

    // Check Station 1: Invoicing Desk (X = 220, Y = 410)
    if (Math.hypot(this.player.x - 220, this.player.y - 410) < 55) {
      this.nearbyInteractable = 'station_invoicing';
      return;
    }

    // Check Station 2: Fair Work Desk (X = 420, Y = 410)
    if (Math.hypot(this.player.x - 420, this.player.y - 410) < 55) {
      this.nearbyInteractable = 'station_fairwork';
      return;
    }

    // Check Station 3: Payroll Board (X = 640, Y = 410)
    if (Math.hypot(this.player.x - 640, this.player.y - 410) < 55) {
      this.nearbyInteractable = 'station_payroll';
      return;
    }
  }

  // -----------------------------------------------------------------
  // INTERACTION DISPATCH
  // -----------------------------------------------------------------
  public interact() {
    if (this.activeModal !== 'none') {
      return;
    }

    if (!this.nearbyInteractable) return;

    if (this.nearbyInteractable === 'door') {
      this.audio?.playTalkChime();
      this.onExit?.(this.totalScoreEarned, this.isFinished);
      return;
    }

    if (this.nearbyInteractable.startsWith('npc_')) {
      const npcId = this.nearbyInteractable.replace('npc_', '');
      const npc = this.npcs.find((n) => n.id === npcId);
      if (npc) {
        this.activeNPCDialogue = { npc, timer: 4.5 };
        this.audio?.playTalkChime();
      }
      return;
    }

    if (this.nearbyInteractable === 'station_invoicing') {
      if (!this.streetUnlocks.invoicing) {
        this.showToast('Defeat Copy-Paste Grunt on the street to unlock Invoicing.');
        return;
      }
      this.activeModal = 'invoicing';
      if (!this.stationsCompleted.invoicing && this.invoicingPhase === 'idle') {
        this.invoicingPhase = 'manual_holding';
        this.manualHoldProgress = 0;
      }
      this.audio?.playTalkChime();
      return;
    }

    if (this.nearbyInteractable === 'station_fairwork') {
      if (!this.streetUnlocks.fairwork) {
        this.showToast('Defeat Formula Error Boss on the street to unlock Fair Work desk.');
        return;
      }
      this.activeModal = 'fairwork';
      this.audio?.playTalkChime();
      return;
    }

    if (this.nearbyInteractable === 'station_payroll') {
      if (!this.streetUnlocks.payroll) {
        this.showToast('Defeat Late-Pay Gremlin on the street to unlock Payroll Run.');
        return;
      }
      this.activeModal = 'payroll';
      this.audio?.playTalkChime();
      return;
    }
  }

  private showToast(text: string) {
    this.activeNPCDialogue = {
      npc: {
        id: 'system',
        name: 'Notice',
        role: 'Workplace Requirement',
        avatar: '🔒',
        x: this.player.x,
        y: this.player.y,
        dialogue: text,
      },
      timer: 3.5,
    };
  }

  // -----------------------------------------------------------------
  // ACTIVE MODAL LOGIC (STATIONS 1, 2, 3)
  // -----------------------------------------------------------------
  private updateActiveModal(dt: number, input: { interact?: boolean }) {
    // 1. Invoicing Modal Logic
    if (this.activeModal === 'invoicing') {
      if (this.invoicingPhase === 'manual_holding') {
        if (input.interact) {
          this.manualHoldProgress += dt * 0.45;
          // Dry error popups appearing intermittently
          if (this.manualHoldProgress > 0.3 && this.manualHoldProgress < 0.6 && !this.manualHoldErrorText) {
            this.manualHoldErrorText = 'Row 7 total mismatch - re-keying...';
            this.errorTimer = 1.2;
          } else if (this.manualHoldProgress >= 0.6 && this.manualHoldProgress < 0.9 && this.errorTimer <= 0) {
            this.manualHoldErrorText = 'Receipt #402 missing store delivery signature...';
            this.errorTimer = 1.2;
          }

          if (this.errorTimer > 0) {
            this.errorTimer -= dt;
            if (this.errorTimer <= 0) this.manualHoldErrorText = null;
          }

          if (this.manualHoldProgress >= 1.0) {
            this.invoicingPhase = 'macro_ready';
            this.manualHoldErrorText = null;
          }
        }
      }
    }

    // 3. Payroll Modal Logic
    if (this.activeModal === 'payroll') {
      if (this.payrollDeadline < 1.0) {
        this.payrollDeadline += dt * 0.12; // Deadline bar moves steadily
      }
    }
  }

  public triggerInvoicingMacro() {
    if (this.invoicingPhase !== 'macro_ready') return;
    this.audio?.playVictory();
    this.invoicingPhase = 'importing';

    setTimeout(() => {
      this.invoicingPhase = 'completed';
      this.stationsCompleted.invoicing = true;
      this.totalScoreEarned += 1000;
      this.audio?.playCookingSizzle();
    }, 1200);
  }

  public answerFairWork(optionIndex: number) {
    this.fairWorkSelectedOption = optionIndex;
    if (optionIndex === 0) {
      // Correct choice
      this.fairWorkFeedback = 'Clause 24.4 verified: Correct penalty differential applied. Zero audit discrepancy.';
      this.stationsCompleted.fairwork = true;
      this.totalScoreEarned += 1000;
      this.audio?.playVictory();
    } else {
      this.fairWorkFeedback = 'Penalty calculation discrepancy flagged. Check the Restaurant Industry Award clause 24.';
      this.audio?.playJumpSound();
    }
  }

  public payRosterStaff() {
    if (this.payrollPaidCount < this.payrollNames.length) {
      this.payrollPaidCount = Math.min(this.payrollNames.length, this.payrollPaidCount + 3);
      this.audio?.playTalkChime();

      if (this.payrollPaidCount >= this.payrollNames.length) {
        this.stationsCompleted.payroll = true;
        this.totalScoreEarned += 1000;
        this.audio?.playVictory();
      }
    }
  }

  public closeModal() {
    this.activeModal = 'none';
  }

  // -----------------------------------------------------------------
  // EXIT BEAT TRANSITION
  // -----------------------------------------------------------------
  private triggerExitBeat() {
    this.activeModal = 'exit_beat';
    this.exitBeatTimer = 0;
    this.exitBeatStage = 'macro_scroll';
    this.isFinished = true;
  }

  private updateExitBeat(dt: number) {
    this.exitBeatTimer += dt;

    if (this.exitBeatTimer < 2.5) {
      this.exitBeatStage = 'macro_scroll';
    } else if (this.exitBeatTimer < 5.0) {
      this.exitBeatStage = 'payroll_sheet';
    } else if (this.exitBeatTimer < 7.5) {
      this.exitBeatStage = 'ai_prompt';
    } else {
      this.exitBeatStage = 'door_open';
      // Automatically exit back to street
      this.activeModal = 'none';
      this.onExit?.(this.totalScoreEarned, true);
    }
  }

  // -----------------------------------------------------------------
  // RENDERING
  // -----------------------------------------------------------------
  public render() {
    const ctx = this.ctx;
    ctx.save();

    // 1. Draw Dollhouse Office Cross-Section
    this.renderDollhouseArchitecture(ctx);

    // 2. Draw Furniture & Interactive Stations
    this.renderStations(ctx);

    // 3. Draw NPCs
    this.renderNPCs(ctx);

    // 4. Draw Player (Vivek in authentic 2.5D Double Dragon gi & red headband)
    this.renderPlayer(ctx);

    // 5. Draw Lighting & Atmospheric Shadows
    this.renderLighting(ctx);

    // 6. Draw HUD & Prompts
    this.renderHUD(ctx);

    // 7. Draw Active Modals (Invoicing / Fair Work / Payroll / Exit Beat)
    if (this.activeModal !== 'none') {
      this.renderModal(ctx);
    }

    ctx.restore();
  }

  private renderDollhouseArchitecture(ctx: CanvasRenderingContext2D) {
    // Dollhouse Background Wall (Warm commercial brick & painted plaster)
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 0, this.width, this.height);

    // Back office wall
    const wallGrad = ctx.createLinearGradient(0, 100, 0, 360);
    wallGrad.addColorStop(0, '#292524');
    wallGrad.addColorStop(1, '#1c1917');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(60, 100, this.width - 120, 260);

    // Brick texture horizontal lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let y = 110; y < 360; y += 14) {
      ctx.beginPath();
      ctx.moveTo(60, y);
      ctx.lineTo(this.width - 60, y);
      ctx.stroke();
    }

    // Office Windows showing twilight street silhouette outside
    const winX = [180, 440, 700];
    for (const wx of winX) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(wx, 130, 90, 80);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, 130, 90, 80);
      // Window panes
      ctx.beginPath();
      ctx.moveTo(wx + 45, 130);
      ctx.lineTo(wx + 45, 210);
      ctx.moveTo(wx, 170);
      ctx.lineTo(wx + 90, 170);
      ctx.stroke();

      // Distant street light warmth
      ctx.fillStyle = 'rgba(251, 191, 36, 0.15)';
      ctx.fillRect(wx + 2, 132, 86, 76);
    }

    // Industrial Ceiling I-Beam across top of room
    ctx.fillStyle = '#334155';
    ctx.fillRect(50, 90, this.width - 100, 14);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(50, 94, this.width - 100, 6);

    // Overhead Pendant Lamps
    for (const lx of [220, 420, 640]) {
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, 104);
      ctx.lineTo(lx, 160);
      ctx.stroke();

      // Cone shade
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.moveTo(lx - 16, 175);
      ctx.lineTo(lx + 16, 175);
      ctx.lineTo(lx + 8, 160);
      ctx.lineTo(lx - 8, 160);
      ctx.closePath();
      ctx.fill();

      // Warm downward light cone on floor
      const coneGrad = ctx.createRadialGradient(lx, 420, 10, lx, 420, 90);
      coneGrad.addColorStop(0, 'rgba(254, 243, 199, 0.18)');
      coneGrad.addColorStop(1, 'rgba(254, 243, 199, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.ellipse(lx, 420, 90, 40, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Polished Hardwood Office Floor (Y: 360 to 520)
    const floorGrad = ctx.createLinearGradient(0, 360, 0, 520);
    floorGrad.addColorStop(0, '#451a03');
    floorGrad.addColorStop(1, '#271002');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(60, 360, this.width - 120, 160);

    // Floorboard perspective seams
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 1;
    for (let fy = 375; fy <= 515; fy += 20) {
      ctx.beginPath();
      ctx.moveTo(60, fy);
      ctx.lineTo(this.width - 60, fy);
      ctx.stroke();
    }

    // Baseboard trim
    ctx.fillStyle = '#78350f';
    ctx.fillRect(60, 356, this.width - 120, 8);

    // Left Entrance Doorway (Cross-Section to Street)
    ctx.fillStyle = '#090d16';
    ctx.fillRect(60, 260, 28, 110);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.strokeRect(60, 260, 28, 110);

    // Doorway EXIT floor mat
    ctx.fillStyle = '#065f46';
    ctx.fillRect(64, 370, 32, 22);
    ctx.fillStyle = '#10b981';
    ctx.font = '8px monospace';
    ctx.fillText('EXIT', 68, 384);
  }

  private renderStations(ctx: CanvasRenderingContext2D) {
    // -------------------------------------------------------------
    // STATION 1: INVOICING DESK (X = 220, Y = 410)
    // -------------------------------------------------------------
    const s1Done = this.stationsCompleted.invoicing;
    ctx.fillStyle = '#334155';
    ctx.fillRect(170, 370, 100, 38); // Main desk surface
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(175, 408, 12, 30); // Desk legs
    ctx.fillRect(253, 408, 12, 30);

    // Computer Monitor
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(205, 335, 36, 26);
    ctx.fillStyle = s1Done ? '#10b981' : '#ef4444'; // Screen tidies when completed!
    ctx.fillRect(208, 338, 30, 20);
    // Monitor stand
    ctx.fillStyle = '#64748b';
    ctx.fillRect(220, 361, 6, 9);
    ctx.fillRect(214, 369, 18, 3);

    // Screen content: Red chaotic rows before, neat green table after
    ctx.fillStyle = '#ffffff';
    if (!s1Done) {
      // Chaotic spreadsheet with red discrepancy flags
      ctx.fillRect(210, 342, 14, 2);
      ctx.fillRect(210, 346, 22, 2);
      ctx.fillStyle = '#fee2e2';
      ctx.fillRect(210, 350, 18, 2);
    } else {
      // Clean, single import file
      ctx.fillStyle = '#d1fae5';
      ctx.fillRect(210, 342, 26, 2);
      ctx.fillRect(210, 346, 26, 2);
      ctx.fillRect(210, 350, 26, 2);
    }

    // Paper Stacks (Clutter state: Disappears upon completion!)
    if (!s1Done) {
      // Cluttered tall stacks of loose invoices
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(176, 360, 18, 10);
      ctx.fillRect(174, 352, 20, 8);
      ctx.fillRect(177, 346, 17, 6);

      // Stray invoice sheets
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(248, 364, 18, 6);
    } else {
      // Clean, sorted restaurant trays!
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(176, 362, 22, 8); // Tray 1
      ctx.fillRect(246, 362, 22, 8); // Tray 2
      ctx.fillStyle = '#ffffff';
      ctx.font = '6px monospace';
      ctx.fillText('NSW', 180, 368);
      ctx.fillText('ACT', 250, 368);
    }

    // Station 1 Floor Marker
    ctx.strokeStyle = s1Done ? '#10b981' : '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(165, 365, 110, 50);
    ctx.fillStyle = s1Done ? '#10b981' : '#f59e0b';
    ctx.font = 'bold 8px monospace';
    ctx.fillText(s1Done ? '✓ INVOICING (15m)' : '1. INVOICING DESK', 168, 426);

    // -------------------------------------------------------------
    // STATION 2: FAIR WORK DESK (X = 420, Y = 410)
    // -------------------------------------------------------------
    const s2Done = this.stationsCompleted.fairwork;
    ctx.fillStyle = '#334155';
    ctx.fillRect(370, 370, 100, 38);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(375, 408, 12, 30);
    ctx.fillRect(453, 408, 12, 30);

    // Fair Work Monitor (Browser tab open to Fair Work Ombudsman)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(405, 335, 36, 26);
    ctx.fillStyle = '#0284c7'; // Fair Work blue browser header
    ctx.fillRect(408, 338, 30, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(408, 344, 30, 14);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(420, 361, 6, 9);
    ctx.fillRect(414, 369, 18, 3);

    // Desk Telephone (Quiet room state: Rings intermittently until Station 2 finishes!)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(378, 363, 14, 8);
    ctx.fillStyle = '#475569';
    ctx.fillRect(376, 360, 18, 4);

    if (this.isPhoneRinging) {
      // Ringing soundwave visual
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 7px monospace';
      ctx.fillText('☎ RING!', 372, 354);
    }

    // Station 2 Floor Marker
    ctx.strokeStyle = s2Done ? '#10b981' : '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(365, 365, 110, 50);
    ctx.fillStyle = s2Done ? '#10b981' : '#38bdf8';
    ctx.font = 'bold 8px monospace';
    ctx.fillText(s2Done ? '✓ AWARD VERIFIED' : '2. FAIR WORK DESK', 370, 426);

    // -------------------------------------------------------------
    // STATION 3: PAYROLL ROSTER BOARD (X = 640, Y = 410)
    // -------------------------------------------------------------
    const s3Done = this.stationsCompleted.payroll;
    // Roster wall board
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(600, 260, 80, 75);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.strokeRect(600, 260, 80, 75);

    ctx.fillStyle = '#f1f5f9';
    ctx.font = 'bold 7px monospace';
    ctx.fillText('PAYROLL STATUS', 605, 272);

    // Little roster name tiles
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        const isPaid = s3Done || (this.payrollPaidCount > (r * 3 + c));
        ctx.fillStyle = isPaid ? '#10b981' : '#eab308';
        ctx.fillRect(606 + c * 24, 280 + r * 12, 20, 8);
      }
    }

    // Station 3 Desk with terminal
    ctx.fillStyle = '#334155';
    ctx.fillRect(590, 370, 100, 38);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(595, 408, 12, 30);
    ctx.fillRect(673, 408, 12, 30);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(625, 335, 36, 26);
    ctx.fillStyle = s3Done ? '#10b981' : '#eab308';
    ctx.fillRect(628, 338, 30, 20);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(640, 361, 6, 9);
    ctx.fillRect(634, 369, 18, 3);

    // Station 3 Floor Marker
    ctx.strokeStyle = s3Done ? '#10b981' : '#a855f7';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(585, 365, 110, 50);
    ctx.fillStyle = s3Done ? '#10b981' : '#a855f7';
    ctx.font = 'bold 8px monospace';
    ctx.fillText(s3Done ? '✓ 100+ STAFF PAID' : '3. PAYROLL RUN', 594, 426);

    // -------------------------------------------------------------
    // BACKGROUND TEXTURE: HR MANAGER'S NEAT ONBOARDING FOLDER
    // -------------------------------------------------------------
    // Onboarding folder on HR desk (X = 320)
    ctx.fillStyle = '#1e3a8a'; // Blue folder
    ctx.fillRect(312, 380, 16, 12);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(314, 382, 12, 8); // Single neat onboarding pack
  }

  private renderNPCs(ctx: CanvasRenderingContext2D) {
    for (const npc of this.npcs) {
      // Drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.beginPath();
      ctx.ellipse(npc.x, npc.y + 4, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Body (2.5D pixel sprite style)
      ctx.fillStyle = '#334155'; // Dark suit/pants
      ctx.fillRect(npc.x - 7, npc.y - 32, 14, 22);

      // Shirt / Blazer
      if (npc.id === 'hr_mgr') ctx.fillStyle = '#0284c7';
      else if (npc.id === 'ops_mgr') ctx.fillStyle = '#7c3aed';
      else ctx.fillStyle = '#b45309';
      ctx.fillRect(npc.x - 6, npc.y - 30, 12, 14);

      // Head
      ctx.fillStyle = '#fcd34d';
      ctx.beginPath();
      ctx.arc(npc.x, npc.y - 38, 8, 0, Math.PI * 2);
      ctx.fill();

      // Name & role label above head
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 7px monospace';
      ctx.fillText(npc.name, npc.x - 18, npc.y - 50);
    }

    // Active NPC dialogue bubble
    if (this.activeNPCDialogue) {
      const { npc } = this.activeNPCDialogue;
      const dialogue = npc.dialogue;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;

      const bubbleW = Math.min(320, ctx.measureText(dialogue).width + 30);
      const bubbleX = Math.max(100, Math.min(this.width - bubbleW - 20, npc.x - bubbleW / 2));
      const bubbleY = npc.y - 80;

      ctx.fillRect(bubbleX, bubbleY, bubbleW, 26);
      ctx.strokeRect(bubbleX, bubbleY, bubbleW, 26);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '8px monospace';
      ctx.fillText(dialogue, bubbleX + 10, bubbleY + 16);
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.player;

    // Projected Drop Shadow on floor
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const dir = p.facingLeft ? -1 : 1;
    const walkBob = p.isMoving ? Math.sin(p.animTime * 12) * 3 : 0;

    // Legs
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(p.x - 7, p.y - 18 + walkBob, 6, 18);
    ctx.fillRect(p.x + 1, p.y - 18 - walkBob, 6, 18);

    // Boots
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(p.x - 8, p.y - 4 + walkBob, 8, 6);
    ctx.fillRect(p.x, p.y - 4 - walkBob, 8, 6);

    // Torso (Royal Blue Martial Arts Vest)
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(p.x - 9, p.y - 36 + walkBob * 0.5, 18, 18);

    // Bare V-Neck Chest
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.moveTo(p.x - 4, p.y - 36 + walkBob * 0.5);
    ctx.lineTo(p.x + 4, p.y - 36 + walkBob * 0.5);
    ctx.lineTo(p.x, p.y - 28 + walkBob * 0.5);
    ctx.closePath();
    ctx.fill();

    // Black master belt
    ctx.fillStyle = '#090d16';
    ctx.fillRect(p.x - 10, p.y - 20 + walkBob * 0.5, 20, 4);

    // Red knot & sash
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(p.x - 2, p.y - 20 + walkBob * 0.5, 4, 7);

    // Arms with White Wrist Wraps
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(p.x - 12, p.y - 34 + walkBob * 0.5, 4, 10);
    ctx.fillRect(p.x + 8, p.y - 34 + walkBob * 0.5, 4, 10);
    ctx.fillStyle = '#ffffff'; // White wraps
    ctx.fillRect(p.x - 12, p.y - 26 + walkBob * 0.5, 4, 6);
    ctx.fillRect(p.x + 8, p.y - 26 + walkBob * 0.5, 4, 6);

    // Head
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 42 + walkBob * 0.5, 9, 0, Math.PI * 2);
    ctx.fill();

    // Spiky Hair
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 45 + walkBob * 0.5, 9, Math.PI, Math.PI * 2);
    ctx.fill();
    // Hair spikes
    for (let s = -2; s <= 2; s++) {
      ctx.beginPath();
      ctx.moveTo(p.x + s * 4 - 3, p.y - 48 + walkBob * 0.5);
      ctx.lineTo(p.x + s * 4, p.y - 54 + walkBob * 0.5);
      ctx.lineTo(p.x + s * 4 + 3, p.y - 48 + walkBob * 0.5);
      ctx.fill();
    }

    // ICONIC RED HEADBAND ACROSS FOREHEAD
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(p.x - 9, p.y - 46 + walkBob * 0.5, 18, 4);

    // Fluttering Ribbon Tails behind head
    const wave1 = Math.sin(p.animTime * 14) * 4;
    const wave2 = Math.cos(p.animTime * 14) * 4;
    ctx.beginPath();
    ctx.moveTo(p.x - dir * 8, p.y - 45 + walkBob * 0.5);
    ctx.lineTo(p.x - dir * 18, p.y - 42 + wave1);
    ctx.lineTo(p.x - dir * 8, p.y - 43 + walkBob * 0.5);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(p.x - dir * 8, p.y - 44 + walkBob * 0.5);
    ctx.lineTo(p.x - dir * 22, p.y - 39 + wave2);
    ctx.lineTo(p.x - dir * 8, p.y - 42 + walkBob * 0.5);
    ctx.fill();
  }

  private renderLighting(ctx: CanvasRenderingContext2D) {
    // Ambient vignette / room frame
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.fillRect(0, 0, 60, this.height);
    ctx.fillRect(this.width - 60, 0, 60, this.height);
    ctx.fillRect(0, 0, this.width, 90);
    ctx.fillRect(0, 520, this.width, 20);
  }

  private renderHUD(ctx: CanvasRenderingContext2D) {
    // Title card
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1;
    ctx.fillRect(70, 20, 380, 48);
    ctx.strokeRect(70, 20, 380, 48);

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('RASHAYS DINING HQ (2015-18) [ORIGIN SCENE]', 80, 38);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '8px monospace';
    ctx.fillText('A/D: Walk | W/S: Depth | E: Interact | Walk Left to Exit', 80, 54);

    // Proximity Interaction Banner
    if (this.nearbyInteractable && this.activeModal === 'none') {
      let promptText = '[E] Interact';
      if (this.nearbyInteractable === 'door') promptText = '[E / WALK LEFT] Exit to Street';
      else if (this.nearbyInteractable.startsWith('npc_')) promptText = '[E] Talk to Colleague';
      else if (this.nearbyInteractable === 'station_invoicing') promptText = '[E] Invoicing Station';
      else if (this.nearbyInteractable === 'station_fairwork') promptText = '[E] Fair Work Ombudsman Desk';
      else if (this.nearbyInteractable === 'station_payroll') promptText = '[E] Roster Payroll Run';

      ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.fillRect(this.width / 2 - 140, this.height - 42, 280, 28);
      ctx.strokeRect(this.width / 2 - 140, this.height - 42, 280, 28);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(promptText, this.width / 2, this.height - 24);
      ctx.textAlign = 'left';
    }
  }

  // -----------------------------------------------------------------
  // MODAL OVERLAYS (THE 3 MINIGAMES & EXIT BEAT)
  // -----------------------------------------------------------------
  private renderModal(ctx: CanvasRenderingContext2D) {
    // Backdrop
    ctx.fillStyle = 'rgba(10, 15, 26, 0.88)';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.activeModal === 'invoicing') {
      this.renderInvoicingModal(ctx);
    } else if (this.activeModal === 'fairwork') {
      this.renderFairWorkModal(ctx);
    } else if (this.activeModal === 'payroll') {
      this.renderPayrollModal(ctx);
    } else if (this.activeModal === 'exit_beat') {
      this.renderExitBeatModal(ctx);
    }
  }

  private renderInvoicingModal(ctx: CanvasRenderingContext2D) {
    const boxX = this.width / 2 - 280;
    const boxY = 80;
    const boxW = 560;
    const boxH = 380;

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    // Title Bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(boxX, boxY, boxW, 36);
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('STATION 1: WEEKLY INVOICE RECONCILIATION', boxX + 16, boxY + 23);

    // Close Hint
    ctx.fillStyle = '#94a3b8';
    ctx.font = '8px monospace';
    ctx.fillText('[ESC / CLICK OUTSIDE TO CLOSE]', boxX + boxW - 190, boxY + 23);

    if (this.invoicingPhase === 'manual_holding') {
      ctx.fillStyle = '#f8fafc';
      ctx.font = '10px monospace';
      ctx.fillText('BEFORE: MANUAL KEY-ENTRY OF 15+ RESTAURANT INVOICES', boxX + 20, boxY + 70);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px monospace';
      ctx.fillText('Each invoice has multiple line items, freight allocations, and tax codes.', boxX + 20, boxY + 90);
      ctx.fillText('HOLD [E] or CLICK & HOLD below to key in line by line...', boxX + 20, boxY + 110);

      // Progress Bar
      ctx.fillStyle = '#334155';
      ctx.fillRect(boxX + 20, boxY + 140, boxW - 40, 24);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(boxX + 20, boxY + 140, (boxW - 40) * Math.min(1.0, this.manualHoldProgress), 24);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(
        'Time elapsed: ' + Math.floor(this.manualHoldProgress * 5.5) + ' hrs / 6.0 hrs',
        boxX + 30,
        boxY + 156
      );

      // Dry Error Popup
      if (this.manualHoldErrorText) {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(boxX + 40, boxY + 190, boxW - 80, 40);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px monospace';
        ctx.fillText('⚠ ERROR: ' + this.manualHoldErrorText, boxX + 50, boxY + 214);
      }
    } else if (this.invoicingPhase === 'macro_ready') {
      ctx.fillStyle = '#f8fafc';
      ctx.font = '10px monospace';
      ctx.fillText('THE REALIZATION: THIS CAN BE AUTOMATED WITH VBA MACROS', boxX + 20, boxY + 70);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px monospace';
      ctx.fillText('Why spend 5-6 hours typing line-by-line when Excel can parse, validate,', boxX + 20, boxY + 95);
      ctx.fillText('and format all invoices in seconds?', boxX + 20, boxY + 115);

      // Button: RUN VBA MACRO
      ctx.fillStyle = '#10b981';
      ctx.fillRect(boxX + 160, boxY + 170, 240, 48);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('▶ RUN EXCEL VBA MACRO', boxX + 280, boxY + 200);
      ctx.textAlign = 'left';
    } else if (this.invoicingPhase === 'importing') {
      // Generic Accounting Window
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(boxX + 40, boxY + 70, boxW - 80, 240);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(boxX + 40, boxY + 70, boxW - 80, 28);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText('Accounting System - Batch Import', boxX + 52, boxY + 88);

      ctx.fillStyle = '#0f172a';
      ctx.font = '10px monospace';
      ctx.fillText('Parsing formatted VBA export file...', boxX + 60, boxY + 130);
      ctx.fillText('✔ 15+ restaurant invoices imported in one click.', boxX + 60, boxY + 160);
      ctx.fillText('✔ Tax and general ledger codes automatically matched.', boxX + 60, boxY + 190);
    } else if (this.invoicingPhase === 'completed') {
      ctx.fillStyle = '#10b981';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('RESULT: 5-6 HOURS A WEEK -> 15 MINUTES.', boxX + 20, boxY + 90);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '9px monospace';
      ctx.fillText('Excel VBA macro standardized invoice data across all 30 venues.', boxX + 20, boxY + 130);
      ctx.fillText('Invoices automatically sorted into restaurant trays before managers asked.', boxX + 20, boxY + 155);
      ctx.fillText('Zero transcription errors. Zero missing freight slips.', boxX + 20, boxY + 180);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('Tool Used: Microsoft Excel VBA Macros', boxX + 20, boxY + 225);
    }
  }

  private renderFairWorkModal(ctx: CanvasRenderingContext2D) {
    const boxX = this.width / 2 - 280;
    const boxY = 80;
    const boxW = 560;
    const boxH = 380;

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    // Browser Header (Fair Work Ombudsman Simulation)
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(boxX, boxY, boxW, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('FAIR WORK OMBUDSMAN - RESTAURANT INDUSTRY AWARD [MA000119]', boxX + 16, boxY + 23);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '10px monospace';
    ctx.fillText('STAFF INQUIRY (Liverpool & Penrith Venues):', boxX + 20, boxY + 70);

    ctx.fillStyle = '#fef08a';
    ctx.font = '9px monospace';
    ctx.fillText('"A casual cook works Sunday dinner across two restaurant venues.', boxX + 20, boxY + 95);
    ctx.fillText('How should weekend penalty rates and shift differential apply?"', boxX + 20, boxY + 115);

    // Options
    const options = [
      'Clause 24.4: Penalty rates calculate strictly against the standard base rate',
      'Pay a flat estimate and adjust it at end of month if someone complains',
      'Ignore award differentials because hospitality margins are tight',
    ];

    for (let i = 0; i < options.length; i++) {
      const isSelected = this.fairWorkSelectedOption === i;
      ctx.fillStyle = isSelected ? '#1e3a8a' : '#1e293b';
      ctx.strokeStyle = isSelected ? '#38bdf8' : '#475569';
      ctx.lineWidth = 1.5;
      ctx.fillRect(boxX + 20, boxY + 150 + i * 50, boxW - 40, 40);
      ctx.strokeRect(boxX + 20, boxY + 150 + i * 50, boxW - 40, 40);

      ctx.fillStyle = '#ffffff';
      ctx.font = '8px monospace';
      ctx.fillText((i + 1) + '. ' + options[i], boxX + 32, boxY + 174 + i * 50);
    }

    if (this.fairWorkFeedback) {
      ctx.fillStyle = this.stationsCompleted.fairwork ? '#10b981' : '#ef4444';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(this.fairWorkFeedback, boxX + 20, boxY + 330);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '8px monospace';
      ctx.fillText('Point: Payroll was trusted because the awards were read daily.', boxX + 20, boxY + 350);
    }
  }

  private renderPayrollModal(ctx: CanvasRenderingContext2D) {
    const boxX = this.width / 2 - 280;
    const boxY = 80;
    const boxW = 560;
    const boxH = 380;

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2;
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.fillStyle = '#581c87';
    ctx.fillRect(boxX, boxY, boxW, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('STATION 3: 100+ STAFF WEEKLY PAYROLL RUN', boxX + 16, boxY + 23);

    // Deadline Bar
    ctx.fillStyle = '#334155';
    ctx.fillRect(boxX + 20, boxY + 60, boxW - 40, 16);
    ctx.fillStyle = this.payrollDeadline > 0.8 ? '#ef4444' : '#eab308';
    ctx.fillRect(boxX + 20, boxY + 60, (boxW - 40) * Math.min(1.0, this.payrollDeadline), 16);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8px monospace';
    ctx.fillText('FRIDAY PAY CUTOFF DEADLINE (5:00 PM)', boxX + 26, boxY + 72);

    // Staff Roster Grid
    const cols = 3;
    const rowH = 26;
    for (let i = 0; i < this.payrollNames.length; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const isPaid = i < this.payrollPaidCount;

      const cardX = boxX + 20 + col * 175;
      const cardY = boxY + 95 + row * rowH;

      ctx.fillStyle = isPaid ? 'rgba(16, 185, 129, 0.2)' : 'rgba(234, 179, 8, 0.15)';
      ctx.strokeStyle = isPaid ? '#10b981' : '#ca8a04';
      ctx.lineWidth = 1;
      ctx.fillRect(cardX, cardY, 168, 22);
      ctx.strokeRect(cardX, cardY, 168, 22);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '7px monospace';
      ctx.fillText(this.payrollNames[i], cardX + 8, cardY + 14);

      ctx.fillStyle = isPaid ? '#10b981' : '#eab308';
      ctx.font = 'bold 7px monospace';
      ctx.fillText(isPaid ? 'PAID' : 'PENDING', cardX + 124, cardY + 14);
    }

    // Action button
    if (this.payrollPaidCount < this.payrollNames.length) {
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(boxX + 180, boxY + 250, 200, 38);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DISBURSE PAY RUN [E / CLICK]', boxX + 280, boxY + 273);
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = '#10b981';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('EVERYONE PAID ON TIME, EVERY TIME.', boxX + 280, boxY + 270);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px monospace';
      ctx.fillText('100+ venue, bar, and kitchen employees paid without missing a cutoff.', boxX + 280, boxY + 295);
      ctx.textAlign = 'left';
    }
  }

  private renderExitBeatModal(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.exitBeatStage === 'macro_scroll') {
      // 1. VBA Macro Editor Scrolling Code
      ctx.fillStyle = '#000080';
      ctx.fillRect(100, 60, this.width - 200, this.height - 120);
      ctx.strokeStyle = '#ffffff';
      ctx.strokeRect(100, 60, this.width - 200, this.height - 120);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('Microsoft Visual Basic - [Module1 (Code)]', 115, 80);

      const vbaLines = [
        "' The Origin: Where repetitive work became code",
        "Sub ProcessWeeklyInvoices()",
        "    Dim wbSource As Workbook, wsTarget As Worksheet",
        "    Dim i As Long, lastRow As Long",
        "    Set wsTarget = ThisWorkbook.Sheets('Import_Ready')",
        "    For i = 2 To lastRow",
        "        If Cells(i, 4).Value > 0 Then",
        "            CalculateVenueDifferential i, Cells(i, 3).Value",
        "        End If",
        "    Next i",
        "    Call ExportToAccountingFile",
        "End Sub",
      ];

      ctx.fillStyle = '#fef08a';
      ctx.font = '10px monospace';
      for (let l = 0; l < vbaLines.length; l++) {
        ctx.fillText(vbaLines[l], 120, 115 + l * 20);
      }
    } else if (this.exitBeatStage === 'payroll_sheet') {
      // 2. Fade to 5-Year Enterprise Payroll Era (Consortio)
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(120, 100, this.width - 240, this.height - 200);
      ctx.strokeStyle = '#38bdf8';
      ctx.strokeRect(120, 100, this.width - 240, this.height - 200);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('Next Chapter: Enterprise Corporate Operations (Consortio Group)', 150, 140);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '9px monospace';
      ctx.fillText('Scaling from 30 venue rosters to high-value executive salary disbursements.', 150, 180);
      ctx.fillText('Zero-error compliance and custom automated reconciliations.', 150, 210);
    } else if (this.exitBeatStage === 'ai_prompt') {
      // 3. Fade to Prompt Cursor (Current AI / Data Manager Era)
      ctx.fillStyle = '#090d16';
      ctx.fillRect(140, 140, this.width - 280, 180);
      ctx.strokeStyle = '#10b981';
      ctx.strokeRect(140, 140, this.width - 280, 180);

      ctx.fillStyle = '#10b981';
      ctx.font = '12px monospace';
      ctx.fillText('agent@analytics:~$', 160, 200);

      // Blinking cursor
      const cursorBlink = Math.sin(this.exitBeatTimer * 8) > 0 ? '█' : '';
      ctx.fillText('build automated solutions ' + cursorBlink, 310, 200);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px monospace';
      ctx.fillText('From VBA macros to enterprise data pipelines and agentic AI.', 160, 240);
    }
  }

  public handleCanvasClick(cx: number, cy: number) {
    if (this.activeModal === 'none') {
      // Check click on Station 1: Invoicing (X: 170-270, Y: 360-460)
      if (cx >= 160 && cx <= 280 && cy >= 360 && cy <= 470) {
        this.player.x = 220;
        this.player.y = 410;
        this.nearbyInteractable = 'station_invoicing';
        this.interact();
        return;
      }
      // Check click on Station 2: Fair Work (X: 370-470, Y: 360-470)
      if (cx >= 360 && cx <= 480 && cy >= 360 && cy <= 470) {
        this.player.x = 420;
        this.player.y = 410;
        this.nearbyInteractable = 'station_fairwork';
        this.interact();
        return;
      }
      // Check click on Station 3: Payroll (X: 580-700, Y: 330-470)
      if (cx >= 570 && cx <= 710 && cy >= 320 && cy <= 470) {
        this.player.x = 640;
        this.player.y = 410;
        this.nearbyInteractable = 'station_payroll';
        this.interact();
        return;
      }
      // Check click on NPCs
      for (const npc of this.npcs) {
        if (Math.hypot(cx - npc.x, cy - npc.y) < 45) {
          this.player.x = npc.x - 30;
          this.player.y = npc.y;
          this.nearbyInteractable = 'npc_' + npc.id;
          this.interact();
          return;
        }
      }
      // Check click on prompt at bottom
      if (this.nearbyInteractable && cy >= 480) {
        this.interact();
        return;
      }
      return;
    }

    const boxX = this.width / 2 - 280;
    const boxY = 80;
    const boxW = 560;

    // Check click on close / outside
    if (cx < boxX || cx > boxX + boxW || cy < boxY || cy > boxY + 380) {
      this.closeModal();
      return;
    }

    if (this.activeModal === 'invoicing') {
      if (this.invoicingPhase === 'manual_holding') {
        this.manualHoldProgress += 0.38;
        if (this.manualHoldProgress >= 1.0) {
          this.invoicingPhase = 'macro_ready';
          this.manualHoldErrorText = null;
        }
      } else if (this.invoicingPhase === 'macro_ready') {
        this.triggerInvoicingMacro();
      }
    } else if (this.activeModal === 'fairwork') {
      for (let i = 0; i < 3; i++) {
        if (cy >= boxY + 150 + i * 50 && cy <= boxY + 190 + i * 50) {
          this.answerFairWork(i);
        }
      }
    } else if (this.activeModal === 'payroll') {
      if (this.payrollPaidCount < this.payrollNames.length) {
        this.payRosterStaff();
      }
    }
  }

  public handleKeyDown(key: string): boolean {
    if (this.activeModal === 'none') return false;

    if (key === 'Escape') {
      this.closeModal();
      return true;
    }

    if (this.activeModal === 'invoicing') {
      if (key === ' ' || key === 'Enter') {
        if (this.invoicingPhase === 'macro_ready') {
          this.triggerInvoicingMacro();
          return true;
        }
      }
    } else if (this.activeModal === 'fairwork') {
      if (key === '1') {
        this.answerFairWork(0);
        return true;
      } else if (key === '2') {
        this.answerFairWork(1);
        return true;
      } else if (key === '3') {
        this.answerFairWork(2);
        return true;
      }
    } else if (this.activeModal === 'payroll') {
      if (key === ' ' || key === 'Enter') {
        if (this.payrollPaidCount < this.payrollNames.length) {
          this.payRosterStaff();
          return true;
        }
      }
    }
    return false;
  }

  public reset() {
    this.player.x = 100;
    this.player.y = 430;
    this.player.vx = 0;
    this.player.vy = 0;
    this.activeModal = 'none';
    this.activeNPCDialogue = null;
    this.manualHoldProgress = 0;
    this.payrollPaidCount = 0;
    this.payrollDeadline = 0;
  }
}
