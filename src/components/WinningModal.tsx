'use client';

import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { ArrowRight, RotateCw } from 'lucide-react';
import { isLightHex } from './PartialArcWheel';
import { MixedMotorsportText } from './MixedMotorsportText';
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

    const colors = ['#e60012', '#ffd166', '#ff4d00', '#ffffff'];
    confetti({
      particleCount: 95,
      spread: 80,
      origin: { y: 0.52 },
      colors,
      scalar: 1.12,
      zIndex: 9999,
    });

    const sideBurst = setTimeout(() => {
      confetti({
        particleCount: 45,
        angle: 60,
        spread: 55,
        origin: { x: 0.08, y: 0.62 },
        colors,
        zIndex: 9999,
      });
      confetti({
        particleCount: 45,
        angle: 120,
        spread: 55,
        origin: { x: 0.92, y: 0.62 },
        colors,
        zIndex: 9999,
      });
    }, 200);

    return () => clearTimeout(sideBurst);
  }, [winData]);

  if (!winData) return null;

  const isRetry =
    winData.prize.iconKey === 'retry' || winData.prize.label.includes('再轉');

  const rawColor = winData.prize.color;
  const jewelColor = isLightHex(rawColor) ? '#e60012' : rawColor;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      {/* 1. Multi-Layer Volumetric Stage God-Rays & Crimson-Gold Backlight Aura */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden">
        {/* Core Warm Volumetric Spotlight */}
        <div
          className="w-[620px] h-[620px] rounded-full blur-3xl opacity-65"
          style={{
            background:
              'radial-gradient(circle, rgba(230,0,18,0.62) 0%, rgba(255,165,30,0.32) 38%, rgba(230,0,18,0.08) 65%, transparent 78%)',
          }}
        />

        {/* Outer Clockwise Crimson-Gold Conic Light Beams */}
        <div
          className="absolute w-[880px] h-[880px] rounded-full opacity-35 RS-spin-slow"
          style={{
            background:
              'repeating-conic-gradient(from 0deg, rgba(255,60,40,0.55) 0deg 9deg, transparent 9deg 24deg, rgba(255,212,110,0.45) 24deg 31deg, transparent 31deg 45deg)',
            maskImage: 'radial-gradient(circle, black 12%, transparent 66%)',
            WebkitMaskImage: 'radial-gradient(circle, black 12%, transparent 66%)',
          }}
        />

        {/* Inner Counter-Clockwise Fine Starlight Beams */}
        <div
          className="absolute w-[640px] h-[640px] rounded-full opacity-28 RS-spin-reverse-slow"
          style={{
            background:
              'repeating-conic-gradient(from 15deg, rgba(255,245,215,0.5) 0deg 4deg, transparent 4deg 30deg)',
            maskImage: 'radial-gradient(circle, black 16%, transparent 62%)',
            WebkitMaskImage: 'radial-gradient(circle, black 16%, transparent 62%)',
          }}
        />
      </div>

      {/* 2. 3D Sculpted Forged-Metal & Gold-Beveled Trophy Slab Card */}
      <div className="relative w-full max-w-[460px] my-auto pt-10 animate-trophyReveal">
        {/* Metallic Gradient Outer Armor Rim (2px Bevel) */}
        <div
          className="relative rounded-2xl p-[2px]"
          style={{
            background:
              'linear-gradient(145deg, #ffe59e 0%, #ff3341 28%, #3a3833 58%, #e6b43c 85%, #fff2c6 100%)',
            boxShadow:
              '0 38px 95px rgba(0,0,0,0.96), 0 0 75px rgba(230,0,18,0.42), 0 0 28px rgba(230,180,60,0.25)',
          }}
        >
          {/* Main Forged Carbon & Anodized Dark Chassis */}
          <div
            className="relative rounded-[14px] px-6 pt-16 pb-6 overflow-hidden"
            style={{
              background:
                'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(230,0,18,0.34) 0%, rgba(255,170,40,0.1) 42%, transparent 75%), linear-gradient(175deg, #232120 0%, #131211 46%, #090908 100%)',
              boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.35), inset 0 -12px 28px rgba(0,0,0,0.85)',
            }}
          >
            {/* Animated Diagonal Holographic / Brushed Foil Light Sweep */}
            <div
              aria-hidden="true"
              className="RS-sheen-sweep pointer-events-none absolute inset-y-0 left-0 w-36 bg-gradient-to-r from-transparent via-white/[0.11] to-transparent"
            />

            {/* Inner Architectural Gold-Tinted Hairline Frame */}
            <div className="pointer-events-none absolute inset-2.5 rounded-[10px] border border-[#ffd88a]/15" />

            {/* 4 Machined 3D Chrome Corner Bolts */}
            <span className="pointer-events-none absolute top-4 left-4 w-2.5 h-2.5 rounded-full bg-gradient-to-br from-[#ffffff] via-[#8f8d85] to-[#1a1a18] shadow-[0_2px_4px_rgba(0,0,0,0.9)]" />
            <span className="pointer-events-none absolute top-4 right-4 w-2.5 h-2.5 rounded-full bg-gradient-to-br from-[#ffffff] via-[#8f8d85] to-[#1a1a18] shadow-[0_2px_4px_rgba(0,0,0,0.9)]" />
            <span className="pointer-events-none absolute bottom-4 left-4 w-2.5 h-2.5 rounded-full bg-gradient-to-br from-[#ffffff] via-[#8f8d85] to-[#1a1a18] shadow-[0_2px_4px_rgba(0,0,0,0.9)]" />
            <span className="pointer-events-none absolute bottom-4 right-4 w-2.5 h-2.5 rounded-full bg-gradient-to-br from-[#ffffff] via-[#8f8d85] to-[#1a1a18] shadow-[0_2px_4px_rgba(0,0,0,0.9)]" />

            {/* Giant Outlined Ghost Watermark Typography in Background */}
            <div
              aria-hidden="true"
              className="RS-ghost-stroke-gold pointer-events-none absolute top-11 inset-x-0 text-center font-mecha italic font-bold text-[74px] sm:text-[86px] leading-none tracking-wider"
            >
              JACKPOT
            </div>

            {/* Top Serial & Timestamp Telemetry Ribbon */}
            <div className="relative flex items-center justify-center mb-4">
              <div
                className="inline-flex items-center gap-2.5 rounded-full border border-[#ffd88a]/30 bg-black/65 px-3.5 py-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_6px_16px_rgba(0,0,0,0.6)]"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff3341] shadow-[0_0_8px_#ff3341]" />
                <MixedMotorsportText
                  text={winData.record.displayTitle}
                  className="text-xs font-black text-[#ffd88a] whitespace-nowrap"
                />
                <span className="text-white/20">|</span>
                <span className="font-tech text-[11px] text-[#a3a097] whitespace-nowrap">
                  {winData.record.spinTimeFormatted}
                </span>
              </div>
            </div>

            {/* Expressive Kicker Label */}
            <div className="relative text-center mb-1.5">
              <span className="font-mecha italic font-bold text-[10px] sm:text-xs tracking-[0.14em] sm:tracking-[0.26em] text-[#ff5964] drop-shadow-[0_0_10px_rgba(230,0,18,0.65)] whitespace-nowrap">
                /// WINNER REWARD UNLOCKED ///
              </span>
            </div>

            {/* HERO 3D EXTRUDED METALLIC PRIZE HEADLINE (Adaptive Scale + Slant Padding so Long Labels Never Overflow or Clip) */}
            <div className="relative text-center my-2 px-1">
              <h2
                className={`RS-jackpot-text inline-block max-w-full -skew-x-6 font-black tracking-wide leading-[1.2] px-3 py-1 break-words ${
                  winData.prize.label.length > 11
                    ? 'text-2xl sm:text-[27px]'
                    : winData.prize.label.length > 7
                      ? 'text-3xl sm:text-[34px]'
                      : 'text-4xl sm:text-[48px]'
                }`}
              >
                <MixedMotorsportText
                  text={winData.prize.label}
                  numClassName="font-mecha italic font-bold text-[1.16em] tracking-tight mr-[0.04em]"
                />
              </h2>
            </div>

            {/* 3D Recessed Dark-Glass Specification Plaque */}
            <div
              className="relative mt-4 mb-6 rounded-xl border border-white/15 px-4 py-4 text-center overflow-hidden"
              style={{
                background:
                  'linear-gradient(180deg, rgba(6,6,5,0.92) 0%, rgba(16,15,14,0.95) 100%)',
                boxShadow:
                  'inset 0 6px 18px rgba(0,0,0,0.95), 0 1px 0 rgba(255,255,255,0.14)',
              }}
            >
              {/* Left & Right Illuminated Edge Bars */}
              <span className="pointer-events-none absolute inset-y-2.5 left-1.5 w-1 rounded-full bg-gradient-to-b from-[#ffd88a] via-[#e60012] to-[#780008] shadow-[0_0_10px_rgba(230,0,18,0.8)]" />
              <span className="pointer-events-none absolute inset-y-2.5 right-1.5 w-1 rounded-full bg-gradient-to-b from-[#ffd88a] via-[#e60012] to-[#780008] shadow-[0_0_10px_rgba(230,0,18,0.8)]" />

              <div className="font-mecha italic text-[10px] tracking-[0.1em] sm:tracking-[0.22em] text-[#9e9a90] uppercase mb-1 whitespace-nowrap">
                OFFICIAL VOUCHER · 現場即刻兌換
              </div>
              <div className="text-base sm:text-lg font-bold text-[#f7f4ed] tracking-wide leading-snug px-2 [overflow-wrap:anywhere]">
                <MixedMotorsportText text={winData.prize.description || winData.prize.label} />
              </div>
            </div>

            {/* 3D Extruded Mechanical Redemption Trigger Button */}
            <button
              type="button"
              onClick={onClose}
              className="group relative w-full rounded-xl px-6 py-4 overflow-hidden transition-all duration-100 cursor-pointer select-none bg-gradient-to-b from-[#ff424e] via-[#e60012] to-[#99000b] text-white border-t border-white/45 shadow-[0_6px_0_#4f0005,0_16px_32px_rgba(230,0,18,0.55),inset_0_1px_1px_rgba(255,255,255,0.5)] hover:brightness-110 active:translate-y-[4px] active:shadow-[0_2px_0_#4f0005,0_8px_16px_rgba(230,0,18,0.45)] whitespace-nowrap"
            >
              <span
                aria-hidden="true"
                className="RS-sheen-sweep pointer-events-none absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-transparent via-white/30 to-transparent"
              />
              <span className="relative flex items-center justify-center gap-3 text-base sm:text-lg font-black tracking-widest drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)] whitespace-nowrap">
                {isRetry ? (
                  <>
                    <RotateCw className="w-5 h-5 shrink-0" />
                    <span className="-skew-x-6 inline-block whitespace-nowrap">
                      好運加碼 · 立即免費再轉一次
                    </span>
                  </>
                ) : (
                  <>
                    <span className="-skew-x-6 inline-block whitespace-nowrap">
                      現場核銷完成 · 下一位騎士
                    </span>
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform shrink-0" />
                  </>
                )}
              </span>
            </button>
          </div>
        </div>

        {/* 3. Floating 3D Winged Brake-Rotor Trophy Medallion Straddling the Top Crest */}
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-64 h-28 flex items-center justify-center">
          {/* Left & Right Sculpted 3D Metallic RiderSity Speed-Wings */}
          <svg
            viewBox="0 0 260 90"
            className="absolute inset-0 w-full h-full drop-shadow-[0_10px_16px_rgba(0,0,0,0.85)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="wingGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff3c4" />
                <stop offset="48%" stopColor="#e6b43c" />
                <stop offset="100%" stopColor="#7d5608" />
              </linearGradient>
              <linearGradient id="wingRedGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ff4d5a" />
                <stop offset="50%" stopColor="#e60012" />
                <stop offset="100%" stopColor="#6e0007" />
              </linearGradient>
            </defs>
            {/* Left Wing */}
            <polygon points="8,24 82,34 76,43 18,35" fill="url(#wingGoldGrad)" />
            <polygon points="18,39 80,47 74,55 28,49" fill="url(#wingRedGrad)" />
            <polygon points="32,53 78,59 73,66 42,62" fill="url(#wingGoldGrad)" />
            {/* Right Wing */}
            <polygon points="252,24 178,34 184,43 242,35" fill="url(#wingGoldGrad)" />
            <polygon points="242,39 180,47 186,55 232,49" fill="url(#wingRedGrad)" />
            <polygon points="228,53 182,59 187,66 218,62" fill="url(#wingGoldGrad)" />
          </svg>

          {/* Expanding Pulse Halo Ring */}
          <div
            className="RS-pulse-ring absolute w-24 h-24 rounded-full border-2 border-[#ffd88a]/60"
          />

          {/* 3D Multi-Bevel Medallion Core */}
          <div
            className="relative w-24 h-24 rounded-full p-[3px] flex items-center justify-center"
            style={{
              background:
                'linear-gradient(145deg, #fff5cf 0%, #e6b43c 45%, #6e4c06 80%, #ffe599 100%)',
              boxShadow:
                '0 14px 28px rgba(0,0,0,0.9), 0 0 30px rgba(230,0,18,0.6)',
            }}
          >
            <div
              className="relative w-full h-full rounded-full border-2 border-black/80 flex items-center justify-center overflow-hidden"
              style={{
                background: `radial-gradient(circle at 35% 28%, #ff6b75 0%, ${jewelColor} 48%, #1c0305 100%)`,
                boxShadow: 'inset 0 3px 6px rgba(255,255,255,0.5), inset 0 -6px 12px rgba(0,0,0,0.75)',
              }}
            >
              {/* Top Glass Crescent Specular Highlight */}
              <div
                className="absolute -top-3 inset-x-2 h-9 rounded-full opacity-45"
                style={{
                  background: 'linear-gradient(180deg, rgba(255,255,255,0.9) 0%, transparent 100%)',
                }}
              />
              <PrizeIcon
                iconKey={winData.prize.iconKey}
                size={42}
                color={rawColor.toLowerCase() === '#e6b43c' ? '#111110' : '#ffffff'}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
