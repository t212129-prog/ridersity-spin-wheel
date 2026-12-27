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
  const flatPoster = theme.isFlatPoster;
  const lightCard = theme.isLightCard;
  const useEditorialSerif =
    theme.id === 'winter-alpine' ||
    theme.id === 'mid-autumn' ||
    theme.id === 'valentine-rose' ||
    theme.id === 'lunar-gold';

  const ticketNotchFill = isClassic
    ? '#131312'
    : theme.id === 'lunar-gold'
      ? '#b31d19'
      : theme.id === 'cyber-neon'
        ? '#0f0c30'
        : theme.id === 'summer-apex'
          ? '#056d9f'
          : theme.id === 'winter-alpine'
            ? '#5b1318'
            : theme.id === 'phantom-halloween'
              ? '#2b074c'
              : theme.id === 'mid-autumn'
                ? '#11274e'
                : '#be173f';

  const rawColor = winData.prize.color;
  const jewelColor = isLightHex(rawColor) ? theme.accent.main : rawColor;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      {/* Backlight Aura */}
      {!flatPoster && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden">
          <div
            className="w-[620px] h-[620px] rounded-full blur-3xl opacity-65"
            style={{
              background: isJackpot
                ? isClassic
                  ? 'radial-gradient(circle, rgba(230,0,18,0.66) 0%, rgba(255,175,36,0.38) 38%, rgba(230,0,18,0.1) 66%, transparent 78%)'
                  : `radial-gradient(circle, ${theme.accent.glow} 0%, rgba(255,195,45,0.42) 42%, transparent 76%)`
                : theme.modal.standardAura,
            }}
          />
        </div>
      )}

      {/* Modal Card */}
      <div className="relative w-full max-w-[460px] my-auto pt-8 sm:pt-10 animate-trophyReveal">
        <div
          className={`relative ${
            flatPoster ? 'rounded-2xl p-[3px]' : 'rounded-2xl sm:rounded-3xl p-[3px]'
          }`}
          style={{
            background: flatPoster
              ? '#ebe1cf'
              : isJackpot && isClassic
                ? 'linear-gradient(145deg, #ffe59e 0%, #ff3341 28%, #3a3833 58%, #e6b43c 85%, #fff2c6 100%)'
                : theme.modal.standardRim,
            boxShadow: flatPoster
              ? '0 24px 60px rgba(0,0,0,0.55)'
              : `0 34px 85px rgba(0,0,0,0.85), 0 0 48px ${theme.accent.glow}`,
          }}
        >
          <div
            className={`relative ${
              flatPoster ? 'rounded-[13px]' : 'rounded-[13px] sm:rounded-[21px]'
            } px-4 sm:px-6 pt-12 sm:pt-16 pb-5 sm:pb-6 overflow-hidden`}
            style={{
              background:
                isJackpot && isClassic
                  ? 'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(230,0,18,0.36) 0%, rgba(255,175,45,0.14) 44%, transparent 76%), linear-gradient(175deg, #24211f 0%, #131211 46%, #090908 100%)'
                  : theme.modal.cardSurface,
            }}
          >
            {!flatPoster && (
              <div
                aria-hidden="true"
                className="RS-sheen-sweep pointer-events-none absolute inset-y-0 left-0 w-36 bg-gradient-to-r from-transparent via-white/[0.12] to-transparent"
              />
            )}

            <ThemePanelCorners
              styleType={theme.panel.cornerStyle}
              color={theme.panel.cornerColor}
              size="md"
            />

            {theme.copy.scriptKicker && (
              <div className="relative text-center -mt-2 mb-1">
                <span className="font-script text-2xl text-white/90 inline-block -rotate-2">
                  {theme.copy.scriptKicker}
                </span>
              </div>
            )}

            {/* Top Serial & Timestamp Pill */}
            <div className="relative flex items-center justify-center mb-2.5 sm:mb-3">
              <div
                className={`max-w-full inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-2xl sm:rounded-full border px-2.5 sm:px-3.5 py-1 ${
                  flatPoster
                    ? 'border-[#ebe1cf]/50 bg-[#470d11]'
                    : 'border-white/25 bg-black/35'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: isJackpot ? '#fde047' : '#ffffff',
                    }}
                  />
                  <span className="text-[11px] sm:text-xs font-black text-white whitespace-nowrap">
                    {winData.record.displayTitle}
                  </span>
                </span>
                <span className="hidden sm:inline text-white/30">|</span>
                <span className="font-tech text-[10px] sm:text-[11px] text-white/75 whitespace-nowrap">
                  {winData.record.spinTimeFormatted}
                </span>
              </div>
            </div>

            {/* Expressive Kicker Label */}
            <div className="relative text-center mb-1.5">
              <span
                className={`${
                  isClassic ? 'font-mecha italic' : ''
                } font-bold text-xs tracking-[0.14em] whitespace-nowrap`}
                style={{
                  color: isJackpot
                    ? '#fef08a'
                    : flatPoster
                      ? '#d6a85a'
                      : theme.id === 'cyber-neon'
                        ? '#00f5d4'
                        : theme.id === 'phantom-halloween'
                          ? '#a3e635'
                          : theme.id === 'valentine-rose'
                            ? '#ffe4e6'
                            : '#fef08a',
                }}
              >
                {isJackpot
                  ? theme.copy.modalJackpotKicker
                  : isRetry
                    ? 'BONUS · 好運加碼免費再轉'
                    : theme.copy.modalRewardKicker}
              </span>
            </div>

            {/* HERO PRIZE HEADLINE */}
            <div className="relative text-center my-2 px-1">
              <h2
                className={`${
                  useEditorialSerif && theme.id !== 'lunar-gold' ? 'font-serif-tc ' : ''
                }${
                  flatPoster
                    ? 'text-[#ebe1cf]'
                    : theme.id === 'lunar-gold'
                      ? 'RS-lunar-3d-title font-serif-tc'
                      : isJackpot
                        ? 'RS-jackpot-text'
                        : isClassic
                          ? 'RS-silver-3d -skew-x-6'
                          : 'text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.35)]'
                } inline-block max-w-full font-black tracking-wide leading-[1.2] px-2 sm:px-3 py-1 break-words ${
                  winData.prize.label.length > 11
                    ? 'text-xl sm:text-[27px]'
                    : winData.prize.label.length > 6
                      ? 'text-2xl sm:text-[34px]'
                      : 'text-[28px] sm:text-[46px]'
                }`}
              >
                <MixedMotorsportText text={winData.prize.label} />
              </h2>
            </div>

            {/* Perforated Boutique Redemption Ticket (Physical Die-Cut Notches + Tear Line + Watermark Seal) */}
            <div
              className={`relative mt-3.5 sm:mt-4 mb-4 sm:mb-6 rounded-2xl overflow-hidden text-left ${
                flatPoster
                  ? 'bg-[#ebe1cf] text-[#3b1512] border border-[#d6a85a]'
                  : lightCard
                    ? 'bg-gradient-to-b from-[#fffdf7] to-[#fff5e0] text-[#3b1512] border-2 border-[#f6cf78] shadow-[0_10px_26px_rgba(0,0,0,0.18)]'
                    : 'border border-white/20 bg-gradient-to-b from-black/55 to-black/75 text-[#f7f4ed] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
              }`}
            >
              {/* Oversized Subtle Watermark Emblem */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-3 -bottom-3 opacity-[0.07] rotate-[-10deg]"
              >
                <PrizeIcon
                  iconKey={winData.prize.iconKey}
                  size={76}
                  color={flatPoster || lightCard ? '#3b1512' : '#ffffff'}
                />
              </div>

              {/* Upper Stub Row above Perforated Tear Line */}
              <div
                className={`relative px-4 pt-2.5 pb-2 border-b border-dashed flex items-center justify-between gap-2 ${
                  flatPoster || lightCard
                    ? 'border-[#8c5a2b]/30 bg-black/[0.025]'
                    : 'border-white/20 bg-white/[0.03]'
                }`}
              >
                <span
                  className={`font-tech text-[10px] tracking-[0.12em] uppercase truncate ${
                    flatPoster || lightCard ? 'text-black/60 font-bold' : 'text-white/65'
                  }`}
                >
                  {theme.copy.modalVoucherLabel}
                </span>
                <span
                  className={`font-tech text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 whitespace-nowrap ${
                    flatPoster || lightCard
                      ? 'bg-black/[0.07] text-black/75'
                      : 'bg-white/12 text-white/85'
                  }`}
                >
                  {winData.record.displayTitle}
                </span>

                {/* Left & Right Circular Die-Cut Ticket Punch Notches */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -left-2.5 -bottom-[9px] w-4.5 h-4.5 rounded-full border ${
                    flatPoster
                      ? 'border-[#d6a85a]'
                      : lightCard
                        ? 'border-[#f6cf78]'
                        : 'border-white/20'
                  }`}
                  style={{ backgroundColor: ticketNotchFill }}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -right-2.5 -bottom-[9px] w-4.5 h-4.5 rounded-full border ${
                    flatPoster
                      ? 'border-[#d6a85a]'
                      : lightCard
                        ? 'border-[#f6cf78]'
                        : 'border-white/20'
                  }`}
                  style={{ backgroundColor: ticketNotchFill }}
                />
              </div>

              {/* Lower Main Redemption Body */}
              <div className="relative px-5 pt-3.5 pb-3 text-center">
                <div
                  className={`${
                    useEditorialSerif ? 'font-serif-tc ' : ''
                  }text-sm sm:text-lg font-black tracking-wide leading-snug [overflow-wrap:anywhere]`}
                >
                  <MixedMotorsportText
                    text={winData.prize.description || winData.prize.label}
                  />
                </div>
                <div
                  className={`mt-2 font-tech text-[9px] tracking-[0.18em] uppercase ${
                    flatPoster || lightCard ? 'text-black/45' : 'text-white/45'
                  }`}
                >
                  COUNTER VERIFIED · 限當場出示核銷兌領
                </div>
              </div>
            </div>

            {/* Redemption Trigger Button (with 1.2s Anti-Accidental-Tap Guard) */}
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
                  : flatPoster
                    ? 'cursor-pointer border-2 border-[#ebe1cf] hover:brightness-110 active:translate-y-[2px]'
                    : 'cursor-pointer border-t border-white/50 hover:brightness-108 active:translate-y-[4px]'
              }`}
              style={
                canDismiss
                  ? {
                      background: theme.button.gradient,
                      color: theme.button.textColor,
                      boxShadow: flatPoster
                        ? 'none'
                        : `0 6px 0 ${theme.button.ledge}, 0 14px 28px ${theme.button.glow}`,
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

        {/* Top Medallion Crest */}
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-48 sm:w-56 h-20 sm:h-26 flex items-center justify-center">
          <div
            className="relative w-18 h-18 sm:w-22 sm:h-22 rounded-full p-[3px] flex items-center justify-center"
            style={{
              background: flatPoster
                ? '#ebe1cf'
                : theme.id === 'classic' ||
                    theme.id === 'lunar-gold' ||
                    theme.id === 'mid-autumn' ||
                    isJackpot
                  ? 'linear-gradient(145deg, #fff8dc 0%, #fbbf24 50%, #d97706 100%)'
                  : theme.modal.standardRim,
              boxShadow: flatPoster
                ? 'none'
                : `0 14px 28px rgba(0,0,0,0.48), 0 0 22px ${theme.accent.glow}`,
            }}
          >
            <div
              className="relative w-full h-full rounded-full flex items-center justify-center overflow-hidden shadow-inner"
              style={{
                background: flatPoster ? '#1f4e3d' : jewelColor,
              }}
            >
              <PrizeIcon
                iconKey={winData.prize.iconKey}
                size={34}
                color="#ffffff"
                className="sm:scale-115"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
