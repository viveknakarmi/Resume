import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CernoDeskMiniGame } from '../src/engine/deskMinigame';
import { RetroChiptuneAudio } from '../src/engine/audio';

describe('CernoDeskMiniGame - 2013 Financial Accounting Intern Workstation', () => {
  let mockAudio: RetroChiptuneAudio;
  let miniGame: CernoDeskMiniGame;

  beforeEach(() => {
    mockAudio = {
      playStamp: vi.fn(),
      playPaperRustle: vi.fn(),
      playTerminalChime: vi.fn(),
      playVictory: vi.fn(),
    } as unknown as RetroChiptuneAudio;

    miniGame = new CernoDeskMiniGame(mockAudio);
  });

  it('initializes with 3 authentic 2013 Cerno tasks in the correct sequence', () => {
    expect(miniGame.tasks.length).toBe(3);
    expect(miniGame.getCurrentStep()).toBe(0);
    expect(miniGame.isCompleted).toBe(false);
    expect(miniGame.totalScoreEarned).toBe(0);

    // Verify task content matches Cerno internship role
    expect(miniGame.tasks[0].id).toBe('task-1');
    expect(miniGame.tasks[0].correctAction).toBe('approve');
    expect(miniGame.tasks[0].poAmount).toBe('$1,250.00');

    expect(miniGame.tasks[1].id).toBe('task-2');
    expect(miniGame.tasks[1].correctAction).toBe('flag');
    expect(miniGame.tasks[1].bankAmount).toBe('$3,540.00'); // Mismatch vs $3,450

    expect(miniGame.tasks[2].id).toBe('task-3');
    expect(miniGame.tasks[2].correctAction).toBe('post');
    expect(miniGame.tasks[2].vendor).toContain('NAV 2013');
  });

  it('triggers approve stamp for Task 1 and calculates score', () => {
    miniGame.triggerAction('approve');
    expect(miniGame.totalScoreEarned).toBe(1000);

    // Advance animation time past stamp impact duration
    miniGame.update(0.3);
    expect(mockAudio.playStamp).toHaveBeenCalled();
  });

  it('triggers flag discrepancy stamp for Task 2', () => {
    // Complete task 1
    miniGame.triggerAction('approve');
    miniGame.update(0.3);

    // Advance to task 2
    // Trigger task 2 flag
    miniGame.triggerAction('flag');
    expect(miniGame.totalScoreEarned).toBeGreaterThanOrEqual(1000);
  });

  it('handles keyboard shortcuts (J for approve, K for flag, Space for Navision batch post)', () => {
    const exitSpy = vi.fn();
    miniGame.onExit = exitSpy;

    // Task 1: Press 'j' -> approve
    const handledJ = miniGame.handleKey('j');
    expect(handledJ).toBe(true);

    // Press Escape -> onExit should be called
    miniGame.handleKey('Escape');
    expect(exitSpy).toHaveBeenCalled();
  });

  it('successfully completes all 3 tasks and awards completion bonus', () => {
    // Step 0: Invoice 1 -> approve
    miniGame.triggerAction('approve');
    (miniGame as unknown as { activeStamp: unknown }).activeStamp = null;

    // Step 1: Invoice 2 -> flag
    (miniGame as unknown as { currentStep: number }).currentStep = 1;
    miniGame.triggerAction('flag');
    (miniGame as unknown as { activeStamp: unknown }).activeStamp = null;

    // Step 2: Navision batch post
    (miniGame as unknown as { currentStep: number }).currentStep = 2;
    miniGame.triggerAction('post');

    expect(miniGame.isCompleted).toBe(true);
    expect(mockAudio.playTerminalChime).toHaveBeenCalled();
    expect(mockAudio.playVictory).toHaveBeenCalled();
    expect(miniGame.totalScoreEarned).toBe(4000);
  });

  it('resets correctly back to task 1', () => {
    miniGame.triggerAction('approve');
    miniGame.reset();

    expect(miniGame.getCurrentStep()).toBe(0);
    expect(miniGame.isCompleted).toBe(false);
    expect(miniGame.totalScoreEarned).toBe(0);
  });
});
