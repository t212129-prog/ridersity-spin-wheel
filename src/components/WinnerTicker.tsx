'use client';

import React, { useEffect, useRef, useState } from 'react';
import { MixedMotorsportText } from './MixedMotorsportText';
import { PrizeIcon } from './PrizeIcon';
import type { PublicTickerItem } from '@/lib/types';

interface WinnerTickerProps {
  items: PublicTickerItem[];
  featuredPrizes?: string[];
}

function splitKnightDisplayTitle(title: string): { prefix: string; code: string } {
  const match = title.trim().match(/^(.*?)\s*(#\d+)$/);
  if (!match) {
    return { prefix: title.trim(), code: '' };
  }
  return { prefix: match[1].trim(), code: match[2] };
}

export function WinnerTicker({ items, featuredPrizes = [] }: WinnerTickerProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const primaryListRef = useRef<HTMLDivElement>(null);
  const [shouldScroll, setShouldScroll] = useState(false);

  useEffect(() => {
    const vp = viewportRef.current;
    const list = primaryListRef.current;
    if (!vp || !list || items.length < 2) {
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
  }, [items]);

  const renderRows = (keyPrefix: string) =>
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

  return (
    <div className="RS-ticker-outer w-full max-w-xl mx-auto px-3 sm:px-4">
      {/* 3D Brushed Gunmetal Outer Bezel Frame (p-2 matches SPIN housing p-2) */}
      <div className="RS-ticker-panel RS-metal-panel rounded-md border border-[#383733] p-2">
        {/* Top Machined Metallic Header Bar (px-3 matches rows & SPIN button px-3) */}
        <div className="flex items-center justify-between px-3 py-1.5 mb-1 rounded-sm bg-gradient-to-b from-[#282825] to-[#191917] border border-black/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-1.5 h-3.5 rounded-[1px] bg-gradient-to-b from-[#ff4755] to-[#b5000d] shadow-[0_0_8px_rgba(230,0,18,0.65)] shrink-0" />
            <span className="font-display italic font-extrabold text-xs tracking-[0.16em] text-[#ff3b47] whitespace-nowrap">
              PIT BOARD
            </span>
            <span className="text-[#4a4944]">/</span>
            <span className="text-xs font-bold tracking-wider text-[#f2efe9] whitespace-nowrap">
              門市得獎動態紀錄
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#ff2a38] shadow-[0_0_8px_#ff2a38] animate-pulse" />
            <span className="font-tech text-[10px] tracking-[0.12em] -mr-[0.12em] text-[#9c9a92] whitespace-nowrap">
              LIVE FEED
            </span>
          </div>
        </div>

        {/* Recessed Dark Glass Telemetry Display Screen */}
        <div className="RS-ticker-screen RS-recessed-screen relative rounded-sm border border-black overflow-hidden">
          {items.length === 0 ? (
            <div className="RS-ticker-empty min-h-[72px] px-3 py-2 flex flex-col justify-center gap-1.5 RS-hazard-subtle">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-tech text-[10px] sm:text-[11px] text-[#8f8d86] truncate">
                  STANDBY // WAITING FOR RIDER
                </span>
                <span className="font-tech text-[10px] sm:text-[11px] text-[#ff3b47] whitespace-nowrap shrink-0">
                  POOL ACTIVE
                </span>
              </div>
              {featuredPrizes.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-bold text-[#a3a098] whitespace-nowrap shrink-0">
                    主打獎項：
                  </span>
                  {featuredPrizes.slice(0, 3).map((name, i) => (
                    <span
                      key={i}
                      className="max-w-[130px] truncate border border-[#343430] bg-gradient-to-b from-[#1e1e1c] to-[#111110] px-2 py-0.5 text-[11px] font-bold text-[#f2efe9] shadow-sm whitespace-nowrap shrink-0"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              )}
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
                  {renderRows('a')}
                </div>
                {shouldScroll && (
                  <div
                    aria-hidden="true"
                    className="flex flex-col divide-y divide-white/[0.05] border-t border-white/[0.05]"
                  >
                    {renderRows('b')}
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
