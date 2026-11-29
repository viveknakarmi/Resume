import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CyberWorld3D } from '../src/engine/world3d';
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

describe('CyberWorld3D - 3D Cyber City Game Mode', () => {
  let mockContainer: HTMLElement;
  let mockAudio: RetroChiptuneAudio;
  let world: CyberWorld3D;

  beforeEach(() => {
    mockContainer = {
      clientWidth: 800,
      clientHeight: 600,
      appendChild: vi.fn(),
      removeChild: vi.fn(),
    } as unknown as HTMLElement;

    mockAudio = {
      playJumpSound: vi.fn(),
      playPunchSound: vi.fn(),
      playKickSound: vi.fn(),
      playTone: vi.fn(),
    } as unknown as RetroChiptuneAudio;

    world = new CyberWorld3D(mockContainer, mockAudio);
  });

  it('initializes with scene, camera, lighting, and procedural hero mesh', () => {
    expect(world.scene).toBeDefined();
    expect(world.camera).toBeDefined();
    expect(world.playerGroup).toBeDefined();
    expect(world.headMesh).toBeDefined();
    expect(world.headbandMesh).toBeDefined();
    expect(world.headbandTails).toBeDefined();
    expect(world.torsoMesh).toBeDefined();
    expect(world.leftArm).toBeDefined();
    expect(world.rightArm).toBeDefined();
    expect(world.leftLeg).toBeDefined();
    expect(world.rightLeg).toBeDefined();
  });

  it('creates 3D career landmark buildings along the cyber street', () => {
    expect(world.landmarkMeshes.length).toBeGreaterThanOrEqual(8);
    const landmarkIds = world.landmarkMeshes.map((m) => m.landmark.id);
    expect(landmarkIds).toContain('mark-cerno');
    expect(landmarkIds).toContain('mark-rashays');
    expect(landmarkIds).toContain('mark-now');
  });

  it('updates 3D player position and heading with directional movement inputs', () => {
    const initialX = world.player.x;
    world.update(0.1, { left: false, right: true, up: false, down: false });
    expect(world.player.x).toBeGreaterThan(initialX);
    expect(world.player.vx).toBeGreaterThan(0);

    const initialZ = world.player.z;
    world.update(0.1, { left: false, right: false, up: true, down: false });
    expect(world.player.z).toBeLessThan(initialZ);
  });

  it('executes 3D jump physics and applies gravity return', () => {
    world.player.isGrounded = true;
    world.update(0.016, { left: false, right: false, up: false, down: false, jump: true });
    expect(world.player.isGrounded).toBe(false);
    expect(world.player.vy).toBeGreaterThan(0);
    expect(mockAudio.playJumpSound).toHaveBeenCalled();

    // Simulate several frames until landing back on the street
    for (let i = 0; i < 60; i++) {
      world.update(0.02, { left: false, right: false, up: false, down: false });
    }
    expect(world.player.y).toBe(0);
    expect(world.player.isGrounded).toBe(true);
  });

  it('triggers 3D combat animations: punch, kick, and tornado special spin', () => {
    // Punch
    world.update(0.016, { left: false, right: false, up: false, down: false, punch: true });
    expect(world.player.isAttacking).toBe(true);
    expect(world.player.attackType).toBe('punch');
    expect(mockAudio.playPunchSound).toHaveBeenCalled();

    // Wait until punch finishes
    world.update(0.4, { left: false, right: false, up: false, down: false });
    expect(world.player.isAttacking).toBe(false);

    // Kick
    world.update(0.016, { left: false, right: false, up: false, down: false, kick: true });
    expect(world.player.isAttacking).toBe(true);
    expect(world.player.attackType).toBe('kick');
    expect(mockAudio.playKickSound).toHaveBeenCalled();

    // Wait until kick finishes
    world.update(0.5, { left: false, right: false, up: false, down: false });
    expect(world.player.isAttacking).toBe(false);

    // Special Spin
    world.update(0.016, { left: false, right: false, up: false, down: false, special: true });
    expect(world.player.isAttacking).toBe(true);
    expect(world.player.attackType).toBe('spin');
  });

  it('teleports to specified landmark and triggers proximity callbacks', () => {
    let notifiedLandmarkId = '';
    world.onLandmarkNearby = (lm) => {
      notifiedLandmarkId = lm.id;
    };

    world.teleportToLandmark('mark-cerno');
    expect(world.player.x).toBeGreaterThan(0);

    // Updating proximity detection
    world.update(0.016, { left: false, right: false, up: false, down: false });
    expect(notifiedLandmarkId).toBe('mark-cerno');
  });
});
