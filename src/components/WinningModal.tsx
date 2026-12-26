'use client';

import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, RotateCw } from 'lucide-react';
import { PrizeIcon } from './PrizeIcon';
import type { PrizeIconKey } from '@/lib/types';

export interface WinningModalData {
  prize: {
    id: string;
    label: string;
    description: string;
    iconKey: PrizeIconKey;
    color: string;
    textColor: string;
  };
  record: {
    id: string;
    displayTitle: string;
    spinTimeFormatted: string;
  };
}

interface WinningModalProps {
  winData: WinningModalData | null;
  onClose: () => void;
}

export function WinningModal({ winData, onClose }: WinningModalProps) {
  useEffect(() => {
    if (!winData) return;

    const colors = ['#eb0000', '#eb4600', '#ffd166', '#ffffff'];
    confetti({
      particleCount: 85,
      spread: 75,
      origin: { y: 0.56 },
      colors,
      zIndex: 9999,
    });

    const timer = setTimeout(() => {
      confetti({
        particleCount: 45,
        angle: 60,
        spread: 55,
        origin: { x: 0.1, y: 0.6 },
        colors,
        zIndex: 9999,
      });
      confetti({
        particleCount: 45,
        angle: 120,
        spread: 55,
        origin: { x: 0.9, y: 0.6 },
        colors,
        zIndex: 9999,
      });
    }, 220);

    return () => clearTimeout(timer);
  }, [winData]);

  if (!winData) return null;

  const isRetry =
    winData.prize.iconKey === 'retry' || winData.prize.label.includes('再轉');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn"
      role="dialog"
      aria-modal="true"
    >
      {/* Rotating Radial Light Burst Rays behind Card (Pinterest Win Burst Effect) */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <div
          className="w-[680px] h-[680px] rounded-full opacity-35 RS-spin-slow"
          style={{
            background:
              'repeating-conic-gradient(from 0deg, rgba(235,0,0,0.55) 0deg 12deg, transparent 12deg 24deg, rgba(255,209,102,0.45) 24deg 36deg, transparent 36deg 48deg)',
            maskImage: 'radial-gradient(circle, black 20%, transparent 68%)',
            WebkitMaskImage: 'radial-gradient(circle, black 20%, transparent 68%)',
          }}
        />
      </div>

      {/* Modal Card */}
      <div className="relative w-full max-w-md rounded-2xl border-2 border-[#eb0000]/80 bg-gradient-to-b from-[#1a1d24] to-[#0d0f13] p-6 sm:p-8 text-center shadow-[0_0_60px_rgba(235,0,0,0.45)]">
        {/* Top Tag */}
        <div className="inline-flex items-center gap-2 rounded-md bg-black/70 border border-white/15 px-3 py-1 text-xs font-bold tracking-wider text-zinc-300 mb-5">
          <span className="text-[#eb4600] whitespace-nowrap">{winData.record.displayTitle}</span>
          <span className="text-zinc-600">|</span>
          <span className="font-mono text-zinc-400 whitespace-nowrap">
            {winData.record.spinTimeFormatted}
          </span>
        </div>

        {/* Glowing Prize Emblem */}
        <div className="relative mx-auto mb-5 w-24 h-24 flex items-center justify-center">
          <div
            className="absolute inset-0 rounded-full blur-xl opacity-65"
            style={{ backgroundColor: winData.prize.color }}
          />
          <div
            className="relative w-24 h-24 rounded-full border-4 border-white/90 flex items-center justify-center shadow-2xl"
            style={{ backgroundColor: winData.prize.color }}
          >
            <PrizeIcon
              iconKey={winData.prize.iconKey}
              size={46}
              color={winData.prize.textColor || '#ffffff'}
            />
          </div>
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#ffd166] mb-1.5">
          CONGRATULATIONS
        </p>

        <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white mb-2">
          {winData.prize.label}
        </h2>

        <p className="text-base sm:text-lg font-medium text-zinc-200 bg-white/5 border border-white/10 rounded-xl px-4 py-3 mb-6">
          {winData.prize.description || winData.prize.label}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#eb0000] to-[#eb4600] hover:from-[#ff1414] hover:to-[#ff5914] active:scale-[0.98] px-6 py-4 text-base sm:text-lg font-black tracking-wider text-white shadow-[0_8px_24px_rgba(235,0,0,0.45)] transition cursor-pointer whitespace-nowrap"
        >
          {isRetry ? (
            <>
              <RotateCw className="w-5 h-5 shrink-0" />
              <span className="whitespace-nowrap">立即免費再轉一次</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span className="whitespace-nowrap">現場核銷完成 · 下一位</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
