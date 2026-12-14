export type BlockId =
  | 'air'
  | 'grass_steppe'
  | 'soil'
  | 'sand'
  | 'raw_stone'
  | 'achaemenid_stone'
  | 'traditional_brick'
  | 'mud_brick'
  | 'clay'
  | 'turquoise_tile'
  | 'wood'
  | 'marble'
  | 'sandstone'
  | 'persian_pattern'
  | 'copper_ore'
  | 'water_source'
  | 'cobble_path'
  | 'torch_brazier'
  | 'damaged_stone'
  | 'damaged_relief'
  | 'region_barrier'
  | 'foliage';

export type ItemId =
  | Exclude<BlockId, 'air' | 'damaged_stone' | 'damaged_relief' | 'region_barrier' | 'foliage'>
  | 'prepared_clay'
  | 'brick_material'
  | 'metal_ore'
  | 'water'
  | 'food'
  | 'artifact_shards'
  | 'simple_tool'
  | 'restoration_kit'
  | 'building_kit'
  | 'kahgel';

export type ItemCategory = 'block' | 'resource' | 'tool' | 'consumable' | 'artifact';

export interface ItemDef {
  id: ItemId;
  nameFa: string;
  category: ItemCategory;
  placeableBlock?: BlockId;
  descriptionFa: string;
  colorHex: string;
  basePrice: number;
}

export interface CraftingRecipe {
  id: string;
  outputId: ItemId;
  outputQty: number;
  titleFa: string;
  descriptionFa: string;
  requiresBuilding?: SettlementBuildingId;
  ingredients: Array<{ itemId: ItemId; qty: number }>;
}

export type SettlementBuildingId =
  | 'workshop'
  | 'storage'
  | 'archaeology_center'
  | 'restoration_workshop'
  | 'research_center'
  | 'marketplace'
  | 'residential';

export interface SettlementBuildingDef {
  id: SettlementBuildingId;
  nameFa: string;
  roleFa: string;
  benefitFa: string;
  plotCenter: { x: number; z: number };
  baseCost: Array<{ itemId: ItemId; qty: number }>;
}

export interface SettlementBuildingState {
  id: SettlementBuildingId;
  level: number;
  assignedNpcId?: NPCId;
}

export type NPCId =
  | 'archaeologist'
  | 'restorer'
  | 'craftsman'
  | 'guide'
  | 'researcher'
  | 'merchant';

export interface NPCDef {
  id: NPCId;
  nameFa: string;
  roleFa: string;
  greetingFa: string;
  hintsFa: string[];
  homePos: { x: number; y: number; z: number };
  patrolRadius: number;
  shirtColor: number;
  hatColor: number;
  accentColor: number;
  actionType: 'missions' | 'restore' | 'craft' | 'guide' | 'encyclopedia' | 'trade';
  actionLabelFa: string;
}

export type RegionId =
  | 'settlement'
  | 'persepolis'
  | 'naqsh_e_jahan'
  | 'bam'
  | 'chogha_zanbil'
  | 'yazd'
  | 'hegmataneh';

export type SiteReadinessPhase = 'playable_3d' | 'planned_3d' | 'codex_only';

export interface SiteSectorBlueprint {
  chunkBuilderId: string;
  targetCenter: { x: number; z: number };
  plannedMaterials: ItemId[];
  structuralDistinctionFa: string;
  plannedEngineeringMechanicFa: string;
}

export interface SiteRegistryEntry {
  id: RegionId;
  nameFa: string;
  provinceFa: string;
  eraFa: string;
  readiness: SiteReadinessPhase;
  phaseOrder: number;
  summaryFa: string;
  unlockHintFa: string;
  verifiedHistoryFa: string;
  gameReconstructionNoteFa: string;
  architecturalProfileFa: string;
  encyclopediaEntryIds: string[];
  engineeringChallengeId?: 'persepolis_drainage';
  spawnPos: { x: number; y: number; z: number };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  defaultUnlocked: boolean;
  has3DSector: boolean;
  futureBlueprint?: SiteSectorBlueprint;
}

export interface RegionDef {
  id: RegionId;
  nameFa: string;
  provinceFa: string;
  eraFa: string;
  readiness?: SiteReadinessPhase;
  summaryFa: string;
  unlockHintFa: string;
  spawnPos: { x: number; y: number; z: number };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  defaultUnlocked: boolean;
  has3DSector: boolean;
}

export interface DiscoveryPoint {
  id: string;
  regionId: RegionId;
  titleFa: string;
  pos: { x: number; y: number; z: number };
  rewardCoins: number;
  rewardShards: number;
  encyclopediaId: string;
  verifiedFactFa: string;
  reconstructionNoteFa: string;
}

