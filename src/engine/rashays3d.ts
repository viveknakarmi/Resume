/**
 * rashays3d.ts
 *
 * Immersive 3D Workplace World for RASHAYS Dining & Franchise HQ (2015-18).
 * Powered by Three.js WebGL.
 * Features:
 * - Full 3D interior architecture: Reception Lobby, Main Dining Area,
 *   Central Production Kitchen, Finance & Payroll Office, and Espresso Coffee Bar.
 * - Articulated 3D Double Dragon Hero (Vivek) with iconic red headband,
 *   blue vest, third-person follow camera, and walking/jumping animations.
 * - 4 Staff NPCs with 3D models and interactive dialogue:
 *   - Head Chef Marco (Commercial Kitchen)
 *   - Franchise Ops Manager Sarah (Finance Office)
 *   - Logistics Supervisor Dave (Logistics Desk)
 *   - Receptionist Chloe (Front Desk)
 * - Interactive Stations:
 *   - Vivek's Payroll Workstation (100+ Staff Pay Run Automation, +1000 pts)
 *   - Chef's Tasting Bench (Restores full HP + 500 pts)
 *   - Franchise Freight Logistics Board (+500 pts)
 *   - Espresso Machine (Speed Boost + 300 pts)
 *   - Glass Exit Doors (Return to Arcade Street)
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

  // 3D Player Meshes & Physics
  public playerGroup: THREE.Group;
  public headMesh!: THREE.Mesh;
  public headbandMesh!: THREE.Mesh;
  public headbandTails!: THREE.Group;
  public torsoMesh!: THREE.Mesh;
  public leftArm!: THREE.Group;
  public rightArm!: THREE.Group;
  public leftLeg!: THREE.Group;
  public rightLeg!: THREE.Group;

  public player = {
    x: 0,
    y: 0,
    z: 14, // Starts near the front entrance
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 10.5,
    rotationY: Math.PI,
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

  // Entities
  public npcs: NPC3D[] = [];
  public stations: Station3D[] = [];

  // Third-person camera settings
  private cameraOffset = new THREE.Vector3(0, 4.2, 7.8);
  private cameraLookTarget = new THREE.Vector3();

  constructor(container: HTMLElement, audio?: RetroChiptuneAudio) {
    this.container = container;
    this.audio = audio;

    // 1. Scene & Warm Ambient Atmosphere
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0e111a);
    this.scene.fog = new THREE.FogExp2(0x0e111a, 0.012);

    // 2. Camera
    const aspect = container.clientWidth / container.clientHeight || 16 / 9;
    this.camera = new THREE.PerspectiveCamera(55, aspect, 0.1, 500);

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

    // 5. Build Environment, Lighting, Hero, and NPCs
    this.setupLighting();
    this.setupArchitecture();
    this.playerGroup = this.createHeroMesh();
    this.scene.add(this.playerGroup);
    this.setupNPCs();
    this.setupStations();

    // 6. Resize listener
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', () => this.handleResize());
    }

    this.renderUI();
  }

  private setupLighting() {
    // Warm ambient light simulating indoor hospitality spotlights
    const amb = new THREE.AmbientLight(0xfff5ea, 0.9);
    this.scene.add(amb);

    // Key directional light casting soft shadows
    const dir = new THREE.DirectionalLight(0xffeedd, 1.4);
    dir.position.set(15, 25, 20);
    dir.castShadow = true;
    dir.shadow.mapSize.width = 1024;
    dir.shadow.mapSize.height = 1024;
    this.scene.add(dir);

    // Kitchen warm flame & prep point lights
    const kitchenLight = new THREE.PointLight(0xff9933, 2.5, 18, 1.2);
    kitchenLight.position.set(-14, 5, -10);
    this.scene.add(kitchenLight);

    // Reception neon cyan point light
    const receptionLight = new THREE.PointLight(0x00f0ff, 2.2, 16, 1.2);
    receptionLight.position.set(0, 5, 8);
    this.scene.add(receptionLight);

    // Office warm daylight lamp
    const officeLight = new THREE.PointLight(0x60a5fa, 2.0, 16, 1.2);
    officeLight.position.set(14, 5, -8);
    this.scene.add(officeLight);
  }

  private setupArchitecture() {
    // 1. Flooring (Polished wood restaurant floor)
    const floorGeo = new THREE.PlaneGeometry(54, 44);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x271e16,
      roughness: 0.45,
      metalness: 0.1,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Decorative restaurant carpet runner in dining hallway
    const runnerGeo = new THREE.PlaneGeometry(8, 38);
    const runnerMat = new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      roughness: 0.85,
    });
    const runner = new THREE.Mesh(runnerGeo, runnerMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, 0.01, -2);
    runner.receiveShadow = true;
    this.scene.add(runner);

    // 2. Perimeter Walls
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x181e2b, roughness: 0.8 });
    const wallH = 7.5;

    // North Wall (Back Kitchen & Office)
    const northGeo = new THREE.BoxGeometry(54, wallH, 1);
    const northWall = new THREE.Mesh(northGeo, wallMat);
    northWall.position.set(0, wallH / 2, -22);
    this.scene.add(northWall);

    // South Wall (Front Entrance with Glass Doorway)
    const southLeftGeo = new THREE.BoxGeometry(22, wallH, 1);
    const southLeft = new THREE.Mesh(southLeftGeo, wallMat);
    southLeft.position.set(-16, wallH / 2, 20);
    this.scene.add(southLeft);

    const southRightGeo = new THREE.BoxGeometry(22, wallH, 1);
    const southRight = new THREE.Mesh(southRightGeo, wallMat);
    southRight.position.set(16, wallH / 2, 20);
    this.scene.add(southRight);

    // Double Glass Entrance Doors
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      roughness: 0.1,
      metalness: 0.8,
    });
    const glassGeo = new THREE.BoxGeometry(8, wallH - 1, 0.4);
    const glassDoor = new THREE.Mesh(glassGeo, glassMat);
    glassDoor.position.set(0, (wallH - 1) / 2, 20);
    this.scene.add(glassDoor);

    // Exit floor marker mat
    const exitMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.6 });
    const exitMarker = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), exitMat);
    exitMarker.rotation.x = -Math.PI / 2;
    exitMarker.position.set(0, 0.02, 17);
    this.scene.add(exitMarker);

    // West Wall
    const westGeo = new THREE.BoxGeometry(1, wallH, 44);
    const westWall = new THREE.Mesh(westGeo, wallMat);
    westWall.position.set(-27, wallH / 2, -1);
    this.scene.add(westWall);

    // East Wall
    const eastGeo = new THREE.BoxGeometry(1, wallH, 44);
    const eastWall = new THREE.Mesh(eastGeo, wallMat);
    eastWall.position.set(27, wallH / 2, -1);
    this.scene.add(eastWall);

    // 3. Zone Partition Walls
    // Kitchen divider (West side: X = -8, Z = -22 to -6)
    const kitchenDivider = new THREE.Mesh(new THREE.BoxGeometry(0.8, wallH, 16), wallMat);
    kitchenDivider.position.set(-8, wallH / 2, -14);
    kitchenDivider.castShadow = true;
    this.scene.add(kitchenDivider);

    // Finance Office divider (East side: X = 8, Z = -22 to -6)
    const officeDivider = new THREE.Mesh(new THREE.BoxGeometry(0.8, wallH, 16), wallMat);
    officeDivider.position.set(8, wallH / 2, -14);
    officeDivider.castShadow = true;
    this.scene.add(officeDivider);

    // 4. Glowing 3D Neon "RASHAYS DINING & HQ" Sign
    const signGroup = new THREE.Group();
    signGroup.position.set(0, 5.8, -21.4);

    const signBack = new THREE.Mesh(
      new THREE.BoxGeometry(14, 2.2, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x090d16 })
    );
    signGroup.add(signBack);

    const neonTextMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const neonPlate = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.6, 0.45), neonTextMat);
    signGroup.add(neonPlate);
    this.scene.add(signGroup);

    // 5. Furniture & Props
    this.setupFurniture();
  }

  private setupFurniture() {
    // Reception Counter Desk (Z = 10, X = -3 to 3)
    const deskMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    const recDesk = new THREE.Mesh(new THREE.BoxGeometry(7, 1.8, 2.2), deskMat);
    recDesk.position.set(0, 0.9, 10);
    recDesk.castShadow = true;
    recDesk.receiveShadow = true;
    this.scene.add(recDesk);

    // Dining Tables with Chairs (Dining area in central/south room)
    const tableMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.6 });
    const chairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

    const diningTablePositions = [
      { x: -5, z: 2 },
      { x: 5, z: 2 },
      { x: -5, z: -4 },
      { x: 5, z: -4 },
    ];

    for (const pos of diningTablePositions) {
      const table = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.4, 16), tableMat);
      table.position.set(pos.x, 0.7, pos.z);
      table.castShadow = true;
      this.scene.add(table);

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

    // Commercial Kitchen Benches (West Kitchen Area, X = -18 to -10, Z = -18 to -8)
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 });
    const kitchenIsland = new THREE.Mesh(new THREE.BoxGeometry(6, 1.6, 3), steelMat);
    kitchenIsland.position.set(-17, 0.8, -14);
    kitchenIsland.castShadow = true;
    this.scene.add(kitchenIsland);

    // Commercial Cooking Range with glowing burners
    const stove = new THREE.Mesh(new THREE.BoxGeometry(5, 1.6, 2.2), steelMat);
    stove.position.set(-17, 0.8, -20);
    stove.castShadow = true;
    this.scene.add(stove);

    // Cooking Pots
    const potMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9, roughness: 0.2 });
    for (let i = -1.5; i <= 1.5; i += 1.5) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.5, 12), potMat);
      pot.position.set(-17 + i, 1.85, -20);
      this.scene.add(pot);
    }

    // Finance & Payroll Desks (East Office Area, X = 10 to 22, Z = -18 to -8)
    const officeDesk1 = new THREE.Mesh(new THREE.BoxGeometry(6, 1.4, 2.8), deskMat);
    officeDesk1.position.set(17, 0.7, -14);
    officeDesk1.castShadow = true;
    this.scene.add(officeDesk1);

    // Dual Glowing Monitors for Vivek's Payroll Station
    const monitorMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    const monitor1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.1), monitorMat);
    monitor1.position.set(16.2, 1.8, -14);
    this.scene.add(monitor1);

    const monitor2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.1), monitorMat);
    monitor2.position.set(17.8, 1.8, -14);
    this.scene.add(monitor2);

    // Coffee & Espresso Bar (Z = 6, X = 18)
    const barMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 });
    const coffeeBar = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.8, 2.5), barMat);
    coffeeBar.position.set(19, 0.9, 6);
    coffeeBar.castShadow = true;
    this.scene.add(coffeeBar);

    // Stainless Espresso Machine
    const espressoMachine = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 1.2), steelMat);
    espressoMachine.position.set(19, 2.4, 6);
    this.scene.add(espressoMachine);
  }

  private createHeroMesh(): THREE.Group {
    const hero = new THREE.Group();
    hero.position.set(this.player.x, this.player.y, this.player.z);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
    const headbandMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
    const blueVestMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 });
    const beltMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.7 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const wrapMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });

    // 1. Torso (Blue Martial Arts Vest)
    const torsoGeo = new THREE.BoxGeometry(0.85, 1.1, 0.48);
    this.torsoMesh = new THREE.Mesh(torsoGeo, blueVestMat);
    this.torsoMesh.position.y = 1.65;
    this.torsoMesh.castShadow = true;
    hero.add(this.torsoMesh);

    // V-neck bare chest patch
    const chestGeo = new THREE.BoxGeometry(0.38, 0.65, 0.1);
    const chest = new THREE.Mesh(chestGeo, skinMat);
    chest.position.set(0, 0.22, 0.21);
    this.torsoMesh.add(chest);

    // Black belt around waist
    const beltGeo = new THREE.BoxGeometry(0.88, 0.22, 0.52);
    const belt = new THREE.Mesh(beltGeo, beltMat);
    belt.position.set(0, -0.45, 0);
    this.torsoMesh.add(belt);

    // Red knot
    const knotGeo = new THREE.BoxGeometry(0.24, 0.26, 0.12);
    const knot = new THREE.Mesh(knotGeo, headbandMat);
    knot.position.set(0, -0.45, 0.25);
    this.torsoMesh.add(knot);

    // 2. Head with Spiky Brawler Hair
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.52, 0);

    const faceGeo = new THREE.BoxGeometry(0.55, 0.58, 0.52);
    this.headMesh = new THREE.Mesh(faceGeo, skinMat);
    this.headMesh.castShadow = true;
    headGroup.add(this.headMesh);

    // Spiky Hair Top
    const hairGeo = new THREE.BoxGeometry(0.62, 0.45, 0.6);
    const hairTop = new THREE.Mesh(hairGeo, hairMat);
    hairTop.position.set(0, 0.22, -0.04);
    headGroup.add(hairTop);

    // Hair Spikes
    for (let i = -2; i <= 2; i++) {
      const spikeGeo = new THREE.ConeGeometry(0.12, 0.35, 4);
      const spike = new THREE.Mesh(spikeGeo, hairMat);
      spike.rotation.x = -0.3;
      spike.rotation.z = -i * 0.2;
      spike.position.set(i * 0.12, 0.44, -0.1);
      headGroup.add(spike);
    }

    // 3. ICONIC RED HEADBAND ACROSS FOREHEAD
    const headbandGeo = new THREE.BoxGeometry(0.59, 0.16, 0.55);
    this.headbandMesh = new THREE.Mesh(headbandGeo, headbandMat);
    this.headbandMesh.position.set(0, 0.05, 0);
    headGroup.add(this.headbandMesh);

    // Fluttering Ribbon Tails
    this.headbandTails = new THREE.Group();
    this.headbandTails.position.set(0, 0.05, -0.3);

    const tailGeo1 = new THREE.BoxGeometry(0.1, 0.14, 0.45);
    const tail1 = new THREE.Mesh(tailGeo1, headbandMat);
    tail1.position.set(-0.08, -0.1, -0.18);
    tail1.rotation.y = 0.3;
    this.headbandTails.add(tail1);

    const tailGeo2 = new THREE.BoxGeometry(0.1, 0.14, 0.55);
    const tail2 = new THREE.Mesh(tailGeo2, headbandMat);
    tail2.position.set(0.08, -0.14, -0.22);
    tail2.rotation.y = -0.2;
    this.headbandTails.add(tail2);

    headGroup.add(this.headbandTails);
    hero.add(headGroup);

    // 4. Arms & White Wrist Wraps
    this.leftArm = this.createArm(skinMat, wrapMat, true);
    this.leftArm.position.set(0.55, 2.1, 0);
    hero.add(this.leftArm);

    this.rightArm = this.createArm(skinMat, wrapMat, false);
    this.rightArm.position.set(-0.55, 2.1, 0);
    hero.add(this.rightArm);

    // 5. Legs & Boots
    this.leftLeg = this.createLeg(pantsMat, bootMat);
    this.leftLeg.position.set(0.24, 1.1, 0);
    hero.add(this.leftLeg);

    this.rightLeg = this.createLeg(pantsMat, bootMat);
    this.rightLeg.position.set(-0.24, 1.1, 0);
    hero.add(this.rightLeg);

    return hero;
  }

  private createArm(skinMat: THREE.Material, wrapMat: THREE.Material, isLeft: boolean): THREE.Group {
    const armGroup = new THREE.Group();

    // Shoulder & Bicep
    const bicepGeo = new THREE.BoxGeometry(0.28, 0.52, 0.28);
    const bicep = new THREE.Mesh(bicepGeo, skinMat);
    bicep.position.y = -0.25;
    bicep.castShadow = true;
    armGroup.add(bicep);

    // Forearm with White Wraps
    const forearmGeo = new THREE.BoxGeometry(0.3, 0.52, 0.3);
    const forearm = new THREE.Mesh(forearmGeo, wrapMat);
    forearm.position.y = -0.65;
    forearm.castShadow = true;
    armGroup.add(forearm);

    // Fist
    const fistGeo = new THREE.BoxGeometry(0.28, 0.26, 0.28);
    const fist = new THREE.Mesh(fistGeo, skinMat);
    fist.position.y = -0.88;
    armGroup.add(fist);

    armGroup.rotation.x = 0.25;
    armGroup.rotation.z = isLeft ? -0.15 : 0.15;
    return armGroup;
  }

  private createLeg(pantsMat: THREE.Material, bootMat: THREE.Material): THREE.Group {
    const legGroup = new THREE.Group();

    const thighGeo = new THREE.BoxGeometry(0.32, 0.55, 0.32);
    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.position.y = -0.25;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const calfGeo = new THREE.BoxGeometry(0.28, 0.55, 0.28);
    const calf = new THREE.Mesh(calfGeo, pantsMat);
    calf.position.y = -0.72;
    calf.castShadow = true;
    legGroup.add(calf);

    const bootGeo = new THREE.BoxGeometry(0.32, 0.28, 0.52);
    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.position.set(0, -1.0, 0.08);
    boot.castShadow = true;
    legGroup.add(boot);

    return legGroup;
  }

  private createCharacterNPC(outfitColor: number, hatType: 'chef' | 'none' = 'none'): THREE.Group {
    const npcGroup = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.65 });
    const clothMat = new THREE.MeshStandardMaterial({ color: outfitColor, roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.1, 0.48), clothMat);
    torso.position.y = 1.65;
    torso.castShadow = true;
    npcGroup.add(torso);

    // Head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.58, 0.52), skinMat);
    head.position.y = 2.52;
    head.castShadow = true;
    npcGroup.add(head);

    // Hair
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.3, 0.55), hairMat);
    hair.position.set(0, 2.75, -0.02);
    npcGroup.add(hair);

    // Chef Hat
    if (hatType === 'chef') {
      const hatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
      const toque = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.32, 0.6, 12), hatMat);
      toque.position.set(0, 3.05, 0);
      npcGroup.add(toque);
    }

    // Legs
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.1, 0.32), pantsMat);
    leftLeg.position.set(0.24, 0.55, 0);
    npcGroup.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.1, 0.32), pantsMat);
    rightLeg.position.set(-0.24, 0.55, 0);
    npcGroup.add(rightLeg);

    // Proximity Beacon Ring on Floor
    const ringGeo = new THREE.RingGeometry(1.6, 1.8, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    npcGroup.add(ring);

    return npcGroup;
  }

  private setupNPCs() {
    // 1. Head Chef Marco in Central Kitchen (West)
    const marcoMesh = this.createCharacterNPC(0xb91c1c, 'chef');
    marcoMesh.position.set(-14, 0, -11);
    this.scene.add(marcoMesh);
    this.npcs.push({
      id: 'marco',
      name: 'Chef Marco',
      role: 'Head Chef & Kitchen Director',
      avatar: '👨‍🍳',
      color: '#ef4444',
      x: -14,
      z: -11,
      group: marcoMesh,
      dialogueIndex: 0,
      dialogues: [
        "Welcome to the central kitchen, Vivek! Our 30 franchise stores go through 10,000kg of pasta weekly.",
        "Your food costing templates saved us 4.2% on bulk dairy & poultry purchasing across NSW!",
        "Take a fresh tasting plate from the bench right here—it will restore your full HP!",
      ],
    });

    // 2. Receptionist Chloe at Front Desk
    const chloeMesh = this.createCharacterNPC(0xf43f5e, 'none');
    chloeMesh.position.set(0, 0, 7.5);
    this.scene.add(chloeMesh);
    this.npcs.push({
      id: 'chloe',
      name: 'Chloe',
      role: 'HQ Receptionist',
      avatar: '👩‍💼',
      color: '#f43f5e',
      x: 0,
      z: 7.5,
      group: chloeMesh,
      dialogueIndex: 0,
      dialogues: [
        "Hi Vivek! Liverpool and Penrith store franchisees called about the updated rostering schedules.",
        "They love how automated penalty rates and weekend shift differentials are now calculated effortlessly!",
        "Make sure to check your dual-monitor workstation in the Finance office before heading out.",
      ],
    });

    // 3. Franchise Ops Manager Sarah in Finance Office
    const sarahMesh = this.createCharacterNPC(0x3b82f6, 'none');
    sarahMesh.position.set(13, 0, -11);
    this.scene.add(sarahMesh);
    this.npcs.push({
      id: 'sarah',
      name: 'Sarah',
      role: 'Franchise Operations Manager',
      avatar: '📊',
      color: '#3b82f6',
      x: 13,
      z: -11,
      group: sarahMesh,
      dialogueIndex: 0,
      dialogues: [
        "Vivek, your KPI labor efficiency dashboard is live across all executive tablets today.",
        "Store labor cost variance dropped under 1.8% for the first time in company history!",
        "Our regional audits are completely streamlined thanks to your automated reconciliations.",
      ],
    });

    // 4. Logistics Supervisor Dave
    const daveMesh = this.createCharacterNPC(0x10b981, 'none');
    daveMesh.position.set(20, 0, -11);
    this.scene.add(daveMesh);
    this.npcs.push({
      id: 'dave',
      name: 'Dave',
      role: 'Logistics Supervisor',
      avatar: '📦',
      color: '#10b981',
      x: 20,
      z: -11,
      group: daveMesh,
      dialogueIndex: 0,
      dialogues: [
        "Freight dispatches for ACT and regional NSW franchises are packed and loaded, Vivek.",
        "Your delivery routing model reduced pallet transit delays by 35% this quarter!",
      ],
    });
  }

  private setupStations() {
    const createStationMesh = (color: number): THREE.Group => {
      const grp = new THREE.Group();
      const ringGeo = new THREE.RingGeometry(1.8, 2.1, 24);
      const ringMat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      grp.add(ring);

      const beaconGeo = new THREE.CylinderGeometry(0.1, 0.1, 3.5, 8);
      const beaconMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35 });
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.y = 1.75;
      grp.add(beacon);

      return grp;
    };

    // 1. Vivek's Payroll Workstation (Finance Office: 17, -14)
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

    // 2. Chef Marco's Tasting Bench (Kitchen: -16, -14)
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

    // 3. Espresso Machine (Coffee Bar: 19, 6)
    const coffeeGrp = createStationMesh(0xd97706);
    coffeeGrp.position.set(19, 0, 4.5);
    this.scene.add(coffeeGrp);
    this.stations.push({
      id: 'espresso-machine',
      title: 'Espresso Bar Coffee Machine',
      actionText: 'Brew Double Espresso Shot (Speed Boost)',
      x: 19,
      z: 4.5,
      radius: 3.2,
      color: '#d97706',
      used: false,
      mesh: coffeeGrp,
    });

    // 4. Glass Exit Doors (South Entrance: 0, 16.5)
    const exitGrp = createStationMesh(0x10b981);
    exitGrp.position.set(0, 0, 16.5);
    this.scene.add(exitGrp);
    this.stations.push({
      id: 'exit-door',
      title: 'Glass Double Exit Doors',
      actionText: 'Return to 2D Arcade Street',
      x: 0,
      z: 16.5,
      radius: 3.5,
      color: '#10b981',
      used: false,
      mesh: exitGrp,
    });
  }

  public update(dt: number, input: { left: boolean; right: boolean; up: boolean; down: boolean; jump?: boolean; punch?: boolean; kick?: boolean; special?: boolean }) {
    this.player.animTime += dt;

    if (this.statusTimer > 0) {
      this.statusTimer -= dt;
      if (this.statusTimer <= 0) {
        this.statusMessage = null;
        this.renderUI();
      }
    }

    // 1. Movement Calculations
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

    // 4. Follow Camera
    this.updateCamera(dt);

    // 5. Proximity Checks (NPCs and Stations)
    this.checkProximities();
  }

  private animateHero(_dt: number, isMoving: boolean) {
    const t = this.player.animTime;

    // Headband ribbon waving in air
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

      this.torsoMesh.position.y = 1.65 + Math.abs(Math.sin(t * 11)) * 0.1;
    } else {
      const bounce = Math.sin(t * 4) * 0.04;
      this.torsoMesh.position.y = 1.65 + bounce;

      this.leftArm.rotation.x = 0.35 + bounce * 0.3;
      this.rightArm.rotation.x = 0.35 + bounce * 0.3;
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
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
        this.player.speed = 15.0; // Boosted run speed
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
    this.player.rotationY = Math.PI;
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
