/**
 * deskMinigame.ts
 *
 * Immersive 2013 Financial Accounting Intern Workstation (Cerno Consulting).
 * Features:
 * - First-person / top-down desk perspective,
 * - Microsoft Dynamics NAV 2013 terminal,
 * - Physical paper invoice audits with rubber stamps (Approve vs Flag Discrepancy),
 * - General Ledger batch reconciliation,
 * - Authentic 2013 office atmosphere, coffee mug, and interactive desk props.
 */

import { RetroChiptuneAudio } from './audio';

export interface InvoiceAuditTask {
  id: string;
  vendor: string;
  poNumber: string;
  date: string;
  poAmount: string;
  poAmountNum: number;
  bankAmount: string;
  bankAmountNum: number;
  description: string;
  taxAllocation: string;
  correctAction: 'approve' | 'flag' | 'post';
  explanation: string;
}

export interface StampedMark {
  type: 'approved' | 'flagged';
  x: number;
  y: number;
  rotation: number;
  text: string;
}

export class CernoDeskMiniGame {
  public isCompleted = false;
  public totalScoreEarned = 0;
  private currentStep = 0; // 0: Invoice 1, 1: Invoice 2, 2: Batch Post, 3: Completed
  private audio: RetroChiptuneAudio;

  // Stamp animations
  private activeStamp: {
    type: 'approved' | 'flagged' | 'posting';
    progress: number;
    targetX: number;
    targetY: number;
  } | null = null;

  private currentDocStamps: StampedMark[] = [];
  private feedbackText: { text: string; color: string; timer: number; y: number } | null = null;
  private animTime = 0;

  // Interactive Button hitboxes (updated during render)
  private btnApproveBox = { x: 0, y: 0, w: 0, h: 0 };
  private btnFlagBox = { x: 0, y: 0, w: 0, h: 0 };
  private btnPostBox = { x: 0, y: 0, w: 0, h: 0 };
  private btnExitBox = { x: 0, y: 0, w: 0, h: 0 };

  // Tasks authentic to Vivek's 2013 Cerno internship
  public readonly tasks: InvoiceAuditTask[] = [
    {
      id: 'task-1',
      vendor: 'SYDNEY IT SYSTEMS & HARDWARE',
      poNumber: 'PO-2013-0891',
      date: '18 MAR 2013',
      poAmount: '$1,250.00',
      poAmountNum: 1250,
      bankAmount: '$1,250.00',
      bankAmountNum: 1250,
      description: 'Navision client terminal upgrade & Cat6 patch cables',
      taxAllocation: 'GST: $113.64 | Net: $1,136.36',
      correctAction: 'approve',
      explanation: 'PO & Bank Statement MATCH perfectly ($1,250.00). Approved for GL posting!',
    },
    {
      id: 'task-2',
      vendor: 'ST LEONARDS FACILITY CLEANING',
      poNumber: 'PO-2013-0944',
      date: '04 APR 2013',
      poAmount: '$3,450.00',
      poAmountNum: 3450,
      bankAmount: '$3,540.00',
      bankAmountNum: 3540,
      description: 'Quarterly office carpet shampoo & HVAC sanitation',
      taxAllocation: 'GST: $313.64 (Requires manual adjustment)',
      correctAction: 'flag',
      explanation: 'DISCREPANCY DETECTED! Bank debited $3,540 vs PO $3,450 ($90 typo flagged for review).',
    },
    {
      id: 'task-3',
      vendor: 'MICROSOFT DYNAMICS NAV 2013',
      poNumber: 'BATCH-GL-CERNO-13',
      date: '30 JUN 2013',
      poAmount: '$4,700.00 (Debit)',
      poAmountNum: 4700,
      bankAmount: '$4,700.00 (Credit)',
      bankAmountNum: 4700,
      description: 'Month-End General Ledger reconciliation batch journals',
      taxAllocation: 'ATO Statutory BAS Allocation: 100% Compliant',
      correctAction: 'post',
      explanation: 'All journals balanced. Debits equal Credits. Ready to post batch to general ledger!',
    },
  ];

  // Callback when player exits or finishes
  public onExit: (earnedScore: number, isFinished: boolean) => void = () => {};

  constructor(audio: RetroChiptuneAudio) {
    this.audio = audio;
  }

