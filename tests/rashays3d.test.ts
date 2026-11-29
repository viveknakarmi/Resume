import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RashaysWorld3D } from '../src/engine/rashays3d';
import { RetroChiptuneAudio } from '../src/engine/audio';

// Mock WebGLRenderer if running in headless node environment without GPU
vi.mock('three', async () => {
  const actual = await vi.importActual<typeof import('three')>('three');
  return {
    ...actual,
    WebGLRenderer: class MockWebGLRenderer {
      public domElement = {
        style: {},
        parentElement: null,
      };
      setSize = vi.fn();
      setPixelRatio = vi.fn();
      render = vi.fn();
      dispose = vi.fn();
      shadowMap = { enabled: false, type: 0 };
    },
  };
});

describe('RashaysWorld3D - 3D RASHAYS Restaurant & Franchise HQ', () => {
  let mockContainer: HTMLElement;
  let mockAudio: RetroChiptuneAudio;
  let world: RashaysWorld3D;

  beforeEach(() => {
    mockContainer = {
      clientWidth: 800,
      clientHeight: 600,
      appendChild: vi.fn(),
      removeChild: vi.fn(),
    } as unknown as HTMLElement;

    mockAudio = {
      playJumpSound: vi.fn(),
      playTalkChime: vi.fn(),
      playCookingSizzle: vi.fn(),
      playCoffeeBrew: vi.fn(),
      playVictory: vi.fn(),
    } as unknown as RetroChiptuneAudio;

    world = new RashaysWorld3D(mockContainer, mockAudio);
  });

  it('initializes with 3D interior architecture, hero, 4 staff NPCs, and 4 stations', () => {
    expect(world.scene).toBeDefined();
    expect(world.camera).toBeDefined();
    expect(world.playerGroup).toBeDefined();
    expect(world.npcs.length).toBe(4);
    expect(world.stations.length).toBe(4);

    const npcIds = world.npcs.map((n) => n.id);
    expect(npcIds).toContain('marco');
    expect(npcIds).toContain('chloe');
    expect(npcIds).toContain('sarah');
    expect(npcIds).toContain('dave');

    const stationIds = world.stations.map((s) => s.id);
    expect(stationIds).toContain('payroll-desk');
    expect(stationIds).toContain('tasting-bench');
    expect(stationIds).toContain('espresso-machine');
    expect(stationIds).toContain('exit-door');
  });

  it('updates 3D player position and respects interior restaurant boundaries', () => {
    // Initial start position near front entrance
    expect(world.player.z).toBe(14);

    // Walk forward into the dining room (negative Z)
    world.update(0.2, { left: false, right: false, up: true, down: false });
    expect(world.player.z).toBeLessThan(14);

    // Walk west towards kitchen
    world.update(0.2, { left: true, right: false, up: false, down: false });
    expect(world.player.x).toBeLessThan(0);

    // Test boundary clamping on extreme west wall
    world.player.x = -100;
    world.update(0.016, { left: true, right: false, up: false, down: false });
    expect(world.player.x).toBe(world.bounds.minX);
  });

  it('handles 3D jump physics and gravity return', () => {
    world.player.isGrounded = true;
    world.update(0.016, { left: false, right: false, up: false, down: false, jump: true });
    expect(world.player.isGrounded).toBe(false);
    expect(world.player.vy).toBeGreaterThan(0);
    expect(mockAudio.playJumpSound).toHaveBeenCalled();

    // Settle back down
    for (let i = 0; i < 60; i++) {
      world.update(0.02, { left: false, right: false, up: false, down: false });
    }
    expect(world.player.y).toBe(0);
    expect(world.player.isGrounded).toBe(true);
  });

  it('interacts with Chef Marco to initiate 3D dialogue', () => {
    // Position player right in front of Chef Marco in the kitchen (-14, -11)
    world.player.x = -14;
    world.player.z = -10;
    world.update(0.016, { left: false, right: false, up: false, down: false });

    expect(world.nearbyNPC).not.toBeNull();
    expect(world.nearbyNPC?.id).toBe('marco');

    world.interact();
    expect(world.activeDialogue).not.toBeNull();
    expect(world.activeDialogue?.npc.id).toBe('marco');
    expect(mockAudio.playTalkChime).toHaveBeenCalled();
  });

  it('interacts with tasting bench to restore HP and award score', () => {
    const onHeal = vi.fn();
    world.onHealPlayer = onHeal;

    // Position player at Chef tasting bench (-15, -14)
    world.player.x = -15;
    world.player.z = -14;
    world.update(0.016, { left: false, right: false, up: false, down: false });

    expect(world.nearbyStation?.id).toBe('tasting-bench');
    world.interact();

    expect(onHeal).toHaveBeenCalled();
    expect(world.totalScoreEarned).toBe(500);
    expect(mockAudio.playCookingSizzle).toHaveBeenCalled();
  });

  it('interacts with payroll automation desk to complete quest and award +1,000 pts', () => {
    // Position player at Vivek's payroll desk (17, -13)
    world.player.x = 17;
    world.player.z = -13;
    world.update(0.016, { left: false, right: false, up: false, down: false });

    expect(world.nearbyStation?.id).toBe('payroll-desk');
    world.interact();

    expect(world.isCompleted).toBe(true);
    expect(world.totalScoreEarned).toBe(1000);
    expect(mockAudio.playVictory).toHaveBeenCalled();
  });

  it('interacts with exit door to trigger onExit callback back to street', () => {
    const onExit = vi.fn();
    world.onExit = onExit;

    // Position player at exit door (0, 16.5)
    world.player.x = 0;
    world.player.z = 16.5;
    world.update(0.016, { left: false, right: false, up: false, down: false });

    expect(world.nearbyStation?.id).toBe('exit-door');
    world.interact();

    expect(onExit).toHaveBeenCalled();
  });
});
