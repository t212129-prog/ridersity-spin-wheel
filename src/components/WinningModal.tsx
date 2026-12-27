'use client';

import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { ArrowRight, Crown, RotateCw, ShieldCheck } from 'lucide-react';
import { MixedMotorsportText } from './MixedMotorsportText';
import { getPrize3DAssetUrl } from './PrizeIcon';
import { getThemeModalStageMeta } from './ThemeStageBackdrop';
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
  const stageMeta = getThemeModalStageMeta(theme.id);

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
        particleCount: 52,
        spread: 70,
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
  const useEditorialSerif =
    theme.id === 'winter-alpine' ||
    theme.id === 'mid-autumn' ||
    theme.id === 'valentine-rose' ||
    theme.id === 'lunar-gold';

  const prize3DUrl = getPrize3DAssetUrl(winData.prize.iconKey);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-5 bg-black/82 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      {/* Ambient Volumetric Backlight Halo */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden">
        <div
          className="w-[620px] h-[620px] rounded-full blur-3xl opacity-65"
          style={{
            background: isJackpot
              ? `radial-gradient(circle, ${
                  theme.accent.glow || 'rgba(245, 184, 65, 0.45)'
                } 0%, rgba(255,195,45,0.42) 42%, transparent 76%)`
              : theme.modal.standardAura,
          }}
        />
      </div>

      {/* Seamless 3D Showcase Celebration Card */}
      <div className="relative w-full max-w-[468px] my-auto animate-trophyReveal">
        <div
          className="relative rounded-[22px] sm:rounded-[26px] p-[2.5px] overflow-hidden"
          style={{
            background: isJackpot
              ? 'linear-gradient(145deg, #fff8dc 0%, #f5b841 32%, #e60012 65%, #fde68a 100%)'
              : stageMeta.rimGradient,
            boxShadow: `0 36px 90px rgba(0,0,0,0.88), 0 0 50px ${
              theme.accent.glow || 'rgba(214, 168, 90, 0.28)'
            }`,
          }}
        >
          <div
            className="relative rounded-[20px] sm:rounded-[24px] overflow-hidden"
            style={{
              background: `linear-gradient(180deg, ${stageMeta.floorBlendHex} 0%, ${stageMeta.floorEndHex} 100%)`,
            }}
          >
            {/* ==============================================================
                UPPER ZONE: Full-Bleed Nano Banana 3D Podium Showcase Diorama
               ============================================================== */}
            <div className="relative aspect-[16/9] w-full overflow-hidden select-none">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={stageMeta.artUrl}
                alt=""
                decoding="async"
                fetchPriority="high"
                className="w-full h-full object-cover object-center scale-[1.01]"
              />

              {/* Subtle Top Vignette for Crisp Serial Badge Legibility */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-16"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(0,0,0,0.52) 0%, rgba(0,0,0,0) 100%)',
                }}
              />

              {/* Single Non-Duplicated Serial & Timestamp Studio Glass Pill */}
              <div className="absolute top-2.5 sm:top-3 inset-x-3 flex items-center justify-between gap-2 z-10">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/52 backdrop-blur-md px-2.5 sm:px-3 py-1 shadow-md">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{
                      backgroundColor:
                        isJackpot || isRetry ? '#fde047' : '#4ade80',
                    }}
                  />
                  <span className="text-[11px] sm:text-xs font-black text-white whitespace-nowrap">
                    {winData.record.displayTitle}
                  </span>
                </span>

                <span className="rounded-full border border-white/20 bg-black/48 backdrop-blur-md px-2.5 py-1 font-tech text-[10px] sm:text-[11px] text-white/90 shadow-md whitespace-nowrap">
                  {winData.record.spinTimeFormatted}
                </span>
              </div>

              {/* 3D Transparent Prize Object Standing Directly on the 3D Stage Podium */}
              <div
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 z-10 flex flex-col items-center justify-end"
                style={{ bottom: stageMeta.prizeBottomPct }}
              >
                {isJackpot && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 -m-4 rounded-full blur-xl opacity-80"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(254,240,138,0.65) 0%, rgba(245,158,11,0.18) 60%, transparent 78%)',
                    }}
                  />
                )}

                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={prize3DUrl}
                  alt={winData.prize.label}
                  decoding="async"
                  className="relative z-10 w-[94px] h-[94px] sm:w-[118px] sm:h-[118px] object-contain drop-shadow-[0_14px_18px_rgba(0,0,0,0.62)]"
                />

                {/* Physical Contact Shadow Grounding the 3D Object onto the Podium Top */}
                <span
                  aria-hidden="true"
                  className="-mt-2.5 w-16 sm:w-20 h-3 rounded-full bg-black/60 blur-[4px]"
                />
              </div>

              {/* Seamless Floor Melt into Lower Card Body */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-16"
                style={{
                  background: `linear-gradient(180deg, rgba(0,0,0,0) 0%, ${stageMeta.floorBlendHex} 96%)`,
                }}
              />
            </div>

            {/* ==============================================================
                LOWER ZONE: Editorial Typography & Clean Redemption Plaque
               ============================================================== */}
            <div className="relative px-4 sm:px-6 pt-0.5 pb-5 sm:pb-6">
              {!theme.isFlatPoster && (
                <div
                  aria-hidden="true"
                  className="RS-sheen-sweep pointer-events-none absolute inset-y-0 left-0 w-36 bg-gradient-to-r from-transparent via-white/[0.09] to-transparent"
                />
              )}

              {/* Expressive Kicker */}
              <div className="relative flex items-center justify-center gap-1.5 text-center mb-1">
                {isJackpot && (
                  <Crown className="w-3.5 h-3.5 text-[#fde047] shrink-0" />
                )}
                <span
                  className={`${
                    isClassic ? 'font-mecha italic' : ''
                  } font-bold text-xs tracking-[0.14em] whitespace-nowrap`}
                  style={{
                    color: isJackpot
                      ? '#fde047'
                      : theme.id === 'winter-alpine'
                        ? '#e6be74'
                        : theme.id === 'cyber-neon'
                          ? '#00f5d4'
                          : theme.id === 'phantom-halloween'
                            ? '#bef264'
                            : theme.id === 'valentine-rose'
                              ? '#fecdd3'
                              : '#fef08a',
                  }}
                >
                  {isJackpot
                    ? theme.copy.modalJackpotKicker
                    : isRetry
                      ? '好運加碼 · 免費再轉一次'
                      : theme.copy.modalRewardKicker}
                </span>
              </div>

              {/* HERO PRIZE HEADLINE */}
              <div className="relative text-center my-1.5 px-1">
                <h2
                  className={`${
                    useEditorialSerif && theme.id !== 'lunar-gold'
                      ? 'font-serif-tc '
                      : ''
                  }${
                    theme.id === 'winter-alpine'
                      ? 'text-[#f5ecdc] drop-shadow-[0_4px_14px_rgba(0,0,0,0.45)]'
                      : theme.id === 'lunar-gold'
                        ? 'RS-lunar-3d-title font-serif-tc'
                        : isJackpot
                          ? 'RS-jackpot-text'
                          : isClassic
                            ? 'RS-silver-3d -skew-x-6'
                            : 'text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.45)]'
                  } inline-block max-w-full font-black tracking-wide leading-[1.2] px-2 py-0.5 break-words ${
                    winData.prize.label.length > 11
                      ? 'text-xl sm:text-[27px]'
                      : winData.prize.label.length > 6
                        ? 'text-2xl sm:text-[34px]'
                        : 'text-[28px] sm:text-[42px]'
                  }`}
                >
                  <MixedMotorsportText text={winData.prize.label} />
                </h2>
              </div>

              {/* Clean Unified Boutique Redemption Plaque (Zero Truncated Stubs, Zero Fake Notches) */}
              <div
                className={`relative mt-3 mb-4 sm:mb-5 rounded-2xl px-4 sm:px-5 py-3.5 text-center transition ${
                  stageMeta.plaqueLight
                    ? 'bg-gradient-to-b from-[#fffdf8] to-[#f8eedb] text-[#33120d] border border-[#e8c47a] shadow-[0_12px_28px_rgba(0,0,0,0.28),inset_0_1px_0_#ffffff]'
                    : 'bg-gradient-to-b from-white/[0.08] to-black/45 text-[#f7f4ed] border border-white/18 shadow-[0_12px_28px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-md'
                }`}
              >
                <div
                  className={`${
                    useEditorialSerif ? 'font-serif-tc ' : ''
                  }text-[15px] sm:text-lg font-black tracking-wide leading-snug [overflow-wrap:anywhere]`}
                >
                  <MixedMotorsportText
                    text={winData.prize.description || winData.prize.label}
                  />
                </div>

                <div
                  className={`mt-2 pt-2 border-t flex items-center justify-center gap-1.5 text-[11px] font-bold tracking-wider ${
                    stageMeta.plaqueLight
                      ? 'border-[#8c5a2b]/18 text-[#6e3b1e]'
                      : 'border-white/12 text-white/65'
                  }`}
                >
                  {isRetry ? (
                    <>
                      <RotateCw className="w-3.5 h-3.5 shrink-0 opacity-85" />
                      <span className="whitespace-nowrap">
                        免費加碼不扣名額 · 請直接點擊下方再轉一次
                      </span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0 opacity-85" />
                      <span className="whitespace-nowrap">
                        門市櫃檯現場核銷憑證 · 限當場出示兌領
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Sculpted Glossy CTA Button (with 1.2s Anti-Accidental-Tap Guard) */}
              <button
                type="button"
                disabled={!canDismiss}
                onClick={() => {
                  if (!canDismiss) return;
                  onClose();
                }}
                className={`group relative w-full ${
                  theme.button.pillRadius ? 'rounded-full' : 'rounded-xl'
                } px-4 sm:px-6 py-3.5 sm:py-4 overflow-hidden transition-all duration-150 select-none whitespace-nowrap ${
                  !canDismiss
                    ? 'bg-black/45 text-white/70 border border-white/15 cursor-wait'
                    : 'cursor-pointer border-t border-white/55 hover:brightness-108 active:translate-y-[3px]'
                }`}
                style={
                  canDismiss
                    ? {
                        background: theme.button.gradient,
                        color: theme.button.textColor,
                        boxShadow: `0 5px 0 ${theme.button.ledge}, 0 14px 28px ${
                          theme.button.glow || 'rgba(0,0,0,0.35)'
                        }, inset 0 1.5px 1px rgba(255,255,255,0.45)`,
                      }
                    : undefined
                }
              >
                <span className="relative flex items-center justify-center gap-2 sm:gap-3 text-[15px] sm:text-lg font-black tracking-wider sm:tracking-widest whitespace-nowrap">
                  {!canDismiss ? (
                    <>
                      <ShieldCheck className="w-5 h-5 shrink-0" />
                      <span className="whitespace-nowrap">請確認開獎結果...</span>
                    </>
                  ) : isRetry ? (
                    <>
                      <RotateCw className="w-5 h-5 shrink-0" />
                      <span className="whitespace-nowrap">好運加碼 · 免費再轉一次</span>
                    </>
                  ) : (
                    <>
                      <span className="whitespace-nowrap">現場核銷完成 · 下一位</span>
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform shrink-0" />
                    </>
                  )}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
