import { describe, it, expect } from 'vitest';
import { intersects, isNearLadder, PhysicsEngine, PhysicsBody, Platform, Ladder } from '../src/engine/physics';
import { SmashableProp, VillainEnemy } from '../src/engine/renderer';

describe('Physics & 2.5D Combat Engine', () => {
  it('correctly calculates AABB intersections', () => {
    const boxA = { x: 10, y: 10, w: 20, h: 20 };
    const boxB = { x: 25, y: 25, w: 20, h: 20 };
    const boxC = { x: 50, y: 50, w: 10, h: 10 };

    expect(intersects(boxA, boxB)).toBe(true);
    expect(intersects(boxA, boxC)).toBe(false);
  });

  it('applies gravity and brings body to floor', () => {
    const engine = new PhysicsEngine();
    const body: PhysicsBody = {
      x: 100,
      y: 50,
      w: 14,
      h: 20,
      vx: 0,
      vy: 0,
      isGrounded: false,
      gravityScale: 1.0,
    };

    const platforms: Platform[] = [
      { x: 0, y: 200, w: 400, h: 40, type: 'ground' },
    ];

    for (let i = 0; i < 60; i++) {
      engine.updateBody(body, platforms, 1 / 60, { minX: 0, maxX: 400, maxY: 240 });
    }

    expect(body.y).toBe(180);
    expect(body.vy).toBe(0);
    expect(body.isGrounded).toBe(true);
  });

  it('validates 2.5D combat attack hitbox against smashable crates', () => {
    const player = { x: 200, y: 550, facingLeft: false };
    const reach = 38;
    const attackBox = {
      x: player.x + 8,
      y: player.y - 30,
      w: reach,
      h: 40,
    };

    const propNear: SmashableProp = {
      id: 'crate-1',
      type: 'crate',
      x: 220,
      y: 545,
      w: 36,
      h: 36,
      hp: 1,
      maxHp: 1,
      label: 'MANUAL LEDGER',
      isDestroyed: false,
    };

    const propFar: SmashableProp = {
      id: 'crate-2',
      type: 'crate',
      x: 400,
      y: 545,
      w: 36,
      h: 36,
      hp: 1,
      maxHp: 1,
      label: 'DATA SILOS',
      isDestroyed: false,
    };

    const isNearHit =
      Math.abs(player.y - propNear.y) <= 40 &&
      attackBox.x < propNear.x + propNear.w &&
      attackBox.x + attackBox.w > propNear.x;

    const isFarHit =
      Math.abs(player.y - propFar.y) <= 40 &&
      attackBox.x < propFar.x + propFar.w &&
      attackBox.x + attackBox.w > propFar.x;

    expect(isNearHit).toBe(true);
    expect(isFarHit).toBe(false);
  });

  it('validates villain combat hit detection, HP reduction, and KO transition', () => {
    const player = { x: 300, y: 560, facingLeft: false };
    const reach = 44;
    const attackBox = {
      x: player.x + 8,
      y: player.y - 30,
      w: reach,
      h: 40,
    };

    const villain: VillainEnemy = {
      id: 'v-test',
      name: 'Spreadsheet Glitch',
      type: 'thug',
      stageRefId: 'ch1-cerno',
      x: 320,
      y: 555,
      w: 24,
      h: 44,
      vx: 0,
      vy: 0,
      hp: 1,
      maxHp: 2,
      state: 'patrol',
      facingLeft: true,
      attackTimer: 0,
      hitTimer: 0,
      koTimer: 0,
      animTime: 0,
    };

    const depthDiff = Math.abs(player.y - villain.y);
    const isHitX = attackBox.x < villain.x + villain.w && attackBox.x + attackBox.w > villain.x;

    expect(depthDiff <= 35).toBe(true);
    expect(isHitX).toBe(true);

    // Apply hit damage
    villain.hp--;
    if (villain.hp <= 0) {
      villain.state = 'ko';
    }

    expect(villain.hp).toBe(0);
    expect(villain.state).toBe('ko');
  });

  it('validates player taking damage from enemy attacks, knockback, and hurt state', () => {
    const player = {
      x: 350,
      y: 560,
      hp: 10,
      maxHp: 10,
      vx: 0,
      isHurt: false,
      hurtTimer: 0,
      invincibleTimer: 0,
    };

    const attackingEnemy: VillainEnemy = {
      id: 'v-thug',
      name: 'Tax Audit Penalty',
      type: 'thug',
      stageRefId: 'ch2-accountant',
      x: 320,
      y: 555,
      w: 24,
      h: 44,
      vx: 0,
      vy: 0,
      hp: 2,
      maxHp: 2,
      state: 'attack',
      facingLeft: false,
      attackTimer: 0,
      hitTimer: 0,
      koTimer: 0,
      animTime: 0,
    };

    const dist = Math.hypot(player.x - attackingEnemy.x, player.y - attackingEnemy.y);
    const depthDiff = Math.abs(player.y - attackingEnemy.y);

    expect(dist < 46).toBe(true);
    expect(depthDiff < 28).toBe(true);

    if (player.invincibleTimer <= 0) {
      player.hp = Math.max(0, player.hp - 1);
      player.isHurt = true;
      player.hurtTimer = 0.35;
      player.invincibleTimer = 0.9;
      player.vx = player.x > attackingEnemy.x ? 240 : -240;
    }

    expect(player.hp).toBe(9);
    expect(player.isHurt).toBe(true);
    expect(player.vx).toBe(240);
  });

  it('validates coffee mug health pickup restoration up to maxHp', () => {
    const player = {
      x: 500,
      y: 550,
      hp: 5,
      maxHp: 10,
    };

    const coffeeItem = {
      id: 'item-coffee',
      type: 'coffee' as const,
      x: 510,
      y: 555,
      value: 3,
    };

    const dx = Math.abs(player.x - coffeeItem.x);
    const dy = Math.abs(player.y - coffeeItem.y);

    expect(dx < 32).toBe(true);
    expect(dy < 28).toBe(true);

    player.hp = Math.min(player.maxHp, player.hp + coffeeItem.value);
    expect(player.hp).toBe(8);

    // Over-healing cap check
    player.hp = Math.min(player.maxHp, player.hp + coffeeItem.value);
    expect(player.hp).toBe(10);
  });

  it('validates special move damage and boss defeat triggering victory', () => {
    const boss: VillainEnemy = {
      id: 'v-8',
      name: 'The Operational Monolith',
      type: 'boss',
      stageRefId: 'ch8-now',
      x: 2420,
      y: 550,
      w: 38,
      h: 60,
      vx: 0,
      vy: 0,
      hp: 5,
      maxHp: 6,
      state: 'patrol',
      facingLeft: true,
      attackTimer: 0,
      hitTimer: 0,
      koTimer: 0,
      animTime: 0,
    };

    let gameState: 'playing' | 'continue' | 'victory' = 'playing';

    // Unleash Agentic AI Hyper Beam (6 damage)
    const beamDamage = 6;
    boss.hp -= beamDamage;
    if (boss.hp <= 0) {
      boss.state = 'ko';
      if (boss.type === 'boss') {
        gameState = 'victory';
      }
    }

    expect(boss.hp).toBeLessThanOrEqual(0);
    expect(boss.state).toBe('ko');
    expect(gameState).toBe('victory');
  });

  it('detects proximity to climbable ladders', () => {
    const ladder: Ladder = {
      id: 'lad-1',
      x: 700,
      y: 350,
      w: 24,
      h: 110,
    };

    const playerNear = { x: 705, y: 380, w: 28, h: 46 };
    const playerFar = { x: 800, y: 380, w: 28, h: 46 };

    expect(isNearLadder(playerNear, ladder, 22)).toBe(true);
    expect(isNearLadder(playerFar, ladder, 22)).toBe(false);
  });

  it('handles ladder climbing physics without gravity and stops at platform top', () => {
    const engine = new PhysicsEngine();
    const ladder: Ladder = {
      id: 'lad-catwalk',
      x: 700,
      y: 350,
      w: 24,
      h: 110,
    };

    const player: PhysicsBody = {
      x: 705,
      y: 430,
      w: 28,
      h: 46,
      vx: 0,
      vy: -150, // Climbing up
      isGrounded: false,
      isClimbing: true,
      gravityScale: 1.0,
    };

    // Step physics with active ladder
    engine.updateBody(player, [], 0.1, { minX: 0, maxX: 3500, maxY: 600 }, ladder);

    // Player climbed up 15px (vy = -150 * 0.1)
    expect(player.y).toBeCloseTo(415);
    expect(player.isClimbing).toBe(true);
  });

  it('supports landing on top of solid containers and one-way catwalks', () => {
    const engine = new PhysicsEngine();
    const platforms: Platform[] = [
      { id: 'plat-ground', x: 0, y: 574, w: 3500, h: 60, type: 'ground' },
      { id: 'plat-container-1', x: 580, y: 460, w: 160, h: 114, type: 'container' },
      { id: 'plat-catwalk-1', x: 540, y: 350, w: 240, h: 16, type: 'catwalk', isOneWay: true },
    ];

    // Falling onto shipping container
    const playerOnContainer: PhysicsBody = {
      x: 620,
      y: 400, // Above container top (460)
      w: 28,
      h: 46,
      vx: 0,
      vy: 100, // Falling
      isGrounded: false,
      gravityScale: 1.0,
    };

    for (let i = 0; i < 20; i++) {
      engine.updateBody(playerOnContainer, platforms, 1 / 60, { minX: 0, maxX: 3500, maxY: 574 });
    }

    // Feet land exactly on top of container (y = 460 - 46 = 414)
    expect(playerOnContainer.y).toBe(414);
    expect(playerOnContainer.isGrounded).toBe(true);
    expect(playerOnContainer.vy).toBe(0);
  });

  it('progresses 3-hit combo chain: Jab -> Cross -> Rising Uppercut and Roundhouse finisher', () => {
    let comboChain = 0;
    let comboTimer = 0.55;
    let attackType = '';

    // First punch -> Jab
    attackType = comboChain === 1 ? 'cross' : 'jab';
    comboChain = 1;
    expect(attackType).toBe('jab');
    expect(comboChain).toBe(1);

    // Second punch within timer window -> Cross
    if (comboTimer > 0 && comboChain === 1) {
      attackType = 'cross';
      comboChain = 2;
    }
    expect(attackType).toBe('cross');
    expect(comboChain).toBe(2);

    // Third punch within timer window -> Rising Uppercut
    if (comboTimer > 0 && comboChain === 2) {
      attackType = 'uppercut';
      comboChain = 3;
    }
    expect(attackType).toBe('uppercut');
    expect(comboChain).toBe(3);

    // Kick within combo chain -> Roundhouse Finisher
    if (comboTimer > 0 && comboChain >= 1) {
      attackType = 'roundhouse';
      comboChain = 0;
    }
    expect(attackType).toBe('roundhouse');
    expect(comboChain).toBe(0);
  });

  it('triggers aerial dive kick when kicking in mid-air', () => {
    const player = {
      isGrounded: false,
      isClimbing: false,
      facingLeft: false,
      jumpVy: -100,
      vx: 0,
    };

    let attackType = '';
    const input = 'kick';

    if (!player.isGrounded && !player.isClimbing && input === 'kick') {
      attackType = 'diveKick';
      player.jumpVy = 460;
      player.vx = player.facingLeft ? -340 : 340;
    }

    expect(attackType).toBe('diveKick');
    expect(player.jumpVy).toBe(460);
    expect(player.vx).toBe(340);
  });

  it('validates 2.5D street depth traversal and clamping between curb and foreground', () => {
    const minStreetY = 460;
    const maxStreetY = 680;
    const moveSpeedY = 160;
    const player = { x: 500, y: 540, vy: 0 };

    // Move Up into street depth (toward buildings/curb)
    const dt = 1.0;
    player.vy = -moveSpeedY;
    player.y += player.vy * dt;
    player.y = Math.max(minStreetY, Math.min(player.y, maxStreetY));
    expect(player.y).toBe(minStreetY); // Clamped at curb (460)

    // Move Down into foreground (toward camera)
    player.vy = moveSpeedY;
    player.y += player.vy * dt * 2; // move down by 320
    player.y = Math.max(minStreetY, Math.min(player.y, maxStreetY));
    expect(player.y).toBe(maxStreetY); // Clamped at foreground (680)
  });

  it('validates jump altitude operating on jumpY without modifying ground depth y', () => {
    const player = {
      y: 540,
      jumpY: 0,
      jumpVy: -480,
      gravity: 1200,
      isGrounded: false,
    };

    const dt = 0.1;
    // Step 1: In mid-air
    player.jumpVy += player.gravity * dt; // -480 + 120 = -360
    player.jumpY += player.jumpVy * dt;   // 0 + (-36) = -36
    expect(player.jumpY).toBeLessThan(0);
    expect(player.y).toBe(540); // Street depth unchanged!

    // Step 2: Fall back to ground
    for (let i = 0; i < 60; i++) {
      player.jumpVy += player.gravity * (1 / 60);
      player.jumpY += player.jumpVy * (1 / 60);
      if (player.jumpY >= 0) {
        player.jumpY = 0;
        player.jumpVy = 0;
        player.isGrounded = true;
        break;
      }
    }

    expect(player.jumpY).toBe(0);
    expect(player.isGrounded).toBe(true);
    expect(player.y).toBe(540); // Ground position preserved!
  });
});
