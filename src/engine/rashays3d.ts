/**
 * rashays3d.ts
 *
 * Immersive 3D Workplace World for RASHAYS Dining & Franchise HQ (2015-18).
 * Powered by Three.js WebGL.
 *
 * Features:
 * - Organic stylized 3D Humanoid Characters (smooth curves, anatomical proportions,
 *   expressive 3D facial features, blinking eyes, natural hair, clothes, and accessories)
 * - Articulated 3D Double Dragon Hero (Vivek) with spiky hair, iconic red headband with
 *   fluttering ribbon tails, royal blue vest, and third-person follow camera.
 * - Active Workplace Behaviors & Real-Time Life:
 *   - Head tracking: Staff NPCs look directly at Vivek when he walks near them.
 *   - Chef Marco: Actively stirs the simmering kitchen stock pot with a wooden ladle.
 *   - Receptionist Chloe: Types at front desk and waves warmly when Vivek approaches.
 *   - Franchise Ops Sarah & Dave: Reviewing metrics at dual glowing LCD monitors.
 *   - Seated Dining Patrons: Restaurant guests enjoying meals with plates & wine glasses.
 *   - Environmental FX: Rising steam particles from stove pots & espresso bar,
 *     flickering stove gas flame, spinning ceiling fans, and glowing terminal scanlines.
 * - Interactive Stations:
 *   - Vivek's Payroll Automation Desk (+1,000 pts)
 *   - Chef Marco's Tasting Bench (Heal HP + 500 pts)
 *   - Espresso Bar Machine (Speed Boost + 300 pts)
 *   - Glass Exit Doors (Return to 2D Street)
 */

import * as THREE from 'three';
import { RetroChiptuneAudio } from './audio';

export interface NPC3D {
  id: string;
  name: string;
  role: string;
  avatar: string;
  color: string;
  x: number;
  z: number;
  group: THREE.Group;
  headGroup?: THREE.Group;
  rightArm?: THREE.Group;
  leftArm?: THREE.Group;
  eyelids?: THREE.Mesh[];
  baseRotY: number;
  dialogueIndex: number;
  dialogues: string[];
}

export interface Station3D {
  id: string;
  title: string;
  actionText: string;
  x: number;
  z: number;
  radius: number;
  color: string;
  used: boolean;
  mesh: THREE.Group;
}

export interface Patron3D {
  group: THREE.Group;
  headGroup: THREE.Group;
  baseRotY: number;
}

export class RashaysWorld3D {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  public container: HTMLElement;
  public canvas: HTMLCanvasElement;
  public uiOverlay: HTMLElement | null = null;

  // Audio system
  private audio?: RetroChiptuneAudio;

  // Gameplay state
  public isCompleted = false;
  public totalScoreEarned = 0;
  public onExit?: (earnedScore: number, isFinished: boolean) => void;
  public onHealPlayer?: () => void;

  // Active interaction
  public nearbyNPC: NPC3D | null = null;
  public nearbyStation: Station3D | null = null;
  public activeDialogue: { npc: NPC3D; text: string } | null = null;
  public statusMessage: string | null = null;
  private statusTimer = 0;

  // 3D Player Meshes & Animation Nodes
  public playerGroup: THREE.Group;
  public headMesh!: THREE.Mesh;
  public headbandMesh!: THREE.Mesh;
  public headbandTails!: THREE.Group;
  public torsoMesh!: THREE.Mesh;
  public leftArm!: THREE.Group;
  public rightArm!: THREE.Group;
  public leftLeg!: THREE.Group;
  public rightLeg!: THREE.Group;
  private playerEyelids: THREE.Mesh[] = [];

  public player = {
    x: 0,
    y: 0,
    z: 14, // Starts near front entrance
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 10.5,
    rotationY: 0, // Faces North into the dining room
    isGrounded: true,
    animTime: 0,
  };

  // World boundaries (Interior walls)
  public readonly bounds = {
    minX: -24,
    maxX: 24,
    minZ: -20,
    maxZ: 17,
  };

  // Entities & Workplace Life
  public npcs: NPC3D[] = [];
  public stations: Station3D[] = [];
  public patrons: Patron3D[] = [];
  private ceilingFans: THREE.Group[] = [];
  private kitchenSteamParticles: THREE.Points | null = null;
  private espressoSteamParticles: THREE.Points | null = null;
  private stoveFlameLight: THREE.PointLight | null = null;
  private chefLadle: THREE.Mesh | null = null;

  // Blinking system
  private blinkTimer = 0;
  private isBlinking = false;

  // Third-person camera settings
  private cameraOffset = new THREE.Vector3(0, 3.8, 5.8);
  private cameraLookTarget = new THREE.Vector3();

  constructor(container: HTMLElement, audio?: RetroChiptuneAudio) {
    this.container = container;
    this.audio = audio;

    // 1. Scene & Warm Ambient Hospitality Atmosphere
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0e17);
    this.scene.fog = new THREE.FogExp2(0x0a0e17, 0.011);

    // 2. Camera
    const aspect = container.clientWidth / container.clientHeight || 16 / 9;
    this.camera = new THREE.PerspectiveCamera(54, aspect, 0.1, 500);
    this.camera.position.set(0, 3.8, 18.2);
    this.camera.lookAt(0, 1.8, 8.0);

    // 3. WebGL Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
    this.renderer.setPixelRatio(Math.min(dpr, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.canvas = this.renderer.domElement;
    this.canvas.id = 'rashays-3d-canvas';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.display = 'block';
    container.appendChild(this.canvas);

    // 4. Create UI Overlay for Prompts and Dialogues
    if (typeof document !== 'undefined') {
      this.uiOverlay = document.createElement('div');
      this.uiOverlay.id = 'rashays-3d-ui-overlay';
      this.uiOverlay.style.position = 'absolute';
      this.uiOverlay.style.top = '0';
      this.uiOverlay.style.left = '0';
      this.uiOverlay.style.width = '100%';
      this.uiOverlay.style.height = '100%';
      this.uiOverlay.style.pointerEvents = 'none';
      this.uiOverlay.style.zIndex = '10';
      this.uiOverlay.style.fontFamily = "'Press Start 2P', monospace, sans-serif";
      container.appendChild(this.uiOverlay);
    }

    // 5. Build Environment, Lighting, Hero, Workplace Life & FX
    this.setupLighting();
    this.setupArchitecture();
    this.playerGroup = this.createHeroMesh();
    this.scene.add(this.playerGroup);
    this.setupNPCs();
    this.setupPatrons();
    this.setupStations();
    this.setupCeilingFans();
    this.setupSteamFX();

    // 6. Resize listener
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', () => this.handleResize());
    }

    this.renderUI();
  }

  // -------------------------------------------------------------
  // LIGHTING & AMBIENCE
  // -------------------------------------------------------------
  private setupLighting() {
    // Warm ambient light simulating cozy restaurant downlights
    const amb = new THREE.AmbientLight(0xfff6ea, 0.95);
    this.scene.add(amb);

    // Key directional light for soft shadows
    const dir = new THREE.DirectionalLight(0xffeedd, 1.4);
    dir.position.set(16, 26, 20);
    dir.castShadow = true;
    dir.shadow.mapSize.width = 1024;
    dir.shadow.mapSize.height = 1024;
    dir.shadow.camera.near = 0.5;
    dir.shadow.camera.far = 70;
    dir.shadow.camera.left = -28;
    dir.shadow.camera.right = 28;
    dir.shadow.camera.top = 28;
    dir.shadow.camera.bottom = -28;
    this.scene.add(dir);

    // Commercial Kitchen Warm Gas Flame Light (dynamic flickering)
    this.stoveFlameLight = new THREE.PointLight(0xff6600, 2.5, 14, 1.3);
    this.stoveFlameLight.position.set(-17, 1.2, -20);
    this.scene.add(this.stoveFlameLight);

    // Kitchen Prep Ceiling Light
    const kitchenCeilingLight = new THREE.PointLight(0xffedd5, 1.8, 18, 1.1);
    kitchenCeilingLight.position.set(-14, 6, -12);
    this.scene.add(kitchenCeilingLight);

    // Reception Neon Cyan Point Light
    const receptionLight = new THREE.PointLight(0x00f0ff, 2.2, 16, 1.2);
    receptionLight.position.set(0, 5, 8);
    this.scene.add(receptionLight);

    // Office Warm Daylight Point Light
    const officeLight = new THREE.PointLight(0x60a5fa, 2.0, 16, 1.2);
    officeLight.position.set(15, 5, -11);
    this.scene.add(officeLight);

    // Dining Area Table Ambient Glow
    const diningGlow = new THREE.PointLight(0xfbbf24, 1.5, 16, 1.2);
    diningGlow.position.set(0, 4.5, -1);
    this.scene.add(diningGlow);
  }