  public reset() {
    this.currentStep = 0;
    this.isCompleted = false;
    this.totalScoreEarned = 0;
    this.activeStamp = null;
    this.currentDocStamps = [];
    this.feedbackText = null;
    this.animTime = 0;
  }

  public getCurrentStep(): number {
    return this.currentStep;
  }

  public update(dt: number) {
    this.animTime += dt;

    // Handle stamp down/up animation
    if (this.activeStamp) {
      this.activeStamp.progress += dt * 4.5;
      if (this.activeStamp.progress >= 1) {
        // Stamp impacted paper!
        this.audio.playStamp();
        this.currentDocStamps.push({
          type: this.activeStamp.type as 'approved' | 'flagged',
          x: this.activeStamp.targetX,
          y: this.activeStamp.targetY,
          rotation: (Math.random() - 0.5) * 0.14,
          text: this.activeStamp.type === 'approved' ? 'MATCHED & APPROVED' : 'AUDIT FLAG: MISMATCH',
        });
        this.activeStamp = null;

        // Advance task after a brief pause
        setTimeout(() => {
          this.advanceTask();
        }, 650);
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
  }

  public triggerAction(action: 'approve' | 'flag' | 'post') {
    if (this.activeStamp) return; // Wait for current stamp animation

    if (this.currentStep >= this.tasks.length) {
      // Already completed
      return;
    }

    const currentTask = this.tasks[this.currentStep];

    if (this.currentStep === 2) {
      // Task 3 is Navision batch post
      if (action === 'post' || action === 'approve') {
        this.audio.playTerminalChime();
        this.totalScoreEarned += 1000;
        this.feedbackText = {
          text: '+1,000 PTS: NAV BATCH RECONCILED!',
          color: '#38bdf8',
          timer: 1.8,
          y: 0,
        };
        this.currentStep++;
        this.isCompleted = true;
        this.totalScoreEarned += 1000; // Bonus for 100% completion
        this.audio.playVictory();
      }
      return;
    }

    const isCorrect = currentTask.correctAction === action;

    // Calculate stamp target relative to invoice sheet
    const targetX = 0; // will be offset in render
    const targetY = 0;

    this.activeStamp = {
      type: action === 'approve' ? 'approved' : 'flagged',
      progress: 0,
      targetX,
      targetY,
    };

    if (isCorrect) {
      this.totalScoreEarned += 1000;
      this.feedbackText = {
        text: `+1,000 PTS: ${action === 'approve' ? 'INVOICE VERIFIED!' : 'DISCREPANCY CAUGHT!'}`,
        color: action === 'approve' ? '#22c55e' : '#f59e0b',
        timer: 1.5,
        y: 0,
      };
    } else {
      this.feedbackText = {
        text: 'CORRECTED BY SENIOR ACCOUNTANT!',
        color: '#f87171',
        timer: 1.5,
        y: 0,
      };
    }
  }

  private advanceTask() {
    this.currentStep++;
    this.currentDocStamps = [];
    this.audio.playPaperRustle();

    if (this.currentStep >= this.tasks.length) {
      this.isCompleted = true;
      this.audio.playVictory();
      this.totalScoreEarned += 1000; // Completion bonus
      this.feedbackText = {
        text: '🏆 2013 INTERNSHIP ACCREDITED! +1,000 BONUS',
        color: '#fbbf24',
        timer: 2.5,
        y: 0,
      };
    }
  }

  public handleKey(key: string): boolean {
    const k = key.toLowerCase();
    if (k === 'escape') {
      this.onExit(this.totalScoreEarned, this.isCompleted);
      return true;
    }

    if (this.currentStep >= this.tasks.length) {
      if (k === ' ' || k === 'enter' || k === 'e') {
        this.onExit(this.totalScoreEarned, this.isCompleted);
        return true;
      }
      return false;
    }

    if (this.currentStep === 2) {
      // Step 3: Navision batch post
      if (k === ' ' || k === 'l' || k === 'enter' || k === 'j') {
        this.triggerAction('post');
        return true;
      }
    } else {
      // Steps 1 & 2: Approve or Flag
      if (k === 'j' || k === ' ' || k === '1') {
        this.triggerAction('approve');
        return true;
      } else if (k === 'k' || k === '2') {
        this.triggerAction('flag');
        return true;
      }
    }

    return false;
  }

  public handleClick(x: number, y: number): boolean {
    // Check Exit button
    if (this.isInside(x, y, this.btnExitBox)) {
      this.onExit(this.totalScoreEarned, this.isCompleted);
      return true;
    }

    if (this.currentStep >= this.tasks.length) {
      // Click anywhere or on exit button to leave
      this.onExit(this.totalScoreEarned, this.isCompleted);
      return true;
    }

    if (this.currentStep === 2) {
      if (this.isInside(x, y, this.btnPostBox)) {
        this.triggerAction('post');
        return true;
      }
    } else {
      if (this.isInside(x, y, this.btnApproveBox)) {
        this.triggerAction('approve');
        return true;
      } else if (this.isInside(x, y, this.btnFlagBox)) {
        this.triggerAction('flag');
        return true;
      }
    }

    return false;
  }

  private isInside(
    x: number,
    y: number,
    box: { x: number; y: number; w: number; h: number }
  ): boolean {
    return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
  }

  public render(ctx: CanvasRenderingContext2D, width: number, height: number) {
    ctx.save();

    // 1. DESK BASE: Rich office woodgrain surface
    const deskGrad = ctx.createLinearGradient(0, 0, 0, height);
    deskGrad.addColorStop(0, '#2d1808');
    deskGrad.addColorStop(0.3, '#3e220e');
    deskGrad.addColorStop(1, '#231206');
    ctx.fillStyle = deskGrad;
    ctx.fillRect(0, 0, width, height);

    // Warm desk mat / blotter
    const matMargin = 24;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.fillRect(matMargin, 48, width - matMargin * 2, height - 60);
    ctx.strokeRect(matMargin, 48, width - matMargin * 2, height - 60);

    // 2. TOP BANNER: Time Machine / 2013 Cerno intern header
    this.renderHeader(ctx, width);

    // 3. RETRO CRT / LCD MONITOR (Top-Right): Microsoft Navision 2013
    const monitorW = Math.min(380, width * 0.42);
    const monitorH = 200;
    const monitorX = width - monitorW - 36;
    const monitorY = 64;
    this.renderNavisionMonitor(ctx, monitorX, monitorY, monitorW, monitorH);

    // 4. DESK PROPS: Coffee Mug & Sticky Notes
    this.renderDeskProps(ctx, monitorX, monitorY + monitorH + 16);

    // 5. MAIN WORK AREA (Left): Physical Paper Invoice or Batch Summary
    const paperW = Math.min(460, width * 0.5);
    const paperH = Math.min(370, height - 170);
    const paperX = matMargin + 20;
    const paperY = 68;

    if (this.currentStep < 2) {
      this.renderInvoiceSheet(ctx, paperX, paperY, paperW, paperH);
    } else if (this.currentStep === 2) {
      this.renderNavisionBatchSheet(ctx, paperX, paperY, paperW, paperH);
    } else {
      this.renderAccreditedCertificate(ctx, paperX, paperY, paperW, paperH);
    }

    // 6. ACTION CONTROLS / STAMPS (Bottom Bar)
    this.renderActionControls(ctx, width, height);

    // 7. ACTIVE STAMP IN FLIGHT (Animation)
    if (this.activeStamp) {
      this.renderFlyingStamp(ctx, paperX + paperW / 2, paperY + paperH / 2);
    }

    // 8. FLOATING FEEDBACK POPUP
    if (this.feedbackText) {
      ctx.save();
      ctx.font = '900 16px "Courier New", monospace';
      ctx.fillStyle = this.feedbackText.color;
      ctx.shadowColor = this.feedbackText.color;
      ctx.shadowBlur = 12;
      ctx.textAlign = 'center';
      ctx.fillText(this.feedbackText.text, width / 2, height / 2 + this.feedbackText.y);
      ctx.restore();
    }

    ctx.restore();
  }

  private renderHeader(ctx: CanvasRenderingContext2D, width: number) {
    // Header Bar
    ctx.fillStyle = 'rgba(7, 10, 20, 0.95)';
    ctx.fillRect(0, 0, width, 44);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 44);
    ctx.lineTo(width, 44);
    ctx.stroke();

    // Time-Machine Tag
    ctx.font = '900 12px "Courier New", monospace';
    ctx.fillStyle = '#10b981';
    ctx.textAlign = 'left';
    ctx.fillText('⏳ TIME-WARP 2013 // CERNO FINANCIAL SYSTEMS INTERNSHIP', 16, 26);

    // Score & Step badge
    ctx.font = '700 11px sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'right';
    const stepText =
      this.currentStep < 3 ? `TASK ${this.currentStep + 1} OF 3` : 'ALL TASKS CLEARED 🌟';
    ctx.fillText(
      `SCORE: +${this.totalScoreEarned} PTS   |   ${stepText}`,
      width - 150,
      26
    );

    // Exit Button [ESC]
    const exitW = 120;
    const exitH = 28;
    const exitX = width - exitW - 12;
    const exitY = 8;
    this.btnExitBox = { x: exitX, y: exitY, w: exitW, h: exitH };

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.fillRect(exitX, exitY, exitW, exitH);
    ctx.strokeRect(exitX, exitY, exitW, exitH);

    ctx.font = '800 10px monospace';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText('✖ EXIT [ESC]', exitX + exitW / 2, exitY + 18);
  }

  private renderInvoiceSheet(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ) {
    const task = this.tasks[this.currentStep];

    // Sheet drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x + 5, y + 5, w, h);

    // Crisp parchment paper
    ctx.fillStyle = '#fdfbf7';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#d6d3cd';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);

    // Corporate Header
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CERNO CONSULTING — AUDIT & ACCOUNTS PAYABLE', x + 18, y + 26);

    ctx.font = '700 9px monospace';
    ctx.fillStyle = '#64748b';
    ctx.fillText(`DOCUMENT REF: ${task.poNumber}    DATE: ${task.date}`, x + 18, y + 42);

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 48);
    ctx.lineTo(x + w - 18, y + 48);
    ctx.stroke();

    // Vendor Information
    ctx.font = '700 10px sans-serif';
    ctx.fillStyle = '#1e293b';
    ctx.fillText(`VENDOR: ${task.vendor}`, x + 18, y + 68);

    ctx.font = '500 9px sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(`Line Description: ${task.description}`, x + 18, y + 84);
    ctx.fillText(`Statutory Tax Allocation: ${task.taxAllocation}`, x + 18, y + 98);

    // 2-Column Comparison Box (PO vs Bank Statement)
    const boxY = y + 112;
    const boxH = 92;
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(x + 18, boxY, w - 36, boxH);
    ctx.strokeStyle = '#cbd5e1';
    ctx.strokeRect(x + 18, boxY, w - 36, boxH);

    // Column 1: PO Approved Total
    ctx.font = '800 10px sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('PURCHASE ORDER TOTAL:', x + 28, boxY + 24);
    ctx.font = '900 16px "Courier New", monospace';
    ctx.fillStyle = '#047857';
    ctx.fillText(task.poAmount, x + 28, boxY + 46);

    // Column 2: Bank Statement Journal
    const col2X = x + (w - 36) / 2 + 18;
    ctx.font = '800 10px sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('DAILY BANK STATEMENT:', col2X, boxY + 24);
    ctx.font = '900 16px "Courier New", monospace';
    const isMismatch = task.poAmountNum !== task.bankAmountNum;
    ctx.fillStyle = isMismatch ? '#b91c1c' : '#047857';
    ctx.fillText(task.bankAmount, col2X, boxY + 46);

    // Comparison Status Pill
    ctx.font = '700 9px sans-serif';
    if (isMismatch) {
      ctx.fillStyle = '#dc2626';
      ctx.fillText('⚠ ALERT: Bank charge differs from PO by +$90.00!', x + 28, boxY + 76);
    } else {
      ctx.fillStyle = '#16a34a';
      ctx.fillText('✔ CHECK: General Ledger & Bank lines reconcile 1:1.', x + 28, boxY + 76);
    }

    // Explanatory Intern Note
    ctx.font = 'italic 9px sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.fillText(
      `Intern Audit Action: ${task.correctAction === 'approve' ? 'Verify match & STAMP APPROVED [J]' : 'Detect typo & STAMP FLAG DISCREPANCY [K]'}`,
      x + 18,
      y + h - 22
    );

