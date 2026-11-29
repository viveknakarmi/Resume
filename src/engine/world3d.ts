/**
 * world3d.ts
 * 
 * 3D Cyber City Game Mode powered by Three.js WebGL.
 * Features:
 * - Real-time 3D street with textured asphalt, glowing sidewalks, neon signs, and streetlamps
 * - Low-poly procedural Double Dragon martial artist hero (Vivek) with iconic red headband, blue vest, and white wraps
 * - Third-person follow camera with smooth tracking
 * - 3D character movement, jumping, and combat combos (punches, kicks, special spins)
 * - Proximity detection triggering sidebar career dossiers
 */

import * as THREE from 'three';
import { WorldLandmark, WORLD_LANDMARKS } from '../story/chapters';
import { RetroAudioSystem } from './audio';

export interface Player3DState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotationY: number;
  isGrounded: boolean;
  isAttacking: boolean;
  attackType: 'punch' | 'kick' | 'spin' | null;
  attackTime: number;
  animTime: number;
  hp: number;
  maxHp: number;
}

export class CyberWorld3D {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  public container: HTMLElement;
  public canvas: HTMLCanvasElement;
  public isRunning: boolean = false;

  // 3D Player Meshes
  public playerGroup: THREE.Group;
  public headMesh!: THREE.Mesh;
  public headbandMesh!: THREE.Mesh;
  public headbandTails!: THREE.Group;
  public torsoMesh!: THREE.Mesh;
  public leftArm!: THREE.Group;
  public rightArm!: THREE.Group;
  public leftLeg!: THREE.Group;
  public rightLeg!: THREE.Group;

  // Player Physics & Animation State
  public player: Player3DState = {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    rotationY: 0,
    isGrounded: true,
    isAttacking: false,
    attackType: null,
    attackTime: 0,
    animTime: 0,
    hp: 10,
    maxHp: 10,
  };

  // Landmark Meshes & Markers
  public landmarkMeshes: { landmark: WorldLandmark; group: THREE.Group; light: THREE.PointLight }[] = [];
  public onLandmarkNearby?: (landmark: WorldLandmark) => void;
  public activeLandmarkId: string | null = null;

  // Camera settings
  private cameraOffset = new THREE.Vector3(0, 3.8, 7.5);
  private cameraLookTarget = new THREE.Vector3();

  // Animation Frame
  private reqId: number | null = null;

  // Audio system reference
  private audio?: RetroAudioSystem;

  constructor(container: HTMLElement, audio?: RetroAudioSystem) {
    this.container = container;
    this.audio = audio;

    // 1. Scene & Atmospheric Cyber Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060814);
    this.scene.fog = new THREE.FogExp2(0x060814, 0.015);

    // 2. Camera
    const aspect = container.clientWidth / container.clientHeight || 16 / 9;
    this.camera = new THREE.PerspectiveCamera(55, aspect, 0.1, 1000);

    // 3. WebGL Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
    this.renderer.setPixelRatio(Math.min(dpr, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.canvas = this.renderer.domElement;
    this.canvas.id = 'webgl-3d-canvas';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.display = 'block';
    container.appendChild(this.canvas);

    // 4. Setup World Components
    this.setupLighting();
    this.setupEnvironment();
    this.playerGroup = this.createHeroMesh();
    this.scene.add(this.playerGroup);
    this.setupLandmarks();

    // Resize listener
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', () => this.handleResize());
    }
  }

  private setupLighting() {
    // Ambient moonlight
    const ambientLight = new THREE.AmbientLight(0x272b4d, 1.8);
    this.scene.add(ambientLight);

    // Directional rim/moon light
    const dirLight = new THREE.DirectionalLight(0x60a5fa, 2.4);
    dirLight.position.set(25, 45, 30);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 150;
    dirLight.shadow.camera.left = -50;
    dirLight.shadow.camera.right = 50;
    dirLight.shadow.camera.top = 40;
    dirLight.shadow.camera.bottom = -40;
    this.scene.add(dirLight);

    // Subtle upward ground bounce light
    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x0f172a, 0.8);
    this.scene.add(hemiLight);
  }

