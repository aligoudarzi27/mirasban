import { BookOpen, Compass, Play, RotateCcw, Settings } from 'lucide-react';
import React from 'react';

interface TitleScreenProps {
  hasSavedGame: boolean;
  savedAt?: number;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenEncyclopedia: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedGame,
  savedAt,
  onStartNew,
  onContinue,
  onOpenEncyclopedia,
  onOpenSettings,
}) => {
  const savedDateText = savedAt
    ? new Date(savedAt).toLocaleString('fa-IR', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between p-6 md:p-10 pointer-events-none">
      {/* Subtle scrim on right side so live 3D Persepolis camera pan shines on left */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'linear-gradient(270deg, rgba(16,12,8,0.88) 0%, rgba(16,12,8,0.62) 42%, rgba(16,12,8,0.14) 100%)',
        }}
      />

      {/* Top minimal crest */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-3 text-sm text-[#e6d5b8]">
          <Compass className="w-5 h-5 text-[#1fb8b0]" />
          <span>ماجراجویی وکسل سه‌بعدی در سرزمین تاریخی ایران</span>
        </div>
      </div>

      {/* Main Hero Lockup & Primary Actions */}
      <div className="relative z-10 max-w-xl my-auto pointer-events-auto">
        <div className="mb-3 flex items-center gap-3 text-xs font-medium text-[#d4a85c]">
          <span>تخت جمشید</span>
          <span aria-hidden="true">·</span>
          <span>آبادی‌سازی</span>
          <span aria-hidden="true">·</span>
          <span>باستان‌شناسی و مرمت</span>
        </div>

        {/* Bespoke inline SVG Persian Lotus & Column Crest */}
        <div className="flex items-center gap-4 mb-4">
          <svg
            width="56"
            height="56"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="6" y="6" width="52" height="52" rx="12" fill="#1b150e" stroke="#c99c4a" strokeWidth="2" />
            <path d="M22 48V24M32 48V20M42 48V24" stroke="#e4cfa6" strokeWidth="3" strokeLinecap="round" />
            <path d="M16 49H48" stroke="#c99c4a" strokeWidth="3" strokeLinecap="round" />
            <path d="M20 20L32 13L44 20" stroke="#1fb8b0" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="32" cy="18" r="3" fill="#1fb8b0" />
          </svg>
          <div>
            <h1 className="font-display-fa text-5xl md:text-6xl text-[#f8efe0] tracking-tight leading-none">
              میراث‌بان
            </h1>
            <p className="text-sm text-[#cbb899] mt-1 tracking-wider">HERITAGE GUARDIANS</p>
          </div>
        </div>

        <p className="text-base leading-7 text-[#e4d8c5] mb-7 max-w-lg">
          پایگاه کارشناسان را بسازید، سنگ و خشت و کاشی فیروزه‌ای فراوری کنید، در صفه تخت جمشید به کاوش بپردازید و از یادگارهای تاریخی ایران پاسداری کنید.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          {hasSavedGame ? (
            <>
              <button
                onClick={onContinue}
                className="flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#149490] hover:bg-[#19aba6] text-white font-bold text-base shadow-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-5 h-5" />
                <span>ادامه بازی</span>
                {savedDateText && (
                  <span className="text-xs font-normal text-[#d4f7f5] mr-1">({savedDateText})</span>
                )}
              </button>
              <button
                onClick={onStartNew}
                className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#271f17] hover:bg-[#362b20] border border-[#c49856]/40 text-[#f3e5cc] font-semibold text-sm cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4 text-[#d4a85c]" />
                <span>شروع بازی جدید</span>
              </button>
            </>
          ) : (
            <button
              onClick={onStartNew}
              className="flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#149490] hover:bg-[#19aba6] text-white font-bold text-base shadow-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-5 h-5" />
              <span>شروع بازی</span>
            </button>
          )}

          <button
            onClick={onOpenEncyclopedia}
            className="flex items-center gap-2 px-4 py-3.5 rounded-xl bg-[#1b150f]/90 hover:bg-[#2a2117] border border-[#c49856]/30 text-[#e6d5b8] text-sm font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4 text-[#1fb8b0]" />
            <span>دانشنامه میراث</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="flex items-center gap-2 px-4 py-3.5 rounded-xl bg-[#1b150f]/90 hover:bg-[#2a2117] border border-[#c49856]/30 text-[#e6d5b8] text-sm font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Settings className="w-4 h-4 text-[#d4a85c]" />
            <span>تنظیمات</span>
          </button>
        </div>
      </div>

      {/* Flat single-line control hint */}
      <div className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#d6c6ad]">
        <span>حرکت: WASD</span>
        <span aria-hidden="true">·</span>
        <span>پرش: Space</span>
        <span aria-hidden="true">·</span>
        <span>دویدن: Shift</span>
        <span aria-hidden="true">·</span>
        <span>تخریب / برداشت: کلیک چپ</span>
        <span aria-hidden="true">·</span>
        <span>چیدن بلوک: کلیک راست</span>
        <span aria-hidden="true">·</span>
        <span>تعامل: E</span>
        <span aria-hidden="true">·</span>
        <span>توقف و منو: Esc</span>
      </div>
    </div>
  );
};
