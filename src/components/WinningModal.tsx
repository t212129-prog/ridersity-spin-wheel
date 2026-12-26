'use client';

import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { ArrowRight, RotateCw } from 'lucide-react';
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

    const colors = ['#e60012', '#f2efe9', '#ff4d00', '#e6b43c'];
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.55 },
      colors,
      shapes: ['square'],
      scalar: 1.05,
      zIndex: 9999,
    });
  }, [winData]);

  if (!winData) return null;

  const isRetry =
    winData.prize.iconKey === 'retry' || winData.prize.label.includes('再轉');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/88 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      {/* Physical Perforated Paddock Pass / Winner Ticket Stub */}
      <div className="relative w-full max-w-[430px] bg-[#f4f1ea] text-[#111110] shadow-[0_24px_70px_rgba(0,0,0,0.85)] border-2 border-[#111110] animate-ticketDrop">
        {/* Top Hazard Racing Strip */}
        <div className="h-2.5 w-full RS-hazard-strip border-b-2 border-[#111110]" />

        {/* Ticket Top Metadata Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#111110]/20 bg-[#ebe7de]">
          <div className="flex items-center gap-2">
            <span className="bg-[#e60012] text-white font-display italic font-extrabold text-xs tracking-[0.18em] px-2 py-0.5 whitespace-nowrap">
              WINNER PASS
            </span>
            <span className="font-tech text-xs font-bold text-[#111110] whitespace-nowrap">
              {winData.record.displayTitle}
            </span>
          </div>
          <span className="font-tech text-[11px] text-[#57554f] whitespace-nowrap">
            {winData.record.spinTimeFormatted}
          </span>
        </div>

        {/* Main Ticket Body */}
        <div className="px-6 pt-6 pb-5 flex items-stretch gap-4">
          <div className="flex-1 min-w-0">
            <div className="font-tech text-[10px] tracking-[0.22em] text-[#6e6b64] uppercase mb-1">
              RIDERSITY IN-STORE REWARD
            </div>

            {/* Prize Icon Stamp + Huge Condensed Headline */}
            <div className="flex items-center gap-3.5 my-3">
              <div
                className="w-16 h-16 shrink-0 border-2 border-[#111110] flex items-center justify-center shadow-[4px_4px_0_#111110]"
                style={{
                  backgroundColor:
                    winData.prize.color.toLowerCase() === '#f2efe9'
                      ? '#e60012'
                      : winData.prize.color,
                }}
              >
                <PrizeIcon
                  iconKey={winData.prize.iconKey}
                  size={34}
                  color={
                    winData.prize.color.toLowerCase() === '#e6b43c'
                      ? '#111110'
                      : '#ffffff'
                  }
                />
              </div>

              <div className="min-w-0">
                <div className="text-3xl sm:text-4xl font-black tracking-tight text-[#111110] leading-none">
                  {winData.prize.label}
                </div>
                <div className="mt-1.5 inline-block bg-[#111110] text-[#f4f1ea] font-tech text-[10px] tracking-widest px-1.5 py-0.5">
                  VERIFIED // 現場即兌
                </div>
              </div>
            </div>

            {/* Full Description Spec Box */}
            <div className="mt-4 border-[1.5px] border-[#111110] bg-white px-3.5 py-3">
              <div className="font-tech text-[10px] text-[#7a7770] tracking-wider mb-0.5">
                PRIZE SPECIFICATION
              </div>
              <div className="text-sm sm:text-base font-bold text-[#111110] leading-snug">
                {winData.prize.description || winData.prize.label}
              </div>
            </div>
          </div>

          {/* Decorative Vertical Vector Barcode Rail */}
          <div className="hidden sm:flex flex-col items-center justify-between pl-3 border-l border-[#111110]/20 select-none shrink-0">
            <svg width="26" height="118" viewBox="0 0 26 118" aria-hidden="true">
              {[0, 5, 8, 14, 18, 24, 28, 35, 39, 43, 50, 55, 62, 66, 72, 78, 83, 90, 95, 102, 106, 112].map(
                (y, i) => (
                  <rect
                    key={y}
                    x="2"
                    y={y}
                    width="22"
                    height={i % 3 === 0 ? 3 : 1.5}
                    fill="#111110"
                  />
                )
              )}
            </svg>
            <span className="font-tech text-[9px] tracking-widest text-[#6e6b64] [writing-mode:vertical-rl]">
              {winData.record.id.slice(-8).toUpperCase()}
            </span>
          </div>
        </div>

        {/* Perforated Tear-Off Divider with Semicircular Ticket Punch Cutouts */}
        <div className="relative flex items-center my-1">
          <div className=" -ml-[13px] w-6 h-6 rounded-full bg-black border-r-2 border-[#111110] shrink-0" />
          <div className="flex-1 border-t-2 border-dashed border-[#111110]/35" />
          <div className="-mr-[13px] w-6 h-6 rounded-full bg-black border-l-2 border-[#111110] shrink-0" />
        </div>

        {/* Bottom Tear-Off Action Stub */}
        <div className="p-5 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full flex items-center justify-between bg-[#111110] hover:bg-[#e60012] active:translate-y-[2px] text-[#f4f1ea] px-5 py-3.5 font-black text-base tracking-wider transition-colors cursor-pointer shadow-[4px_4px_0_#e60012] hover:shadow-[4px_4px_0_#111110] border-2 border-[#111110] whitespace-nowrap"
          >
            <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
              {isRetry ? (
                <>
                  <RotateCw className="w-5 h-5 shrink-0" />
                  <span className="whitespace-nowrap">好運加碼 — 立即免費再轉一次</span>
                </>
              ) : (
                <span className="whitespace-nowrap">現場核銷完成 — 下一位騎士</span>
              )}
            </span>
            <ArrowRight className="w-5 h-5 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}
