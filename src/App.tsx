import { BookOpen, Sparkles, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { EngineeringOverlay } from './components/EngineeringOverlay';
import { GameHUD } from './components/GameHUD';
import { GameModals } from './components/GameModals';
import { MobileControls } from './components/MobileControls';
import { StationOverlay } from './components/StationOverlay';
import { TitleScreen } from './components/TitleScreen';
import { BLOCK_DROP_MAP, CRAFTING_RECIPES, ITEMS } from './data/itemsAndRecipes';
import { canTeleportToSite, getSiteEntry } from './data/siteRegistry';
import {
  DISCOVERY_POINTS,
  INFO_PLAQUES,
  INITIAL_AUTHENTICITY_INDEX,
  MISSIONS,
  NPCS,
  PERSEPOLIS_DRAINAGE_CONFIG,
  REGIONS,
  SETTLEMENT_BUILDINGS,
  computeSettlementProductivity,
  getAuthenticityFitReasonFa,
  getDamagedBlockMeta,
  getDayPhase,
  getHeritageZoneProfileAt,
} from './data/worldContent';
import { GameEngine } from './engine/GameEngine';
import {
  clearSavedGame,
  createNewGameState,
  loadSavedGame,
  saveGameToStorage,
} from './state/persistence';
import {
  ActiveModal,
  ActiveStationId,
  AuthenticityLogEntry,
  BlockId,
  DocumentationRecord,
  EarthenCoatStatus,
  GameSettings,
  HudSnapshot,
  InteractionTarget,
  ItemId,
  MismatchRecord,
  NPCId,
  PersepolisDrainageState,
  RegionId,
  SaveGameData,
  SettlementBuildingId,
} from './types/game';

interface InfoCardPopup {
  titleFa: string;
  verifiedFactFa: string;
  reconstructionNoteFa?: string;
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const initialSave = useRef<SaveGameData | null>(loadSavedGame());
  const [hasSavedGame, setHasSavedGame] = useState<boolean>(() => Boolean(initialSave.current));
  const [savedTimestamp, setSavedTimestamp] = useState<number | undefined>(
    () => initialSave.current?.savedAt,
  );

  const [gameState, setGameState] = useState<SaveGameData>(
    () => initialSave.current ?? createNewGameState(),
  );
  const stateRef = useRef<SaveGameData>(gameState);
  stateRef.current = gameState;

  const [isTitleMode, setIsTitleMode] = useState(true);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [activeStationId, setActiveStationId] = useState<ActiveStationId | null>(null);
  const activeStationRef = useRef<ActiveStationId | null>(null);
  activeStationRef.current = activeStationId;
  const [activeEngineeringId, setActiveEngineeringId] = useState<'persepolis_drainage' | null>(null);
  const activeEngineeringRef = useRef<'persepolis_drainage' | null>(null);
  activeEngineeringRef.current = activeEngineeringId;
  const [activeNpcId, setActiveNpcId] = useState<NPCId | null>(null);
  const [infoPopup, setInfoPopup] = useState<InfoCardPopup | null>(null);
  const [restorerGifted, setRestorerGifted] = useState(false);
  const [documentationMode, setDocumentationMode] = useState(false);

  const [toast, setToast] = useState<{
    text: string;
    tone: 'info' | 'warning' | 'success';
  } | null>(null);
  const toastTimerRef = useRef<number>(0);

  const [hud, setHud] = useState<HudSnapshot>({
    health: 100,
    maxHealth: 100,
    stamina: 100,
    maxStamina: 100,
    satiety: gameState.satiety,
    maxSatiety: 100,
    isSheltered: false,
    coins: gameState.coins,
    heritageScore: gameState.heritageScore,
    authenticityIndex: gameState.authenticityIndex,
    activeMismatchesCount: Object.keys(gameState.mismatchedBlocks).length,
    settlementLevel: 0,
    settlementUpkeep: gameState.settlementUpkeep,
    timeOfDay: gameState.timeOfDay,
    dayPhase: getDayPhase(gameState.timeOfDay),
    dayNumber: gameState.dayNumber,
    climatePhase: gameState.climatePhase,
    climateProgress: gameState.climateProgress,
    climateCycleNumber: gameState.climateCycleNumber,
    earthenStats: { protectedCount: 0, needsCoatCount: 0, erodedCount: 0 },
    regionId: 'settlement',
    regionNameFa: 'آبادی مرکزی میراث‌بان',
    cameraMode: gameState.settings.cameraMode,
    pointerLocked: false,
    documentationMode: false,
    nearestInteraction: null,
    targetBlockId: null,
    targetBlockProtected: false,
    targetHeritageStatus: null,
    targetHeritageInfo: null,
    targetMismatchInfo: null,
    targetZoneProfile: null,
    targetEarthenInfo: null,
    canPlaceBlock: false,
    playerPos: gameState.playerPos,
    npcStatuses: {},
    persepolisDrainageDone: gameState.engineering.persepolisDrainage.completed,
  });

  const showToast = useCallback(
    (text: string, tone: 'info' | 'warning' | 'success' = 'info') => {
      setToast({ text, tone });
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3600);
    },
    [],
  );

  // Helper to evaluate mission step completions & region unlocks
  const applyProgressAndUnlocks = useCallback(
    (
      draft: SaveGameData,
      stepMarks: Array<{ missionId: string; stepId: string }>,
    ): SaveGameData => {
      const nextMissions = { ...draft.missions };
      let addedCoins = 0;
      let addedHeritage = 0;
      const nextInv = { ...draft.inventory };
      const completedMessages: string[] = [];

      for (const { missionId, stepId } of stepMarks) {
        const mDef = MISSIONS.find((m) => m.id === missionId);
        if (!mDef) continue;
        const cur = nextMissions[missionId] ?? { completedStepIds: [], completed: false };
        if (cur.completed || cur.completedStepIds.includes(stepId)) continue;

        const updatedSteps = [...cur.completedStepIds, stepId];
        const allDone = mDef.steps.every((s) => updatedSteps.includes(s.id));
        nextMissions[missionId] = {
          completedStepIds: updatedSteps,
          completed: allDone,
        };

        if (allDone) {
          addedCoins += mDef.rewardCoins;
          addedHeritage += mDef.rewardHeritage;
          mDef.rewardItems?.forEach((ri) => {
            nextInv[ri.itemId] = (nextInv[ri.itemId] ?? 0) + ri.qty;
          });
          completedMessages.push(`مأموریت «${mDef.titleFa}» تکمیل شد! (+${mDef.rewardCoins} سکه)`);
        }
      }

      const nextCoins = draft.coins + addedCoins;
      const nextHeritage = draft.heritageScore + addedHeritage;

      // Evaluate region unlocks
      const nextUnlocked = new Set<RegionId>(draft.unlockedRegions);
      const totalBuildingLevels = Object.values(draft.settlementBuildings).reduce(
        (acc, b) => acc + b.level,
        0,
      );

      if (nextMissions.mission_welcome?.completed && nextHeritage >= 30 && !nextUnlocked.has('naqsh_e_jahan')) {
        nextUnlocked.add('naqsh_e_jahan');
        completedMessages.push('منطقه «میدان نقش جهان (اصفهان)» آزاد شد!');
      }
      if (totalBuildingLevels >= 2 && (nextInv.mud_brick ?? 0) >= 4 && !nextUnlocked.has('bam')) {
        nextUnlocked.add('bam');
        completedMessages.push('منطقه «ارگ بم (کرمان)» آزاد شد!');
      }
      if (draft.restoredBlocks.length >= 2 && !nextUnlocked.has('yazd')) {
        nextUnlocked.add('yazd');
        completedMessages.push('منطقه «بافت تاریخی یزد» آزاد شد!');
      }
      const nextEncIds = new Set<string>(draft.unlockedEncyclopediaIds);
      if (draft.discoveredIds.length >= 4 && totalBuildingLevels >= 2 && !nextUnlocked.has('chogha_zanbil')) {
        nextUnlocked.add('chogha_zanbil');
        nextEncIds.add('enc_chogha_zanbil');
        completedMessages.push('منطقه «زیگورات چغازنبیل» در دانشنامه و نقشه آزاد شد!');
      }
      if (draft.unlockedEncyclopediaIds.length >= 5 && nextHeritage >= 80 && !nextUnlocked.has('hegmataneh')) {
        nextUnlocked.add('hegmataneh');
        nextEncIds.add('enc_hegmataneh');
        completedMessages.push('منطقه «تپه هگمتانه» در دانشنامه و نقشه آزاد شد!');
      }

      if (completedMessages.length > 0) {
        soundEngine.playDiscovery();
        showToast(completedMessages[0], 'success');
      }

      return {
        ...draft,
        coins: nextCoins,
        heritageScore: nextHeritage,
        inventory: nextInv,
        missions: nextMissions,
        unlockedRegions: Array.from(nextUnlocked),
        unlockedEncyclopediaIds: Array.from(nextEncIds),
      };
    },
    [showToast],
  );

  // Sync React state to Engine whenever key world-visible values change
  const syncEngine = useCallback((state: SaveGameData) => {
    const engine = engineRef.current;
    if (!engine) return;
    const totalLevels = Object.values(state.settlementBuildings).reduce(
      (s, b) => s + b.level,
      0,
    );
    const selectedItem = state.hotbar[state.selectedHotbarIndex] ?? null;
    engine.syncExternalState({
      coins: state.coins,
      heritageScore: state.heritageScore,
      authenticityIndex: state.authenticityIndex,
      settlementLevel: totalLevels,
      selectedHotbarItem: selectedItem,
      discoveredIds: state.discoveredIds,
      documentedKeys: Object.keys(state.documentedBlocks),
      mismatchedBlocks: state.mismatchedBlocks,
      unlockedRegions: state.unlockedRegions,
      settlementBuildings: state.settlementBuildings,
    });
  }, []);

  const persistSnapshot = useCallback((stateToSave?: SaveGameData): boolean => {
    const engine = engineRef.current;
    const base = stateToSave ?? stateRef.current;
    const full: SaveGameData = engine
      ? {
          ...base,
          playerPos: {
            x: Number(engine.playerPos.x.toFixed(2)),
            y: Number(engine.playerPos.y.toFixed(2)),
            z: Number(engine.playerPos.z.toFixed(2)),
          },
          playerYaw: engine.playerYaw,
          playerPitch: engine.playerPitch,
          health: Math.round(engine.health),
          stamina: Math.round(engine.stamina),
          satiety: Math.round(engine.satiety),
          settlementUpkeep: Math.round(engine.settlementUpkeep),
          timeOfDay: engine.timeOfDay,
          dayNumber: engine.dayNumber,
          climatePhase: engine.climatePhase,
          climateProgress: engine.climateProgress,
          climateCycleNumber: engine.climateCycleNumber,
          voxelDeltas: engine.world.getDeltasRecord(),
          earthenStates: engine.world.getEarthenStatesRecord(),
        }
      : base;
    const ok = saveGameToStorage(full);
    if (ok) {
      setHasSavedGame(true);
      setSavedTimestamp(Date.now());
    }
    return ok;
  }, []);

  const finalizeDrainageDraft = useCallback(
    (
      prev: SaveGameData,
      nextDrainage: PersepolisDrainageState,
    ): { updated: SaveGameData; justCompleted: boolean } => {
      const allSiltCleared = PERSEPOLIS_DRAINAGE_CONFIG.siltNodes.every((s) =>
        nextDrainage.clearedSiltKeys.includes(s.key),
      );
      const justCompleted =
        !prev.engineering.persepolisDrainage.completed &&
        allSiltCleared &&
        nextDrainage.liningPlaced &&
        nextDrainage.liningMaterialValid &&
        nextDrainage.sluiceGateOpen;

      const finalDrainage: PersepolisDrainageState = justCompleted
        ? { ...nextDrainage, completed: true, completedAt: Date.now() }
        : nextDrainage;

      let nextCoins = prev.coins;
      let nextHeritage = prev.heritageScore;
      let nextAuth = prev.authenticityIndex ?? INITIAL_AUTHENTICITY_INDEX;
      let nextEnc = prev.unlockedEncyclopediaIds;
      let nextLog = prev.authenticityLog;
      let nextCompletedIds = prev.engineering.completedChallengeIds;

      if (justCompleted) {
        nextCoins += 35;
        nextHeritage += 25;
        nextAuth = Math.max(0, Math.min(100, nextAuth + 3));
        if (!nextEnc.includes('enc_persepolis_drainage')) {
          nextEnc = [...nextEnc, 'enc_persepolis_drainage'];
        }
        if (!nextCompletedIds.includes('persepolis_drainage')) {
          nextCompletedIds = [...nextCompletedIds, 'persepolis_drainage'];
        }
        const entry: AuthenticityLogEntry = {
          id: `auth_drainage_${Date.now()}`,
          key: PERSEPOLIS_DRAINAGE_CONFIG.liningSlot.key,
          titleFa: 'شبکه آبروهای سنگی صفه تخت جمشید',
          eraFa: 'دوره هخامنشی',
          usedItemId: (finalDrainage.liningBlockId as ItemId) ?? 'achaemenid_stone',
          outcome: 'authentic',
          delta: 3,
          noteFa: 'لایروبی رسوب‌ها، آب‌بندی بستر سنگی و گشودن دریچه آبرو برای تخلیه رواناب صفه.',
          timestamp: Date.now(),
        };
        nextLog = [entry, ...prev.authenticityLog].slice(0, 25);
      }

      const updated: SaveGameData = {
        ...prev,
        coins: nextCoins,
        heritageScore: nextHeritage,
        authenticityIndex: nextAuth,
        unlockedEncyclopediaIds: nextEnc,
        authenticityLog: nextLog,
        engineering: {
          ...prev.engineering,
          persepolisDrainage: finalDrainage,
          completedChallengeIds: nextCompletedIds,
        },
      };
      return { updated, justCompleted };
    },
    [],
  );

  const handleConsumeFood = useCallback(() => {
    const cur = stateRef.current;
    if ((cur.inventory.food ?? 0) < 1) {
      showToast(
        'خوراک (نان و خرما) در کوله‌پشتی ندارید؛ از ایستگاه انبار جیره بگیرید یا از درختچه‌ها بچینید.',
        'warning',
      );
      return;
    }
    soundEngine.playCraft();
    if (engineRef.current) {
      engineRef.current.health = Math.min(100, engineRef.current.health + 30);
      engineRef.current.satiety = Math.min(100, engineRef.current.satiety + 40);
      engineRef.current.stamina = 100;
    }
    setGameState((prev) => {
      const next: SaveGameData = {
        ...prev,
        inventory: {
          ...prev.inventory,
          food: Math.max(0, (prev.inventory.food ?? 0) - 1),
        },
      };
      syncEngine(next);
      return next;
    });
    showToast('نان و خرما میل شد (+۴۰ سیری، +۳۰ سلامتی و بازیابی استقامت)', 'success');
  }, [showToast, syncEngine]);

  const handleToggleDocumentationMode = useCallback(() => {
    soundEngine.playClick();
    setDocumentationMode((prev) => {
      const next = !prev;
      engineRef.current?.setDocumentationMode(next);
      showToast(
        next
          ? 'حالت مستندنگاری علمی فعال شد؛ روی قطعه آسیب‌دیده کلیک یا E بزنید.'
          : 'حالت مستندنگاری غیرفعال شد و به حالت ساخت‌وساز/مرمت بازگشتید.',
        'info',
      );
      return next;
    });
  }, [showToast]);

  const handleDocumentBlock = useCallback(
    (x: number, y: number, z: number, blockId: BlockId) => {
      const key = `${x},${y},${z}`;
      const cur = stateRef.current;
      const existing = cur.documentedBlocks[key];

      if (existing?.status === 'restored' || cur.restoredBlocks.includes(key)) {
        soundEngine.playClick();
        showToast('این قطعه پیش‌تر مرمت شده و در دفترچه «مستندات مرمت» تحت پایش است.', 'info');
        return;
      }

      if (existing) {
        soundEngine.playClick();
        const allowedNames = existing.recommendedMaterials
          .map((id) => ITEMS[id]?.nameFa ?? id)
          .join(' یا ');
        showToast(
          `این بخش پیش‌تر مستندنگاری شده است (${existing.damageTypeFa}). مصالح سازگار: ${allowedNames}.`,
          'info',
        );
        return;
      }

      const meta = getDamagedBlockMeta(x, y, z, blockId);
      const regionDef = REGIONS.find((r) => r.id === meta.regionId) ?? REGIONS[1];
      const record: DocumentationRecord = {
        key,
        coords: meta.coords,
        regionId: meta.regionId,
        regionNameFa: regionDef.nameFa,
        blockId: meta.blockId,
        titleFa: meta.titleFa,
        eraFa: meta.eraFa,
        damageTypeFa: meta.damageTypeFa,
        recommendedMaterials: meta.recommendedMaterials,
        verifiedFactFa: meta.verifiedFactFa,
        reconstructionNoteFa: meta.reconstructionNoteFa,
        status: 'documented',
        documentedAt: Date.now(),
      };

      engineRef.current?.playDocumentEffect(x, y, z);

      let totalHeritageGain = 6;
      setGameState((prev) => {
        const productivity = computeSettlementProductivity(prev.settlementBuildings);
        totalHeritageGain = 6 + productivity.researchHeritageBonus;
        const draft: SaveGameData = {
          ...prev,
          heritageScore: prev.heritageScore + totalHeritageGain,
          documentedBlocks: {
            ...prev.documentedBlocks,
            [key]: record,
          },
        };
        const next = applyProgressAndUnlocks(draft, [
          { missionId: 'mission_restoration', stepId: 'step_document_damage' },
        ]);
        syncEngine(next);
        persistSnapshot(next);
        return next;
      });

      const allowedNames = meta.recommendedMaterials
        .map((id) => ITEMS[id]?.nameFa ?? id)
        .join(' یا ');
      showToast(
        `مستندنگاری در دفترچه ثبت شد: ${meta.titleFa} (+${totalHeritageGain} امتیاز میراث) — مصالح سازگار: ${allowedNames}`,
        'success',
      );
    },
    [applyProgressAndUnlocks, persistSnapshot, showToast, syncEngine],
  );

  const handleCorrectMismatchAttempt = useCallback(
    (x: number, y: number, z: number, viaItemId: ItemId | null) => {
      const key = `${x},${y},${z}`;
      const cur = stateRef.current;
      const rec = cur.mismatchedBlocks[key];
      if (!rec) return;

      const expectedNames = rec.expectedMaterials
        .slice(0, 3)
        .map((id) => ITEMS[id]?.nameFa ?? id)
        .join(' یا ');

      const isMaterialOrKit = Boolean(
        viaItemId && (ITEMS[viaItemId]?.placeableBlock || viaItemId === 'restoration_kit'),
      );
      if (!viaItemId || !isMaterialOrKit || !rec.expectedMaterials.includes(viaItemId)) {
        soundEngine.playWarning();
        showToast(
          `مداخله ناهمخوان در «${rec.eraFa}»: برای اصلاح و بازگردانی اصالت، یکی از مصالح اصیل (${expectedNames}) را انتخاب و E یا راست‌کلیک بزنید.`,
          'warning',
        );
        return;
      }

      const ownedQty = cur.inventory[viaItemId] ?? 0;
      if (ownedQty < 1) {
        soundEngine.playWarning();
        showToast(
          `موجودی «${ITEMS[viaItemId].nameFa}» کافی نیست! در کارگاه بسازید یا از بازرگان بخرید.`,
          'warning',
        );
        return;
      }

      let targetBlock: BlockId;
      let ok = false;
      if (rec.origin === 'restoration') {
        const meta = getDamagedBlockMeta(
          x,
          y,
          z,
          (rec.originalBlockId === 'damaged_relief' ? 'damaged_relief' : 'damaged_stone'),
        );
        targetBlock = meta.restoreTargetBlock;
        ok = Boolean(
          engineRef.current?.applyMonumentIntervention(x, y, z, targetBlock, true),
        );
      } else {
        const fallbackAuthentic =
          rec.expectedMaterials.find((id) => ITEMS[id]?.placeableBlock) ?? 'achaemenid_stone';
        targetBlock =
          ITEMS[viaItemId].placeableBlock ??
          ITEMS[fallbackAuthentic]?.placeableBlock ??
          'achaemenid_stone';
        ok = Boolean(
          engineRef.current?.correctZoneMismatchWorldBlock(x, y, z, targetBlock),
        );
      }
      if (!ok) return;

      const bonusIndex = rec.origin === 'restoration' ? 4 : 2;
      const recoveryGain = rec.penaltyApplied + bonusIndex;
      const fitNote = getAuthenticityFitReasonFa(
        rec.regionId,
        rec.eraFa,
        viaItemId,
        ITEMS[viaItemId].nameFa,
      );

      let totalHeritageGain = rec.origin === 'restoration' ? 18 : 5;
      setGameState((prev) => {
        const productivity = computeSettlementProductivity(prev.settlementBuildings);
        const nextMismatches = { ...prev.mismatchedBlocks };
        delete nextMismatches[key];

        const nextAuthIndex = Math.max(
          0,
          Math.min(100, (prev.authenticityIndex ?? INITIAL_AUTHENTICITY_INDEX) + recoveryGain),
        );

        const logEntry: AuthenticityLogEntry = {
          id: `auth_${Date.now()}_${key}`,
          key,
          titleFa: rec.titleFa,
          eraFa: rec.eraFa,
          usedItemId: viaItemId,
          outcome: 'corrected',
          delta: recoveryGain,
          noteFa: `اصلاح مداخله ناهمخوان: ${fitNote}`,
          timestamp: Date.now(),
        };

        let nextRestored = prev.restoredBlocks;
        let nextDocs = prev.documentedBlocks;
        let coinGain = 8;
        const steps: Array<{ missionId: string; stepId: string }> = [];

        if (rec.origin === 'restoration') {
          totalHeritageGain = 18 + productivity.restorationBonusHeritage;
          coinGain = 25 + productivity.restorationBonusCoins;
          nextRestored = prev.restoredBlocks.includes(key)
            ? prev.restoredBlocks
            : [...prev.restoredBlocks, key];
          if (prev.documentedBlocks[key]) {
            nextDocs = {
              ...prev.documentedBlocks,
              [key]: {
                ...prev.documentedBlocks[key],
                status: 'restored',
                restoredAt: Date.now(),
                usedMaterialId: viaItemId,
                authenticityStatus: 'authentic',
                authenticityNoteFa: fitNote,
              },
            };
          }
          if (nextRestored.length >= 2) {
            steps.push({ missionId: 'mission_restoration', stepId: 'step_restore_two' });
          }
        }

        const nextZoneKeys =
          rec.origin === 'zone_placement' && !prev.authenticZoneKeys.includes(key)
            ? [...prev.authenticZoneKeys, key]
            : prev.authenticZoneKeys;

        const draft: SaveGameData = {
          ...prev,
          coins: prev.coins + coinGain,
          heritageScore: prev.heritageScore + totalHeritageGain,
          authenticityIndex: nextAuthIndex,
          authenticInterventionsCount: prev.authenticInterventionsCount + 1,
          restoredBlocks: nextRestored,
          documentedBlocks: nextDocs,
          mismatchedBlocks: nextMismatches,
          authenticZoneKeys: nextZoneKeys,
          authenticityLog: [logEntry, ...prev.authenticityLog].slice(0, 25),
          inventory: {
            ...prev.inventory,
            [viaItemId]: Math.max(0, (prev.inventory[viaItemId] ?? 0) - 1),
          },
        };
        const next = applyProgressAndUnlocks(draft, steps);
        syncEngine(next);
        persistSnapshot(next);
        return next;
      });

      showToast(
        `اصلاح اصالت تایید شد (+${recoveryGain}٪ شاخص اصالت)! ${fitNote}`,
        'success',
      );
    },
    [applyProgressAndUnlocks, persistSnapshot, showToast, syncEngine],
  );

  const handleRestoreBlockAttempt = useCallback(
    (x: number, y: number, z: number, blockId: BlockId, viaItemId: ItemId | null) => {
      const key = `${x},${y},${z}`;
      const cur = stateRef.current;

      if (cur.mismatchedBlocks[key]) {
        handleCorrectMismatchAttempt(x, y, z, viaItemId);
        return;
      }

      const docRecord = cur.documentedBlocks[key];

      // Step 1 Gate: Must document before restoration
      if (!docRecord) {
        soundEngine.playWarning();
        showToast(
          'پیش از مرمت، ابتدا باید وضعیت آسیب این بخش را مستندنگاری کنید (کلید C یا دکمه مستندنگاری).',
          'warning',
        );
        return;
      }

      if (docRecord.status === 'restored' || cur.restoredBlocks.includes(key)) {
        showToast('این قطعه پیش‌تر مرمت و پایش شده است.', 'info');
        return;
      }

      const meta = getDamagedBlockMeta(x, y, z, blockId);
      const allowedNames = meta.recommendedMaterials
        .map((id) => ITEMS[id]?.nameFa ?? id)
        .join(' یا ');

      const isMaterialOrKit = Boolean(
        viaItemId && (ITEMS[viaItemId]?.placeableBlock || viaItemId === 'restoration_kit'),
      );
      if (!viaItemId || !isMaterialOrKit) {
        soundEngine.playWarning();
        showToast(
          `این بخش مستندنگاری شده است. مصالح اصیل پیشنهادی: ${allowedNames}.`,
          'warning',
        );
        return;
      }

      const ownedQty = cur.inventory[viaItemId] ?? 0;
      if (ownedQty < 1) {
        soundEngine.playWarning();
        showToast(
          `موجودی «${ITEMS[viaItemId].nameFa}» کافی نیست! می‌توانید در کارگاه بسازید یا از بازرگان تهیه کنید.`,
          'warning',
        );
        return;
      }

      const isAuthentic = meta.recommendedMaterials.includes(viaItemId);

      if (!isAuthentic) {
        const placedBlock: BlockId = ITEMS[viaItemId].placeableBlock ?? 'mud_brick';
        const ok = engineRef.current?.applyMonumentIntervention(x, y, z, placedBlock, false);
        if (!ok) return;

        const penalty = 12;
        const mismatchNote = `کاربرد «${ITEMS[viaItemId].nameFa}» در «${meta.eraFa}» با مصالح اصیل (${allowedNames}) همخوانی ندارد.`;

        setGameState((prev) => {
          const nextAuthIndex = Math.max(
            0,
            Math.min(100, (prev.authenticityIndex ?? INITIAL_AUTHENTICITY_INDEX) - penalty),
          );
          const mismatchRec: MismatchRecord = {
            key,
            coords: { x, y, z },
            regionId: meta.regionId,
            eraFa: meta.eraFa,
            titleFa: meta.titleFa,
            placedBlockId: placedBlock,
            usedItemId: viaItemId,
            expectedMaterials: meta.recommendedMaterials,
            origin: 'restoration',
            originalBlockId: blockId,
            penaltyApplied: penalty,
            createdAt: Date.now(),
          };
          const logEntry: AuthenticityLogEntry = {
            id: `auth_${Date.now()}_${key}`,
            key,
            titleFa: meta.titleFa,
            eraFa: meta.eraFa,
            usedItemId: viaItemId,
            outcome: 'mismatched',
            delta: -penalty,
            noteFa: mismatchNote,
            timestamp: Date.now(),
          };
          const updatedRecord: DocumentationRecord = {
            ...(prev.documentedBlocks[key] ?? docRecord),
            usedMaterialId: viaItemId,
            authenticityStatus: 'mismatched',
            authenticityNoteFa: mismatchNote,
          };
          const next: SaveGameData = {
            ...prev,
            authenticityIndex: nextAuthIndex,
            mismatchedInterventionsCount: prev.mismatchedInterventionsCount + 1,
            documentedBlocks: {
              ...prev.documentedBlocks,
              [key]: updatedRecord,
            },
            mismatchedBlocks: {
              ...prev.mismatchedBlocks,
              [key]: mismatchRec,
            },
            authenticityLog: [logEntry, ...prev.authenticityLog].slice(0, 25),
            inventory: {
              ...prev.inventory,
              [viaItemId]: Math.max(0, (prev.inventory[viaItemId] ?? 0) - 1),
            },
          };
          syncEngine(next);
          persistSnapshot(next);
          return next;
        });

        showToast(
          `ناسازگاری اصالت (-${penalty}٪ شاخص اصالت): «${ITEMS[viaItemId].nameFa}» با «${meta.eraFa}» همخوان نیست. با «${allowedNames}» روی همین قطعه E یا راست‌کلیک بزنید تا اصلاح شود.`,
          'warning',
        );
        return;
      }

      // Authentic restoration & monitoring record
      const ok = engineRef.current?.applyMonumentIntervention(
        x,
        y,
        z,
        meta.restoreTargetBlock,
        true,
      );
      if (!ok) return;

      const fitReason = getAuthenticityFitReasonFa(
        meta.regionId,
        meta.eraFa,
        viaItemId,
        ITEMS[viaItemId].nameFa,
      );
      const authGain = 4;
      let heritageGain = 18;
      setGameState((prev) => {
        const nextRestored = prev.restoredBlocks.includes(key)
          ? prev.restoredBlocks
          : [...prev.restoredBlocks, key];
        const productivity = computeSettlementProductivity(prev.settlementBuildings);
        heritageGain = 18 + productivity.restorationBonusHeritage;
        const coinGain = 25 + productivity.restorationBonusCoins;
        const nextAuthIndex = Math.max(
          0,
          Math.min(100, (prev.authenticityIndex ?? INITIAL_AUTHENTICITY_INDEX) + authGain),
        );
        const logEntry: AuthenticityLogEntry = {
          id: `auth_${Date.now()}_${key}`,
          key,
          titleFa: meta.titleFa,
          eraFa: meta.eraFa,
          usedItemId: viaItemId,
          outcome: 'authentic',
          delta: authGain,
          noteFa: fitReason,
          timestamp: Date.now(),
        };
        const updatedRecord: DocumentationRecord = {
          ...(prev.documentedBlocks[key] ?? docRecord),
          status: 'restored',
          restoredAt: Date.now(),
          usedMaterialId: viaItemId,
          authenticityStatus: 'authentic',
          authenticityNoteFa: fitReason,
        };
        const draft: SaveGameData = {
          ...prev,
          coins: prev.coins + coinGain,
          heritageScore: prev.heritageScore + heritageGain,
          authenticityIndex: nextAuthIndex,
          authenticInterventionsCount: prev.authenticInterventionsCount + 1,
          restoredBlocks: nextRestored,
          documentedBlocks: {
            ...prev.documentedBlocks,
            [key]: updatedRecord,
          },
          authenticityLog: [logEntry, ...prev.authenticityLog].slice(0, 25),
          inventory: {
            ...prev.inventory,
            [viaItemId]: Math.max(0, (prev.inventory[viaItemId] ?? 0) - 1),
          },
        };
        const steps: Array<{ missionId: string; stepId: string }> = [];
        if (nextRestored.length >= 2) {
          steps.push({ missionId: 'mission_restoration', stepId: 'step_restore_two' });
        }
        const next = applyProgressAndUnlocks(draft, steps);
        syncEngine(next);
        persistSnapshot(next);
        return next;
      });

      showToast(
        `مرمت اصیل تایید شد (+${authGain}٪ شاخص اصالت، +${heritageGain} امتیاز میراث): ${fitReason}`,
        'success',
      );
    },
    [
      applyProgressAndUnlocks,
      handleCorrectMismatchAttempt,
      persistSnapshot,
      showToast,
      syncEngine,
    ],
  );

  const handleApplyKahgelAttempt = useCallback(
    (
      x: number,
      y: number,
      z: number,
      status: EarthenCoatStatus,
      viaItemId: ItemId | null,
    ) => {
      const cur = stateRef.current;
      if (status === 'protected_coat') {
        soundEngine.playClick();
        showToast(
          'این بخش خشتی دارای اندود کاهگل سالم است و در برابر بارش و باد ایمن خواهد ماند.',
          'info',
        );
        return;
      }

      const kahgelQty = cur.inventory.kahgel ?? 0;
      const kitQty = cur.inventory.restoration_kit ?? 0;

      let costItem: ItemId = 'kahgel';
      let costQty = 1;

      if (status === 'eroded') {
        if (viaItemId === 'restoration_kit' && kitQty >= 1) {
          costItem = 'restoration_kit';
          costQty = 1;
        } else if (kahgelQty >= 2) {
          costItem = 'kahgel';
          costQty = 2;
        } else if (kitQty >= 1) {
          costItem = 'restoration_kit';
          costQty = 1;
        } else {
          soundEngine.playWarning();
          showToast(
            'بخش خشتی فرسوده شده است! ترمیم آن به ۲× اندود کاهگل یا ۱× بسته مرمت نیاز دارد.',
            'warning',
          );
          return;
        }
      } else if (kahgelQty < 1) {
        soundEngine.playWarning();
        showToast(
          'اندود کاهگل کافی ندارید! در منوی ساخت‌وساز (B) با گل رس، آب و ماسه کاهگل بسازید یا از بازرگان بخرید.',
          'warning',
        );
        return;
      }

      const ok = engineRef.current?.applyKahgelToWorldBlock(x, y, z);
      if (!ok) return;

      const heritageGain = status === 'eroded' ? 10 : 8;
      const coinGain = status === 'eroded' ? 4 : 5;

      setGameState((prev) => {
        const nextCoated = prev.kahgelCoatedCount + 1;
        const draft: SaveGameData = {
          ...prev,
          coins: prev.coins + coinGain,
          heritageScore: prev.heritageScore + heritageGain,
          kahgelCoatedCount: nextCoated,
          inventory: {
            ...prev.inventory,
            [costItem]: Math.max(0, (prev.inventory[costItem] ?? 0) - costQty),
          },
        };
        const steps: Array<{ missionId: string; stepId: string }> = [];
        if (nextCoated >= 3) {
          steps.push({ missionId: 'mission_kahgel', stepId: 'step_apply_kahgel' });
        }
        const next = applyProgressAndUnlocks(draft, steps);
        syncEngine(next);
        persistSnapshot(next);
        return next;
      });

      showToast(
        status === 'eroded'
          ? `بخش خشتی فرسوده با صرف ${costQty}× ${ITEMS[costItem].nameFa} ترمیم و کاهگل‌کاری شد! (+${heritageGain} امتیاز میراث)`
          : `اندود کاهگل حفاظتی پیش از بارش اعمال شد! (+${heritageGain} امتیاز میراث و +${coinGain} سکه)`,
        'success',
      );
    },
    [applyProgressAndUnlocks, persistSnapshot, showToast, syncEngine],
  );

  // Mount Three.js Engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new GameEngine(mount, stateRef.current.settings, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
        // Proximity trigger for Gate of All Nations discovery step
        if (
          snapshot.playerPos.x >= 28 &&
          snapshot.playerPos.x <= 36 &&
          snapshot.playerPos.z >= -31 &&
          snapshot.playerPos.z <= -21
        ) {
          setGameState((prev) => {
            if (prev.missions.mission_welcome?.completedStepIds.includes('step_discover_gate')) {
              return prev;
            }
            const next = applyProgressAndUnlocks(prev, [
              { missionId: 'mission_welcome', stepId: 'step_discover_gate' },
            ]);
            syncEngine(next);
            return next;
          });
        }
      },
      onBreakBlock: (blockId, bx, by, bz) => {
        const key = `${bx},${by},${bz}`;
        const drop = BLOCK_DROP_MAP[blockId];
        let bonusQty = 0;
        let removedMismatchPenalty = 0;
        let removedMismatchTitle = '';
        const drainageToastBox: {
          val: { text: string; tone: 'info' | 'success' | 'warning' } | null;
        } = { val: null };

        const isSiltNode = PERSEPOLIS_DRAINAGE_CONFIG.siltNodes.some((s) => s.key === key);
        const isLiningSlot = key === PERSEPOLIS_DRAINAGE_CONFIG.liningSlot.key;

        setGameState((prev) => {
          const mm = prev.mismatchedBlocks[key];
          const productivity = computeSettlementProductivity(prev.settlementBuildings);
          const nextGathered = prev.gatheredCount + 1;
          bonusQty =
            drop &&
            productivity.gatherBonusInterval > 0 &&
            nextGathered % productivity.gatherBonusInterval === 0
              ? 1
              : 0;
          const nextInv = drop
            ? {
                ...prev.inventory,
                [drop.itemId]: (prev.inventory[drop.itemId] ?? 0) + drop.qty + bonusQty,
              }
            : prev.inventory;

          let nextMismatches = prev.mismatchedBlocks;
          let nextAuthIndex = prev.authenticityIndex ?? INITIAL_AUTHENTICITY_INDEX;
          let nextLog = prev.authenticityLog;

          if (mm && mm.origin === 'zone_placement') {
            removedMismatchPenalty = mm.penaltyApplied;
            removedMismatchTitle = mm.titleFa;
            nextMismatches = { ...prev.mismatchedBlocks };
            delete nextMismatches[key];
            nextAuthIndex = Math.max(0, Math.min(100, nextAuthIndex + mm.penaltyApplied));
            const logEntry: AuthenticityLogEntry = {
              id: `auth_${Date.now()}_${key}`,
              key,
              titleFa: mm.titleFa,
              eraFa: mm.eraFa,
              usedItemId: mm.usedItemId,
              outcome: 'corrected',
              delta: mm.penaltyApplied,
              noteFa: `برچیدن مداخله ناهمخوان در ${mm.titleFa} و بازگردانی وضعیت پیشین.`,
              timestamp: Date.now(),
            };
            nextLog = [logEntry, ...prev.authenticityLog].slice(0, 25);
          }

          let draft: SaveGameData = {
            ...prev,
            inventory: nextInv,
            gatheredCount: nextGathered,
            authenticityIndex: nextAuthIndex,
            mismatchedBlocks: nextMismatches,
            authenticityLog: nextLog,
          };

          if (isSiltNode && !prev.engineering.persepolisDrainage.completed) {
            const curD = prev.engineering.persepolisDrainage;
            const nextCleared = curD.clearedSiltKeys.includes(key)
              ? curD.clearedSiltKeys
              : [...curD.clearedSiltKeys, key];
            const { updated, justCompleted } = finalizeDrainageDraft(draft, {
              ...curD,
              clearedSiltKeys: nextCleared,
            });
            draft = updated;
            queueMicrotask(() => {
              engineRef.current?.syncEngineeringState(
                updated.engineering.persepolisDrainage,
                justCompleted,
              );
            });
            drainageToastBox.val = justCompleted
              ? {
                  text: 'آبرو سنگی صفه تخت جمشید فعال و رواناب تخلیه شد! (+۳۵ سکه، +۲۵ میراث و +۳٪ اصالت)',
                  tone: 'success',
                }
              : {
                  text: `رسوب آبرو لایروبی شد (${nextCleared.length}/۲ بخش پاک‌سازی شده).`,
                  tone: 'success',
                };
          } else if (isLiningSlot && !prev.engineering.persepolisDrainage.completed) {
            const curD = prev.engineering.persepolisDrainage;
            const nextD: PersepolisDrainageState = {
              ...curD,
              liningPlaced: false,
              liningMaterialValid: false,
              liningBlockId: undefined,
            };
            draft = {
              ...draft,
              engineering: {
                ...draft.engineering,
                persepolisDrainage: nextD,
              },
            };
            queueMicrotask(() => {
              engineRef.current?.syncEngineeringState(nextD, false);
            });
            drainageToastBox.val = {
              text: 'بستر کف‌فرش آبرو خالی شد؛ برای آب‌بندی یک بلوک سنگی در بستر قرار دهید.',
              tone: 'info',
            };
          }

          const next = applyProgressAndUnlocks(draft, [
            { missionId: 'mission_welcome', stepId: 'step_collect_resource' },
          ]);
          syncEngine(next);
          return next;
        });

        if (drainageToastBox.val) {
          showToast(drainageToastBox.val.text, drainageToastBox.val.tone);
        } else if (removedMismatchPenalty > 0) {
          showToast(
            `مداخله ناهمخوان در «${removedMismatchTitle}» برداشته شد (+${removedMismatchPenalty}٪ بازگشت شاخص اصالت).`,
            'success',
          );
        } else if (drop) {
          showToast(
            bonusQty > 0
              ? `+${drop.qty + bonusQty} ${ITEMS[drop.itemId].nameFa} جمع‌آوری شد (+۱ سهم انبار آبادی)`
              : `+${drop.qty} ${ITEMS[drop.itemId].nameFa} جمع‌آوری شد`,
            bonusQty > 0 ? 'success' : 'info',
          );
        }
      },
      onPlaceBlockAttempt: (x, y, z, canPlace) => {
        if (!canPlace) return null;
        const cur = stateRef.current;
        const selectedId = cur.hotbar[cur.selectedHotbarIndex];
        if (!selectedId) return null;
        const def = ITEMS[selectedId];
        const qty = cur.inventory[selectedId] ?? 0;
        if (!def?.placeableBlock || qty <= 0) return null;

        const key = `${x},${y},${z}`;
        if (key === PERSEPOLIS_DRAINAGE_CONFIG.liningSlot.key) {
          const placedBlock = def.placeableBlock;
          const isValidStone = PERSEPOLIS_DRAINAGE_CONFIG.validLiningBlocks.includes(placedBlock);
          let completionFlag = false;

          setGameState((prev) => {
            const nextInv = {
              ...prev.inventory,
              [selectedId]: Math.max(0, (prev.inventory[selectedId] ?? 0) - 1),
            };
            const baseDraft: SaveGameData = {
              ...prev,
              inventory: nextInv,
              builtPlayerBlocksCount: prev.builtPlayerBlocksCount + 1,
            };
            const { updated, justCompleted } = finalizeDrainageDraft(baseDraft, {
              ...prev.engineering.persepolisDrainage,
              liningPlaced: true,
              liningMaterialValid: isValidStone,
              liningBlockId: placedBlock,
            });
            completionFlag = justCompleted;
            const next = applyProgressAndUnlocks(updated, []);
            syncEngine(next);
            persistSnapshot(next);
            queueMicrotask(() => {
              engineRef.current?.syncEngineeringState(
                next.engineering.persepolisDrainage,
                justCompleted,
              );
            });
            return next;
          });

          if (completionFlag) {
            showToast(
              'آبرو سنگی صفه تخت جمشید فعال و رواناب تخلیه شد! (+۳۵ سکه، +۲۵ میراث و +۳٪ اصالت)',
              'success',
            );
          } else if (isValidStone) {
            showToast(
              `کف‌فرش سنگی آبرو با «${def.nameFa}» آب‌بندی شد! دریچه خروجی را از میز مهندسی بگشایید.`,
              'success',
            );
          } else {
            soundEngine.playWarning();
            showToast(
              `هشدار هیدرولیکی: «${def.nameFa}» نفوذپذیر است و آب را به پی صفه نشت می‌دهد! آن را برداشته و سنگ قرار دهید.`,
              'warning',
            );
          }
          return placedBlock;
        }

        const zoneProfile = getHeritageZoneProfileAt(x, z);
        const inSettlement = Math.hypot(x, z) <= 24;

        let zoneToast: { text: string; tone: 'success' | 'warning' } | null = null;
        if (zoneProfile) {
          const isAuthentic = zoneProfile.authenticMaterials.includes(selectedId);
          if (isAuthentic) {
            const alreadyCredited = cur.authenticZoneKeys.includes(key);
            if (!alreadyCredited) {
              zoneToast = {
                text: `مصالح اصیل در ${zoneProfile.nameFa} (+۲٪ شاخص اصالت): ${zoneProfile.fitReasonFa}`,
                tone: 'success',
              };
            }
          } else {
            const expectedNames = zoneProfile.authenticMaterials
              .slice(0, 3)
              .map((id) => ITEMS[id]?.nameFa ?? id)
              .join(' یا ');
            zoneToast = {
              text: `ناهمخوانی در ${zoneProfile.nameFa} (-۸٪ شاخص اصالت): ${zoneProfile.mismatchTipFa} (جایگزینی با ${expectedNames})`,
              tone: 'warning',
            };
            queueMicrotask(() => {
              engineRef.current?.markZoneMismatch(x, y, z, true);
            });
          }
        }

        setGameState((prev) => {
          const nextInv = {
            ...prev.inventory,
            [selectedId]: Math.max(0, (prev.inventory[selectedId] ?? 0) - 1),
          };

          let nextAuthIndex = prev.authenticityIndex ?? INITIAL_AUTHENTICITY_INDEX;
          let nextAuthCount = prev.authenticInterventionsCount;
          let nextMisCount = prev.mismatchedInterventionsCount;
          let nextMismatches = prev.mismatchedBlocks;
          let nextZoneKeys = prev.authenticZoneKeys;
          let nextLog = prev.authenticityLog;

          if (zoneProfile) {
            const isAuthentic = zoneProfile.authenticMaterials.includes(selectedId);
            if (isAuthentic) {
              if (!prev.authenticZoneKeys.includes(key)) {
                nextAuthIndex = Math.max(0, Math.min(100, nextAuthIndex + 2));
                nextAuthCount += 1;
                nextZoneKeys = [...prev.authenticZoneKeys, key];
                const logEntry: AuthenticityLogEntry = {
                  id: `auth_${Date.now()}_${key}`,
                  key,
                  titleFa: zoneProfile.nameFa,
                  eraFa: zoneProfile.eraFa,
                  usedItemId: selectedId,
                  outcome: 'authentic',
                  delta: 2,
                  noteFa: getAuthenticityFitReasonFa(
                    zoneProfile.regionId,
                    zoneProfile.eraFa,
                    selectedId,
                    def.nameFa,
                  ),
                  timestamp: Date.now(),
                };
                nextLog = [logEntry, ...prev.authenticityLog].slice(0, 25);
              }
            } else {
              const penalty = 8;
              nextAuthIndex = Math.max(0, Math.min(100, nextAuthIndex - penalty));
              nextMisCount += 1;
              const mismatchRec: MismatchRecord = {
                key,
                coords: { x, y, z },
                regionId: zoneProfile.regionId,
                eraFa: zoneProfile.eraFa,
                titleFa: `الحاق ناهمخوان در ${zoneProfile.nameFa}`,
                placedBlockId: def.placeableBlock!,
                usedItemId: selectedId,
                expectedMaterials: zoneProfile.authenticMaterials,
                origin: 'zone_placement',
                originalBlockId: 'air',
                penaltyApplied: penalty,
                createdAt: Date.now(),
              };
              nextMismatches = {
                ...prev.mismatchedBlocks,
                [key]: mismatchRec,
              };
              const logEntry: AuthenticityLogEntry = {
                id: `auth_${Date.now()}_${key}`,
                key,
                titleFa: `الحاق ناهمخوان در ${zoneProfile.nameFa}`,
                eraFa: zoneProfile.eraFa,
                usedItemId: selectedId,
                outcome: 'mismatched',
                delta: -penalty,
                noteFa: zoneProfile.mismatchTipFa,
                timestamp: Date.now(),
              };
              nextLog = [logEntry, ...prev.authenticityLog].slice(0, 25);
            }
          }

          const draft: SaveGameData = {
            ...prev,
            inventory: nextInv,
            builtPlayerBlocksCount: prev.builtPlayerBlocksCount + 1,
            authenticityIndex: nextAuthIndex,
            authenticInterventionsCount: nextAuthCount,
            mismatchedInterventionsCount: nextMisCount,
            mismatchedBlocks: nextMismatches,
            authenticZoneKeys: nextZoneKeys,
            authenticityLog: nextLog,
          };
          const steps = inSettlement
            ? [{ missionId: 'mission_welcome', stepId: 'step_build_settlement' }]
            : [];
          const next = applyProgressAndUnlocks(draft, steps);
          syncEngine(next);
          return next;
        });

        if (zoneToast) {
          if (zoneToast.tone === 'warning') soundEngine.playWarning();
          showToast(zoneToast.text, zoneToast.tone);
        }
        return def.placeableBlock;
      },
      onDocumentBlock: handleDocumentBlock,
      onRestoreBlockAttempt: handleRestoreBlockAttempt,
      onCorrectMismatchAttempt: handleCorrectMismatchAttempt,
      onApplyKahgelAttempt: handleApplyKahgelAttempt,
      onClimatePhaseChange: (_phase, messageFa, tone) => {
        showToast(messageFa, tone);
      },
      onToggleDocumentationMode: handleToggleDocumentationMode,
      onInteract: (target: InteractionTarget) => {
        soundEngine.playClick();
        if (target.type === 'npc') {
          const npcId = target.id as NPCId;
          setActiveNpcId(npcId);
          setActiveModal('npc');
          if (npcId === 'archaeologist') {
            setGameState((prev) => {
              const next = applyProgressAndUnlocks(prev, [
                { missionId: 'mission_welcome', stepId: 'step_meet_archaeologist' },
              ]);
              syncEngine(next);
              return next;
            });
          } else if (npcId === 'restorer') {
            setGameState((prev) => {
              const next = applyProgressAndUnlocks(prev, [
                { missionId: 'mission_restoration', stepId: 'step_talk_restorer' },
              ]);
              syncEngine(next);
              return next;
            });
          }
        } else if (target.type === 'discovery') {
          const dp = DISCOVERY_POINTS.find((d) => d.id === target.id);
          if (!dp) return;
          soundEngine.playDiscovery();
          setInfoPopup({
            titleFa: dp.titleFa,
            verifiedFactFa: dp.verifiedFactFa,
            reconstructionNoteFa: dp.reconstructionNoteFa,
          });
          setGameState((prev) => {
            if (prev.discoveredIds.includes(dp.id)) return prev;
            const productivity = computeSettlementProductivity(prev.settlementBuildings);
            const bonusCoins = dp.rewardCoins + productivity.archaeologyBonusCoins;
            const nextEnc = prev.unlockedEncyclopediaIds.includes(dp.encyclopediaId)
              ? prev.unlockedEncyclopediaIds
              : [...prev.unlockedEncyclopediaIds, dp.encyclopediaId];

            const draft: SaveGameData = {
              ...prev,
              coins: prev.coins + bonusCoins,
              heritageScore: prev.heritageScore + 15 + productivity.archaeologyBonusHeritage,
              discoveredIds: [...prev.discoveredIds, dp.id],
              unlockedEncyclopediaIds: nextEnc,
              inventory: {
                ...prev.inventory,
                artifact_shards: (prev.inventory.artifact_shards ?? 0) + dp.rewardShards,
              },
            };
            const steps: Array<{ missionId: string; stepId: string }> = [
              { missionId: 'mission_welcome', stepId: 'step_inspect_relief' },
            ];
            if (dp.id === 'disc_gate_inscription') {
              steps.push({ missionId: 'mission_welcome', stepId: 'step_discover_gate' });
            }
            const next = applyProgressAndUnlocks(draft, steps);
            syncEngine(next);
            return next;
          });
        } else if (target.type === 'plaque') {
          const pl = INFO_PLAQUES.find((p) => p.id === target.id);
          if (!pl) return;
          setInfoPopup({
            titleFa: pl.titleFa,
            verifiedFactFa: pl.factFa,
            reconstructionNoteFa:
              'این تابلو برای آموزش اطلاعات معتبر میراث فرهنگی در صحنه تعبیه شده است.',
          });
          setGameState((prev) => {
            const nextEnc =
              pl.encyclopediaId && !prev.unlockedEncyclopediaIds.includes(pl.encyclopediaId)
                ? [...prev.unlockedEncyclopediaIds, pl.encyclopediaId]
                : prev.unlockedEncyclopediaIds;
            const nextVisited = prev.visitedPlaqueIds.includes(pl.id)
              ? prev.visitedPlaqueIds
              : [...prev.visitedPlaqueIds, pl.id];
            const draft: SaveGameData = {
              ...prev,
              visitedPlaqueIds: nextVisited,
              unlockedEncyclopediaIds: nextEnc,
            };
            const steps =
              pl.id === 'plaque_apadana'
                ? [{ missionId: 'mission_welcome', stepId: 'step_visit_apadana_info' }]
                : [];
            const next = applyProgressAndUnlocks(draft, steps);
            syncEngine(next);
            return next;
          });
        } else if (target.type === 'building_station') {
          setActiveStationId(target.id as ActiveStationId);
        } else if (target.type === 'engineering_station') {
          setActiveEngineeringId('persepolis_drainage');
        } else if (target.type === 'settlement_plot') {
          setActiveModal('settlement');
        } else if (target.type === 'region_gate') {
          setActiveModal('map');
        }
      },
      onProtectedWarning: (msg) => {
        showToast(msg, 'warning');
      },
      onRegionEnter: (regionId) => {
        const reg = REGIONS.find((r) => r.id === regionId);
        if (reg) {
          showToast(`ورود به ${reg.nameFa}`, 'info');
        }
        if (regionId === 'persepolis') {
          setGameState((prev) => {
            const next = applyProgressAndUnlocks(prev, [
              { missionId: 'mission_welcome', stepId: 'step_travel_persepolis' },
            ]);
            syncEngine(next);
            return next;
          });
        }
      },
      onSelectHotbarSlot: (idx) => {
        soundEngine.playClick();
        setGameState((prev) => {
          const next = { ...prev, selectedHotbarIndex: idx };
          syncEngine(next);
          return next;
        });
      },
      onToggleModalKey: (action) => {
        soundEngine.playClick();
        if (action === 'pause' && activeEngineeringRef.current !== null) {
          setActiveEngineeringId(null);
          return;
        }
        if (action === 'pause' && activeStationRef.current !== null) {
          setActiveStationId(null);
          return;
        }
        setActiveEngineeringId(null);
        setActiveStationId(null);
        setActiveModal((cur) => (cur === action ? 'none' : action));
      },
      onToggleCameraMode: () => {
        setGameState((prev) => {
          const nextMode: 'first' | 'third' =
            prev.settings.cameraMode === 'third' ? 'first' : 'third';
          const next: SaveGameData = {
            ...prev,
            settings: { ...prev.settings, cameraMode: nextMode },
          };
          engineRef.current?.updateSettings(next.settings);
          return next;
        });
      },
      onQuickEatFood: handleConsumeFood,
    });

    engineRef.current = engine;

    // Apply initial saved deltas if any
    const s = stateRef.current;
    engine.world.applySavedState(
      s.voxelDeltas,
      s.restoredBlocks,
      s.unlockedRegions,
      s.settlementBuildings,
      s.earthenStates,
      s.climatePhase,
      s.mismatchedBlocks,
      s.engineering,
    );
    engine.playerPos.set(s.playerPos.x, s.playerPos.y, s.playerPos.z);
    engine.playerYaw = s.playerYaw;
    engine.playerPitch = s.playerPitch;
    engine.health = s.health;
    engine.stamina = s.stamina;
    engine.satiety = s.satiety;
    engine.settlementUpkeep = s.settlementUpkeep;
    engine.timeOfDay = s.timeOfDay;
    engine.dayNumber = s.dayNumber;
    engine.applyClimateStateFromSave(
      s.climatePhase,
      s.climateProgress,
      s.climateCycleNumber,
      s.earthenStates,
    );
    engine.syncEngineeringState(s.engineering.persepolisDrainage, false);
    syncEngine(s);

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [
    applyProgressAndUnlocks,
    finalizeDrainageDraft,
    handleApplyKahgelAttempt,
    handleConsumeFood,
    handleCorrectMismatchAttempt,
    handleDocumentBlock,
    handleRestoreBlockAttempt,
    handleToggleDocumentationMode,
    persistSnapshot,
    showToast,
    syncEngine,
  ]);

  // Sync title/modal pause mode into engine
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const modalOpen =
      activeModal !== 'none' ||
      activeStationId !== null ||
      activeEngineeringId !== null ||
      infoPopup !== null;
    engine.setModes(isTitleMode, modalOpen);
  }, [isTitleMode, activeModal, activeStationId, activeEngineeringId, infoPopup]);

  // Periodic Autosave every 20s during gameplay
  useEffect(() => {
    if (isTitleMode) return;
    const id = window.setInterval(() => {
      persistSnapshot();
    }, 20000);
    return () => window.clearInterval(id);
  }, [isTitleMode, persistSnapshot]);

  const applyLoadedStateToEngine = useCallback(
    (data: SaveGameData) => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.world.applySavedState(
        data.voxelDeltas,
        data.restoredBlocks,
        data.unlockedRegions,
        data.settlementBuildings,
        data.earthenStates,
        data.climatePhase,
        data.mismatchedBlocks,
        data.engineering,
      );
      engine.playerPos.set(data.playerPos.x, data.playerPos.y, data.playerPos.z);
      engine.playerYaw = data.playerYaw;
      engine.playerPitch = data.playerPitch;
      engine.health = data.health;
      engine.stamina = data.stamina;
      engine.satiety = data.satiety;
      engine.settlementUpkeep = data.settlementUpkeep;
      engine.timeOfDay = data.timeOfDay;
      engine.dayNumber = data.dayNumber;
      engine.updateSettings(data.settings);
      engine.setDocumentationMode(false);
      setDocumentationMode(false);
      setActiveStationId(null);
      setActiveEngineeringId(null);
      engine.applyClimateStateFromSave(
        data.climatePhase,
        data.climateProgress,
        data.climateCycleNumber,
        data.earthenStates,
      );
      engine.syncEngineeringState(data.engineering.persepolisDrainage, false);
      syncEngine(data);
    },
    [syncEngine],
  );

  const handleStartNew = () => {
    soundEngine.playClick();
    const fresh = createNewGameState();
    setGameState(fresh);
    applyLoadedStateToEngine(fresh);
    engineRef.current?.resetNpcLocations();
    setActiveStationId(null);
    setActiveModal('none');
    setIsTitleMode(false);
    showToast('به سرزمین میراث خوش آمدید! روی صفحه کلیک کنید تا دوربین فعال شود.', 'info');
  };

  const handleContinue = () => {
    soundEngine.playClick();
    const saved = loadSavedGame();
    if (saved) {
      setGameState(saved);
      applyLoadedStateToEngine(saved);
    }
    setActiveStationId(null);
    setActiveModal('none');
    setIsTitleMode(false);
    showToast('بازی از آخرین وضعیت ذخیره‌شده ادامه یافت.', 'success');
  };

  const handleAssignHotbar = (slotIdx: number, itemId: ItemId) => {
    soundEngine.playClick();
    setGameState((prev) => {
      const nextHotbar = [...prev.hotbar];
      nextHotbar[slotIdx] = itemId;
      const next = { ...prev, hotbar: nextHotbar };
      syncEngine(next);
      return next;
    });
  };

  const handleClaimDailyRation = () => {
    const engineDay = engineRef.current?.dayNumber ?? stateRef.current.dayNumber;
    setGameState((prev) => {
      if (prev.lastRationClaimDay >= engineDay) return prev;
      const storageLvl = prev.settlementBuildings.storage?.level ?? 0;
      const foodGain = storageLvl >= 1 ? 3 : 2;
      const waterGain = storageLvl >= 1 ? 3 : 2;
      soundEngine.playCraft();
      const next: SaveGameData = {
        ...prev,
        lastRationClaimDay: engineDay,
        inventory: {
          ...prev.inventory,
          food: (prev.inventory.food ?? 0) + foodGain,
          water: (prev.inventory.water ?? 0) + waterGain,
        },
      };
      syncEngine(next);
      persistSnapshot(next);
      showToast(
        `جیره روز ${engineDay} از انبار آبادی دریافت شد (+${foodGain} نان و خرما، +${waterGain} آب قنات)`,
        'success',
      );
      return next;
    });
  };

  const handlePerformUpkeep = (
    method: 'wood' | 'mud_brick' | 'tools' | 'kahgel' | 'coins',
  ) => {
    const engine = engineRef.current;
    if (engine && engine.settlementUpkeep >= 99) {
      showToast('وضعیت نگهداری آبادی در بالاترین سطح است.', 'info');
      return;
    }
    setGameState((prev) => {
      const nextInv = { ...prev.inventory };
      let nextCoins = prev.coins;
      let upkeepGain = 40;
      let heritageGain = 6;
      let label = 'نگهداری آبادی';

      if (method === 'wood') {
        if ((nextInv.wood ?? 0) < 2) return prev;
        nextInv.wood = (nextInv.wood ?? 0) - 2;
        label = 'مرمت چوبی معابر آبادی';
      } else if (method === 'mud_brick') {
        if ((nextInv.mud_brick ?? 0) < 2) return prev;
        nextInv.mud_brick = (nextInv.mud_brick ?? 0) - 2;
        label = 'ترمیم خشتی بناهای آبادی';
      } else if (method === 'tools') {
        if ((nextInv.raw_stone ?? 0) < 1 || (nextInv.wood ?? 0) < 1) return prev;
        nextInv.raw_stone = (nextInv.raw_stone ?? 0) - 1;
        nextInv.wood = (nextInv.wood ?? 0) - 1;
        upkeepGain = 45;
        label = 'سرویس کارگاهی سازه‌های آبادی';
      } else if (method === 'kahgel') {
        if ((nextInv.kahgel ?? 0) < 1) return prev;
        nextInv.kahgel = (nextInv.kahgel ?? 0) - 1;
        upkeepGain = 50;
        heritageGain = 8;
        label = 'عایق‌کاری پیشگیرانه کاهگل در آبادی';
      } else {
        if (nextCoins < 15) return prev;
        nextCoins -= 15;
        heritageGain = 4;
        label = 'تأمین نگهداری با بودجه حفاظتی';
      }

      if (engine) {
        engine.settlementUpkeep = Math.min(100, engine.settlementUpkeep + upkeepGain);
      }
      soundEngine.playRestore();
      const next: SaveGameData = {
        ...prev,
        coins: nextCoins,
        heritageScore: prev.heritageScore + heritageGain,
        settlementUpkeep: engine
          ? Math.round(engine.settlementUpkeep)
          : Math.min(100, prev.settlementUpkeep + upkeepGain),
        inventory: nextInv,
      };
      syncEngine(next);
      persistSnapshot(next);
      showToast(
        `${label} انجام شد (+${upkeepGain}٪ پایداری آبادی، +${heritageGain} امتیاز میراث)`,
        'success',
      );
      return next;
    });
  };

  const handleStationQuickCraft = (
    ingredients: Array<{ itemId: ItemId; qty: number }>,
    outputId: ItemId,
    outputQty: number,
    labelFa: string,
  ) => {
    setGameState((prev) => {
      const hasAll = ingredients.every((ing) => (prev.inventory[ing.itemId] ?? 0) >= ing.qty);
      if (!hasAll) return prev;
      const nextInv = { ...prev.inventory };
      ingredients.forEach((ing) => {
        nextInv[ing.itemId] = (nextInv[ing.itemId] ?? 0) - ing.qty;
      });
      nextInv[outputId] = (nextInv[outputId] ?? 0) + outputQty;
      const productivity = computeSettlementProductivity(prev.settlementBuildings);
      soundEngine.playCraft();

      const draft: SaveGameData = {
        ...prev,
        coins: prev.coins + productivity.craftCoinBonus,
        heritageScore: prev.heritageScore + productivity.craftHeritageBonus,
        inventory: nextInv,
        craftedCount: prev.craftedCount + 1,
      };
      const steps: Array<{ missionId: string; stepId: string }> = [
        { missionId: 'mission_trade_craft', stepId: 'step_craft_item' },
      ];
      if (outputId === 'kahgel') {
        steps.push({ missionId: 'mission_kahgel', stepId: 'step_craft_kahgel' });
      }
      const next = applyProgressAndUnlocks(draft, steps);
      syncEngine(next);
      persistSnapshot(next);
      showToast(`${labelFa}: ${outputQty}× ${ITEMS[outputId].nameFa} آماده شد.`, 'success');
      return next;
    });
  };

  const handleCraft = (recipeId: string) => {
    const rec = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    if (!rec) return;

    setGameState((prev) => {
      const hasBuilding =
        !rec.requiresBuilding ||
        (prev.settlementBuildings[rec.requiresBuilding]?.level ?? 0) > 0;
      const hasAll = rec.ingredients.every(
        (ing) => (prev.inventory[ing.itemId] ?? 0) >= ing.qty,
      );
      if (!hasBuilding || !hasAll) return prev;

      const nextInv = { ...prev.inventory };
      rec.ingredients.forEach((ing) => {
        nextInv[ing.itemId] = (nextInv[ing.itemId] ?? 0) - ing.qty;
      });
      nextInv[rec.outputId] = (nextInv[rec.outputId] ?? 0) + rec.outputQty;

      const productivity = computeSettlementProductivity(prev.settlementBuildings);
      soundEngine.playCraft();
      const draft: SaveGameData = {
        ...prev,
        coins: prev.coins + productivity.craftCoinBonus,
        heritageScore: prev.heritageScore + productivity.craftHeritageBonus,
        inventory: nextInv,
        craftedCount: prev.craftedCount + 1,
      };
      const steps: Array<{ missionId: string; stepId: string }> = [
        { missionId: 'mission_trade_craft', stepId: 'step_craft_item' },
      ];
      if (rec.outputId === 'kahgel') {
        steps.push({ missionId: 'mission_kahgel', stepId: 'step_craft_kahgel' });
      }
      const next = applyProgressAndUnlocks(draft, steps);
      syncEngine(next);
      showToast(
        productivity.craftCoinBonus > 0
          ? `${rec.outputQty}× ${ITEMS[rec.outputId].nameFa} ساخته شد (+${productivity.craftCoinBonus} سکه پاداش کارگاه).`
          : `${rec.outputQty}× ${ITEMS[rec.outputId].nameFa} ساخته شد.`,
        'success',
      );
      return next;
    });
  };

  const handleBuildOrUpgrade = (buildingId: SettlementBuildingId) => {
    const def = SETTLEMENT_BUILDINGS.find((b) => b.id === buildingId);
    if (!def) return;

    setGameState((prev) => {
      const curState = prev.settlementBuildings[buildingId] ?? { id: buildingId, level: 0 };
      if (curState.level >= 3) return prev;
      const nextLevel = curState.level + 1;
      const costs = def.baseCost.map((c) => ({ itemId: c.itemId, qty: c.qty * nextLevel }));
      const canAfford = costs.every((c) => (prev.inventory[c.itemId] ?? 0) >= c.qty);
      if (!canAfford) return prev;

      const nextInv = { ...prev.inventory };
      costs.forEach((c) => {
        nextInv[c.itemId] = (nextInv[c.itemId] ?? 0) - c.qty;
      });
      if (buildingId === 'restoration_workshop') {
        nextInv.restoration_kit = (nextInv.restoration_kit ?? 0) + 2;
      }

      const nextBuildings = {
        ...prev.settlementBuildings,
        [buildingId]: { ...curState, level: nextLevel },
      };
      const builtCount = Object.values(nextBuildings).filter((b) => b.level > 0).length;

      soundEngine.playRestore();
      const draft: SaveGameData = {
        ...prev,
        heritageScore: prev.heritageScore + 15,
        inventory: nextInv,
        settlementBuildings: nextBuildings,
      };

      const steps: Array<{ missionId: string; stepId: string }> = [
        { missionId: 'mission_welcome', stepId: 'step_build_settlement' },
      ];
      if (buildingId === 'workshop') {
        steps.push({ missionId: 'mission_village_growth', stepId: 'step_build_workshop' });
      }
      if (builtCount >= 2) {
        steps.push({ missionId: 'mission_village_growth', stepId: 'step_build_second' });
      }

      const next = applyProgressAndUnlocks(draft, steps);
      syncEngine(next);
      persistSnapshot(next);
      showToast(`بنای «${def.nameFa}» به سطح ${nextLevel} ارتقا یافت و در آبادی ساخته شد!`, 'success');
      return next;
    });
  };

  const handleAssignNpcToBuilding = (
    buildingId: SettlementBuildingId,
    npcId: NPCId | undefined,
  ) => {
    soundEngine.playClick();
    const buildingDef = SETTLEMENT_BUILDINGS.find((b) => b.id === buildingId);
    const npcDef = npcId ? NPCS.find((n) => n.id === npcId) : undefined;
    setGameState((prev) => {
      const nextBuildings = { ...prev.settlementBuildings };
      if (npcId) {
        const resLvl = nextBuildings.residential?.level ?? 0;
        const maxSlots = 1 + resLvl;
        const currentAssigned = Object.values(nextBuildings).filter(
          (b) => b.assignedNpcId && b.id !== buildingId,
        ).length;
        if (currentAssigned >= maxSlots) {
          showToast(
            'ظرفیت اسکان کارشناسان پر است! سرای کارشناسان (مسکونی) را ارتقا دهید.',
            'warning',
          );
          return prev;
        }
        // Unassign npc from previous building if assigned elsewhere
        (Object.keys(nextBuildings) as SettlementBuildingId[]).forEach((bid) => {
          if (nextBuildings[bid].assignedNpcId === npcId) {
            nextBuildings[bid] = { ...nextBuildings[bid], assignedNpcId: undefined };
          }
        });
      }
      nextBuildings[buildingId] = {
        ...nextBuildings[buildingId],
        assignedNpcId: npcId,
      };
      const next = { ...prev, settlementBuildings: nextBuildings };
      syncEngine(next);
      persistSnapshot(next);
      if (npcDef && buildingDef) {
        showToast(
          `«${npcDef.nameFa}» در «${buildingDef.nameFa}» مستقر شد و به سوی بنا حرکت می‌کند.`,
          'success',
        );
      } else if (buildingDef) {
        showToast(`تخصیص کارشناس از «${buildingDef.nameFa}» برداشته شد.`, 'info');
      }
      return next;
    });
  };

  const handleBuyItem = (itemId: ItemId, price: number) => {
    setGameState((prev) => {
      if (prev.coins < price) return prev;
      soundEngine.playTrade();
      const draft: SaveGameData = {
        ...prev,
        coins: prev.coins - price,
        tradedCount: prev.tradedCount + 1,
        inventory: {
          ...prev.inventory,
          [itemId]: (prev.inventory[itemId] ?? 0) + 1,
        },
      };
      const next = applyProgressAndUnlocks(draft, [
        { missionId: 'mission_trade_craft', stepId: 'step_trade_merchant' },
      ]);
      syncEngine(next);
      return next;
    });
  };

  const handleSellItem = (itemId: ItemId, price: number) => {
    setGameState((prev) => {
      if ((prev.inventory[itemId] ?? 0) < 1) return prev;
      soundEngine.playTrade();
      const draft: SaveGameData = {
        ...prev,
        coins: prev.coins + price,
        tradedCount: prev.tradedCount + 1,
        inventory: {
          ...prev.inventory,
          [itemId]: Math.max(0, (prev.inventory[itemId] ?? 0) - 1),
        },
      };
      const next = applyProgressAndUnlocks(draft, [
        { missionId: 'mission_trade_craft', stepId: 'step_trade_merchant' },
      ]);
      syncEngine(next);
      return next;
    });
  };

  const handleTravelRegion = (regionId: RegionId) => {
    const reg = REGIONS.find((r) => r.id === regionId);
    if (!reg || !canTeleportToSite(regionId)) return;
    soundEngine.playClick();
    engineRef.current?.teleportTo(reg.spawnPos);
    showToast(`سفر به ${reg.nameFa} انجام شد.`, 'info');
  };

  const handleInspectPlannedSite = (regionId: RegionId) => {
    soundEngine.playClick();
    const entry = getSiteEntry(regionId);
    setGameState((prev) => {
      const nextStudied = prev.studiedPlannedSiteIds.includes(regionId)
        ? prev.studiedPlannedSiteIds
        : [...prev.studiedPlannedSiteIds, regionId];
      const nextEnc = new Set(prev.unlockedEncyclopediaIds);
      entry.encyclopediaEntryIds.forEach((eid) => nextEnc.add(eid));
      const next: SaveGameData = {
        ...prev,
        studiedPlannedSiteIds: nextStudied,
        unlockedEncyclopediaIds: Array.from(nextEnc),
      };
      persistSnapshot(next);
      return next;
    });
  };

  const handleClearSiltFromOverlay = (siltKey: string) => {
    setGameState((prev) => {
      const curD = prev.engineering.persepolisDrainage;
      if (curD.completed || curD.clearedSiltKeys.includes(siltKey)) return prev;
      soundEngine.playBreak('soft');
      const nextCleared = [...curD.clearedSiltKeys, siltKey];
      const { updated, justCompleted } = finalizeDrainageDraft(prev, {
        ...curD,
        clearedSiltKeys: nextCleared,
      });
      syncEngine(updated);
      persistSnapshot(updated);
      queueMicrotask(() => {
        engineRef.current?.syncEngineeringState(
          updated.engineering.persepolisDrainage,
          justCompleted,
        );
      });
      showToast(
        justCompleted
          ? 'آبرو سنگی صفه تخت جمشید فعال و رواناب تخلیه شد! (+۳۵ سکه، +۲۵ میراث و +۳٪ اصالت)'
          : `رسوب آبرو لایروبی شد (${nextCleared.length}/۲ بخش پاک‌سازی شده).`,
        'success',
      );
      return updated;
    });
  };

  const handleInstallLiningFromOverlay = (itemId: ItemId) => {
    const def = ITEMS[itemId];
    if (!def?.placeableBlock) return;
    setGameState((prev) => {
      const curD = prev.engineering.persepolisDrainage;
      if (curD.completed || (prev.inventory[itemId] ?? 0) < 1) return prev;
      const placedBlock = def.placeableBlock!;
      const isValidStone = PERSEPOLIS_DRAINAGE_CONFIG.validLiningBlocks.includes(placedBlock);
      soundEngine.playPlace();
      const baseDraft: SaveGameData = {
        ...prev,
        inventory: {
          ...prev.inventory,
          [itemId]: Math.max(0, (prev.inventory[itemId] ?? 0) - 1),
        },
      };
      const { updated, justCompleted } = finalizeDrainageDraft(baseDraft, {
        ...curD,
        liningPlaced: true,
        liningMaterialValid: isValidStone,
        liningBlockId: placedBlock,
      });
      syncEngine(updated);
      persistSnapshot(updated);
      queueMicrotask(() => {
        engineRef.current?.syncEngineeringState(
          updated.engineering.persepolisDrainage,
          justCompleted,
        );
      });
      showToast(
        justCompleted
          ? 'آبرو سنگی صفه تخت جمشید فعال و رواناب تخلیه شد! (+۳۵ سکه، +۲۵ میراث و +۳٪ اصالت)'
          : `کف‌فرش آبرو با «${def.nameFa}» آب‌بندی شد.`,
        'success',
      );
      return updated;
    });
  };

  const handleToggleSluiceGate = () => {
    setGameState((prev) => {
      const curD = prev.engineering.persepolisDrainage;
      if (curD.completed) return prev;
      soundEngine.playClick();
      const nextGate = !curD.sluiceGateOpen;
      const { updated, justCompleted } = finalizeDrainageDraft(prev, {
        ...curD,
        sluiceGateOpen: nextGate,
      });
      syncEngine(updated);
      persistSnapshot(updated);
      queueMicrotask(() => {
        engineRef.current?.syncEngineeringState(
          updated.engineering.persepolisDrainage,
          justCompleted,
        );
      });
      if (justCompleted) {
        showToast(
          'آبرو سنگی صفه تخت جمشید فعال و رواناب تخلیه شد! (+۳۵ سکه، +۲۵ میراث و +۳٪ اصالت)',
          'success',
        );
      } else if (nextGate) {
        showToast(
          'دریچه خروجی باز شد؛ برای جریان کامل آبرو، رسوب‌گیری و آب‌بندی سنگی بستر را کامل کنید.',
          'info',
        );
      } else {
        showToast('دریچه خروجی آبرو بسته شد.', 'info');
      }
      return updated;
    });
  };

  const handleUpdateSettings = (nextSettings: GameSettings) => {
    setGameState((prev) => ({ ...prev, settings: nextSettings }));
    engineRef.current?.updateSettings(nextSettings);
  };

  const handleManualSave = () => {
    const ok = persistSnapshot();
    if (ok) {
      soundEngine.playCraft();
      showToast('پیشرفت بازی در حافظه مرورگر ذخیره شد.', 'success');
    }
  };

  const handleSaveAndExit = () => {
    persistSnapshot();
    setActiveModal('none');
    setIsTitleMode(true);
  };

  const handleResetSave = () => {
    clearSavedGame();
    const fresh = createNewGameState();
    setGameState(fresh);
    applyLoadedStateToEngine(fresh);
    engineRef.current?.resetNpcLocations();
    setHasSavedGame(false);
    setSavedTimestamp(undefined);
    setActiveModal('none');
    setIsTitleMode(true);
    showToast('ذخیره پیشین پاک شد و بازی تازه آماده است.', 'info');
  };

  const handleGrantRestorerKit = () => {
    if (restorerGifted) {
      showToast('بسته کمکی پیش‌تر دریافت شده؛ می‌توانید در کارگاه بسته‌های بیشتر بسازید.', 'info');
      return;
    }
    setRestorerGifted(true);
    soundEngine.playCraft();
    setGameState((prev) => ({
      ...prev,
      inventory: {
        ...prev.inventory,
        restoration_kit: (prev.inventory.restoration_kit ?? 0) + 2,
      },
    }));
    showToast('۲× بسته مرمت میراث از استاد کاشانی دریافت شد!', 'success');
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#120e0a]">
      {/* Isolated WebGL Viewport Container */}
      <div ref={canvasMountRef} className="w-full h-full" />

      {/* Title Screen */}
      {isTitleMode && activeModal === 'none' && (
        <TitleScreen
          hasSavedGame={hasSavedGame}
          savedAt={savedTimestamp}
          onStartNew={handleStartNew}
          onContinue={handleContinue}
          onOpenEncyclopedia={() => setActiveModal('encyclopedia')}
          onOpenSettings={() => setActiveModal('pause')}
        />
      )}

      {/* Active Gameplay HUD */}
      {!isTitleMode && (
        <>
          <GameHUD
            hud={hud}
            hotbar={gameState.hotbar}
            selectedSlot={gameState.selectedHotbarIndex}
            inventory={gameState.inventory}
            missions={gameState.missions}
            toast={toast}
            onSelectSlot={(idx) => {
              soundEngine.playClick();
              setGameState((prev) => {
                const next = { ...prev, selectedHotbarIndex: idx };
                syncEngine(next);
                return next;
              });
            }}
            onOpenModal={(m) => {
              soundEngine.playClick();
              setActiveModal(m);
            }}
            onToggleCamera={() => {
              soundEngine.playClick();
              handleUpdateSettings({
                ...gameState.settings,
                cameraMode: gameState.settings.cameraMode === 'third' ? 'first' : 'third',
              });
            }}
            onToggleDocumentationMode={handleToggleDocumentationMode}
            onAdvanceClimatePhase={() => engineRef.current?.advanceClimatePhase()}
            onInteractClick={() => engineRef.current?.triggerInteract()}
            onQuickEatFood={handleConsumeFood}
          />

          {/* Mobile Controls when enabled */}
          {gameState.settings.showMobileControls &&
            activeModal === 'none' &&
            activeStationId === null &&
            activeEngineeringId === null &&
            !infoPopup && (
            <MobileControls
              onMoveChange={(x, y) => {
                if (engineRef.current) {
                  engineRef.current.mobileMove.x = x;
                  engineRef.current.mobileMove.y = y;
                }
              }}
              onLookDelta={(dx, dy) => engineRef.current?.addTouchLookDelta(dx, dy)}
              onJump={() => engineRef.current?.triggerJump()}
              onBreak={() => engineRef.current?.triggerBreakBlock()}
              onPlace={() => engineRef.current?.triggerPlaceBlock()}
              onInteract={() => engineRef.current?.triggerInteract()}
              onToggleDocumentation={handleToggleDocumentationMode}
              documentationMode={documentationMode}
              hasInteractable={Boolean(hud.nearestInteraction)}
            />
          )}
        </>
      )}

      {/* Historical Discovery / Info Plaque Popup */}
      {infoPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65">
          <div className="w-full max-w-lg rounded-2xl bg-[#19130d] border border-[#25c4bc]/60 p-5 shadow-2xl text-[#f5ebda]">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2 text-base font-bold text-[#37d1c8]">
                <Sparkles className="w-5 h-5 shrink-0" />
                <span>{infoPopup.titleFa}</span>
              </div>
              <button
                onClick={() => setInfoPopup(null)}
                className="p-1.5 rounded-lg bg-[#2b2117] hover:bg-[#3a2c1e] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm leading-7 text-[#f2e5cf] mb-3">
              <strong className="text-[#e5be73]">اطلاعات تاریخی مستند: </strong>
              {infoPopup.verifiedFactFa}
            </p>
            {infoPopup.reconstructionNoteFa && (
              <p className="text-xs leading-6 text-[#bfae91] bg-[#221a12] border border-[#c49856]/25 rounded-xl p-3">
                {infoPopup.reconstructionNoteFa}
              </p>
            )}
            <div className="mt-4 flex items-center justify-between">
              <button
                onClick={() => {
                  setInfoPopup(null);
                  setActiveModal('encyclopedia');
                }}
                className="flex items-center gap-1.5 text-xs text-[#37d1c8] hover:underline cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>مشاهده در دانشنامه میراث</span>
              </button>
              <button
                onClick={() => setInfoPopup(null)}
                className="px-5 py-2 rounded-xl bg-[#149490] hover:bg-[#19aba6] text-white text-xs font-bold cursor-pointer"
              >
                ادامه کاوش
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Direct In-World Settlement Building Stations */}
      <StationOverlay
        stationId={activeStationId}
        inventory={gameState.inventory}
        coins={gameState.coins}
        dayNumber={hud.dayNumber}
        lastRationClaimDay={gameState.lastRationClaimDay}
        settlementUpkeep={hud.settlementUpkeep}
        satiety={hud.satiety}
        health={hud.health}
        authenticityIndex={gameState.authenticityIndex}
        activeMismatchesCount={Object.keys(gameState.mismatchedBlocks).length}
        settlementBuildings={gameState.settlementBuildings}
        onClose={() => {
          setActiveStationId(null);
          if (!isTitleMode) persistSnapshot();
        }}
        onClaimDailyRation={handleClaimDailyRation}
        onConsumeFood={handleConsumeFood}
        onPerformUpkeep={handlePerformUpkeep}
        onQuickCraft={handleStationQuickCraft}
        onOpenSettlementModal={() => {
          setActiveStationId(null);
          setActiveModal('settlement');
        }}
        onOpenJournal={() => {
          setActiveStationId(null);
          setActiveModal('encyclopedia');
        }}
      />

      {/* Interactive Persepolis Stone Drainage Engineering Bench Overlay */}
      <EngineeringOverlay
        open={activeEngineeringId === 'persepolis_drainage'}
        drainage={gameState.engineering.persepolisDrainage}
        inventory={gameState.inventory}
        onClose={() => {
          setActiveEngineeringId(null);
          if (!isTitleMode) persistSnapshot();
        }}
        onClearSiltNode={handleClearSiltFromOverlay}
        onInstallStoneLining={handleInstallLiningFromOverlay}
        onToggleSluiceGate={handleToggleSluiceGate}
        onOpenEncyclopedia={() => {
          setActiveEngineeringId(null);
          setActiveModal('encyclopedia');
        }}
      />

      {/* Functional Game Modals */}
      <GameModals
        activeModal={activeModal}
        activeNpcId={activeNpcId}
        inventory={gameState.inventory}
        hotbar={gameState.hotbar}
        selectedSlot={gameState.selectedHotbarIndex}
        coins={gameState.coins}
        heritageScore={gameState.heritageScore}
        authenticityIndex={gameState.authenticityIndex}
        mismatchedBlocks={gameState.mismatchedBlocks}
        authenticityLog={gameState.authenticityLog}
        settlementBuildings={gameState.settlementBuildings}
        missions={gameState.missions}
        discoveredIds={gameState.discoveredIds}
        documentedBlocks={gameState.documentedBlocks}
        unlockedRegions={gameState.unlockedRegions}
        unlockedEncyclopediaIds={gameState.unlockedEncyclopediaIds}
        studiedPlannedSiteIds={gameState.studiedPlannedSiteIds}
        engineering={gameState.engineering}
        settings={gameState.settings}
        dayPhase={hud.dayPhase}
        npcStatuses={hud.npcStatuses}
        isTitleMode={isTitleMode}
        onClose={() => {
          setActiveModal('none');
          if (!isTitleMode) persistSnapshot();
        }}
        onAssignHotbar={handleAssignHotbar}
        onConsumeFood={handleConsumeFood}
        onCraft={handleCraft}
        onBuildOrUpgrade={handleBuildOrUpgrade}
        onAssignNpcToBuilding={handleAssignNpcToBuilding}
        onBuyItem={handleBuyItem}
        onSellItem={handleSellItem}
        onTravelRegion={handleTravelRegion}
        onInspectPlannedSite={handleInspectPlannedSite}
        onUpdateSettings={handleUpdateSettings}
        onManualSave={handleManualSave}
        onSaveAndExit={handleSaveAndExit}
        onResetSave={handleResetSave}
        onSwitchModal={(m, npc) => {
          if (npc) setActiveNpcId(npc);
          setActiveModal(m);
        }}
        onGrantStarterRestorerKit={handleGrantRestorerKit}
      />
    </div>
  );
}