    // Render Applied Stamps on this document
    for (const stamp of this.currentDocStamps) {
      ctx.save();
      ctx.translate(x + w / 2 + stamp.x, y + h / 2 + 30 + stamp.y);
      ctx.rotate(stamp.rotation);

      const color = stamp.type === 'approved' ? '#16a34a' : '#dc2626';
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(-90, -22, 180, 44);

      ctx.font = '900 13px "Courier New", monospace';
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.fillText(stamp.text, 0, 4);

      ctx.font = '700 8px monospace';
      ctx.fillText('CERNO FINANCIAL SYSTEMS // 2013', 0, 16);
      ctx.restore();
    }
  }

  private renderNavisionBatchSheet(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ) {
    const task = this.tasks[2];

    // Drop shadow & Paper background
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x + 5, y + 5, w, h);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    // Header
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(x, y, w, 36);
    ctx.fillStyle = '#fff';
    ctx.font = '900 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('MICROSOFT DYNAMICS NAV 2013 — GL BATCH VERIFY', x + 16, y + 22);

    ctx.font = '700 10px sans-serif';
    ctx.fillStyle = '#1e293b';
    ctx.fillText('BATCH POSTING JOURNAL SUMMARY', x + 16, y + 60);

    ctx.font = '500 9px monospace';
    ctx.fillStyle = '#475569';
    ctx.fillText(`Batch Code: ${task.poNumber}   Date: ${task.date}`, x + 16, y + 76);
    ctx.fillText('Status: Pre-audit complete. No discrepancy flags remaining.', x + 16, y + 92);

    // Ledger Balancing Grid
    const gridY = y + 108;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 16, gridY, w - 32, 90);

    ctx.font = '800 11px monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('ACCOUNT                DEBIT          CREDIT', x + 26, gridY + 24);

    ctx.font = '600 10px monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('1010 - Cash At Bank                   $4,700.00', x + 26, gridY + 44);
    ctx.fillText('2010 - Accounts Payable  $4,700.00             ', x + 26, gridY + 60);

    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 26, gridY + 68);
    ctx.lineTo(x + w - 42, gridY + 68);
    ctx.stroke();

    ctx.fillStyle = '#4ade80';
    ctx.font = '900 11px monospace';
    ctx.fillText('JOURNAL BALANCE:        $4,700.00      $4,700.00  ✔', x + 26, gridY + 82);

    // Prompt to post batch
    ctx.font = '800 11px sans-serif';
    ctx.fillStyle = '#0369a1';
    ctx.fillText('FINAL ACTION: POST GENERAL LEDGER BATCH [SPACE / CLICK BELOW]', x + 16, y + h - 22);
  }

  private renderAccreditedCertificate(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ) {
    // Certificate parchment
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);

    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);

    // Seal
    ctx.font = '40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏅', x + w / 2, y + 54);

    ctx.font = '900 14px "Courier New", monospace';
    ctx.fillStyle = '#78350f';
    ctx.fillText('CERNO FINANCIAL SYSTEMS // 2013', x + w / 2, y + 84);

    ctx.font = '800 12px sans-serif';
    ctx.fillStyle = '#92400e';
    ctx.fillText('INTERNSHIP AUDIT ACCREDITATION CONFERRED', x + w / 2, y + 104);

    ctx.font = '500 10px sans-serif';
    ctx.fillStyle = '#451a03';
    ctx.fillText('Awarded to Vivek Anand Nakarmi for outstanding general ledger', x + w / 2, y + 130);
    ctx.fillText('reconciliations, multi-line vendor invoice auditing, and', x + w / 2, y + 146);
    ctx.fillText('zero-discrepancy Microsoft Navision journal archiving.', x + w / 2, y + 162);

    // Big green verified stamp
    ctx.save();
    ctx.translate(x + w / 2, y + 224);
    ctx.rotate(-0.06);
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 3;
    ctx.strokeRect(-120, -22, 240, 44);
    ctx.font = '900 14px monospace';
    ctx.fillStyle = '#15803d';
    ctx.fillText('100% AUDIT ACCURACY CONFIRMED', 0, 5);
    ctx.restore();

    ctx.font = '800 11px sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('PRESS [ESC] OR CLICK BELOW TO RETURN TO STREET', x + w / 2, y + h - 22);
  }

  private renderNavisionMonitor(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ) {
    // CRT Bezel (Beige 2013 plastic casing)
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x - 8, y - 8, w + 16, h + 16);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 8, y - 8, w + 16, h + 16);

    // Brand logo on bezel
    ctx.font = '700 8px sans-serif';
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'center';
    ctx.fillText('CERNO SYSTEMS - LCD 2013', x + w / 2, y + h + 6);

    // Screen Glass
    ctx.fillStyle = '#020617';
    ctx.fillRect(x, y, w, h);

    // Navision Header bar (Classic 2013 blue)
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(x, y, w, 20);
    ctx.font = '800 9px monospace';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.fillText('MS Dynamics NAV 2013 [GL Ledger]', x + 6, y + 14);

    // Grid content inside Navision
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 4, y + 24, w - 8, h - 28);

    ctx.font = '600 8px monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('DATE      PO REF        STATUS       BALANCE', x + 8, y + 38);

    const entries = [
      { d: '18/03/13', po: 'PO-0891', s: this.currentStep > 0 ? 'MATCHED' : 'PENDING', b: '$1,250.00' },
      { d: '04/04/13', po: 'PO-0944', s: this.currentStep > 1 ? 'FLAGGED' : 'PENDING', b: '$3,450.00' },
      { d: '30/06/13', po: 'GL-BATCH', s: this.currentStep > 2 ? 'POSTED' : 'READY', b: '$4,700.00' },
    ];

    entries.forEach((entry, idx) => {
      const rowY = y + 54 + idx * 16;
      ctx.fillStyle = entry.s === 'MATCHED' || entry.s === 'POSTED' ? '#22c55e' : entry.s === 'FLAGGED' ? '#ef4444' : '#94a3b8';
      ctx.fillText(`${entry.d}  ${entry.po}      ${entry.s.padEnd(8)}   ${entry.b}`, x + 8, rowY);
    });

    // Blinking terminal cursor
    if (Math.floor(this.animTime * 3) % 2 === 0) {
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(x + 8, y + 104, 6, 9);
    }
    ctx.font = '700 8px monospace';
    ctx.fillStyle = '#64748b';
    ctx.fillText('Navision SQL connection: ACTIVE (100% sync)', x + 18, y + 112);
  }

  private renderDeskProps(ctx: CanvasRenderingContext2D, x: number, y: number) {
    // 1. Ceramic Coffee Mug ("Cerno 2013")
    const mugX = x + 30;
    const mugY = y + 24;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(mugX, mugY, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#451a03'; // Coffee inside
    ctx.beginPath();
    ctx.arc(mugX, mugY, 14, 0, Math.PI * 2);
    ctx.fill();

    // Steam curls
    const steamOffset = (this.animTime * 20) % 30;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(mugX - 4, mugY - 16 - steamOffset * 0.4);
    ctx.quadraticCurveTo(mugX, mugY - 26 - steamOffset * 0.4, mugX - 2, mugY - 34 - steamOffset * 0.4);
    ctx.stroke();

    // 2. Yellow Sticky Note with Accounting Hint
    const noteX = mugX + 44;
    const noteY = y + 4;
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(noteX, noteY, 140, 68);
    ctx.strokeStyle = '#fde047';
    ctx.strokeRect(noteX, noteY, 140, 68);

    ctx.font = '800 8px sans-serif';
    ctx.fillStyle = '#854d0e';
    ctx.textAlign = 'left';
    ctx.fillText('📌 INTERN HANDBOOK:', noteX + 8, noteY + 16);
    ctx.font = '600 7.5px sans-serif';
    ctx.fillText('• Check PO vs Bank line 1:1', noteX + 8, noteY + 30);
    ctx.fillText('• Flag discrepancies > $0', noteX + 8, noteY + 44);
    ctx.fillText('• Post GL batch by 5pm!', noteX + 8, noteY + 58);
  }

  private renderActionControls(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
  ) {
    const bottomH = 72;
    const bottomY = height - bottomH;

    // Dark control tray background
    ctx.fillStyle = 'rgba(7, 10, 20, 0.95)';
    ctx.fillRect(0, bottomY, width, bottomH);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, bottomY);
    ctx.lineTo(width, bottomY);
    ctx.stroke();

    if (this.currentStep < 2) {
      // 2 STAMPS: [APPROVE] and [FLAG]
      const btnW = Math.min(220, width * 0.38);
      const btnH = 46;
      const spacing = 16;
      const totalW = btnW * 2 + spacing;
      const startX = width / 2 - totalW / 2;
      const btnY = bottomY + 13;

      // 1. APPROVE STAMP BUTTON
      this.btnApproveBox = { x: startX, y: btnY, w: btnW, h: btnH };
      ctx.fillStyle = '#065f46';
      ctx.fillRect(startX, btnY, btnW, btnH);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(startX, btnY, btnW, btnH);

      ctx.font = '900 12px monospace';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText('✔ STAMP APPROVED [J]', startX + btnW / 2, btnY + 22);
      ctx.font = '700 8px sans-serif';
      ctx.fillStyle = '#a7f3d0';
      ctx.fillText('Match Verified 1:1', startX + btnW / 2, btnY + 36);

      // 2. FLAG DISCREPANCY BUTTON
      const flagX = startX + btnW + spacing;
      this.btnFlagBox = { x: flagX, y: btnY, w: btnW, h: btnH };
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(flagX, btnY, btnW, btnH);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(flagX, btnY, btnW, btnH);

      ctx.font = '900 12px monospace';
      ctx.fillStyle = '#fff';
      ctx.fillText('🚩 FLAG DISCREPANCY [K]', flagX + btnW / 2, btnY + 22);
      ctx.font = '700 8px sans-serif';
      ctx.fillStyle = '#fecaca';
      ctx.fillText('Audit Mismatch Detected', flagX + btnW / 2, btnY + 36);
    } else if (this.currentStep === 2) {
      // BATCH POST BUTTON
      const btnW = Math.min(360, width * 0.6);
      const btnH = 46;
      const btnX = width / 2 - btnW / 2;
      const btnY = bottomY + 13;
      this.btnPostBox = { x: btnX, y: btnY, w: btnW, h: btnH };

      ctx.fillStyle = '#0369a1';
      ctx.fillRect(btnX, btnY, btnW, btnH);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(btnX, btnY, btnW, btnH);

      ctx.font = '900 13px monospace';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText('⚡ POST NAV BATCH TO GENERAL LEDGER [SPACE]', btnX + btnW / 2, btnY + 22);
      ctx.font = '700 8.5px sans-serif';
      ctx.fillStyle = '#bae6fd';
      ctx.fillText('Finalize 2013 Internship Month-End Audit', btnX + btnW / 2, btnY + 36);
    } else {
      // RETURN TO STREET BUTTON
      const btnW = Math.min(320, width * 0.55);
      const btnH = 46;
      const btnX = width / 2 - btnW / 2;
      const btnY = bottomY + 13;
      this.btnExitBox = { x: btnX, y: btnY, w: btnW, h: btnH };

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(btnX, btnY, btnW, btnH);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(btnX, btnY, btnW, btnH);

      ctx.font = '900 13px monospace';
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'center';
      ctx.fillText('🚪 RETURN TO ARCADE STREET [ESC / ENTER]', btnX + btnW / 2, btnY + 22);
      ctx.font = '700 8.5px sans-serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('Claim +3,000 Pts & Accredited Dossier Badge', btnX + btnW / 2, btnY + 36);
    }
  }

  private renderFlyingStamp(
    ctx: CanvasRenderingContext2D,
    paperCenterX: number,
    paperCenterY: number
  ) {
    if (!this.activeStamp) return;

    const scale = 1.4 - this.activeStamp.progress * 0.4; // Stamps down from high to paper
    const isApprove = this.activeStamp.type === 'approved';

    ctx.save();
    ctx.translate(paperCenterX, paperCenterY);
    ctx.scale(scale, scale);

    // Wooden handle of rubber stamp
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(0, -32, 16, 0, Math.PI * 2);
    ctx.fill();

    // Stamp brass ferrule
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-10, -20, 20, 12);

    // Rubber stamp block
    ctx.fillStyle = isApprove ? '#065f46' : '#7f1d1d';
    ctx.fillRect(-70, -8, 140, 26);
    ctx.strokeStyle = isApprove ? '#34d399' : '#f87171';
    ctx.lineWidth = 2;
    ctx.strokeRect(-70, -8, 140, 26);

    ctx.font = '900 10px monospace';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(isApprove ? 'APPROVED' : 'FLAGGED', 0, 9);

    ctx.restore();
  }
}
