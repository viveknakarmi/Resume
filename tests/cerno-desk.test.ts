import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CernoDeskMiniGame } from '../src/engine/deskMinigame';
import { RetroChiptuneAudio } from '../src/engine/audio';

describe('CernoDeskMiniGame - 2013 PC Workstation Simulator', () => {
  let mockAudio: RetroChiptuneAudio;
  let miniGame: CernoDeskMiniGame;

  beforeEach(() => {
    mockAudio = {
      playStamp: vi.fn(),
      playPaperRustle: vi.fn(),
      playTerminalChime: vi.fn(),
      playEmailSend: vi.fn(),
      playFilingSound: vi.fn(),
      playMouseClick: vi.fn(),
      playVictory: vi.fn(),
    } as unknown as RetroChiptuneAudio;

    miniGame = new CernoDeskMiniGame(mockAudio);
  });

  it('initializes in Stage 1 (Invoice Matching) with authentic Cerno invoices', () => {
    expect(miniGame.getCurrentStage()).toBe('invoice_match');
    expect(miniGame.getInvoiceSubStep()).toBe(0);
    expect(miniGame.isCompleted).toBe(false);
    expect(miniGame.totalScoreEarned).toBe(0);

    expect(miniGame.invoices.length).toBe(2);
    expect(miniGame.invoices[0].poAmount).toBe('$1,250.00');
    expect(miniGame.invoices[0].bankAmount).toBe('$1,250.00');
    expect(miniGame.invoices[0].correctAction).toBe('approve');

    expect(miniGame.invoices[1].poAmount).toBe('$3,450.00');
    expect(miniGame.invoices[1].bankAmount).toBe('$3,540.00'); // $90 variance
    expect(miniGame.invoices[1].correctAction).toBe('flag');
  });

  it('handles Stage 1: matches invoice 1 and flags variance on invoice 2', () => {
    // Invoice 1: Approve match
    miniGame.matchInvoice('approve');
    expect(miniGame.totalScoreEarned).toBe(1000);
    expect(miniGame.getInvoiceSubStep()).toBe(1);
    expect(mockAudio.playTerminalChime).toHaveBeenCalled();

    // Invoice 2: Flag discrepancy
    miniGame.matchInvoice('flag');
    expect(miniGame.totalScoreEarned).toBe(2000);
  });

  it('handles Stage 2: Outlook 2013 AR email attachment and sending', () => {
    // Jump to Stage 2
    (miniGame as unknown as { currentStage: string }).currentStage = 'ar_email';

    // Toggle attachment
    expect(miniGame.isEmailAttached).toBe(false);
    miniGame.toggleEmailAttachment();
    expect(miniGame.isEmailAttached).toBe(true);

    // Send AR email
    miniGame.sendArEmail();
    expect(miniGame.isEmailSent).toBe(true);
    expect(mockAudio.playEmailSend).toHaveBeenCalled();
    expect(miniGame.totalScoreEarned).toBe(1000);
  });

  it('handles Stage 3: File Explorer corporate compliance archiving', () => {
    // Jump to Stage 3
    (miniGame as unknown as { currentStage: string }).currentStage = 'filing';

    miniGame.archiveFiles();
    expect(miniGame.isFilesArchived).toBe(true);
    expect(mockAudio.playFilingSound).toHaveBeenCalled();

    // Simulate filing progress animation to completion
    miniGame.update(1.0);
    expect(miniGame.filingProgress).toBe(1);
    expect(miniGame.getCurrentStage()).toBe('completed');
    expect(miniGame.isCompleted).toBe(true);
    expect(mockAudio.playVictory).toHaveBeenCalled();
    expect(miniGame.totalScoreEarned).toBe(1000); // 1,000 completion bonus
  });

  it('handles keyboard navigation and log off', () => {
    const exitSpy = vi.fn();
    miniGame.onExit = exitSpy;

    // Press Escape -> onExit called
    miniGame.handleKey('Escape');
    expect(exitSpy).toHaveBeenCalled();
  });

  it('resets correctly back to clean initial state', () => {
    miniGame.matchInvoice('approve');
    miniGame.reset();

    expect(miniGame.getCurrentStage()).toBe('invoice_match');
    expect(miniGame.getInvoiceSubStep()).toBe(0);
    expect(miniGame.isCompleted).toBe(false);
    expect(miniGame.totalScoreEarned).toBe(0);
  });
});