export interface InfoPlaqueDef {
  id: string;
  regionId: RegionId;
  titleFa: string;
  pos: { x: number; y: number; z: number };
  factFa: string;
  encyclopediaId?: string;
}

export interface EncyclopediaEntry {
  id: string;
  titleFa: string;
  regionNameFa: string;
  periodFa: string;
  verifiedSummaryFa: string;
  gameplayNoteFa: string;
}

export interface MissionStepDef {
  id: string;
  textFa: string;
}

export interface MissionDef {
  id: string;
  titleFa: string;
  descriptionFa: string;
  isMain: boolean;
  steps: MissionStepDef[];
  rewardCoins: number;
  rewardHeritage: number;
  rewardItems?: Array<{ itemId: ItemId; qty: number }>;
}

export interface MissionProgress {
  completedStepIds: string[];
  completed: boolean;
}

export interface TradeOffer {
  id: string;
  itemId: ItemId;
  buyPrice: number;
  sellPrice: number;
  stockPerVisit: number;
}

export interface GameSettings {
  cameraMode: 'third' | 'first';
  fov: number;
  sensitivity: number;
  daySpeedMultiplier: number;
  muted: boolean;
  showMobileControls: boolean;
  shadowsEnabled: boolean;
}

export type ActiveModal =
  | 'none'
  | 'pause'
  | 'inventory'
  | 'settlement'
  | 'map'
  | 'missions'
  | 'encyclopedia'
  | 'npc';

export type ActiveStationId = 'storage' | 'workshop' | 'restoration_workshop';

export interface PersepolisDrainageState {
  clearedSiltKeys: string[];
  liningPlaced: boolean;
  liningMaterialValid: boolean;
  liningBlockId?: BlockId;
  sluiceGateOpen: boolean;
  completed: boolean;
  completedAt?: number;
}

export interface EngineeringChallengeState {
  persepolisDrainage: PersepolisDrainageState;
  completedChallengeIds: string[];
}

export type HeritageBlockStatus = 'undocumented' | 'documented' | 'restored';

export interface DamagedBlockMeta {
  key: string;
  coords: { x: number; y: number; z: number };
  regionId: RegionId;
  blockId: 'damaged_stone' | 'damaged_relief';
  restoreTargetBlock: BlockId;
  titleFa: string;
  eraFa: string;
  damageTypeFa: string;
  recommendedMaterials: ItemId[];
  verifiedFactFa: string;
  reconstructionNoteFa: string;
}

export type AuthenticityStatus = 'authentic' | 'mismatched';

export interface HeritageZoneProfile {
  regionId: RegionId;
  nameFa: string;
  eraFa: string;
  authenticMaterials: ItemId[];
  fitReasonFa: string;
  mismatchTipFa: string;
}

export interface MismatchRecord {
  key: string;
  coords: { x: number; y: number; z: number };
  regionId: RegionId;
  eraFa: string;
  titleFa: string;
  placedBlockId: BlockId;
  usedItemId: ItemId;
  expectedMaterials: ItemId[];
  origin: 'restoration' | 'zone_placement';
  originalBlockId: BlockId;
  penaltyApplied: number;
  createdAt: number;
}

export interface AuthenticityLogEntry {
  id: string;
  key: string;
  titleFa: string;
  eraFa: string;
  usedItemId: ItemId;
  outcome: 'authentic' | 'mismatched' | 'corrected';
  delta: number;
  noteFa: string;
  timestamp: number;
}

export interface TargetMismatchInfo {
  key: string;
  x: number;
  y: number;
  z: number;
  titleFa: string;
  eraFa: string;
  usedItemId: ItemId;
  expectedMaterials: ItemId[];
  origin: 'restoration' | 'zone_placement';
}

export interface DocumentationRecord {
  key: string;
  coords: { x: number; y: number; z: number };
  regionId: RegionId;
  regionNameFa: string;
  blockId: 'damaged_stone' | 'damaged_relief';
  titleFa: string;
  eraFa: string;
  damageTypeFa: string;
  recommendedMaterials: ItemId[];
  verifiedFactFa: string;
  reconstructionNoteFa: string;
  status: Exclude<HeritageBlockStatus, 'undocumented'>;
  documentedAt: number;
  restoredAt?: number;
  usedMaterialId?: ItemId;
  authenticityStatus?: AuthenticityStatus;
  authenticityNoteFa?: string;
}

export type DayPhase = 'day' | 'dusk' | 'night';

export type NpcFsmState =
  | 'WORK_AT_ASSIGNED_BUILDING'
  | 'PATROL_STATION'
  | 'WANDER_AREA'
  | 'RETURN_TO_SHELTER'
  | 'REST_AT_SHELTER'
  | 'INTERACT_WITH_PLAYER';

