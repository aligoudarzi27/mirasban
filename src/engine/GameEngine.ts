import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import { ITEMS } from '../data/itemsAndRecipes';
import {
  DISCOVERY_POINTS,
  INFO_PLAQUES,
  INITIAL_AUTHENTICITY_INDEX,
  NPCS,
  PERSEPOLIS_DRAINAGE_CONFIG,
  REGIONS,
  SETTLEMENT_BUILDINGS,
  getClimatePhaseMetaFa,
  getDamagedBlockMeta,
  getDayPhase,
  getEarthenStatusLabelFa,
  getHeritageZoneProfile,
  getHeritageZoneProfileAt,
} from '../data/worldContent';
import {
  ActiveStationId,
  BlockId,
  ClimatePhase,
  EarthenBlockRecord,
  EarthenCoatStatus,
  GameSettings,
  HeritageBlockStatus,
  HudSnapshot,
  InteractionTarget,
  ItemId,
  MismatchRecord,
  PersepolisDrainageState,
  RegionId,
  SettlementBuildingId,
  SettlementBuildingState,
  TargetEarthenInfo,
  TargetMismatchInfo,
} from '../types/game';
import { NpcAiManager, getFsmStateLabelFa } from './npcAi';
import {
  CHUNK_SIZE,
  WORLD_HEIGHT,
  buildChunkGeometry,
  isSolidBlock,
  raycastVoxel,
} from './chunkMesher';
import {
  ArticulatedCharacterRig,
  createBuildingStationModel,
  createBullCapital,
  createCharacterModel,
  createDiscoveryBeacon,
  createEngineeringBenchModel,
  createInfoPlaqueModel,
  createLamassuStatue,
} from './models3d';
import { createVoxelAtlasTexture } from './voxelTextures';
import {
  CHUNK_MAX,
  CHUNK_MIN,
  WORLD_MAX,
  WORLD_MIN,
  VoxelWorld,
  chunkKey,
  isEarthenBlockId,
  keyXYZ,
  worldCoordToChunk,
} from './worldGenerator';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onBreakBlock: (blockId: BlockId, x: number, y: number, z: number) => void;
  onPlaceBlockAttempt: (
    x: number,
    y: number,
    z: number,
    canPlace: boolean,
  ) => BlockId | null;
  onDocumentBlock: (x: number, y: number, z: number, blockId: BlockId) => void;
  onRestoreBlockAttempt: (
    x: number,
    y: number,
    z: number,
    blockId: BlockId,
    viaItemId: ItemId | null,
  ) => void;
  onCorrectMismatchAttempt: (
    x: number,
    y: number,
    z: number,
    viaItemId: ItemId | null,
  ) => void;
  onApplyKahgelAttempt: (
    x: number,
    y: number,
    z: number,
    status: EarthenCoatStatus,
    viaItemId: ItemId | null,
  ) => void;
  onClimatePhaseChange?: (
    phase: ClimatePhase,
    messageFa: string,
    tone: 'info' | 'warning' | 'success',
  ) => void;
  onToggleDocumentationMode: () => void;
  onInteract: (target: InteractionTarget) => void;
  onProtectedWarning: (msgFa: string) => void;
  onRegionEnter: (regionId: RegionId) => void;
  onSelectHotbarSlot: (index: number) => void;
  onToggleModalKey: (action: 'pause' | 'inventory' | 'settlement' | 'map' | 'missions' | 'encyclopedia') => void;
  onToggleCameraMode: () => void;
  onQuickEatFood: () => void;
}

interface ChunkMeshPair {
  opaque: THREE.Mesh | null;
  translucent: THREE.Mesh | null;
}

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

