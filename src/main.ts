/**
 * main.ts
 *
 * Double Dragon Arcade Beat 'Em Up Career Quest with Villains & Live Achievement Sidebar.
 * Features:
 * - 2.5D street depth movement,
 * - Punch and Kick combat mechanics,
 * - Double Dragon Street Villains (Thugs & Abobo Heavyweight Bosses) with AI,
 * - Smashable wooden crates and industrial oil drums,
 * - Large high-visibility neon stage billboards,
 * - Live Arcade Quest Log & Achievement Dossier Sidebar (no interrupting popups!),
 * - Signature projects viewer and 1-Click Executive Resume / Printable PDF.
 */

import { ArcadeWorldRenderer, SmashableProp, VillainEnemy, DroppedItem } from './engine/renderer';
import { Platform, Ladder } from './engine/physics';
import { RetroChiptuneAudio } from './engine/audio';
import { CernoDeskMiniGame } from './engine/deskMinigame';
import { RashaysWorld3D } from './engine/rashays3d';
import { RashaysDollhouse } from './engine/rashaysDollhouse';
import {
  CANDIDATE,
  CAREER_ROLES,
  SIGNATURE_PROJECTS,
  SKILL_CATEGORIES,
  EDUCATION_ITEMS,
  HOBBIES_LIST,
  WORLD_LANDMARKS,
  WorldLandmark,
  CareerRole,
} from './story/chapters';

class AutomationCareerQuest {
  private renderer: ArcadeWorldRenderer;
  public audio = new RetroChiptuneAudio();
  private deskMiniGame: CernoDeskMiniGame;
  private rashays3d: RashaysWorld3D | null = null;
  private rashaysDollhouse: RashaysDollhouse | null = null;
  public defeatedVillainIds: Set<string> = new Set();

  // World dimensions
  private worldWidth = 3500;

  // Multi-tier Platforms & Ladders
  private platforms: Platform[] = [];
  private ladders: Ladder[] = [];

  // Player state
  private player = {
    x: 180, // Start at Chapter 1: 2013 Cerno Consulting
    y: 420,  // On street depth
    jumpY: 0,
    w: 28,
    h: 46,
    vx: 0,
    vy: 0,
    jumpVy: 0,
    isGrounded: true,
    isClimbing: false,
    facingLeft: false,
    moveSpeedX: 250,
    moveSpeedY: 160,
    climbSpeed: 180,
    jumpSpeed: -480,
    gravity: 1200,
    hp: 10,
    maxHp: 10,
    isHurt: false,
    hurtTimer: 0,
    invincibleTimer: 0,
  };

  // Combo & Attack state
  private attackState = {
    isAttacking: false,
    attackType: 'jab' as 'punch' | 'kick' | 'jumpKick' | 'jab' | 'cross' | 'uppercut' | 'roundhouse' | 'diveKick',
    duration: 0.22,
    timer: 0,
    progress: 0,
  };

  private combo = {
    chain: 0, // 0 = idle, 1 = jab, 2 = cross, 3 = uppercut
    timer: 0,
    window: 0.55,
    hitCount: 0,
    totalHits: 0,
    resetTimer: 0,
  };

  // Special Move state
  private specialState = {
    active: false,
    type: 'hyperbeam' as 'whirlwind' | 'lightning' | 'hyperbeam',
    duration: 0.8,
    timer: 0,
    progress: 0,
  };
  private specialCooldown = 0;
  private specialMaxCooldown = 6.0;

  // Game Lifecycle state
  private gameState: 'playing' | 'continue' | 'victory' | 'desk_mini_game' | 'rashays_space' = 'playing';
  private continueTimer = 9.9;
  private totalKOs = 0;

  // Dropped Items
  private droppedItems: DroppedItem[] = [];

  // Arcade stats
  private score = 98400;
  private timeSeconds = 99;
  private timeTimer = 0;
  private peaceGraceTimer = 4.0; // Initial calm grace period where villains don't attack

  // Camera
  private cameraX = 0;
  private targetCameraX = 0;