  private setupEnvironment() {
    // 1. Asphalt Road Plane (Z spans -10 to 10, X spans -50 to 350)
    const roadGeo = new THREE.PlaneGeometry(400, 20);
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x141620,
      roughness: 0.85,
      metalness: 0.1,
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(150, 0, 0);
    road.receiveShadow = true;
    this.scene.add(road);

    // 2. Yellow Double Center Lane Lines (Z = 0)
    const lineGeo = new THREE.PlaneGeometry(400, 0.35);
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

    const centerLine1 = new THREE.Mesh(lineGeo, lineMat);
    centerLine1.rotation.x = -Math.PI / 2;
    centerLine1.position.set(150, 0.01, -0.4);
    this.scene.add(centerLine1);

    const centerLine2 = new THREE.Mesh(lineGeo, lineMat);
    centerLine2.rotation.x = -Math.PI / 2;
    centerLine2.position.set(150, 0.01, 0.4);
    this.scene.add(centerLine2);

    // 3. Sidewalks & Raised 3D Curbs (North at Z = -10, South at Z = 10)
    const curbGeo = new THREE.BoxGeometry(400, 0.35, 12);
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x222634, roughness: 0.8 });

    // North sidewalk (Storefront side)
    const northSidewalk = new THREE.Mesh(curbGeo, curbMat);
    northSidewalk.position.set(150, 0.18, -16);
    northSidewalk.receiveShadow = true;
    this.scene.add(northSidewalk);

    // South sidewalk (Foreground side)
    const southSidewalk = new THREE.Mesh(curbGeo, curbMat);
    southSidewalk.position.set(150, 0.18, 16);
    southSidewalk.receiveShadow = true;
    this.scene.add(southSidewalk);

    // 4. Street Lamps along North sidewalk every 35 units
    for (let x = -20; x <= 320; x += 35) {
      this.createStreetLamp(x, -10.5);
    }

    // 5. Distant Cyberpunk Tenement Silhouettes
    for (let i = 0; i < 40; i++) {
      const w = 12 + (i % 5) * 4;
      const h = 25 + ((i * 17) % 45);
      const d = 15;
      const bgGeo = new THREE.BoxGeometry(w, h, d);
      const bgMat = new THREE.MeshBasicMaterial({ color: 0x090a16 });
      const bldg = new THREE.Mesh(bgGeo, bgMat);
      bldg.position.set(i * 10 - 30, h / 2, -35);
      this.scene.add(bldg);
    }
  }

  private createStreetLamp(x: number, z: number) {
    const lampGroup = new THREE.Group();
    lampGroup.position.set(x, 0, z);

    // Metal Pole
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 6, 8);
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
    const pole = new THREE.Mesh(poleGeo, metalMat);
    pole.position.y = 3;
    pole.castShadow = true;
    lampGroup.add(pole);

    // Curved Arm reaching over road
    const armGeo = new THREE.BoxGeometry(0.1, 0.1, 2.2);
    const arm = new THREE.Mesh(armGeo, metalMat);
    arm.position.set(0, 5.8, 1.1);
    lampGroup.add(arm);

    // Glowing Sodium Lamp Head
    const headGeo = new THREE.SphereGeometry(0.35, 12, 8);
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.set(0, 5.7, 2.1);
    lampGroup.add(head);

    // Point Light casting warm sodium pool on asphalt
    const pointLight = new THREE.PointLight(0xfef08a, 2.8, 18, 1.4);
    pointLight.position.set(0, 5.5, 2.1);
    pointLight.castShadow = true;
    lampGroup.add(pointLight);

    this.scene.add(lampGroup);
  }

  /**
   * Procedural Low-Poly 3D Double Dragon Martial Artist Hero
   * Complete with Spiky Hair, Red Headband, Royal Blue Vest, and White Wrist Wraps
   */
  private createHeroMesh(): THREE.Group {
    const hero = new THREE.Group();

    // Materials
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

    // Black belt around waist with red knot
    const beltGeo = new THREE.BoxGeometry(0.88, 0.22, 0.52);
    const belt = new THREE.Mesh(beltGeo, beltMat);
    belt.position.set(0, -0.45, 0);
    this.torsoMesh.add(belt);

    const knotGeo = new THREE.BoxGeometry(0.24, 0.26, 0.12);
    const knot = new THREE.Mesh(knotGeo, headbandMat);
    knot.position.set(0, -0.45, 0.25);
    this.torsoMesh.add(knot);

    // 2. Head with Spiky Brawler Hair
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.52, 0);

    const faceGeo = new THREE.BoxGeometry(0.55, 0.6, 0.52);
    this.headMesh = new THREE.Mesh(faceGeo, skinMat);
    this.headMesh.castShadow = true;
    headGroup.add(this.headMesh);

    // Spiky Hair Top & Sides
    const hairGeo = new THREE.BoxGeometry(0.62, 0.45, 0.6);
    const hairTop = new THREE.Mesh(hairGeo, hairMat);
    hairTop.position.set(0, 0.22, -0.04);
    headGroup.add(hairTop);

    // Individual Spikes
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

    // Fluttering Ribbon Tails behind head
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

    // 4. Arms & White Wrist Wraps (Left & Right)
    this.leftArm = this.createArm(skinMat, wrapMat, true);
    this.leftArm.position.set(0.55, 2.1, 0);
    hero.add(this.leftArm);

    this.rightArm = this.createArm(skinMat, wrapMat, false);
    this.rightArm.position.set(-0.55, 2.1, 0);
    hero.add(this.rightArm);

    // 5. Legs & Boots (Left & Right)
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
    const bicepGeo = new THREE.BoxGeometry(0.26, 0.48, 0.26);
    const bicep = new THREE.Mesh(bicepGeo, skinMat);
    bicep.position.y = -0.24;
    bicep.castShadow = true;
    armGroup.add(bicep);

    // Forearm with White Wrist Wrap
    const forearmGeo = new THREE.BoxGeometry(0.24, 0.46, 0.24);
    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.position.y = -0.62;
    forearm.castShadow = true;
    armGroup.add(forearm);

    // White Fighting Tape Wrap
    const wrapGeo = new THREE.BoxGeometry(0.27, 0.22, 0.27);
    const wrap = new THREE.Mesh(wrapGeo, wrapMat);
    wrap.position.y = -0.66;
    armGroup.add(wrap);

    // Fist
    const fistGeo = new THREE.BoxGeometry(0.28, 0.26, 0.28);
    const fist = new THREE.Mesh(fistGeo, skinMat);
    fist.position.y = -0.88;
    armGroup.add(fist);

    // Guard pose angle
    armGroup.rotation.x = 0.45;
    armGroup.rotation.z = isLeft ? -0.2 : 0.2;

    return armGroup;
  }

  private createLeg(pantsMat: THREE.Material, bootMat: THREE.Material): THREE.Group {
    const legGroup = new THREE.Group();

    // Thigh (Combat Trousers)
    const thighGeo = new THREE.BoxGeometry(0.32, 0.55, 0.32);
    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.position.y = -0.25;
    thigh.castShadow = true;
    legGroup.add(thigh);

    // Calf
    const calfGeo = new THREE.BoxGeometry(0.28, 0.55, 0.28);
    const calf = new THREE.Mesh(calfGeo, pantsMat);
    calf.position.y = -0.72;
    calf.castShadow = true;
    legGroup.add(calf);

    // Heavy Brawler Boot
    const bootGeo = new THREE.BoxGeometry(0.32, 0.28, 0.52);
    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.position.set(0, -1.0, 0.08);
    boot.castShadow = true;
    legGroup.add(boot);

    return legGroup;
  }

  private setupLandmarks() {
    // Map existing 2D landmarks to 3D buildings along the North sidewalk
    for (const lm of WORLD_LANDMARKS) {
      // Scale 2D X coordinate (0 to 3500) into 3D space (0 to 280)
      const posX = (lm.x / 3500) * 280 + 10;
      const posZ = -14;

      const bldgGroup = new THREE.Group();
      bldgGroup.position.set(posX, 0, posZ);

      // 1. Building Facade
      const bldgW = 12;
      const bldgH = 14;
      const bldgD = 10;
      const bldgGeo = new THREE.BoxGeometry(bldgW, bldgH, bldgD);
      const bldgMat = new THREE.MeshStandardMaterial({
        color: 0x111625,
        roughness: 0.8,
        metalness: 0.2,
      });
      const building = new THREE.Mesh(bldgGeo, bldgMat);
      building.position.y = bldgH / 2;
      building.castShadow = true;
      building.receiveShadow = true;
      bldgGroup.add(building);

      // 2. High-Tech Entrance Doorway
      const doorGeo = new THREE.BoxGeometry(4.5, 5.5, 0.6);
      const doorMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.8,
        roughness: 0.3,
      });
      const door = new THREE.Mesh(doorGeo, doorMat);
      door.position.set(0, 2.75, bldgD / 2 + 0.3);
      bldgGroup.add(door);

      // 3. Glowing Neon Marquee Billboard
      const signGeo = new THREE.BoxGeometry(11, 2.8, 0.4);
      const hexColor = parseInt(lm.color.replace('#', '0x'), 16);
      const signMat = new THREE.MeshStandardMaterial({
        color: hexColor,
        emissive: hexColor,
        emissiveIntensity: 0.75,
        roughness: 0.3,
      });
      const sign = new THREE.Mesh(signGeo, signMat);
      sign.position.set(0, 7.8, bldgD / 2 + 0.4);
      bldgGroup.add(sign);

      // 4. Ground Inspection Halo on Sidewalk
      const haloGeo = new THREE.RingGeometry(2.5, 3.2, 32);
      const haloMat = new THREE.MeshBasicMaterial({
        color: hexColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(0, 0.22, bldgD / 2 + 3.2);
      bldgGroup.add(halo);

      // 5. Point Light casting vibrant neon glow
      const neonLight = new THREE.PointLight(hexColor, 2.4, 16, 1.2);
      neonLight.position.set(0, 8, bldgD / 2 + 1.5);
      bldgGroup.add(neonLight);

      this.scene.add(bldgGroup);
      this.landmarkMeshes.push({ landmark: lm, group: bldgGroup, light: neonLight });
    }
  }

  public update(dt: number, input: { left: boolean; right: boolean; up: boolean; down: boolean; jump?: boolean; punch?: boolean; kick?: boolean; special?: boolean }) {
    this.player.animTime += dt;
    const moveSpeed = 12.0;

    // 1. 3D Movement Handling
    let moveX = 0;
    let moveZ = 0;

    if (input.left) moveX -= 1;
    if (input.right) moveX += 1;
    if (input.up) moveZ -= 1;
    if (input.down) moveZ += 1;

    const isMoving = moveX !== 0 || moveZ !== 0;

    if (isMoving) {
      // Normalize diagonal speed
      const len = Math.sqrt(moveX * moveX + moveZ * moveZ);
      moveX /= len;
      moveZ /= len;

      this.player.vx = moveX * moveSpeed;
      this.player.vz = moveZ * moveSpeed;

      // Rotate character towards movement direction
      const targetAngle = Math.atan2(moveX, moveZ);
      this.player.rotationY = THREE.MathUtils.lerp(this.player.rotationY, targetAngle, 0.2);
    } else {
      this.player.vx = 0;
      this.player.vz = 0;
    }

    // 2. 3D Jump Physics
    if (input.jump && this.player.isGrounded) {
      this.player.vy = 11.5;
      this.player.isGrounded = false;
      this.audio?.playJumpSound();
    }

    if (!this.player.isGrounded) {
      this.player.vy -= 28.0 * dt; // 3D gravity
      this.player.y += this.player.vy * dt;

      if (this.player.y <= 0) {
        this.player.y = 0;
        this.player.vy = 0;
        this.player.isGrounded = true;
      }
    }

    // 3. Combat Attacks
    if (input.punch && !this.player.isAttacking) {
      this.player.isAttacking = true;
      this.player.attackType = 'punch';
      this.player.attackTime = 0.28;
      this.audio?.playPunchSound();
    } else if (input.kick && !this.player.isAttacking) {
      this.player.isAttacking = true;
      this.player.attackType = 'kick';
      this.player.attackTime = 0.36;
      this.audio?.playKickSound();
    } else if (input.special && !this.player.isAttacking) {
      this.player.isAttacking = true;
      this.player.attackType = 'spin';
      this.player.attackTime = 0.55;
      this.audio?.playTone(740, 'sawtooth', 0.45, 0.25);
    }

    if (this.player.isAttacking) {
      this.player.attackTime -= dt;
      if (this.player.attackTime <= 0) {
        this.player.isAttacking = false;
        this.player.attackType = null;
      }
    }

    // Apply positions & clamp bounds on street
    this.player.x += this.player.vx * dt;
    this.player.z += this.player.vz * dt;

    // Clamp street bounds (X: 5 to 300, Z: -8 to 8)
    this.player.x = Math.max(5, Math.min(300, this.player.x));
    this.player.z = Math.max(-8, Math.min(8, this.player.z));

    this.playerGroup.position.set(this.player.x, this.player.y, this.player.z);
    this.playerGroup.rotation.y = this.player.rotationY;

    // 4. Procedural Mesh Animations
    this.animateHero(dt, isMoving);

    // 5. 3D Third-Person Camera Follow
    this.updateCamera(dt);

    // 6. Landmark Proximity Detection
    this.checkLandmarks();
  }

  private animateHero(_dt: number, isMoving: boolean) {
    const t = this.player.animTime;

    // Fluttering Red Headband Tails in the wind
    if (this.headbandTails) {
      const wave = Math.sin(t * 14) * 0.25;
      this.headbandTails.rotation.y = wave;
      this.headbandTails.rotation.x = Math.abs(wave) * 0.5;
    }

    if (this.player.isAttacking) {
      if (this.player.attackType === 'punch') {
        // Power punch forward extension
        this.rightArm.rotation.x = -1.4;
        this.rightArm.rotation.z = 0.1;
        this.leftArm.rotation.x = 0.6;
      } else if (this.player.attackType === 'kick') {
        // High Roundhouse kick
        this.rightLeg.rotation.x = -1.6;
        this.leftLeg.rotation.x = 0.2;
        this.leftArm.rotation.z = -0.8;
      } else if (this.player.attackType === 'spin') {
        // Tornado Special Spin
        this.playerGroup.rotation.y += 24 * 0.016;
        this.leftArm.rotation.z = -1.4;
        this.rightArm.rotation.z = 1.4;
      }
    } else if (!this.player.isGrounded) {
      // Jump Pose (arms up, knees tucked)
      this.leftArm.rotation.x = -0.8;
      this.rightArm.rotation.x = -0.8;
      this.leftLeg.rotation.x = -0.7;
      this.rightLeg.rotation.x = 0.4;
    } else if (isMoving) {
      // Running Cycle
      const runCycle = Math.sin(t * 12);
      this.leftLeg.rotation.x = runCycle * 0.75;
      this.rightLeg.rotation.x = -runCycle * 0.75;

      this.leftArm.rotation.x = -runCycle * 0.65;
      this.rightArm.rotation.x = runCycle * 0.65;

      this.torsoMesh.position.y = 1.65 + Math.abs(Math.sin(t * 12)) * 0.12;
    } else {
      // Idle Breathing Bounce
      const bounce = Math.sin(t * 5) * 0.05;
      this.torsoMesh.position.y = 1.65 + bounce;

      this.leftArm.rotation.x = 0.45 + bounce * 0.4;
      this.rightArm.rotation.x = 0.45 + bounce * 0.4;
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
    }
  }

  private updateCamera(_dt: number) {
    // Position camera behind and above character
    const targetCamPos = new THREE.Vector3(
      this.player.x,
      this.player.y + this.cameraOffset.y,
      this.player.z + this.cameraOffset.z
    );

    // Smooth lerp camera
    this.camera.position.lerp(targetCamPos, 0.1);

    // Look slightly ahead of character
    this.cameraLookTarget.set(this.player.x, this.player.y + 1.8, this.player.z - 2.5);
    this.camera.lookAt(this.cameraLookTarget);
  }

  private checkLandmarks() {
    for (const item of this.landmarkMeshes) {
      const dx = this.player.x - item.group.position.x;
      const dz = this.player.z - (item.group.position.z + 8);
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < 8.5) {
        if (this.activeLandmarkId !== item.landmark.id) {
          this.activeLandmarkId = item.landmark.id;
          item.light.intensity = 4.5;
          this.onLandmarkNearby?.(item.landmark);
        }
        return;
      } else {
        item.light.intensity = 2.4;
      }
    }
  }

  public teleportToLandmark(landmarkId: string) {
    const item = this.landmarkMeshes.find((m) => m.landmark.id === landmarkId);
    if (item) {
      this.player.x = item.group.position.x;
      this.player.z = 0;
      this.player.y = 0;
      this.player.vx = 0;
      this.player.vz = 0;
      this.camera.position.set(
        this.player.x,
        this.player.y + this.cameraOffset.y,
        this.player.z + this.cameraOffset.z
      );
    }
  }

  public render() {
    this.renderer.render(this.scene, this.camera);
  }

  public start() {
    this.isRunning = true;
    const loop = () => {
      if (!this.isRunning) return;
      this.render();
      this.reqId = requestAnimationFrame(loop);
    };
    this.reqId = requestAnimationFrame(loop);
  }

  public stop() {
    this.isRunning = false;
    if (this.reqId !== null) {
      cancelAnimationFrame(this.reqId);
      this.reqId = null;
    }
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

  public destroy() {
    this.stop();
    this.renderer.dispose();
    if (this.canvas.parentElement) {
      this.canvas.parentElement.removeChild(this.canvas);
    }
  }
}