// Pre-allocated math helpers for zero GC inside render loop
const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _skyDay = new THREE.Color(0x7dbde8);
const _skySunset = new THREE.Color(0xd98352);
const _skyNight = new THREE.Color(0x131b2e);
const _skyPreWeather = new THREE.Color(0xd1b384);
const _skyStorm = new THREE.Color(0x5d6773);
const _skyCurrent = new THREE.Color();
const _sunColorDay = new THREE.Color(0xfff1d6);
const _sunColorSunset = new THREE.Color(0xff9a52);
const _sunColorNight = new THREE.Color(0x7c9ad6);
const _sunPreWeather = new THREE.Color(0xf6cf92);
const _sunColorStorm = new THREE.Color(0xb0bcc9);
const WEATHER_PARTICLE_COUNT = 260;

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  public world: VoxelWorld;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;

  private atlasTex!: THREE.CanvasTexture;
  private opaqueMat!: THREE.MeshStandardMaterial;
  private translucentMat!: THREE.MeshStandardMaterial;
  private chunkGroup = new THREE.Group();
  private chunkMeshes = new Map<string, ChunkMeshPair>();

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private nightFillLight!: THREE.DirectionalLight;
  private torchLights: THREE.PointLight[] = [];
  private starField!: THREE.Points;

  private playerRig!: ArticulatedCharacterRig;
  public playerPos = new THREE.Vector3(0, 4.2, 6);
  private playerVel = new THREE.Vector3();
  public playerYaw = Math.PI; // Facing -Z (north toward plaza & Persepolis)
  public playerPitch = -0.15;
  private isGrounded = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private walkAnimPhase = 0;
  private swingTimer = 0;
  private currentCamDist = 4.6;
  private currentFov = 70;

  public health = 100;
  public maxHealth = 100;
  public stamina = 100;
  public maxStamina = 100;
  public satiety = 100;
  public maxSatiety = 100;
  public settlementUpkeep = 100;
  private isPlayerSheltered = false;
  private storageLevel = 0;
  private restorationWorkshopLevel = 0;
  public timeOfDay = 0.36; // 08:38 AM
  public dayNumber = 1;
  public climatePhase: ClimatePhase = 'calm';
  public climateProgress = 0;
  public climateCycleNumber = 1;
  private stormWaveIndex = 0;
  private earthenStats = { protectedCount: 0, needsCoatCount: 0, erodedCount: 0 };

  private weatherPoints!: THREE.Points;
  private weatherPos!: Float32Array;
  private weatherMat!: THREE.PointsMaterial;

  private settings: GameSettings;
  private isTitleMode = true;
  private isModalPaused = false;
  private titleAngle = 0;
  private pointerLocked = false;
  private isDraggingLook = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private lastDragX = 0;
  private lastDragY = 0;
  private lastWorldSyncSig = '';

  private keys = new Set<string>();
  public mobileMove = { x: 0, y: 0 };
  public mobileSprinting = false;

  private targetHighlightMesh!: THREE.LineSegments;
  private placePreviewMesh!: THREE.Mesh;
  private placePreviewMat!: THREE.MeshBasicMaterial;
  private currentTargetBlock: { x: number; y: number; z: number; id: BlockId; protected: boolean } | null = null;
  private currentPlacePos: { x: number; y: number; z: number; valid: boolean } | null = null;
  private currentTargetHeritageStatus: HeritageBlockStatus | null = null;
  private currentTargetHeritageInfo: HudSnapshot['targetHeritageInfo'] = null;
  private currentTargetMismatchInfo: TargetMismatchInfo | null = null;
  private currentTargetEarthenInfo: TargetEarthenInfo | null = null;
  private lastEmittedTargetKey = '';
  private lastEmittedTargetStatus: HeritageBlockStatus | null = null;
  private lastEmittedMismatchKey = '';
  private lastEmittedEarthenKey = '';
  private lastEmittedEarthenStatus = '';

  private npcAi = new NpcAiManager();
  private discoveryBeacons = new Map<string, THREE.Group>();
  private engineeringBenchGroup!: THREE.Group;
  private persepolisDrainageState: PersepolisDrainageState = {
    clearedSiltKeys: [],
    liningPlaced: false,
    liningMaterialValid: false,
    sluiceGateOpen: false,
    completed: false,
  };
  private stationProps: Array<{
    id: ActiveStationId;
    x: number;
    z: number;
    titleFa: string;
    subtitleFa: string;
    group: THREE.Group;
  }> = [];
  private discoveredIds = new Set<string>();
  private documentedKeys = new Set<string>();
  private mismatchedBlocks: Record<string, MismatchRecord> = {};
  private documentationMode = false;
  private unlockedRegions = new Set<RegionId>(['settlement', 'persepolis']);
  private nearestInteraction: InteractionTarget | null = null;
  private activeRegionId: RegionId = 'settlement';

  // Pooled particles
  private particles: Particle[] = [];

  // Shared state mirrored from React for HUD snapshot
  public coins = 45;
  public heritageScore = 0;
  public authenticityIndex = INITIAL_AUTHENTICITY_INDEX;
  public settlementLevel = 0;
  private selectedHotbarItem: ItemId | null = 'simple_tool';

  private frameId = 0;
  private lastTime = performance.now();
  private hudEmitAccum = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    settings: GameSettings,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.settings = { ...settings };
    this.callbacks = callbacks;
    this.world = new VoxelWorld();

    this.initThree();
    this.initWorldMeshes();
    this.initHeroPropsAndNpcs();
    this.initHighlightAndParticles();
    this.initWeatherParticles();
    this.bindEvents();
    this.snapPlayerToGround();
    this.earthenStats = this.world.computeEarthenStats(this.unlockedRegions);

    this.lastTime = performance.now();
    this.startLoop();
  }

  private detectSoftwareGl(): boolean {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  }

  private initThree(): void {
    this.isSoftwareGl = this.detectSoftwareGl();

    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7dbde8);
    this.scene.fog = new THREE.FogExp2(0x7dbde8, 0.0095);

    this.camera = new THREE.PerspectiveCamera(this.settings.fov, width / height, 0.1, 240);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.settings.shadowsEnabled;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    // Studio/outdoor procedural environment map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // 3-Point Warm/Cool Outdoor Lighting
    this.hemiLight = new THREE.HemisphereLight(0x9fd0f2, 0x70563c, 0.65);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.55);
    this.sunLight.position.set(35, 55, 25);
    this.sunLight.castShadow = !this.isSoftwareGl && this.settings.shadowsEnabled;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    const d = 48;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 140;
    this.sunLight.shadow.bias = -0.0006;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.nightFillLight = new THREE.DirectionalLight(0x6f8ed1, 0.25);
    this.nightFillLight.position.set(-30, 35, -30);
    this.scene.add(this.nightFillLight);

    // Torch PointLight pool (4 dynamic nearest braziers)
    for (let i = 0; i < 4; i++) {
      const pl = new THREE.PointLight(0xff9b3d, 0, 14, 1.8);
      this.scene.add(pl);
      this.torchLights.push(pl);
    }

    // Starfield dome for night sky
    const starCount = 320;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.45;
      const r = 160;
      starPos[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
      starPos[i * 3 + 1] = Math.cos(phi) * r;
      starPos[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xf7f2de,
      size: 1.4,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    this.starField = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starField);

    // Voxel atlas & materials
    this.atlasTex = createVoxelAtlasTexture(this.renderer);
    this.opaqueMat = new THREE.MeshStandardMaterial({
      map: this.atlasTex,
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.04,
    });
    this.translucentMat = new THREE.MeshStandardMaterial({
      map: this.atlasTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      roughness: 0.2,
      metalness: 0.1,
      depthWrite: false,
    });

    this.scene.add(this.chunkGroup);

    // Player articulated 3D model
    this.playerRig = createCharacterModel({
      shirtColor: 0x16807c,
      hatColor: 0xdfd1b4,
      accentColor: 0xd49c46,
      isPlayer: true,
    });
    this.scene.add(this.playerRig.root);
  }

  private initWorldMeshes(): void {
    for (let cx = CHUNK_MIN; cx <= CHUNK_MAX; cx++) {
      for (let cz = CHUNK_MIN; cz <= CHUNK_MAX; cz++) {
        this.rebuildChunk(cx, cz);
      }
    }
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public rebuildChunk(cx: number, cz: number): void {
    if (cx < CHUNK_MIN || cx > CHUNK_MAX || cz < CHUNK_MIN || cz > CHUNK_MAX) return;
    const key = chunkKey(cx, cz);
    const existing = this.chunkMeshes.get(key);
    if (existing) {
      if (existing.opaque) {
        this.chunkGroup.remove(existing.opaque);
        existing.opaque.geometry.dispose();
      }
      if (existing.translucent) {
        this.chunkGroup.remove(existing.translucent);
        existing.translucent.geometry.dispose();
      }
    }

    const { opaque, translucent } = buildChunkGeometry(this.world, cx, cz);
    let opMesh: THREE.Mesh | null = null;
    let trMesh: THREE.Mesh | null = null;

    if (opaque) {
      opMesh = new THREE.Mesh(opaque, this.opaqueMat);
      opMesh.castShadow = !this.isSoftwareGl;
      opMesh.receiveShadow = true;
      this.chunkGroup.add(opMesh);
    }
    if (translucent) {
      trMesh = new THREE.Mesh(translucent, this.translucentMat);
      trMesh.renderOrder = 2;
      this.chunkGroup.add(trMesh);
    }
    this.chunkMeshes.set(key, { opaque: opMesh, translucent: trMesh });
  }

  public rebuildAllChunks(): void {
    for (let cx = CHUNK_MIN; cx <= CHUNK_MAX; cx++) {
      for (let cz = CHUNK_MIN; cz <= CHUNK_MAX; cz++) {
        this.rebuildChunk(cx, cz);
      }
    }
  }

  private rebuildAroundBlock(x: number, z: number): void {
    const cx = worldCoordToChunk(x);
    const cz = worldCoordToChunk(z);
    this.rebuildChunk(cx, cz);
    const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    if (lx === 0) this.rebuildChunk(cx - 1, cz);
    if (lx === CHUNK_SIZE - 1) this.rebuildChunk(cx + 1, cz);
    if (lz === 0) this.rebuildChunk(cx, cz - 1);
    if (lz === CHUNK_SIZE - 1) this.rebuildChunk(cx, cz + 1);
  }

  private initHeroPropsAndNpcs(): void {
    // 1. Apadana Double-Headed Bull Capitals
    for (const [cx, cy, cz] of this.world.columnCapitalPositions) {
      const cap = createBullCapital();
      cap.position.set(cx, cy, cz);
      this.scene.add(cap);
    }

    // 2. Winged Bull Lamassu Statues at Gate of All Nations
    for (const item of this.world.lamassuPositions) {
      const lam = createLamassuStatue();
      lam.position.set(item.pos[0], item.pos[1], item.pos[2]);
      lam.rotation.y = item.rotY;
      this.scene.add(lam);
    }

    // 3. Archaeological Discovery Beacons
    for (const dp of DISCOVERY_POINTS) {
      const beacon = createDiscoveryBeacon();
      beacon.position.set(dp.pos.x + 0.5, dp.pos.y, dp.pos.z + 0.5);
      this.scene.add(beacon);
      this.discoveryBeacons.set(dp.id, beacon);
    }

    // 4. Information Plaque Stands
    for (const pl of INFO_PLAQUES) {
      const stand = createInfoPlaqueModel();
      stand.position.set(pl.pos.x + 0.5, pl.pos.y, pl.pos.z + 0.5);
      this.scene.add(stand);
    }

    // 5. Autonomous Living NPCs (FSM + Voxel Pathfinding)
    for (let i = 0; i < NPCS.length; i++) {
      const def = NPCS[i];
      const rig = createCharacterModel({
        shirtColor: def.shirtColor,
        hatColor: def.hatColor,
        accentColor: def.accentColor,
      });
      const y = this.findSurfaceY(def.homePos.x, def.homePos.z);
      const startPos = new THREE.Vector3(def.homePos.x + 0.5, y, def.homePos.z + 0.5);
      rig.root.position.copy(startPos);
      this.scene.add(rig.root);

      this.npcAi.registerAgent(def, rig, startPos, i);
    }

    // 6. Direct In-World Interactive Settlement Stations
    const stationSpecs: Array<{
      id: ActiveStationId;
      x: number;
      z: number;
      titleFa: string;
      subtitleFa: string;
    }> = [
      {
        id: 'storage',
        x: -12,
        z: -0.5,
        titleFa: 'ایستگاه انبار و توشه آبادی',
        subtitleFa: 'دریافت جیره روزانه، تغذیه و نگهداری آبادی',
      },
      {
        id: 'workshop',
        x: -12,
        z: -3.5,
        titleFa: 'کوره و میز کار استادکار',
        subtitleFa: 'پخت سریع آجر و کاهگل + سرویس آبادی',
      },
      {
        id: 'restoration_workshop',
        x: 12,
        z: -0.5,
        titleFa: 'ایستگاه پایش و نگهداری آثار',
        subtitleFa: 'نگهداری دوره‌ای آبادی و ساخت بسته مرمت',
      },
    ];
    for (const spec of stationSpecs) {
      const model = createBuildingStationModel(spec.id);
      const sy = this.findSurfaceY(Math.floor(spec.x), Math.floor(spec.z));
      model.position.set(spec.x, sy, spec.z);
      this.scene.add(model);
      this.stationProps.push({ ...spec, group: model });
    }

    // 7. Interactive Persepolis Stone Drainage Sluice & Cross-Section Bench
    this.engineeringBenchGroup = createEngineeringBenchModel();
    this.engineeringBenchGroup.position.set(
      PERSEPOLIS_DRAINAGE_CONFIG.benchPos.x,
      PERSEPOLIS_DRAINAGE_CONFIG.benchPos.y,
      PERSEPOLIS_DRAINAGE_CONFIG.benchPos.z,
    );
    this.scene.add(this.engineeringBenchGroup);
  }

  private initHighlightAndParticles(): void {
    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.015, 1.015, 1.015));
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xf4c96b });
    this.targetHighlightMesh = new THREE.LineSegments(edgeGeo, edgeMat);
    this.targetHighlightMesh.visible = false;
    this.scene.add(this.targetHighlightMesh);

    const previewGeo = new THREE.BoxGeometry(0.99, 0.99, 0.99);
    this.placePreviewMat = new THREE.MeshBasicMaterial({
      color: 0x20d4c8,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    this.placePreviewMesh = new THREE.Mesh(previewGeo, this.placePreviewMat);
    this.placePreviewMesh.visible = false;
    this.scene.add(this.placePreviewMesh);

    // Pre-allocate 42 debris particle meshes
    const pGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    for (let i = 0; i < 42; i++) {
      const pMat = new THREE.MeshStandardMaterial({
        color: 0xc8bfb0,
        roughness: 0.85,
      });
      const mesh = new THREE.Mesh(pGeo, pMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5,
      });
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count = 8): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.life <= 0) {
        p.mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
        (p.mesh.material as THREE.MeshStandardMaterial).color.setHex(colorHex);
        p.mesh.visible = true;
        p.vel.set(
          (Math.random() - 0.5) * 4.2,
          2.2 + Math.random() * 2.8,
          (Math.random() - 0.5) * 4.2,
        );
        p.maxLife = 0.45 + Math.random() * 0.25;
        p.life = p.maxLife;
        spawned++;
        if (spawned >= count) break;
      }
    }
  }

  private initWeatherParticles(): void {
    this.weatherPos = new Float32Array(WEATHER_PARTICLE_COUNT * 3);
    for (let i = 0; i < WEATHER_PARTICLE_COUNT; i++) {
      this.weatherPos[i * 3] = (Math.random() - 0.5) * 34;
      this.weatherPos[i * 3 + 1] = Math.random() * 16;
      this.weatherPos[i * 3 + 2] = (Math.random() - 0.5) * 34;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.weatherPos, 3));
    this.weatherMat = new THREE.PointsMaterial({
      color: 0xcfe2f2,
      size: 0.16,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(geo, this.weatherMat);
    this.weatherPoints.visible = false;
    this.weatherPoints.frustumCulled = false;
    this.scene.add(this.weatherPoints);
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;

    const onResize = () => {
      if (this.disposed) return;
      const w = Math.max(1, this.container.clientWidth);
      const h = Math.max(1, this.container.clientHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (!this.isTitleMode) {
          this.callbacks.onToggleModalKey('pause');
        }
        return;
      }
      if (this.isTitleMode || this.isModalPaused) return;

      this.keys.add(e.code);

      if (e.code === 'Space') {
        e.preventDefault();
        this.jumpBufferTimer = 0.14;
      }
      if (e.code === 'KeyE') {
        this.triggerInteract();
      }
      if (e.code === 'KeyV') {
        this.callbacks.onToggleCameraMode();
      }
      if (e.code === 'KeyI') {
        this.callbacks.onToggleModalKey('inventory');
      }
      if (e.code === 'KeyB') {
        this.callbacks.onToggleModalKey('settlement');
      }
      if (e.code === 'KeyM') {
        this.callbacks.onToggleModalKey('map');
      }
      if (e.code === 'KeyQ') {
        this.callbacks.onToggleModalKey('missions');
      }
      if (e.code === 'KeyK') {
        this.callbacks.onToggleModalKey('encyclopedia');
      }
      if (e.code === 'KeyC') {
        this.callbacks.onToggleDocumentationMode();
      }
      if (e.code === 'KeyF') {
        this.callbacks.onQuickEatFood();
      }

      if (e.code.startsWith('Digit')) {
        const num = parseInt(e.code.replace('Digit', ''), 10);
        if (num >= 1 && num <= 9) {
          this.callbacks.onSelectHotbarSlot(num - 1);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };

    const onBlur = () => {
      this.keys.clear();
      this.isDraggingLook = false;
    };

    const onPointerLockChange = () => {
      this.pointerLocked = document.pointerLockElement === canvas;
      this.emitHud();
    };

    const onMouseMove = (e: MouseEvent) => {
      if (this.isTitleMode || this.isModalPaused) return;
      const sens = 0.0022 * this.settings.sensitivity;
      if (this.pointerLocked) {
        this.playerYaw -= e.movementX * sens;
        this.playerPitch = THREE.MathUtils.clamp(
          this.playerPitch - e.movementY * sens,
          -1.35,
          1.25,
        );
      } else if (this.isDraggingLook) {
        const dx = e.clientX - this.lastDragX;
        const dy = e.clientY - this.lastDragY;
        this.lastDragX = e.clientX;
        this.lastDragY = e.clientY;
        this.playerYaw -= dx * sens * 1.4;
        this.playerPitch = THREE.MathUtils.clamp(
          this.playerPitch - dy * sens * 1.4,
          -1.35,
          1.25,
        );
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (this.isTitleMode || this.isModalPaused) return;
      if (e.button === 0) {
        if (this.pointerLocked) {
          this.triggerBreakBlock();
          return;
        }
        if (canvas.requestPointerLock) {
          try {
            const res = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
            if (res && typeof res.catch === 'function') {
              res.catch(() => {});
            }
          } catch {
            // PointerLock blocked in sandboxed iframe: drag fallback remains active
          }
        }
        this.isDraggingLook = true;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.lastDragX = e.clientX;
        this.lastDragY = e.clientY;
      } else if (e.button === 2) {
        this.triggerPlaceBlock();
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0 && this.isDraggingLook && !this.pointerLocked) {
        const moved = Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY);
        if (moved < 6) {
          this.triggerBreakBlock();
        }
      }
      this.isDraggingLook = false;
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onWebGLContextLost = (e: Event) => {
      e.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('contextmenu', onContextMenu);
    canvas.addEventListener('webglcontextlost', onWebGLContextLost);

    this.cleanupListeners = () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('contextmenu', onContextMenu);
      canvas.removeEventListener('webglcontextlost', onWebGLContextLost);
    };
  }

  private cleanupListeners: () => void = () => {};

  public addTouchLookDelta(dx: number, dy: number): void {
    if (this.isTitleMode || this.isModalPaused) return;
    const sens = 0.004 * this.settings.sensitivity;
    this.playerYaw -= dx * sens;
    this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - dy * sens, -1.35, 1.25);
  }

  public triggerJump(): void {
    this.jumpBufferTimer = 0.14;
  }

  public triggerBreakBlock(): void {
    if (this.isTitleMode || this.isModalPaused) return;
    this.swingTimer = 0.25;
    const target = this.currentTargetBlock;
    if (!target) {
      if (this.documentationMode) {
        this.callbacks.onProtectedWarning(
          'در حالت مستندنگاری، نشانگر را روی یک بخش آسیب‌دیده بگیرید تا بررسی شود.',
        );
      }
      return;
    }

    const { x, y, z, id } = target;
    if (this.documentationMode) {
      if (this.world.isDamaged(x, y, z) || this.world.isRestored(x, y, z)) {
        this.callbacks.onDocumentBlock(x, y, z, id);
      } else {
        soundEngine.playWarning();
        this.callbacks.onProtectedWarning(
          'حالت مستندنگاری فعال است؛ این ابزار تنها برای پایش بلوک‌های آسیب‌دیده میراث استفاده می‌شود (کلید C برای خروج).',
        );
      }
      return;
    }

    if (y <= 0) {
      soundEngine.playWarning();
      this.callbacks.onProtectedWarning('بستر سنگی زمین قابل استخراج نیست.');
      return;
    }

    if (this.world.isMismatched(x, y, z) && this.world.isProtected(x, y, z)) {
      soundEngine.playWarning();
      this.callbacks.onProtectedWarning(
        'این قطعه با مصالح ناهمخوان مرمت شده است؛ برای اصلاح اصالت، مصالح سازگار دوره را انتخاب و E یا راست‌کلیک بزنید.',
      );
      return;
    }

    if (this.world.isProtected(x, y, z)) {
      soundEngine.playWarning();
      this.callbacks.onProtectedWarning(
        this.world.isRestored(x, y, z)
          ? 'این قطعه مرمت‌شده و تحت پایش علمی است؛ تخریب آن مجاز نیست.'
          : 'این سازه بخشی از میراث تاریخی ثبت‌شده است و تخریب آن مجاز نیست؛ برای حفظ آن از مستندنگاری و مرمت استفاده کنید.',
      );
      return;
    }

    if (id === 'damaged_stone' || id === 'damaged_relief') {
      soundEngine.playWarning();
      const isDoc = this.documentedKeys.has(keyXYZ(x, y, z));
      this.callbacks.onProtectedWarning(
        isDoc
          ? 'این قطعه آسیب‌دیده مستندنگاری شده است! برای مرمت آن مصالح سازگار انتخاب کرده و کلید E یا راست‌کلیک بزنید.'
          : 'این بخش تاریخی آسیب‌دیده است و تخریب آن مجاز نیست! ابتدا با کلید C آن را مستندنگاری کنید.',
      );
      return;
    }

    if (id === 'region_barrier') {
      soundEngine.playWarning();
      this.callbacks.onProtectedWarning('این دروازه منطقه هنوز قفل است؛ از نقشه جهان شرایط گشایش آن را ببینید.');
      return;
    }

    const matSound =
      id === 'wood' ? 'wood' : id === 'soil' || id === 'sand' || id === 'clay' || id === 'foliage' ? 'soft' : 'stone';
    soundEngine.playBreak(matSound);
    this.spawnBurst(x, y, z, id === 'wood' ? 0x7e5434 : id === 'foliage' ? 0x457845 : 0xc2b49a, 9);

    this.world.setDeltaBlock(x, y, z, 'air');
    this.rebuildAroundBlock(x, z);
    if (isEarthenBlockId(id)) {
      this.earthenStats = this.world.computeEarthenStats(this.unlockedRegions);
    }
    this.callbacks.onBreakBlock(id, x, y, z);
  }

  public triggerPlaceBlock(): void {
    if (this.isTitleMode || this.isModalPaused) return;
    const target = this.currentTargetBlock;

    if (this.documentationMode) {
      if (target && (this.world.isDamaged(target.x, target.y, target.z) || this.world.isRestored(target.x, target.y, target.z))) {
        this.swingTimer = 0.22;
        this.callbacks.onDocumentBlock(target.x, target.y, target.z, target.id);
      } else {
        soundEngine.playWarning();
        this.callbacks.onProtectedWarning(
          'حالت مستندنگاری فعال است؛ برای چیدن مصالح ساختمانی ابتدا حالت مستندنگاری (C) را خاموش کنید.',
        );
      }
      return;
    }

    if (target && this.world.isDamaged(target.x, target.y, target.z)) {
      this.swingTimer = 0.22;
      this.callbacks.onRestoreBlockAttempt(
        target.x,
        target.y,
        target.z,
        target.id,
        this.selectedHotbarItem,
      );
      return;
    }

    if (target && this.world.isMismatched(target.x, target.y, target.z)) {
      this.swingTimer = 0.22;
      this.callbacks.onCorrectMismatchAttempt(
        target.x,
        target.y,
        target.z,
        this.selectedHotbarItem,
      );
      return;
    }

    if (this.selectedHotbarItem === 'kahgel') {
      if (target && isEarthenBlockId(target.id)) {
        const earthenStatus = this.world.getEarthenStatus(target.x, target.y, target.z);
        if (earthenStatus) {
          this.swingTimer = 0.22;
          this.callbacks.onApplyKahgelAttempt(
            target.x,
            target.y,
            target.z,
            earthenStatus,
            this.selectedHotbarItem,
          );
          return;
        }
      }
      soundEngine.playWarning();
      this.callbacks.onProtectedWarning(
        'اندود کاهگل تنها بر سطح بیرونی دیوارها و بام‌های خشتی (خشت و گل) اعمال می‌شود.',
      );
      return;
    }

    const place = this.currentPlacePos;
    if (!place) return;
    if (!place.valid) {
      soundEngine.playWarning();
      this.callbacks.onProtectedWarning('چیدمان بلوک در این نقطه مجاز نیست (با بدن شما یا حریم مجاز تداخل دارد).');
      return;
    }

    const blockToPlace = this.callbacks.onPlaceBlockAttempt(place.x, place.y, place.z, true);
    if (!blockToPlace) {
      soundEngine.playWarning();
      this.callbacks.onProtectedWarning('برای ساخت‌وساز، یک بلوک دارای موجودی از نوار ابزار پایین برگزینید.');
      return;
    }

    this.swingTimer = 0.22;
    soundEngine.playPlace();
    this.world.setDeltaBlock(place.x, place.y, place.z, blockToPlace);
    this.rebuildAroundBlock(place.x, place.z);
    if (isEarthenBlockId(blockToPlace)) {
      this.earthenStats = this.world.computeEarthenStats(this.unlockedRegions);
    }
    const itemColor = ITEMS[blockToPlace as ItemId]?.colorHex ?? '#c8bfb0';
    this.spawnBurst(place.x, place.y, place.z, parseInt(itemColor.replace('#', ''), 16), 5);
  }

  public triggerInteract(): void {
    if (this.isTitleMode || this.isModalPaused) return;
    if (this.nearestInteraction) {
      if (this.nearestInteraction.type === 'damaged') {
        const extra = this.nearestInteraction.extra as
          | { x: number; y: number; z: number; blockId: BlockId }
          | undefined;
        if (extra) {
          if (this.documentationMode) {
            this.callbacks.onDocumentBlock(extra.x, extra.y, extra.z, extra.blockId);
          } else {
            this.callbacks.onRestoreBlockAttempt(
              extra.x,
              extra.y,
              extra.z,
              extra.blockId,
              this.selectedHotbarItem,
            );
          }
          return;
        }
      } else if (this.nearestInteraction.type === 'mismatch') {
        const extra = this.nearestInteraction.extra as
          | { x: number; y: number; z: number }
          | undefined;
        if (extra) {
          this.swingTimer = 0.22;
          this.callbacks.onCorrectMismatchAttempt(
            extra.x,
            extra.y,
            extra.z,
            this.selectedHotbarItem,
          );
          return;
        }
      } else if (this.nearestInteraction.type === 'earthen') {
        const extra = this.nearestInteraction.extra as
          | { x: number; y: number; z: number; status: EarthenCoatStatus }
          | undefined;
        if (extra) {
          this.swingTimer = 0.22;
          this.callbacks.onApplyKahgelAttempt(
            extra.x,
            extra.y,
            extra.z,
            extra.status,
            this.selectedHotbarItem,
          );
          return;
        }
      }
      this.callbacks.onInteract(this.nearestInteraction);
    }
  }

  public setDocumentationMode(enabled: boolean): void {
    this.documentationMode = enabled;
    this.emitHud();
  }

  public playDocumentEffect(x: number, y: number, z: number): void {
    soundEngine.playDiscovery();
    this.spawnBurst(x, y, z, 0x38bdf8, 10);
  }

  public setModes(isTitle: boolean, isModalPaused: boolean): void {
    this.isTitleMode = isTitle;
    this.isModalPaused = isModalPaused;
    if ((isTitle || isModalPaused) && document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    if (isTitle || isModalPaused) {
      this.keys.clear();
    }
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    soundEngine.setMuted(next.muted);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && next.shadowsEnabled;
    this.sunLight.castShadow = !this.isSoftwareGl && next.shadowsEnabled;
  }

  public syncExternalState(params: {
    coins: number;
    heritageScore: number;
    authenticityIndex: number;
    settlementLevel: number;
    selectedHotbarItem: ItemId | null;
    discoveredIds: string[];
    documentedKeys: string[];
    mismatchedBlocks: Record<string, MismatchRecord>;
    unlockedRegions: RegionId[];
    settlementBuildings: Record<SettlementBuildingId, SettlementBuildingState>;
  }): void {
    this.coins = params.coins;
    this.heritageScore = params.heritageScore;
    this.authenticityIndex = params.authenticityIndex;
    this.settlementLevel = params.settlementLevel;
    this.selectedHotbarItem = params.selectedHotbarItem;
    this.documentedKeys = new Set(params.documentedKeys);
    this.mismatchedBlocks = params.mismatchedBlocks;

    this.discoveredIds = new Set(params.discoveredIds);
    this.discoveryBeacons.forEach((beacon, id) => {
      beacon.visible = !this.discoveredIds.has(id);
    });

    this.npcAi.syncBuildingAssignments(params.settlementBuildings);
    this.storageLevel = params.settlementBuildings.storage?.level ?? 0;
    this.restorationWorkshopLevel = params.settlementBuildings.restoration_workshop?.level ?? 0;

    this.unlockedRegions = new Set(params.unlockedRegions);
    const sig =
      [...params.unlockedRegions].sort().join(',') +
      '|' +
      Object.values(params.settlementBuildings)
        .map((b) => `${b.id}:${b.level}`)
        .sort()
        .join(',');
    if (sig !== this.lastWorldSyncSig) {
      this.lastWorldSyncSig = sig;
      this.world.syncRegionGates(params.unlockedRegions);
      this.world.syncSettlementBuildings(params.settlementBuildings);
      this.rebuildAllChunks();
      this.earthenStats = this.world.computeEarthenStats(this.unlockedRegions);
    }
  }

  public applyClimateStateFromSave(
    phase: ClimatePhase,
    progress: number,
    cycleNumber: number,
    earthenStates: Record<string, EarthenBlockRecord>,
  ): void {
    this.climatePhase = phase;
    this.climateProgress = THREE.MathUtils.clamp(progress, 0, 0.99);
    this.climateCycleNumber = Math.max(1, cycleNumber);
    this.stormWaveIndex = phase === 'erosion_storm' && this.climateProgress >= 0.25 ? 1 : 0;
    this.world.setClimatePhase(phase);
    Object.entries(earthenStates).forEach(([k, rec]) => {
      const [xs, ys, zs] = k.split(',');
      this.world.setEarthenRecord(Number(xs), Number(ys), Number(zs), rec);
    });
    this.earthenStats = this.world.computeEarthenStats(this.unlockedRegions);
    this.rebuildAllChunks();
    this.emitHud();
  }

  public applyKahgelToWorldBlock(x: number, y: number, z: number): boolean {
    if (!isEarthenBlockId(this.world.getBlock(x, y, z))) return false;
    this.world.setEarthenRecord(x, y, z, {
      status: 'protected_coat',
      coatDurability: 2,
      updatedAt: Date.now(),
    });
    soundEngine.playRestore();
    this.spawnBurst(x, y, z, 0xd4ab62, 10);
    this.rebuildAroundBlock(x, z);
    this.earthenStats = this.world.computeEarthenStats(this.unlockedRegions);
    this.emitHud();
    return true;
  }

  public syncEngineeringState(state: PersepolisDrainageState, playCompletionFx = false): void {
    this.persepolisDrainageState = {
      ...state,
      clearedSiltKeys: [...state.clearedSiltKeys],
    };
    this.world.syncPersepolisDrainageState(this.persepolisDrainageState);
    this.rebuildAroundBlock(PERSEPOLIS_DRAINAGE_CONFIG.channelX, -26);
    this.rebuildAroundBlock(PERSEPOLIS_DRAINAGE_CONFIG.channelX, -21);

    const crystal = this.engineeringBenchGroup?.getObjectByName('engineeringCrystal') as
      | THREE.Mesh
      | undefined;
    if (crystal) {
      const mat = crystal.material as THREE.MeshStandardMaterial;
      const allSiltCleared = PERSEPOLIS_DRAINAGE_CONFIG.siltNodes.every((s) =>
        state.clearedSiltKeys.includes(s.key),
      );
      const hex = state.completed
        ? 0x34d399
        : allSiltCleared && state.liningMaterialValid
          ? 0x22d3ee
          : 0xf59e0b;
      mat.color.setHex(hex);
      mat.emissive.setHex(hex);
    }

    if (playCompletionFx) {
      soundEngine.playDiscovery();
      this.spawnBurst(51, 8, -26, 0x22d3ee, 14);
      this.spawnBurst(51, 7, -21, 0x38bdf8, 12);
    }
    this.emitHud();
  }

  public advanceClimatePhase(): void {
    this.transitionClimatePhase(true);
  }

  private transitionClimatePhase(isManualAdvance = false): void {
    if (this.climatePhase === 'calm') {
      this.climatePhase = 'pre_weather';
      this.climateProgress = 0;
      this.stormWaveIndex = 0;
      this.world.setClimatePhase('pre_weather');
      this.rebuildAllChunks();
      this.earthenStats = this.world.computeEarthenStats(this.unlockedRegions);
      const meta = getClimatePhaseMetaFa('pre_weather');
      this.callbacks.onClimatePhaseChange?.(
        'pre_weather',
        `${meta.labelFa}: ${this.earthenStats.needsCoatCount} بخش خشتی بدون کاهگل در معرض بارش است!`,
        this.earthenStats.needsCoatCount > 0 ? 'warning' : 'info',
      );
    } else if (this.climatePhase === 'pre_weather') {
      this.climatePhase = 'erosion_storm';
      this.climateProgress = isManualAdvance ? 0.28 : 0;
      this.stormWaveIndex = 0;
      this.world.setClimatePhase('erosion_storm');
      this.rebuildAllChunks();
      if (isManualAdvance) {
        this.executeStormWave();
      } else {
        this.callbacks.onClimatePhaseChange?.(
          'erosion_storm',
          'فصل بارش و باد فرساینده آغاز شد! سازه‌های بی‌اندود در معرض فرسایش‌اند.',
          'warning',
        );
      }
    } else {
      const expired = this.world.decayCoatsAfterStorm();
      this.climatePhase = 'calm';
      this.climateProgress = 0;
      this.climateCycleNumber += 1;
      this.stormWaveIndex = 0;
      this.world.setClimatePhase('calm');
      this.rebuildAllChunks();
      this.earthenStats = this.world.computeEarthenStats(this.unlockedRegions);
      const msg =
        expired > 0
          ? `فصل تازه اقلیم آرام آغاز شد؛ اندود ${expired} بخش خشتی پس از چند دوره نیازمند تجدید کاهگل است.`
          : 'فصل آرام اقلیمی بازگشت؛ وضعیت سازه‌های خشتی پایدار است.';
      this.callbacks.onClimatePhaseChange?.('calm', msg, 'info');
    }
    this.emitHud();
  }

  private executeStormWave(): void {
    this.stormWaveIndex += 1;
    const { erodedKeys, protectedCount } = this.world.applyStormWave(
      this.unlockedRegions,
      this.climateCycleNumber,
      this.stormWaveIndex,
    );
    if (erodedKeys.length > 0) {
      this.rebuildAllChunks();
    }
    this.earthenStats = this.world.computeEarthenStats(this.unlockedRegions);
    if (erodedKeys.length > 0) {
      soundEngine.playWarning();
      this.callbacks.onClimatePhaseChange?.(
        'erosion_storm',
        `بارش و باد ${erodedKeys.length} بخش خشتی بی‌اندود را فرسوده کرد (${protectedCount} بخش با کاهگل ایمن ماند).`,
        'warning',
      );
    } else if (protectedCount > 0) {
      this.callbacks.onClimatePhaseChange?.(
        'erosion_storm',
        `اندود کاهگل از هر ${protectedCount} بخش خشتی در برابر بارش و باد محافظت کرد!`,
        'success',
      );
    }
  }

  public resetNpcLocations(): void {
    for (const ag of this.npcAi.agents) {
      const y = this.findSurfaceY(ag.def.homePos.x, ag.def.homePos.z);
      ag.pos.set(ag.def.homePos.x + 0.5, y, ag.def.homePos.z + 0.5);
      ag.waypoints = [];
      ag.waypointIndex = 0;
      ag.activeGoal = null;
      ag.repathCooldown = 0;
      ag.stuckChecks = 0;
      ag.stuckFallbackTimer = 0;
      ag.isStuckFallback = false;
      ag.rig.root.position.copy(ag.pos);
    }
  }

  public restoreWorldBlock(
    x: number,
    y: number,
    z: number,
    replacementBlock?: BlockId,
  ): boolean {
    return this.applyMonumentIntervention(x, y, z, replacementBlock, true);
  }

  public applyMonumentIntervention(
    x: number,
    y: number,
    z: number,
    replacementBlock: BlockId | undefined,
    isAuthentic: boolean,
  ): boolean {
    const ok = this.world.applyMonumentIntervention(x, y, z, replacementBlock, isAuthentic);
    if (ok) {
      if (isAuthentic) {
        soundEngine.playRestore();
        this.spawnBurst(x, y, z, 0x20d4c8, 12);
      } else {
        soundEngine.playWarning();
        this.spawnBurst(x, y, z, 0xf43f5e, 10);
      }
      this.rebuildAroundBlock(x, z);
    }
    return ok;
  }

  public correctZoneMismatchWorldBlock(
    x: number,
    y: number,
    z: number,
    replacementBlock: BlockId,
  ): boolean {
    const ok = this.world.correctZoneMismatchBlock(x, y, z, replacementBlock);
    if (ok) {
      soundEngine.playRestore();
      this.spawnBurst(x, y, z, 0x20d4c8, 12);
      this.rebuildAroundBlock(x, z);
    }
    return ok;
  }

  public markZoneMismatch(x: number, y: number, z: number, mismatched: boolean): void {
    this.world.setMismatchedKey(x, y, z, mismatched);
    if (mismatched) {
      this.spawnBurst(x, y, z, 0xf43f5e, 9);
    }
    this.rebuildAroundBlock(x, z);
  }

  public teleportTo(pos: { x: number; y: number; z: number }): void {
    this.playerPos.set(pos.x, pos.y, pos.z);
    this.playerVel.set(0, 0, 0);
    this.snapPlayerToGround();
    this.emitHud();
  }

  private snapPlayerToGround(): void {
    const gx = Math.floor(this.playerPos.x);
    const gz = Math.floor(this.playerPos.z);
    const topY = this.findSurfaceY(gx, gz);
    if (this.playerPos.y < topY) {
      this.playerPos.y = topY + 0.1;
    }
  }

  private findSurfaceY(x: number, z: number): number {
    for (let y = WORLD_HEIGHT - 2; y >= 1; y--) {
      if (isSolidBlock(this.world.getBlock(x, y, z))) {
        return y + 1;
      }
    }
    return 4;
  }

  private checkAABBCollision(x: number, y: number, z: number): boolean {
    const hw = 0.3;
    const h = 1.72;
    const minX = Math.floor(x - hw);
    const maxX = Math.floor(x + hw);
    const minY = Math.floor(y + 0.02);
    const maxY = Math.floor(y + h);
    const minZ = Math.floor(z - hw);
    const maxZ = Math.floor(z + hw);

    for (let bx = minX; bx <= maxX; bx++) {
      for (let by = minY; by <= maxY; by++) {
        for (let bz = minZ; bz <= maxZ; bz++) {
          if (by < 0) return true;
          if (isSolidBlock(this.world.getBlock(bx, by, bz))) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private blockIntersectsPlayer(bx: number, by: number, bz: number): boolean {
    const hw = 0.34;
    const pMinX = this.playerPos.x - hw;
    const pMaxX = this.playerPos.x + hw;
    const pMinY = this.playerPos.y;
    const pMaxY = this.playerPos.y + 1.75;
    const pMinZ = this.playerPos.z - hw;
    const pMaxZ = this.playerPos.z + hw;

    return (
      bx < pMaxX &&
      bx + 1 > pMinX &&
      by < pMaxY &&
      by + 1 > pMinY &&
      bz < pMaxZ &&
      bz + 1 > pMinZ
    );
  }

  private updatePlayerPhysics(dt: number): void {
    // Movement input vector
    let fwd = 0;
    let strafe = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;

    fwd += this.mobileMove.y;
    strafe += this.mobileMove.x;

    const inputLen = Math.hypot(fwd, strafe);
    if (inputLen > 1) {
      fwd /= inputLen;
      strafe /= inputLen;
    }

    const wantsSprint =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.mobileSprinting) &&
      inputLen > 0.1 &&
      this.stamina > 3;

    if (wantsSprint) {
      this.stamina = Math.max(0, this.stamina - 18 * dt);
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + 14 * dt);
    }

    const inWater =
      this.world.getBlock(
        Math.floor(this.playerPos.x),
        Math.floor(this.playerPos.y + 0.3),
        Math.floor(this.playerPos.z),
      ) === 'water_source';

    const baseSpeed = wantsSprint ? 8.2 : 5.1;
    const moveSpeed = inWater ? baseSpeed * 0.6 : baseSpeed;

    // Camera forward projected onto XZ plane
    const sinY = Math.sin(this.playerYaw);
    const cosY = Math.cos(this.playerYaw);
    // Forward direction: (-sinY, -cosY), Right direction: (cosY, -sinY)
    const moveX = (-sinY * fwd + cosY * strafe) * moveSpeed;
    const moveZ = (-cosY * fwd - sinY * strafe) * moveSpeed;

    const accel = this.isGrounded ? 18 : 8;
    this.playerVel.x = THREE.MathUtils.lerp(this.playerVel.x, moveX, Math.min(1, accel * dt));
    this.playerVel.z = THREE.MathUtils.lerp(this.playerVel.z, moveZ, Math.min(1, accel * dt));

    // Jump & Coyote Time
    if (this.isGrounded) {
      this.coyoteTimer = 0.12;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (this.jumpBufferTimer > 0 && (this.coyoteTimer > 0 || inWater)) {
      this.playerVel.y = inWater ? 6.8 : 8.6;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      soundEngine.playJump();
    }

    // Gravity
    this.playerVel.y -= (inWater ? 14 : 24) * dt;
    this.playerVel.y = Math.max(-22, this.playerVel.y);

    // Move X + auto 1-block step-up (e.g. Persepolis staircase!)
    const nextX = THREE.MathUtils.clamp(
      this.playerPos.x + this.playerVel.x * dt,
      WORLD_MIN + 1.5,
      WORLD_MAX - 0.5,
    );
    if (!this.checkAABBCollision(nextX, this.playerPos.y, this.playerPos.z)) {
      this.playerPos.x = nextX;
    } else if (
      this.isGrounded &&
      !this.checkAABBCollision(nextX, this.playerPos.y + 1.02, this.playerPos.z)
    ) {
      this.playerPos.x = nextX;
      this.playerPos.y += 1.02;
    } else {
      this.playerVel.x = 0;
    }

    // Move Z + auto 1-block step-up
    const nextZ = THREE.MathUtils.clamp(
      this.playerPos.z + this.playerVel.z * dt,
      WORLD_MIN + 1.5,
      WORLD_MAX - 0.5,
    );
    if (!this.checkAABBCollision(this.playerPos.x, this.playerPos.y, nextZ)) {
      this.playerPos.z = nextZ;
    } else if (
      this.isGrounded &&
      !this.checkAABBCollision(this.playerPos.x, this.playerPos.y + 1.02, nextZ)
    ) {
      this.playerPos.z = nextZ;
      this.playerPos.y += 1.02;
    } else {
      this.playerVel.z = 0;
    }

    // Move Y
    const nextY = this.playerPos.y + this.playerVel.y * dt;
    if (!this.checkAABBCollision(this.playerPos.x, nextY, this.playerPos.z)) {
      this.playerPos.y = nextY;
      this.isGrounded = false;
    } else {
      if (this.playerVel.y < 0) {
        this.isGrounded = true;
        // Snap flush onto block top
        this.playerPos.y = Math.floor(this.playerPos.y + 0.05);
      }
      this.playerVel.y = 0;
    }

    // Animate player model
    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (horizSpeed > 0.3 && this.isGrounded) {
      this.walkAnimPhase += dt * horizSpeed * 1.9;
    } else {
      this.walkAnimPhase = THREE.MathUtils.damp(this.walkAnimPhase, 0, 8, dt);
    }

    const swingAmt = horizSpeed > 0.3 ? Math.sin(this.walkAnimPhase) * 0.55 : 0;
    this.playerRig.leftLeg.rotation.x = swingAmt;
    this.playerRig.rightLeg.rotation.x = -swingAmt;
    this.playerRig.leftArm.rotation.x = -swingAmt * 0.8;

    if (this.swingTimer > 0) {
      this.swingTimer = Math.max(0, this.swingTimer - dt);
      this.playerRig.rightArm.rotation.x = -1.2 * Math.sin((this.swingTimer / 0.25) * Math.PI);
    } else {
      this.playerRig.rightArm.rotation.x = swingAmt * 0.8;
    }

    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw + Math.PI;
    this.playerRig.headGroup.rotation.x = -this.playerPitch * 0.5;
    this.playerRig.root.visible = this.settings.cameraMode === 'third' && !this.isTitleMode;

    // Update held item swatch color
    if (this.selectedHotbarItem && ITEMS[this.selectedHotbarItem]) {
      this.playerRig.heldItemMesh.visible = true;
      (this.playerRig.heldItemMesh.material as THREE.MeshStandardMaterial).color.set(
        ITEMS[this.selectedHotbarItem].colorHex,
      );
    } else {
      this.playerRig.heldItemMesh.visible = false;
    }

    // Update camera FOV with sprint
    const targetFov = wantsSprint ? this.settings.fov + 5 : this.settings.fov;
    this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 10, dt);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // Region boundary check
    const nextRegion = this.detectRegion(this.playerPos.x, this.playerPos.z);
    if (nextRegion !== this.activeRegionId) {
      this.activeRegionId = nextRegion;
      this.callbacks.onRegionEnter(nextRegion);
    }
  }

  private checkPlayerSheltered(): boolean {
    if (
      this.playerPos.x >= -9.5 &&
      this.playerPos.x <= -5.5 &&
      this.playerPos.z >= -3.5 &&
      this.playerPos.z <= 0.5
    ) {
      return true;
    }

    const px = Math.floor(this.playerPos.x);
    const py = Math.floor(this.playerPos.y);
    const pz = Math.floor(this.playerPos.z);
    for (let dy = 2; dy <= 5; dy++) {
      if (isSolidBlock(this.world.getBlock(px, py + dy, pz))) {
        return true;
      }
    }

    for (let i = 0; i < this.world.torchPositions.length; i++) {
      const tp = this.world.torchPositions[i];
      const dx = tp[0] + 0.5 - this.playerPos.x;
      const dy = tp[1] - this.playerPos.y;
      const dz = tp[2] + 0.5 - this.playerPos.z;
      if (dx * dx + dy * dy + dz * dz < 20.25) {
        return true;
      }
    }

    return false;
  }

  private updateVitalityAndUpkeep(dt: number): void {
    this.isPlayerSheltered = this.checkPlayerSheltered();

    const isMoving = Math.hypot(this.playerVel.x, this.playerVel.z) > 0.4;
    const isSprinting =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.mobileSprinting) &&
      isMoving &&
      this.stamina > 3;

    let satietyDrain = 0.28;
    if (isSprinting) satietyDrain += 0.18;
    if (this.climatePhase === 'erosion_storm' && !this.isPlayerSheltered) {
      satietyDrain += 0.14;
    }
    if (this.isPlayerSheltered) {
      satietyDrain *= 0.45;
    }
    this.satiety = Math.max(0, this.satiety - satietyDrain * dt);

    if (this.satiety >= 55 && this.health < this.maxHealth) {
      const regenRate = this.isPlayerSheltered ? 1.3 : 0.75;
      this.health = Math.min(this.maxHealth, this.health + regenRate * dt);
    } else if (this.satiety <= 0.1 && this.health > 25) {
      this.health = Math.max(25, this.health - 0.5 * dt);
    }

    const baseWear =
      this.climatePhase === 'erosion_storm'
        ? 0.45
        : this.climatePhase === 'pre_weather'
          ? 0.22
          : 0.12;
    const mitigation = Math.max(
      0.45,
      1 - (this.storageLevel * 0.1 + this.restorationWorkshopLevel * 0.12),
    );
    this.settlementUpkeep = Math.max(15, this.settlementUpkeep - baseWear * mitigation * dt);
  }

  private updateCamera(dt: number): void {
    if (this.isTitleMode) {
      this.titleAngle += dt * 0.14;
      const radius = 34;
      const focusX = 24;
      const focusZ = -22;
      this.camera.position.set(
        focusX + Math.cos(this.titleAngle) * radius,
        19 + Math.sin(this.titleAngle * 0.7) * 3,
        focusZ + Math.sin(this.titleAngle) * radius,
      );
      this.camera.lookAt(focusX, 7.5, focusZ);
      return;
    }

    const eyeY = this.playerPos.y + 1.56;
    _vec3.set(this.playerPos.x, eyeY, this.playerPos.z);

    // Camera look direction from yaw/pitch
    const cosP = Math.cos(this.playerPitch);
    _camDir.set(
      -Math.sin(this.playerYaw) * cosP,
      Math.sin(this.playerPitch),
      -Math.cos(this.playerYaw) * cosP,
    ).normalize();

    const desiredDist = this.settings.cameraMode === 'first' ? 0 : 4.4;
    let safeDist = desiredDist;

    if (desiredDist > 0.2) {
      // Raycast backwards to avoid wall clipping
      _vec3B.copy(_camDir).negate();
      const camHit = raycastVoxel(this.world, _vec3, _vec3B, desiredDist + 0.4);
      if (camHit) {
        safeDist = Math.max(0.6, camHit.distance - 0.45);
      }
    }

    this.currentCamDist = THREE.MathUtils.damp(this.currentCamDist, safeDist, 14, dt);

    if (this.currentCamDist < 0.25) {
      this.camera.position.copy(_vec3);
    } else {
      this.camera.position.copy(_vec3).addScaledVector(_camDir, -this.currentCamDist);
    }

    _vec3B.copy(_vec3).addScaledVector(_camDir, 10);
    this.camera.lookAt(_vec3B);
  }

  private updateTargetVoxel(): void {
    if (this.isTitleMode || this.isModalPaused) {
      this.targetHighlightMesh.visible = false;
      this.placePreviewMesh.visible = false;
      this.currentTargetBlock = null;
      this.currentPlacePos = null;
      this.currentTargetHeritageStatus = null;
      this.currentTargetHeritageInfo = null;
      this.currentTargetMismatchInfo = null;
      this.currentTargetEarthenInfo = null;
      return;
    }

    const eyeY = this.playerPos.y + 1.56;
    _rayOrigin.set(this.playerPos.x, eyeY, this.playerPos.z);
    const cosP = Math.cos(this.playerPitch);
    _camDir.set(
      -Math.sin(this.playerYaw) * cosP,
      Math.sin(this.playerPitch),
      -Math.cos(this.playerYaw) * cosP,
    ).normalize();

    const maxReach = this.settings.cameraMode === 'third' ? 7.2 : 5.8;
    const hit = raycastVoxel(this.world, _rayOrigin, _camDir, maxReach);

    if (!hit) {
      this.targetHighlightMesh.visible = false;
      this.placePreviewMesh.visible = false;
      this.currentTargetBlock = null;
      this.currentPlacePos = null;
      this.currentTargetHeritageStatus = null;
      this.currentTargetHeritageInfo = null;
      this.currentTargetMismatchInfo = null;
      this.currentTargetEarthenInfo = null;
      return;
    }

    const [bx, by, bz] = hit.blockPos;
    const [px, py, pz] = hit.placePos;
    const isProtected = this.world.isProtected(bx, by, bz);
    const isDamaged = this.world.isDamaged(bx, by, bz);
    const isRestored = this.world.isRestored(bx, by, bz);
    const isMismatched = this.world.isMismatched(bx, by, bz);
    const key = keyXYZ(bx, by, bz);

    if (isDamaged) {
      const status: HeritageBlockStatus = this.documentedKeys.has(key)
        ? 'documented'
        : 'undocumented';
      const meta = getDamagedBlockMeta(bx, by, bz, hit.blockId);
      this.currentTargetHeritageStatus = status;
      this.currentTargetHeritageInfo = {
        key: meta.key,
        titleFa: meta.titleFa,
        damageTypeFa: meta.damageTypeFa,
        recommendedMaterials: meta.recommendedMaterials,
      };
      this.currentTargetMismatchInfo = null;
    } else if (isMismatched) {
      const rec = this.mismatchedBlocks[key];
      const zoneProfile = getHeritageZoneProfileAt(bx, bz);
      this.currentTargetHeritageStatus = null;
      this.currentTargetHeritageInfo = null;
      this.currentTargetMismatchInfo = {
        key,
        x: bx,
        y: by,
        z: bz,
        titleFa: rec?.titleFa ?? (zoneProfile ? `مداخله ناهمخوان در ${zoneProfile.nameFa}` : 'مداخله ناهمخوان'),
        eraFa: rec?.eraFa ?? zoneProfile?.eraFa ?? 'دوره تاریخی',
        usedItemId: rec?.usedItemId ?? (hit.blockId as ItemId),
        expectedMaterials: rec?.expectedMaterials ?? zoneProfile?.authenticMaterials ?? ['restoration_kit'],
        origin: rec?.origin ?? (isProtected ? 'restoration' : 'zone_placement'),
      };
    } else if (isRestored) {
      const meta = getDamagedBlockMeta(bx, by, bz, 'damaged_stone');
      this.currentTargetHeritageStatus = 'restored';
      this.currentTargetHeritageInfo = {
        key: meta.key,
        titleFa: meta.titleFa,
        damageTypeFa: meta.damageTypeFa,
        recommendedMaterials: meta.recommendedMaterials,
      };
      this.currentTargetMismatchInfo = null;
    } else {
      this.currentTargetHeritageStatus = null;
      this.currentTargetHeritageInfo = null;
      this.currentTargetMismatchInfo = null;
    }

    if (!isDamaged && !isRestored && !isMismatched && isEarthenBlockId(hit.blockId)) {
      const earthenStatus = this.world.getEarthenStatus(bx, by, bz);
      if (earthenStatus) {
        const rec = this.world.getEarthenRecord(bx, by, bz);
        this.currentTargetEarthenInfo = {
          key,
          x: bx,
          y: by,
          z: bz,
          status: earthenStatus,
          coatDurability: rec?.coatDurability ?? 0,
          isProtectedStructure: isProtected,
          requiredKahgel: earthenStatus === 'eroded' ? 2 : 1,
        };
      } else {
        this.currentTargetEarthenInfo = null;
      }
    } else {
      this.currentTargetEarthenInfo = null;
    }

    this.currentTargetBlock = { x: bx, y: by, z: bz, id: hit.blockId, protected: isProtected };
    this.targetHighlightMesh.position.set(bx + 0.5, by + 0.5, bz + 0.5);
    this.targetHighlightMesh.visible = true;

    const highlightHex =
      this.currentTargetMismatchInfo
        ? 0xf43f5e
        : this.currentTargetHeritageStatus === 'undocumented'
          ? 0xf59e0b
          : this.currentTargetHeritageStatus === 'documented'
            ? 0x22d3ee
            : this.currentTargetHeritageStatus === 'restored'
              ? 0x34d399
              : this.currentTargetEarthenInfo
                ? this.currentTargetEarthenInfo.status === 'eroded'
                  ? 0xef4444
                  : this.currentTargetEarthenInfo.status === 'needs_coat'
                    ? 0xf59e0b
                    : 0x34d399
                : isProtected
                  ? 0xe05252
                  : 0xf4c96b;
    (this.targetHighlightMesh.material as THREE.LineBasicMaterial).color.setHex(highlightHex);

    const hasPlaceable = Boolean(
      !this.documentationMode &&
        !isDamaged &&
        !isMismatched &&
        this.selectedHotbarItem &&
        ITEMS[this.selectedHotbarItem]?.placeableBlock,
    );
    const validBounds =
      px >= WORLD_MIN && px <= WORLD_MAX && pz >= WORLD_MIN && pz <= WORLD_MAX && py >= 1 && py < WORLD_HEIGHT;
    const notInsidePlayer = !this.blockIntersectsPlayer(px, py, pz);
    const validPlace = hasPlaceable && validBounds && notInsidePlayer;

    this.currentPlacePos = { x: px, y: py, z: pz, valid: validPlace };
    if (hasPlaceable) {
      this.placePreviewMesh.visible = true;
      this.placePreviewMesh.position.set(px + 0.5, py + 0.5, pz + 0.5);
      this.placePreviewMat.color.setHex(validPlace ? 0x22d1c4 : 0xd94848);
    } else {
      this.placePreviewMesh.visible = false;
    }
  }

  private updateDayNightCycle(dt: number): void {
    const cycleDurationSeconds = 540; // 9 min per full day at 1x
    if (!this.isModalPaused) {
      this.timeOfDay += (dt * this.settings.daySpeedMultiplier) / cycleDurationSeconds;
      if (this.timeOfDay >= 1) {
        this.timeOfDay -= 1;
        this.dayNumber += 1;
      }
    }

    // Sun angle: 0.25 = sunrise (0 rad), 0.5 = noon (PI/2), 0.75 = sunset (PI)
    const sunAngle = (this.timeOfDay - 0.25) * Math.PI * 2;
    const sunElev = Math.sin(sunAngle); // +1 noon, -1 midnight
    const sunX = Math.cos(sunAngle) * 65;
    const sunY = sunElev * 65;

    this.sunLight.position.set(
      this.playerPos.x + sunX,
      Math.max(12, sunY),
      this.playerPos.z + 24,
    );
    this.sunLight.target.position.set(this.playerPos.x, 4, this.playerPos.z);

    // Smooth atmospheric color ramp
    if (sunElev > 0.25) {
      const t = Math.min(1, (sunElev - 0.25) / 0.5);
      _skyCurrent.lerpColors(_skySunset, _skyDay, t);
      this.sunLight.color.lerpColors(_sunColorSunset, _sunColorDay, t);
      this.sunLight.intensity = 1.15 + t * 0.45;
      this.hemiLight.intensity = 0.5 + t * 0.2;
    } else if (sunElev > -0.15) {
      const t = (sunElev + 0.15) / 0.4;
      _skyCurrent.lerpColors(_skyNight, _skySunset, t);
      this.sunLight.color.lerpColors(_sunColorNight, _sunColorSunset, t);
      this.sunLight.intensity = 0.45 + t * 0.7;
      this.hemiLight.intensity = 0.35 + t * 0.15;
    } else {
      _skyCurrent.copy(_skyNight);
      this.sunLight.color.copy(_sunColorNight);
      this.sunLight.intensity = 0.48; // Readable moonlight
      this.hemiLight.intensity = 0.38;
    }

    (this.scene.background as THREE.Color).copy(_skyCurrent);
    if (this.climatePhase === 'pre_weather' && sunElev > -0.05) {
      _skyCurrent.lerp(_skyPreWeather, 0.28);
      this.sunLight.color.lerp(_sunPreWeather, 0.25);
      (this.scene.background as THREE.Color).copy(_skyCurrent);
    } else if (this.climatePhase === 'erosion_storm') {
      _skyCurrent.lerp(_skyStorm, sunElev > 0 ? 0.62 : 0.35);
      this.sunLight.color.lerp(_sunColorStorm, 0.55);
      this.sunLight.intensity *= 0.68;
      this.hemiLight.intensity *= 0.88;
      (this.scene.background as THREE.Color).copy(_skyCurrent);
    }

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(_skyCurrent);
      this.scene.fog.density =
        this.climatePhase === 'erosion_storm'
          ? 0.0155
          : this.climatePhase === 'pre_weather'
            ? 0.0112
            : 0.0095;
    }

    // Night starfield
    const starWeatherScale = this.climatePhase === 'erosion_storm' ? 0.15 : 1.0;
    const nightAlpha = THREE.MathUtils.clamp((-sunElev + 0.05) * 1.4, 0, 0.9) * starWeatherScale;
    (this.starField.material as THREE.PointsMaterial).opacity = nightAlpha;
    this.starField.position.set(this.playerPos.x, 0, this.playerPos.z);

    // Warm torch lights near player at dusk/night
    const torchStrength = THREE.MathUtils.clamp(1.2 - sunElev * 1.6, 0.15, 2.2);
    const sortedTorches = [...this.world.torchPositions]
      .map((tp) => ({
        tp,
        distSq:
          (tp[0] - this.playerPos.x) ** 2 +
          (tp[1] - this.playerPos.y) ** 2 +
          (tp[2] - this.playerPos.z) ** 2,
      }))
      .sort((a, b) => a.distSq - b.distSq);

    const flicker = 0.92 + Math.sin(performance.now() * 0.012) * 0.08;
    for (let i = 0; i < this.torchLights.length; i++) {
      const pl = this.torchLights[i];
      const entry = sortedTorches[i];
      if (entry && entry.distSq < 900) {
        pl.position.set(entry.tp[0] + 0.5, entry.tp[1] + 1.2, entry.tp[2] + 0.5);
        pl.intensity = torchStrength * flicker;
      } else {
        pl.intensity = 0;
      }
    }
  }

  private updateClimateCycle(dt: number): void {
    if (!this.isTitleMode && !this.isModalPaused) {
      const phaseDurationSec =
        this.climatePhase === 'calm'
          ? 32
          : this.climatePhase === 'pre_weather'
            ? 36
            : 24;
      this.climateProgress += (dt * this.settings.daySpeedMultiplier) / phaseDurationSec;

      if (this.climatePhase === 'erosion_storm') {
        if (this.stormWaveIndex === 0 && this.climateProgress >= 0.25) {
          this.executeStormWave();
        } else if (this.stormWaveIndex === 1 && this.climateProgress >= 0.72) {
          this.executeStormWave();
        }
      }

      if (this.climateProgress >= 1) {
        this.transitionClimatePhase(false);
      }
    }

    // Zero-GC rain/dust particles around player
    const showStorm = this.climatePhase === 'erosion_storm';
    const showDust = this.climatePhase === 'pre_weather';
    if (!showStorm && !showDust) {
      this.weatherPoints.visible = false;
      return;
    }

    this.weatherPoints.visible = true;
    this.weatherMat.color.setHex(showStorm ? 0xcfe2f2 : 0xdcb982);
    this.weatherMat.opacity = showStorm ? 0.62 : 0.24;
    this.weatherMat.size = showStorm ? 0.16 : 0.11;

    const fallSpeed = showStorm ? 14.5 : 1.4;
    const driftX = showStorm ? -4.2 : -5.5;
    const baseX = this.playerPos.x;
    const baseY = this.playerPos.y;
    const baseZ = this.playerPos.z;

    for (let i = 0; i < WEATHER_PARTICLE_COUNT; i++) {
      const ix = i * 3;
      let px = this.weatherPos[ix] + driftX * dt;
      let py = this.weatherPos[ix + 1] - fallSpeed * dt;
      let pz = this.weatherPos[ix + 2] + (showStorm ? 1.5 : 0.8) * dt;

      if (py < baseY - 2) {
        py = baseY + 12 + (i % 5);
        px = baseX + (((i * 19) % 34) - 17);
        pz = baseZ + (((i * 23) % 34) - 17);
      }
      if (px < baseX - 18) px += 36;
      else if (px > baseX + 18) px -= 36;
      if (pz < baseZ - 18) pz += 36;
      else if (pz > baseZ + 18) pz -= 36;

      this.weatherPos[ix] = px;
      this.weatherPos[ix + 1] = py;
      this.weatherPos[ix + 2] = pz;
    }
    (this.weatherPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  private updateNpcsAndBeacons(dt: number): void {
    const t = performance.now() * 0.002;
    this.discoveryBeacons.forEach((beacon) => {
      if (!beacon.visible) return;
      const prism = beacon.getObjectByName('beaconPrism');
      if (prism) {
        prism.rotation.y += dt * 1.6;
        prism.position.y = 1.05 + Math.sin(t) * 0.12;
      }
    });

    for (let i = 0; i < this.stationProps.length; i++) {
      const marker = this.stationProps[i].group.getObjectByName('stationMarker');
      if (marker) {
        marker.rotation.y += dt * 1.4;
        marker.position.y = 1.48 + Math.sin(t * 1.3 + i) * 0.08;
      }
    }

    if (this.engineeringBenchGroup) {
      const crystal = this.engineeringBenchGroup.getObjectByName('engineeringCrystal');
      if (crystal) {
        crystal.rotation.y += dt * 1.5;
        crystal.position.y = 1.48 + Math.sin(t * 1.4) * 0.08;
      }
      const wheel = this.engineeringBenchGroup.getObjectByName('sluiceWheel');
      if (wheel) {
        const targetRot = this.persepolisDrainageState.sluiceGateOpen ? Math.PI * 0.75 : 0;
        wheel.rotation.x = THREE.MathUtils.damp(wheel.rotation.x, targetRot, 7, dt);
      }
    }

    this.npcAi.update(
      dt,
      this.world,
      this.playerPos,
      this.timeOfDay,
      this.isTitleMode,
      this.isModalPaused,
    );
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= 14 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 5;
      const s = p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.1, s));
    }
  }

  private detectRegion(x: number, z: number): RegionId {
    for (const r of REGIONS) {
      if (!r.has3DSector) continue;
      if (
        x >= r.bounds.minX &&
        x <= r.bounds.maxX &&
        z >= r.bounds.minZ &&
        z <= r.bounds.maxZ
      ) {
        return r.id;
      }
    }
    return 'settlement';
  }

  private computeNearestInteraction(): InteractionTarget | null {
    if (this.isTitleMode) return null;

    let bestDist = 4.2;
    let best: InteractionTarget | null = null;

    // 1. Check NPCs
    for (const ag of this.npcAi.agents) {
      const d = ag.pos.distanceTo(this.playerPos);
      if (d < bestDist) {
        bestDist = d;
        best = {
          type: 'npc',
          id: ag.def.id,
          titleFa: `گفت‌وگو با ${ag.def.nameFa}`,
          subtitleFa: `${ag.def.roleFa} · ${getFsmStateLabelFa(ag.fsmState)}`,
        };
      }
    }

    // 2. Check targeted damaged block (documentation first, then restoration)
    if (
      this.currentTargetBlock &&
      this.world.isDamaged(
        this.currentTargetBlock.x,
        this.currentTargetBlock.y,
        this.currentTargetBlock.z,
      )
    ) {
      const k = keyXYZ(
        this.currentTargetBlock.x,
        this.currentTargetBlock.y,
        this.currentTargetBlock.z,
      );
      const isDocumented = this.documentedKeys.has(k);
      const titleFa = this.documentationMode
        ? isDocumented
          ? 'بازبینی رکورد مستندات قطعه'
          : 'پایش و مستندنگاری علمی آسیب'
        : isDocumented
          ? 'مرمت قطعه مستندسازی‌شده'
          : 'قطعه آسیب‌دیده (ابتدا مستندنگاری کنید)';
      const subtitleFa = this.documentationMode
        ? 'کلیک یا E برای ثبت تشخیص آسیب در دفترچه'
        : isDocumented
          ? 'با مصالح سازگار انتخابی (E یا راست‌کلیک)'
          : 'برای مرمت، ابتدا با کلید C مستندنگاری کنید';

      return {
        type: 'damaged',
        id: k,
        titleFa,
        subtitleFa,
        extra: {
          x: this.currentTargetBlock.x,
          y: this.currentTargetBlock.y,
          z: this.currentTargetBlock.z,
          blockId: this.currentTargetBlock.id,
        },
      };
    }

    // 2b. Check targeted mismatched heritage intervention for correction
    if (this.currentTargetMismatchInfo && !this.documentationMode) {
      const m = this.currentTargetMismatchInfo;
      const expectedNames = m.expectedMaterials
        .slice(0, 2)
        .map((id) => ITEMS[id]?.nameFa ?? id)
        .join(' یا ');
      return {
        type: 'mismatch',
        id: m.key,
        titleFa: 'اصلاح مداخله ناهمخوان (بازگردانی اصالت)',
        subtitleFa: `جایگزینی با ${expectedNames} (E یا راست‌کلیک)`,
        extra: {
          x: m.x,
          y: m.y,
          z: m.z,
        },
      };
    }

    // 3. Check Discovery Points
    for (const dp of DISCOVERY_POINTS) {
      if (this.discoveredIds.has(dp.id)) continue;
      const d = Math.hypot(
        dp.pos.x + 0.5 - this.playerPos.x,
        dp.pos.y - this.playerPos.y,
        dp.pos.z + 0.5 - this.playerPos.z,
      );
      if (d < bestDist) {
        bestDist = d;
        best = {
          type: 'discovery',
          id: dp.id,
          titleFa: `کاوش باستان‌شناسی: ${dp.titleFa}`,
          subtitleFa: 'ثبت یافته و مطالعه تاریخچه',
        };
      }
    }

    // 4. Check Info Plaques
    for (const pl of INFO_PLAQUES) {
      const d = Math.hypot(
        pl.pos.x + 0.5 - this.playerPos.x,
        pl.pos.y - this.playerPos.y,
        pl.pos.z + 0.5 - this.playerPos.z,
      );
      if (d < bestDist) {
        bestDist = d;
        best = {
          type: 'plaque',
          id: pl.id,
          titleFa: pl.titleFa,
          subtitleFa: 'مطالعه اطلاعات تاریخی مستند',
        };
      }
    }

    // 4b. Check Direct In-World Settlement Building Stations
    for (let i = 0; i < this.stationProps.length; i++) {
      const st = this.stationProps[i];
      const d = Math.hypot(st.x - this.playerPos.x, st.z - this.playerPos.z);
      if (d < 3.4 && !best) {
        best = {
          type: 'building_station',
          id: st.id,
          titleFa: st.titleFa,
          subtitleFa: st.subtitleFa,
        };
      }
    }

    // 4c. Check Persepolis Hydraulic Engineering Bench
    if (!best) {
      const bp = PERSEPOLIS_DRAINAGE_CONFIG.benchPos;
      const dBench = Math.hypot(
        bp.x - this.playerPos.x,
        bp.y - this.playerPos.y,
        bp.z - this.playerPos.z,
      );
      if (dBench < 3.6) {
        best = {
          type: 'engineering_station',
          id: PERSEPOLIS_DRAINAGE_CONFIG.challengeId,
          titleFa: 'سامانه مهندسی آبروهای صفه',
          subtitleFa: this.persepolisDrainageState.completed
            ? 'آبرو فعال و رواناب صفه به‌طور ایمن تخلیه شد'
            : 'لایروبی رسوب، کف‌فرش سنگی و گشودن دریچه آبرو',
        };
      }
    }

    // 5. Check Settlement Building Plots
    for (const b of SETTLEMENT_BUILDINGS) {
      const d = Math.hypot(
        b.plotCenter.x - this.playerPos.x,
        b.plotCenter.z - this.playerPos.z,
      );
      if (d < 4.5 && !best) {
        best = {
          type: 'settlement_plot',
          id: b.id,
          titleFa: `مدیریت بنا: ${b.nameFa}`,
          subtitleFa: 'احداث و ارتقای پایگاه آبادی',
        };
      }
    }

    // 6. Check locked Region Gate if targeted
    if (!best && this.currentTargetBlock?.id === 'region_barrier') {
      best = {
        type: 'region_gate',
        id: 'world_map',
        titleFa: 'گشودن نقشه جهان و شرایط ورود به منطقه',
        subtitleFa: 'سرزمین‌های تاریخی ایران',
      };
    }

    // 7. Check targeted vulnerable earthen block (Mudbrick / Kahgel) when no higher-priority NPC/discovery is active
    if (!best && !this.documentationMode && this.currentTargetEarthenInfo) {
      const info = this.currentTargetEarthenInfo;
      const statusTitle = getEarthenStatusLabelFa(info.status);
      best = {
        type: 'earthen',
        id: info.key,
        titleFa:
          info.status === 'protected_coat'
            ? statusTitle
            : info.status === 'eroded'
              ? 'ترمیم و کاهگل‌کاری خشت فرسوده'
              : 'اندودکاری پیشگیرانه کاهگل',
        subtitleFa:
          info.status === 'protected_coat'
            ? `دوام حفاظتی باقی‌مانده: ${info.coatDurability} فصل`
            : info.status === 'eroded'
              ? 'نیازمند ۲× کاهگل یا ۱× بسته مرمت (E یا راست‌کلیک)'
              : 'مصرف ۱× اندود کاهگل حفاظتی (E یا راست‌کلیک)',
        extra: {
          x: info.x,
          y: info.y,
          z: info.z,
          status: info.status,
        },
      };
    }

    return best;
  }

  private emitHud(): void {
    const regionDef = REGIONS.find((r) => r.id === this.activeRegionId) ?? REGIONS[0];
    this.callbacks.onHudUpdate({
      health: Math.round(this.health),
      maxHealth: this.maxHealth,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      satiety: Math.round(this.satiety),
      maxSatiety: this.maxSatiety,
      isSheltered: this.isPlayerSheltered,
      coins: this.coins,
      heritageScore: this.heritageScore,
      authenticityIndex: this.authenticityIndex,
      activeMismatchesCount: Object.keys(this.mismatchedBlocks).length,
      settlementLevel: this.settlementLevel,
      settlementUpkeep: Math.round(this.settlementUpkeep),
      timeOfDay: this.timeOfDay,
      dayNumber: this.dayNumber,
      dayPhase: getDayPhase(this.timeOfDay),
      climatePhase: this.climatePhase,
      climateProgress: this.climateProgress,
      climateCycleNumber: this.climateCycleNumber,
      earthenStats: this.earthenStats,
      regionId: this.activeRegionId,
      regionNameFa: regionDef.nameFa,
      cameraMode: this.settings.cameraMode,
      pointerLocked: this.pointerLocked,
      documentationMode: this.documentationMode,
      nearestInteraction: this.nearestInteraction,
      targetBlockId: this.currentTargetBlock?.id ?? null,
      targetBlockProtected: this.currentTargetBlock?.protected ?? false,
      targetHeritageStatus: this.currentTargetHeritageStatus,
      targetHeritageInfo: this.currentTargetHeritageInfo,
      targetMismatchInfo: this.currentTargetMismatchInfo,
      targetZoneProfile: getHeritageZoneProfile(this.activeRegionId),
      targetEarthenInfo: this.currentTargetEarthenInfo,
      npcStatuses: this.npcAi.getStatusSummaries(),
      persepolisDrainageDone: this.persepolisDrainageState.completed,
      canPlaceBlock: Boolean(this.currentPlacePos?.valid),
      playerPos: {
        x: Number(this.playerPos.x.toFixed(2)),
        y: Number(this.playerPos.y.toFixed(2)),
        z: Number(this.playerPos.z.toFixed(2)),
      },
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      if (!this.isTitleMode && !this.isModalPaused) {
        this.updatePlayerPhysics(dt);
        this.updateVitalityAndUpkeep(dt);
        this.updateTargetVoxel();
      } else {
        this.targetHighlightMesh.visible = false;
        this.placePreviewMesh.visible = false;
        this.currentTargetHeritageStatus = null;
        this.currentTargetHeritageInfo = null;
        this.currentTargetMismatchInfo = null;
        this.currentTargetEarthenInfo = null;
      }

      this.updateCamera(dt);
      this.updateDayNightCycle(dt);
      this.updateClimateCycle(dt);
      this.updateNpcsAndBeacons(dt);
      this.updateParticles(dt);

      const nextInteract = this.computeNearestInteraction();
      const interactChanged =
        nextInteract?.id !== this.nearestInteraction?.id ||
        nextInteract?.type !== this.nearestInteraction?.type ||
        nextInteract?.subtitleFa !== this.nearestInteraction?.subtitleFa;
      this.nearestInteraction = nextInteract;

      const targetKey = this.currentTargetHeritageInfo?.key ?? '';
      const mismatchKey = this.currentTargetMismatchInfo?.key ?? '';
      const earthenKey = this.currentTargetEarthenInfo?.key ?? '';
      const earthenStatusStr = this.currentTargetEarthenInfo?.status ?? '';
      const targetChanged =
        targetKey !== this.lastEmittedTargetKey ||
        this.currentTargetHeritageStatus !== this.lastEmittedTargetStatus ||
        mismatchKey !== this.lastEmittedMismatchKey ||
        earthenKey !== this.lastEmittedEarthenKey ||
        earthenStatusStr !== this.lastEmittedEarthenStatus;
      this.lastEmittedTargetKey = targetKey;
      this.lastEmittedTargetStatus = this.currentTargetHeritageStatus;
      this.lastEmittedMismatchKey = mismatchKey;
      this.lastEmittedEarthenKey = earthenKey;
      this.lastEmittedEarthenStatus = earthenStatusStr;

      this.hudEmitAccum += dt;
      if (interactChanged || targetChanged || this.hudEmitAccum >= 0.1) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();

    this.chunkMeshes.forEach((pair) => {
      if (pair.opaque) pair.opaque.geometry.dispose();
      if (pair.translucent) pair.translucent.geometry.dispose();
    });
    this.weatherPoints.geometry.dispose();
    this.weatherMat.dispose();
    this.atlasTex.dispose();
    this.opaqueMat.dispose();
    this.translucentMat.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
