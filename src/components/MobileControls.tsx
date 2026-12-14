import { ArrowUp, FileSearch, Hand, Hammer, Pickaxe } from 'lucide-react';
import React, { useRef, useState } from 'react';

interface MobileControlsProps {
  onMoveChange: (x: number, y: number) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onJump: () => void;
  onBreak: () => void;
  onPlace: () => void;
  onInteract: () => void;
  onToggleDocumentation: () => void;
  documentationMode: boolean;
  hasInteractable: boolean;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  onMoveChange,
  onLookDelta,
  onJump,
  onBreak,
  onPlace,
  onInteract,
  onToggleDocumentation,
  documentationMode,
  hasInteractable,
}) => {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const stickRef = useRef<HTMLDivElement>(null);
  const stickTouchId = useRef<number | null>(null);
  const lookTouchRef = useRef<{ id: number; x: number; y: number } | null>(null);

  const updateStick = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    // Note: forward is -dy in screen coords
    onMoveChange(dx / maxR, -dy / maxR);
  };

  return (
    <div className="fixed inset-0 z-15 pointer-events-none">
      {/* Touch look pad covering upper/left-right open area */}
      <div
        className="pointer-events-auto absolute inset-x-0 top-16 bottom-32"
        onTouchStart={(e) => {
          const t = e.changedTouches[0];
          if (t && lookTouchRef.current === null) {
            lookTouchRef.current = { id: t.identifier, x: t.clientX, y: t.clientY };
          }
        }}
        onTouchMove={(e) => {
          if (!lookTouchRef.current) return;
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === lookTouchRef.current.id) {
              const dx = t.clientX - lookTouchRef.current.x;
              const dy = t.clientY - lookTouchRef.current.y;
              lookTouchRef.current.x = t.clientX;
              lookTouchRef.current.y = t.clientY;
              onLookDelta(dx, dy);
            }
          }
        }}
        onTouchEnd={(e) => {
          const activeLook = lookTouchRef.current;
          if (!activeLook) return;
          for (let i = 0; i < e.changedTouches.length; i++) {
            if (e.changedTouches[i].identifier === activeLook.id) {
              lookTouchRef.current = null;
            }
          }
        }}
      />

      {/* Virtual Movement Joystick (bottom-right for RTL ergonomics or bottom-left) */}
      <div
        ref={stickRef}
        className="pointer-events-auto absolute bottom-28 left-5 w-28 h-28 rounded-full bg-[#17120d]/75 border-2 border-[#c49856]/50 flex items-center justify-center touch-none"
        onTouchStart={(e) => {
          const t = e.changedTouches[0];
          if (t) {
            stickTouchId.current = t.identifier;
            updateStick(t.clientX, t.clientY);
          }
        }}
        onTouchMove={(e) => {
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === stickTouchId.current) {
              updateStick(t.clientX, t.clientY);
            }
          }
        }}
        onTouchEnd={() => {
          stickTouchId.current = null;
          setKnob({ x: 0, y: 0 });
          onMoveChange(0, 0);
        }}
      >
        <div
          className="w-11 h-11 rounded-full bg-[#149490] border border-white/40 shadow-md"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Action Buttons (bottom-right) */}
      <div className="pointer-events-auto absolute bottom-28 right-5 flex flex-col items-end gap-2.5">
        <button
          onTouchStart={(e) => {
            e.preventDefault();
            onToggleDocumentation();
          }}
          onClick={onToggleDocumentation}
          className={`px-3 py-2 rounded-full border flex items-center gap-1.5 text-[11px] font-bold shadow-lg ${
            documentationMode
              ? 'bg-[#0e7490] border-[#67e8f9] text-white'
              : 'bg-[#17120d]/90 border-[#c49856]/55 text-[#f5e7ce]'
          }`}
        >
          <FileSearch className="w-4 h-4" />
          <span>{documentationMode ? 'مستندنگاری: فعال' : 'مستندنگاری'}</span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            onTouchStart={(e) => {
              e.preventDefault();
              onBreak();
            }}
            onClick={onBreak}
            className="w-13 h-13 rounded-full bg-[#8f382e]/90 border border-[#f08b7d]/60 text-white flex flex-col items-center justify-center text-[10px] font-bold shadow-lg"
          >
            <Pickaxe className="w-5 h-5" />
            <span>استخراج</span>
          </button>

          <button
            onTouchStart={(e) => {
              e.preventDefault();
              onPlace();
            }}
            onClick={onPlace}
            className="w-13 h-13 rounded-full bg-[#149490]/90 border border-[#5be6df]/60 text-white flex flex-col items-center justify-center text-[10px] font-bold shadow-lg"
          >
            <Hammer className="w-5 h-5" />
            <span>چیدن</span>
          </button>

          <button
            onTouchStart={(e) => {
              e.preventDefault();
              onJump();
            }}
            onClick={onJump}
            className="w-13 h-13 rounded-full bg-[#2b2118]/90 border border-[#c49856]/60 text-[#f5e7ce] flex flex-col items-center justify-center text-[10px] font-bold shadow-lg"
          >
            <ArrowUp className="w-5 h-5" />
            <span>پرش</span>
          </button>

          <button
            onTouchStart={(e) => {
              e.preventDefault();
              onInteract();
            }}
            onClick={onInteract}
            disabled={!hasInteractable}
            className={`w-13 h-13 rounded-full border flex flex-col items-center justify-center text-[10px] font-bold shadow-lg ${
              hasInteractable
                ? 'bg-[#c9953b] border-[#ffdf99] text-[#1a130b]'
                : 'bg-[#201912]/70 border-[#c49856]/25 text-[#8a7a62]'
            }`}
          >
            <Hand className="w-5 h-5" />
            <span>تعامل</span>
          </button>
        </div>
      </div>
    </div>
  );
};
