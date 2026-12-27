'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Crown, Sparkles } from 'lucide-react';
import { MixedMotorsportText } from './MixedMotorsportText';
import { PrizeIcon } from './PrizeIcon';
import { ThemePanelCorners } from './ThemePanelChrome';
import { getThemeConfig } from '@/lib/themes';
import type { PublicCampaignItem, PublicTickerItem, ThemeId } from '@/lib/types';

interface WinnerTickerProps {
  items: PublicTickerItem[];
  prizes?: PublicCampaignItem['prizes'];
  featuredPrizes?: string[];
  themeId?: ThemeId;
}

function splitKnightDisplayTitle(title: string): { prefix: string; code: string } {
  const match = title.trim().match(/^(.*?)\s*(#\d+)$/);
  if (!match) {
    return { prefix: title.trim(), code: '' };
  }
  return { prefix: match[1].trim(), code: match[2] };
}

export function WinnerTicker({
  items,
  prizes = [],
  featuredPrizes = [],
  themeId = 'classic',
}: WinnerTickerProps) {
  const theme = getThemeConfig(themeId);
  const isClassic = theme.id === 'classic';
  const lightCard = theme.isLightCard;
  const flatPoster = theme.isFlatPoster;

  const viewportRef = useRef<HTMLDivElement>(null);
  const primaryListRef = useRef<HTMLDivElement>(null);
  const [shouldScroll, setShouldScroll] = useState(false);

  const showcasePrizes = useMemo(() => {
    const nonRetry = prizes
      .map((p, idx) => ({ ...p, displayNo: idx + 1 }))
      .filter((p) => p.iconKey !== 'retry' && !p.label.includes('再轉'));

    return nonRetry.sort((a, b) => {
      if (a.isAvailable !== b.isAvailable) return a.isAvailable ? -1 : 1;
      if (a.isJackpot !== b.isJackpot) return a.isJackpot ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });
  }, [prizes]);

  const activeRowCount = items.length > 0 ? items.length : showcasePrizes.length;

  useEffect(() => {
    const vp = viewportRef.current;
    const list = primaryListRef.current;
    if (!vp || !list || activeRowCount < 2) {
      setShouldScroll(false);
      return;
    }

    const checkOverflow = () => {
      if (!viewportRef.current || !primaryListRef.current) return;
      const vpH = viewportRef.current.clientHeight;
      const singleCopyH = primaryListRef.current.offsetHeight;
      setShouldScroll(vpH > 0 && singleCopyH > vpH + 2);
    };

    checkOverflow();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(checkOverflow);
      ro.observe(vp);
      ro.observe(list);
      return () => ro.disconnect();
    }
  }, [items, showcasePrizes, activeRowCount]);

  const renderWinnerRows = (keyPrefix: string) =>
    items.map((item, idx) => {
      const { prefix, code } = splitKnightDisplayTitle(item.displayTitle);
      return (
        <div
          key={`${keyPrefix}-${item.id}-${idx}`}
          className={`grid grid-cols-[62px_18px_minmax(0,1fr)_auto] sm:grid-cols-[46px_70px_20px_minmax(0,1fr)_auto] items-center gap-x-1.5 sm:gap-x-2 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs ${
            lightCard ? 'hover:bg-black/[0.03]' : 'hover:bg-white/[0.03]'
          }`}
        >
          {/* Col 1: Fixed-width Monospace Timestamp (Tablet/Desktop) */}
          <span
            className="hidden sm:inline font-tech tabular-nums text-[11px] whitespace-nowrap text-left"
            style={{ color: theme.panel.cardTextMuted }}
          >
            [{item.timeAgoLabel}]
          </span>

          {/* Col 2: Fixed-width Tabular Serial Pill */}
          <span
            className={`w-full h-[20px] inline-flex items-center justify-center gap-0.5 sm:gap-1 rounded-[3px] px-1 text-[10px] sm:text-[11px] font-black whitespace-nowrap ${
              isClassic
                ? 'bg-gradient-to-b from-[#faf8f3] to-[#dcd8ce] text-[#0e0e0d] shadow-[0_1px_2px_rgba(0,0,0,0.8)]'
                : flatPoster
                  ? 'bg-[#ebe1cf] text-[#4a0e13]'
                  : ''
            }`}
            style={
              !isClassic && !flatPoster
                ? {
                    backgroundColor: theme.accent.main,
                    color: '#ffffff',
                  }
                : undefined
            }
          >
            <span>{prefix}</span>
            {code && (
              <span className="font-tech font-bold tabular-nums tracking-tight">
                {code}
              </span>
            )}
          </span>

          {/* Col 3: Fixed Prize Icon Swatch */}
          <span
            className={`w-[18px] h-[18px] sm:w-5 sm:h-5 rounded-[3px] border flex items-center justify-center shrink-0 ${
              lightCard ? 'border-black/15' : 'border-white/20'
            }`}
            style={{
              backgroundColor:
                item.prizeColor.toLowerCase() === '#f2efe9' ||
                item.prizeColor.toLowerCase() === '#ffffff' ||
                item.prizeColor.toLowerCase() === '#fff8e8'
                  ? theme.accent.main
                  : item.prizeColor,
            }}
          >
            <PrizeIcon iconKey={item.prizeIconKey} size={12} color="#ffffff" />
          </span>

          {/* Col 4: Aligned Full Prize Description */}
          <span
            className="font-bold truncate text-left text-[11px] sm:text-xs"
            style={{ color: theme.panel.cardTextPrimary }}
          >
            {item.prizeDescription || item.prizeLabel}
          </span>

          {/* Col 5: Right-Aligned Prize Short Label */}
          <span
            className="max-w-[68px] sm:max-w-[82px] xl:max-w-[125px] truncate text-right justify-self-end font-black text-[11px] sm:text-xs tracking-wide whitespace-nowrap"
            style={{
              color: isClassic
                ? '#f0c050'
                : lightCard
                  ? theme.accent.main
                  : theme.accent.badgeText,
            }}
          >
            <MixedMotorsportText
              text={item.prizeLabel}
              numClassName={
                isClassic
                  ? 'font-mecha italic font-bold text-[1.08em] tracking-tight'
                  : 'font-black'
              }
            />
          </span>
        </div>
      );
    });

  const renderShowcaseRows = (keyPrefix: string) =>
    showcasePrizes.map((p, idx) => {
      const soldOut = !p.isAvailable;
      return (
        <div
          key={`${keyPrefix}-prize-${p.id}-${idx}`}
          className={`grid grid-cols-[46px_18px_minmax(0,1fr)_auto] sm:grid-cols-[54px_20px_minmax(0,1fr)_auto] items-center gap-x-1.5 sm:gap-x-2.5 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs transition-colors ${
            soldOut
              ? 'opacity-50'
              : p.isJackpot
                ? lightCard
                  ? 'bg-amber-400/15'
                  : 'bg-gradient-to-r from-[#e6b43c]/[0.1] via-transparent to-transparent'
                : lightCard
                  ? 'hover:bg-black/[0.02]'
                  : 'hover:bg-white/[0.02]'
          }`}
        >
          {/* Col 1: Fixed-width Tier / Jackpot Tag */}
          {p.isJackpot ? (
            <span
              className={`w-full h-[20px] inline-flex items-center justify-center gap-1 rounded-[3px] text-[10px] font-black tracking-wider whitespace-nowrap ${
                lightCard
                  ? 'bg-amber-500 text-white'
                  : flatPoster
                    ? 'bg-[#d6a85a] text-[#3b0e12]'
                    : 'border border-[#e6b43c]/45 bg-gradient-to-b from-[#332610] to-[#1a1308] text-[#ffd88a]'
              }`}
            >
              <Crown className="w-2.5 h-2.5 shrink-0" />
              <span>頭獎</span>
            </span>
          ) : (
            <span
              className={`w-full h-[20px] inline-flex items-center justify-center rounded-[3px] font-tech tabular-nums text-[10px] font-bold whitespace-nowrap ${
                lightCard
                  ? 'bg-black/[0.06] text-black/65'
                  : flatPoster
                    ? 'border border-[#ebe1cf]/35 text-[#ebe1cf]'
                    : 'border border-white/10 bg-white/[0.04] text-[#9c9a92]'
              }`}
            >
              {`NO.${String(p.displayNo).padStart(2, '0')}`}
            </span>
          )}

          {/* Col 2: Fixed Prize Icon Swatch */}
          <span
            className={`w-[18px] h-[18px] sm:w-5 sm:h-5 rounded-[3px] border flex items-center justify-center shrink-0 ${
              soldOut ? 'grayscale' : ''
            } ${lightCard ? 'border-black/15' : 'border-white/20'}`}
            style={{
              backgroundColor:
                p.color.toLowerCase() === '#f2efe9' ||
                p.color.toLowerCase() === '#ffffff' ||
                p.color.toLowerCase() === '#fff8e8' ||
                p.color.toLowerCase() === '#fff9eb'
                  ? theme.accent.main
                  : p.color,
            }}
          >
            <PrizeIcon iconKey={p.iconKey} size={12} color="#ffffff" />
          </span>

          {/* Col 3: Full Prize Description */}
          <span
            className={`font-bold truncate text-left text-[11px] sm:text-xs ${
              soldOut ? 'line-through' : ''
            }`}
            style={{
              color: soldOut
                ? theme.panel.cardTextMuted
                : theme.panel.cardTextPrimary,
            }}
          >
            {p.description || p.label}
          </span>

          {/* Col 4: Right-Aligned Short Label or Sold-Out Badge */}
          {soldOut ? (
            <span className="justify-self-end rounded-[3px] bg-red-500/15 border border-red-500/35 px-1.5 py-0.5 text-[10px] font-black text-red-600 whitespace-nowrap">
              已完售
            </span>
          ) : (
            <span
              className="max-w-[68px] sm:max-w-[82px] xl:max-w-[125px] truncate text-right justify-self-end font-black text-[11px] sm:text-xs tracking-wide whitespace-nowrap"
              style={{
                color: p.isJackpot
                  ? lightCard
                    ? '#b45309'
                    : '#ffd88a'
                  : lightCard
                    ? theme.accent.main
                    : theme.panel.cardTextPrimary,
              }}
            >
              <MixedMotorsportText
                text={p.label}
                numClassName={
                  isClassic
                    ? 'font-mecha italic font-bold text-[1.08em] tracking-tight'
                    : 'font-black'
                }
              />
            </span>
          )}
        </div>
      );
    });

  const availableShowcaseCount = showcasePrizes.filter((p) => p.isAvailable).length;
  const dividerClass = lightCard
    ? 'divide-y divide-black/[0.08]'
    : flatPoster
      ? 'divide-y divide-[#ebe1cf]/15'
      : 'divide-y divide-white/[0.05]';

  return (
    <div className="RS-ticker-outer w-full max-w-xl mx-auto px-2 sm:px-4">
      {/* Outer Frame: Gunmetal in Classic vs 3D Molded Bevel Cabinet with Physical Ledge */}
      <div
        className={`RS-ticker-panel relative p-1.5 sm:p-2 ${
          isClassic
            ? 'RS-metal-panel rounded-md border'
            : 'rounded-xl sm:rounded-2xl border'
        }`}
        style={
          isClassic
            ? {
                borderColor: theme.panel.borderColor,
                background: theme.panel.bgGradient,
              }
            : {
                borderColor: theme.panel.borderColor,
                background: theme.panel.bgGradient,
                boxShadow:
                  '0 14px 32px -6px rgba(0,0,0,0.28), 0 4px 0 rgba(0,0,0,0.22), inset 0 1.5px 0 rgba(255,255,255,0.45)',
              }
        }
      >
        {!isClassic && !flatPoster && (
          <ThemePanelCorners
            styleType={theme.panel.cornerStyle}
            color={theme.panel.cornerColor}
            size="sm"
          />
        )}

        {/* Header Bar */}
        <div
          className={`flex items-center justify-between px-3 py-1.5 mb-1.5 shrink-0 ${
            flatPoster
              ? 'rounded-lg'
              : isClassic
                ? 'rounded-sm border border-black/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
                : 'rounded-xl'
          }`}
          style={{
            background: theme.panel.headerBarBg,
            color: theme.panel.headerBarText,
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-1.5 h-3.5 rounded-full shrink-0"
              style={{
                background: flatPoster
                  ? '#ebe1cf'
                  : `linear-gradient(180deg, ${theme.accent.hi} 0%, ${theme.accent.main} 100%)`,
              }}
            />
            <span
              className={`${
                isClassic ? 'font-display italic font-extrabold' : 'font-black'
              } text-xs tracking-[0.12em] whitespace-nowrap`}
              style={{
                color: isClassic
                  ? '#ff3b47'
                  : flatPoster
                    ? '#ebe1cf'
                    : theme.panel.headerBarText,
              }}
            >
              {theme.copy.tickerBadge}
            </span>
            <span className="opacity-35">/</span>
            <span className="text-xs font-bold tracking-wider truncate">
              {items.length > 0 ? theme.copy.tickerTitle : theme.copy.tickerEmptyTitle}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className="inline-block w-1.5 h-1.5 rounded-full animate-pulse"
              style={{
                backgroundColor: isClassic
                  ? '#ff2a38'
                  : flatPoster
                    ? '#d6a85a'
                    : '#fde047',
              }}
            />
            <span className="font-tech text-[10px] tracking-[0.1em] opacity-85 whitespace-nowrap">
              {theme.copy.tickerLiveLabel}
            </span>
          </div>
        </div>

        {/* Display Screen (Deeply Recessed 3D Inner Display Well) */}
        <div
          className={`RS-ticker-screen relative overflow-hidden ${
            isClassic
              ? 'RS-recessed-screen rounded-sm border border-black'
              : 'rounded-xl border'
          }`}
          style={
            isClassic
              ? { background: theme.panel.screenBg }
              : {
                  background: theme.panel.screenBg,
                  borderColor: lightCard
                    ? 'rgba(0,0,0,0.1)'
                    : 'rgba(255,255,255,0.14)',
                  boxShadow: lightCard
                    ? 'inset 0 4px 10px rgba(0,0,0,0.1), 0 1px 0 rgba(255,255,255,0.65)'
                    : 'inset 0 6px 16px rgba(0,0,0,0.55), 0 1px 0 rgba(255,255,255,0.12)',
                }
          }
        >
          {items.length === 0 ? (
            <div className="RS-ticker-empty flex flex-col justify-between min-h-[108px]">
              <div
                className={`px-3 py-1.5 border-b flex items-center justify-between gap-2 shrink-0 ${
                  lightCard
                    ? 'border-black/[0.08] bg-black/[0.02]'
                    : flatPoster
                      ? 'border-[#ebe1cf]/20'
                      : 'border-white/[0.07] RS-hazard-subtle'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Sparkles
                    className="w-3 h-3 shrink-0"
                    style={{ color: lightCard ? theme.accent.main : '#e6b43c' }}
                  />
                  <span
                    className="text-[11px] font-bold truncate"
                    style={{ color: theme.panel.cardTextPrimary }}
                  >
                    等待首位幸運得主開抽
                  </span>
                </div>
                <span
                  className="font-tech text-[10px] font-bold whitespace-nowrap shrink-0"
                  style={{
                    color: isClassic
                      ? '#ff5964'
                      : lightCard
                        ? theme.accent.main
                        : theme.accent.badgeText,
                  }}
                >
                  {availableShowcaseCount > 0
                    ? `${availableShowcaseCount} 項好禮開放中`
                    : 'STANDBY'}
                </span>
              </div>

              {showcasePrizes.length > 0 ? (
                <div
                  ref={viewportRef}
                  className="RS-ticker-empty-viewport relative h-[76px] overflow-hidden"
                >
                  <div
                    className={
                      shouldScroll ? 'RS-ticker-track flex flex-col' : 'flex flex-col'
                    }
                    style={
                      shouldScroll
                        ? {
                            animationDuration: `${Math.max(14, showcasePrizes.length * 2.8)}s`,
                          }
                        : undefined
                    }
                  >
                    <div ref={primaryListRef} className={`flex flex-col ${dividerClass}`}>
                      {renderShowcaseRows('sa')}
                    </div>
                    {shouldScroll && (
                      <div
                        aria-hidden="true"
                        className={`flex flex-col ${dividerClass} ${
                          lightCard ? 'border-t border-black/[0.08]' : 'border-t border-white/[0.05]'
                        }`}
                      >
                        {renderShowcaseRows('sb')}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="px-3 py-3 flex items-center gap-1.5 flex-wrap">
                  {featuredPrizes.slice(0, 4).map((name, i) => (
                    <span
                      key={i}
                      className="rounded px-2 py-0.5 text-[11px] font-bold whitespace-nowrap border"
                      style={{
                        borderColor: theme.panel.borderColor,
                        color: theme.panel.cardTextPrimary,
                      }}
                    >
                      {name}
                    </span>
                  ))}
                </div>
              )}

              <div
                className={`hidden sm:flex px-3 py-1.5 border-t items-center justify-between gap-2 text-[10px] shrink-0 ${
                  lightCard
                    ? 'border-black/[0.07] bg-black/[0.025]'
                    : flatPoster
                      ? 'border-[#ebe1cf]/20'
                      : 'border-white/[0.06] bg-black/45'
                }`}
                style={{ color: theme.panel.cardTextMuted }}
              >
                <span className="truncate">抽中獎項即刻即時登錄動態榜單</span>
                <span
                  className="font-tech font-bold whitespace-nowrap shrink-0"
                  style={{ color: lightCard ? theme.accent.main : '#34d399' }}
                >
                  READY
                </span>
              </div>
            </div>
          ) : (
            <div
              ref={viewportRef}
              className="RS-ticker-viewport relative h-[76px] overflow-hidden"
            >
              {isClassic && (
                <>
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-3.5 z-10"
                    style={{
                      background: 'linear-gradient(to bottom, rgba(7,7,6,0.9), transparent)',
                    }}
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-3.5 z-10"
                    style={{
                      background: 'linear-gradient(to top, rgba(7,7,6,0.9), transparent)',
                    }}
                  />
                </>
              )}

              <div
                className={shouldScroll ? 'RS-ticker-track flex flex-col' : 'flex flex-col'}
                style={
                  shouldScroll
                    ? {
                        animationDuration: `${Math.max(12, items.length * 2.5)}s`,
                      }
                    : undefined
                }
              >
                <div ref={primaryListRef} className={`flex flex-col ${dividerClass}`}>
                  {renderWinnerRows('a')}
                </div>
                {shouldScroll && (
                  <div
                    aria-hidden="true"
                    className={`flex flex-col ${dividerClass} ${
                      lightCard ? 'border-t border-black/[0.08]' : 'border-t border-white/[0.05]'
                    }`}
                  >
                    {renderWinnerRows('b')}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
