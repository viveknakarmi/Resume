/**
 * deskMinigame.ts
 *
 * Immersive 2013 Cerno Financial Systems PC Workstation Simulator.
 * Features:
 * - Authentic 2013 Dell widescreen computer monitor & Windows 7 desktop environment,
 * - Stage 1: Scanned Invoice & Microsoft Dynamics NAV 2013 ledger matching,
 * - Stage 2: Microsoft Outlook 2013 Accounts Receivable discrepancy email drafter,
 * - Stage 3: Windows File Explorer corporate compliance filing & archiving,
 * - Full mouse, touch, and keyboard shortcut support (`J`, `K`, `Space`, `Enter`, `Esc`).
 */

import { RetroChiptuneAudio } from './audio';

export interface InvoiceMatchItem {
  id: string;
  vendor: string;
  poNumber: string;
  date: string;
  poAmount: string;
  poAmountNum: number;
  bankAmount: string;
  bankAmountNum: number;
  description: string;
  correctAction: 'approve' | 'flag';
  explanation: string;
}

export class CernoDeskMiniGame {
  public isCompleted = false;
  public totalScoreEarned = 0;
  private currentStage: 'invoice_match' | 'ar_email' | 'filing' | 'completed' = 'invoice_match';
  private invoiceSubStep = 0; // 0 = Invoice 1 (Match), 1 = Invoice 2 (Mismatch)
  private audio: RetroChiptuneAudio;

  // AR Email state
  public isEmailAttached = false;
  public isEmailSent = false;

  // Filing state
  public filingProgress = 0;
  public isFilesArchived = false;

  // Visual & Feedback state
  private animTime = 0;
  private feedbackText: { text: string; color: string; timer: number; y: number } | null = null;

  // Interactive Button Hitboxes
  private btnMatchBox = { x: 0, y: 0, w: 0, h: 0 };
  private btnFlagBox = { x: 0, y: 0, w: 0, h: 0 };
  private btnAttachBox = { x: 0, y: 0, w: 0, h: 0 };
  private btnSendEmailBox = { x: 0, y: 0, w: 0, h: 0 };
  private btnArchiveFilesBox = { x: 0, y: 0, w: 0, h: 0 };
  private btnLogOffBox = { x: 0, y: 0, w: 0, h: 0 };
  private btnWindowCloseBox = { x: 0, y: 0, w: 0, h: 0 };

  // Invoices for Stage 1
  public readonly invoices: InvoiceMatchItem[] = [
    {
      id: 'inv-1',
      vendor: 'SYDNEY IT SYSTEMS & HARDWARE',
      poNumber: 'PO-2013-0891',
      date: '18 MAR 2013',
      poAmount: '$1,250.00',
      poAmountNum: 1250,
      bankAmount: '$1,250.00',
      bankAmountNum: 1250,
      description: 'Navision client terminals & Cat6 patch cables',
      correctAction: 'approve',
      explanation: 'PO and Navision bank statement match 1:1 ($1,250.00). Reconciled!',
    },
    {
      id: 'inv-2',
      vendor: 'ST LEONARDS FACILITY CLEANING',
      poNumber: 'PO-2013-0944',
      date: '04 APR 2013',
      poAmount: '$3,450.00',
      poAmountNum: 3450,
      bankAmount: '$3,540.00',
      bankAmountNum: 3540,
      description: 'Quarterly office carpet shampoo & HVAC sanitation',
      correctAction: 'flag',
      explanation: 'Variance caught! Bank charged $3,540 vs PO $3,450 ($90 discrepancy).',
    },
  ];

  // Callback when player logs off or exits
  public onExit: (earnedScore: number, isFinished: boolean) => void = () => {};

  constructor(audio: RetroChiptuneAudio) {
    this.audio = audio;
  }

  public reset() {
    this.currentStage = 'invoice_match';
    this.invoiceSubStep = 0;
    this.isCompleted = false;
    this.totalScoreEarned = 0;
    this.isEmailAttached = false;
    this.isEmailSent = false;
    this.filingProgress = 0;
    this.isFilesArchived = false;
    this.feedbackText = null;
    this.animTime = 0;
  }

  public getCurrentStage(): string {
    return this.currentStage;
  }

