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
          className="grid grid-cols-[46px_70px_20px_minmax(0,1fr)_auto] items-center gap-x-2 px-3 py-2 text-xs hover:bg-white/[0.03]"
        >
          {/* Col 1: Fixed-width Monospace Timestamp */}
          <span className="font-tech tabular-nums text-[11px] text-[#7c7a73] whitespace-nowrap text-left">
            [{item.timeAgoLabel}]
          </span>

          {/* Col 2: Fixed-width Tabular Knight Serial Pill (#001 == #003 width) */}
          <span className="w-full h-[20px] inline-flex items-center justify-center gap-1 rounded-[2px] bg-gradient-to-b from-[#faf8f3] to-[#dcd8ce] text-[#0e0e0d] px-1 text-[11px] font-black shadow-[0_1px_2px_rgba(0,0,0,0.8)] whitespace-nowrap">
            <span>{prefix}</span>
            {code && (
              <span className="font-tech font-bold tabular-nums tracking-tight">
                {code}
              </span>
            )}
          </span>

          {/* Col 3: Fixed 20x20 Prize Icon Swatch */}
          <span
            className="w-5 h-5 rounded-[3px] border border-white/20 flex items-center justify-center shadow-inner shrink-0"
            style={{
              backgroundColor:
                item.prizeColor.toLowerCase() === '#f2efe9'
                  ? '#262624'
                  : item.prizeColor,
            }}
          >
            <PrizeIcon
              iconKey={item.prizeIconKey}
              size={13}
              color={
                item.prizeColor.toLowerCase() === '#e6b43c' ? '#111110' : '#ffffff'
              }
            />
          </span>

          {/* Col 4: Aligned Full Prize Description */}
          <span className="font-bold text-[#f2efe9] truncate text-left">
            {item.prizeDescription || item.prizeLabel}
          </span>

          {/* Col 5: Right-Aligned Prize Short Label (flush with LIVE FEED) */}
          <span className="max-w-[78px] xl:max-w-[125px] truncate text-right justify-self-end font-bold text-xs tracking-wide text-[#f0c050] drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] whitespace-nowrap">
            <MixedMotorsportText
              text={item.prizeLabel}
              numClassName="font-mecha italic font-bold text-[1.08em] tracking-tight"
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
          className={`grid grid-cols-[54px_20px_minmax(0,1fr)_auto] items-center gap-x-2.5 px-3 py-2 text-xs transition-colors ${
            soldOut
              ? 'opacity-50'
              : p.isJackpot
                ? 'bg-gradient-to-r from-[#e6b43c]/[0.08] via-[#e60012]/[0.04] to-transparent'
                : 'hover:bg-white/[0.02]'
          }`}
        >
          {/* Col 1: Fixed-width Tier / Jackpot Tag (flush with Left Rail) */}
          {p.isJackpot ? (
            <span className="w-full h-[20px] inline-flex items-center justify-center gap-1 rounded-[2px] border border-[#e6b43c]/45 bg-gradient-to-b from-[#332610] to-[#1a1308] text-[#ffd88a] text-[10px] font-black tracking-wider shadow-sm whitespace-nowrap">
              <Crown className="w-2.5 h-2.5 shrink-0" />
              <span>頭獎</span>
            </span>
          ) : (
            <span className="w-full h-[20px] inline-flex items-center justify-center rounded-[2px] border border-white/10 bg-white/[0.04] font-tech tabular-nums text-[10px] font-bold text-[#9c9a92] whitespace-nowrap">
              {`NO.${String(p.displayNo).padStart(2, '0')}`}
            </span>
          )}

          {/* Col 2: Fixed 20x20 Prize Icon Swatch */}
          <span
            className={`w-5 h-5 rounded-[3px] border border-white/20 flex items-center justify-center shadow-inner shrink-0 ${
              soldOut ? 'grayscale' : ''
            }`}
            style={{
              backgroundColor:
                p.color.toLowerCase() === '#f2efe9' ? '#262624' : p.color,
            }}
          >
            <PrizeIcon
              iconKey={p.iconKey}
              size={13}
              color={p.color.toLowerCase() === '#e6b43c' ? '#111110' : '#ffffff'}
            />
          </span>

          {/* Col 3: Full Prize Description */}
          <span
            className={`font-bold truncate text-left ${
              soldOut
                ? 'line-through text-[#787670]'
                : p.isJackpot
                  ? 'text-white'
                  : 'text-[#dfdCD4]'
            }`}
          >
            {p.description || p.label}
          </span>

          {/* Col 4: Right-Aligned Short Label or Sold-Out Badge (flush with Right Rail) */}
          {soldOut ? (
            <span className="justify-self-end rounded-[2px] bg-red-500/15 border border-red-500/35 px-1.5 py-0.5 text-[10px] font-black text-[#ff6b75] whitespace-nowrap">
              已完售
            </span>
          ) : (
            <span
              className={`max-w-[78px] xl:max-w-[125px] truncate text-right justify-self-end font-bold text-xs tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] whitespace-nowrap ${
                p.isJackpot ? 'text-[#ffd88a]' : 'text-[#c9c5ba]'
              }`}
            >
              <MixedMotorsportText
                text={p.label}
                numClassName="font-mecha italic font-bold text-[1.08em] tracking-tight"
              />
            </span>
          )}
        </div>
      );
    });

  const availableShowcaseCount = showcasePrizes.filter((p) => p.isAvailable).length;

  return (
    <div className="RS-ticker-outer w-full max-w-xl mx-auto px-3 sm:px-4">
      {/* 3D Themed Outer Bezel Frame (p-2 matches SPIN housing p-2) */}
      <div
        className="RS-ticker-panel RS-metal-panel relative rounded-md border p-2"
        style={{
          borderColor: theme.panel.borderColor,
          background: theme.panel.bgGradient,
        }}
      >
        {!isClassic && (
          <ThemePanelCorners
            styleType={theme.panel.cornerStyle}
            color={theme.panel.cornerColor}
            size="sm"
          />
        )}

        {/* Top Header Bar */}
        <div
          className="flex items-center justify-between px-3 py-1.5 mb-1 rounded-sm border border-black/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] shrink-0"
          style={{ background: theme.panel.headerBarBg }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-1.5 h-3.5 rounded-[1px] shrink-0"
              style={{
                background: `linear-gradient(180deg, ${theme.accent.hi} 0%, ${theme.accent.lo} 100%)`,
                boxShadow: `0 0 8px ${theme.accent.glow}`,
              }}
            />
            <span
              className={`${
                isClassic ? 'font-display italic font-extrabold' : 'font-black'
              } text-xs tracking-[0.14em] whitespace-nowrap`}
              style={{ color: isClassic ? '#ff3b47' : theme.accent.badgeText }}
            >
              {theme.copy.tickerBadge}
            </span>
            <span className="text-white/25">/</span>
            <span className="text-xs font-bold tracking-wider text-[#f2efe9] whitespace-nowrap">
              {items.length > 0 ? theme.copy.tickerTitle : theme.copy.tickerEmptyTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className="inline-block w-1.5 h-1.5 rounded-full animate-pulse"
              style={{
                backgroundColor: isClassic ? '#ff2a38' : theme.accent.hi,
                boxShadow: `0 0 8px ${isClassic ? '#ff2a38' : theme.accent.hi}`,
              }}
            />
            <span className="font-tech text-[10px] tracking-[0.12em] -mr-[0.12em] text-white/65 whitespace-nowrap">
              {theme.copy.tickerLiveLabel}
            </span>
          </div>
        </div>

        {/* Recessed Telemetry / Festival Display Screen */}
        <div
          className="RS-ticker-screen RS-recessed-screen relative rounded-sm border border-black/80 overflow-hidden"
          style={{
            background:
              items.length === 0
                ? `radial-gradient(ellipse 90% 55% at 50% 0%, ${theme.stage.spotPrimary} 0%, rgba(230,180,60,0.05) 45%, transparent 75%), ${theme.panel.screenBg}`
                : theme.panel.screenBg,
          }}
        >
          {items.length === 0 ? (
            <div className="RS-ticker-empty flex flex-col justify-between min-h-[108px]">
              {/* Sub-header Status Strip */}
              <div className="px-3 py-1.5 border-b border-white/[0.07] RS-hazard-subtle flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Sparkles className="w-3 h-3 text-[#e6b43c] shrink-0" />
                  <span className="text-[11px] font-bold text-[#e6dfd1] truncate">
                    等待首位幸運騎士開抽
                  </span>
                </div>
                <span
                  className="font-tech text-[10px] font-bold whitespace-nowrap shrink-0"
                  style={{ color: 'var(--rs-accent-badge, #ff5964)' }}
                >
                  {availableShowcaseCount > 0
                    ? `${availableShowcaseCount} REWARDS ACTIVE`
                    : 'STANDBY'}
                </span>
              </div>

              {/* Structured Prize Pool Lineup Body */}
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
                    <div
                      ref={primaryListRef}
                      className="flex flex-col divide-y divide-white/[0.05]"
                    >
                      {renderShowcaseRows('sa')}
                    </div>
                    {shouldScroll && (
                      <div
                        aria-hidden="true"
                        className="flex flex-col divide-y divide-white/[0.05] border-t border-white/[0.05]"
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
                      className="border border-[#343430] bg-[#161614] px-2 py-0.5 text-[11px] font-bold text-[#f2efe9] whitespace-nowrap"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              )}

              {/* Bottom Telemetry Footer Strip (Anchors bottom of tall monitor cleanly) */}
              <div className="hidden sm:flex px-3 py-1.5 border-t border-white/[0.06] bg-black/45 items-center justify-between gap-2 text-[10px] text-[#7c7a72] shrink-0">
                <span className="truncate">抽中獎項即刻即時登錄動態榜單</span>
                <span className="font-tech text-emerald-400/90 whitespace-nowrap shrink-0">
                  POOL // READY
                </span>
              </div>
            </div>
          ) : (
            <div
              ref={viewportRef}
              className="RS-ticker-viewport relative h-[76px] overflow-hidden"
            >
              {/* Top & Bottom Glass Depth Vignette Masks */}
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
                <div
                  ref={primaryListRef}
                  className="flex flex-col divide-y divide-white/[0.05]"
                >
                  {renderWinnerRows('a')}
                </div>
                {shouldScroll && (
                  <div
                    aria-hidden="true"
                    className="flex flex-col divide-y divide-white/[0.05] border-t border-white/[0.05]"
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
