import {
  AlertTriangle,
  Backpack,
  BookOpen,
  Check,
  ClipboardCheck,
  Coins,
  Compass,
  Droplets,
  FileSearch,
  Hammer,
  Layers,
  Lock,
  MapPin,
  MessageSquare,
  RotateCcw,
  Save,
  Scale,
  ScrollText,
  Settings,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { CRAFTING_RECIPES, ITEMS, MERCHANT_OFFERS } from '../data/itemsAndRecipes';
import { getSiteEntry, getSiteReadinessLabelFa } from '../data/siteRegistry';
import {
  BUILDING_PREFERRED_NPC,
  DISCOVERY_POINTS,
  ENCYCLOPEDIA_ENTRIES,
  HERITAGE_DAMAGE_CATALOG,
  MISSIONS,
  NPCS,
  REGIONS,
  SETTLEMENT_BUILDINGS,
  computeSettlementProductivity,
  getAuthenticityGradeFa,
  getBuildingProductivitySummaryFa,
  getNpcContextualLineFa,
} from '../data/worldContent';
import {
  ActiveModal,
  AuthenticityLogEntry,
  DayPhase,
  DocumentationRecord,
  EngineeringChallengeState,
  GameSettings,
  ItemId,
  MismatchRecord,
  MissionProgress,
  NPCId,
  NpcRuntimeSummary,
  RegionId,
  SettlementBuildingId,
  SettlementBuildingState,
} from '../types/game';

interface GameModalsProps {
  activeModal: ActiveModal;
  activeNpcId: NPCId | null;
  inventory: Partial<Record<ItemId, number>>;
  hotbar: ItemId[];
  selectedSlot: number;
  coins: number;
  heritageScore: number;
  authenticityIndex: number;
  mismatchedBlocks: Record<string, MismatchRecord>;
  authenticityLog: AuthenticityLogEntry[];
  settlementBuildings: Record<SettlementBuildingId, SettlementBuildingState>;
  missions: Record<string, MissionProgress>;
  discoveredIds: string[];
  documentedBlocks: Record<string, DocumentationRecord>;
  unlockedRegions: RegionId[];
  unlockedEncyclopediaIds: string[];
  studiedPlannedSiteIds: RegionId[];
  engineering: EngineeringChallengeState;
  settings: GameSettings;
  dayPhase: DayPhase;
  npcStatuses: Partial<Record<NPCId, NpcRuntimeSummary>>;
  isTitleMode: boolean;
  onClose: () => void;
  onAssignHotbar: (slotIdx: number, itemId: ItemId) => void;
  onConsumeFood: () => void;
  onCraft: (recipeId: string) => void;
  onBuildOrUpgrade: (buildingId: SettlementBuildingId) => void;
  onAssignNpcToBuilding: (buildingId: SettlementBuildingId, npcId: NPCId | undefined) => void;
  onBuyItem: (itemId: ItemId, price: number) => void;
  onSellItem: (itemId: ItemId, price: number) => void;
  onTravelRegion: (regionId: RegionId) => void;
  onInspectPlannedSite: (regionId: RegionId) => void;
  onUpdateSettings: (next: GameSettings) => void;
  onManualSave: () => void;
  onSaveAndExit: () => void;
  onResetSave: () => void;
  onSwitchModal: (modal: ActiveModal, npcId?: NPCId) => void;
  onGrantStarterRestorerKit: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  activeModal,
  activeNpcId,
  inventory,
  hotbar,
  selectedSlot,
  coins,
  heritageScore,
  authenticityIndex,
  mismatchedBlocks,
  authenticityLog,
  settlementBuildings,
  missions,
  discoveredIds,
  documentedBlocks,
  unlockedRegions,
  unlockedEncyclopediaIds,
  studiedPlannedSiteIds,
  engineering,
  settings,
  dayPhase,
  npcStatuses,
  isTitleMode,
  onClose,
  onAssignHotbar,
  onConsumeFood,
  onCraft,
  onBuildOrUpgrade,
  onAssignNpcToBuilding,
  onBuyItem,
  onSellItem,
  onTravelRegion,
  onInspectPlannedSite,
  onUpdateSettings,
  onManualSave,
  onSaveAndExit,
  onResetSave,
  onSwitchModal,
  onGrantStarterRestorerKit,
}) => {
  const [invTab, setInvTab] = useState<'items' | 'craft'>('items');
  const [encTab, setEncTab] = useState<'entries' | 'journal'>('entries');
  const [npcShowTrade, setNpcShowTrade] = useState(false);
  const [expandedSiteId, setExpandedSiteId] = useState<RegionId | null>(null);

  if (activeModal === 'none') return null;

  const docRecords = Object.values(documentedBlocks).sort(
    (a, b) => (b.restoredAt ?? b.documentedAt) - (a.restoredAt ?? a.documentedAt),
  );
  const mismatchList = Object.values(mismatchedBlocks);
  const authGrade = getAuthenticityGradeFa(authenticityIndex);
  const restoredDocCount = docRecords.filter((r) => r.status === 'restored').length;
  const totalDamagePoints = Object.keys(HERITAGE_DAMAGE_CATALOG).length;

  const builtCount = Object.values(settlementBuildings).filter((b) => b.level > 0).length;
  const totalLevels = Object.values(settlementBuildings).reduce((s, b) => s + b.level, 0);
  const productivity = computeSettlementProductivity(settlementBuildings);
  const { specialistSlots, assignedCount, synergyCount, marketDiscount, marketSellBonus } =
    productivity;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 md:p-6 bg-black/65">
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-[#18120d] border border-[#c49856]/45 shadow-2xl overflow-hidden text-[#f5ebda]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#221a12] border-b border-[#c49856]/25">
          <div className="flex items-center gap-2.5 text-base font-bold">
            {activeModal === 'inventory' && <Backpack className="w-5 h-5 text-[#1fb8b0]" />}
            {activeModal === 'settlement' && <Hammer className="w-5 h-5 text-[#1fb8b0]" />}
            {activeModal === 'map' && <Compass className="w-5 h-5 text-[#1fb8b0]" />}
            {activeModal === 'missions' && <ScrollText className="w-5 h-5 text-[#1fb8b0]" />}
            {activeModal === 'encyclopedia' && <BookOpen className="w-5 h-5 text-[#1fb8b0]" />}
            {activeModal === 'npc' && <MessageSquare className="w-5 h-5 text-[#1fb8b0]" />}
            {activeModal === 'pause' && <Settings className="w-5 h-5 text-[#1fb8b0]" />}
            <span>
              {activeModal === 'inventory' && 'موجودی و کارگاه ترکیب مصالح'}
              {activeModal === 'settlement' && 'مدیریت آبادی و ساخت‌وساز پایگاه'}
              {activeModal === 'map' && 'نقشه جهان و مناطق تاریخی ایران'}
              {activeModal === 'missions' && 'دفترچه مأموریت‌ها'}
              {activeModal === 'encyclopedia' && 'دانشنامه میراث فرهنگی'}
              {activeModal === 'npc' && 'گفت‌وگو با کارشناس'}
              {activeModal === 'pause' && 'تنظیمات و ذخیره بازی'}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs text-[#f2c464] font-semibold tabular-nums flex items-center gap-1">
              <Coins className="w-3.5 h-3.5" />
              <span>{coins} سکه</span>
            </span>
            <button
              onClick={() => {
                setNpcShowTrade(false);
                onClose();
              }}
              className="p-1.5 rounded-lg bg-[#2e2318] hover:bg-[#3d2e20] text-[#e6d5b8] cursor-pointer"
              aria-label="بستن"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto heritage-scroll p-4 md:p-5">
          {/* 1. INVENTORY & CRAFTING */}
          {activeModal === 'inventory' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-[#c49856]/20 pb-3">
                <button
                  onClick={() => setInvTab('items')}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                    invTab === 'items'
                      ? 'bg-[#149490] text-white'
                      : 'bg-[#241b13] text-[#d5c3a8] hover:text-white'
                  }`}
                >
                  کوله‌پشتی و ابزارها
                </button>
                <button
                  onClick={() => setInvTab('craft')}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                    invTab === 'craft'
                      ? 'bg-[#149490] text-white'
                      : 'bg-[#241b13] text-[#d5c3a8] hover:text-white'
                  }`}
                >
                  ترکیب و ساخت‌وساز ({CRAFTING_RECIPES.length})
                </button>
              </div>

              {invTab === 'items' ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#cbb899]">
                    <span>
                      روی هر بلوک یا ابزار کلیک کنید تا در جایگاه فعال نوار پایین (اسلات{' '}
                      <strong className="text-[#37d1c8] tabular-nums">{selectedSlot + 1}</strong>) قرار گیرد.
                    </span>
                    {(inventory.food ?? 0) > 0 && (
                      <button
                        onClick={onConsumeFood}
                        className="px-3 py-1.5 rounded-lg bg-[#b3742b] hover:bg-[#c98434] text-white font-semibold cursor-pointer"
                      >
                        خوردن نان و خرما (+۴۰ سیری و +۳۰ سلامتی)
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {(Object.keys(ITEMS) as ItemId[]).map((itemId) => {
                      const def = ITEMS[itemId];
                      const qty = inventory[itemId] ?? 0;
                      const inHotbar = hotbar.includes(itemId);
                      return (
                        <div
                          key={itemId}
                          className={`p-3 rounded-xl border flex flex-col justify-between gap-2 ${
                            qty > 0
                              ? 'bg-[#211912] border-[#c49856]/30'
                              : 'bg-[#1b150f] border-[#c49856]/10 opacity-55'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <span
                              className="w-8 h-8 rounded-md shrink-0 border border-black/40 mt-0.5"
                              style={{ backgroundColor: def.colorHex }}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-sm truncate">{def.nameFa}</span>
                                <span className="text-xs font-bold text-[#37d1c8] tabular-nums">
                                  ×{qty}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#baa689] mt-0.5 leading-5">
                                {def.descriptionFa}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-1 border-t border-white/5 text-[11px]">
                            <span className="text-[#99866a]">
                              {def.placeableBlock ? 'بلوک ساختمانی' : 'منبع / ابزار'}
                            </span>
                            <button
                              onClick={() => onAssignHotbar(selectedSlot, itemId)}
                              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                                inHotbar
                                  ? 'bg-[#2e241a] text-[#e5be73]'
                                  : 'bg-[#149490] hover:bg-[#19aba6] text-white'
                              }`}
                            >
                              {inHotbar ? 'در نوار پایین' : `قرار در اسلات ${selectedSlot + 1}`}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {CRAFTING_RECIPES.map((rec) => {
                    const outDef = ITEMS[rec.outputId];
                    const hasBuilding =
                      !rec.requiresBuilding ||
                      (settlementBuildings[rec.requiresBuilding]?.level ?? 0) > 0;
                    const hasAllIngredients = rec.ingredients.every(
                      (ing) => (inventory[ing.itemId] ?? 0) >= ing.qty,
                    );
                    const canCraft = hasBuilding && hasAllIngredients;

                    return (
                      <div
                        key={rec.id}
                        className="p-3.5 rounded-xl bg-[#211912] border border-[#c49856]/30 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-6 h-6 rounded-sm border border-black/40"
                                style={{ backgroundColor: outDef.colorHex }}
                              />
                              <span className="font-bold text-sm">{rec.titleFa}</span>
                            </div>
                            <span className="text-xs font-bold text-[#37d1c8] tabular-nums">
                              خروجی: ×{rec.outputQty}
                            </span>
                          </div>
                          <p className="text-xs text-[#bba88b] mt-1">{rec.descriptionFa}</p>

                          <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] tabular-nums">
                            {rec.ingredients.map((ing) => {
                              const owned = inventory[ing.itemId] ?? 0;
                              const ok = owned >= ing.qty;
                              return (
                                <span
                                  key={ing.itemId}
                                  className={ok ? 'text-[#87e0b8]' : 'text-[#e8786d]'}
                                >
                                  {ITEMS[ing.itemId].nameFa}: {owned}/{ing.qty}
                                </span>
                              );
                            })}
                          </div>
                          {!hasBuilding && (
                            <p className="text-[11px] text-[#eb9a52] mt-1">
                              نیازمند ساخت «کارگاه ساخت‌وساز» در آبادی است.
                            </p>
                          )}
                        </div>

                        <button
                          onClick={() => onCraft(rec.id)}
                          disabled={!canCraft}
                          className={`w-full py-2 rounded-lg text-xs font-bold transition-colors ${
                            canCraft
                              ? 'bg-[#149490] hover:bg-[#19aba6] text-white cursor-pointer'
                              : 'bg-[#2c231a] text-[#85755e] cursor-not-allowed'
                          }`}
                        >
                          ساخت {outDef.nameFa}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 2. SETTLEMENT MANAGEMENT */}
          {activeModal === 'settlement' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#221a12] border border-[#c49856]/30 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-bold text-sm text-[#f3dfb8]">وضعیت آبادی مرکزی میراث‌بان</span>
                  <div className="text-[#c5b397] mt-0.5 tabular-nums">
                    بناهای ساخته‌شده: {builtCount}/{SETTLEMENT_BUILDINGS.length} · مجموع سطوح: {totalLevels} · کارشناسان مستقر: {assignedCount}/{specialistSlots} · هم‌افزایی تخصصی: {synergyCount}
                  </div>
                </div>
                <span className="text-[#37d1c8]">
                  با تخصیص کارشناس مرتبط به هر بنا، پاداش و برنامه روزانه آن فعال می‌شود
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {SETTLEMENT_BUILDINGS.map((def) => {
                  const state = settlementBuildings[def.id] ?? { id: def.id, level: 0 };
                  const nextLevel = state.level + 1;
                  const maxed = state.level >= 3;
                  const reqCosts = def.baseCost.map((c) => ({
                    itemId: c.itemId,
                    qty: c.qty * nextLevel,
                  }));
                  const canAfford =
                    !maxed &&
                    reqCosts.every((c) => (inventory[c.itemId] ?? 0) >= c.qty);
                  const prodSummary = getBuildingProductivitySummaryFa(def.id, state);
                  const assignedNpc = state.assignedNpcId
                    ? NPCS.find((n) => n.id === state.assignedNpcId)
                    : undefined;
                  const assignedStatus = state.assignedNpcId
                    ? npcStatuses[state.assignedNpcId]
                    : undefined;

                  return (
                    <div
                      key={def.id}
                      className="p-4 rounded-xl bg-[#211912] border border-[#c49856]/30 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-bold text-sm text-[#f8ead2]">{def.nameFa}</h3>
                          <span className="text-xs font-bold text-[#37d1c8] tabular-nums">
                            {state.level === 0 ? 'ساخته‌نشده' : `سطح ${state.level}/3`}
                          </span>
                        </div>
                        <p className="text-xs text-[#cbb899] mt-1">{def.roleFa}</p>
                        <p className="text-[11px] text-[#8cd4cf] mt-1">{def.benefitFa}</p>

                        <div
                          className={`mt-2 px-2.5 py-1.5 rounded-lg border text-[11px] leading-5 ${
                            prodSummary.isSynergy
                              ? 'bg-[#122723] border-[#29c7be]/45 text-[#9ef0df]'
                              : state.level > 0
                                ? 'bg-[#1a1510] border-[#c49856]/25 text-[#dfd0b7]'
                                : 'bg-[#19130e] border-[#c49856]/15 text-[#9e8c72]'
                          }`}
                        >
                          {prodSummary.textFa}
                        </div>

                        {assignedNpc && assignedStatus && (
                          <div className="mt-1.5 text-[11px] text-[#f2c464] flex items-center justify-between gap-2">
                            <span>
                              {assignedNpc.nameFa}: {assignedStatus.stateLabelFa}
                            </span>
                            <span className="text-[#bba88b] truncate">
                              {assignedStatus.targetLabelFa}
                            </span>
                          </div>
                        )}

                        {!maxed && (
                          <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] tabular-nums">
                            {reqCosts.map((c) => {
                              const owned = inventory[c.itemId] ?? 0;
                              return (
                                <span
                                  key={c.itemId}
                                  className={owned >= c.qty ? 'text-[#87e0b8]' : 'text-[#e8786d]'}
                                >
                                  {ITEMS[c.itemId].nameFa}: {owned}/{c.qty}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/5">
                        <button
                          onClick={() => onBuildOrUpgrade(def.id)}
                          disabled={!canAfford}
                          className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold ${
                            canAfford
                              ? 'bg-[#149490] hover:bg-[#19aba6] text-white cursor-pointer'
                              : 'bg-[#2c231a] text-[#85755e] cursor-not-allowed'
                          }`}
                        >
                          {maxed
                            ? 'حداکثر سطح'
                            : state.level === 0
                              ? 'احداث بنا در آبادی'
                              : `ارتقا به سطح ${nextLevel}`}
                        </button>

                        {state.level > 0 && (
                          <select
                            value={state.assignedNpcId ?? ''}
                            onChange={(e) =>
                              onAssignNpcToBuilding(
                                def.id,
                                (e.target.value || undefined) as NPCId | undefined,
                              )
                            }
                            className="bg-[#17120d] border border-[#c49856]/35 rounded-lg px-2.5 py-2 text-xs text-[#eee1cb]"
                          >
                            <option value="">بدون کارشناس</option>
                            {NPCS.map((n) => (
                              <option key={n.id} value={n.id}>
                                {BUILDING_PREFERRED_NPC[def.id] === n.id
                                  ? `★ ${n.nameFa} (${n.roleFa} - متخصص این بنا)`
                                  : `${n.nameFa} (${n.roleFa})`}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. WORLD MAP & MULTI-PHASE SITE REGISTRY */}
          {activeModal === 'map' && (
            <div className="space-y-4">
              <p className="text-xs text-[#cbb899]">
                مناطق تاریخی ایران با پیشرفت شما در مأموریت‌ها، کاوش‌های باستان‌شناسی و توسعه آبادی باز می‌شوند. بخش‌های فاز نخست دارای نقشه سه‌بعدی فعال هستند و محوطه‌های فاز دوم با پرونده مهندسی و مصالح آماده توسعه ساختاربندی شده‌اند.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {REGIONS.map((r) => {
                  const unlocked = unlockedRegions.includes(r.id);
                  const siteEntry = getSiteEntry(r.id);
                  const readinessLabel = getSiteReadinessLabelFa(siteEntry.readiness);
                  const isPlanned = siteEntry.readiness === 'planned_3d';
                  const isStudied = studiedPlannedSiteIds.includes(r.id);
                  const isExpanded = expandedSiteId === r.id;

                  return (
                    <div
                      key={r.id}
                      className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                        unlocked
                          ? 'bg-[#211912] border-[#1fb8b0]/45'
                          : 'bg-[#1b150f] border-[#c49856]/20'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-bold text-sm text-[#f7ead3]">{r.nameFa}</h3>
                          <span
                            className={`text-xs font-semibold flex items-center gap-1 ${
                              unlocked ? 'text-[#37d1c8]' : 'text-[#d98c5f]'
                            }`}
                          >
                            {unlocked ? (
                              <>
                                <MapPin className="w-3.5 h-3.5" />
                                <span>آزادشده</span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                <span>قفل</span>
                              </>
                            )}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#c7a974] mt-0.5">
                          {r.provinceFa} · {r.eraFa}
                        </div>
                        <div className="text-[10px] mt-1 font-semibold text-[#8edbd7]">
                          {readinessLabel}
                          {isPlanned && isStudied ? ' · پرونده مطالعه‌شده' : ''}
                        </div>
                        <p className="text-xs text-[#d6c6ad] mt-2 leading-5">{r.summaryFa}</p>

                        {r.id === 'persepolis' && (
                          <div
                            className={`mt-2 px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center gap-1.5 ${
                              engineering.persepolisDrainage.completed
                                ? 'bg-[#0f2c26] border-[#34d399]/40 text-[#a7f3d0]'
                                : 'bg-[#132934] border-[#38bdf8]/35 text-[#bae6fd]'
                            }`}
                          >
                            <Droplets className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              شبکه آبروهای سنگی صفه:{' '}
                              {engineering.persepolisDrainage.completed
                                ? 'لایروبی و آب‌بندی تکمیل شد'
                                : 'در انتظار لایروبی و آب‌بندی سنگی'}
                            </span>
                          </div>
                        )}

                        {!unlocked && (
                          <p className="text-[11px] text-[#ebae63] mt-2">
                            شرط گشایش: {r.unlockHintFa}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        {unlocked && r.has3DSector && (
                          <button
                            onClick={() => {
                              onTravelRegion(r.id);
                              onClose();
                            }}
                            className="w-full py-2 rounded-lg bg-[#149490] hover:bg-[#19aba6] text-white text-xs font-bold cursor-pointer"
                          >
                            سفر به {r.nameFa}
                          </button>
                        )}

                        {isPlanned && (
                          <button
                            onClick={() => {
                              onInspectPlannedSite(r.id);
                              setExpandedSiteId((cur) => (cur === r.id ? null : r.id));
                            }}
                            className="w-full py-2 rounded-lg bg-[#2a2117] hover:bg-[#362a1d] border border-[#c49856]/40 text-[#f3e4c9] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Layers className="w-3.5 h-3.5 text-[#37d1c8]" />
                            <span>
                              {isExpanded
                                ? 'بستن پرونده معماری و نقشه مهندسی'
                                : 'بررسی پرونده معماری و نقشه مهندسی'}
                            </span>
                          </button>
                        )}

                        {isPlanned && isExpanded && siteEntry.futureBlueprint && (
                          <div className="p-3 rounded-xl bg-[#16110c] border border-[#c49856]/30 space-y-2 text-[11px] leading-5">
                            <p className="text-[#e8dcc6]">
                              <strong className="text-[#e5be73]">الگوی سازه‌ای: </strong>
                              {siteEntry.architecturalProfileFa}
                            </p>
                            <p className="text-[#d6e8e6]">
                              <strong className="text-[#37d1c8]">اطلاعات تاریخی مستند: </strong>
                              {siteEntry.verifiedHistoryFa}
                            </p>
                            <p className="text-[#f2dec0]">
                              <strong className="text-[#fbbf24]">تفکیک مهندسی فاز ۲: </strong>
                              {siteEntry.futureBlueprint.structuralDistinctionFa}
                            </p>
                            <p className="text-[#bae6fd]">
                              <strong className="text-[#38bdf8]">مکانیک پیشنهادی سایت: </strong>
                              {siteEntry.futureBlueprint.plannedEngineeringMechanicFa}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <span className="text-[#baa689]">مصالح شاخص:</span>
                              {siteEntry.futureBlueprint.plannedMaterials.map((matId) => (
                                <span
                                  key={matId}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#241c14] border border-white/10 text-[#efe2cd]"
                                >
                                  <span
                                    className="w-2.5 h-2.5 rounded-sm border border-black/40"
                                    style={{ backgroundColor: ITEMS[matId]?.colorHex ?? '#888' }}
                                  />
                                  <span>{ITEMS[matId]?.nameFa ?? matId}</span>
                                </span>
                              ))}
                            </div>
                            <p className="text-[10px] text-[#a99473] border-t border-white/10 pt-1.5">
                              {siteEntry.gameReconstructionNoteFa}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. MISSIONS */}
          {activeModal === 'missions' && (
            <div className="space-y-4">
              {MISSIONS.map((m) => {
                const prog = missions[m.id] ?? { completedStepIds: [], completed: false };
                return (
                  <div
                    key={m.id}
                    className={`p-4 rounded-xl border ${
                      prog.completed
                        ? 'bg-[#162624] border-[#29c7be]/45'
                        : 'bg-[#211912] border-[#c49856]/35'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] text-[#d4a85c]">
                          {m.isMain ? 'مأموریت اصلی' : 'مأموریت فرعی'}
                        </span>
                        <h3 className="font-bold text-base text-[#f8ead2]">{m.titleFa}</h3>
                      </div>
                      <div className="text-xs font-bold tabular-nums text-[#37d1c8]">
                        {prog.completed
                          ? 'تکمیل شد'
                          : `${prog.completedStepIds.length}/${m.steps.length}`}
                      </div>
                    </div>
                    <p className="text-xs text-[#cbb899] mt-1">{m.descriptionFa}</p>

                    <div className="mt-3 space-y-1.5">
                      {m.steps.map((s) => {
                        const done = prog.completedStepIds.includes(s.id);
                        return (
                          <div
                            key={s.id}
                            className={`flex items-center gap-2 text-xs ${
                              done ? 'text-[#87e0b8] line-through' : 'text-[#eee0ca]'
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border ${
                                done
                                  ? 'bg-[#149490] border-[#149490] text-white'
                                  : 'border-[#c49856]/40'
                              }`}
                            >
                              {done && <Check className="w-3 h-3" />}
                            </span>
                            <span>{s.textFa}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-white/5 flex flex-wrap gap-3 text-[11px] text-[#e5be73] tabular-nums">
                      <span>پاداش: {m.rewardCoins} سکه</span>
                      <span>·</span>
                      <span>{m.rewardHeritage} امتیاز میراث</span>
                      {m.rewardItems?.map((ri) => (
                        <span key={ri.itemId}>
                          · {ri.qty}× {ITEMS[ri.itemId].nameFa}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 5. HERITAGE ENCYCLOPEDIA & DOCUMENTATION JOURNAL */}
          {activeModal === 'encyclopedia' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                  <button
                    onClick={() => setEncTab('entries')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      encTab === 'entries'
                        ? 'bg-[#149490] text-white'
                        : 'bg-[#251d15] text-[#ccb896]'
                    }`}
                  >
                    دانشنامه میراث ({unlockedEncyclopediaIds.length}/{ENCYCLOPEDIA_ENTRIES.length})
                  </button>
                  <button
                    onClick={() => setEncTab('journal')}
                    className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer tabular-nums ${
                      encTab === 'journal'
                        ? 'bg-[#149490] text-white'
                        : 'bg-[#251d15] text-[#ccb896]'
                    }`}
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>مستندات مرمت ({docRecords.length}/{totalDamagePoints})</span>
                  </button>
                </div>

                <span className="text-xs text-[#37d1c8] font-bold tabular-nums">
                  {encTab === 'entries'
                    ? `کشفیات ثبت‌شده: ${discoveredIds.length}/${DISCOVERY_POINTS.length}`
                    : `مرمت و پایش‌شده: ${restoredDocCount}/${totalDamagePoints}`}
                </span>
              </div>

              {encTab === 'entries' ? (
                <>
                  <div className="p-3.5 rounded-xl bg-[#221a12] border border-[#c49856]/30 text-xs text-[#e2d2b8]">
                    در این بخش، داده‌های تاریخی مستند با دقت از بازآفرینی‌های ساده و تعاملی بازی جدا شده‌اند.
                  </div>

                  <div className="space-y-3">
                    {ENCYCLOPEDIA_ENTRIES.map((entry) => {
                      const unlocked = unlockedEncyclopediaIds.includes(entry.id);
                      return (
                        <div
                          key={entry.id}
                          className={`p-4 rounded-xl border ${
                            unlocked
                              ? 'bg-[#211912] border-[#c49856]/35'
                              : 'bg-[#1b150f] border-[#c49856]/15 opacity-60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-bold text-sm text-[#f7ead3]">{entry.titleFa}</h3>
                            <span className="text-[11px] text-[#c7a974]">
                              {entry.regionNameFa} · {entry.periodFa}
                            </span>
                          </div>
                          {unlocked ? (
                            <>
                              <p className="text-xs text-[#e8dcc6] mt-2 leading-6">
                                <strong className="text-[#37d1c8]">اطلاعات تاریخی مستند: </strong>
                                {entry.verifiedSummaryFa}
                              </p>
                              <p className="text-[11px] text-[#c9b38f] mt-1.5 leading-5">
                                <strong className="text-[#e0a853]">توضیح بازسازی بازی: </strong>
                                {entry.gameplayNoteFa}
                              </p>
                            </>
                          ) : (
                            <p className="text-xs text-[#9c8a70] mt-2">
                              برای گشودن این مدخل، نقاط کاوش و تابلوهای اطلاع‌رسانی منطقه مربوطه را بررسی کنید.
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  {/* Heritage Authenticity Index Summary */}
                  <div className="p-3.5 rounded-xl bg-[#18201e] border border-[#34d399]/35 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <Scale className="w-5 h-5 text-[#34d399] shrink-0" />
                      <div>
                        <div className="font-bold text-[#f7ead3] tabular-nums">
                          شاخص اصالت میراث: {authenticityIndex}٪ ({authGrade.labelFa})
                        </div>
                        <div className="text-[11px] text-[#b9c8c4]">
                          کاربرد مصالح هم‌جنس دوره تاریخی شاخص اصالت را افزایش می‌دهد و مصالح ناهمخوان آن را کاهش می‌دهند.
                        </div>
                      </div>
                    </div>
                    {mismatchList.length > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-[#3b121b] border border-[#f43f5e]/50 text-[#fda4af] font-bold tabular-nums">
                        {mismatchList.length} ناهمخوانی فعال
                      </span>
                    )}
                  </div>

                  {mismatchList.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-[#2a1218] border border-[#f43f5e]/45 space-y-2 text-xs">
                      <div className="font-bold text-[#fda4af] flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" />
                        <span>مداخلات ناهمخوان نیازمند اصلاح</span>
                      </div>
                      {mismatchList.map((m) => (
                        <div
                          key={m.key}
                          className="p-2.5 rounded-lg bg-black/25 border border-[#f43f5e]/25 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-semibold text-[#ffe4e6]">{m.titleFa}</div>
                            <div className="text-[11px] text-[#fecdd3] tabular-nums">
                              مختصات ({m.coords.x}, {m.coords.y}, {m.coords.z}) · جای‌گذاری‌شده: {ITEMS[m.usedItemId]?.nameFa ?? m.usedItemId}
                            </div>
                          </div>
                          <div className="text-[11px] text-[#86efac]">
                            جایگزین اصیل:{' '}
                            {m.expectedMaterials
                              .slice(0, 3)
                              .map((id) => ITEMS[id]?.nameFa ?? id)
                              .join(' یا ')}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {authenticityLog.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-[#1f1812] border border-[#c49856]/25 space-y-2 text-xs">
                      <div className="font-bold text-[#e5be73]">تاریخچه ارزیابی اصالت مصالح</div>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto heritage-scroll">
                        {authenticityLog.slice(0, 8).map((entry) => (
                          <div
                            key={entry.id}
                            className="flex items-start justify-between gap-2 text-[11px] py-1 border-b border-white/5 last:border-0"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold text-[#f5ebda]">{entry.titleFa}: </span>
                              <span className="text-[#ccb999]">{entry.noteFa}</span>
                            </div>
                            <span
                              className={`font-bold tabular-nums shrink-0 ${
                                entry.outcome === 'mismatched'
                                  ? 'text-[#fb7185]'
                                  : 'text-[#34d399]'
                              }`}
                            >
                              {entry.delta > 0 ? `+${entry.delta}٪` : `${entry.delta}٪`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="p-3.5 rounded-xl bg-[#132629] border border-[#22d3ee]/35 text-xs text-[#cffafe] leading-6">
                    این دفترچه وضعیت علمی قطعات آسیب‌دیده را پیش و پس از مرمت ثبت می‌کند: ابتدا با حالت مستندنگاری (کلید C) آسیب را پایش و ثبت کنید، سپس مصالح بومی سازگار را جای‌گذاری نمایید.
                  </div>

                  {docRecords.length === 0 ? (
                    <div className="p-6 rounded-xl bg-[#211912] border border-[#c49856]/25 text-center space-y-2">
                      <FileSearch className="w-8 h-8 text-[#22d3ee] mx-auto" />
                      <div className="text-sm font-bold text-[#f7ead3]">
                        هنوز هیچ آسیب تاریخی مستندنگاری نشده است
                      </div>
                      <p className="text-xs text-[#cbb899] max-w-md mx-auto leading-6">
                        در محوطه‌های تخت جمشید، میدان نقش جهان یا ارگ بم نزدیک بلوک‌های فرسوده بروید، کلید C (یا دکمه مستندنگاری) را بزنید و با کلیک یا E گزارش آسیب را در این دفترچه ثبت کنید.
                      </p>
                    </div>
                  ) : (
                    docRecords.map((rec) => {
                      const isRestored = rec.status === 'restored';
                      const docTime = new Date(rec.documentedAt).toLocaleTimeString('fa-IR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                      const resTime = rec.restoredAt
                        ? new Date(rec.restoredAt).toLocaleTimeString('fa-IR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : null;
                      return (
                        <div
                          key={rec.key}
                          className={`p-4 rounded-xl border ${
                            isRestored
                              ? 'bg-[#122520] border-[#34d399]/50'
                              : 'bg-[#13242b] border-[#22d3ee]/45'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h3 className="font-bold text-sm text-[#f8ead2]">{rec.titleFa}</h3>
                              <div className="text-[11px] text-[#c7a974] mt-0.5 tabular-nums">
                                {rec.regionNameFa} · {rec.eraFa} · مختصات ({rec.coords.x}, {rec.coords.y}, {rec.coords.z})
                              </div>
                            </div>
                            <span
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                                isRestored
                                  ? 'bg-[#065f46] text-[#a7f3d0]'
                                  : 'bg-[#155e75] text-[#cffafe]'
                              }`}
                            >
                              {isRestored ? 'مرمت‌شده و پایش‌شده' : 'ثبت‌شده — آماده مرمت'}
                            </span>
                          </div>

                          <div className="mt-2.5 space-y-1.5 text-xs">
                            <p className="text-[#f3e5ce]">
                              <strong className="text-[#f59e0b]">تشخیص آسیب: </strong>
                              {rec.damageTypeFa}
                            </p>
                            <p className="text-[#cffafe]">
                              <strong className="text-[#22d3ee]">مصالح سازگار پیشنهادی: </strong>
                              {rec.recommendedMaterials
                                .map((id) => ITEMS[id]?.nameFa ?? id)
                                .join(' یا ')}
                            </p>
                            {isRestored && rec.usedMaterialId && (
                              <p className="text-[#a7f3d0] tabular-nums">
                                <strong>مداخله انجام‌شده: </strong>
                                مرمت با «{ITEMS[rec.usedMaterialId]?.nameFa ?? rec.usedMaterialId}» · ثبت مستندات {docTime} · پایش نهایی {resTime}
                              </p>
                            )}
                            {!isRestored && (
                              <p className="text-[#9bb8bf] text-[11px] tabular-nums">
                                زمان ثبت پایش اولیه: {docTime} — برای تکمیل مرمت، یکی از مصالح سازگار بالا را در نوار ابزار انتخاب کنید.
                              </p>
                            )}
                            <p className="text-[11px] text-[#e8dcc6] pt-1.5 border-t border-white/10 leading-5">
                              <strong className="text-[#37d1c8]">دانش تاریخی مستند: </strong>
                              {rec.verifiedFactFa}
                            </p>
                            <p className="text-[11px] text-[#c9b38f] leading-5">
                              <strong className="text-[#e0a853]">توضیح بازسازی بازی: </strong>
                              {rec.reconstructionNoteFa}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}

          {/* 6. NPC DIALOGUE & MERCHANT TRADING */}
          {activeModal === 'npc' && activeNpcId && (() => {
            const npc = NPCS.find((n) => n.id === activeNpcId)!;
            const assignedBuildingState = Object.values(settlementBuildings).find(
              (b) => b.level > 0 && b.assignedNpcId === npc.id,
            );
            const liveStatus = npcStatuses[npc.id];
            const contextLine = getNpcContextualLineFa(
              npc.id,
              dayPhase,
              assignedBuildingState?.id,
            );
            return (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-[#221a12] border border-[#c49856]/35">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div>
                      <h3 className="font-bold text-base text-[#f8ead2]">{npc.nameFa}</h3>
                      <span className="text-xs text-[#37d1c8]">{npc.roleFa}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {liveStatus && (
                        <span className="px-2.5 py-1 rounded-lg bg-[#162726] border border-[#1fb8b0]/40 text-[11px] text-[#9be3df] font-semibold">
                          {liveStatus.stateLabelFa} · {liveStatus.targetLabelFa}
                        </span>
                      )}
                      <Users className="w-5 h-5 text-[#c49856]" />
                    </div>
                  </div>
                  <p className="text-sm leading-7 text-[#efe2cd]">{npc.greetingFa}</p>
                  <p className="mt-2 px-3 py-2 rounded-lg bg-[#19130d] border border-[#c49856]/25 text-xs leading-6 text-[#d9c7aa]">
                    {contextLine}
                  </p>
                  <div className="mt-3 space-y-1 text-xs text-[#cbb899]">
                    {npc.hintsFa.map((h, i) => (
                      <p key={i}>• {h}</p>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {npc.actionType === 'trade' && (
                      <button
                        onClick={() => setNpcShowTrade((v) => !v)}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#149490] hover:bg-[#19aba6] text-white text-xs font-bold cursor-pointer"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>{npcShowTrade ? 'بازگشت به گفت‌وگو' : npc.actionLabelFa}</span>
                      </button>
                    )}
                    {npc.actionType === 'missions' && (
                      <button
                        onClick={() => onSwitchModal('missions')}
                        className="px-4 py-2 rounded-lg bg-[#149490] hover:bg-[#19aba6] text-white text-xs font-bold cursor-pointer"
                      >
                        {npc.actionLabelFa}
                      </button>
                    )}
                    {npc.actionType === 'craft' && (
                      <button
                        onClick={() => {
                          setInvTab('craft');
                          onSwitchModal('inventory');
                        }}
                        className="px-4 py-2 rounded-lg bg-[#149490] hover:bg-[#19aba6] text-white text-xs font-bold cursor-pointer"
                      >
                        {npc.actionLabelFa}
                      </button>
                    )}
                    {npc.actionType === 'encyclopedia' && (
                      <button
                        onClick={() => onSwitchModal('encyclopedia')}
                        className="px-4 py-2 rounded-lg bg-[#149490] hover:bg-[#19aba6] text-white text-xs font-bold cursor-pointer"
                      >
                        {npc.actionLabelFa}
                      </button>
                    )}
                    {npc.actionType === 'guide' && (
                      <button
                        onClick={() => onSwitchModal('encyclopedia')}
                        className="px-4 py-2 rounded-lg bg-[#149490] hover:bg-[#19aba6] text-white text-xs font-bold cursor-pointer"
                      >
                        مشاهده تاریخچه در دانشنامه
                      </button>
                    )}
                    {npc.actionType === 'restore' && (
                      <>
                        <button
                          onClick={onGrantStarterRestorerKit}
                          className="px-4 py-2 rounded-lg bg-[#149490] hover:bg-[#19aba6] text-white text-xs font-bold cursor-pointer"
                        >
                          {npc.actionLabelFa}
                        </button>
                        <button
                          onClick={() => {
                            setEncTab('journal');
                            onSwitchModal('encyclopedia');
                          }}
                          className="px-4 py-2 rounded-lg bg-[#2e2318] hover:bg-[#3d2e20] border border-[#22d3ee]/45 text-[#cffafe] text-xs font-bold cursor-pointer"
                        >
                          مشاهده دفترچه مستندات مرمت
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Trading UI */}
                {(npc.actionType === 'trade' || npcShowTrade) && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#d6c6ad]">
                      <span className="font-bold text-sm text-[#f2c464]">بازارچه مبادله منابع</span>
                      <div className="flex items-center gap-3 tabular-nums">
                        {marketDiscount > 0 && (
                          <span className="text-[#37d1c8]">
                            تخفیف خرید بازارچه: {Math.round(marketDiscount * 100)}٪
                          </span>
                        )}
                        {marketSellBonus > 0 && (
                          <span className="text-[#87e0b8]">
                            پاداش فروش کارشناس: +{marketSellBonus} سکه
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {MERCHANT_OFFERS.map((offer) => {
                        const def = ITEMS[offer.itemId];
                        const owned = inventory[offer.itemId] ?? 0;
                        const finalBuy = Math.max(
                          1,
                          Math.round(offer.buyPrice * (1 - marketDiscount)),
                        );
                        const finalSell = offer.sellPrice + marketSellBonus;
                        return (
                          <div
                            key={offer.id}
                            className="p-3 rounded-xl bg-[#211912] border border-[#c49856]/25 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="w-7 h-7 rounded-sm shrink-0 border border-black/40"
                                style={{ backgroundColor: def.colorHex }}
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">{def.nameFa}</div>
                                <div className="text-[11px] text-[#baa689] tabular-nums">
                                  دارایی شما: {owned}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                              <button
                                onClick={() => onBuyItem(offer.itemId, finalBuy)}
                                disabled={coins < finalBuy}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${
                                  coins >= finalBuy
                                    ? 'bg-[#149490] hover:bg-[#19aba6] text-white cursor-pointer'
                                    : 'bg-[#2c231a] text-[#7a6b55] cursor-not-allowed'
                                }`}
                              >
                                خرید ({finalBuy})
                              </button>
                              <button
                                onClick={() => onSellItem(offer.itemId, finalSell)}
                                disabled={owned < 1}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${
                                  owned >= 1
                                    ? 'bg-[#99672a] hover:bg-[#b57a33] text-white cursor-pointer'
                                    : 'bg-[#2c231a] text-[#7a6b55] cursor-not-allowed'
                                }`}
                              >
                                فروش (+{finalSell})
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* 7. PAUSE & SETTINGS */}
          {activeModal === 'pause' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {!isTitleMode && (
                  <>
                    <button
                      onClick={onManualSave}
                      className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#149490] hover:bg-[#19aba6] text-white font-bold text-sm cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>ذخیره دستی پیشرفت</span>
                    </button>
                    <button
                      onClick={onSaveAndExit}
                      className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#2e2318] hover:bg-[#3d2e20] border border-[#c49856]/40 text-[#f5e7ce] font-bold text-sm cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-[#d4a85c]" />
                      <span>ذخیره و خروج به صفحه آغاز</span>
                    </button>
                  </>
                )}
              </div>

              <div className="p-4 rounded-xl bg-[#211912] border border-[#c49856]/25 space-y-4 text-sm">
                <h4 className="font-bold text-[#e5be73]">تنظیمات بازی</h4>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>نمای دوربین</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => onUpdateSettings({ ...settings, cameraMode: 'third' })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        settings.cameraMode === 'third'
                          ? 'bg-[#149490] text-white'
                          : 'bg-[#2d2319] text-[#cbb899]'
                      }`}
                    >
                      سوم‌شخص
                    </button>
                    <button
                      onClick={() => onUpdateSettings({ ...settings, cameraMode: 'first' })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        settings.cameraMode === 'first'
                          ? 'bg-[#149490] text-white'
                          : 'bg-[#2d2319] text-[#cbb899]'
                      }`}
                    >
                      اول‌شخص
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <span>حساسیت دوربین ({settings.sensitivity.toFixed(1)})</span>
                  <input
                    type="range"
                    min="0.4"
                    max="2.2"
                    step="0.1"
                    value={settings.sensitivity}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, sensitivity: parseFloat(e.target.value) })
                    }
                    className="w-40 accent-[#149490]"
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <span>میدان دید FOV ({settings.fov})</span>
                  <input
                    type="range"
                    min="55"
                    max="95"
                    step="1"
                    value={settings.fov}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, fov: parseInt(e.target.value, 10) })
                    }
                    className="w-40 accent-[#149490]"
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <span>سرعت چرخه شب و روز ({settings.daySpeedMultiplier}x)</span>
                  <div className="flex gap-1.5">
                    {[0.5, 1, 3, 6].map((spd) => (
                      <button
                        key={spd}
                        onClick={() =>
                          onUpdateSettings({ ...settings, daySpeedMultiplier: spd })
                        }
                        className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer tabular-nums ${
                          settings.daySpeedMultiplier === spd
                            ? 'bg-[#149490] text-white'
                            : 'bg-[#2d2319] text-[#cbb899]'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span>صدای محیط و افکت‌ها</span>
                  <button
                    onClick={() => onUpdateSettings({ ...settings, muted: !settings.muted })}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      !settings.muted ? 'bg-[#149490] text-white' : 'bg-[#6e2f28] text-white'
                    }`}
                  >
                    {settings.muted ? 'بی‌صدا' : 'فعال'}
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <span>کنترل لمسی موبایل روی صفحه</span>
                  <button
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        showMobileControls: !settings.showMobileControls,
                      })
                    }
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      settings.showMobileControls
                        ? 'bg-[#149490] text-white'
                        : 'bg-[#2d2319] text-[#cbb899]'
                    }`}
                  >
                    {settings.showMobileControls ? 'نمایش داده شود' : 'مخفی'}
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <span>سایه‌های پویا</span>
                  <button
                    onClick={() =>
                      onUpdateSettings({ ...settings, shadowsEnabled: !settings.shadowsEnabled })
                    }
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      settings.shadowsEnabled
                        ? 'bg-[#149490] text-white'
                        : 'bg-[#2d2319] text-[#cbb899]'
                    }`}
                  >
                    {settings.shadowsEnabled ? 'فعال' : 'غیرفعال'}
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={onResetSave}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3b1c18] hover:bg-[#52251f] text-[#ffbdbd] text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>پاک‌کردن ذخیره و آغاز دوباره</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