  // -------------------------------------------------------------
  // ARCHITECTURE & FURNITURE
  // -------------------------------------------------------------
  private setupArchitecture() {
    // 1. Flooring (Polished wood restaurant floor)
    const floorGeo = new THREE.PlaneGeometry(54, 44);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x241a12,
      roughness: 0.4,
      metalness: 0.12,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Decorative restaurant red carpet runner
    const runnerGeo = new THREE.PlaneGeometry(8, 38);
    const runnerMat = new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      roughness: 0.85,
    });
    const runner = new THREE.Mesh(runnerGeo, runnerMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, 0.015, -2);
    runner.receiveShadow = true;
    this.scene.add(runner);

    // 2. Perimeter Walls
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x161c28, roughness: 0.8 });
    const wallH = 7.5;

    // North Wall
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(54, wallH, 1), wallMat);
    northWall.position.set(0, wallH / 2, -22);
    this.scene.add(northWall);

    // South Wall with Glass Entrance Doors
    const southLeft = new THREE.Mesh(new THREE.BoxGeometry(22, wallH, 1), wallMat);
    southLeft.position.set(-16, wallH / 2, 20);
    southLeft.castShadow = true;
    this.scene.add(southLeft);

    const southRight = new THREE.Mesh(new THREE.BoxGeometry(22, wallH, 1), wallMat);
    southRight.position.set(16, wallH / 2, 20);
    southRight.castShadow = true;
    this.scene.add(southRight);

    // Double Glass Entrance Doors
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      roughness: 0.1,
      metalness: 0.85,
    });
    const glassDoor = new THREE.Mesh(new THREE.BoxGeometry(8, wallH - 1, 0.4), glassMat);
    glassDoor.position.set(0, (wallH - 1) / 2, 20);
    this.scene.add(glassDoor);

    // Exit floor marker mat
    const exitMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.6 });
    const exitMarker = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), exitMat);
    exitMarker.rotation.x = -Math.PI / 2;
    exitMarker.position.set(0, 0.02, 17);
    this.scene.add(exitMarker);

    // West & East Walls
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(1, wallH, 44), wallMat);
    westWall.position.set(-27, wallH / 2, -1);
    this.scene.add(westWall);

    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(1, wallH, 44), wallMat);
    eastWall.position.set(27, wallH / 2, -1);
    this.scene.add(eastWall);

    // 3. Zone Partition Walls
    const kitchenDivider = new THREE.Mesh(new THREE.BoxGeometry(0.8, wallH, 16), wallMat);
    kitchenDivider.position.set(-8, wallH / 2, -14);
    kitchenDivider.castShadow = true;
    this.scene.add(kitchenDivider);

    const officeDivider = new THREE.Mesh(new THREE.BoxGeometry(0.8, wallH, 16), wallMat);
    officeDivider.position.set(8, wallH / 2, -14);
    officeDivider.castShadow = true;
    this.scene.add(officeDivider);

    // 4. Glowing 3D Neon "RASHAYS DINING & HQ" Sign
    const signGroup = new THREE.Group();
    signGroup.position.set(0, 5.8, -21.4);

    const signBack = new THREE.Mesh(
      new THREE.BoxGeometry(15, 2.2, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x090d16 })
    );
    signGroup.add(signBack);

    const neonTextMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const neonPlate = new THREE.Mesh(new THREE.BoxGeometry(14.2, 1.6, 0.45), neonTextMat);
    signGroup.add(neonPlate);
    this.scene.add(signGroup);

    // 5. Furniture & Props
    this.setupFurniture();
  }

  private setupFurniture() {
    // Reception Counter Desk (Z = 9.6, X = -3 to 3)
    const deskMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    const recDesk = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.25, 1.2), deskMat);
    recDesk.position.set(0, 0.625, 9.6);
    recDesk.castShadow = true;
    recDesk.receiveShadow = true;
    this.scene.add(recDesk);

    // Reception desktop monitor & keyboard
    const monMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const recMon = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.08), monMat);
    recMon.position.set(0, 1.55, 9.4);
    this.scene.add(recMon);

    const kbMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const recKb = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 0.3), kbMat);
    recKb.position.set(0, 1.28, 8.9);
    this.scene.add(recKb);

    // Dining Tables with Chairs & Table Settings
    const tableMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.55 });
    const chairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

    const diningTablePositions = [
      { x: -5, z: 2 },
      { x: 5, z: 2 },
      { x: -5, z: -4 },
      { x: 5, z: -4 },
    ];

    for (const pos of diningTablePositions) {
      // Pedestal Table
      const table = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.12, 20), tableMat);
      table.position.set(pos.x, 1.35, pos.z);
      table.castShadow = true;
      this.scene.add(table);

      const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.3, 12), tableMat);
      tableLeg.position.set(pos.x, 0.65, pos.z);
      this.scene.add(tableLeg);

      // Table Lamp / Candle
      const candleMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.25, 8), candleMat);
      candle.position.set(pos.x, 1.5, pos.z);
      this.scene.add(candle);

      // 4 Chairs around table
      const angles = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
      for (const ang of angles) {
        const chair = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.2, 0.7), chairMat);
        chair.position.set(
          pos.x + Math.sin(ang) * 2.1,
          0.6,
          pos.z + Math.cos(ang) * 2.1
        );
        chair.castShadow = true;
        this.scene.add(chair);
      }
    }

    // Commercial Kitchen Benches (West Kitchen Area)
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 });
    const kitchenIsland = new THREE.Mesh(new THREE.BoxGeometry(6, 1.6, 3), steelMat);
    kitchenIsland.position.set(-17, 0.8, -14);
    kitchenIsland.castShadow = true;
    this.scene.add(kitchenIsland);

    // Kitchen prep cutting boards & food items
    const boardMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 1.1), boardMat);
    board.position.set(-16.5, 1.63, -14);
    this.scene.add(board);

    // Commercial Stove Range with burners
    const stove = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.6, 2.4), steelMat);
    stove.position.set(-17, 0.8, -20);
    stove.castShadow = true;
    this.scene.add(stove);

    // Cooking Stock Pots on Stove
    const potMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9, roughness: 0.2 });
    for (let i = -1.6; i <= 1.6; i += 1.6) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.55, 16), potMat);
      pot.position.set(-17 + i, 1.88, -20);
      pot.castShadow = true;
      this.scene.add(pot);

      // Simmering soup liquid inside pot
      const soupMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3 });
      const soup = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 16), soupMat);
      soup.position.set(-17 + i, 2.05, -20);
      this.scene.add(soup);
    }

    // Finance & Payroll Desks (East Office Area)
    const officeDesk1 = new THREE.Mesh(new THREE.BoxGeometry(6, 1.4, 2.8), deskMat);
    officeDesk1.position.set(17, 0.7, -14);
    officeDesk1.castShadow = true;
    this.scene.add(officeDesk1);

    // Dual Glowing Monitors for Vivek's Payroll Station
    const monitorMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    const monitor1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 0.08), monitorMat);
    monitor1.position.set(16.2, 1.85, -14);
    monitor1.rotation.y = 0.15;
    this.scene.add(monitor1);

    const monitor2 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 0.08), monitorMat);
    monitor2.position.set(17.8, 1.85, -14);
    monitor2.rotation.y = -0.15;
    this.scene.add(monitor2);

    // Office mechanical keyboard
    const ofcKb = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.4), kbMat);
    ofcKb.position.set(17, 1.43, -13.3);
    this.scene.add(ofcKb);

    // Coffee & Espresso Bar (Z = 6, X = 19)
    const barMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 });
    const coffeeBar = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.8, 2.6), barMat);
    coffeeBar.position.set(19, 0.9, 6);
    coffeeBar.castShadow = true;
    this.scene.add(coffeeBar);

    // Commercial Stainless Espresso Machine
    const espressoMachine = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.3, 1.2), steelMat);
    espressoMachine.position.set(19, 2.45, 6);
    espressoMachine.castShadow = true;
    this.scene.add(espressoMachine);

    // Portafilters & Coffee cups
    const cupMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    for (let c = -0.4; c <= 0.4; c += 0.4) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.16, 12), cupMat);
      cup.position.set(19 + c, 1.88, 5.2);
      this.scene.add(cup);
    }
  }

  // -------------------------------------------------------------
  // ORGANIC HUMANOID CHARACTER GENERATOR (No More Crude Blocks!)
  // -------------------------------------------------------------
  private createOrganicHumanoid(options: {
    skinTone?: number;
    shirtColor: number;
    pantsColor: number;
    hairColor: number;
    hairStyle: 'spiky' | 'toque' | 'ponytail' | 'bob' | 'short';
    hasMoustache?: boolean;
    hasApron?: boolean;
    hasBlazer?: boolean;
    hasGlasses?: boolean;
    accessory?: 'ladle' | 'tablet' | 'clipboard' | 'none';
    isHero?: boolean;
  }): {
    root: THREE.Group;
    headGroup: THREE.Group;
    torsoGroup: THREE.Group;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    leftLeg: THREE.Group;
    rightLeg: THREE.Group;
    eyelids: THREE.Mesh[];
    ladle?: THREE.Mesh;
    headbandMesh?: THREE.Mesh;
    headbandTails?: THREE.Group;
  } {
    const root = new THREE.Group();

    // Standard materials
    const skinMat = new THREE.MeshStandardMaterial({
      color: options.skinTone ?? 0xfcd34d,
      roughness: 0.65,
    });
    const shirtMat = new THREE.MeshStandardMaterial({
      color: options.shirtColor,
      roughness: 0.6,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: options.pantsColor,
      roughness: 0.7,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: options.hairColor,
      roughness: 0.75,
    });
    const shoeMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.8,
    });
    const whiteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.4,
    });
    const eyePupilMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.2,
      metalness: 0.3,
    });
    const eyeShineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const eyelidsList: THREE.Mesh[] = [];

    // 1. Torso Group (Curved athletic torso, not a square block)
    const torsoGroup = new THREE.Group();
    torsoGroup.position.y = 1.65;
    root.add(torsoGroup);

    // Tapered chest & ribcage
    const chestGeo = new THREE.CylinderGeometry(0.42, 0.36, 0.65, 16);
    const chestMesh = new THREE.Mesh(chestGeo, shirtMat);
    chestMesh.position.y = 0.32;
    chestMesh.castShadow = true;
    torsoGroup.add(chestMesh);

    // Hips / Pelvis
    const hipsGeo = new THREE.CylinderGeometry(0.36, 0.34, 0.45, 16);
    const hipsMesh = new THREE.Mesh(hipsGeo, pantsMat);
    hipsMesh.position.y = -0.22;
    hipsMesh.castShadow = true;
    torsoGroup.add(hipsMesh);

    // Belt / Waistband
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.14, 16),
      new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.7 })
    );
    belt.position.y = 0.02;
    torsoGroup.add(belt);

    // Specialized torso extras
    if (options.hasBlazer) {
      // Lapel Collar for Chloe
      const lapelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
      const leftLapel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.1), lapelMat);
      leftLapel.position.set(-0.2, 0.32, 0.38);
      leftLapel.rotation.z = 0.2;
      torsoGroup.add(leftLapel);

      const rightLapel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.1), lapelMat);
      rightLapel.position.set(0.2, 0.32, 0.38);
      rightLapel.rotation.z = -0.2;
      torsoGroup.add(rightLapel);

      // Company ID badge lanyard
      const lanyardMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const lanyard = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.45, 12, 1, true), lanyardMat);
      lanyard.position.set(0, 0.36, 0.36);
      torsoGroup.add(lanyard);

      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.03), whiteMat);
      badge.position.set(0, 0.15, 0.42);
      torsoGroup.add(badge);
    }

    if (options.hasApron) {
      // Chef's White Waist Apron
      const apronMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
      const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.41, 0.75, 16, 1, false, 0, Math.PI), apronMat);
      apron.rotation.y = -Math.PI / 2;
      apron.position.y = -0.15;
      torsoGroup.add(apron);

      // Double-breasted chef coat buttons
      for (let r = 0.15; r <= 0.55; r += 0.16) {
        const btn1 = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), shoeMat);
        btn1.position.set(-0.12, r, 0.42);
        torsoGroup.add(btn1);

        const btn2 = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), shoeMat);
        btn2.position.set(0.12, r, 0.42);
        torsoGroup.add(btn2);
      }

      // Red neckerchief
      const kerchiefMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
      const kerchief = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 8, 16), kerchiefMat);
      kerchief.rotation.x = Math.PI / 2;
      kerchief.position.set(0, 0.62, 0.1);
      torsoGroup.add(kerchief);
    }

    let headbandMesh: THREE.Mesh | undefined;
    let headbandTails: THREE.Group | undefined;

    if (options.isHero) {
      // Martial Arts Open V-Neck Chest
      const bareChest = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.16, 0.5, 12), skinMat);
      bareChest.position.set(0, 0.36, 0.22);
      torsoGroup.add(bareChest);

      // Red Martial Arts Sash Knot
      const knotMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), knotMat);
      knot.position.set(0, 0.02, 0.4);
      torsoGroup.add(knot);

      const sashTail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, 0.04), knotMat);
      sashTail.position.set(0.06, -0.18, 0.4);
      torsoGroup.add(sashTail);
    }

    // 2. Head & Sculpted 3D Face
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.52, 0);
    root.add(headGroup);

    // Neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.25, 14), skinMat);
    neck.position.y = -0.25;
    headGroup.add(neck);

    // Cranium / Head (Smooth rounded sphere-cylinder)
    const headGeo = new THREE.SphereGeometry(0.33, 16, 16);
    const cranium = new THREE.Mesh(headGeo, skinMat);
    cranium.castShadow = true;
    headGroup.add(cranium);

    // 3D Eyes (Left & Right) with blinking eyelids
    const eyeAngles = [-0.11, 0.11];
    for (const eyeX of eyeAngles) {
      // White sclera
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), whiteMat);
      sclera.position.set(eyeX, 0.04, 0.29);
      headGroup.add(sclera);

      // Pupil / Iris
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), eyePupilMat);
      pupil.position.set(eyeX, 0.04, 0.33);
      headGroup.add(pupil);

      // Eye specular shine
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), eyeShineMat);
      shine.position.set(eyeX + 0.012, 0.055, 0.35);
      headGroup.add(shine);

      // Eyebrow
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.04), hairMat);
      brow.position.set(eyeX, 0.12, 0.31);
      brow.rotation.z = eyeX < 0 ? 0.15 : -0.15;
      headGroup.add(brow);

      // Animated Eyelid
      const eyelid = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), skinMat);
      eyelid.rotation.x = -Math.PI / 2;
      eyelid.position.set(eyeX, 0.04, 0.29);
      eyelid.scale.set(1, 0.05, 1); // Initially open
      headGroup.add(eyelid);
      eyelidsList.push(eyelid);
    }

    // 3D Nose
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.11, 6), skinMat);
    nose.rotation.x = 0.3;
    nose.position.set(0, -0.01, 0.34);
    headGroup.add(nose);

    // Smiling Mouth
    const mouthMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 });
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.015, 6, 12, Math.PI), mouthMat);
    mouth.rotation.x = 0.3;
    mouth.rotation.z = Math.PI;
    mouth.position.set(0, -0.14, 0.31);
    headGroup.add(mouth);

    // Ears (Left & Right)
    for (const earSign of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), skinMat);
      ear.scale.set(0.5, 1, 0.6);
      ear.position.set(earSign * 0.33, 0.02, 0);
      headGroup.add(ear);
    }

    // Optional Features: Moustache & Glasses
    if (options.hasMoustache) {
      // Curled French Chef Moustache
      const stacheMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
      const leftStache = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.14, 8), stacheMat);
      leftStache.rotation.z = 0.8;
      leftStache.position.set(-0.07, -0.08, 0.34);
      headGroup.add(leftStache);

      const rightStache = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.14, 8), stacheMat);
      rightStache.rotation.z = -0.8;
      rightStache.position.set(0.07, -0.08, 0.34);
      headGroup.add(rightStache);
    }

    if (options.hasGlasses) {
      // Frame
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x78350f, metalness: 0.5, roughness: 0.3 });
      const glassesBridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.02), frameMat);
      glassesBridge.position.set(0, 0.05, 0.34);
      headGroup.add(glassesBridge);

      for (const gx of [-0.11, 0.11]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 6, 14), frameMat);
        ring.position.set(gx, 0.05, 0.33);
        headGroup.add(ring);
      }
    }

    // Hair & Headwear Styles
    if (options.hairStyle === 'toque') {
      // Tall Pleated Chef Toque Hat for Chef Marco
      const toqueBase = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 16), whiteMat);
      toqueBase.position.set(0, 0.32, 0);
      headGroup.add(toqueBase);

      const toqueCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.65, 18), whiteMat);
      toqueCrown.position.set(0, 0.72, 0);
      toqueCrown.castShadow = true;
      headGroup.add(toqueCrown);
    } else if (options.hairStyle === 'ponytail') {
      // Sleek ponytail for Chloe
      const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 16, 0, Math.PI * 2, 0, Math.PI / 1.7), hairMat);
      hairCap.position.set(0, 0.05, -0.02);
      headGroup.add(hairCap);

      const ponytail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.03, 0.55, 10), hairMat);
      ponytail.rotation.x = -0.6;
      ponytail.position.set(0, 0.15, -0.42);
      headGroup.add(ponytail);
    } else if (options.hairStyle === 'bob') {
      // Modern corporate bob for Sarah
      const bobCap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 16), hairMat);
      bobCap.position.set(0, 0.08, -0.03);
      headGroup.add(bobCap);
    } else if (options.hairStyle === 'spiky' || options.isHero) {
      // Double Dragon Anime Spiky Hair for Vivek
      const hairBase = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16, 0, Math.PI * 2, 0, Math.PI / 1.8), hairMat);
      hairBase.position.set(0, 0.06, -0.03);
      headGroup.add(hairBase);

      // Layered Spikes extending back and upward
      for (let s = -2; s <= 2; s++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 5), hairMat);
        spike.rotation.x = -0.35;
        spike.rotation.z = -s * 0.22;
        spike.position.set(s * 0.11, 0.35, -0.12);
        headGroup.add(spike);
      }

      // ICONIC RED MARTIAL ARTS HEADBAND
      const headbandMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 });
      headbandMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.12, 18, 1, true), headbandMat);
      headbandMesh.position.set(0, 0.1, 0);
      headGroup.add(headbandMesh);

      // Fluttering Ribbon Tails
      headbandTails = new THREE.Group();
      headbandTails.position.set(0, 0.1, -0.36);

      const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.52), headbandMat);
      tail1.position.set(-0.06, -0.1, -0.22);
      tail1.rotation.y = 0.25;
      headbandTails.add(tail1);

      const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.65), headbandMat);
      tail2.position.set(0.06, -0.16, -0.28);
      tail2.rotation.y = -0.2;
      headbandTails.add(tail2);

      headGroup.add(headbandTails);
    } else {
      // Short neat crop for Dave
      const shortHair = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 14, 0, Math.PI * 2, 0, Math.PI / 1.8), hairMat);
      shortHair.position.set(0, 0.06, -0.02);
      headGroup.add(shortHair);
    }

    // 3. Articulated Arms (Rounded deltoids, capsules, and hands)
    const armMat = options.isHero ? skinMat : shirtMat;
    const wrapMat = whiteMat;

    const createArmNode = (isLeft: boolean): { armGroup: THREE.Group; hand: THREE.Mesh } => {
      const arm = new THREE.Group();

      // Rounded shoulder deltoid
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), armMat);
      shoulder.castShadow = true;
      arm.add(shoulder);

      // Upper arm
      const bicep = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.28, 4, 10), armMat);
      bicep.position.y = -0.24;
      bicep.castShadow = true;
      arm.add(bicep);

      // Elbow joint
      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), armMat);
      elbow.position.y = -0.42;
      arm.add(elbow);

      // Forearm (with white wraps if hero)
      const forearmMat = options.isHero ? wrapMat : armMat;
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 4, 10), forearmMat);
      forearm.position.y = -0.62;
      forearm.castShadow = true;
      arm.add(forearm);

      // Hand & thumb
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), skinMat);
      hand.position.y = -0.84;
      arm.add(hand);

      const thumb = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 6), skinMat);
      thumb.rotation.z = isLeft ? 0.6 : -0.6;
      thumb.position.set(isLeft ? -0.06 : 0.06, -0.82, 0.04);
      arm.add(thumb);

      arm.position.set(isLeft ? 0.52 : -0.52, 2.15, 0);
      root.add(arm);

      return { armGroup: arm, hand };
    };

    const leftArmData = createArmNode(true);
    const rightArmData = createArmNode(false);

    // Optional Accessories held in hand
    let chefLadleMesh: THREE.Mesh | undefined;
    if (options.accessory === 'ladle') {
      // Wooden Tasting Spoon/Ladle for Chef Marco
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 });
      chefLadleMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 8), woodMat);
      chefLadleMesh.rotation.x = Math.PI / 2;
      chefLadleMesh.position.set(0, -0.1, 0.35);

      const scoop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8, 0, Math.PI * 2, 0, Math.PI / 2), woodMat);
      scoop.rotation.x = Math.PI;
      scoop.position.set(0, 0, 0.42);
      chefLadleMesh.add(scoop);

      rightArmData.hand.add(chefLadleMesh);
    } else if (options.accessory === 'tablet') {
      // Digital Tablet for Sarah
      const tabletMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.55), tabletMat);
      tablet.rotation.x = 0.4;
      tablet.position.set(0, -0.15, 0.25);
      leftArmData.hand.add(tablet);
    } else if (options.accessory === 'clipboard') {
      // Logistics Clipboard for Dave
      const boardMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 });
      const clipboard = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.6), boardMat);
      clipboard.rotation.x = 0.35;
      clipboard.position.set(0, -0.15, 0.25);

      const paper = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.52), whiteMat);
      paper.position.set(0, 0.03, 0);
      clipboard.add(paper);

      leftArmData.hand.add(clipboard);
    }

    // 4. Articulated Legs (Rounded thighs, knees, calves, boots)
    const createLegNode = (isLeft: boolean): THREE.Group => {
      const leg = new THREE.Group();

      // Thigh
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.38, 4, 10), pantsMat);
      thigh.position.y = -0.24;
      thigh.castShadow = true;
      leg.add(thigh);

      // Knee
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), pantsMat);
      knee.position.y = -0.46;
      leg.add(knee);

      // Calf
      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.38, 4, 10), pantsMat);
      calf.position.y = -0.68;
      calf.castShadow = true;
      leg.add(calf);

      // Boot / Shoe with sculpted rubber sole
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.48), shoeMat);
      boot.position.set(0, -0.96, 0.08);
      boot.castShadow = true;
      leg.add(boot);

      const soleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.52), soleMat);
      sole.position.set(0, -1.06, 0.08);
      leg.add(sole);

      leg.position.set(isLeft ? 0.24 : -0.24, 1.15, 0);
      root.add(leg);

      return leg;
    };

    const leftLeg = createLegNode(true);
    const rightLeg = createLegNode(false);

    return {
      root,
      headGroup,
      torsoGroup,
      leftArm: leftArmData.armGroup,
      rightArm: rightArmData.armGroup,
      leftLeg,
      rightLeg,
      eyelids: eyelidsList,
      ladle: chefLadleMesh,
      headbandMesh,
      headbandTails,
    };
  }

  // -------------------------------------------------------------
  // HERO & NPCS
  // -------------------------------------------------------------
  private createHeroMesh(): THREE.Group {
    const heroData = this.createOrganicHumanoid({
      skinTone: 0xfed7aa,
      shirtColor: 0x2563eb, // Royal Blue Vest
      pantsColor: 0x1e293b, // Dark Combat Pants
      hairColor: 0x0f172a, // Dark Spiky Brawler Hair
      hairStyle: 'spiky',
      isHero: true,
    });

    this.playerGroup = heroData.root;
    this.playerGroup.position.set(this.player.x, this.player.y, this.player.z);

    this.torsoMesh = heroData.torsoGroup.children[0] as THREE.Mesh;
    this.headMesh = heroData.headGroup.children[1] as THREE.Mesh;
    this.headbandMesh = heroData.headbandMesh!;
    this.headbandTails = heroData.headbandTails!;
    this.leftArm = heroData.leftArm;
    this.rightArm = heroData.rightArm;
    this.leftLeg = heroData.leftLeg;
    this.rightLeg = heroData.rightLeg;
    this.playerEyelids = heroData.eyelids;

    return this.playerGroup;
  }

  private setupNPCs() {
    // 1. Head Chef Marco in Commercial Kitchen
    const marcoData = this.createOrganicHumanoid({
      skinTone: 0xfde047,
      shirtColor: 0xffffff, // White Double-breasted Chef Coat
      pantsColor: 0x1e293b,
      hairColor: 0x1e293b,
      hairStyle: 'toque',
      hasMoustache: true,
      hasApron: true,
      accessory: 'ladle',
    });
    marcoData.root.position.set(-14, 0, -11);
    marcoData.root.rotation.y = 0.5; // Facing towards stove & tasting bench
    this.scene.add(marcoData.root);
    this.chefLadle = marcoData.ladle ?? null;

    this.npcs.push({
      id: 'marco',
      name: 'Chef Marco',
      role: 'Head Chef & Kitchen Director',
      avatar: '👨‍🍳',
      color: '#ef4444',
      x: -14,
      z: -11,
      group: marcoData.root,
      headGroup: marcoData.headGroup,
      rightArm: marcoData.rightArm,
      leftArm: marcoData.leftArm,
      eyelids: marcoData.eyelids,
      baseRotY: 0.5,
      dialogueIndex: 0,
      dialogues: [
        "Welcome to the central kitchen, Vivek! Our 30 franchise stores go through 10,000kg of pasta weekly.",
        "Your food costing templates saved us 4.2% on bulk dairy & poultry purchasing across NSW!",
        "Take a fresh tasting plate from the bench right here—it will restore your full HP!",
      ],
    });

    // 2. Receptionist Chloe at Front Desk
    const chloeData = this.createOrganicHumanoid({
      skinTone: 0xfed7aa,
      shirtColor: 0x1e293b, // Navy Hospitality Blazer
      pantsColor: 0x334155,
      hairColor: 0x78350f,
      hairStyle: 'ponytail',
      hasBlazer: true,
    });
    chloeData.root.position.set(0, 0, 7.5);
    chloeData.root.rotation.y = Math.PI; // Facing front entrance doors
    this.scene.add(chloeData.root);

    this.npcs.push({
      id: 'chloe',
      name: 'Chloe',
      role: 'HQ Receptionist',
      avatar: '👩‍💼',
      color: '#f43f5e',
      x: 0,
      z: 7.5,
      group: chloeData.root,
      headGroup: chloeData.headGroup,
      rightArm: chloeData.rightArm,
      leftArm: chloeData.leftArm,
      eyelids: chloeData.eyelids,
      baseRotY: Math.PI,
      dialogueIndex: 0,
      dialogues: [
        "Hi Vivek! Liverpool and Penrith store franchisees called about the updated rostering schedules.",
        "They love how automated penalty rates and weekend shift differentials are now calculated effortlessly!",
        "Make sure to check your dual-monitor workstation in the Finance office before heading out.",
      ],
    });

    // 3. Franchise Ops Manager Sarah in Finance Office
    const sarahData = this.createOrganicHumanoid({
      skinTone: 0xfcd34d,
      shirtColor: 0x831843, // Burgundy Cardigan
      pantsColor: 0x1e293b,
      hairColor: 0x451a03,
      hairStyle: 'bob',
      hasGlasses: true,
      accessory: 'tablet',
    });
    sarahData.root.position.set(13, 0, -11);
    sarahData.root.rotation.y = -0.4;
    this.scene.add(sarahData.root);

    this.npcs.push({
      id: 'sarah',
      name: 'Sarah',
      role: 'Franchise Operations Manager',
      avatar: '📊',
      color: '#3b82f6',
      x: 13,
      z: -11,
      group: sarahData.root,
      headGroup: sarahData.headGroup,
      rightArm: sarahData.rightArm,
      leftArm: sarahData.leftArm,
      eyelids: sarahData.eyelids,
      baseRotY: -0.4,
      dialogueIndex: 0,
      dialogues: [
        "Vivek, your KPI labor efficiency dashboard is live across all executive tablets today.",
        "Store labor cost variance dropped under 1.8% for the first time in company history!",
        "Our regional audits are completely streamlined thanks to your automated reconciliations.",
      ],
    });

    // 4. Logistics Supervisor Dave
    const daveData = this.createOrganicHumanoid({
      skinTone: 0xfde047,
      shirtColor: 0x065f46, // Green Collared Polo
      pantsColor: 0x1e293b,
      hairColor: 0x0f172a,
      hairStyle: 'short',
      accessory: 'clipboard',
    });
    daveData.root.position.set(20, 0, -11);
    daveData.root.rotation.y = 0.4;
    this.scene.add(daveData.root);

    this.npcs.push({
      id: 'dave',
      name: 'Dave',
      role: 'Logistics Supervisor',
      avatar: '📦',
      color: '#10b981',
      x: 20,
      z: -11,
      group: daveData.root,
      headGroup: daveData.headGroup,
      rightArm: daveData.rightArm,
      leftArm: daveData.leftArm,
      eyelids: daveData.eyelids,
      baseRotY: 0.4,
      dialogueIndex: 0,
      dialogues: [
        "Freight dispatches for ACT and regional NSW franchises are packed and loaded, Vivek.",
        "Your delivery routing model reduced pallet transit delays by 35% this quarter!",
      ],
    });

    // Proximity Beacon Rings on Floor for NPCs
    for (const npc of this.npcs) {
      const ringGeo = new THREE.RingGeometry(1.6, 1.8, 24);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      npc.group.add(ring);
    }
  }

  // -------------------------------------------------------------
  // RESTAURANT DINING PATRONS (Guests enjoying meals)
  // -------------------------------------------------------------
  private setupPatrons() {
    // 2 Guests seated at Dining Table 1 (X = -5, Z = 2)
    const patronConfigs = [
      { x: -5, z: 3.5, rotY: Math.PI, shirt: 0xd97706, hair: 0x451a03 },
      { x: -5, z: 0.5, rotY: 0, shirt: 0x0284c7, hair: 0x1e293b },
    ];

    for (const cfg of patronConfigs) {
      const pData = this.createOrganicHumanoid({
        skinTone: 0xfed7aa,
        shirtColor: cfg.shirt,
        pantsColor: 0x1e293b,
        hairColor: cfg.hair,
        hairStyle: 'short',
      });

      // Position patron seated on chair
      pData.root.position.set(cfg.x, -0.4, cfg.z);
      pData.root.rotation.y = cfg.rotY;

      // Bend legs into seated position
      pData.leftLeg.rotation.x = -Math.PI / 2.2;
      pData.rightLeg.rotation.x = -Math.PI / 2.2;

      // Arms resting on table
      pData.leftArm.rotation.x = 0.6;
      pData.rightArm.rotation.x = 0.6;

      this.scene.add(pData.root);
      this.patrons.push({
        group: pData.root,
        headGroup: pData.headGroup,
        baseRotY: cfg.rotY,
      });
    }

    // Wine Bottle & Glasses on Dining Table 1
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xef4444, transparent: true, opacity: 0.65 });
    const bottleMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.2 });

    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 12), bottleMat);
    bottle.position.set(-5, 1.62, 2);
    this.scene.add(bottle);

    for (const gz of [1.6, 2.4]) {
      const wineGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.22, 10), glassMat);
      wineGlass.position.set(-5, 1.46, gz);
      this.scene.add(wineGlass);
    }
  }

  // -------------------------------------------------------------
  // CEILING FANS & STEAM PARTICLES FX
  // -------------------------------------------------------------
  private setupCeilingFans() {
    const fanPositions = [
      { x: 0, y: 7.0, z: -2 },   // Central Dining Hall
      { x: -14, y: 7.0, z: -14 }, // Kitchen
      { x: 16, y: 7.0, z: -14 },  // Office
    ];

    const fanMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 });

    for (const pos of fanPositions) {
      const fanGroup = new THREE.Group();
      fanGroup.position.set(pos.x, pos.y, pos.z);

      // Downrod & Motor Hub
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), fanMat);
      rod.position.y = -0.6;
      fanGroup.add(rod);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.22, 16), fanMat);
      hub.position.y = -1.2;
      fanGroup.add(hub);

      // 4 Blades
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.02, 0.3), bladeMat);
        blade.position.set(Math.cos(b * Math.PI / 2) * 1.1, -1.2, Math.sin(b * Math.PI / 2) * 1.1);
        blade.rotation.y = b * Math.PI / 2;
        blade.rotation.x = 0.12;
        fanGroup.add(blade);
      }

      this.scene.add(fanGroup);
      this.ceilingFans.push(fanGroup);
    }
  }

  private setupSteamFX() {
    // 1. Kitchen Stove Steam Particle System
    const kitchenCount = 36;
    const kGeo = new THREE.BufferGeometry();
    const kPos = new Float32Array(kitchenCount * 3);

    for (let i = 0; i < kitchenCount; i++) {
      kPos[i * 3 + 0] = -17 + (Math.random() - 0.5) * 3.5;
      kPos[i * 3 + 1] = 2.1 + Math.random() * 2.5;
      kPos[i * 3 + 2] = -20 + (Math.random() - 0.5) * 1.2;
    }
    kGeo.setAttribute('position', new THREE.BufferAttribute(kPos, 3));

    const pMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.45,
      transparent: true,
      opacity: 0.35,
    });

    this.kitchenSteamParticles = new THREE.Points(kGeo, pMat);
    this.scene.add(this.kitchenSteamParticles);

    // 2. Espresso Machine Steam
    const espCount = 18;
    const espGeo = new THREE.BufferGeometry();
    const espPos = new Float32Array(espCount * 3);

    for (let i = 0; i < espCount; i++) {
      espPos[i * 3 + 0] = 19 + (Math.random() - 0.5) * 0.8;
      espPos[i * 3 + 1] = 2.5 + Math.random() * 1.8;
      espPos[i * 3 + 2] = 6 + (Math.random() - 0.5) * 0.8;
    }
    espGeo.setAttribute('position', new THREE.BufferAttribute(espPos, 3));

    this.espressoSteamParticles = new THREE.Points(espGeo, pMat);
    this.scene.add(this.espressoSteamParticles);
  }

  // -------------------------------------------------------------
  // INTERACTIVE STATIONS
  // -------------------------------------------------------------
  private setupStations() {
    const createStationMesh = (color: number, hasPole = true): THREE.Group => {
      const grp = new THREE.Group();
      const ringGeo = new THREE.RingGeometry(1.8, 2.1, 24);
      const ringMat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      grp.add(ring);

      if (hasPole) {
        const beaconGeo = new THREE.CylinderGeometry(0.1, 0.1, 3.5, 8);
        const beaconMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35 });
        const beacon = new THREE.Mesh(beaconGeo, beaconMat);
        beacon.position.y = 1.75;
        grp.add(beacon);
      }

      return grp;
    };

    // 1. Vivek's Payroll Workstation (Finance Office: 17, -13)
    const payrollGrp = createStationMesh(0x00f0ff);
    payrollGrp.position.set(17, 0, -13);
    this.scene.add(payrollGrp);
    this.stations.push({
      id: 'payroll-desk',
      title: "Vivek's Payroll Automation Desk",
      actionText: 'Execute 100+ Staff Restaurant Award Pay Run',
      x: 17,
      z: -13,
      radius: 3.2,
      color: '#00f0ff',
      used: false,
      mesh: payrollGrp,
    });

    // 2. Chef Marco's Tasting Bench (Kitchen: -15, -14)
    const tastingGrp = createStationMesh(0xf59e0b);
    tastingGrp.position.set(-15, 0, -14);
    this.scene.add(tastingGrp);
    this.stations.push({
      id: 'tasting-bench',
      title: "Chef Marco's Tasting Bench",
      actionText: "Sample Chef's Signature Dish (Heal HP to 100%)",
      x: -15,
      z: -14,
      radius: 3.2,
      color: '#f59e0b',
      used: false,
      mesh: tastingGrp,
    });

    // 3. Espresso Coffee Bar (X = 18, Z = 6)
    const espressoGrp = createStationMesh(0xd97706);
    espressoGrp.position.set(18, 0, 6);
    this.scene.add(espressoGrp);
    this.stations.push({
      id: 'espresso-machine',
      title: 'Commercial Espresso Machine',
      actionText: 'Brew Double Shot Flat White (+300 pts & Sprint Boost)',
      x: 18,
      z: 6,
      radius: 3.0,
      color: '#d97706',
      used: false,
      mesh: espressoGrp,
    });

    // 4. Glass Exit Doors (Return to Street)
    const exitGrp = createStationMesh(0x10b981, false);
    exitGrp.position.set(0, 0, 16.5);
    this.scene.add(exitGrp);
    this.stations.push({
      id: 'exit-door',
      title: 'Glass Exit Doors',
      actionText: 'Exit RASHAYS Dining HQ (Return to Arcade Street)',
      x: 0,
      z: 16.5,
      radius: 3.0,
      color: '#10b981',
      used: false,
      mesh: exitGrp,
    });
  }

  // -------------------------------------------------------------
  // UPDATE LOOP & ANIMATIONS
  // -------------------------------------------------------------
  public update(dt: number, input: { left: boolean; right: boolean; up: boolean; down: boolean; jump?: boolean }) {
    this.player.animTime += dt;
    const t = this.player.animTime;

    // Status message timer
    if (this.statusTimer > 0) {
      this.statusTimer -= dt;
      if (this.statusTimer <= 0) {
        this.statusMessage = null;
        this.renderUI();
      }
    }

    // 1. Directional Movement Input
    let moveX = 0;
    let moveZ = 0;

    if (input.left) moveX -= 1;
    if (input.right) moveX += 1;
    if (input.up) moveZ -= 1;
    if (input.down) moveZ += 1;

    const isMoving = moveX !== 0 || moveZ !== 0;

    if (isMoving) {
      const len = Math.sqrt(moveX * moveX + moveZ * moveZ);
      moveX /= len;
      moveZ /= len;

      this.player.vx = moveX * this.player.speed;
      this.player.vz = moveZ * this.player.speed;

      // Rotate towards movement direction
      const targetAngle = Math.atan2(moveX, moveZ);
      this.player.rotationY = THREE.MathUtils.lerp(this.player.rotationY, targetAngle, 0.22);
    } else {
      this.player.vx = 0;
      this.player.vz = 0;
    }

    // 2. Jump Physics
    if (input.jump && this.player.isGrounded) {
      this.player.vy = 9.5;
      this.player.isGrounded = false;
      this.audio?.playJumpSound();
    }

    if (!this.player.isGrounded) {
      this.player.vy -= 26.0 * dt;
      this.player.y += this.player.vy * dt;

      if (this.player.y <= 0) {
        this.player.y = 0;
        this.player.vy = 0;
        this.player.isGrounded = true;
      }
    }

    // Apply movement & clamp bounds inside restaurant
    this.player.x += this.player.vx * dt;
    this.player.z += this.player.vz * dt;

    this.player.x = Math.max(this.bounds.minX, Math.min(this.bounds.maxX, this.player.x));
    this.player.z = Math.max(this.bounds.minZ, Math.min(this.bounds.maxZ, this.player.z));

    this.playerGroup.position.set(this.player.x, this.player.y, this.player.z);
    this.playerGroup.rotation.y = this.player.rotationY;

    // 3. Animate Hero Mesh
    this.animateHero(dt, isMoving);

    // 4. Natural Blinking Cycle for Characters
    this.updateBlinking(dt);

    // 5. Workplace Life: Head Tracking & Role Behaviors
    this.updateWorkplaceLife(dt, t);

    // 6. Environmental FX: Fans, Steam, Stove Fire
    this.updateEnvironmentalFX(dt, t);

    // 7. Follow Camera
    this.updateCamera(dt);

    // 8. Proximity Checks (NPCs and Stations)
    this.checkProximities();
  }

  private animateHero(_dt: number, isMoving: boolean) {
    const t = this.player.animTime;

    // Dynamic headband ribbons waving in air
    if (this.headbandTails) {
      const wave = Math.sin(t * 12) * 0.25;
      this.headbandTails.rotation.y = wave;
      this.headbandTails.rotation.x = Math.abs(wave) * 0.4;
    }

    if (!this.player.isGrounded) {
      this.leftArm.rotation.x = -0.7;
      this.rightArm.rotation.x = -0.7;
      this.leftLeg.rotation.x = -0.6;
      this.rightLeg.rotation.x = 0.3;
    } else if (isMoving) {
      const runCycle = Math.sin(t * 11);
      this.leftLeg.rotation.x = runCycle * 0.7;
      this.rightLeg.rotation.x = -runCycle * 0.7;

      this.leftArm.rotation.x = -runCycle * 0.6;
      this.rightArm.rotation.x = runCycle * 0.6;

      this.torsoMesh.position.y = 0.32 + Math.abs(Math.sin(t * 11)) * 0.08;
    } else {
      // Gentle breathing idle
      const breath = Math.sin(t * 3.5) * 0.03;
      this.torsoMesh.position.y = 0.32 + breath;

      this.leftArm.rotation.x = 0.25 + breath * 0.2;
      this.rightArm.rotation.x = 0.25 + breath * 0.2;
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
    }
  }

  private updateBlinking(dt: number) {
    this.blinkTimer += dt;
    if (!this.isBlinking && this.blinkTimer > 3.4) {
      this.isBlinking = true;
      this.blinkTimer = 0;
    }

    const blinkScale = this.isBlinking && this.blinkTimer < 0.14 ? 1.0 : 0.05;

    for (const lid of this.playerEyelids) {
      lid.scale.y = blinkScale;
    }

    for (const npc of this.npcs) {
      if (npc.eyelids) {
        for (const lid of npc.eyelids) {
          lid.scale.y = blinkScale;
        }
      }
    }

    if (this.isBlinking && this.blinkTimer >= 0.14) {
      this.isBlinking = false;
      this.blinkTimer = 0;
    }
  }

  private updateWorkplaceLife(dt: number, t: number) {
    // 1. Staff NPCs: Head Tracking & Role Behaviors
    for (const npc of this.npcs) {
      const dx = this.player.x - npc.x;
      const dz = this.player.z - npc.z;
      const dist = Math.hypot(dx, dz);

      // Smooth Head Tracking: Look at Vivek when within 6.5 meters
      if (npc.headGroup) {
        if (dist < 6.5) {
          const targetAngle = Math.atan2(dx, dz) - npc.baseRotY;
          // Clamp head rotation angle within comfortable human neck limit (±75 deg)
          const clampedAngle = THREE.MathUtils.clamp(targetAngle, -1.3, 1.3);
          npc.headGroup.rotation.y = THREE.MathUtils.lerp(npc.headGroup.rotation.y, clampedAngle, dt * 6);
        } else {
          npc.headGroup.rotation.y = THREE.MathUtils.lerp(npc.headGroup.rotation.y, 0, dt * 3);
        }
      }

      // Role-Specific Animated Actions
      if (npc.id === 'marco' && npc.rightArm) {
        // Chef Marco: Circular stirring motion with ladle in the soup pot!
        const stirCycle = t * 4.5;
        npc.rightArm.rotation.x = 0.55 + Math.sin(stirCycle) * 0.25;
        npc.rightArm.rotation.z = -0.3 + Math.cos(stirCycle) * 0.2;
        if (this.chefLadle) {
          this.chefLadle.rotation.z = Math.sin(stirCycle) * 0.2;
        }
      } else if (npc.id === 'chloe') {
        // Receptionist Chloe: Waves when Vivek is near, types when far
        if (dist < 4.5 && npc.rightArm) {
          // Welcoming wave!
          npc.rightArm.rotation.x = -1.6;
          npc.rightArm.rotation.z = -0.4 + Math.sin(t * 9) * 0.35;
        } else if (npc.rightArm && npc.leftArm) {
          // Typing on front desk keyboard
          npc.rightArm.rotation.x = 0.65 + Math.sin(t * 12) * 0.08;
          npc.rightArm.rotation.z = -0.2;
          npc.leftArm.rotation.x = 0.65 + Math.cos(t * 12) * 0.08;
          npc.leftArm.rotation.z = 0.2;
        }
      } else if (npc.id === 'sarah' && npc.rightArm) {
        // Sarah: inspecting digital tablet and nodding
        npc.rightArm.rotation.x = 0.45 + Math.sin(t * 3) * 0.12;
      } else if (npc.id === 'dave' && npc.rightArm) {
        // Dave: Checking delivery cargo sheet
        npc.rightArm.rotation.x = 0.35 + Math.cos(t * 2.8) * 0.1;
      }
    }

    // 2. Dining Patrons: Gentle head tilt & conversation
    for (let i = 0; i < this.patrons.length; i++) {
      const patron = this.patrons[i];
      const nod = Math.sin(t * 2.2 + i * 1.5) * 0.12;
      patron.headGroup.rotation.x = nod;
      patron.headGroup.rotation.y = Math.sin(t * 1.4 + i) * 0.15;
    }
  }

  private updateEnvironmentalFX(dt: number, t: number) {
    // 1. Spinning Ceiling Fans
    for (const fan of this.ceilingFans) {
      fan.rotation.y += dt * 3.6;
    }

    // 2. Flickering Commercial Gas Stove Flame
    if (this.stoveFlameLight) {
      this.stoveFlameLight.intensity = 2.2 + Math.sin(t * 16) * 0.5 + Math.cos(t * 27) * 0.3;
    }

    // 3. Steam Particles Rising from Cooking Pots
    if (this.kitchenSteamParticles) {
      const pos = this.kitchenSteamParticles.geometry.attributes.position as THREE.BufferAttribute;
      const count = pos.count;
      for (let i = 0; i < count; i++) {
        let y = pos.getY(i) + dt * 1.1;
        let x = pos.getX(i) + Math.sin(t * 3 + i) * 0.015;
        if (y > 4.6) {
          y = 2.1;
          x = -17 + (Math.random() - 0.5) * 3.5;
        }
        pos.setY(i, y);
        pos.setX(i, x);
      }
      pos.needsUpdate = true;
    }

    // 4. Steam Particles Rising from Espresso Bar
    if (this.espressoSteamParticles) {
      const pos = this.espressoSteamParticles.geometry.attributes.position as THREE.BufferAttribute;
      const count = pos.count;
      for (let i = 0; i < count; i++) {
        let y = pos.getY(i) + dt * 0.9;
        let x = pos.getX(i) + Math.cos(t * 2.5 + i) * 0.012;
        if (y > 4.2) {
          y = 2.5;
          x = 19 + (Math.random() - 0.5) * 0.8;
        }
        pos.setY(i, y);
        pos.setX(i, x);
      }
      pos.needsUpdate = true;
    }
  }

  private updateCamera(_dt: number) {
    const targetCamPos = new THREE.Vector3(
      this.player.x,
      this.player.y + this.cameraOffset.y,
      this.player.z + this.cameraOffset.z
    );

    this.camera.position.lerp(targetCamPos, 0.12);
    this.cameraLookTarget.set(this.player.x, this.player.y + 1.6, this.player.z - 2.0);
    this.camera.lookAt(this.cameraLookTarget);
  }

  private checkProximities() {
    let closestNPC: NPC3D | null = null;
    let closestNPCDist = 4.2;

    for (const npc of this.npcs) {
      const dx = this.player.x - npc.x;
      const dz = this.player.z - npc.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < closestNPCDist) {
        closestNPC = npc;
        closestNPCDist = dist;
      }
    }

    let closestStation: Station3D | null = null;
    let closestStationDist = 999;

    for (const st of this.stations) {
      const dx = this.player.x - st.x;
      const dz = this.player.z - st.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < st.radius && dist < closestStationDist) {
        closestStation = st;
        closestStationDist = dist;
      }
    }

    const changed = closestNPC !== this.nearbyNPC || closestStation !== this.nearbyStation;
    this.nearbyNPC = closestNPC;
    this.nearbyStation = closestStation;

    if (changed) {
      this.renderUI();
    }
  }

  public interact() {
    const distToStation = this.nearbyStation
      ? Math.hypot(this.player.x - this.nearbyStation.x, this.player.z - this.nearbyStation.z)
      : 999;
    const distToNPC = this.nearbyNPC
      ? Math.hypot(this.player.x - this.nearbyNPC.x, this.player.z - this.nearbyNPC.z)
      : 999;

    // 1. If closer to Station, prioritize Station interaction
    if (this.nearbyStation && distToStation <= distToNPC) {
      const st = this.nearbyStation;
      if (st.id === 'exit-door') {
        this.audio?.playTalkChime();
        this.onExit?.(this.totalScoreEarned, this.isCompleted);
        return;
      }

      if (st.id === 'payroll-desk') {
        st.used = true;
        this.isCompleted = true;
        this.totalScoreEarned += 1000;
        this.statusMessage = '★ PAYROLL RUN COMPLETE! 100+ Restaurant Staff Paid under Modern Award (+1,000 pts)';
        this.statusTimer = 4.0;
        this.audio?.playVictory();
        this.renderUI();
        return;
      }

      if (st.id === 'tasting-bench') {
        st.used = true;
        this.totalScoreEarned += 500;
        this.onHealPlayer?.();
        this.statusMessage = "★ CHEF'S SPECIAL TASTED! Vivek fully restored to 100% HP! (+500 pts)";
        this.statusTimer = 4.0;
        this.audio?.playCookingSizzle();
        this.renderUI();
        return;
      }

      if (st.id === 'espresso-machine') {
        st.used = true;
        this.totalScoreEarned += 300;
        this.player.speed = 15.0; // Boosted sprint speed
        this.statusMessage = '☕ DOUBLE ESPRESSO CONSUMED! Sprint Speed +40%! (+300 pts)';
        this.statusTimer = 4.0;
        this.audio?.playCoffeeBrew();
        this.renderUI();
        return;
      }
    }

    // 2. Talk to nearby NPC
    if (this.nearbyNPC) {
      const npc = this.nearbyNPC;
      const speech = npc.dialogues[npc.dialogueIndex];
      npc.dialogueIndex = (npc.dialogueIndex + 1) % npc.dialogues.length;
      this.activeDialogue = { npc, text: speech };
      this.audio?.playTalkChime();
      this.renderUI();
      return;
    }
  }

  public dismissDialogue() {
    this.activeDialogue = null;
    this.renderUI();
  }

  private renderUI() {
    if (!this.uiOverlay) return;

    let html = `
      <div style="position: absolute; top: 12px; left: 16px; background: rgba(10, 15, 26, 0.88); border: 2px solid #00f0ff; padding: 10px 14px; border-radius: 8px; color: #fff; font-size: 0.72rem; box-shadow: 0 4px 20px rgba(0,0,0,0.6); pointer-events: auto;">
        <div style="color: #00f0ff; font-weight: 800; font-size: 0.8rem; margin-bottom: 4px;">
          🍽️ RASHAYS RESTAURANT & HQ (2015-18) [3D WORLD]
        </div>
        <div style="color: #94a3b8; font-size: 0.65rem;">
          WASD/Arrows: Walk | Space: Jump | E / Enter: Interact | ESC: Exit
        </div>
      </div>

      <button id="rashays-3d-exit-btn" style="position: absolute; top: 12px; right: 16px; background: rgba(239, 68, 68, 0.9); border: 2px solid #fff; color: #fff; padding: 8px 14px; border-radius: 6px; font-weight: 800; font-size: 0.72rem; cursor: pointer; pointer-events: auto; box-shadow: 0 4px 15px rgba(239,68,68,0.4);" title="Return to Arcade Street (ESC)">
        🚪 Exit to Street (ESC)
      </button>
    `;

    // Status Banner Toast
    if (this.statusMessage) {
      html += `
        <div style="position: absolute; top: 68px; left: 50%; transform: translateX(-50%); background: rgba(16, 185, 129, 0.95); border: 2px solid #fff; padding: 10px 20px; border-radius: 8px; color: #fff; font-size: 0.75rem; font-weight: 800; text-align: center; box-shadow: 0 6px 25px rgba(0,0,0,0.7); pointer-events: auto;">
          ${this.statusMessage}
        </div>
      `;
    }

    // Interaction Prompt on Screen Bottom
    if (this.nearbyNPC && !this.activeDialogue) {
      html += `
        <div style="position: absolute; bottom: 24px; left: 50%; transform: translateX(-50%); background: rgba(15, 23, 42, 0.92); border: 2px solid ${this.nearbyNPC.color}; padding: 10px 20px; border-radius: 20px; color: #fff; font-size: 0.75rem; text-align: center; box-shadow: 0 0 16px ${this.nearbyNPC.color}66; pointer-events: auto;">
          <span style="color: ${this.nearbyNPC.color}; font-weight: 800;">[E / TAP]</span> Talk to ${this.nearbyNPC.name} (${this.nearbyNPC.role})
        </div>
      `;
    } else if (this.nearbyStation && !this.activeDialogue) {
      html += `
        <div style="position: absolute; bottom: 24px; left: 50%; transform: translateX(-50%); background: rgba(15, 23, 42, 0.92); border: 2px solid ${this.nearbyStation.color}; padding: 10px 20px; border-radius: 20px; color: #fff; font-size: 0.75rem; text-align: center; box-shadow: 0 0 16px ${this.nearbyStation.color}66; pointer-events: auto;">
          <span style="color: ${this.nearbyStation.color}; font-weight: 800;">[E / TAP]</span> ${this.nearbyStation.actionText}
        </div>
      `;
    }

    // Active Dialogue Card Overlay
    if (this.activeDialogue) {
      const { npc, text } = this.activeDialogue;
      html += `
        <div style="position: absolute; bottom: 30px; left: 50%; transform: translateX(-50%); width: 88%; max-width: 640px; background: rgba(10, 15, 26, 0.96); border: 2px solid ${npc.color}; border-radius: 12px; padding: 18px 22px; box-shadow: 0 10px 35px rgba(0,0,0,0.8); pointer-events: auto; color: #fff;">
          <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 10px; border-bottom: 1px solid rgba(255,255,255,0.15); padding-bottom: 8px;">
            <span style="font-size: 1.6rem;">${npc.avatar}</span>
            <div>
              <div style="color: ${npc.color}; font-weight: 800; font-size: 0.82rem;">${npc.name}</div>
              <div style="color: #94a3b8; font-size: 0.65rem;">${npc.role}</div>
            </div>
            <button id="rashays-3d-close-dialogue" style="margin-left: auto; background: none; border: 1px solid rgba(255,255,255,0.3); color: #fff; padding: 4px 8px; border-radius: 4px; cursor: pointer;">✕</button>
          </div>
          <div style="font-size: 0.72rem; line-height: 1.5; color: #f1f5f9; margin-bottom: 12px;">
            "${text}"
          </div>
          <div style="text-align: right;">
            <button id="rashays-3d-next-dialogue" style="background: ${npc.color}; border: none; color: #fff; padding: 6px 14px; border-radius: 6px; font-weight: 800; font-size: 0.68rem; cursor: pointer;">
              Next / Dismiss [E]
            </button>
          </div>
        </div>
      `;
    }

    this.uiOverlay.innerHTML = html;

    // Bind UI button listeners
    document.getElementById('rashays-3d-exit-btn')?.addEventListener('click', () => {
      this.onExit?.(this.totalScoreEarned, this.isCompleted);
    });

    document.getElementById('rashays-3d-close-dialogue')?.addEventListener('click', () => {
      this.dismissDialogue();
    });

    document.getElementById('rashays-3d-next-dialogue')?.addEventListener('click', () => {
      this.dismissDialogue();
    });
  }

  public render() {
    this.renderer.render(this.scene, this.camera);
  }

  public handleResize() {
    if (!this.container) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w === 0 || h === 0) return;

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public reset() {
    this.player.x = 0;
    this.player.y = 0;
    this.player.z = 14;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.rotationY = 0;
    this.activeDialogue = null;
    this.statusMessage = null;
    this.renderUI();
  }

  public destroy() {
    this.renderer.dispose();
    if (this.canvas.parentElement) {
      this.canvas.parentElement.removeChild(this.canvas);
    }
    if (this.uiOverlay && this.uiOverlay.parentElement) {
      this.uiOverlay.parentElement.removeChild(this.uiOverlay);
    }
  }
}