export interface NpcRuntimeSummary {
  id: NPCId;
  fsmState: NpcFsmState;
  assignedBuildingId?: SettlementBuildingId;
  stateLabelFa: string;
  targetLabelFa: string;
  isStuckFallback?: boolean;
}

export interface SettlementProductivity {
  craftCoinBonus: number;
  craftHeritageBonus: number;
  gatherBonusInterval: number;
  archaeologyBonusCoins: number;
  archaeologyBonusHeritage: number;
  restorationBonusCoins: number;
  restorationBonusHeritage: number;
  researchHeritageBonus: number;
  marketDiscount: number;
  marketSellBonus: number;
  specialistSlots: number;
  assignedCount: number;
  synergyCount: number;
}

export type ClimatePhase = 'calm' | 'pre_weather' | 'erosion_storm';

export type EarthenCoatStatus = 'protected_coat' | 'needs_coat' | 'eroded';

export interface EarthenBlockRecord {
  status: EarthenCoatStatus;
  coatDurability: number;
  updatedAt: number;
}

export interface TargetEarthenInfo {
  key: string;
  x: number;
  y: number;
  z: number;
  status: EarthenCoatStatus;
  coatDurability: number;
  isProtectedStructure: boolean;
  requiredKahgel: number;
}

export interface InteractionTarget {
  type:
    | 'npc'
    | 'discovery'
    | 'plaque'
    | 'damaged'
    | 'mismatch'
    | 'earthen'
    | 'building_station'
    | 'engineering_station'
    | 'settlement_plot'
    | 'region_gate';
  id: string;
  titleFa: string;
  subtitleFa: string;
  extra?: Record<string, unknown>;
}

export interface HudSnapshot {
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  satiety: number;
  maxSatiety: number;
  isSheltered: boolean;
  coins: number;
  heritageScore: number;
  authenticityIndex: number;
  activeMismatchesCount: number;
  settlementLevel: number;
  settlementUpkeep: number;
  timeOfDay: number;
  dayNumber: number;
  dayPhase: DayPhase;
  climatePhase: ClimatePhase;
  climateProgress: number;
  climateCycleNumber: number;
  earthenStats: {
    protectedCount: number;
    needsCoatCount: number;
    erodedCount: number;
  };
  regionId: RegionId;
  regionNameFa: string;
  cameraMode: 'third' | 'first';
  pointerLocked: boolean;
  documentationMode: boolean;
  nearestInteraction: InteractionTarget | null;
  targetBlockId: BlockId | null;
  targetBlockProtected: boolean;
  targetHeritageStatus: HeritageBlockStatus | null;
  targetHeritageInfo: {
    key: string;
    titleFa: string;
    damageTypeFa: string;
    recommendedMaterials: ItemId[];
  } | null;
  targetMismatchInfo: TargetMismatchInfo | null;
  targetZoneProfile: HeritageZoneProfile | null;
  targetEarthenInfo: TargetEarthenInfo | null;
  npcStatuses: Partial<Record<NPCId, NpcRuntimeSummary>>;
  persepolisDrainageDone: boolean;
  canPlaceBlock: boolean;
  playerPos: { x: number; y: number; z: number };
}

export interface VoxelDelta {
  key: string;
  blockId: BlockId;
}

export interface SaveGameData {
  version: number;
  savedAt: number;
  playerPos: { x: number; y: number; z: number };
  playerYaw: number;
  playerPitch: number;
  health: number;
  stamina: number;
  satiety: number;
  settlementUpkeep: number;
  lastRationClaimDay: number;
  coins: number;
  heritageScore: number;
  authenticityIndex: number;
  authenticInterventionsCount: number;
  mismatchedInterventionsCount: number;
  timeOfDay: number;
  dayNumber: number;
  climatePhase: ClimatePhase;
  climateProgress: number;
  climateCycleNumber: number;
  inventory: Partial<Record<ItemId, number>>;
  hotbar: ItemId[];
  selectedHotbarIndex: number;
  voxelDeltas: Record<string, BlockId>;
  restoredBlocks: string[];
  documentedBlocks: Record<string, DocumentationRecord>;
  mismatchedBlocks: Record<string, MismatchRecord>;
  authenticityLog: AuthenticityLogEntry[];
  authenticZoneKeys: string[];
  earthenStates: Record<string, EarthenBlockRecord>;
  settlementBuildings: Record<SettlementBuildingId, SettlementBuildingState>;
  missions: Record<string, MissionProgress>;
  discoveredIds: string[];
  visitedPlaqueIds: string[];
  unlockedRegions: RegionId[];
  unlockedEncyclopediaIds: string[];
  studiedPlannedSiteIds: RegionId[];
  engineering: EngineeringChallengeState;
  builtPlayerBlocksCount: number;
  gatheredCount: number;
  craftedCount: number;
  tradedCount: number;
  kahgelCoatedCount: number;
  settings: GameSettings;
}
