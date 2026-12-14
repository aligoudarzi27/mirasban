import { INITIAL_HOTBAR, INITIAL_INVENTORY } from '../data/itemsAndRecipes';
import {
  INITIAL_AUTHENTICITY_INDEX,
  MISSIONS,
  SETTLEMENT_BUILDINGS,
} from '../data/worldContent';
import {
  EngineeringChallengeState,
  GameSettings,
  MissionProgress,
  RegionId,
  SaveGameData,
  SettlementBuildingId,
  SettlementBuildingState,
} from '../types/game';

const STORAGE_KEY = 'heritage_guardians_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  cameraMode: 'third',
  fov: 72,
  sensitivity: 1.0,
  daySpeedMultiplier: 1.0,
  muted: false,
  showMobileControls:
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 820),
  shadowsEnabled: true,
};

export function createInitialSettlementState(): Record<
  SettlementBuildingId,
  SettlementBuildingState
> {
  const rec = {} as Record<SettlementBuildingId, SettlementBuildingState>;
  for (const b of SETTLEMENT_BUILDINGS) {
    rec[b.id] = { id: b.id, level: 0 };
  }
  return rec;
}

export function createInitialMissionState(): Record<string, MissionProgress> {
  const rec: Record<string, MissionProgress> = {};
  for (const m of MISSIONS) {
    rec[m.id] = {
      completedStepIds: m.id === 'mission_welcome' ? ['step_explore_settlement'] : [],
      completed: false,
    };
  }
  return rec;
}

