import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Droplets,
  Hammer,
  Shovel,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import React from 'react';
import { ITEMS } from '../data/itemsAndRecipes';
import { PERSEPOLIS_DRAINAGE_CONFIG } from '../data/worldContent';
import { ItemId, PersepolisDrainageState } from '../types/game';

interface EngineeringOverlayProps {
  open: boolean;
  drainage: PersepolisDrainageState;
  inventory: Partial<Record<ItemId, number>>;
  onClose: () => void;
  onClearSiltNode: (key: string) => void;
  onInstallStoneLining: (itemId: ItemId) => void;
  onToggleSluiceGate: () => void;
  onOpenEncyclopedia: () => void;
}

const VALID_STONE_ITEMS: ItemId[] = [
  'achaemenid_stone',
  'sandstone',
  'marble',
  'raw_stone',
];

export const EngineeringOverlay: React.FC<EngineeringOverlayProps> = ({
  open,
  drainage,
  inventory,
  onClose,
  onClearSiltNode,
  onInstallStoneLining,
  onToggleSluiceGate,
  onOpenEncyclopedia,
}) => {
  if (!open) return null;

  const silt1 = PERSEPOLIS_DRAINAGE_CONFIG.siltNodes[0];
  const silt2 = PERSEPOLIS_DRAINAGE_CONFIG.siltNodes[1];
  const silt1Cleared = drainage.clearedSiltKeys.includes(silt1.key);
  const silt2Cleared = drainage.clearedSiltKeys.includes(silt2.key);
  const liningValid = drainage.liningPlaced && drainage.liningMaterialValid;
  const liningInvalid = drainage.liningPlaced && !drainage.liningMaterialValid;
  const canFlowThrough = silt1Cleared && silt2Cleared && liningValid && drainage.sluiceGateOpen;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70">
      <div className="w-full max-w-2xl rounded-2xl bg-[#18130e] border border-[#25c4bc]/55 shadow-2xl text-[#f5ebda] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#201911] border-b border-[#c49856]/30">
          <div className="flex items-center gap-2.5">
            <Droplets className="w-5 h-5 text-[#38bdf8] shrink-0" />
            <div>
              <h2 className="text-base font-bold text-[#f7ead3]">
                {PERSEPOLIS_DRAINAGE_CONFIG.titleFa}
              </h2>
              <p className="text-[11px] text-[#baa689]">
                مقطع مهندسی هخامنشی · لایروبی، آب‌بندی سنگی و تنظیم دریچه تخلیه
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#2b2117] hover:bg-[#3a2c1e] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto heritage-scroll">
          {/* Live Cause & Effect Banner */}
          <div
            className={`p-3.5 rounded-xl border text-xs leading-6 ${
              drainage.completed
                ? 'bg-[#0f2c26] border-[#34d399]/60 text-[#d1fae5]'
                : liningInvalid
                  ? 'bg-[#36131c] border-[#f43f5e]/65 text-[#ffe4e6]'
                  : 'bg-[#2a1f0f] border-[#f59e0b]/50 text-[#fde68a]'
            }`}
          >
            {drainage.completed ? (
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#34d399] shrink-0 mt-1" />
                <span>
                  رواناب دامنه کوه رحمت از آبروی سنگی عبور کرد و از ناودان لبه صفه به بیرون هدایت شد؛ آبگیرهای کنار پی کاخ آپادانا نیز خشک شدند.
                </span>
              </div>
            ) : liningInvalid ? (
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#fb7185] shrink-0 mt-1" />
                <span>
                  کف‌فرش فعلی ({ITEMS[drainage.liningBlockId as ItemId]?.nameFa ?? drainage.liningBlockId}) نفوذپذیر و نامناسب برای بستر آبرو است؛ برای جلوگیری از نشت به پی صفه، آن را با سنگ متراکم جایگزین کنید.
                </span>
              </div>
            ) : (
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#fbbf24] shrink-0 mt-1" />
                <span>
                  انسداد آبرو باعث پس‌زدن آب و جمع‌شدن نم‌زدگی کنار پلکان و کاخ آپادانا شده است. رسوب‌ها را لایروبی و بستر شکسته را با سنگ آب‌بندی کنید، سپس دریچه را بگشایید.
                </span>
              </div>
            )}
          </div>

          {/* 5-Node Visual Hydraulic Cross-Section Schematic */}
          <div className="p-4 rounded-xl bg-[#211a13] border border-[#c49856]/30 space-y-3">
            <div className="flex items-center justify-between text-xs text-[#cbb899]">
              <span className="font-bold text-[#e5be73]">نمای مقطعی جریان آبرو</span>
              <span>امکان لایروبی و سنگ‌چینی مستقیم در محیط سه‌بعدی نیز فعال است</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-stretch">
              {/* Node 1: Upstream Runoff */}
              <div className="p-2.5 rounded-xl bg-[#132934] border border-[#38bdf8]/50 flex flex-col justify-between text-center">
                <span className="text-[11px] font-bold text-[#7dd3fc]">۱. بالادست صفه</span>
                <div className="my-2 h-2 rounded bg-[#38bdf8]" />
                <span className="text-[10px] text-[#bae6fd]">ورودی رواناب فعال</span>
              </div>

              {/* Node 2: Silt Trap 1 */}
              <div
                className={`p-2.5 rounded-xl border flex flex-col justify-between text-center ${
                  silt1Cleared
                    ? 'bg-[#122a2a] border-[#25c4bc]/55'
                    : 'bg-[#2c1f14] border-[#f59e0b]/55'
                }`}
              >
                <span className="text-[11px] font-bold text-[#f6ead6]">۲. رسوب‌گیر بالا</span>
                <div
                  className={`my-2 h-2 rounded ${
                    silt1Cleared ? 'bg-[#38bdf8]' : 'bg-[#8c6642]'
                  }`}
                />
                {silt1Cleared ? (
                  <span className="text-[10px] text-[#6ee7b7]">لایروبی‌شده</span>
                ) : (
                  <button
                    onClick={() => onClearSiltNode(silt1.key)}
                    className="flex items-center justify-center gap-1 px-2 py-1 rounded bg-[#b46924] hover:bg-[#cc782b] text-white text-[10px] font-bold cursor-pointer"
                  >
                    <Shovel className="w-3 h-3" />
                    <span>لایروبی</span>
                  </button>
                )}
              </div>

              {/* Node 3: Stone Lining Breach (51, 7, -26) */}
              <div
                className={`p-2.5 rounded-xl border flex flex-col justify-between text-center ${
                  liningValid
                    ? 'bg-[#122a2a] border-[#34d399]/60'
                    : liningInvalid
                      ? 'bg-[#34141d] border-[#f43f5e]/65'
                      : 'bg-[#2b1a14] border-[#fb923c]/60'
                }`}
              >
                <span className="text-[11px] font-bold text-[#f6ead6]">۳. بستر سنگی</span>
                <div
                  className={`my-2 h-2 rounded ${
                    liningValid
                      ? 'bg-[#34d399]'
                      : liningInvalid
                        ? 'bg-[#f43f5e]'
                        : 'bg-[#433325]'
                  }`}
                />
                <span className="text-[10px] text-[#e7d8be]">
                  {liningValid
                    ? 'آب‌بندی سنگی سالم'
                    : liningInvalid
                      ? 'مصالح نفوذپذیر (نشت!)'
                      : 'کف‌فرش فروریخته'}
                </span>
              </div>

              {/* Node 4: Silt Trap 2 */}
              <div
                className={`p-2.5 rounded-xl border flex flex-col justify-between text-center ${
                  silt2Cleared
                    ? 'bg-[#122a2a] border-[#25c4bc]/55'
                    : 'bg-[#2c1f14] border-[#f59e0b]/55'
                }`}
              >
                <span className="text-[11px] font-bold text-[#f6ead6]">۴. رسوب‌گیر پایین</span>
                <div
                  className={`my-2 h-2 rounded ${
                    silt2Cleared && silt1Cleared && liningValid
                      ? 'bg-[#38bdf8]'
                      : silt2Cleared
                        ? 'bg-[#1e4e5f]'
                        : 'bg-[#8c6642]'
                  }`}
                />
                {silt2Cleared ? (
                  <span className="text-[10px] text-[#6ee7b7]">مسیر باز است</span>
                ) : (
                  <button
                    onClick={() => onClearSiltNode(silt2.key)}
                    className="flex items-center justify-center gap-1 px-2 py-1 rounded bg-[#b46924] hover:bg-[#cc782b] text-white text-[10px] font-bold cursor-pointer"
                  >
                    <Shovel className="w-3 h-3" />
                    <span>لایروبی</span>
                  </button>
                )}
              </div>

              {/* Node 5: Sluice Gate & Spout */}
              <div
                className={`p-2.5 rounded-xl border flex flex-col justify-between text-center ${
                  canFlowThrough
                    ? 'bg-[#0f2c26] border-[#34d399]/65'
                    : 'bg-[#1c1a18] border-[#c49856]/35'
                }`}
              >
                <span className="text-[11px] font-bold text-[#f6ead6]">۵. دریچه خروجی</span>
                <div
                  className={`my-2 h-2 rounded ${
                    canFlowThrough ? 'bg-[#38bdf8]' : 'bg-[#4b4237]'
                  }`}
                />
                <button
                  onClick={onToggleSluiceGate}
                  disabled={drainage.completed}
                  className={`flex items-center justify-center gap-1 px-2 py-1 rounded text-[10px] font-bold ${
                    drainage.completed
                      ? 'bg-[#065f46] text-[#a7f3d0] cursor-default'
                      : drainage.sluiceGateOpen
                        ? 'bg-[#149490] hover:bg-[#19aba6] text-white cursor-pointer'
                        : 'bg-[#9a6726] hover:bg-[#b5792e] text-white cursor-pointer'
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>
                    {drainage.completed
                      ? 'دریچه باز و فعال'
                      : drainage.sluiceGateOpen
                        ? 'دریچه باز (بستن)'
                        : 'گشودن دریچه'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Stone Lining Selection Panel */}
          {!drainage.completed && (
            <div className="p-4 rounded-xl bg-[#211a13] border border-[#c49856]/30 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#f7ead3]">
                  <Hammer className="w-4 h-4 text-[#25c4bc]" />
                  <span>ترمیم کف‌فرش سنگی آبرو (مختصات ۵۱، ۷، -۲۶)</span>
                </div>
                <span className="text-[11px] text-[#baa689]">نیازمند سنگ مقاوم در برابر فرسایش</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {VALID_STONE_ITEMS.map((itemId) => {
                  const def = ITEMS[itemId];
                  const qty = inventory[itemId] ?? 0;
                  const alreadyUsingThis = liningValid && drainage.liningBlockId === itemId;
                  return (
                    <button
                      key={itemId}
                      onClick={() => onInstallStoneLining(itemId)}
                      disabled={qty < 1 || alreadyUsingThis}
                      className={`p-2.5 rounded-xl border text-right flex flex-col gap-1 transition-colors ${
                        alreadyUsingThis
                          ? 'bg-[#12332c] border-[#34d399]/60 text-[#a7f3d0] cursor-default'
                          : qty >= 1
                            ? 'bg-[#2a2117] hover:bg-[#362a1d] border-[#c49856]/40 text-[#f5ebda] cursor-pointer'
                            : 'bg-[#1a150f] border-white/5 text-[#786a56] cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-4 h-4 rounded-sm border border-black/40 shrink-0"
                          style={{ backgroundColor: def.colorHex }}
                        />
                        <span className="text-xs font-bold truncate">{def.nameFa}</span>
                      </div>
                      <span className="text-[10px] tabular-nums opacity-85">
                        {alreadyUsingThis ? 'نصب‌شده در بستر' : `موجودی: ${qty}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Concise Historical vs Reconstruction Footer */}
          <div className="p-3.5 rounded-xl bg-[#1c1610] border border-[#c49856]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px]">
            <div className="space-y-1 leading-5">
              <p className="text-[#dfd1ba]">
                <strong className="text-[#37d1c8]">دانش مهندسی مستند: </strong>
                شبکه آبروهای زیرسطحی و سنگی صفه تخت جمشید رواناب باران کوه رحمت را پیش از نفوذ به پی‌ها به بیرون هدایت می‌کرد.
              </p>
              <p className="text-[#b8a586]">
                <strong className="text-[#e0a853]">بازسازی تعاملی: </strong>
                این کانال روباز در بازی برای نمایش مستقیم انسداد، آب‌بندی سنگی و تخلیه رواناب طراحی شده است.
              </p>
            </div>
            <button
              onClick={onOpenEncyclopedia}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#149490] hover:bg-[#19aba6] text-white font-bold shrink-0 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>مطالعه در دانشنامه</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