  // Input states
  private keys = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    punch: false,
    kick: false,
    special: false,
  };

  private animTime = 0;
  private lastTime = performance.now();
  private nearbyLandmark: WorldLandmark | null = null;
  private currentDossierRole: CareerRole | null = null;

  // Game Entities
  private smashables: SmashableProp[] = [];
  private villains: VillainEnemy[] = [];
  private completedStages: Set<string> = new Set(['ch1-cerno']); // Starts at Chapter 1 Cerno
 
  // DOM Elements
  private warpBar = document.getElementById('warp-bar');
  private sideBadge = document.getElementById('side-badge');
  private sideTitle = document.getElementById('side-title');
  private sideSubtitle = document.getElementById('side-subtitle');
  private sideMetricTitle = document.getElementById('side-metric-title');
  private sideMetricSub = document.getElementById('side-metric-sub');
  private sideBodyContent = document.getElementById('side-body-content');
  private sideTechRow = document.getElementById('side-tech-row');
  private questContainer = document.getElementById('quest-checklist-container');
  private sideProjectsList = document.getElementById('side-projects-list');
  private sideSkillsList = document.getElementById('side-skills-list');
  private sideEducationList = document.getElementById('side-education-list');
  private sideHobbiesList = document.getElementById('side-hobbies-list');
  private workplaceStepInfo = document.getElementById('workplace-step-info');
  private btnPrevWorkplace = document.getElementById('btn-prev-workplace') as HTMLButtonElement | null;
  private btnNextWorkplace = document.getElementById('btn-next-workplace') as HTMLButtonElement | null;
  private btnTeleportWorkplace = document.getElementById('btn-teleport-workplace') as HTMLButtonElement | null;
  private currentWorkplaceIndex = 0; // Starts at Chapter 1: 2013 Cerno Consulting
  private completedCountEl = document.getElementById('completed-count');
  private executiveModal = document.getElementById('executive-modal');

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new ArcadeWorldRenderer(canvas);

    this.initPlatforms();
    this.initLadders();
    this.initSmashables();
    this.initVillains();
    this.initWarpBar();
    this.initSidebarTabs();
    this.initWorkplaceStepper();
    this.populateSidebarSkills();
    this.initSkillsFilter();
    this.populateSidebarEducation();
    this.populateSidebarHobbies();
    this.populateSidebarProjects();
    this.populateExecutiveView();
    this.bindInputs();
    this.initMusicControls();

    this.deskMiniGame = new CernoDeskMiniGame(this.audio);
    this.deskMiniGame.onExit = (earnedScore, isFinished) => {
      this.exitDeskMiniGame(earnedScore, isFinished);
    };

    this.bindDeskCanvasClicks();

    window.addEventListener('resize', () => {
      if (this.gameState === 'rashays_space' && this.rashays3d) {
        this.rashays3d.handleResize();
      }
    });

    // Set initial dossier to Chapter 1 role (2013 Cerno Consulting)
    const initialRole = CAREER_ROLES[0];
    if (initialRole) {
      this.updateSidebarDossier(initialRole);
    }
    this.updateWarpBarActive('mark-cerno');
    this.renderQuestChecklist();

    this.startLoop();
  }

  private initMusicControls() {
    const musicBtn = document.getElementById('music-toggle-btn');
    if (musicBtn) {
      musicBtn.innerHTML = this.audio.isMuted ? '🔇 BGM: OFF' : '🎵 BGM: ON';
      musicBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isMuted = this.audio.toggleMute();
        musicBtn.innerHTML = isMuted ? '🔇 BGM: OFF' : '🎵 BGM: ON';
        musicBtn.classList.toggle('muted', isMuted);
      });
    }

    const startAudio = () => {
      this.audio.resumeAndStartMusic();
      window.removeEventListener('click', startAudio);
      window.removeEventListener('keydown', startAudio);
      window.removeEventListener('touchstart', startAudio);
    };
    window.addEventListener('click', startAudio, { once: true });
    window.addEventListener('keydown', startAudio, { once: true });
    window.addEventListener('touchstart', startAudio, { once: true });
  }

  private initPlatforms() {
    this.platforms = [
      // Ground Level Platform
      { id: 'plat-ground', x: 0, y: 574, w: 3500, h: 60, type: 'ground' },
    ];
  }

  private initLadders() {
    // Street beat 'em up is focused on full 2.5D depth traversal
    this.ladders = [];
  }

  private initSmashables() {
    this.smashables = [
      // Street Props distributed across 2.5D street depth
      {
        id: 'prop-elevated-1',
        type: 'crate',
        x: 480,
        y: 500,
        w: 36,
        h: 36,
        hp: 1,
        maxHp: 1,
        label: 'DATA CACHE',
        isDestroyed: false,
      },
      {
        id: 'prop-elevated-2',
        type: 'drum',
        x: 1040,
        y: 460,
        w: 32,
        h: 42,
        hp: 1,
        maxHp: 1,
        label: 'LEGACY LOGS',
        isDestroyed: false,
      },
      {
        id: 'prop-elevated-3',
        type: 'crate',
        x: 2280,
        y: 380,
        w: 36,
        h: 36,
        hp: 1,
        maxHp: 1,
        label: 'AI CORE PROTOTYPE',
        isDestroyed: false,
      },
      {
        id: 'prop-1',
        type: 'crate',
        x: 320,
        y: 390,
        w: 36,
        h: 36,
        hp: 1,
        maxHp: 1,
        label: 'MANUAL LEDGER',
        landmarkId: 'mark-cerno',
        isDestroyed: false,
      },
      {
        id: 'prop-2',
        type: 'drum',
        x: 620,
        y: 440,
        w: 32,
        h: 42,
        hp: 1,
        maxHp: 1,
        label: 'TAX DEBT',
        landmarkId: 'mark-advisory',
        isDestroyed: false,
      },
      {
        id: 'prop-3',
        type: 'crate',
        x: 920,
        y: 380,
        w: 36,
        h: 36,
        hp: 1,
        maxHp: 1,
        label: 'OVERPAYMENT',
        landmarkId: 'mark-rashays',
        isDestroyed: false,
      },
      {
        id: 'prop-4',
        type: 'drum',
        x: 1220,
        y: 450,
        w: 32,
        h: 42,
        hp: 1,
        maxHp: 1,
        label: 'AWARD COMPLEX',
        landmarkId: 'mark-consortio',
        isDestroyed: false,
      },
      {
        id: 'prop-5',
        type: 'crate',
        x: 1530,
        y: 400,
        w: 36,
        h: 36,
        hp: 1,
        maxHp: 1,
        label: 'TEAM BOTTLENECK',
        landmarkId: 'mark-team-leader',
        isDestroyed: false,
      },
      {
        id: 'prop-6',
        type: 'drum',
        x: 1840,
        y: 460,
        w: 32,
        h: 42,
        hp: 1,
        maxHp: 1,
        label: 'MANUAL RECONS',
        landmarkId: 'mark-manager',
        isDestroyed: false,
      },
      {
        id: 'prop-7',
        type: 'crate',
        x: 2150,
        y: 410,
        w: 36,
        h: 36,
        hp: 1,
        maxHp: 1,
        label: 'DATA SILOS',
        landmarkId: 'mark-data',
        isDestroyed: false,
      },
      {
        id: 'prop-8',
        type: 'drum',
        x: 2360,
        y: 450,
        w: 32,
        h: 42,
        hp: 1,
        maxHp: 1,
        label: 'REPETITIVE CODE',
        landmarkId: 'mark-now',
        isDestroyed: false,
      },
      {
        id: 'prop-9',
        type: 'crate',
        x: 2600,
        y: 420,
        w: 36,
        h: 36,
        hp: 1,
        maxHp: 1,
        label: 'PROJECT LOCK',
        landmarkId: 'mark-projects',
        isDestroyed: false,
      },
    ];
  }

  private initVillains() {
    this.villains = [
      {
        id: 'v-1',
        name: 'Ledger Discrepancy',
        type: 'thug',
        stageRefId: 'ch1-cerno',
        x: 400,
        y: 410,
        w: 24,
        h: 44,
        vx: 0,
        vy: 0,
        hp: 2,
        maxHp: 2,
        state: 'patrol',
        facingLeft: true,
        attackTimer: 0,
        hitTimer: 0,
        koTimer: 0,
        animTime: 0,
      },
      {
        id: 'v-2',
        name: 'Tax Audit Penalty',
        type: 'thug',
        stageRefId: 'ch2-accountant',
        x: 700,
        y: 440,
        w: 24,
        h: 44,
        vx: 0,
        vy: 0,
        hp: 2,
        maxHp: 2,
        state: 'patrol',
        facingLeft: true,
        attackTimer: 0,
        hitTimer: 0,
        koTimer: 0,
        animTime: 0,
      },
      {
        id: 'v-3-grunt',
        name: 'Copy-Paste Grunt',
        type: 'thug',
        stageRefId: 'ch3-rashays',
        x: 740,
        y: 410,
        w: 24,
        h: 44,
        vx: 0,
        vy: 0,
        hp: 2,
        maxHp: 2,
        state: 'patrol',
        facingLeft: true,
        attackTimer: 0,
        hitTimer: 0,
        koTimer: 0,
        animTime: 0,
      },
      {
        id: 'v-3-boss',
        name: 'Formula Error Boss',
        type: 'boss',
        stageRefId: 'ch3-rashays',
        x: 830,
        y: 440,
        w: 36,
        h: 56,
        vx: 0,
        vy: 0,
        hp: 4,
        maxHp: 4,
        state: 'patrol',
        facingLeft: true,
        attackTimer: 0,
        hitTimer: 0,
        koTimer: 0,
        animTime: 0,
      },
      {
        id: 'v-3-gremlin',
        name: 'Late-Pay Gremlin',
        type: 'thug',
        stageRefId: 'ch3-rashays',
        x: 910,
        y: 410,
        w: 22,
        h: 40,
        vx: 0,
        vy: 0,
        hp: 2,
        maxHp: 2,
        state: 'patrol',
        facingLeft: true,
        attackTimer: 0,
        hitTimer: 0,
        koTimer: 0,
        animTime: 0,
      },
      {
        id: 'v-4',
        name: 'Award Complexity Boss',
        type: 'boss', // Giant Abobo Boss!
        stageRefId: 'ch4-consortio',
        x: 1320,
        y: 430,
        w: 38,
        h: 60,
        vx: 0,
        vy: 0,
        hp: 5,
        maxHp: 5,
        state: 'patrol',
        facingLeft: true,
        attackTimer: 0,
        hitTimer: 0,
        koTimer: 0,
        animTime: 0,
      },
      {
        id: 'v-5',
        name: 'Rostering Chaos',
        type: 'thug',
        stageRefId: 'ch5-team-leader',
        x: 1600,
        y: 450,
        w: 24,
        h: 44,
        vx: 0,
        vy: 0,
        hp: 3,
        maxHp: 3,
        state: 'patrol',
        facingLeft: true,
        attackTimer: 0,
        hitTimer: 0,
        koTimer: 0,
        animTime: 0,
      },
      {
        id: 'v-6',
        name: 'Manual Month-End Thug',
        type: 'thug',
        stageRefId: 'ch6-manager',
        x: 1920,
        y: 410,
        w: 24,
        h: 44,
        vx: 0,
        vy: 0,
        hp: 3,
        maxHp: 3,
        state: 'patrol',
        facingLeft: true,
        attackTimer: 0,
        hitTimer: 0,
        koTimer: 0,
        animTime: 0,
      },
      {
        id: 'v-7',
        name: 'Data Silo Enforcer',
        type: 'thug',
        stageRefId: 'ch7-data',
        x: 2240,
        y: 440,
        w: 24,
        h: 44,
        vx: 0,
        vy: 0,
        hp: 4,
        maxHp: 4,
        state: 'patrol',
        facingLeft: true,
        attackTimer: 0,
        hitTimer: 0,
        koTimer: 0,
        animTime: 0,
      },
      {
        id: 'v-8',
        name: 'The Operational Monolith',
        type: 'boss', // Giant Abobo Final Boss!
        stageRefId: 'ch8-now',
        x: 2420,
        y: 420,
        w: 38,
        h: 60,
        vx: 0,
        vy: 0,
        hp: 6,
        maxHp: 6,
        state: 'patrol',
        facingLeft: true,
        attackTimer: 0,
        hitTimer: 0,
        koTimer: 0,
        animTime: 0,
      },
    ];
  }

  private playTone(freq: number, type: OscillatorType = 'sine', duration = 0.12, volume = 0.08) {
    this.audio.playTone(freq, type, duration, volume);
  }

  private playArcadePunchSound() {
    this.audio.playPunch();
  }

  private playArcadeKickSound() {
    this.audio.playKick();
  }

  private playSmashExplosionSound() {
    this.audio.playSmash();
  }

  private playKOSound() {
    this.audio.playKO();
  }

  private playHurtSound() {
    this.audio.playHit();
  }

  private playHealSound() {
    this.audio.playHeal();
  }

  private playSpecialSound(type: string) {
    this.audio.playSpecial(type);
  }

  private playVictoryFanfare() {
    this.audio.playVictory();
  }

  public revivePlayer() {
    this.player.hp = this.player.maxHp;
    this.player.isHurt = false;
    this.player.hurtTimer = 0;
    this.player.invincibleTimer = 2.5;
    this.gameState = 'playing';
    this.continueTimer = 9.9;
    this.playTone(440, 'triangle', 0.2);
    setTimeout(() => this.playTone(660, 'square', 0.2), 100);
  }

  public triggerVictory() {
    this.gameState = 'victory';
    this.score += this.timeSeconds * 1000;
    this.playVictoryFanfare();
    this.renderer.screenShake(18, 0.8);
  }

  public triggerSpecialAttack() {
    if (this.specialCooldown > 0 || this.specialState.active || this.gameState !== 'playing') return;

    // Determine move based on progression
    let type: 'whirlwind' | 'lightning' | 'hyperbeam' = 'whirlwind';
    if (this.player.x > 2000 || this.completedStages.has('ch8-now')) {
      type = 'hyperbeam';
    } else if (this.player.x > 1400 || this.completedStages.has('ch6-manager')) {
      type = 'lightning';
    } else {
      type = 'whirlwind';
    }

    const duration = type === 'hyperbeam' ? 0.9 : 0.55;
    this.specialState = {
      active: true,
      type,
      duration,
      timer: 0,
      progress: 0,
    };
    this.specialCooldown = this.specialMaxCooldown;

    this.playSpecialSound(type);
    this.renderer.screenShake(type === 'hyperbeam' ? 16 : 9, 0.35);

    // Hit enemies
    const dir = this.player.facingLeft ? -1 : 1;
    for (const v of this.villains) {
      if (v.state === 'ko') continue;

      let inRange = false;
      if (type === 'hyperbeam') {
        const inFront = dir === 1 ? v.x >= this.player.x - 30 : v.x <= this.player.x + 30;
        inRange = inFront && Math.abs(this.player.y - v.y) <= 45;
      } else if (type === 'lightning') {
        const inFront =
          dir === 1
            ? v.x >= this.player.x - 20 && v.x <= this.player.x + 180
            : v.x <= this.player.x + 20 && v.x >= this.player.x - 180;
        inRange = inFront && Math.abs(this.player.y - v.y) <= 40;
      } else {
        const dist = Math.hypot(this.player.x - v.x, this.player.y - v.y);
        inRange = dist < 110;
      }

      if (inRange) {
        const dmg = type === 'hyperbeam' ? 6 : type === 'lightning' ? 4 : 3;
        v.hp -= dmg;
        v.state = 'hit';
        v.hitTimer = 0.35;
        this.renderer.spawnHitSpark(v.x, v.y - 30, type === 'hyperbeam' ? 'OBLITERATED!' : 'SHOCK!');

        if (v.hp <= 0) {
          v.state = 'ko';
          v.koTimer = 0;
          this.defeatedVillainIds.add(v.id);
          this.score += v.type === 'boss' ? 100000 : 35000;
          this.totalKOs++;
          this.playKOSound();
          this.renderer.spawnHitSpark(v.x, v.y - 30, 'KO!');

          if (v.stageRefId === 'ch3-rashays') {
            const rashaysVillains = this.villains.filter((rv) => rv.stageRefId === 'ch3-rashays');
            if (rashaysVillains.every((rv) => rv.hp <= 0)) {
              this.completedStages.add('ch3-rashays');
            }
          } else {
            this.completedStages.add(v.stageRefId);
          }
          this.renderQuestChecklist();

          const role = CAREER_ROLES.find((r) => r.id === v.stageRefId);
          if (role) this.updateSidebarDossier(role);

          if (v.id === 'v-8' || (v.type === 'boss' && v.stageRefId === 'ch8-now')) {
            this.triggerVictory();
          }
        }
      }
    }

    // Smash nearby props in range
    for (const prop of this.smashables) {
      if (prop.isDestroyed) continue;
      const dist = Math.hypot(this.player.x - prop.x, this.player.y - prop.y);
      if (dist < 120) {
        prop.isDestroyed = true;
        this.score += 10000;
        this.playSmashExplosionSound();
        this.renderer.spawnHitSpark(prop.x + prop.w / 2, prop.y + prop.h / 2, 'CRUSH!');
        const dropType: 'coffee' | 'disc' = Math.random() > 0.4 ? 'coffee' : 'disc';
        this.droppedItems.push({
          id: `item-${Date.now()}-${Math.random()}`,
          type: dropType,
          x: prop.x + prop.w / 2,
          y: prop.y + prop.h / 2,
          bobTimer: 0,
          value: dropType === 'coffee' ? 3 : 50000,
        });
      }
    }
  }

  private initWarpBar() {
    if (!this.warpBar) return;

    this.warpBar.innerHTML = WORLD_LANDMARKS.map(
      (lm) => `
      <button class="warp-chip" data-id="${lm.id}" title="${lm.tooltip}">
        <span>${lm.iconSymbol}</span>
        <span>${lm.title}</span>
      </button>
    `
    ).join('');

    this.warpBar.querySelectorAll('.warp-chip').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const id = (e.currentTarget as HTMLElement).getAttribute('data-id');
        const lm = WORLD_LANDMARKS.find((l) => l.id === id);
        if (lm) {
          this.teleportToLandmark(lm);
        }
      });
    });
  }

  public teleportToLandmark(lm: WorldLandmark) {
    this.player.x = lm.x + lm.w / 2;
    this.player.y = 420;
    this.player.jumpY = 0;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.jumpVy = 0;
    this.player.isGrounded = true;
    this.peaceGraceTimer = 3.0; // Grace period after teleporting

    this.targetCameraX = Math.max(
      0,
      Math.min(
        this.player.x - this.renderer.width * 0.35,
        this.worldWidth - this.renderer.width
      )
    );
    this.cameraX = this.targetCameraX;

    this.playTone(620, 'triangle', 0.18);
    this.updateWarpBarActive(lm.id);

    // Update Live Sidebar Stage Dossier & Component Tabs
    if (lm.type === 'career') {
      const role = CAREER_ROLES.find((r) => r.id === lm.referenceId);
      if (role) {
        const idx = CAREER_ROLES.findIndex((r) => r.id === role.id);
        if (idx !== -1) {
          this.currentWorkplaceIndex = idx;
          this.updateWorkplaceStepperUI();
        }
        this.updateSidebarDossier(role);
        this.switchSidebarTab('stage');
        this.completedStages.add(role.id);
        this.renderQuestChecklist();
      }
    } else if (lm.type === 'skills') {
      this.switchSidebarTab('skills');
      this.toggleMobileDrawer(true);
    } else if (lm.type === 'education') {
      this.switchSidebarTab('education');
      this.toggleMobileDrawer(true);
    } else if (lm.type === 'hobbies') {
      this.switchSidebarTab('hobbies');
      this.toggleMobileDrawer(true);
    } else if (lm.type === 'project') {
      this.switchSidebarTab('projects');
      this.toggleMobileDrawer(true);
    }
  }

  public enterDeskMiniGame() {
    this.audio.playTerminalChime();
    this.gameState = 'desk_mini_game';
    this.deskMiniGame.reset();
  }

  public exitDeskMiniGame(earnedScore: number, isFinished: boolean) {
    this.score += earnedScore;
    if (isFinished) {
      this.completedStages.add('ch1-cerno');
      this.renderQuestChecklist();
      const cernoRole = CAREER_ROLES.find((r) => r.id === 'ch1-cerno');
      if (cernoRole) {
        this.updateSidebarDossier(cernoRole);
        this.switchSidebarTab('stage');
      }
    }
    this.gameState = 'playing';
    this.player.x = 260;
    this.player.y = 420;
    this.player.vx = 0;
    this.player.vy = 0;
    this.keys.left = false;
    this.keys.right = false;
    this.keys.up = false;
    this.keys.down = false;
  }

  public enterRashaysSpace() {
    this.audio.playCookingSizzle();
    this.gameState = 'rashays_space';
    const canvas2D = document.getElementById('worldCanvas');
    const container3D = document.getElementById('container-3d');
    const warpBar = document.getElementById('warp-bar');
    const controlsHint = document.getElementById('controls-hint');
    if (canvas2D) canvas2D.style.display = 'block';
    if (container3D) container3D.style.display = 'none';
    if (warpBar) warpBar.style.display = 'none';
    if (controlsHint) controlsHint.style.display = 'none';

    if (!this.rashaysDollhouse) {
      this.rashaysDollhouse = new RashaysDollhouse(this.renderer.canvas, this.audio);
      this.rashaysDollhouse.onExit = (earnedScore, isFinished) => {
        this.exitRashaysSpace(earnedScore, isFinished);
      };
    } else {
      this.rashaysDollhouse.reset();
    }

    this.rashaysDollhouse.streetUnlocks = {
      invoicing: this.defeatedVillainIds.has('v-3-grunt'),
      fairwork: this.defeatedVillainIds.has('v-3-boss'),
      payroll: this.defeatedVillainIds.has('v-3-gremlin'),
    };
  }

  public exitRashaysSpace(earnedScore: number, isFinished: boolean) {
    this.score += earnedScore;
    const canvas2D = document.getElementById('worldCanvas');
    const container3D = document.getElementById('container-3d');
    const warpBar = document.getElementById('warp-bar');
    const controlsHint = document.getElementById('controls-hint');
    if (canvas2D) canvas2D.style.display = 'block';
    if (container3D) container3D.style.display = 'none';
    if (warpBar) warpBar.style.display = 'flex';
    if (controlsHint) controlsHint.style.display = 'flex';

    if (isFinished) {
      this.completedStages.add('ch3-rashays');
      this.renderQuestChecklist();
      const rashaysRole = CAREER_ROLES.find((r) => r.id === 'ch3-rashays');
      if (rashaysRole) {
        const idx = CAREER_ROLES.findIndex((r) => r.id === rashaysRole.id);
        if (idx !== -1) {
          this.currentWorkplaceIndex = idx;
          this.updateWorkplaceStepperUI();
        }
        this.updateSidebarDossier(rashaysRole);
        this.switchSidebarTab('stage');
      }
    }
    this.gameState = 'playing';
    this.player.x = 760;
    this.player.y = 420;
    this.player.vx = 0;
    this.player.vy = 0;
    this.keys.left = false;
    this.keys.right = false;
    this.keys.up = false;
    this.keys.down = false;
  }

  private bindDeskCanvasClicks() {
    const canvas = this.renderer.canvas;
    const handlePointerAction = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = this.renderer.width / rect.width;
      const scaleY = this.renderer.height / rect.height;
      const x = (clientX - rect.left) * scaleX;
      const y = (clientY - rect.top) * scaleY;

      if (this.gameState === 'desk_mini_game') {
        this.deskMiniGame.handleClick(x, y);
      } else if (this.gameState === 'rashays_space') {
        this.rashaysDollhouse?.handleCanvasClick(x, y);
      } else if (this.gameState === 'playing') {
        if (this.nearbyLandmark?.id === 'mark-cerno') {
          const sx = 200 - this.cameraX;
          if (x >= sx - 40 && x <= sx + 180 && y >= 120 && y <= 480) {
            this.enterDeskMiniGame();
          }
        } else if (this.nearbyLandmark?.id === 'mark-rashays') {
          const sx = 700 - this.cameraX;
          if (x >= sx - 40 && x <= sx + 180 && y >= 120 && y <= 480) {
            this.enterRashaysSpace();
          }
        }
      }
    };

    canvas.addEventListener('click', (e) => {
      handlePointerAction(e.clientX, e.clientY);
    });

    canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length > 0) {
        const touch = e.touches[0];
        handlePointerAction(touch.clientX, touch.clientY);
      }
    }, { passive: true });
  }

  private updateWarpBarActive(activeId: string) {
    if (!this.warpBar) return;
    this.warpBar.querySelectorAll('.warp-chip').forEach((btn) => {
      if (btn.getAttribute('data-id') === activeId) {
        btn.classList.add('active');
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      } else {
        btn.classList.remove('active');
      }
    });
  }

  private toggleMobileDrawer(forceOpen?: boolean) {
    const sidebarEl = document.getElementById('quest-sidebar');
    const indicator = document.getElementById('drawer-toggle-indicator');
    const closeBtn = document.getElementById('drawer-close-btn');
    if (!sidebarEl) return;

    const isOpen = forceOpen !== undefined ? forceOpen : !sidebarEl.classList.contains('expanded');
    if (isOpen) {
      sidebarEl.classList.add('expanded');
      if (indicator) indicator.textContent = '▼ Tap to Collapse';
      if (closeBtn) closeBtn.style.display = 'inline-flex';
    } else {
      sidebarEl.classList.remove('expanded');
      if (indicator) indicator.textContent = '▲ Tap to Open';
      if (closeBtn) closeBtn.style.display = 'none';
    }
  }

  private initSidebarTabs() {
    const tabs = ['stage', 'skills', 'education', 'hobbies', 'projects', 'quests'];
    tabs.forEach((tab) => {
      const btn = document.getElementById(`tab-btn-${tab}`);
      btn?.addEventListener('click', () => {
        this.switchSidebarTab(tab);
      });
    });

    document.getElementById('mobile-dossier-toggle')?.addEventListener('click', () => {
      this.toggleMobileDrawer();
    });

    document.getElementById('drawer-handle-bar')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).tagName === 'BUTTON') return;
      this.toggleMobileDrawer();
    });

    document.getElementById('drawer-close-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleMobileDrawer(false);
    });

    document.getElementById('sidebar-projects-btn')?.addEventListener('click', () => {
      this.switchSidebarTab('projects');
      this.toggleMobileDrawer(true);
    });

    document.getElementById('sidebar-pdf-btn')?.addEventListener('click', () => {
      this.executiveModal?.classList.add('open');
    });

    document.getElementById('exec-view-btn')?.addEventListener('click', () => {
      this.executiveModal?.classList.add('open');
    });

    document.getElementById('exec-close-btn')?.addEventListener('click', () => {
      this.executiveModal?.classList.remove('open');
    });

    document.getElementById('exec-print-btn')?.addEventListener('click', () => {
      window.print();
    });
  }

  private switchSidebarTab(tabId: string) {
    const tabsContainer = document.querySelector('.sidebar-tabs') as HTMLElement;
    document.querySelectorAll('.sidebar-tab-btn').forEach((b) => {
      const btnEl = b as HTMLElement;
      if (btnEl.getAttribute('data-tab') === tabId) {
        btnEl.classList.add('active');
        if (tabsContainer) {
          const scrollTarget = btnEl.offsetLeft - (tabsContainer.clientWidth / 2) + (btnEl.clientWidth / 2);
          tabsContainer.scrollTo({ left: Math.max(0, scrollTarget), behavior: 'smooth' });
        }
      } else {
        btnEl.classList.remove('active');
      }
    });

    document.querySelectorAll('.tab-pane').forEach((p) => {
      if (p.id === `pane-${tabId}`) {
        p.classList.add('active');
      } else {
        p.classList.remove('active');
      }
    });
  }

  private initWorkplaceStepper() {
    this.updateWorkplaceStepperUI();

    this.btnPrevWorkplace?.addEventListener('click', () => {
      if (this.currentWorkplaceIndex > 0) {
        this.currentWorkplaceIndex--;
        const role = CAREER_ROLES[this.currentWorkplaceIndex];
        this.updateSidebarDossier(role);
        this.completedStages.add(role.id);
        this.renderQuestChecklist();
      }
    });

    this.btnNextWorkplace?.addEventListener('click', () => {
      if (this.currentWorkplaceIndex < CAREER_ROLES.length - 1) {
        this.currentWorkplaceIndex++;
        const role = CAREER_ROLES[this.currentWorkplaceIndex];
        this.updateSidebarDossier(role);
        this.completedStages.add(role.id);
        this.renderQuestChecklist();
      }
    });

    this.btnTeleportWorkplace?.addEventListener('click', () => {
      const currentRole = CAREER_ROLES[this.currentWorkplaceIndex];
      const lm = WORLD_LANDMARKS.find((l) => l.referenceId === currentRole.id);
      if (lm) {
        this.teleportToLandmark(lm);
      }
    });
  }

  private updateWorkplaceStepperUI() {
    if (this.workplaceStepInfo) {
      this.workplaceStepInfo.textContent = `Workplace ${this.currentWorkplaceIndex + 1} of ${CAREER_ROLES.length}`;
    }
    if (this.btnPrevWorkplace) {
      this.btnPrevWorkplace.disabled = this.currentWorkplaceIndex <= 0;
    }
    if (this.btnNextWorkplace) {
      this.btnNextWorkplace.disabled = this.currentWorkplaceIndex >= CAREER_ROLES.length - 1;
    }
  }

  private populateSidebarSkills(filterCategory: string = 'all') {
    if (!this.sideSkillsList) return;

    const skillDetailsMap: Record<string, { level: string; desc: string }> = {
      'Agentic AI Workflows': {
        level: 'Mastery',
        desc: 'Autonomous multi-agent pipelines, prompt engineering, and LLM reasoning loops automating internal operational workflows.',
      },
      'Micro-App Development': {
        level: 'Mastery',
        desc: 'Architecting targeted single-purpose web and automation applications eliminating complex multi-hour manual handoffs.',
      },
      'Python Automation Scripting': {
        level: 'Advanced',
        desc: 'Automating high-throughput data extraction, API clearing, batch variance auditing, and data cleansing routines.',
      },
      'VBA Macro Programming': {
        level: 'Mastery',
        desc: 'Advanced Excel macros, algorithmic award compliance engines, and automated month-end reconciliation models.',
      },
      'Workflow Process Optimization': {
        level: 'Expert',
        desc: 'End-to-end operational bottleneck analysis, eliminating manual touchpoints and designing zero-error pipelines.',
      },
      'API & System Integrations': {
        level: 'Advanced',
        desc: 'REST API orchestration, secure banking gateway communication, and cross-platform ERP synchronization.',
      },
      'Google BigQuery': {
        level: 'Mastery',
        desc: 'Petabyte-scale enterprise cloud data warehousing, partitioned SQL queries, and unified labor data consolidation.',
      },
      'Looker Studio BI': {
        level: 'Mastery',
        desc: 'Live executive dashboards, automated daily KPI tracking, labor cost variance monitoring, and board reporting.',
      },
      'SQL Query Engineering': {
        level: 'Mastery',
        desc: 'Complex window functions, recursive CTEs, automated data transformation scripts, and sub-second query tuning.',
      },
      'Data Modeling & Architecture': {
        level: 'Advanced',
        desc: 'Dimensional star-schema models, semantic layers, and canonical data dictionaries across business departments.',
      },
      'ETL Data Pipelines': {
        level: 'Advanced',
        desc: 'Automated data extraction, validation, transformation, and ingestion pipelines with zero manual intervention.',
      },
      'Workforce & Labor Analytics': {
        level: 'Mastery',
        desc: 'Roster vs actual hours variance modeling, award penalty forecasting, and multi-venue labor productivity analysis.',
      },
      'Executive KPI Dashboards': {
        level: 'Mastery',
        desc: 'Transforming dense operational metrics into intuitive visual scorecards for C-suite and board presentations.',
      },
      'Month-End Financial Closes': {
        level: 'Mastery',
        desc: 'General ledger reconciliations, balance sheet clearing accounts, accruals, and variance auditing with 100% precision.',
      },
      '3rd-Party Payment Disbursements': {
        level: 'Mastery',
        desc: 'High-value statutory and supplier payment distribution across secure banking gateways under strict compliance.',
      },
      'General Ledger Reconciliation': {
        level: 'Mastery',
        desc: 'Comprehensive multi-entity balance auditing, clearing account matching, and discrepancy root-cause resolution.',
      },
      'Enterprise Payroll Platforms': {
        level: 'Mastery',
        desc: 'Deep configuration and processing across Preceda, ADP, KeyPay, Aurion, and MicroPay platforms.',
      },
      'MYOB Accounting Software': {
        level: 'Mastery',
        desc: 'Full-cycle bookkeeping, chart of accounts setup, payroll processing, BAS preparation, and financial reporting.',
      },
      'Microsoft Navision': {
        level: 'Advanced',
        desc: 'Enterprise ERP navigation, inventory accounting, purchase ledger posting, and multi-department reconciliation.',
      },
      'Fair Work Award Compliance': {
        level: 'Mastery',
        desc: 'Interpreting complex Australian modern awards, overtime thresholds, penalty rates, and statutory meal allowances.',
      },
      'BAS & Statutory Tax Lodgements': {
        level: 'Mastery',
        desc: 'Preparation and lodgement of Business Activity Statements, PAYG withholding, and multi-state payroll tax.',
      },
      'Overpayment Recovery Modeling': {
        level: 'Mastery',
        desc: 'Mathematical recovery schedules, retroactive tax adjustments, and respectful employee consultation frameworks.',
      },
      'Team Leadership & Mentoring': {
        level: 'Mastery',
        desc: 'Leading and mentoring payroll specialists and analysts, fostering a continuous-improvement and automation culture.',
      },
      'Standard Operating Procedures (SOPs)': {
        level: 'Mastery',
        desc: 'Authoring comprehensive operational manuals, audit-ready workflows, and robust disaster-recovery playbooks.',
      },
      'Enterprise Data Governance': {
        level: 'Expert',
        desc: 'Enforcing strict role-based access, data encryption standards, compliance audit trails, and privacy protection.',
      },
      'Cross-Functional Stakeholder Alignment': {
        level: 'Mastery',
        desc: 'Bridging technical data engineering with executive finance, human resources, legal, and operational venue managers.',
      },
      'Executive Board Reporting': {
        level: 'Mastery',
        desc: 'Delivering succinct executive summaries, data storytelling, labor risk assessments, and strategic recommendations.',
      },
      'Statutory Audit Management': {
        level: 'Mastery',
        desc: 'Leading external and internal statutory audits with clean records and zero penalty infringements.',
      },
    };

    let categoriesToRender = SKILL_CATEGORIES;
    if (filterCategory !== 'all') {
      categoriesToRender = SKILL_CATEGORIES.filter((c) => c.name === filterCategory);
    }

    this.sideSkillsList.innerHTML = categoriesToRender.map((cat) => `
      <div style="margin-bottom: 16px;">
        <div style="font-size: 0.82rem; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #a855f7; margin-bottom: 8px; border-bottom: 1px solid rgba(168, 85, 247, 0.2); padding-bottom: 4px;">
          ${cat.name} (${cat.skills.length})
        </div>
        ${cat.skills.map((skill) => {
          const info = skillDetailsMap[skill] || { level: 'Expert', desc: 'Applied across enterprise automation solutions.' };
          return `
            <div class="skill-card">
              <div class="skill-head">
                <span class="skill-name">${skill}</span>
                <span class="skill-level-badge">${info.level}</span>
              </div>
              <div class="skill-category-tag">${cat.name}</div>
              <div class="skill-desc">${info.desc}</div>
            </div>
          `;
        }).join('')}
      </div>
    `).join('');
  }

  private initSkillsFilter() {
    const filterRow = document.getElementById('skills-filter-row');
    if (!filterRow) return;

    filterRow.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        filterRow.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
        const target = e.currentTarget as HTMLElement;
        target.classList.add('active');
        const filterVal = target.getAttribute('data-filter') || 'all';
        this.populateSidebarSkills(filterVal);
      });
    });
  }

  private populateSidebarEducation() {
    if (!this.sideEducationList) return;

    this.sideEducationList.innerHTML = EDUCATION_ITEMS.map((ed) => `
      <div class="edu-card">
        <div class="edu-header-row">
          <div class="edu-title">${ed.title}</div>
          <span class="edu-year-badge">${ed.year}</span>
        </div>
        <div class="edu-inst">
          <span>🏛️</span>
          <span>${ed.institution}</span>
        </div>
        <div class="edu-details">${ed.details}</div>
      </div>
    `).join('');
  }

  private populateSidebarHobbies() {
    if (!this.sideHobbiesList) return;

    const hobbyInsightsMap: Record<string, string> = {
      'Personal Coding & Agentic Projects': 'Directly translates into building cutting-edge micro-apps and continuous learning in modern AI architectures.',
      'Sydney National Parks & Bushwalking': 'Provides endurance, mindfulness, and clarity when architecting complex, large-scale enterprise data systems.',
      'Landscape & Cityscape Photography': 'Develops acute attention to visual composition, detail, and aesthetics in high-impact executive dashboards.',
      'Strategic Board Games & Chess': 'Hones strategic decision-making, predictive scenario modeling, and multi-step problem solving under constraints.',
    };

    this.sideHobbiesList.innerHTML = HOBBIES_LIST.map((h) => `
      <div class="hobby-card">
        <div class="hobby-icon">${h.icon}</div>
        <div style="flex: 1;">
          <div class="hobby-title">${h.title}</div>
          <div class="hobby-desc">${h.description}</div>
          <div class="hobby-impact">★ Engineering Impact: ${hobbyInsightsMap[h.title] || 'Cultivates creativity and problem-solving.'}</div>
        </div>
      </div>
    `).join('');
  }

  private updateSidebarDossier(role: CareerRole) {
    if (this.currentDossierRole?.id === role.id) return;
    this.currentDossierRole = role;

    const idx = CAREER_ROLES.findIndex((r) => r.id === role.id);
    if (idx !== -1) {
      this.currentWorkplaceIndex = idx;
      this.updateWorkplaceStepperUI();
    }

    if (this.sideBadge) {
      this.sideBadge.textContent = `${role.year} • ${role.periodText}`;
      this.sideBadge.style.color = role.color;
      this.sideBadge.style.borderColor = role.color;
      this.sideBadge.style.backgroundColor = `${role.color}22`;
    }

    if (this.sideTitle) this.sideTitle.textContent = role.role;
    if (this.sideSubtitle)
      this.sideSubtitle.textContent = `${role.company} — ${role.location}`;

    if (this.sideMetricTitle)
      this.sideMetricTitle.textContent = `★ Key Metric: ${role.keyMetric}`;
    if (this.sideMetricSub) this.sideMetricSub.textContent = role.summary;

    if (this.sideBodyContent) {
      const isRashays = role.id === 'ch3-rashays';
      const dollhouse = this.rashaysDollhouse;
      const invDone = dollhouse?.stationsCompleted.invoicing;
      const fwDone = dollhouse?.stationsCompleted.fairwork;
      const payDone = dollhouse?.stationsCompleted.payroll;

      let storyBehindHtml = '';
      if (isRashays) {
        const stories: string[] = [];
        if (invDone) {
          stories.push('<li><strong>VBA Macro Invoicing:</strong> 5–6 hours of weekly manual key-entry automated down to 15 minutes with custom Excel VBA macros. Generic accounting window bulk-imported 15+ venue invoices directly into store trays.</li>');
        }
        if (fwDone) {
          stories.push('<li><strong>Fair Work Award Compliance:</strong> Rigorously interpreted Restaurant Industry Award 2020 (Clause 24.4) for Sunday penalty rates and casual loadings. Zero compliance flags or underpayment discrepancies.</li>');
        }
        if (payDone) {
          stories.push('<li><strong>100+ Staff Friday Payroll Run:</strong> Systematic Friday 5:00 PM cutoff execution across all venues. 100+ hospitality staff paid accurately and on time, every single week.</li>');
        }

        if (stories.length > 0) {
          storyBehindHtml = `
            <div style="margin-top: 12px; padding: 10px; background: rgba(34, 197, 94, 0.12); border-left: 3px solid #22c55e; border-radius: 4px;">
              <strong style="color: #4ade80; font-size: 0.82rem; text-transform: uppercase; letter-spacing: 0.5px;">The Story Behind It (2.5D Dollhouse Unlocked):</strong>
              <ul style="margin: 6px 0 0 16px; padding: 0; font-size: 0.8rem; color: #cbd5e1; line-height: 1.4;">
                ${stories.join('')}
              </ul>
            </div>
          `;
        } else {
          storyBehindHtml = `
            <div style="margin-top: 12px; padding: 10px; background: rgba(245, 158, 11, 0.12); border-left: 3px solid #f59e0b; border-radius: 4px; font-size: 0.8rem; color: #fbbf24; line-height: 1.4;">
              ⚡ <strong>Origin Scene:</strong> Enter the RASHAYS Office on the street (Press [E]) to interact with the 2.5D cutaway stations and unlock the stories behind each milestone.
            </div>
          `;
        }
      }

      this.sideBodyContent.innerHTML = `
        <h4 style="color: #cbd5e1; margin-bottom: 6px; font-size: 0.88rem;">Key Core Responsibilities & Impact:</h4>
        <ul>
          ${role.responsibilities.map((r) => `<li>${r}</li>`).join('')}
        </ul>
        ${storyBehindHtml}
      `;
    }

    if (this.sideTechRow) {
      this.sideTechRow.innerHTML = role.techStack
        .map((t) => `<span class="tech-pill highlight">${t}</span>`)
        .join('');
    }
  }

  private renderQuestChecklist() {
    if (this.completedCountEl) {
      this.completedCountEl.textContent = this.completedStages.size.toString();
    }
    const mobileCount = document.getElementById('mobile-count');
    if (mobileCount) {
      mobileCount.textContent = this.completedStages.size.toString();
    }

    if (!this.questContainer) return;

    this.questContainer.innerHTML = CAREER_ROLES.map((role) => {
      const isCompleted = this.completedStages.has(role.id);
      const linkedVillains = this.villains.filter((v) => v.stageRefId === role.id);
      const isVillainKO = linkedVillains.length > 0 && linkedVillains.every((v) => v.hp <= 0);

      let villainLabel = '';
      if (linkedVillains.length > 1) {
        const koCount = linkedVillains.filter((v) => v.hp <= 0).length;
        villainLabel = `${linkedVillains.map((v) => v.name).join(', ')} (${koCount}/${linkedVillains.length} KO)`;
      } else if (linkedVillains.length === 1) {
        villainLabel = `${linkedVillains[0].name} (${isVillainKO ? 'KO' : 'Active'})`;
      } else {
        villainLabel = 'Secured';
      }

      return `
        <div class="quest-item ${isCompleted ? 'completed' : ''}" data-role-id="${role.id}">
          <div class="quest-item-head">
            <strong style="color: #fff; font-size: 0.88rem;">${role.year}: ${role.role}</strong>
            <span class="quest-status-badge">
              ${isCompleted ? '✓ COMPLETED' : 'INCOMPLETE'}
            </span>
          </div>
          <div style="font-size: 0.78rem; color: #38bdf8; margin-bottom: 4px;">
            ★ ${role.keyMetric}
          </div>
          <div style="font-size: 0.76rem; color: #94a3b8;">
            Villain: <span style="color: ${isVillainKO ? '#4ade80' : '#f43f5e'}; font-weight: 700;">
              ${villainLabel}
            </span>
          </div>
        </div>
      `;
    }).join('');

    this.questContainer.querySelectorAll('.quest-item').forEach((item) => {
      item.addEventListener('click', (e) => {
        const roleId = (e.currentTarget as HTMLElement).getAttribute('data-role-id');
        const lm = WORLD_LANDMARKS.find((l) => l.referenceId === roleId);
        if (lm) {
          this.teleportToLandmark(lm);
          this.switchSidebarTab('stage');
          this.toggleMobileDrawer(false);
        }
      });
    });
  }

  private populateSidebarProjects() {
    if (!this.sideProjectsList) return;

    this.sideProjectsList.innerHTML = SIGNATURE_PROJECTS.map(
      (p) => `
      <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(56, 189, 248, 0.25); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
        <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 2px;">
          <strong style="color: #fff; font-size: 0.95rem;">${p.title}</strong>
        </div>
        <div style="font-size: 0.74rem; color: ${p.color}; margin-bottom: 6px;">${p.category} • ${p.era}</div>
        <div style="font-size: 0.8rem; color: #38bdf8; font-weight: 600; margin-bottom: 6px;">★ Impact: ${p.metric}</div>
        <div style="font-size: 0.78rem; color: #cbd5e1; margin-bottom: 8px;">${p.solution}</div>
        <div style="display: flex; flex-wrap: wrap; gap: 4px;">
          ${p.technologies.map((t) => `<span class="tech-pill">${t}</span>`).join('')}
        </div>
      </div>
    `
    ).join('');
  }

  private populateExecutiveView() {
    // 1. Executive Summary on Top
    const bioEl = document.getElementById('exec-profile-summary');
    if (bioEl) {
      bioEl.textContent = CANDIDATE.summary;
    }

    // 2. Skills Next (Clean categorized text, no AI icons or gimmicks)
    const skillsGrid = document.getElementById('exec-skills-grid');
    if (skillsGrid) {
      skillsGrid.innerHTML = SKILL_CATEGORIES.map(
        (cat) => `
        <div class="doc-skill-row">
          <strong>${cat.name}:</strong> ${cat.skills.join(', ')}
        </div>
      `
      ).join('');
    }

    // 3. Professional Experience with Projects on Each Role
    const careerList = document.getElementById('exec-career-list');
    if (careerList) {
      // Map signature projects directly to their respective career roles
      const roleProjectsMap: Record<string, typeof SIGNATURE_PROJECTS> = {
        'ch8-now': SIGNATURE_PROJECTS.filter((p) => p.id === 'proj-agentic-apps' || p.id === 'proj-monthend-payments'),
        'ch7-data': SIGNATURE_PROJECTS.filter((p) => p.id === 'proj-bigquery-looker'),
        'ch6-manager': SIGNATURE_PROJECTS.filter((p) => p.id === 'proj-labor-etl'),
        'ch4-consortio': SIGNATURE_PROJECTS.filter((p) => p.id === 'proj-overpayment-recovery'),
        'ch3-rashays': SIGNATURE_PROJECTS.filter((p) => p.id === 'proj-rashays-award-engine'),
      };

      careerList.innerHTML = CAREER_ROLES.slice()
        .reverse()
        .map((r) => {
          const projects = roleProjectsMap[r.id] || [];
          return `
            <div class="doc-role-block">
              <div class="doc-role-header">
                <span class="doc-role-title">${r.role}</span>
                <span class="doc-role-dates">${r.periodText}</span>
              </div>
              <div class="doc-role-company">${r.company} — ${r.location}</div>
              <div class="doc-role-summary">${r.summary}</div>
              <ul class="doc-bullet-list">
                ${r.responsibilities.map((res) => `<li>${res}</li>`).join('')}
              </ul>
              ${projects.length > 0 ? `
                <div style="margin-top: 6px;">
                  ${projects.map((p) => `
                    <div class="doc-project-subitem">
                      <div class="doc-project-title">Key Initiative: ${p.title}</div>
                      <div class="doc-project-desc">${p.solution}</div>
                      <div class="doc-project-tech">Core Technologies: ${p.technologies.join(', ')}</div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
            </div>
          `;
        })
        .join('');
    }

    // 4. Education & Credentials (That's It)
    const eduList = document.getElementById('exec-education-list');
    if (eduList) {
      eduList.innerHTML = EDUCATION_ITEMS.map(
        (ed) => `
        <div class="doc-edu-item">
          <div class="doc-edu-header">
            <span class="doc-edu-title">${ed.title}</span>
            <span class="doc-edu-year">${ed.year}</span>
          </div>
          <div class="doc-edu-inst">${ed.institution}</div>
          <div class="doc-edu-details">${ed.details}</div>
        </div>
      `
      ).join('');
    }
  }

  private triggerAttack(input: 'punch' | 'kick') {
    if (this.attackState.isAttacking) return;

    let actualType: 'punch' | 'kick' | 'jumpKick' | 'jab' | 'cross' | 'uppercut' | 'roundhouse' | 'diveKick' = input;

    // 1. Aerial Dive Kick
    if (!this.player.isGrounded && !this.player.isClimbing) {
      if (input === 'kick') {
        actualType = 'diveKick';
        this.player.jumpVy = 460;
        this.player.vx = this.player.facingLeft ? -340 : 340;
        this.playArcadeKickSound();
        this.renderer.screenShake(10, 0.25);
      } else {
        actualType = 'jumpKick';
        this.playArcadeKickSound();
      }
    } else if (input === 'punch') {
      // 2. Punch Combo Progression: Jab (1) -> Cross (2) -> Rising Dragon Uppercut (3)
      if (this.combo.timer > 0) {
        if (this.combo.chain === 1) {
          actualType = 'cross';
          this.combo.chain = 2;
        } else if (this.combo.chain === 2) {
          actualType = 'uppercut';
          this.combo.chain = 3;
          // Launch upward slightly on Rising Dragon Uppercut
          this.player.jumpVy = -260;
          this.player.isGrounded = false;
          this.renderer.screenShake(8, 0.2);
        } else {
          actualType = 'jab';
          this.combo.chain = 1;
        }
      } else {
        actualType = 'jab';
        this.combo.chain = 1;
      }
      this.combo.timer = this.combo.window;
      this.playArcadePunchSound();
    } else {
      // 3. Kick or Hybrid Finisher: Roundhouse Kick if in combo chain
      if (this.combo.timer > 0 && this.combo.chain >= 1) {
        actualType = 'roundhouse';
        this.combo.chain = 0;
        this.renderer.screenShake(7, 0.18);
      } else {
        actualType = 'kick';
      }
      this.combo.timer = this.combo.window;
      this.playArcadeKickSound();
    }

    const duration =
      actualType === 'jab' ? 0.18 :
      actualType === 'cross' ? 0.22 :
      actualType === 'uppercut' ? 0.32 :
      actualType === 'roundhouse' ? 0.28 :
      actualType === 'diveKick' ? 0.38 : 0.24;

    this.attackState = {
      isAttacking: true,
      attackType: actualType,
      duration,
      timer: 0,
      progress: 0,
    };

    const reach =
      actualType === 'jab' ? 44 :
      actualType === 'cross' ? 52 :
      actualType === 'uppercut' ? 58 :
      actualType === 'roundhouse' ? 68 :
      actualType === 'diveKick' ? 54 : 50;

    const damage =
      actualType === 'jab' ? 1 :
      actualType === 'cross' ? 2 :
      actualType === 'uppercut' ? 3 :
      actualType === 'roundhouse' ? 4 :
      actualType === 'diveKick' ? 4 : 2;

    this.checkAttackCollisions(actualType, reach, damage);
  }

  private checkAttackCollisions(
    actualType: 'punch' | 'kick' | 'jumpKick' | 'jab' | 'cross' | 'uppercut' | 'roundhouse' | 'diveKick',
    reach: number,
    damage: number
  ) {
    const attackBox = {
      x: this.player.x + (this.player.facingLeft ? -reach : 8),
      y: this.player.y - 36 + this.player.jumpY,
      w: reach,
      h: 44,
    };

    // 1. Check hits against Villains
    for (const v of this.villains) {
      if (v.state === 'ko') continue;

      const depthDiff = Math.abs(this.player.y - v.y);
      if (depthDiff > 42) continue;

      const isHitX =
        attackBox.x < v.x + v.w && attackBox.x + attackBox.w > v.x;

      if (isHitX) {
        v.hp -= damage;
        v.state = 'hit';
        v.hitTimer = 0.28;

        // Increment Combo Counter
        this.combo.hitCount++;
        this.combo.totalHits++;
        this.combo.resetTimer = 2.4;

        // Score Multiplier
        const mult = Math.min(5, 1 + Math.floor(this.combo.hitCount / 3));
        const basePts = v.type === 'boss' ? 5000 : 2000;
        this.score += basePts * mult;

        const hitX = v.x;
        const hitY = v.y - 30;

        let sparkLabel = 'POW!';
        if (actualType === 'uppercut') sparkLabel = 'RISING DRAGON!';
        else if (actualType === 'roundhouse') sparkLabel = 'ROUNDHOUSE!';
        else if (actualType === 'diveKick') sparkLabel = 'DIVE SLAM!';
        else if (actualType === 'cross') sparkLabel = 'CROSS!';
        else if (actualType === 'kick') sparkLabel = 'BAM!';

        if (v.hp <= 0) {
          v.state = 'ko';
          v.koTimer = 0;
          this.defeatedVillainIds.add(v.id);
          this.score += v.type === 'boss' ? 150000 : 40000;
          this.totalKOs++;
          this.playKOSound();
          this.renderer.screenShake(v.type === 'boss' ? 16 : 8, 0.3);
          this.renderer.spawnHitSpark(hitX, hitY, 'KO!');

          // Complete milestone in Quest Log
          if (v.stageRefId === 'ch3-rashays') {
            const rashaysVillains = this.villains.filter((rv) => rv.stageRefId === 'ch3-rashays');
            if (rashaysVillains.every((rv) => rv.hp <= 0)) {
              this.completedStages.add('ch3-rashays');
            }
          } else {
            this.completedStages.add(v.stageRefId);
          }
          this.renderQuestChecklist();

          // Sync active sidebar dossier
          const role = CAREER_ROLES.find((r) => r.id === v.stageRefId);
          if (role) {
            this.updateSidebarDossier(role);
          }

          if (v.id === 'v-8' || (v.type === 'boss' && v.stageRefId === 'ch8-now')) {
            this.triggerVictory();
          }
        } else {
          this.playArcadePunchSound();
          this.renderer.screenShake(actualType === 'uppercut' || actualType === 'diveKick' ? 8 : 4, 0.15);
          this.renderer.spawnHitSpark(hitX, hitY, sparkLabel);
        }
        break;
      }
    }

    // 2. Check hits against Smashable Props
    for (const prop of this.smashables) {
      if (prop.isDestroyed) continue;

      const depthDiff = Math.abs(this.player.y - prop.y);
      if (depthDiff > 45) continue;

      const isOverlapX =
        attackBox.x < prop.x + prop.w && attackBox.x + attackBox.w > prop.x;

      if (isOverlapX) {
        prop.hp -= damage;
        const hitX = prop.x + prop.w / 2;
        const hitY = prop.y + prop.h / 2;

        this.combo.hitCount++;
        this.combo.resetTimer = 2.4;

        if (prop.hp <= 0) {
          prop.isDestroyed = true;
          this.score += 15000;
          this.playSmashExplosionSound();
          this.renderer.screenShake(8, 0.2);
          this.renderer.spawnHitSpark(hitX, hitY, actualType === 'diveKick' ? 'CRUSH!' : 'SMASH!');

          // Drop coffee or data disc
          const dropType: 'coffee' | 'disc' = Math.random() > 0.4 ? 'coffee' : 'disc';
          this.droppedItems.push({
            id: `item-${Date.now()}-${Math.random()}`,
            type: dropType,
            x: prop.x + prop.w / 2,
            y: prop.y + prop.h / 2,
            bobTimer: 0,
            value: dropType === 'coffee' ? 3 : 50000,
          });

          if (prop.landmarkId) {
            const linkedLm = WORLD_LANDMARKS.find((l) => l.id === prop.landmarkId);
            if (linkedLm && linkedLm.type === 'career') {
              const role = CAREER_ROLES.find((r) => r.id === linkedLm.referenceId);
              if (role) {
                this.updateSidebarDossier(role);
                this.completedStages.add(role.id);
                this.renderQuestChecklist();
              }
            }
          }
        } else {
          this.playArcadePunchSound();
          this.renderer.spawnHitSpark(hitX, hitY, 'HIT!');
        }
        break;
      }
    }
  }

  private bindInputs() {
    window.addEventListener('keydown', (e) => {
      // 1. If in desk mini game, route inputs directly
      if (this.gameState === 'desk_mini_game') {
        if (e.key === 'Escape') {
          this.exitDeskMiniGame(this.deskMiniGame.totalScoreEarned, this.deskMiniGame.isCompleted);
          return;
        }
        if (this.deskMiniGame.handleKey(e.key)) {
          e.preventDefault();
        }
        return;
      }

      // 2. If in RASHAYS 2.5D Dollhouse cutaway space, route inputs & movement
      if (this.gameState === 'rashays_space') {
        if (e.key === 'Escape') {
          if (this.rashaysDollhouse && this.rashaysDollhouse.activeModal !== 'none') {
            this.rashaysDollhouse.activeModal = 'none';
          } else {
            this.exitRashaysSpace(this.rashaysDollhouse?.totalScoreEarned || 0, this.rashaysDollhouse?.isFinished || false);
          }
          return;
        }
        if (this.rashaysDollhouse?.handleKeyDown(e.key)) {
          e.preventDefault();
          return;
        }
        if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') {
          this.rashaysDollhouse?.interact();
          return;
        }
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = true;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = true;
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') this.keys.up = true;
        if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') this.keys.down = true;
        return;
      }

      // 3. Doorway interaction check: if near Cerno or RASHAYS and pressing E or Enter
      if (this.nearbyLandmark?.id === 'mark-cerno') {
        if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') {
          this.enterDeskMiniGame();
          return;
        }
      } else if (this.nearbyLandmark?.id === 'mark-rashays') {
        if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') {
          this.enterRashaysSpace();
          return;
        }
      }

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.keys.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.keys.right = true;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        this.keys.up = true;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        this.keys.down = true;
      } else if (e.key === ' ') {
        this.keys.jump = true;
        if (this.gameState === 'continue') {
          this.revivePlayer();
          return;
        }
        if (this.gameState === 'victory') {
          this.gameState = 'playing';
          return;
        }
        if (this.player.isGrounded) {
          this.player.jumpVy = this.player.jumpSpeed;
          this.player.isGrounded = false;
          this.playTone(360, 'square', 0.1);
        }
      } else if (e.key === 'j' || e.key === 'J') {
        this.keys.punch = true;
        if (this.gameState === 'continue') {
          this.revivePlayer();
          return;
        }
        this.triggerAttack('punch');
      } else if (e.key === 'k' || e.key === 'K') {
        this.keys.kick = true;
        if (this.gameState === 'continue') {
          this.revivePlayer();
          return;
        }
        this.triggerAttack('kick');
      } else if (e.key === 'l' || e.key === 'L') {
        this.keys.special = true;
        this.triggerSpecialAttack();
      } else if (e.key === 'm' || e.key === 'M') {
        const isMuted = this.audio.toggleMute();
        const musicBtn = document.getElementById('music-toggle-btn');
        if (musicBtn) {
          musicBtn.innerHTML = isMuted ? '🔇 BGM: OFF' : '🎵 BGM: ON';
          musicBtn.classList.toggle('muted', isMuted);
        }
      } else if (e.key === 'Escape') {
        this.executiveModal?.classList.remove('open');
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.keys.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.keys.right = false;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        this.keys.up = false;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        this.keys.down = false;
      } else if (e.key === ' ') {
        this.keys.jump = false;
      } else if (e.key === 'j' || e.key === 'J') {
        this.keys.punch = false;
      } else if (e.key === 'k' || e.key === 'K') {
        this.keys.kick = false;
      } else if (e.key === 'l' || e.key === 'L') {
        this.keys.special = false;
      }
    });

    // Touch Virtual Controls
    const touchLeft = document.getElementById('touch-left');
    const touchRight = document.getElementById('touch-right');
    const touchUp = document.getElementById('touch-up');
    const touchDown = document.getElementById('touch-down');
    const touchPunch = document.getElementById('touch-punch');
    const touchKick = document.getElementById('touch-kick');
    const touchJump = document.getElementById('touch-jump');
    const touchSpecial = document.getElementById('touch-special');

    touchLeft?.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.keys.left = true;
    });
    touchLeft?.addEventListener('touchend', () => {
      this.keys.left = false;
    });

    touchRight?.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.keys.right = true;
    });
    touchRight?.addEventListener('touchend', () => {
      this.keys.right = false;
    });

    touchUp?.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (this.gameState === 'playing') {
        if (this.nearbyLandmark?.id === 'mark-cerno') {
          this.enterDeskMiniGame();
          return;
        } else if (this.nearbyLandmark?.id === 'mark-rashays') {
          this.enterRashaysSpace();
          return;
        }
      }
      this.keys.up = true;
    });
    touchUp?.addEventListener('touchend', () => {
      this.keys.up = false;
    });

    touchDown?.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.keys.down = true;
    });
    touchDown?.addEventListener('touchend', () => {
      this.keys.down = false;
    });

    touchPunch?.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.keys.punch = true;
      if (this.gameState === 'desk_mini_game') {
        this.deskMiniGame.triggerAction('approve');
        return;
      }
      if (this.gameState === 'rashays_space') {
        this.rashaysDollhouse?.interact();
        return;
      }
      if (this.gameState === 'continue') {
        this.revivePlayer();
        return;
      }
      this.triggerAttack('punch');
    });
    touchPunch?.addEventListener('touchend', () => {
      this.keys.punch = false;
    });

    touchKick?.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.keys.kick = true;
      if (this.gameState === 'desk_mini_game') {
        this.deskMiniGame.triggerAction('flag');
        return;
      }
      if (this.gameState === 'rashays_space') {
        this.rashaysDollhouse?.interact();
        return;
      }
      if (this.gameState === 'continue') {
        this.revivePlayer();
        return;
      }
      this.triggerAttack('kick');
    });
    touchKick?.addEventListener('touchend', () => {
      this.keys.kick = false;
    });

    touchSpecial?.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.keys.special = true;
      if (this.gameState === 'desk_mini_game') {
        this.deskMiniGame.triggerAction('post');
        return;
      }
      if (this.gameState === 'rashays_space') {
        this.rashaysDollhouse?.interact();
        return;
      }
      if (this.gameState === 'continue') {
        this.revivePlayer();
        return;
      }
      this.triggerSpecialAttack();
    });
    touchSpecial?.addEventListener('touchend', () => {
      this.keys.special = false;
    });

    touchJump?.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.keys.jump = true;
      if (this.gameState === 'desk_mini_game') {
        if (this.deskMiniGame.isCompleted) {
          this.exitDeskMiniGame(this.deskMiniGame.totalScoreEarned, this.deskMiniGame.isCompleted);
        } else {
          this.deskMiniGame.triggerAction('post');
        }
        return;
      }
      if (this.gameState === 'rashays_space') {
        this.rashaysDollhouse?.interact();
        return;
      }
      if (this.gameState === 'continue') {
        this.revivePlayer();
        return;
      }
      if (this.player.isGrounded) {
        this.player.jumpVy = this.player.jumpSpeed;
        this.player.isGrounded = false;
        this.playTone(360, 'square', 0.1);
      }
    });
    touchJump?.addEventListener('touchend', () => {
      this.keys.jump = false;
    });

    // Canvas click to revive or return from victory
    this.renderer.canvas.addEventListener('click', () => {
      if (this.gameState === 'continue') {
        this.revivePlayer();
      } else if (this.gameState === 'victory') {
        this.gameState = 'playing';
      }
    });
  }

  private update(dt: number) {
    if (this.gameState === 'desk_mini_game') {
      this.deskMiniGame.update(dt);
      return;
    }

    if (this.gameState === 'rashays_space') {
      this.rashaysDollhouse?.update(dt, {
        left: this.keys.left,
        right: this.keys.right,
        up: this.keys.up,
        down: this.keys.down,
        interact: this.keys.punch || this.keys.special,
      });
      return;
    }

    if (this.gameState === 'continue') {
      this.continueTimer -= dt;
      if (this.continueTimer <= 0) {
        this.revivePlayer();
      }
      return;
    }

    // Player Hurt & Invincibility Timers
    if (this.player.hurtTimer > 0) {
      this.player.hurtTimer -= dt;
      if (this.player.hurtTimer <= 0) this.player.isHurt = false;
    }
    if (this.player.invincibleTimer > 0) {
      this.player.invincibleTimer -= dt;
    }

    // Combo Timer Decay
    if (this.combo.timer > 0) {
      this.combo.timer -= dt;
      if (this.combo.timer <= 0) {
        this.combo.chain = 0;
      }
    }
    if (this.combo.resetTimer > 0) {
      this.combo.resetTimer -= dt;
      if (this.combo.resetTimer <= 0) {
        this.combo.hitCount = 0;
      }
    }

    // Special Move Cooldown & Progress
    if (this.specialCooldown > 0) {
      this.specialCooldown -= dt;
    }
    if (this.specialState.active) {
      this.specialState.timer += dt;
      this.specialState.progress = Math.min(1, this.specialState.timer / this.specialState.duration);
      if (this.specialState.timer >= this.specialState.duration) {
        this.specialState.active = false;
      }
    }

    // Update Dropped Items (Coffee Mugs & Data Discs)
    for (let i = this.droppedItems.length - 1; i >= 0; i--) {
      const item = this.droppedItems[i];
      item.bobTimer += dt;

      // Check pickup by Vivek
      const dx = Math.abs(this.player.x - item.x);
      const dy = Math.abs(this.player.y - item.y);
      if (dx < 32 && dy < 32) {
        if (item.type === 'coffee') {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + item.value);
          this.playHealSound();
          this.renderer.spawnHitSpark(item.x, item.y - 20, '+3 HP!');
        } else {
          this.score += item.value;
          this.playTone(660, 'sine', 0.12, 0.15);
          this.renderer.spawnHitSpark(item.x, item.y - 20, '+50K!');
        }
        this.droppedItems.splice(i, 1);
      }
    }

    // 1. Update Attack State
    if (this.attackState.isAttacking) {
      this.attackState.timer += dt;
      this.attackState.progress = Math.min(1, this.attackState.timer / this.attackState.duration);
      if (this.attackState.timer >= this.attackState.duration) {
        this.attackState.isAttacking = false;
      }
    }

    // 2. Authentic Double Dragon 2.5D Street Movement & Jump Physics
    // Horizontal Movement (Left / Right along the street)
    if (this.keys.left && !this.keys.right) {
      this.player.vx = -this.player.moveSpeedX;
      this.player.facingLeft = true;
    } else if (this.keys.right && !this.keys.left) {
      this.player.vx = this.player.moveSpeedX;
      this.player.facingLeft = false;
    } else {
      this.player.vx *= 0.68;
      if (Math.abs(this.player.vx) < 5) this.player.vx = 0;
    }

    // 2.5D Depth Movement (Up into background towards curb / Down into foreground)
    if (this.keys.up && !this.keys.down) {
      this.player.vy = -this.player.moveSpeedY;
    } else if (this.keys.down && !this.keys.up) {
      this.player.vy = this.player.moveSpeedY;
    } else {
      this.player.vy *= 0.68;
      if (Math.abs(this.player.vy) < 5) this.player.vy = 0;
    }

    // Apply movement
    this.player.x += this.player.vx * dt;
    this.player.y += this.player.vy * dt;

    // Boundaries: Clamp horizontally to worldWidth
    this.player.x = Math.max(30, Math.min(this.player.x, this.worldWidth - 50));

    // 2.5D Street Depth Clamping:
    // minStreetY: curb/sidewalk in front of storefronts (Y = 310)
    // maxStreetY: bottom foreground edge of the asphalt street (dynamic viewport or 680)
    const minStreetY = 310;
    const maxStreetY = Math.max(540, this.renderer.height - 35);
    this.player.y = Math.max(minStreetY, Math.min(this.player.y, maxStreetY));

    // Jump Altitude Physics (operating on player.jumpY <= 0)
    if (!this.player.isGrounded || this.player.jumpY < 0) {
      this.player.jumpVy += this.player.gravity * dt;
      this.player.jumpY += this.player.jumpVy * dt;

      if (this.player.jumpY >= 0) {
        this.player.jumpY = 0;
        this.player.jumpVy = 0;
        this.player.isGrounded = true;
      }
    }

    // 3. Smooth Camera Follow
    this.targetCameraX = Math.max(
      0,
      Math.min(
        this.player.x - this.renderer.width * 0.35,
        this.worldWidth - this.renderer.width
      )
    );
    this.cameraX += (this.targetCameraX - this.cameraX) * 0.1;

    // 4. Update Villains AI & Combat Attack against Player
    if (this.peaceGraceTimer > 0) {
      this.peaceGraceTimer -= dt;
    }

    for (const v of this.villains) {
      v.animTime += dt;

      if (v.state === 'ko') {
        v.koTimer += dt;
        continue;
      }

      if (v.state === 'hit') {
        v.hitTimer -= dt;
        if (v.hitTimer <= 0) {
          v.state = 'patrol';
          v.attackTimer = 0; // Reset attack timer after getting hit
        }
        continue;
      }

      // If peace grace timer is active, all villains simply patrol peacefully
      if (this.peaceGraceTimer > 0) {
        v.state = 'patrol';
        v.attackTimer = 0;
        v.x += Math.sin(v.animTime * 1.5) * 15 * dt;
        v.x = Math.max(30, Math.min(v.x, this.worldWidth - 50));
        v.y = Math.max(minStreetY, Math.min(v.y, maxStreetY));
        continue;
      }

      // Check distance to player
      const dx = this.player.x - v.x;
      const dy = this.player.y - v.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Only alert & advance if Vivek gets close (within 150px)
      if (dist < 150) {
        // Track and advance toward Vivek with deliberate brawler pacing
        v.state = 'advance';
        v.facingLeft = dx < 0;

        const speed = v.type === 'boss' ? 55 : 75;
        v.x += Math.sign(dx) * speed * dt;
        v.y += Math.sign(dy) * (speed * 0.4) * dt;

        // Attack only when in tight melee range AND on the same depth lane
        if (dist < 42 && Math.abs(dy) < 18) {
          v.attackTimer += dt;
          // Generous 2.0s windup delay before throwing a punch (gives player plenty of time to strike first!)
          if (v.attackTimer >= 2.0) {
            v.attackTimer = 0;
            v.state = 'attack';

            // Strike player!
            if (this.player.invincibleTimer <= 0 && this.gameState === 'playing') {
              const dmg = v.type === 'boss' ? 2 : 1;
              this.player.hp = Math.max(0, this.player.hp - dmg);
              this.player.isHurt = true;
              this.player.hurtTimer = 0.35;
              this.player.invincibleTimer = 1.2;
              this.player.vx = this.player.x > v.x ? 240 : -240;
              this.renderer.screenShake(v.type === 'boss' ? 14 : 7, 0.25);
              this.playHurtSound();
              this.renderer.spawnHitSpark(
                this.player.x,
                this.player.y - 25,
                v.type === 'boss' ? 'CRUSH!' : 'OUCH!'
              );

              if (this.player.hp <= 0) {
                this.gameState = 'continue';
                this.continueTimer = 9.9;
                this.playTone(130, 'sawtooth', 0.4, 0.3);
              }
            }

            setTimeout(() => {
              if (v.state === 'attack') {
                v.state = 'patrol';
                v.attackTimer = -1.2; // 1.2s post-attack cooldown before another attack
              }
            }, 350);
          }
        } else {
          // If not in close melee range, decay attack timer so they don't instant-punch upon arrival
          v.attackTimer = Math.max(0, v.attackTimer - dt * 0.5);
        }
      } else {
        v.state = 'patrol';
        v.attackTimer = 0;
        v.x += Math.sin(v.animTime * 1.5) * 15 * dt;
      }

      v.x = Math.max(30, Math.min(v.x, this.worldWidth - 50));
      v.y = Math.max(minStreetY, Math.min(v.y, maxStreetY));
    }

    // 5. Update VFX
    this.renderer.updateVFX(dt);

    // 6. Stage Timer
    this.timeTimer += dt;
    if (this.timeTimer >= 1.0) {
      this.timeTimer = 0;
      if (this.timeSeconds > 0) this.timeSeconds--;
    }

    // 7. Detect Nearest Landmark for live sidebar sync
    let detectedLandmark: WorldLandmark | null = null;
    for (const lm of WORLD_LANDMARKS) {
      const lmCenterX = lm.x + lm.w / 2;
      if (Math.abs(this.player.x - lmCenterX) < lm.w * 0.75) {
        detectedLandmark = lm;
        break;
      }
    }

    if (detectedLandmark && detectedLandmark.id !== this.nearbyLandmark?.id) {
      this.updateWarpBarActive(detectedLandmark.id);

      if (detectedLandmark.type === 'career') {
        const role = CAREER_ROLES.find((r) => r.id === detectedLandmark!.referenceId);
        if (role) {
          this.updateSidebarDossier(role);
          this.switchSidebarTab('stage');
          this.completedStages.add(role.id);
          this.renderQuestChecklist();
        }
      } else if (detectedLandmark.type === 'skills') {
        this.switchSidebarTab('skills');
      } else if (detectedLandmark.type === 'education') {
        this.switchSidebarTab('education');
      } else if (detectedLandmark.type === 'hobbies') {
        this.switchSidebarTab('hobbies');
      } else if (detectedLandmark.type === 'project') {
        this.switchSidebarTab('projects');
      }
    }

    this.nearbyLandmark = detectedLandmark;

    // 8. Dynamic Boss Battle Chiptune Intensity
    const bossEnemy = this.villains.find((v) => v.type === 'boss');
    const isBossEngaged = Boolean(
      bossEnemy &&
      bossEnemy.state !== 'ko' &&
      Math.abs(this.player.x - bossEnemy.x) < 460
    );
    this.audio.setBossMode(isBossEngaged);

    this.animTime += dt;
  }

  private render() {
    if (this.gameState === 'desk_mini_game') {
      this.renderer.ctx.save();
      this.deskMiniGame.render(
        this.renderer.ctx,
        this.renderer.width,
        this.renderer.height
      );
      this.renderer.ctx.restore();
      return;
    }

    if (this.gameState === 'rashays_space') {
      this.rashaysDollhouse?.render();
      return;
    }

    this.renderer.ctx.save();

    // 0. Camera Screen Shake
    this.renderer.applyScreenShake();

    // 1. Gritty Action City Street Background
    this.renderer.renderDoubleDragonStreet(this.cameraX, this.worldWidth);

    // 2. Multi-tier Jumpable Platforms (Containers, Catwalks, Rooftops)
    this.renderer.renderPlatforms(this.platforms, this.cameraX);

    // 3. Interactive Climbable Ladders
    this.renderer.renderLadders(this.ladders, this.cameraX, this.player.x, this.player.y);

    // 4. High-Visibility Stage Billboards & Landmarks
    this.renderer.renderLandmarks(
      WORLD_LANDMARKS,
      this.cameraX,
      this.player.x,
      this.player.y
    );

    // 5. Entities (Props + Villains + Player + Dropped Items)
    interface DepthEntity {
      type: 'prop' | 'villain' | 'player' | 'item';
      y: number;
      propItem?: SmashableProp;
      villainItem?: VillainEnemy;
      droppedItem?: DroppedItem;
    }

    const renderList: DepthEntity[] = [];

    renderList.push({ type: 'player', y: this.player.y });

    for (const prop of this.smashables) {
      if (!prop.isDestroyed) {
        renderList.push({ type: 'prop', y: prop.y + prop.h, propItem: prop });
      }
    }

    for (const v of this.villains) {
      renderList.push({ type: 'villain', y: v.y, villainItem: v });
    }

    for (const item of this.droppedItems) {
      renderList.push({ type: 'item', y: item.y, droppedItem: item });
    }

    // Sort ascending by Y depth
    renderList.sort((a, b) => a.y - b.y);

    for (const entry of renderList) {
      if (entry.type === 'prop' && entry.propItem) {
        this.renderer.renderSmashables([entry.propItem], this.cameraX);
      } else if (entry.type === 'villain' && entry.villainItem) {
        this.renderer.renderVillain(entry.villainItem, this.cameraX);
      } else if (entry.type === 'item' && entry.droppedItem) {
        this.renderer.renderDroppedItems([entry.droppedItem], this.cameraX);
      } else if (entry.type === 'player') {
        this.renderer.renderPlayerBrawler(
          this.player.x,
          this.player.y,
          this.player.jumpY,
          this.player.vx,
          this.player.vy,
          this.player.facingLeft,
          this.player.isGrounded,
          this.animTime,
          this.cameraX,
          this.attackState,
          this.player.isHurt,
          this.player.invincibleTimer,
          this.player.isClimbing
        );
      }
    }

    // 6. Special Move VFX (Whirlwind, Lightning, Hyper Beam)
    if (this.specialState.active) {
      this.renderer.renderSpecialMoveEffect(
        this.specialState.type,
        this.player.x,
        this.player.y,
        this.player.facingLeft,
        this.specialState.progress,
        this.cameraX
      );
    }

    // 7. Hit VFX ('POW!', 'BAM!', 'KO!')
    this.renderer.renderVFX(this.cameraX);

    // 8. Dynamic Comic Multi-Hit Combo Counter HUD
    this.renderer.renderComboHUD(this.combo.hitCount, this.animTime);

    // 9. Flashing Arcade "GO! ➔" Progression Arrow
    const boss = this.villains.find((v) => v.type === 'boss');
    const nearbyUndefeatedVillain = this.villains.find(
      (v) => Math.abs(v.x - this.player.x) < 420 && v.state !== 'ko'
    );
    if (!nearbyUndefeatedVillain && boss && boss.state !== 'ko') {
      this.renderer.renderArcadeGoArrow(this.animTime);
    }

    // 10. Classic Arcade HUD
    let currentStage = 'STAGE 8: AGENTIC AI CORE';
    if (this.nearbyLandmark) {
      currentStage = this.nearbyLandmark.title;
    }

    const specialReady = this.specialCooldown <= 0 && !this.specialState.active;
    let specialName = 'VBA SPIN';
    if (this.player.x > 2000 || this.completedStages.has('ch8-now')) {
      specialName = 'AGENTIC BEAM';
    } else if (this.player.x > 1400 || this.completedStages.has('ch6-manager')) {
      specialName = 'BQ LIGHTNING';
    }

    this.renderer.renderDoubleDragonHUD(
      this.score,
      currentStage,
      this.timeSeconds,
      this.player.hp,
      this.player.maxHp,
      specialReady,
      specialName,
      boss
    );

    // 11. Authentic Arcade Overlays (Continue & Victory)
    if (this.gameState === 'continue') {
      this.renderer.renderContinueOverlay(this.continueTimer);
    } else if (this.gameState === 'victory') {
      this.renderer.renderVictoryScreen(
        this.score,
        this.timeSeconds,
        this.totalKOs,
        this.animTime
      );
    }

    this.renderer.ctx.restore();
  }

  private startLoop() {
    const loop = (now: number) => {
      const dt = Math.min((now - this.lastTime) / 1000, 0.1);
      this.lastTime = now;

      this.update(dt);
      this.render();

      requestAnimationFrame(loop);
    };

    requestAnimationFrame(loop);
  }
}

function initGame() {
  const canvas = document.getElementById('worldCanvas') as HTMLCanvasElement;
  if (!canvas) throw new Error('worldCanvas element not found');
  (window as any).__automationQuest = new AutomationCareerQuest(canvas);
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', initGame);
} else {
  initGame();
}