  public getInvoiceSubStep(): number {
    return this.invoiceSubStep;
  }

  public update(dt: number) {
    this.animTime += dt;

    // Handle filing progress bar animation
    if (this.currentStage === 'filing' && this.isFilesArchived && this.filingProgress < 1) {
      this.filingProgress += dt * 1.8;
      if (this.filingProgress >= 1) {
        this.filingProgress = 1;
        this.currentStage = 'completed';
        this.isCompleted = true;
        this.totalScoreEarned += 1000; // Completion bonus
        this.audio.playVictory();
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

  // --- ACTIONS ---

  public triggerAction(action: 'approve' | 'flag' | 'post') {
    if (this.currentStage === 'invoice_match') {
      this.matchInvoice(action === 'flag' ? 'flag' : 'approve');
    } else if (this.currentStage === 'ar_email') {
      this.sendArEmail();
    } else if (this.currentStage === 'filing') {
      this.archiveFiles();
    } else if (this.currentStage === 'completed') {
      this.onExit(this.totalScoreEarned, this.isCompleted);
    }
  }

  public matchInvoice(action: 'approve' | 'flag') {
    if (this.currentStage !== 'invoice_match') return;

    this.audio.playMouseClick();
    const currentInv = this.invoices[this.invoiceSubStep];
    const isCorrect = currentInv.correctAction === action;

    if (isCorrect) {
      this.totalScoreEarned += 1000;
      this.audio.playTerminalChime();
      this.feedbackText = {
        text: action === 'approve' ? '✔ +1,000 PTS: INVOICE RECONCILED!' : '🚩 +1,000 PTS: $90 VARIANCE CAUGHT!',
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

    if (this.invoiceSubStep === 0) {
      this.invoiceSubStep = 1;
    } else {
      // Advance to Stage 2: Outlook AR Email
      setTimeout(() => {
        this.currentStage = 'ar_email';
        this.audio.playPaperRustle();
      }, 700);
    }
  }

  public toggleEmailAttachment() {
    if (this.currentStage !== 'ar_email' || this.isEmailSent) return;
    this.audio.playMouseClick();
    this.isEmailAttached = !this.isEmailAttached;
    this.feedbackText = {
      text: this.isEmailAttached ? '📎 DISCREPANCY NOTE ATTACHED' : 'ATTACHMENT REMOVED',
      color: '#38bdf8',
      timer: 1.2,
      y: 0,
    };
  }

  public sendArEmail() {
    if (this.currentStage !== 'ar_email' || this.isEmailSent) return;
    this.isEmailSent = true;
    this.audio.playEmailSend();
    this.totalScoreEarned += 1000;
    this.feedbackText = {
      text: '✉️ +1,000 PTS: AR REMITTANCE EMAIL SENT!',
      color: '#38bdf8',
      timer: 1.8,
      y: 0,
    };

    // Advance to Stage 3: File Explorer Archiving
    setTimeout(() => {
      this.currentStage = 'filing';
      this.audio.playPaperRustle();
    }, 850);
  }

  public archiveFiles() {
    if (this.currentStage !== 'filing' || this.isFilesArchived) return;
    this.isFilesArchived = true;
    this.audio.playFilingSound();
    this.feedbackText = {
      text: '📂 ARCHIVING AUDITED JOURNALS...',
      color: '#a855f7',
      timer: 1.5,
      y: 0,
    };
  }

  // --- INPUT HANDLING ---

  public handleKey(key: string): boolean {
    const k = key.toLowerCase();
    if (k === 'escape') {
      this.onExit(this.totalScoreEarned, this.isCompleted);
      return true;
    }

    if (this.currentStage === 'invoice_match') {
      if (k === 'j' || k === '1' || k === 'enter' || k === ' ') {
        this.matchInvoice(this.invoiceSubStep === 0 ? 'approve' : 'flag');
        return true;
      } else if (k === 'k' || k === '2') {
        this.matchInvoice('flag');
        return true;
      }
    } else if (this.currentStage === 'ar_email') {
      if (k === 'a') {
        this.toggleEmailAttachment();
        return true;
      } else if (k === ' ' || k === 'enter' || k === 'j') {
        this.sendArEmail();
        return true;
      }
    } else if (this.currentStage === 'filing') {
      if (k === ' ' || k === 'enter' || k === 'j') {
        this.archiveFiles();
        return true;
      }
    } else if (this.currentStage === 'completed') {
      if (k === ' ' || k === 'enter' || k === 'e') {
        this.onExit(this.totalScoreEarned, this.isCompleted);
        return true;
      }
    }

    return false;
  }

  public handleClick(x: number, y: number): boolean {
    // Top Window Close Button [X] or Taskbar Log Off
    if (this.isInside(x, y, this.btnWindowCloseBox) || this.isInside(x, y, this.btnLogOffBox)) {
      this.onExit(this.totalScoreEarned, this.isCompleted);
      return true;
    }

    if (this.currentStage === 'invoice_match') {
      if (this.isInside(x, y, this.btnMatchBox)) {
        this.matchInvoice('approve');
        return true;
      } else if (this.isInside(x, y, this.btnFlagBox)) {
        this.matchInvoice('flag');
        return true;
      }
    } else if (this.currentStage === 'ar_email') {
      if (this.isInside(x, y, this.btnAttachBox)) {
        this.toggleEmailAttachment();
        return true;
      } else if (this.isInside(x, y, this.btnSendEmailBox)) {
        this.sendArEmail();
        return true;
      }
    } else if (this.currentStage === 'filing') {
      if (this.isInside(x, y, this.btnArchiveFilesBox)) {
        this.archiveFiles();
        return true;
      }
    } else if (this.currentStage === 'completed') {
      this.onExit(this.totalScoreEarned, this.isCompleted);
      return true;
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

  // --- RENDERING ---

  public render(ctx: CanvasRenderingContext2D, width: number, height: number) {
    ctx.save();

    // 1. PHYSICAL DELL 2013 MONITOR FRAME & BEZEL
    this.renderMonitorFrame(ctx, width, height);

    // Screen display viewport dimensions
    const framePadX = 32;
    const framePadY = 28;
    const screenX = framePadX;
    const screenY = framePadY;
    const screenW = width - framePadX * 2;
    const screenH = height - framePadY * 2 - 20;

    // 2. WINDOWS 7 DESKTOP BACKGROUND
    this.renderWindowsDesktop(ctx, screenX, screenY, screenW, screenH);

    // 3. ACTIVE APPLICATION WINDOW
    const winX = screenX + 16;
    const winY = screenY + 16;
    const winW = screenW - 32;
    const winH = screenH - 56;

    if (this.currentStage === 'invoice_match') {
      this.renderNavisionInvoiceWindow(ctx, winX, winY, winW, winH);
    } else if (this.currentStage === 'ar_email') {
      this.renderOutlookArWindow(ctx, winX, winY, winW, winH);
    } else if (this.currentStage === 'filing') {
      this.renderFileExplorerWindow(ctx, winX, winY, winW, winH);
    } else {
      this.renderAccreditedDialog(ctx, winX, winY, winW, winH);
    }

    // 4. WINDOWS 7 TASKBAR
    this.renderWindowsTaskbar(ctx, screenX, screenY + screenH - 32, screenW, 32);

    // 5. FLOATING FEEDBACK POPUP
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

  private renderMonitorFrame(ctx: CanvasRenderingContext2D, width: number, height: number) {
    // Monitor casing dark matte plastic
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, width, height);

    // Outer rim highlight
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, width - 4, height - 4);

    // Bottom bezel banner
    const bottomBarY = height - 26;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, bottomBarY, width, 26);

    // Dell-style metallic badge center
    ctx.beginPath();
    ctx.arc(width / 2, bottomBarY + 12, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#475569';
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '800 8px sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.fillText('DELL', width / 2, bottomBarY + 15);

    // Monitor Power LED (Right)
    const ledX = width - 40;
    const ledY = bottomBarY + 12;
    ctx.beginPath();
    ctx.arc(ledX, ledY, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#22c55e'; // Glowing green power LED
    ctx.shadowColor = '#22c55e';
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  private renderWindowsDesktop(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ) {
    // Windows 7 Corporate St Leonards Wallpaper Gradient
    const bgGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    bgGrad.addColorStop(0, '#0284c7');
    bgGrad.addColorStop(0.4, '#0369a1');
    bgGrad.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(x, y, w, h);

    // Subtle Cerno Corporate Watermark
    ctx.font = '900 32px sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.textAlign = 'center';
    ctx.fillText('CERNO CONSULTING — ST LEONARDS', x + w / 2, y + h / 2 + 10);
  }

  private renderNavisionInvoiceWindow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ) {
    const inv = this.invoices[this.invoiceSubStep];

    // Window Aero Glass Frame
    this.renderAeroWindowFrame(
      ctx,
      x,
      y,
      w,
      h,
      'Microsoft Dynamics NAV 2013 — [Accounts Payable Invoice Matching]'
    );

    const bodyY = y + 32;
    const bodyH = h - 32;

    // Split View: Left (Scanned PDF) & Right (Navision GL Record)
    const splitW = (w - 30) / 2;

    // --- LEFT PANE: Scanned Vendor PDF Invoice ---
    const leftX = x + 10;
    const leftY = bodyY + 10;
    const leftH = bodyH - 68;

    // PDF Viewer Outer Border
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(leftX, leftY, splitW, leftH);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.strokeRect(leftX, leftY, splitW, leftH);

    // PDF Sheet
    const sheetPad = 10;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(leftX + sheetPad, leftY + sheetPad, splitW - sheetPad * 2, leftH - sheetPad * 2);
    ctx.strokeStyle = '#cbd5e1';
    ctx.strokeRect(leftX + sheetPad, leftY + sheetPad, splitW - sheetPad * 2, leftH - sheetPad * 2);

    // PDF Header
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('📄 SCANNED TAX INVOICE', leftX + 18, leftY + 28);

    ctx.font = '600 8.5px monospace';
    ctx.fillStyle = '#64748b';
    ctx.fillText(`PO Ref: ${inv.poNumber}   Date: ${inv.date}`, leftX + 18, leftY + 44);

    ctx.fillStyle = '#1e293b';
    ctx.font = '700 9.5px sans-serif';
    ctx.fillText(`Vendor: ${inv.vendor}`, leftX + 18, leftY + 68);

    ctx.font = '500 8.5px sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(`Description: ${inv.description}`, leftX + 18, leftY + 86);

    // PO Invoiced Amount Box
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(leftX + 18, leftY + 104, splitW - 56, 42);
    ctx.strokeStyle = '#cbd5e1';
    ctx.strokeRect(leftX + 18, leftY + 104, splitW - 56, 42);

    ctx.font = '700 9px sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.fillText('PURCHASE ORDER TOTAL:', leftX + 26, leftY + 120);

    ctx.font = '900 15px "Courier New", monospace';
    ctx.fillStyle = '#047857';
    ctx.fillText(inv.poAmount, leftX + 26, leftY + 138);

    // --- RIGHT PANE: Navision 2013 General Ledger Record ---
    const rightX = leftX + splitW + 10;
    const rightY = leftY;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(rightX, rightY, splitW, leftH);
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rightX, rightY, splitW, leftH);

    // Navision Bar
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(rightX, rightY, splitW, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 10px monospace';
    ctx.fillText('NAV 2013: DAILY BANK JOURNAL LINE', rightX + 12, rightY + 17);

    // Journal Entry Details
    ctx.font = '600 9px monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('GL ACC: 2010 - Accounts Payable', rightX + 12, rightY + 46);
    ctx.fillText(`STATUS: PENDING RECONCILIATION [${this.invoiceSubStep + 1}/2]`, rightX + 12, rightY + 64);

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(rightX + 12, rightY + 84, splitW - 24, 62);
    ctx.strokeStyle = '#475569';
    ctx.strokeRect(rightX + 12, rightY + 84, splitW - 24, 62);

    ctx.font = '700 9px sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('BANK STATEMENT DISBURSEMENT:', rightX + 20, rightY + 104);

    ctx.font = '900 15px "Courier New", monospace';
    const isMismatch = inv.poAmountNum !== inv.bankAmountNum;
    ctx.fillStyle = isMismatch ? '#dc2626' : '#047857';
    ctx.fillText(inv.bankAmount, rightX + 20, rightY + 124);

    ctx.font = '700 8.5px sans-serif';
    if (isMismatch) {
      ctx.fillStyle = '#ef4444';
      ctx.fillText('⚠ VARIANCE DETECTED (+$90.00 Overcharge)!', rightX + 20, rightY + 138);
    } else {
      ctx.fillStyle = '#16a34a';
      ctx.fillText('✔ Exact 1:1 match with PO ledger.', rightX + 20, rightY + 138);
    }

    // --- BOTTOM ACTION BUTTONS ---
    const btnY = leftY + leftH + 12;
    const btnH = 38;
    const btnW = Math.min(220, (w - 40) / 2);

    // Button 1: Match & Reconcile [J]
    this.btnMatchBox = { x: x + 16, y: btnY, w: btnW, h: btnH };
    ctx.fillStyle = '#065f46';
    ctx.fillRect(x + 16, btnY, btnW, btnH);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 16, btnY, btnW, btnH);

    ctx.font = '900 11px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('✔ MATCH & RECONCILE [J]', x + 16 + btnW / 2, btnY + 18);
    ctx.font = '700 8px sans-serif';
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText('Post Direct 1:1 Match', x + 16 + btnW / 2, btnY + 30);

    // Button 2: Flag Discrepancy [K]
    const flagBtnX = x + 16 + btnW + 16;
    this.btnFlagBox = { x: flagBtnX, y: btnY, w: btnW, h: btnH };
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(flagBtnX, btnY, btnW, btnH);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.strokeRect(flagBtnX, btnY, btnW, btnH);

    ctx.font = '900 11px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('🚩 FLAG $90 VARIANCE [K]', flagBtnX + btnW / 2, btnY + 18);
    ctx.font = '700 8px sans-serif';
    ctx.fillStyle = '#fecaca';
    ctx.fillText('Forward to Accounts Receivable', flagBtnX + btnW / 2, btnY + 30);
  }

  private renderOutlookArWindow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ) {
    this.renderAeroWindowFrame(
      ctx,
      x,
      y,
      w,
      h,
      'Microsoft Outlook 2013 — [Compose: Accounts Receivable Remittance Notice]'
    );

    const bodyY = y + 32;

    // Outlook Ribbon
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(x + 6, bodyY, w - 12, 44);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 6, bodyY, w - 12, 44);

    // Send Button in Ribbon
    const sendBtnW = 100;
    const sendBtnH = 32;
    const sendBtnX = x + 14;
    const sendBtnY = bodyY + 6;
    this.btnSendEmailBox = { x: sendBtnX, y: sendBtnY, w: sendBtnW, h: sendBtnH };

    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(sendBtnX, sendBtnY, sendBtnW, sendBtnH);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sendBtnX, sendBtnY, sendBtnW, sendBtnH);

    ctx.font = '800 10.5px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('✉️ SEND [SPACE]', sendBtnX + sendBtnW / 2, sendBtnY + 20);

    // Attach Button
    const attachBtnW = 140;
    const attachBtnX = sendBtnX + sendBtnW + 10;
    this.btnAttachBox = { x: attachBtnX, y: sendBtnY, w: attachBtnW, h: sendBtnH };

    ctx.fillStyle = this.isEmailAttached ? '#065f46' : '#e2e8f0';
    ctx.fillRect(attachBtnX, sendBtnY, attachBtnW, sendBtnH);
    ctx.strokeStyle = this.isEmailAttached ? '#10b981' : '#94a3b8';
    ctx.strokeRect(attachBtnX, sendBtnY, attachBtnW, sendBtnH);

    ctx.fillStyle = this.isEmailAttached ? '#ffffff' : '#1e293b';
    ctx.fillText(
      this.isEmailAttached ? '✔ ATTACHED ($90 PO)' : '📎 ATTACH NOTE [A]',
      attachBtnX + attachBtnW / 2,
      sendBtnY + 20
    );

    // Header Fields (To & Subject)
    const formY = bodyY + 52;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 6, formY, w - 12, h - 90);

    ctx.font = '700 9.5px sans-serif';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'left';
    ctx.fillText('To: accounts.receivable@stleonards-cleaning.com.au', x + 16, formY + 20);
    ctx.fillText('Subject: Overdue Discrepancy Notice: Inv #0944 ($90.00 Variance Adjustment)', x + 16, formY + 38);

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 16, formY + 48);
    ctx.lineTo(x + w - 16, formY + 48);
    ctx.stroke();

    // Body text
    ctx.font = '500 9.5px sans-serif';
    ctx.fillStyle = '#1e293b';
    ctx.fillText('Dear Accounts Receivable Team,', x + 16, formY + 70);
    ctx.fillText('During our daily Microsoft Navision ledger reconciliation at Cerno Consulting,', x + 16, formY + 88);
    ctx.fillText('we detected an invoiced variance of $90.00 against authorized PO #2013-0944.', x + 16, formY + 104);
    ctx.fillText('Please issue an adjustment credit note to finalize statutory month-end filing.', x + 16, formY + 120);

    ctx.font = 'italic 9px sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.fillText('Kind regards,', x + 16, formY + 146);
    ctx.fillText('Vivek Anand Nakarmi | Financial Systems Intern', x + 16, formY + 160);
    ctx.fillText('Cerno Consulting, St. Leonards Sydney', x + 16, formY + 174);
  }

  private renderFileExplorerWindow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ) {
    this.renderAeroWindowFrame(
      ctx,
      x,
      y,
      w,
      h,
      'Windows Explorer — [C:\\Cerno\\Finance\\2013_Archive\\Q1_Audited]'
    );

    const bodyY = y + 32;

    // Explorer Address Bar
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x + 6, bodyY, w - 12, 30);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 6, bodyY, w - 12, 30);

    ctx.font = '600 9px monospace';
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'left';
    ctx.fillText('📁 C:\\Cerno\\Finance\\2013_Archive\\Q1_Audited', x + 16, bodyY + 19);

    // File List
    const listY = bodyY + 38;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 6, listY, w - 12, h - 110);

    const files = [
      { name: 'Inv_0891_IT_Systems_Reconciled.pdf', size: '142 KB', status: 'AUDITED' },
      { name: 'Inv_0944_Discrepancy_Remittance.pdf', size: '188 KB', status: 'NOTICED' },
      { name: 'Navision_GL_Q1_MonthEnd_Close.nav', size: '1.2 MB', status: 'BALANCED' },
    ];

    files.forEach((file, idx) => {
      const rowY = listY + 28 + idx * 28;
      ctx.fillStyle = idx % 2 === 0 ? '#f8fafc' : '#ffffff';
      ctx.fillRect(x + 8, rowY - 18, w - 16, 26);

      ctx.font = '700 9.5px monospace';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(`📄 ${file.name}`, x + 16, rowY);

      ctx.fillStyle = '#64748b';
      ctx.fillText(file.size, x + w - 180, rowY);

      ctx.fillStyle = '#16a34a';
      ctx.fillText(this.isFilesArchived ? 'ARCHIVED ✔' : 'PENDING', x + w - 90, rowY);
    });

    // Archive Action Button
    const btnY = y + h - 50;
    const btnW = Math.min(320, w - 40);
    const btnH = 38;
    const btnX = x + w / 2 - btnW / 2;
    this.btnArchiveFilesBox = { x: btnX, y: btnY, w: btnW, h: btnH };

    ctx.fillStyle = this.isFilesArchived ? '#065f46' : '#7c3aed';
    ctx.fillRect(btnX, btnY, btnW, btnH);
    ctx.strokeStyle = this.isFilesArchived ? '#10b981' : '#c084fc';
    ctx.lineWidth = 2;
    ctx.strokeRect(btnX, btnY, btnW, btnH);

    ctx.font = '900 11px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    const btnText = this.isFilesArchived
      ? '✔ AUDITED FILES LODGED TO CERNO VAULT'
      : '📁 FILE & ARCHIVE TO GENERAL LEDGER [SPACE]';
    ctx.fillText(btnText, btnX + btnW / 2, btnY + 24);
  }

  private renderAccreditedDialog(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ) {
    this.renderAeroWindowFrame(
      ctx,
      x,
      y,
      w,
      h,
      'Cerno Systems Security — [Internship Accreditation Conferred]'
    );

    const bodyY = y + 32;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x + 6, bodyY, w - 12, h - 40);

    // Medal Icon
    ctx.font = '42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏅', x + w / 2, bodyY + 54);

    ctx.font = '900 14px "Courier New", monospace';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('2013 CERNO INTERNSHIP ACCREDITATION CONFERRED', x + w / 2, bodyY + 84);

    ctx.font = '700 11px sans-serif';
    ctx.fillStyle = '#15803d';
    ctx.fillText('100% STATUTORY COMPLIANCE & ZERO LEDGER DEFECTS', x + w / 2, bodyY + 104);

    ctx.font = '500 10px sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText('All daily bank journals reconciled, vendor discrepancy resolved,', x + w / 2, bodyY + 130);
    ctx.fillText('and Q1 general ledger batch lodged to corporate storage.', x + w / 2, bodyY + 146);

    // Log Off Button
    const btnY = y + h - 60;
    const btnW = Math.min(320, w - 40);
    const btnH = 40;
    const btnX = x + w / 2 - btnW / 2;
    this.btnLogOffBox = { x: btnX, y: btnY, w: btnW, h: btnH };

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(btnX, btnY, btnW, btnH);
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(btnX, btnY, btnW, btnH);

    ctx.font = '900 12px monospace';
    ctx.fillStyle = '#00f0ff';
    ctx.fillText('🚪 LOG OFF & RETURN TO STREET [ESC / ENTER]', btnX + btnW / 2, btnY + 25);
  }

  private renderAeroWindowFrame(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    title: string
  ) {
    // Window Drop Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(x + 6, y + 6, w, h);

    // Aero Glass Header (Windows 7 cyan/blue glass)
    const headerH = 32;
    const aeroGrad = ctx.createLinearGradient(x, y, x, y + headerH);
    aeroGrad.addColorStop(0, '#38bdf8');
    aeroGrad.addColorStop(0.5, '#0284c7');
    aeroGrad.addColorStop(1, '#0369a1');
    ctx.fillStyle = aeroGrad;
    ctx.fillRect(x, y, w, headerH);

    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);

    // Window Title Text
    ctx.font = '800 10px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 12, y + 20);

    // Close Button [X] (Right)
    const closeBtnW = 24;
    const closeBtnH = 20;
    const closeBtnX = x + w - closeBtnW - 8;
    const closeBtnY = y + 6;
    this.btnWindowCloseBox = { x: closeBtnX, y: closeBtnY, w: closeBtnW, h: closeBtnH };

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(closeBtnX, closeBtnY, closeBtnW, closeBtnH);
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 1;
    ctx.strokeRect(closeBtnX, closeBtnY, closeBtnW, closeBtnH);

    ctx.font = '800 11px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('✖', closeBtnX + closeBtnW / 2, closeBtnY + 14);
  }

  private renderWindowsTaskbar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ) {
    // Windows 7 Taskbar Glass (Translucent dark blue)
    ctx.fillStyle = 'rgba(7, 18, 36, 0.94)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();

    // Start Button Orb (Left)
    const orbX = x + 18;
    const orbY = y + h / 2;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#0284c7';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Start flags inside orb
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🪟', orbX, orbY + 4);

    // Taskbar Apps
    const apps = [
      { name: 'Navision 2013', active: this.currentStage === 'invoice_match' },
      { name: 'Outlook 2013', active: this.currentStage === 'ar_email' },
      { name: 'File Explorer', active: this.currentStage === 'filing' },
    ];

    apps.forEach((app, idx) => {
      const appX = x + 44 + idx * 115;
      const appY = y + 4;
      const appW = 105;
      const appH = h - 8;

      ctx.fillStyle = app.active ? 'rgba(56, 189, 248, 0.25)' : 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect(appX, appY, appW, appH);
      ctx.strokeStyle = app.active ? '#38bdf8' : 'rgba(255, 255, 255, 0.15)';
      ctx.strokeRect(appX, appY, appW, appH);

      ctx.font = '700 8.5px sans-serif';
      ctx.fillStyle = app.active ? '#ffffff' : '#94a3b8';
      ctx.textAlign = 'center';
      ctx.fillText(app.name, appX + appW / 2, appY + 16);
    });

    // System Tray Clock (Right)
    ctx.font = '700 9px monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.textAlign = 'right';
    ctx.fillText('9:42 AM  |  18/03/2013', x + w - 16, y + 20);
  }
}