export function createNewGameState(): SaveGameData {
  return {
    version: 1,
    savedAt: Date.now(),
    playerPos: { x: 0, y: 4.1, z: 6 },
    playerYaw: Math.PI,
    playerPitch: -0.14,
    health: 100,
    stamina: 100,
    satiety: 100,
    settlementUpkeep: 100,
    lastRationClaimDay: 0,
    coins: 50,
    heritageScore: 10,
    authenticityIndex: INITIAL_AUTHENTICITY_INDEX,
    authenticInterventionsCount: 0,
    mismatchedInterventionsCount: 0,
    timeOfDay: 0.36,
    dayNumber: 1,
    climatePhase: 'calm',
    climateProgress: 0,
    climateCycleNumber: 1,
    inventory: { ...INITIAL_INVENTORY },
    hotbar: [...INITIAL_HOTBAR],
    selectedHotbarIndex: 0,
    voxelDeltas: {},
    restoredBlocks: [],
    documentedBlocks: {},
    mismatchedBlocks: {},
    authenticityLog: [],
    authenticZoneKeys: [],
    earthenStates: {},
    settlementBuildings: createInitialSettlementState(),
    missions: createInitialMissionState(),
    discoveredIds: [],
    visitedPlaqueIds: [],
    unlockedRegions: ['settlement', 'persepolis'],
    unlockedEncyclopediaIds: ['enc_persepolis_overview'],
    studiedPlannedSiteIds: [],
    engineering: createInitialEngineeringState(),
    builtPlayerBlocksCount: 0,
    gatheredCount: 0,
    craftedCount: 0,
    tradedCount: 0,
    kahgelCoatedCount: 0,
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function createInitialEngineeringState(): EngineeringChallengeState {
  return {
    persepolisDrainage: {
      clearedSiltKeys: [],
      liningPlaced: false,
      liningMaterialValid: false,
      sluiceGateOpen: false,
      completed: false,
    },
    completedChallengeIds: [],
  };
}

export function loadSavedGame(): SaveGameData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveGameData>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) return null;
    const fresh = createNewGameState();
    return {
      ...fresh,
      ...parsed,
      inventory: { ...parsed.inventory },
      hotbar: Array.isArray(parsed.hotbar) && parsed.hotbar.length === 9 ? parsed.hotbar : fresh.hotbar,
      satiety:
        typeof parsed.satiety === 'number' && Number.isFinite(parsed.satiety)
          ? Math.max(0, Math.min(100, parsed.satiety))
          : 100,
      settlementUpkeep:
        typeof parsed.settlementUpkeep === 'number' && Number.isFinite(parsed.settlementUpkeep)
          ? Math.max(15, Math.min(100, parsed.settlementUpkeep))
          : 100,
      lastRationClaimDay:
        typeof parsed.lastRationClaimDay === 'number' ? parsed.lastRationClaimDay : 0,
      documentedBlocks: parsed.documentedBlocks ?? {},
      restoredBlocks: Array.isArray(parsed.restoredBlocks) ? parsed.restoredBlocks : [],
      mismatchedBlocks: parsed.mismatchedBlocks ?? {},
      authenticityLog: Array.isArray(parsed.authenticityLog) ? parsed.authenticityLog : [],
      authenticZoneKeys: Array.isArray(parsed.authenticZoneKeys) ? parsed.authenticZoneKeys : [],
      authenticityIndex:
        typeof parsed.authenticityIndex === 'number' && Number.isFinite(parsed.authenticityIndex)
          ? Math.max(0, Math.min(100, parsed.authenticityIndex))
          : INITIAL_AUTHENTICITY_INDEX,
      authenticInterventionsCount:
        typeof parsed.authenticInterventionsCount === 'number'
          ? parsed.authenticInterventionsCount
          : 0,
      mismatchedInterventionsCount:
        typeof parsed.mismatchedInterventionsCount === 'number'
          ? parsed.mismatchedInterventionsCount
          : 0,
      earthenStates: parsed.earthenStates ?? {},
      climatePhase:
        parsed.climatePhase === 'pre_weather' || parsed.climatePhase === 'erosion_storm'
          ? parsed.climatePhase
          : 'calm',
      climateProgress:
        typeof parsed.climateProgress === 'number' && Number.isFinite(parsed.climateProgress)
          ? parsed.climateProgress
          : 0,
      climateCycleNumber:
        typeof parsed.climateCycleNumber === 'number' && parsed.climateCycleNumber >= 1
          ? parsed.climateCycleNumber
          : 1,
      kahgelCoatedCount:
        typeof parsed.kahgelCoatedCount === 'number' ? parsed.kahgelCoatedCount : 0,
      studiedPlannedSiteIds: Array.isArray(parsed.studiedPlannedSiteIds)
        ? (parsed.studiedPlannedSiteIds as RegionId[])
        : [],
      engineering: {
        persepolisDrainage: {
          ...fresh.engineering.persepolisDrainage,
          ...(parsed.engineering?.persepolisDrainage ?? {}),
          clearedSiltKeys: Array.isArray(parsed.engineering?.persepolisDrainage?.clearedSiltKeys)
            ? parsed.engineering!.persepolisDrainage.clearedSiltKeys
            : [],
        },
        completedChallengeIds: Array.isArray(parsed.engineering?.completedChallengeIds)
          ? parsed.engineering!.completedChallengeIds
          : [],
      },
      settlementBuildings: { ...fresh.settlementBuildings, ...parsed.settlementBuildings },
      missions: { ...fresh.missions, ...parsed.missions },
      settings: { ...fresh.settings, ...parsed.settings },
    };
  } catch {
    return null;
  }
}

export function saveGameToStorage(data: SaveGameData): boolean {
  try {
    const payload: SaveGameData = {
      ...data,
      savedAt: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function formatTimeFa(timeOfDay: number): { clock: string; phaseFa: string } {
  const totalMinutes = Math.floor(((timeOfDay % 1) + 1) % 1 * 24 * 60);
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  const clock = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

  let phaseFa = 'روز';
  if (hh >= 5 && hh < 7) phaseFa = 'بامداد';
  else if (hh >= 7 && hh < 12) phaseFa = 'صبح';
  else if (hh >= 12 && hh < 15) phaseFa = 'ظهر';
  else if (hh >= 15 && hh < 18) phaseFa = 'عصر';
  else if (hh >= 18 && hh < 20) phaseFa = 'غروب';
  else phaseFa = 'شب';

  return { clock, phaseFa };
}
