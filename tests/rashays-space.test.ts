import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RashaysSpace } from '../src/engine/rashaysSpace';
import { RetroChiptuneAudio } from '../src/engine/audio';

describe('RashaysSpace - Walkable GTA-Style RASHAYS Dining HQ & Kitchen', () => {
  let mockAudio: RetroChiptuneAudio;
  let space: RashaysSpace;

  beforeEach(() => {
    mockAudio = {
      playTalkChime: vi.fn(),
      playCookingSizzle: vi.fn(),
      playCoffeeBrew: vi.fn(),
      playMouseClick: vi.fn(),
      playTerminalChime: vi.fn(),
      playVictory: vi.fn(),
    } as unknown as RetroChiptuneAudio;

    space = new RashaysSpace(mockAudio);
  });

  it('initializes with 5 interlinked rooms, 4 staff NPCs, and 4 interactive stations', () => {
    expect(space.npcs.length).toBe(4);
    expect(space.stations.length).toBe(4);
    expect(space.isCompleted).toBe(false);
    expect(space.totalScoreEarned).toBe(0);

    // Verify staff members
    const npcIds = space.npcs.map((n) => n.id);
    expect(npcIds).toContain('chloe');
    expect(npcIds).toContain('marco');
    expect(npcIds).toContain('sarah');
    expect(npcIds).toContain('dave');

    // Verify interactive stations
    const stationIds = space.stations.map((s) => s.id);
    expect(stationIds).toContain('payroll-desk');
    expect(stationIds).toContain('tasting-bench');
    expect(stationIds).toContain('logistics-board');
    expect(stationIds).toContain('coffee-machine');
  });

  it('moves player smoothly and respects boundary walls', () => {
    // Initial position
    expect(space.player.x).toBe(400);
    expect(space.player.y).toBe(460);

    // Move left for 0.5s
    space.update(0.5, { left: true, right: false, up: false, down: false });
    expect(space.player.x).toBeLessThan(400);
    expect(space.player.facingLeft).toBe(true);

    // Test boundary clamping on extreme left
    space.player.x = 10;
    space.update(0.1, { left: true, right: false, up: false, down: false });
    expect(space.player.x).toBeGreaterThanOrEqual(40);
  });

  it('detects nearby NPCs and initiates GTA dialogue', () => {
    // Position player right next to Chef Marco in Central Kitchen (340, 120)
    space.player.x = 345;
    space.player.y = 125;

    const nearby = space.getNearbyNPC();
    expect(nearby).toBeDefined();
    expect(nearby?.id).toBe('marco');

    // Press interact
    space.interact();
    expect(space.activeDialogue).toBeDefined();
    expect(space.activeDialogue?.npc.id).toBe('marco');
    expect(space.activeDialogue?.text).toContain('G\'day Vivek');
    expect(mockAudio.playTalkChime).toHaveBeenCalled();

    // Advancing dialogue
    space.interact();
    expect(space.activeDialogue?.text).toContain('Restaurant Award');
  });

  it('samples chicken at the tasting bench, triggering HP heal and speed boost', () => {
    const healSpy = vi.fn();
    space.onHealPlayer = healSpy;

    // Position player near tasting bench (230, 150)
    space.player.x = 240;
    space.player.y = 160;

    space.interact();
    expect(mockAudio.playCookingSizzle).toHaveBeenCalled();
    expect(healSpy).toHaveBeenCalled();
    expect(space.player.speed).toBeGreaterThan(space.player.baseSpeed);
    expect(space.player.speedBoostTimer).toBeGreaterThan(0);
  });

  it('brews espresso for speed boost and inspects logistics board for points', () => {
    // Move to espresso bar (450, 260)
    space.player.x = 455;
    space.player.y = 265;
    space.interact();
    expect(mockAudio.playCoffeeBrew).toHaveBeenCalled();

    // Move to logistics board (610, 140)
    space.player.x = 615;
    space.player.y = 145;
    space.interact();
    expect(space.totalScoreEarned).toBe(500);
  });

  it('processes 100+ staff Restaurant Industry Award payroll run at Vivek desk', () => {
    // Move to Vivek's Payroll Desk (100, 270)
    space.player.x = 110;
    space.player.y = 280;

    // Open payroll modal
    space.interact();
    expect(space.isPayrollModalOpen).toBe(true);
    expect(space.payrollSubStep).toBe(0);

    // Approve weekly payroll run
    space.interact();
    expect(space.payrollSubStep).toBe(1);
    expect(space.isCompleted).toBe(true);
    expect(space.totalScoreEarned).toBe(1500);
    expect(mockAudio.playTerminalChime).toHaveBeenCalled();
    expect(mockAudio.playVictory).toHaveBeenCalled();
  });

  it('triggers exit callback when walking through the reception exit doorway', () => {
    const exitSpy = vi.fn();
    space.onExit = exitSpy;

    // Move to exit doorway (380, 520)
    space.player.x = 380;
    space.player.y = 525;

    space.update(0.1, { left: false, right: false, up: false, down: false });
    expect(exitSpy).toHaveBeenCalled();
  });
});
