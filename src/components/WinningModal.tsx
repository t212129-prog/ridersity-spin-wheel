'use client';

import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { ArrowRight, RotateCw, ShieldCheck } from 'lucide-react';
import { isLightHex } from './PartialArcWheel';
import { MixedMotorsportText } from './MixedMotorsportText';
import { PrizeIcon } from './PrizeIcon';
import { ThemePanelCorners } from './ThemePanelChrome';
import { getThemeConfig } from '@/lib/themes';
import type { PrizeIconKey, ThemeId } from '@/lib/types';

export interface WinningModalData {
  prize: {
    id: string;
    label: string;
    description: string;
    iconKey: PrizeIconKey;
    color: string;
    textColor: string;
    isJackpot?: boolean;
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
  themeId?: ThemeId;
}

export function WinningModal({
  winData,
  onClose,
  themeId = 'classic',
}: WinningModalProps) {
  const [canDismiss, setCanDismiss] = useState(false);
  const theme = getThemeConfig(themeId);

  useEffect(() => {
    if (!winData) {
      setCanDismiss(false);
      return;
    }

    setCanDismiss(false);
    const unlockTimer = setTimeout(() => {
      setCanDismiss(true);
    }, 1200);

    const isRetry =
      winData.prize.iconKey === 'retry' || winData.prize.label.includes('再轉');
    const isJackpot = Boolean(winData.prize.isJackpot) && !isRetry;

    const timers: Array<ReturnType<typeof setTimeout>> = [unlockTimer];

    if (isJackpot) {
      const goldColors = theme.modal.confettiJackpot;
      confetti({
        particleCount: 115,
        spread: 88,
        origin: { y: 0.5 },
        colors: goldColors,
        scalar: 1.18,
        zIndex: 9999,
      });

      timers.push(
        setTimeout(() => {
          confetti({
            particleCount: 55,
            angle: 60,
            spread: 58,
            origin: { x: 0.06, y: 0.64 },
            colors: goldColors,
            zIndex: 9999,
          });
          confetti({
            particleCount: 55,
            angle: 120,
            spread: 58,
            origin: { x: 0.94, y: 0.64 },
            colors: goldColors,
            zIndex: 9999,
          });
        }, 180)
      );

      timers.push(
        setTimeout(() => {
          confetti({
            particleCount: 75,
            spread: 110,
            startVelocity: 38,
            origin: { x: 0.5, y: 0.34 },
            colors: ['#ffe599', '#ffd166', '#ffffff'],
            scalar: 1.08,
            zIndex: 9999,
          });
        }, 480)
      );
    } else if (isRetry) {
      confetti({
        particleCount: 28,
        spread: 55,
        origin: { y: 0.55 },
        colors: ['#e6b43c', '#ffffff', '#f2efe9'],
        scalar: 0.92,
        zIndex: 9999,
      });
    } else {
      confetti({
        particleCount: 48,
        spread: 68,
        origin: { y: 0.54 },
        colors: theme.modal.confettiStandard,
        scalar: 1,
        zIndex: 9999,
      });
    }

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [winData, theme]);

  if (!winData) return null;

  const isRetry =
    winData.prize.iconKey === 'retry' || winData.prize.label.includes('再轉');
  const isJackpot = Boolean(winData.prize.isJackpot) && !isRetry;
  const isClassic = theme.id === 'classic';

  const rawColor = winData.prize.color;
  const jewelColor = isLightHex(rawColor) ? theme.accent.main : rawColor;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      {/* Momentary Golden Podium Flash for Grand Jackpot */}
      {isJackpot && (
        <div
          aria-hidden="true"
          className="RS-jackpot-flash pointer-events-none fixed inset-0"
          style={{
            background: isClassic
              ? 'radial-gradient(circle at 50% 45%, rgba(255,222,130,0.42) 0%, rgba(230,0,18,0.22) 45%, transparent 80%)'
              : `radial-gradient(circle at 50% 45%, rgba(255,222,130,0.42) 0%, ${theme.stage.spotPrimary} 45%, transparent 80%)`,
          }}
        />
      )}

      {/* 1. Stage Backlight & Volumetric Beams (Tiered by Jackpot vs Standard) */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden">
        <div
          className="w-[620px] h-[620px] rounded-full blur-3xl opacity-65"
          style={{
            background: isJackpot
              ? isClassic
                ? 'radial-gradient(circle, rgba(230,0,18,0.66) 0%, rgba(255,175,36,0.38) 38%, rgba(230,0,18,0.1) 66%, transparent 78%)'
                : `radial-gradient(circle, ${theme.accent.glow} 0%, rgba(255,175,36,0.38) 38%, transparent 76%)`
              : theme.modal.standardAura,
          }}
        />

        {isJackpot && (
          <>
            <div
              className="absolute w-[880px] h-[880px] rounded-full opacity-38 RS-spin-slow"
              style={{
                background:
                  'repeating-conic-gradient(from 0deg, rgba(255,60,40,0.55) 0deg 9deg, transparent 9deg 24deg, rgba(255,212,110,0.48) 24deg 31deg, transparent 31deg 45deg)',
                maskImage: 'radial-gradient(circle, black 12%, transparent 66%)',
                WebkitMaskImage: 'radial-gradient(circle, black 12%, transparent 66%)',
              }}
            />

            <div
              className="absolute w-[640px] h-[640px] rounded-full opacity-30 RS-spin-reverse-slow"
              style={{
                background:
                  'repeating-conic-gradient(from 15deg, rgba(255,245,215,0.52) 0deg 4deg, transparent 4deg 30deg)',
                maskImage: 'radial-gradient(circle, black 16%, transparent 62%)',
                WebkitMaskImage: 'radial-gradient(circle, black 16%, transparent 62%)',
              }}
            />
          </>
        )}
      </div>

      {/* 2. 3D Sculpted Forged-Metal Trophy Slab Card */}
      <div className="relative w-full max-w-[460px] my-auto pt-10 animate-trophyReveal">
        <div
          className="relative rounded-2xl p-[2px]"
          style={{
            background: isJackpot
              ? isClassic
                ? 'linear-gradient(145deg, #ffe59e 0%, #ff3341 28%, #3a3833 58%, #e6b43c 85%, #fff2c6 100%)'
                : `linear-gradient(145deg, #ffe59e 0%, ${theme.accent.hi} 28%, #3a3833 58%, #e6b43c 85%, #fff2c6 100%)`
              : theme.modal.standardRim,
            boxShadow: isJackpot
              ? `0 38px 95px rgba(0,0,0,0.96), 0 0 80px ${
                  isClassic ? 'rgba(230,0,18,0.46)' : theme.accent.glow
                }, 0 0 34px rgba(230,180,60,0.32)`
              : `0 34px 80px rgba(0,0,0,0.94), 0 0 42px ${
                  isClassic ? 'rgba(230,0,18,0.25)' : theme.accent.glow
                }`,
          }}
        >
          <div
            className="relative rounded-[14px] px-6 pt-16 pb-6 overflow-hidden"
            style={{
              background: isClassic
                ? isJackpot
                  ? 'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(230,0,18,0.36) 0%, rgba(255,175,45,0.14) 44%, transparent 76%), linear-gradient(175deg, #24211f 0%, #131211 46%, #090908 100%)'
                  : theme.modal.cardSurface
                : theme.modal.cardSurface,
              boxShadow:
                'inset 0 1px 1px rgba(255,255,255,0.35), inset 0 -12px 28px rgba(0,0,0,0.85)',
            }}
          >
            <div
              aria-hidden="true"
              className="RS-sheen-sweep pointer-events-none absolute inset-y-0 left-0 w-36 bg-gradient-to-r from-transparent via-white/[0.11] to-transparent"
            />

            <div
              className="pointer-events-none absolute inset-2.5 rounded-[10px] border"
              style={{
                borderColor: isJackpot
                  ? 'rgba(255, 216, 138, 0.28)'
                  : `${theme.panel.borderColor}66`,
              }}
            />

            {/* 4 Theme-Specific Architectural Corner Ornaments / Bolts */}
            <ThemePanelCorners
              styleType={theme.panel.cornerStyle}
              color={theme.panel.cornerColor}
              size="md"
            />

            {/* Giant Outlined Ghost Watermark Typography */}
            <div
              aria-hidden="true"
              className={`${
                isJackpot ? 'RS-ghost-stroke-gold' : 'RS-ghost-stroke'
              } pointer-events-none absolute top-11 inset-x-0 text-center font-mecha italic font-bold text-[74px] sm:text-[86px] leading-none tracking-wider`}
            >
              {isJackpot ? 'JACKPOT' : isRetry ? 'BONUS' : 'REWARD'}
            </div>

            {/* Top Serial & Timestamp Telemetry Ribbon */}
            <div className="relative flex items-center justify-center mb-4">
              <div
                className={`inline-flex items-center gap-2.5 rounded-full border bg-black/65 px-3.5 py-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_6px_16px_rgba(0,0,0,0.6)] ${
                  isJackpot ? 'border-[#ffd88a]/35' : 'border-white/20'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={
                    isJackpot
                      ? { backgroundColor: '#ffd166', boxShadow: '0 0 8px #ffd166' }
                      : {
                          backgroundColor: isClassic ? '#ff3341' : theme.accent.hi,
                          boxShadow: `0 0 8px ${isClassic ? '#ff3341' : theme.accent.hi}`,
                        }
                  }
                />
                <MixedMotorsportText
                  text={winData.record.displayTitle}
                  className={`text-xs font-black whitespace-nowrap ${
                    isJackpot ? 'text-[#ffd88a]' : 'text-[#f2efe9]'
                  }`}
                />
                <span className="text-white/20">|</span>
                <span className="font-tech text-[11px] text-[#a3a097] whitespace-nowrap">
                  {winData.record.spinTimeFormatted}
                </span>
              </div>
            </div>

            {/* Expressive Kicker Label */}
            <div className="relative text-center mb-1.5">
              <span
                className="font-mecha italic font-bold text-[10px] sm:text-xs tracking-[0.14em] sm:tracking-[0.24em] whitespace-nowrap"
                style={
                  isJackpot
                    ? {
                        color: '#ffd88a',
                        filter: 'drop-shadow(0 0 12px rgba(230,180,60,0.65))',
                      }
                    : {
                        color: isClassic ? '#ff5964' : theme.accent.badgeText,
                        filter: `drop-shadow(0 0 10px ${theme.accent.glow})`,
                      }
                }
              >
                {isJackpot
                  ? theme.copy.modalJackpotKicker
                  : isRetry
                    ? '/// BONUS SPIN · 好運加碼 ///'
                    : theme.copy.modalRewardKicker}
              </span>
            </div>

            {/* HERO 3D EXTRUDED METALLIC PRIZE HEADLINE */}
            <div className="relative text-center my-2 px-1">
              <h2
                className={`${
                  isJackpot ? 'RS-jackpot-text' : 'RS-silver-3d'
                } inline-block max-w-full -skew-x-6 font-black tracking-wide leading-[1.2] px-3 py-1 break-words ${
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
              <span
                className="pointer-events-none absolute inset-y-2.5 left-1.5 w-1 rounded-full"
                style={{
                  background: isJackpot
                    ? `linear-gradient(180deg, #ffd88a 0%, ${theme.accent.main} 55%, ${theme.accent.ledge} 100%)`
                    : `linear-gradient(180deg, #f2efe9 0%, ${theme.accent.main} 55%, ${theme.accent.ledge} 100%)`,
                }}
              />
              <span
                className="pointer-events-none absolute inset-y-2.5 right-1.5 w-1 rounded-full"
                style={{
                  background: isJackpot
                    ? `linear-gradient(180deg, #ffd88a 0%, ${theme.accent.main} 55%, ${theme.accent.ledge} 100%)`
                    : `linear-gradient(180deg, #f2efe9 0%, ${theme.accent.main} 55%, ${theme.accent.ledge} 100%)`,
                }}
              />

              <div className="font-mecha italic text-[10px] tracking-[0.1em] sm:tracking-[0.22em] text-white/60 uppercase mb-1 whitespace-nowrap">
                {theme.copy.modalVoucherLabel}
              </div>
              <div className="text-base sm:text-lg font-bold text-[#f7f4ed] tracking-wide leading-snug px-2 [overflow-wrap:anywhere]">
                <MixedMotorsportText text={winData.prize.description || winData.prize.label} />
              </div>
            </div>

            {/* 3D Extruded Mechanical Redemption Trigger Button (with 1.2s Anti-Accidental-Tap Guard) */}
            <button
              type="button"
              disabled={!canDismiss}
              onClick={() => {
                if (!canDismiss) return;
                onClose();
              }}
              className={`group relative w-full rounded-xl px-6 py-4 overflow-hidden transition-all duration-150 select-none whitespace-nowrap ${
                !canDismiss
                  ? 'bg-gradient-to-b from-[#2f2e2b] to-[#1c1b19] text-[#c7c3b8] border-t border-white/15 shadow-[0_4px_0_#0d0d0c] cursor-wait'
                  : 'cursor-pointer border-t border-white/45 hover:brightness-110 active:translate-y-[4px]'
              }`}
              style={
                canDismiss
                  ? {
                      background: theme.button.gradient,
                      color: theme.button.textColor,
                      boxShadow: `0 6px 0 ${theme.button.ledge}, 0 16px 32px ${theme.button.glow}, inset 0 1px 1px rgba(255,255,255,0.5)`,
                    }
                  : undefined
              }
            >
              {canDismiss && (
                <span
                  aria-hidden="true"
                  className="RS-sheen-sweep pointer-events-none absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                />
              )}
              <span className="relative flex items-center justify-center gap-3 text-base sm:text-lg font-black tracking-widest drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)] whitespace-nowrap">
                {!canDismiss ? (
                  <>
                    <ShieldCheck className="w-5 h-5 text-[#ffd88a] shrink-0" />
                    <span className="-skew-x-6 inline-block whitespace-nowrap">
                      請確認開獎結果...
                    </span>
                  </>
                ) : isRetry ? (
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

        {/* 3. Top Trophy Crest (Theme-Specific Winged / Cloud / Holly / Bat / Rose Filigree Crest) */}
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-64 h-28 flex items-center justify-center">
          {(isJackpot || !isClassic) && (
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
                  <stop offset="0%" stopColor={theme.accent.hi} />
                  <stop offset="50%" stopColor={theme.accent.main} />
                  <stop offset="100%" stopColor={theme.accent.ledge} />
                </linearGradient>
              </defs>

              {theme.id === 'lunar-gold' || theme.id === 'mid-autumn' ? (
                <>
                  {/* Auspicious Golden Clouds Flanking Medallion */}
                  <path
                    d="M14,52 C14,38 30,34 38,44 C45,28 68,30 74,45 L74,60 H22 C16,60 14,56 14,52 Z"
                    fill="url(#wingGoldGrad)"
                  />
                  <path
                    d="M246,52 C246,38 230,34 222,44 C215,28 192,30 186,45 L186,60 H238 C244,60 246,56 246,52 Z"
                    fill="url(#wingGoldGrad)"
                  />
                </>
              ) : theme.id === 'winter-alpine' ? (
                <>
                  {/* Festive Golden Ribbon Tails & Holly Leaves */}
                  <polygon points="18,36 78,42 74,58 28,56 36,46" fill="url(#wingRedGrad)" stroke="#fde68a" strokeWidth="1.2" />
                  <polygon points="242,36 182,42 186,58 232,56 224,46" fill="url(#wingRedGrad)" stroke="#fde68a" strokeWidth="1.2" />
                  <circle cx="76" cy="48" r="5" fill="#10b981" />
                  <circle cx="184" cy="48" r="5" fill="#10b981" />
                </>
              ) : theme.id === 'phantom-halloween' ? (
                <>
                  {/* Spread Gothic Bat Wings */}
                  <path
                    d="M10,30 Q46,24 80,44 L76,62 Q58,54 46,62 Q34,52 18,58 Q22,42 10,30 Z"
                    fill="#2e1065"
                    stroke="#ff8533"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M250,30 Q214,24 180,44 L184,62 Q202,54 214,62 Q226,52 242,58 Q238,42 250,30 Z"
                    fill="#2e1065"
                    stroke="#ff8533"
                    strokeWidth="1.5"
                  />
                </>
              ) : theme.id === 'valentine-rose' ? (
                <>
                  {/* Romantic Rose-Gold Scroll Wings & Mini Hearts */}
                  <path
                    d="M20,46 C36,28 60,32 78,46 C60,58 38,60 20,46 Z"
                    fill="url(#wingRedGrad)"
                    stroke="#fff1f2"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M240,46 C224,28 200,32 182,46 C200,58 222,60 240,46 Z"
                    fill="url(#wingRedGrad)"
                    stroke="#fff1f2"
                    strokeWidth="1.2"
                  />
                </>
              ) : (
                <>
                  <polygon points="8,24 82,34 76,43 18,35" fill="url(#wingGoldGrad)" />
                  <polygon points="18,39 80,47 74,55 28,49" fill="url(#wingRedGrad)" />
                  <polygon points="32,53 78,59 73,66 42,62" fill="url(#wingGoldGrad)" />
                  <polygon points="252,24 178,34 184,43 242,35" fill="url(#wingGoldGrad)" />
                  <polygon points="242,39 180,47 186,55 232,49" fill="url(#wingRedGrad)" />
                  <polygon points="228,53 182,59 187,66 218,62" fill="url(#wingGoldGrad)" />
                </>
              )}
            </svg>
          )}

          <div
            className={`RS-pulse-ring absolute w-24 h-24 rounded-full border-2 ${
              isJackpot ? 'border-[#ffd88a]/65' : 'border-white/30'
            }`}
          />

          <div
            className="relative w-24 h-24 rounded-full p-[3px] flex items-center justify-center"
            style={{
              background: isJackpot
                ? 'linear-gradient(145deg, #fff5cf 0%, #e6b43c 45%, #6e4c06 80%, #ffe599 100%)'
                : 'linear-gradient(145deg, #ffffff 0%, #b8b4aa 45%, #3d3c38 82%, #e6dfd1 100%)',
              boxShadow: isJackpot
                ? `0 14px 28px rgba(0,0,0,0.9), 0 0 32px ${theme.accent.glow}`
                : `0 14px 26px rgba(0,0,0,0.88), 0 0 22px ${theme.accent.glow}`,
            }}
          >
            <div
              className="relative w-full h-full rounded-full border-2 border-black/80 flex items-center justify-center overflow-hidden"
              style={{
                background: isClassic
                  ? `radial-gradient(circle at 35% 28%, #ff6b75 0%, ${jewelColor} 48%, #1c0305 100%)`
                  : `radial-gradient(circle at 35% 28%, ${theme.accent.hi} 0%, ${jewelColor} 48%, #110d10 100%)`,
                boxShadow:
                  'inset 0 3px 6px rgba(255,255,255,0.5), inset 0 -6px 12px rgba(0,0,0,0.75)',
              }}
            >
              <div
                className="absolute -top-3 inset-x-2 h-9 rounded-full opacity-45"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.9) 0%, transparent 100%)',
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
