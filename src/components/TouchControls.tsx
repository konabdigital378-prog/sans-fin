import React, { useRef, useState } from 'react';
import type { TouchInputState } from '../game/GameCanvas.tsx';

interface TouchControlsProps {
  touchInputRef: React.MutableRefObject<TouchInputState>;
  canJump: boolean;
  canRun: boolean;
  hasNearby: boolean;
  onInteractClick: () => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  touchInputRef,
  canJump,
  canRun,
  hasNearby,
  onInteractClick,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [running, setRunning] = useState(false);

  const updateStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.4;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });
    touchInputRef.current.moveX = dx / maxR;
    touchInputRef.current.moveY = -dy / maxR;
  };

  const resetStick = () => {
    setKnobOffset({ x: 0, y: 0 });
    touchInputRef.current.moveX = 0;
    touchInputRef.current.moveY = 0;
  };

  return (
    <div className="fixed inset-x-0 bottom-24 z-20 flex items-end justify-between px-5 pointer-events-none">
      {/* Left Virtual Thumbstick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'touch') {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative w-28 h-28 rounded-full bg-slate-950/65 border-2 border-slate-500/60 flex items-center justify-center touch-none"
      >
        <div
          className="w-12 h-12 rounded-full bg-sky-400/80 border-2 border-white shadow-lg"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Right Action Buttons */}
      <div className="pointer-events-auto flex flex-col items-end gap-2.5">
        {hasNearby && (
          <button
            type="button"
            onClick={onInteractClick}
            className="rounded-xl bg-amber-400 text-slate-950 font-extrabold px-4 py-2.5 text-sm shadow-lg active:scale-95"
          >
            Interagir (E)
          </button>
        )}
        <div className="flex items-center gap-2.5">
          {canRun && (
            <button
              type="button"
              onClick={() => {
                const next = !running;
                setRunning(next);
                touchInputRef.current.run = next;
              }}
              className={`rounded-full w-14 h-14 font-bold text-xs border-2 shadow-lg ${
                running
                  ? 'bg-emerald-500 text-slate-950 border-white'
                  : 'bg-slate-900/80 text-slate-200 border-slate-600'
              }`}
            >
              Courir
            </button>
          )}
          {canJump && (
            <button
              type="button"
              onPointerDown={() => {
                touchInputRef.current.jumpRequested = true;
              }}
              className="rounded-full w-16 h-16 bg-sky-500/90 text-slate-950 font-extrabold text-xs border-2 border-white shadow-lg active:scale-95"
            >
              Sauter
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
