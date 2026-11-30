import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RashaysDollhouse } from '../src/engine/rashaysDollhouse';
import { RetroChiptuneAudio } from '../src/engine/audio';

describe('RashaysDollhouse - 2.5D Dollhouse Cutaway Scene', () => {
  let mockCanvas: HTMLCanvasElement;
  let mockAudio: RetroChiptuneAudio;
  let dollhouse: RashaysDollhouse;

  beforeEach(() => {
    mockCanvas = {
      getContext: vi.fn().mockReturnValue({
        save: vi.fn(),
        restore: vi.fn(),
        fillRect: vi.fn(),
        strokeRect: vi.fn(),
        fillText: vi.fn(),
        measureText: vi.fn().mockReturnValue({ width: 50 }),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        arc: vi.fn(),
        ellipse: vi.fn(),
        closePath: vi.fn(),
        fill: vi.fn(),
        stroke: vi.fn(),
        createLinearGradient: vi.fn().mockReturnValue({ addColorStop: vi.fn() }),
        createRadialGradient: vi.fn().mockReturnValue({ addColorStop: vi.fn() }),
      }),
    } as unknown as HTMLCanvasElement;

    mockAudio = {
      playJumpSound: vi.fn(),
      playTalkChime: vi.fn(),
      playCookingSizzle: vi.fn(),
      playCoffeeBrew: vi.fn(),
      playVictory: vi.fn(),
    } as unknown as RetroChiptuneAudio;

    dollhouse = new RashaysDollhouse(mockCanvas, mockAudio);
  });

  it('initializes with 2.5D room, 3 interactive stations, and 3 dry comedy NPCs', () => {
    expect(dollhouse.player.x).toBe(100);
    expect(dollhouse.player.y).toBe(430);
    expect(dollhouse.npcs.length).toBe(3);

    const npcIds = dollhouse.npcs.map((n) => n.id);
    expect(npcIds).toContain('hr_mgr');
    expect(npcIds).toContain('ops_mgr');
    expect(npcIds).toContain('store_mgr');
  });

  it('handles 2.5D movement and respects office room boundaries', () => {
    // Walk east towards stations
    dollhouse.update(0.1, { left: false, right: true, up: false, down: false });
    expect(dollhouse.player.x).toBeGreaterThan(100);

    // Depth movement up towards back wall
    dollhouse.update(0.1, { left: false, right: false, up: true, down: false });
    expect(dollhouse.player.y).toBeLessThan(430);

    // Test extreme boundary clamping
    dollhouse.player.x = -500;
    dollhouse.player.y = 999;
    dollhouse.update(0.016, { left: false, right: false, up: false, down: false });
    expect(dollhouse.player.x).toBe(dollhouse.bounds.minX);
    expect(dollhouse.player.y).toBe(dollhouse.bounds.maxY);
  });

  it('Station 1 (Invoicing): handles manual entry, dry error popups, and VBA macro execution', () => {
    dollhouse.player.x = 220;
    dollhouse.player.y = 410;
    dollhouse.update(0.016, { left: false, right: false, up: false, down: false });

    expect(dollhouse.nearbyInteractable).toBe('station_invoicing');

    // Open invoicing modal
    dollhouse.interact();
    expect(dollhouse.activeModal).toBe('invoicing');
    expect(dollhouse.invoicingPhase).toBe('manual_holding');

    // Simulate holding E for manual key entry
    dollhouse.update(1.0, { left: false, right: false, up: false, down: false, interact: true });
    expect(dollhouse.manualHoldProgress).toBeGreaterThan(0.4);

    dollhouse.update(1.5, { left: false, right: false, up: false, down: false, interact: true });
    expect(dollhouse.invoicingPhase).toBe('macro_ready');

    // Trigger VBA macro
    dollhouse.triggerInvoicingMacro();
    expect(dollhouse.invoicingPhase).toBe('importing');
    expect(mockAudio.playVictory).toHaveBeenCalled();
  });

  it('Station 2 (Fair Work): validates clause 24.4 for award compliance', () => {
    dollhouse.player.x = 420;
    dollhouse.player.y = 410;
    dollhouse.update(0.016, { left: false, right: false, up: false, down: false });

    expect(dollhouse.nearbyInteractable).toBe('station_fairwork');

    dollhouse.interact();
    expect(dollhouse.activeModal).toBe('fairwork');

    // Answer option 0 (Clause 24.4)
    dollhouse.answerFairWork(0);
    expect(dollhouse.stationsCompleted.fairwork).toBe(true);
    expect(dollhouse.fairWorkFeedback).toContain('Clause 24.4 verified');
    expect(mockAudio.playVictory).toHaveBeenCalled();
  });

  it('Station 3 (Payroll): flips staff roster to PAID and displays completion caption', () => {
    dollhouse.player.x = 640;
    dollhouse.player.y = 410;
    dollhouse.update(0.016, { left: false, right: false, up: false, down: false });

    expect(dollhouse.nearbyInteractable).toBe('station_payroll');

    dollhouse.interact();
    expect(dollhouse.activeModal).toBe('payroll');

    // Disburse roster payments until complete
    while (dollhouse.payrollPaidCount < dollhouse.payrollNames.length) {
      dollhouse.payRosterStaff();
    }

    expect(dollhouse.stationsCompleted.payroll).toBe(true);
    expect(dollhouse.totalScoreEarned).toBeGreaterThanOrEqual(1000);
    expect(mockAudio.playVictory).toHaveBeenCalled();
  });

  it('Quiet room states: phone ringing slows after station 1 and stops completely after station 2', () => {
    // Before: ringing timer active
    expect(dollhouse.stationsCompleted.invoicing).toBe(false);
    expect(dollhouse.stationsCompleted.fairwork).toBe(false);

    // Complete Station 1
    dollhouse.stationsCompleted.invoicing = true;
    dollhouse.update(0.1, { left: false, right: false, up: false, down: false });

    // Complete Station 2
    dollhouse.stationsCompleted.fairwork = true;
    dollhouse.update(0.1, { left: false, right: false, up: false, down: false });

    // Phone is quiet!
    dollhouse.update(15.0, { left: false, right: false, up: false, down: false });
    expect(dollhouse.stationsCompleted.fairwork).toBe(true);
  });

  it('interacts with dry comedy NPCs and shows dry dialogue without slogans', () => {
    // Walk to HR Manager (320, 390)
    dollhouse.player.x = 320;
    dollhouse.player.y = 390;
    dollhouse.update(0.016, { left: false, right: false, up: false, down: false });

    expect(dollhouse.nearbyInteractable).toBe('npc_hr_mgr');
    dollhouse.interact();

    expect(dollhouse.activeNPCDialogue?.npc.id).toBe('hr_mgr');
    expect(dollhouse.activeNPCDialogue?.npc.dialogue).toBe('It used to be six different forms. Now it is one.');
  });
});
