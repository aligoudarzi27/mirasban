import {
  AlertTriangle,
  Backpack,
  BookOpen,
  ClipboardCheck,
  CloudRain,
  Coins,
  Compass,
  Droplets,
  Eye,
  FastForward,
  FileSearch,
  Hammer,
  Heart,
  Map as MapIcon,
  Pause,
  Scale,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Moon,
  Utensils,
  Wind,
  Zap,
} from 'lucide-react';
import React from 'react';
import { ITEMS } from '../data/itemsAndRecipes';
import {
  KAHGEL_CULTURAL_BRIDGE_FA,
  MISSIONS,
  getAuthenticityGradeFa,
  getClimatePhaseMetaFa,
  getEarthenStatusLabelFa,
} from '../data/worldContent';
import { formatTimeFa } from '../state/persistence';
import { ActiveModal, HudSnapshot, ItemId, MissionProgress } from '../types/game';

interface GameHUDProps {
  hud: HudSnapshot;
  hotbar: ItemId[];
  selectedSlot: number;
  inventory: Partial<Record<ItemId, number>>;
  missions: Record<string, MissionProgress>;
  toast: { text: string; tone: 'info' | 'warning' | 'success' } | null;
  onSelectSlot: (idx: number) => void;
  onOpenModal: (modal: ActiveModal) => void;
  onToggleCamera: () => void;
  onToggleDocumentationMode: () => void;
  onAdvanceClimatePhase: () => void;
  onInteractClick: () => void;
  onQuickEatFood: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  hotbar,
  selectedSlot,
  inventory,
  missions,
  toast,
  onSelectSlot,
  onOpenModal,
  onToggleCamera,
  onToggleDocumentationMode,
  onAdvanceClimatePhase,
  onInteractClick,
  onQuickEatFood,
}) => {
  const { clock, phaseFa } = formatTimeFa(hud.timeOfDay);
  const isNight = hud.timeOfDay < 0.24 || hud.timeOfDay > 0.78;
  const climateMeta = getClimatePhaseMetaFa(hud.climatePhase);
  const authGrade = getAuthenticityGradeFa(hud.authenticityIndex);
  const selectedItemId = hotbar[selectedSlot];
  const selectedItem = selectedItemId ? ITEMS[selectedItemId] : null;
  const selectedQty = selectedItemId ? inventory[selectedItemId] ?? 0 : 0;

  // Determine active mission for compact tracker
  const activeMission =
    MISSIONS.find((m) => !missions[m.id]?.completed) ?? MISSIONS[0];
  const activeProgress = missions[activeMission.id] ?? {
    completedStepIds: [],
    completed: false,
  };
  const nextStep = activeMission.steps.find(
    (s) => !activeProgress.completedStepIds.includes(s.id),
  );

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 md:p-4">
      {/* Top Bar Clusters (Left: Status & Mission, Right: Region & Time) */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Right in RTL: Location, Time, Coins, Heritage */}
        <div className="flex flex-col gap-2 max-w-[46vw] md:max-w-xs">
          <div className="bg-[#17120d]/90 border border-[#c49856]/35 rounded-xl px-3.5 py-2 shadow-md">
            <div className="flex items-center gap-2 text-sm font-bold text-[#f6ead6]">
              <Compass className="w-4 h-4 text-[#1fb8b0] shrink-0" />
              <span className="truncate">{hud.regionNameFa}</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-[#ccb999] mt-1 tabular-nums">
              <span className="flex items-center gap-1">
                {isNight ? (
                  <Moon className="w-3.5 h-3.5 text-[#90b0f0]" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[#f2b850]" />
                )}
                <span>روز {hud.dayNumber}</span>
                <span>·</span>
                <span>{phaseFa} {clock}</span>
              </span>
            </div>
            {hud.regionId === 'persepolis' && (
              <div
                className={`mt-1.5 pt-1 border-t border-white/10 text-[11px] font-semibold flex items-center gap-1.5 ${
                  hud.persepolisDrainageDone ? 'text-[#34d399]' : 'text-[#38bdf8]'
                }`}
              >
                <Droplets className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {hud.persepolisDrainageDone
                    ? 'آبرو سنگی صفه: فعال و پایدار'
                    : 'آبرو سنگی صفه: نیازمند لایروبی'}
                </span>
              </div>
            )}
          </div>

          <div className="bg-[#17120d]/90 border border-[#c49856]/30 rounded-xl px-3.5 py-1.5 flex items-center gap-4 text-xs tabular-nums">
            <span className="flex items-center gap-1.5 text-[#f2c464] font-semibold">
              <Coins className="w-3.5 h-3.5" />
              <span>{hud.coins} سکه</span>
            </span>
            <span className="flex items-center gap-1.5 text-[#37d1c8] font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>میراث {hud.heritageScore}</span>
            </span>
          </div>

          {/* Heritage Authenticity Index Card */}
          <div
            className={`rounded-xl px-3.5 py-2 border shadow-md text-xs ${
              authGrade.tone === 'low'
                ? 'bg-[#2e1318]/92 border-[#f43f5e]/55 text-[#ffe4e6]'
                : authGrade.tone === 'medium'
                  ? 'bg-[#281e0e]/92 border-[#f59e0b]/45 text-[#fef3c7]'
                  : 'bg-[#11221e]/92 border-[#34d399]/40 text-[#d1fae5]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 tabular-nums">
              <span className="flex items-center gap-1.5 font-bold">
                <Scale
                  className={`w-3.5 h-3.5 shrink-0 ${
                    authGrade.tone === 'low'
                      ? 'text-[#fb7185]'
                      : authGrade.tone === 'medium'
                        ? 'text-[#fbbf24]'
                        : 'text-[#34d399]'
                  }`}
                />
                <span>شاخص اصالت: {hud.authenticityIndex}٪</span>
              </span>
              <span className="text-[10px] opacity-90">{authGrade.labelFa}</span>
            </div>
            <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden mt-1.5">
              <div
                className={`h-full transition-all duration-200 ${
                  authGrade.tone === 'low'
                    ? 'bg-[#f43f5e]'
                    : authGrade.tone === 'medium'
                      ? 'bg-[#f59e0b]'
                      : 'bg-[#34d399]'
                }`}
                style={{ width: `${hud.authenticityIndex}%` }}
              />
            </div>
            {hud.activeMismatchesCount > 0 && (
              <div className="mt-1.5 flex items-center gap-1 text-[10px] text-[#fda4af] tabular-nums">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span>{hud.activeMismatchesCount} مداخله ناهمخوان نیازمند اصلاح</span>
              </div>
            )}
          </div>

          {/* Seasonal Climate & Preventive Cob Coating (Kahgel) Status */}
          <div
            className={`rounded-xl px-3.5 py-2 border shadow-md text-xs ${
              hud.climatePhase === 'erosion_storm'
                ? 'bg-[#1a222b]/92 border-[#60a5fa]/50 text-[#dbeafe]'
                : hud.climatePhase === 'pre_weather'
                  ? 'bg-[#2b1f0d]/92 border-[#f59e0b]/55 text-[#fde68a]'
                  : 'bg-[#17120d]/90 border-[#c49856]/30 text-[#e7d8be]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-bold truncate">
                {hud.climatePhase === 'erosion_storm' ? (
                  <CloudRain className="w-3.5 h-3.5 text-[#60a5fa] shrink-0" />
                ) : hud.climatePhase === 'pre_weather' ? (
                  <Wind className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[#e6c075] shrink-0" />
                )}
                <span className="truncate">{climateMeta.labelFa}</span>
              </span>
              <button
                onClick={onAdvanceClimatePhase}
                title="تغییر دستی فصل اقلیمی برای آزمایش"
                className="pointer-events-auto flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/30 hover:bg-black/50 border border-white/15 text-[10px] text-[#f3e6cf] cursor-pointer shrink-0 transition-colors"
              >
                <FastForward className="w-2.5 h-2.5" />
                <span>فصل بعد</span>
              </button>
            </div>
            <div className="w-full h-1 bg-black/35 rounded-full overflow-hidden mt-1.5">
              <div
                className={`h-full transition-all duration-150 ${
                  hud.climatePhase === 'erosion_storm'
                    ? 'bg-[#60a5fa]'
                    : hud.climatePhase === 'pre_weather'
                      ? 'bg-[#f59e0b]'
                      : 'bg-[#37d1c8]'
                }`}
                style={{ width: `${Math.round(hud.climateProgress * 100)}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] mt-1.5 tabular-nums opacity-95">
              <span className="text-[#34d399]">کاهگل‌کاری‌شده: {hud.earthenStats.protectedCount}</span>
              <span>·</span>
              <span className="text-[#fbbf24]">نیازمند کاهگل: {hud.earthenStats.needsCoatCount}</span>
              {hud.earthenStats.erodedCount > 0 && (
                <>
                  <span>·</span>
                  <span className="text-[#f87171]">فرسوده: {hud.earthenStats.erodedCount}</span>
                </>
              )}
            </div>
            {/* Gentle Settlement Upkeep Pressure Bar */}
            <div className="mt-1.5 pt-1.5 border-t border-white/10">
              <div className="flex items-center justify-between gap-2 text-[10px] tabular-nums">
                <span className="text-[#e7d8be] font-semibold">نگهداری آبادی</span>
                <span
                  className={`font-bold ${
                    hud.settlementUpkeep < 40
                      ? 'text-[#f87171]'
                      : hud.settlementUpkeep < 70
                        ? 'text-[#fbbf24]'
                        : 'text-[#34d399]'
                  }`}
                >
                  {hud.settlementUpkeep}٪
                </span>
              </div>
              <div className="w-full h-1 bg-black/35 rounded-full overflow-hidden mt-1">
                <div
                  className={`h-full transition-all duration-200 ${
                    hud.settlementUpkeep < 40
                      ? 'bg-[#ef4444]'
                      : hud.settlementUpkeep < 70
                        ? 'bg-[#f59e0b]'
                        : 'bg-[#34d399]'
                  }`}
                  style={{ width: `${hud.settlementUpkeep}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Top-Left in RTL: Health, Stamina, Satiety, Shelter & Active Mission Tracker */}
        <div className="flex flex-col items-end gap-2 max-w-[48vw] md:max-w-sm">
          <div className="bg-[#17120d]/90 border border-[#c49856]/35 rounded-xl px-3 py-2 flex flex-wrap items-center justify-end gap-x-3 gap-y-1.5 tabular-nums">
            <div className="flex items-center gap-1.5" title="سلامتی">
              <Heart className="w-3.5 h-3.5 text-[#e35d52]" />
              <div className="w-14 md:w-16 h-2 bg-[#2b2219] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#d94d42]"
                  style={{ width: `${(hud.health / hud.maxHealth) * 100}%` }}
                />
              </div>
              <span className="text-[11px] text-[#f2e4ce]">{hud.health}</span>
            </div>
            <div className="flex items-center gap-1.5" title="سیری و انرژی">
              <Utensils
                className={`w-3.5 h-3.5 ${
                  hud.satiety < 25 ? 'text-[#f87171]' : 'text-[#f2b850]'
                }`}
              />
              <div className="w-14 md:w-16 h-2 bg-[#2b2219] rounded-full overflow-hidden">
                <div
                  className={`h-full ${
                    hud.satiety < 25 ? 'bg-[#ef4444]' : 'bg-[#e09f3e]'
                  }`}
                  style={{ width: `${(hud.satiety / hud.maxSatiety) * 100}%` }}
                />
              </div>
              <span className="text-[11px] text-[#f2e4ce]">{hud.satiety}</span>
            </div>
            <div className="flex items-center gap-1.5" title="استقامت">
              <Zap className="w-3.5 h-3.5 text-[#35b9d9]" />
              <div className="w-12 md:w-14 h-2 bg-[#2b2219] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#24a9c9]"
                  style={{ width: `${(hud.stamina / hud.maxStamina) * 100}%` }}
                />
              </div>
            </div>
            {hud.isSheltered && (
              <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#12332c] border border-[#34d399]/40 text-[10px] text-[#a7f3d0]">
                <ShieldCheck className="w-3 h-3" />
                <span>سرپناه امن</span>
              </span>
            )}
            {(inventory.food ?? 0) > 0 && (hud.satiety < 92 || hud.health < 95) && (
              <button
                onClick={onQuickEatFood}
                title="مصرف سریع نان و خرما (F)"
                className="pointer-events-auto flex items-center gap-1 px-2 py-0.5 rounded bg-[#9a5f1f] hover:bg-[#b57228] text-white text-[10px] font-bold cursor-pointer transition-colors"
              >
                <Utensils className="w-2.5 h-2.5" />
                <span>[F] خوراک ({inventory.food})</span>
              </button>
            )}
          </div>

          <button
            onClick={() => onOpenModal('missions')}
            className="pointer-events-auto text-right bg-[#17120d]/90 hover:bg-[#231b13] border border-[#c49856]/35 rounded-xl px-3.5 py-2 cursor-pointer transition-colors"
          >
            <div className="flex items-center justify-between gap-3 text-xs font-bold text-[#e6c075]">
              <span>مأموریت: {activeMission.titleFa}</span>
              <span className="tabular-nums text-[#37d1c8]">
                {activeProgress.completedStepIds.length}/{activeMission.steps.length}
              </span>
            </div>
            <p className="text-[11px] text-[#dfd1ba] mt-0.5 truncate max-w-[260px]">
              {nextStep ? nextStep.textFa : 'تمام گام‌ها تکمیل شد!'}
            </p>
          </button>
        </div>
      </div>

      {/* Center Reticle + Context Interaction Prompt + Toast */}
      <div className="relative flex-1 flex flex-col items-center justify-center">
        {/* Toast notification */}
        {toast && (
          <div
            className={`absolute top-4 px-4 py-2 rounded-xl border text-xs md:text-sm font-medium shadow-lg max-w-md text-center ${
              toast.tone === 'warning'
                ? 'bg-[#3b1b18]/95 border-[#e06558] text-[#ffd7d2]'
                : toast.tone === 'success'
                  ? 'bg-[#123331]/95 border-[#29c7be] text-[#d5faf7]'
                  : 'bg-[#1c1610]/95 border-[#c49856]/60 text-[#f5e8d0]'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* Active Documentation Mode Banner */}
        {hud.documentationMode && (
          <div className="mb-3 px-3.5 py-1.5 rounded-xl bg-[#0e2e36]/95 border border-[#22d3ee]/70 text-[#cffafe] text-xs font-semibold flex items-center gap-2 shadow-md">
            <FileSearch className="w-4 h-4 text-[#22d3ee] shrink-0" />
            <span>حالت مستندنگاری علمی فعال است — روی بلوک آسیب‌دیده کلیک یا E بزنید (C برای خروج)</span>
          </div>
        )}

        {/* Crosshair reticle */}
        <div className="w-4 h-4 flex items-center justify-center">
          <div
            className={`w-1.5 h-1.5 rounded-full border ${
              hud.targetMismatchInfo
                ? 'bg-[#f43f5e] border-white'
                : hud.targetHeritageStatus === 'undocumented'
                  ? 'bg-[#f59e0b] border-white'
                  : hud.targetHeritageStatus === 'documented'
                    ? 'bg-[#22d3ee] border-white'
                    : hud.targetHeritageStatus === 'restored'
                      ? 'bg-[#34d399] border-white'
                      : hud.targetEarthenInfo?.status === 'eroded'
                        ? 'bg-[#ef4444] border-white'
                        : hud.targetEarthenInfo?.status === 'needs_coat'
                          ? 'bg-[#f59e0b] border-white'
                          : hud.targetEarthenInfo?.status === 'protected_coat'
                            ? 'bg-[#34d399] border-white'
                            : hud.targetBlockProtected
                              ? 'bg-[#e35d52] border-white'
                              : hud.targetBlockId
                                ? 'bg-[#f4c96b] border-[#1b150e]'
                                : 'bg-white/75 border-black/50'
            }`}
          />
        </div>

        {/* Targeted Mismatched Block Indicator */}
        {hud.targetMismatchInfo && !hud.targetHeritageStatus && (
          <div className="mt-2 px-3 py-1.5 rounded-xl border text-[11px] max-w-xs text-center shadow-md bg-[#36111b]/95 border-[#f43f5e]/80 text-[#ffe4e6]">
            <div className="font-bold flex items-center justify-center gap-1.5 text-[#fda4af]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>مداخله ناهمخوان — نیازمند اصلاح اصالت</span>
            </div>
            <div className="text-[10px] opacity-90 mt-0.5 truncate">
              {hud.targetMismatchInfo.titleFa} ({hud.targetMismatchInfo.eraFa})
            </div>
            <div className="text-[10px] text-[#fecdd3] mt-0.5">
              مصالح جای‌گذاری‌شده:{' '}
              {ITEMS[hud.targetMismatchInfo.usedItemId]?.nameFa ?? hud.targetMismatchInfo.usedItemId}
            </div>
            <div className="text-[10px] text-[#86efac] mt-0.5">
              اصلاح با:{' '}
              {hud.targetMismatchInfo.expectedMaterials
                .slice(0, 3)
                .map((id) => ITEMS[id]?.nameFa ?? id)
                .join(' یا ')}
            </div>
          </div>
        )}

        {/* Targeted Heritage Block Status Indicator */}
        {hud.targetHeritageStatus && hud.targetHeritageInfo && (
          <div
            className={`mt-2 px-3 py-1.5 rounded-xl border text-[11px] max-w-xs text-center shadow-md ${
              hud.targetHeritageStatus === 'undocumented'
                ? 'bg-[#2e1e08]/95 border-[#f59e0b]/75 text-[#fde68a]'
                : hud.targetHeritageStatus === 'documented'
                  ? 'bg-[#0b2a33]/95 border-[#22d3ee]/75 text-[#cffafe]'
                  : 'bg-[#0c2920]/95 border-[#34d399]/75 text-[#d1fae5]'
            }`}
          >
            <div className="font-bold flex items-center justify-center gap-1.5">
              <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                {hud.targetHeritageStatus === 'undocumented'
                  ? 'نیازمند مستندنگاری'
                  : hud.targetHeritageStatus === 'documented'
                    ? 'مستندسازی‌شده — آماده مرمت'
                    : 'مرمت‌شده و پایش‌شده'}
              </span>
            </div>
            <div className="text-[10px] opacity-90 mt-0.5 truncate">
              {hud.targetHeritageInfo.titleFa}
            </div>
            {hud.targetHeritageStatus === 'documented' && (
              <div className="text-[10px] text-[#67e8f9] mt-0.5">
                مصالح سازگار:{' '}
                {hud.targetHeritageInfo.recommendedMaterials
                  .map((id) => ITEMS[id]?.nameFa ?? id)
                  .join(' یا ')}
              </div>
            )}
          </div>
        )}

        {/* Targeted Vulnerable Earthen (Mudbrick / Kahgel) Block Status + Cultural Bridge */}
        {hud.targetEarthenInfo && !hud.targetHeritageStatus && (
          <div
            className={`mt-2 px-3 py-1.5 rounded-xl border text-[11px] max-w-xs text-center shadow-md ${
              hud.targetEarthenInfo.status === 'eroded'
                ? 'bg-[#361614]/95 border-[#ef4444]/75 text-[#fecaca]'
                : hud.targetEarthenInfo.status === 'needs_coat'
                  ? 'bg-[#2e2009]/95 border-[#f59e0b]/75 text-[#fde68a]'
                  : 'bg-[#0c2920]/95 border-[#34d399]/75 text-[#d1fae5]'
            }`}
          >
            <div className="font-bold flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{getEarthenStatusLabelFa(hud.targetEarthenInfo.status)}</span>
            </div>
            <div className="text-[10px] opacity-90 mt-0.5">
              {hud.targetEarthenInfo.status === 'protected_coat'
                ? `دوام حفاظتی اندود: ${hud.targetEarthenInfo.coatDurability} فصل اقلیمی`
                : hud.targetEarthenInfo.status === 'eroded'
                  ? 'فرسودگی ناشی از بی‌توجهی — نیازمند ۲× کاهگل یا ۱× بسته مرمت (E یا راست‌کلیک)'
                  : 'پیشگیری پیش از بارش — اعمال ۱× اندود کاهگل (E یا راست‌کلیک)'}
            </div>
            <p className="text-[10px] leading-4 text-[#e7dcc7]/90 mt-1 border-t border-white/10 pt-1">
              {KAHGEL_CULTURAL_BRIDGE_FA}
            </p>
          </div>
        )}

        {/* Protected Heritage indicator when aiming at standard monument */}
        {hud.targetBlockProtected && !hud.targetHeritageStatus && !hud.targetEarthenInfo && (
          <div className="mt-2 px-2.5 py-1 rounded-lg bg-[#381917]/90 border border-[#e35d52]/60 text-[11px] text-[#ffd6d1] flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>اثر تاریخی حفاظت‌شده</span>
          </div>
        )}

        {/* Nearest Interaction Prompt [E] */}
        {hud.nearestInteraction && (
          <button
            onClick={onInteractClick}
            className="pointer-events-auto mt-3 flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#162726]/95 hover:bg-[#1c3634] border border-[#25c4bc] text-[#ebfbfa] shadow-lg cursor-pointer transition-colors"
          >
            <span className="px-2 py-0.5 rounded bg-[#1fb8b0] text-[#0c1a19] font-bold text-xs">
              E
            </span>
            <div className="text-right">
              <div className="text-xs font-bold">{hud.nearestInteraction.titleFa}</div>
              <div className="text-[10px] text-[#9ee8e4]">{hud.nearestInteraction.subtitleFa}</div>
            </div>
          </button>
        )}
      </div>

      {/* Bottom Dock: Zone Profile + Selected Block Label + 9-Slot Hotbar + Quick Action Menus */}
      <div className="flex flex-col items-center gap-2">
        {hud.targetZoneProfile && (
          <div className="px-3 py-1 rounded-lg bg-[#161c22]/90 border border-[#37d1c8]/30 text-[10px] text-[#bfe9e6] max-w-md truncate">
            <span className="text-[#37d1c8] font-bold">پروفایل اصالت ({hud.targetZoneProfile.eraFa}): </span>
            <span>
              {hud.targetZoneProfile.authenticMaterials
                .slice(0, 4)
                .map((id) => ITEMS[id]?.nameFa ?? id)
                .join(' · ')}
            </span>
          </div>
        )}

        {selectedItem && (
          <div className="px-3 py-1 rounded-lg bg-[#17120d]/90 border border-[#c49856]/30 text-xs text-[#f2e4ce] tabular-nums">
            <span>{selectedItem.nameFa}</span>
            <span className="mx-1.5 text-[#8f7b5d]">·</span>
            <span className={selectedQty > 0 ? 'text-[#37d1c8]' : 'text-[#e35d52]'}>
              موجودی: {selectedQty}
            </span>
          </div>
        )}

        {/* Hotbar */}
        <div className="pointer-events-auto flex items-center gap-1.5 p-1.5 rounded-xl bg-[#17120d]/95 border border-[#c49856]/40 shadow-xl">
          {hotbar.map((itemId, idx) => {
            const def = ITEMS[itemId];
            const qty = inventory[itemId] ?? 0;
            const active = idx === selectedSlot;
            return (
              <button
                key={`${itemId}_${idx}`}
                onClick={() => onSelectSlot(idx)}
                title={def?.nameFa}
                className={`relative w-10 h-10 md:w-11 md:h-11 rounded-lg flex flex-col items-center justify-center cursor-pointer transition-transform ${
                  active
                    ? 'bg-[#2e2419] border-2 border-[#25c4bc] -translate-y-0.5'
                    : 'bg-[#221a12] border border-[#c49856]/20 hover:border-[#c49856]/55'
                }`}
              >
                <span className="absolute top-0.5 right-1 text-[9px] text-[#a99473] tabular-nums">
                  {idx + 1}
                </span>
                <span
                  className="w-5 h-5 rounded-sm border border-black/35 shadow-inner"
                  style={{
                    backgroundColor: def?.colorHex ?? '#888',
                    opacity: qty > 0 ? 1 : 0.3,
                  }}
                />
                <span className="text-[10px] font-bold text-[#f4ead8] leading-none mt-0.5 tabular-nums">
                  {qty}
                </span>
              </button>
            );
          })}
        </div>

        {/* Compact Menu Dock */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 bg-[#17120d]/92 border border-[#c49856]/30 rounded-xl px-2.5 py-1.5">
          <HudDockBtn
            icon={<FileSearch className="w-3.5 h-3.5" />}
            label="مستندنگاری (C)"
            active={hud.documentationMode}
            onClick={onToggleDocumentationMode}
          />
          <HudDockBtn icon={<Backpack className="w-3.5 h-3.5" />} label="موجودی (I)" onClick={() => onOpenModal('inventory')} />
          <HudDockBtn icon={<Hammer className="w-3.5 h-3.5" />} label="ساخت‌وساز (B)" onClick={() => onOpenModal('settlement')} />
          <HudDockBtn icon={<MapIcon className="w-3.5 h-3.5" />} label="نقشه جهان (M)" onClick={() => onOpenModal('map')} />
          <HudDockBtn icon={<ScrollText className="w-3.5 h-3.5" />} label="مأموریت‌ها (Q)" onClick={() => onOpenModal('missions')} />
          <HudDockBtn icon={<BookOpen className="w-3.5 h-3.5" />} label="دانشنامه (K)" onClick={() => onOpenModal('encyclopedia')} />
          <HudDockBtn
            icon={<Eye className="w-3.5 h-3.5" />}
            label={hud.cameraMode === 'third' ? 'نمای اول‌شخص (V)' : 'نمای سوم‌شخص (V)'}
            onClick={onToggleCamera}
          />
          <HudDockBtn icon={<Pause className="w-3.5 h-3.5" />} label="توقف (Esc)" onClick={() => onOpenModal('pause')} />
        </div>
      </div>
    </div>
  );
};

const HudDockBtn: React.FC<{
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
}> = ({ icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
      active
        ? 'bg-[#0e3942] border border-[#22d3ee] text-[#cffafe]'
        : 'text-[#e9dcc4] hover:text-white hover:bg-[#2a2016]'
    }`}
  >
    <span className={active ? 'text-[#22d3ee]' : 'text-[#1fb8b0]'}>{icon}</span>
    <span>{label}</span>
  </button>
);
