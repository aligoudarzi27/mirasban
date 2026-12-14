import {
  AlertTriangle,
  Archive,
  BookOpen,
  Check,
  Coins,
  Flame,
  Hammer,
  ShieldCheck,
  Sparkles,
  Utensils,
  Wrench,
  X,
} from 'lucide-react';
import React from 'react';
import { ITEMS } from '../data/itemsAndRecipes';
import { SETTLEMENT_BUILDINGS, getAuthenticityGradeFa } from '../data/worldContent';
import {
  ActiveStationId,
  ItemId,
  SettlementBuildingId,
  SettlementBuildingState,
} from '../types/game';

interface StationOverlayProps {
  stationId: ActiveStationId | null;
  inventory: Partial<Record<ItemId, number>>;
  coins: number;
  dayNumber: number;
  lastRationClaimDay: number;
  settlementUpkeep: number;
  satiety: number;
  health: number;
  authenticityIndex: number;
  activeMismatchesCount: number;
  settlementBuildings: Record<SettlementBuildingId, SettlementBuildingState>;
  onClose: () => void;
  onClaimDailyRation: () => void;
  onConsumeFood: () => void;
  onPerformUpkeep: (method: 'wood' | 'mud_brick' | 'tools' | 'kahgel' | 'coins') => void;
  onQuickCraft: (
    ingredients: Array<{ itemId: ItemId; qty: number }>,
    outputId: ItemId,
    outputQty: number,
    labelFa: string,
  ) => void;
  onOpenSettlementModal: () => void;
  onOpenJournal: () => void;
}

const STATION_META: Record<
  ActiveStationId,
  { titleFa: string; subtitleFa: string }
> = {
  storage: {
    titleFa: 'ایستگاه انبار و توشه آبادی',
    subtitleFa: 'دریافت جیره روزانه، تغذیه کاوشگر و تأمین مصالح نگهداری آبادی',
  },
  workshop: {
    titleFa: 'کوره و میز کار استادکار',
    subtitleFa: 'پخت سریع آجر سنتی، آماده‌سازی کاهگل و سرویس تجهیزات آبادی',
  },
  restoration_workshop: {
    titleFa: 'ایستگاه پایش و نگهداری آثار',
    subtitleFa: 'عایق‌کاری پیشگیرانه آبادی، ساخت بسته مرمت و پایش شاخص اصالت',
  },
};

