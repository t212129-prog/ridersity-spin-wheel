'use client';

import React from 'react';
import { PrizeIcon } from './PrizeIcon';
import type { PublicTickerItem } from '@/lib/types';

interface WinnerTickerProps {
  items: PublicTickerItem[];
  featuredPrizes?: string[];
}

export function WinnerTicker({ items, featuredPrizes = [] }: WinnerTickerProps) {
  const shouldScroll = items.length >= 3;
  const displayList = shouldScroll ? [...items, ...items] : items;

  return (
    <div className="w-full max-w-xl mx-auto px-4">
      <div className="border border-[#2e2e2b] bg-[#121211]">
        {/* Pit-Board Telemetry Header Strip */}
        <div className="flex items-center justify-between border-b border-[#2e2e2b] bg-[#181816]">
          <div className="flex items-center min-w-0">
            <div className="w-2.5 self-stretch bg-[#e60012] shrink-0" />
            <div className="px-3 py-1.5 flex items-center gap-2.5 min-w-0">
              <span className="font-display italic font-extrabold text-xs tracking-[0.16em] text-[#e60012] whitespace-nowrap">
                PIT BOARD
              </span>
              <span className="text-[#3a3a36]">/</span>
              <span className="text-xs font-bold tracking-wider text-[#f2efe9] whitespace-nowrap">
                門市得獎動態紀錄
              </span>
            </div>
          </div>

          <div className="px-3 py-1.5 flex items-center gap-2 shrink-0 border-l border-[#2e2e2b]">
            <span className="inline-block w-1.5 h-1.5 bg-[#e60012] animate-pulse" />
            <span className="font-tech text-[10px] tracking-widest text-[#8f8d86] whitespace-nowrap">
              LIVE FEED
            </span>
          </div>
        </div>

        {/* Body */}
        {items.length === 0 ? (
          <div className="h-[92px] px-4 flex flex-col justify-center gap-2 RS-hazard-subtle">
            <div className="flex items-center justify-between text-xs">
              <span className="font-tech text-[11px] text-[#8f8d86] whitespace-nowrap">
                STATUS // STANDBY FOR FIRST RIDER
              </span>
              <span className="font-tech text-[11px] text-[#e60012] whitespace-nowrap">
                POOL ACTIVE
              </span>
            </div>
            {featuredPrizes.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-hidden">
                <span className="text-[11px] font-bold text-[#a3a098] whitespace-nowrap shrink-0">
                  本檔主打獎項：
                </span>
                <div className="flex items-center gap-1.5 overflow-hidden">
                  {featuredPrizes.slice(0, 4).map((name, i) => (
                    <span
                      key={i}
                      className="border border-[#343430] bg-[#0b0b0a] px-2 py-0.5 text-[11px] font-bold text-[#f2efe9] whitespace-nowrap shrink-0"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="relative h-[98px] overflow-hidden">
            <div
              className={
                shouldScroll
                  ? 'RS-ticker-track flex flex-col divide-y divide-[#222220]'
                  : 'flex flex-col divide-y divide-[#222220]'
              }
              style={
                shouldScroll
                  ? {
                      animationDuration: `${Math.max(11, items.length * 2.6)}s`,
                    }
                  : undefined
              }
            >
              {displayList.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className="flex items-center justify-between gap-2.5 px-3 py-2 text-xs hover:bg-white/[0.02]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-tech text-[11px] text-[#7c7a73] whitespace-nowrap shrink-0">
                      [{item.timeAgoLabel}]
                    </span>

                    <span className="bg-[#f2efe9] text-[#0e0e0d] px-1.5 py-0.5 text-[11px] font-black tracking-wide whitespace-nowrap shrink-0">
                      {item.displayTitle}
                    </span>

                    <span className="w-5 h-5 border border-[#3a3a36] bg-[#1c1c1a] flex items-center justify-center shrink-0">
                      <PrizeIcon iconKey={item.prizeIconKey} size={13} color="#f2efe9" />
                    </span>

                    <span className="font-bold text-[#f2efe9] truncate">
                      {item.prizeDescription || item.prizeLabel}
                    </span>
                  </div>

                  <span className="font-display italic font-bold text-xs tracking-wider text-[#e6b43c] whitespace-nowrap shrink-0">
                    {item.prizeLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
