'use client';

import React from 'react';
import { Award } from 'lucide-react';
import { PrizeIcon } from './PrizeIcon';
import type { PublicTickerItem } from '@/lib/types';

interface WinnerTickerProps {
  items: PublicTickerItem[];
}

export function WinnerTicker({ items }: WinnerTickerProps) {
  const shouldScroll = items.length >= 3;
  const displayList = shouldScroll ? [...items, ...items] : items;

  return (
    <div className="w-full max-w-xl mx-auto px-4">
      <div className="rounded-xl border border-white/10 bg-[#111318]/90 backdrop-blur-md shadow-xl overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/10 bg-black/50">
          <div className="flex items-center gap-2 min-w-0">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#eb0000] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#eb0000]" />
            </span>
            <Award className="w-3.5 h-3.5 text-[#eb4600] shrink-0" />
            <span className="text-xs font-bold tracking-wider text-zinc-200 whitespace-nowrap">
              近期中獎騎士榜
            </span>
          </div>
          <span className="text-[11px] text-zinc-400 whitespace-nowrap shrink-0">
            門市即時動態
          </span>
        </div>

        {/* Scrolling Body */}
        {items.length === 0 ? (
          <div className="h-[88px] flex items-center justify-center px-4 text-xs text-zinc-400">
            目前尚無榜單紀錄，立即轉動成為今日第一位幸運騎士！
          </div>
        ) : (
          <div className="relative h-[104px] overflow-hidden">
            <div
              className={
                shouldScroll
                  ? ' RS-ticker-track flex flex-col divide-y divide-white/5'
                  : 'flex flex-col divide-y divide-white/5'
              }
              style={
                shouldScroll
                  ? {
                      animationDuration: `${Math.max(12, items.length * 2.8)}s`,
                    }
                  : undefined
              }
            >
              {displayList.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-6 h-6 rounded-md flex items-center justify-center shrink-0 border border-white/15"
                      style={{ backgroundColor: item.prizeColor }}
                    >
                      <PrizeIcon iconKey={item.prizeIconKey} size={14} color="#ffffff" />
                    </span>
                    <span className="font-bold text-zinc-200 whitespace-nowrap shrink-0">
                      {item.displayTitle}
                    </span>
                    <span className="text-zinc-400 whitespace-nowrap shrink-0">抽中</span>
                    <span className="font-bold text-[#ffd166] truncate">
                      {item.prizeDescription || item.prizeLabel}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-zinc-400 whitespace-nowrap shrink-0">
                    {item.timeAgoLabel}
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