export const StationOverlay: React.FC<StationOverlayProps> = ({
  stationId,
  inventory,
  coins,
  dayNumber,
  lastRationClaimDay,
  settlementUpkeep,
  satiety,
  health,
  authenticityIndex,
  activeMismatchesCount,
  settlementBuildings,
  onClose,
  onClaimDailyRation,
  onConsumeFood,
  onPerformUpkeep,
  onQuickCraft,
  onOpenSettlementModal,
  onOpenJournal,
}) => {
  if (!stationId) return null;

  const meta = STATION_META[stationId];
  const buildingDef = SETTLEMENT_BUILDINGS.find((b) => b.id === stationId);
  const buildingState = settlementBuildings[stationId] ?? { id: stationId, level: 0 };
  const rationAvailable = lastRationClaimDay < dayNumber;
  const rationFoodQty = buildingState.level >= 1 ? 3 : 2;
  const rationWaterQty = buildingState.level >= 1 ? 3 : 2;
  const brickYield = buildingState.level >= 1 ? 4 : 3;
  const authGrade = getAuthenticityGradeFa(authenticityIndex);

  const canAfford = (reqs: Array<{ itemId: ItemId; qty: number }>) =>
    reqs.every((r) => (inventory[r.itemId] ?? 0) >= r.qty);

  const upkeepTone =
    settlementUpkeep < 40
      ? 'text-[#fca5a5] bg-[#361614] border-[#ef4444]/50'
      : settlementUpkeep < 70
        ? 'text-[#fde68a] bg-[#2e2009] border-[#f59e0b]/45'
        : 'text-[#a7f3d0] bg-[#102923] border-[#34d399]/40';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 md:p-6 bg-black/65">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[#18120d] border border-[#c49856]/50 shadow-2xl overflow-hidden text-[#f5ebda]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 bg-[#221a12] border-b border-[#c49856]/25">
          <div className="flex items-start gap-3">
            <span className="p-2 rounded-xl bg-[#123331] border border-[#25c4bc]/45 text-[#37d1c8] shrink-0">
              {stationId === 'storage' && <Archive className="w-5 h-5" />}
              {stationId === 'workshop' && <Flame className="w-5 h-5" />}
              {stationId === 'restoration_workshop' && <Wrench className="w-5 h-5" />}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-[#f8ead2]">{meta.titleFa}</h2>
                <span className="px-2 py-0.5 rounded-md bg-[#2b2117] border border-[#c49856]/30 text-[11px] font-semibold text-[#e6c075] tabular-nums">
                  {buildingState.level === 0
                    ? 'ایستگاه صحرایی (سطح ۰)'
                    : `${buildingDef?.nameFa ?? ''} · سطح ${buildingState.level}/3`}
                </span>
              </div>
              <p className="text-xs text-[#cbb899] mt-1">{meta.subtitleFa}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#2e2318] hover:bg-[#3d2e20] text-[#e6d5b8] cursor-pointer shrink-0"
            aria-label="بستن ایستگاه"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto heritage-scroll p-4 md:p-5 space-y-4">
          {/* Settlement Upkeep Bar */}
          <div className={`p-3.5 rounded-xl border ${upkeepTone}`}>
            <div className="flex items-center justify-between gap-2 text-xs font-bold tabular-nums">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>وضعیت نگهداری و پایداری آبادی: {Math.round(settlementUpkeep)}٪</span>
              </span>
              <span className="text-[11px] opacity-90">
                {settlementUpkeep >= 75
                  ? 'پایدار و آراسته'
                  : settlementUpkeep >= 45
                    ? 'نیازمند سرکشی دوره‌ای'
                    : 'فرسایش ملایم — توصیه به سرویس'}
              </span>
            </div>
            <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden mt-2">
              <div
                className={`h-full transition-all duration-200 ${
                  settlementUpkeep < 40
                    ? 'bg-[#ef4444]'
                    : settlementUpkeep < 70
                      ? 'bg-[#f59e0b]'
                      : 'bg-[#34d399]'
                }`}
                style={{ width: `${Math.round(settlementUpkeep)}%` }}
              />
            </div>
          </div>

          {/* 1. STORAGE STATION */}
          {stationId === 'storage' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Daily Rations */}
              <div className="p-3.5 rounded-xl bg-[#211912] border border-[#c49856]/30 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-sm text-[#f7ead3]">جیره روزانه آبادی</h3>
                    <span className="text-[11px] text-[#37d1c8] tabular-nums">روز {dayNumber}</span>
                  </div>
                  <p className="text-xs text-[#cbb899] mt-1 leading-5">
                    دریافت سهمیه روزانه ({rationFoodQty}× نان و خرما + {rationWaterQty}× آب قنات). ارتقای انبار سهمیه را افزایش می‌دهد.
                  </p>
                </div>
                <button
                  onClick={onClaimDailyRation}
                  disabled={!rationAvailable}
                  className={`w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
                    rationAvailable
                      ? 'bg-[#149490] hover:bg-[#19aba6] text-white cursor-pointer'
                      : 'bg-[#2c231a] text-[#8f7e64] cursor-not-allowed'
                  }`}
                >
                  {rationAvailable ? (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>دریافت جیره امروز</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>جیره امروز دریافت شد</span>
                    </>
                  )}
                </button>
              </div>

              {/* Quick Eat */}
              <div className="p-3.5 rounded-xl bg-[#211912] border border-[#c49856]/30 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-sm text-[#f7ead3]">تغذیه و بازیابی توان</h3>
                    <span className="text-[11px] text-[#f2c464] tabular-nums">
                      موجودی خوراک: {inventory.food ?? 0}
                    </span>
                  </div>
                  <p className="text-xs text-[#cbb899] mt-1 leading-5 tabular-nums">
                    سیری فعلی: {Math.round(satiety)}٪ · سلامتی: {Math.round(health)}٪ (با سیری بالا سلامتی خودکار بازیابی می‌شود).
                  </p>
                </div>
                <button
                  onClick={onConsumeFood}
                  disabled={(inventory.food ?? 0) < 1}
                  className={`w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
                    (inventory.food ?? 0) >= 1
                      ? 'bg-[#b3742b] hover:bg-[#c98434] text-white cursor-pointer'
                      : 'bg-[#2c231a] text-[#8f7e64] cursor-not-allowed'
                  }`}
                >
                  <Utensils className="w-3.5 h-3.5" />
                  <span>خوردن نان و خرما (+۴۰ سیری، +۳۰ سلامتی)</span>
                </button>
              </div>

              {/* Quick Mudbrick Pack */}
              <div className="p-3.5 rounded-xl bg-[#211912] border border-[#c49856]/30 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-sm text-[#f7ead3]">قالب‌گیری سریع خشت</h3>
                    <span className="text-[11px] text-[#37d1c8]">خروجی: ×۲ خشت و گل</span>
                  </div>
                  <p className="text-xs text-[#cbb899] mt-1 tabular-nums">
                    نیاز: خاک رس ({inventory.clay ?? 0}/۲) · آب قنات ({inventory.water ?? 0}/۱)
                  </p>
                </div>
                <button
                  onClick={() =>
                    onQuickCraft(
                      [
                        { itemId: 'clay', qty: 2 },
                        { itemId: 'water', qty: 1 },
                      ],
                      'mud_brick',
                      2,
                      'قالب‌گیری خشت و گل در انبار',
                    )
                  }
                  disabled={!canAfford([{ itemId: 'clay', qty: 2 }, { itemId: 'water', qty: 1 }])}
                  className={`w-full py-2 rounded-lg text-xs font-bold ${
                    canAfford([{ itemId: 'clay', qty: 2 }, { itemId: 'water', qty: 1 }])
                      ? 'bg-[#149490] hover:bg-[#19aba6] text-white cursor-pointer'
                      : 'bg-[#2c231a] text-[#8f7e64] cursor-not-allowed'
                  }`}
                >
                  تولید ۲× خشت و گل
                </button>
              </div>

              {/* Upkeep via Storage */}
              <div className="p-3.5 rounded-xl bg-[#211912] border border-[#c49856]/30 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="font-bold text-sm text-[#f7ead3]">نگهداری و ترمیم معابر آبادی</h3>
                  <p className="text-xs text-[#cbb899] mt-1">
                    افزایش +۴۰٪ پایداری آبادی و +۶ امتیاز میراث با تحویل مصالح انبار.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => onPerformUpkeep('wood')}
                    disabled={(inventory.wood ?? 0) < 2 || settlementUpkeep >= 99}
                    className={`flex-1 py-2 px-2 rounded-lg text-[11px] font-bold tabular-nums ${
                      (inventory.wood ?? 0) >= 2 && settlementUpkeep < 99
                        ? 'bg-[#149490] hover:bg-[#19aba6] text-white cursor-pointer'
                        : 'bg-[#2c231a] text-[#8f7e64] cursor-not-allowed'
                    }`}
                  >
                    ۲× چوب ({inventory.wood ?? 0})
                  </button>
                  <button
                    onClick={() => onPerformUpkeep('mud_brick')}
                    disabled={(inventory.mud_brick ?? 0) < 2 || settlementUpkeep >= 99}
                    className={`flex-1 py-2 px-2 rounded-lg text-[11px] font-bold tabular-nums ${
                      (inventory.mud_brick ?? 0) >= 2 && settlementUpkeep < 99
                        ? 'bg-[#149490] hover:bg-[#19aba6] text-white cursor-pointer'
                        : 'bg-[#2c231a] text-[#8f7e64] cursor-not-allowed'
                    }`}
                  >
                    ۲× خشت ({inventory.mud_brick ?? 0})
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 2. WORKSHOP KILN & BENCH */}
          {stationId === 'workshop' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Kiln Firing */}
              <div className="p-3.5 rounded-xl bg-[#211912] border border-[#c49856]/30 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-sm text-[#f7ead3]">پخت آجر سنتی در کوره</h3>
                    <span className="text-[11px] text-[#37d1c8] tabular-nums">
                      خروجی: ×{brickYield}
                    </span>
                  </div>
                  <p className="text-xs text-[#cbb899] mt-1 tabular-nums">
                    پخت مستقیم بدون نیاز به پیش‌ساخت: خاک رس ({inventory.clay ?? 0}/۲) · چوب ({inventory.wood ?? 0}/۱)
                  </p>
                </div>
                <button
                  onClick={() =>
                    onQuickCraft(
                      [
                        { itemId: 'clay', qty: 2 },
                        { itemId: 'wood', qty: 1 },
                      ],
                      'traditional_brick',
                      brickYield,
                      'پخت آجر در کوره آبادی',
                    )
                  }
                  disabled={!canAfford([{ itemId: 'clay', qty: 2 }, { itemId: 'wood', qty: 1 }])}
                  className={`w-full py-2 rounded-lg text-xs font-bold ${
                    canAfford([{ itemId: 'clay', qty: 2 }, { itemId: 'wood', qty: 1 }])
                      ? 'bg-[#149490] hover:bg-[#19aba6] text-white cursor-pointer'
                      : 'bg-[#2c231a] text-[#8f7e64] cursor-not-allowed'
                  }`}
                >
                  پخت {brickYield}× آجر سنتی
                </button>
              </div>

              {/* Direct Kahgel Mix */}
              <div className="p-3.5 rounded-xl bg-[#211912] border border-[#c49856]/30 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-sm text-[#f7ead3]">آمیختن اندود کاهگل</h3>
                    <span className="text-[11px] text-[#37d1c8]">خروجی: ×۴</span>
                  </div>
                  <p className="text-xs text-[#cbb899] mt-1 tabular-nums">
                    خاک رس ({inventory.clay ?? 0}/۱) · آب ({inventory.water ?? 0}/۱) · ماسه ({inventory.sand ?? 0}/۱)
                  </p>
                </div>
                <button
                  onClick={() =>
                    onQuickCraft(
                      [
                        { itemId: 'clay', qty: 1 },
                        { itemId: 'water', qty: 1 },
                        { itemId: 'sand', qty: 1 },
                      ],
                      'kahgel',
                      4,
                      'تهیه کاهگل در میز کار استادکار',
                    )
                  }
                  disabled={
                    !canAfford([
                      { itemId: 'clay', qty: 1 },
                      { itemId: 'water', qty: 1 },
                      { itemId: 'sand', qty: 1 },
                    ])
                  }
                  className={`w-full py-2 rounded-lg text-xs font-bold ${
                    canAfford([
                      { itemId: 'clay', qty: 1 },
                      { itemId: 'water', qty: 1 },
                      { itemId: 'sand', qty: 1 },
                    ])
                      ? 'bg-[#149490] hover:bg-[#19aba6] text-white cursor-pointer'
                      : 'bg-[#2c231a] text-[#8f7e64] cursor-not-allowed'
                  }`}
                >
                  تولید ۴× اندود کاهگل حفاظتی
                </button>
              </div>

              {/* Workshop Tool/Wall Upkeep */}
              <div className="md:col-span-2 p-3.5 rounded-xl bg-[#211912] border border-[#c49856]/30 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-sm text-[#f7ead3]">سرویس کارگاهی سازه‌ها و دیوارهای آبادی</h3>
                  <p className="text-xs text-[#cbb899] mt-0.5 tabular-nums">
                    نیاز: سنگ خام ({inventory.raw_stone ?? 0}/۱) + چوب سرو ({inventory.wood ?? 0}/۱) → +۴۵٪ پایداری آبادی و +۶ امتیاز میراث
                  </p>
                </div>
                <button
                  onClick={() => onPerformUpkeep('tools')}
                  disabled={
                    !canAfford([{ itemId: 'raw_stone', qty: 1 }, { itemId: 'wood', qty: 1 }]) ||
                    settlementUpkeep >= 99
                  }
                  className={`px-4 py-2 rounded-lg text-xs font-bold shrink-0 ${
                    canAfford([{ itemId: 'raw_stone', qty: 1 }, { itemId: 'wood', qty: 1 }]) &&
                    settlementUpkeep < 99
                      ? 'bg-[#149490] hover:bg-[#19aba6] text-white cursor-pointer'
                      : 'bg-[#2c231a] text-[#8f7e64] cursor-not-allowed'
                  }`}
                >
                  انجام سرویس کارگاهی
                </button>
              </div>
            </div>
          )}

          {/* 3. CONSERVATION & UPKEEP HUB */}
          {stationId === 'restoration_workshop' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Preventive Upkeep */}
              <div className="p-3.5 rounded-xl bg-[#211912] border border-[#c49856]/30 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="font-bold text-sm text-[#f7ead3]">عایق‌کاری و پایداری کل آبادی</h3>
                  <p className="text-xs text-[#cbb899] mt-1 leading-5">
                    نگهداری پیشگیرانه با مصرف ۱× اندود کاهگل (+۵۰٪ پایداری) یا بودجه حفاظتی ۱۵ سکه (+۴۰٪ پایداری).
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => onPerformUpkeep('kahgel')}
                    disabled={(inventory.kahgel ?? 0) < 1 || settlementUpkeep >= 99}
                    className={`flex-1 py-2 px-2 rounded-lg text-[11px] font-bold tabular-nums ${
                      (inventory.kahgel ?? 0) >= 1 && settlementUpkeep < 99
                        ? 'bg-[#149490] hover:bg-[#19aba6] text-white cursor-pointer'
                        : 'bg-[#2c231a] text-[#8f7e64] cursor-not-allowed'
                    }`}
                  >
                    ۱× کاهگل ({inventory.kahgel ?? 0})
                  </button>
                  <button
                    onClick={() => onPerformUpkeep('coins')}
                    disabled={coins < 15 || settlementUpkeep >= 99}
                    className={`flex-1 py-2 px-2 rounded-lg text-[11px] font-bold tabular-nums flex items-center justify-center gap-1 ${
                      coins >= 15 && settlementUpkeep < 99
                        ? 'bg-[#b3742b] hover:bg-[#c98434] text-white cursor-pointer'
                        : 'bg-[#2c231a] text-[#8f7e64] cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-3 h-3" />
                    <span>۱۵ سکه</span>
                  </button>
                </div>
              </div>

              {/* Restoration Kit Bench */}
              <div className="p-3.5 rounded-xl bg-[#211912] border border-[#c49856]/30 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-sm text-[#f7ead3]">ساخت بسته مرمت میراث</h3>
                    <span className="text-[11px] text-[#37d1c8]">خروجی: ×۱</span>
                  </div>
                  <p className="text-xs text-[#cbb899] mt-1 tabular-nums">
                    گل آماده ({inventory.prepared_clay ?? 0}/۲) · فلز و مس ({inventory.metal_ore ?? 0}/۱)
                  </p>
                </div>
                <button
                  onClick={() =>
                    onQuickCraft(
                      [
                        { itemId: 'prepared_clay', qty: 2 },
                        { itemId: 'metal_ore', qty: 1 },
                      ],
                      'restoration_kit',
                      1,
                      'تهیه بسته مرمت در کارگاه پایش',
                    )
                  }
                  disabled={
                    !canAfford([
                      { itemId: 'prepared_clay', qty: 2 },
                      { itemId: 'metal_ore', qty: 1 },
                    ])
                  }
                  className={`w-full py-2 rounded-lg text-xs font-bold ${
                    canAfford([
                      { itemId: 'prepared_clay', qty: 2 },
                      { itemId: 'metal_ore', qty: 1 },
                    ])
                      ? 'bg-[#149490] hover:bg-[#19aba6] text-white cursor-pointer'
                      : 'bg-[#2c231a] text-[#8f7e64] cursor-not-allowed'
                  }`}
                >
                  ساخت ۱× {ITEMS.restoration_kit.nameFa}
                </button>
              </div>

              {/* Authenticity Journal Quick Summary */}
              <div className="md:col-span-2 p-3.5 rounded-xl bg-[#11221e] border border-[#25c4bc]/35 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs">
                  <div className="font-bold text-[#a7f3d0] tabular-nums">
                    شاخص اصالت میراث: {authenticityIndex}٪ ({authGrade.labelFa})
                  </div>
                  <div className="text-[#9ed4c9] mt-0.5 flex items-center gap-1.5 tabular-nums">
                    {activeMismatchesCount > 0 ? (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5 text-[#fda4af]" />
                        <span>{activeMismatchesCount} مداخله ناهمخوان در مناطق ثبت‌شده نیازمند اصلاح است.</span>
                      </>
                    ) : (
                      <span>همه مداخلات ثبت‌شده با پروفایل مصالح دوره خود همخوان هستند.</span>
                    )}
                  </div>
                </div>
                <button
                  onClick={onOpenJournal}
                  className="px-3.5 py-2 rounded-lg bg-[#149490] hover:bg-[#19aba6] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>گشودن دفترچه مستندات و اصالت</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer synchronized with Settlement Modal */}
        <div className="px-5 py-3 bg-[#221a12] border-t border-[#c49856]/25 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-[#cbb899]">
            همگام با منوی مدیریت آبادی — ارتقا یا تغییر کاربری از همین‌جا در دسترس است
          </span>
          <button
            onClick={onOpenSettlementModal}
            className="px-3.5 py-2 rounded-lg bg-[#2e2318] hover:bg-[#3d2e20] border border-[#c49856]/40 text-[#f3dfb8] font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Hammer className="w-3.5 h-3.5 text-[#1fb8b0]" />
            <span>مدیریت و ارتقای بناها (B)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
