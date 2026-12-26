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
      particleCount: 90,
      spread: 75,
      origin: { y: 0.54 },
      colors,
      shapes: ['square'],
      scalar: 1.08,
      zIndex: 9999,
    });
  }, [winData]);

  if (!winData) return null;

  const isRetry =
    winData.prize.iconKey === 'retry' || winData.prize.label.includes('再轉');

  const stampBg =
    winData.prize.color.toLowerCase() === '#f2efe9'
      ? '#e60012'
      : winData.prize.color;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/88 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      {/* Volumetric Spotlight + Rotating Radial God-Rays Behind Ticket */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <div
          className="w-[560px] h-[560px] rounded-full blur-3xl opacity-45"
          style={{
            background:
              'radial-gradient(circle, rgba(230,0,18,0.6) 0%, rgba(230,180,60,0.28) 45%, transparent 72%)',
          }}
        />
        <div
          className="absolute w-[720px] h-[720px] rounded-full opacity-25 RS-spin-slow"
          style={{
            background:
              'repeating-conic-gradient(from 0deg, rgba(255,77,0,0.5) 0deg 10deg, transparent 10deg 24deg, rgba(242,239,233,0.35) 24deg 32deg, transparent 32deg 48deg)',
            maskImage: 'radial-gradient(circle, black 18%, transparent 66%)',
            WebkitMaskImage: 'radial-gradient(circle, black 18%, transparent 66%)',
          }}
        />
      </div>

      {/* Tactile Embossed Paper Stock Perforated Winner Pass */}
      <div
        className="relative w-full max-w-[436px] text-[#111110] border-2 border-[#111110] animate-ticketDrop"
        style={{
          background: 'linear-gradient(165deg, #fbf9f4 0%, #f1ede3 55%, #e5dfd2 100%)',
          boxShadow:
            '0 32px 80px rgba(0,0,0,0.92), 0 0 50px rgba(230,0,18,0.28), inset 0 1px 0 rgba(255,255,255,0.9)',
        }}
      >
        {/* Top Hazard Racing Strip */}
        <div className="h-2.5 w-full RS-hazard-strip border-b-2 border-[#111110]" />

        {/* Ticket Top Metadata Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#111110]/20 bg-gradient-to-b from-[#ece8de] to-[#e2ddd1]">
          <div className="flex items-center gap-2">
            <span className="bg-gradient-to-b from-[#ff2938] to-[#c4000f] text-white font-display italic font-extrabold text-xs tracking-[0.18em] px-2 py-0.5 shadow-[0_2px_4px_rgba(230,0,18,0.35)] whitespace-nowrap">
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

            {/* 3D Embossed Prize Icon Stamp + Huge Headline */}
            <div className="flex items-center gap-3.5 my-3">
              <div
                className="w-16 h-16 shrink-0 border-2 border-[#111110] flex items-center justify-center relative"
                style={{
                  background: `linear-gradient(145deg, ${stampBg}, ${stampBg}dd)`,
                  boxShadow:
                    '4px 4px 0 #111110, inset 0 2px 1px rgba(255,255,255,0.35)',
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
                <div className="text-3xl sm:text-4xl font-black tracking-tight text-[#111110] leading-none drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]">
                  {winData.prize.label}
                </div>
                <div className="mt-1.5 inline-block bg-[#111110] text-[#f4f1ea] font-tech text-[10px] tracking-widest px-1.5 py-0.5 shadow-sm">
                  VERIFIED // 現場即兌
                </div>
              </div>
            </div>

            {/* Debossed Letterpress Spec Box */}
            <div
              className="mt-4 border-[1.5px] border-[#111110] bg-[#fcfbf8] px-3.5 py-3"
              style={{
                boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.08), 0 1px 0 rgba(255,255,255,0.9)',
              }}
            >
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
          <div className="-ml-[13px] w-6 h-6 rounded-full bg-[#070707] border-r-2 border-[#111110] shrink-0" />
          <div className="flex-1 border-t-2 border-dashed border-[#111110]/35" />
          <div className="-mr-[13px] w-6 h-6 rounded-full bg-[#070707] border-l-2 border-[#111110] shrink-0" />
        </div>

        {/* Bottom 3D Tactile Verification Button */}
        <div className="p-5 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full flex items-center justify-between bg-gradient-to-b from-[#262624] to-[#0f0f0e] hover:from-[#ff2938] hover:to-[#c9000f] active:translate-y-[2px] text-[#f4f1ea] px-5 py-3.5 font-black text-base tracking-wider transition-all cursor-pointer shadow-[0_4px_0_#e60012,0_10px_20px_rgba(0,0,0,0.28)] active:shadow-[0_2px_0_#e60012] border-2 border-[#111110] whitespace-nowrap"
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
