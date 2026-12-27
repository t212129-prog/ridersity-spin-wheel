'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { getPrize3DAssetUrl } from './PrizeIcon';
import { getThemeBackdropUrl, getThemeModalArtUrl } from './ThemeStageBackdrop';
import type { ThemeConfig, ThemeCornerStyle } from '@/lib/themes';
import type { PrizeIconKey, ThemeId } from '@/lib/types';

interface ThemePanelCornersProps {
  styleType: ThemeCornerStyle;
  color: string;
  size?: 'sm' | 'md';
}

export function ThemePanelCorners({
  styleType,
  color,
  size = 'sm',
}: ThemePanelCornersProps) {
  if (styleType === 'none-flat') {
    return null;
  }

  if (styleType === 'rivets') {
    const dotCls =
      size === 'md' ? 'w-2.5 h-2.5 top-3.5' : 'w-1.5 h-1.5 top-1.5';
    const botCls =
      size === 'md' ? 'w-2.5 h-2.5 bottom-3.5' : 'w-1.5 h-1.5 bottom-1.5';
    const sideOffset = size === 'md' ? 'left-3.5' : 'left-1.5';
    const rightOffset = size === 'md' ? 'right-3.5' : 'right-1.5';
    return (
      <>
        <span
          className={`pointer-events-none absolute ${dotCls} ${sideOffset} rounded-full bg-gradient-to-br from-[#d4d2ca] via-[#7c7a72] to-[#1f1f1d] shadow`}
        />
        <span
          className={`pointer-events-none absolute ${dotCls} ${rightOffset} rounded-full bg-gradient-to-br from-[#d4d2ca] via-[#7c7a72] to-[#1f1f1d] shadow`}
        />
        <span
          className={`pointer-events-none absolute ${botCls} ${sideOffset} rounded-full bg-gradient-to-br from-[#d4d2ca] via-[#7c7a72] to-[#1f1f1d] shadow`}
        />
        <span
          className={`pointer-events-none absolute ${botCls} ${rightOffset} rounded-full bg-gradient-to-br from-[#d4d2ca] via-[#7c7a72] to-[#1f1f1d] shadow`}
        />
      </>
    );
  }

  const dim = size === 'md' ? 18 : 13;
  const pad = size === 'md' ? 'top-2 left-2' : 'top-1 left-1';
  const padTR = size === 'md' ? 'top-2 right-2' : 'top-1 right-1';
  const padBL = size === 'md' ? 'bottom-2 left-2' : 'bottom-1 left-1';
  const padBR = size === 'md' ? 'bottom-2 right-2' : 'bottom-1 right-1';

  const renderCornerSvg = () => {
    switch (styleType) {
      case 'oriental-fret':
        return (
          <svg width={dim} height={dim} viewBox="0 0 18 18" fill="none">
            <path
              d="M1 17 V1 H17 M5 13 V5 H13 M5 9 H9 V5"
              stroke={color}
              strokeWidth="1.7"
            />
          </svg>
        );
      case 'cyber-hud':
        return (
          <svg width={dim} height={dim} viewBox="0 0 18 18" fill="none">
            <path d="M1 15 V4 L4 1 H15" stroke={color} strokeWidth="2.2" />
            <rect x="4" y="4" width="3" height="3" fill={color} />
          </svg>
        );
      case 'aero-slash':
        return (
          <svg width={dim} height={dim} viewBox="0 0 18 18" fill="none">
            <polygon points="1,1 15,1 11,4 4,4 4,11 1,15" fill={color} />
          </svg>
        );
      case 'gothic-spike':
        return (
          <svg width={dim} height={dim} viewBox="0 0 18 18" fill="none">
            <path d="M1 16 V1 H16" stroke={color} strokeWidth="1.8" />
            <polygon points="1,1 8,3 5,5 3,8" fill={color} />
          </svg>
        );
      case 'cloud-inlay':
        return (
          <svg width={dim} height={dim} viewBox="0 0 18 18" fill="none">
            <path
              d="M1 15 V5 C1 2.5 2.5 1 5 1 H15 M5 9 C5 6.5 6.5 5 9 5"
              stroke={color}
              strokeWidth="1.7"
              strokeLinecap="round"
            />
            <circle cx="5" cy="5" r="1.6" fill={color} />
          </svg>
        );
      case 'rose-filigree':
      default:
        return (
          <svg width={dim} height={dim} viewBox="0 0 18 18" fill="none">
            <path
              d="M1 14 V4 C1 2 2 1 4 1 H14"
              stroke={color}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M4.5 6 C4.5 4.6 6.5 4.6 6.5 5.8 C6.5 4.6 8.5 4.6 8.5 6 C8.5 7.4 6.5 8.8 6.5 8.8 C6.5 8.8 4.5 7.4 4.5 6 Z"
              fill={color}
            />
          </svg>
        );
    }
  };

  return (
    <>
      <span className={`pointer-events-none absolute ${pad}`}>
        {renderCornerSvg()}
      </span>
      <span className={`pointer-events-none absolute ${padTR} -scale-x-100`}>
        {renderCornerSvg()}
      </span>
      <span className={`pointer-events-none absolute ${padBL} -scale-y-100`}>
        {renderCornerSvg()}
      </span>
      <span className={`pointer-events-none absolute ${padBR} -scale-x-100 -scale-y-100`}>
        {renderCornerSvg()}
      </span>
    </>
  );
}

const THEME_HERO_ICON_MAP: Record<ThemeId, PrizeIconKey> = {
  classic: 'helmet',
  'lunar-gold': 'cash',
  'cyber-neon': 'intercom',
  'summer-apex': 'gloves',
  'winter-alpine': 'gift',
  'phantom-halloween': 'star',
  'mid-autumn': 'trophy',
  'valentine-rose': 'gift',
};

export function ThemeArtPreviewBanner({
  theme,
  selected,
}: {
  theme: ThemeConfig;
  selected: boolean;
}) {
  const artUrl = getThemeModalArtUrl(theme.id) || getThemeBackdropUrl(theme.id);
  const heroIconUrl = getPrize3DAssetUrl(THEME_HERO_ICON_MAP[theme.id] ?? 'gift');

  return (
    <div
      className="relative h-16 w-full rounded-lg border px-2.5 flex items-center justify-between mb-2.5 overflow-hidden shadow-inner"
      style={{
        borderColor: theme.panel.borderColor,
        background: theme.stage.pageBg,
      }}
    >
      {artUrl && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={artUrl}
            alt=""
            loading="lazy"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/45 via-transparent to-black/45" />
        </>
      )}

      {/* Real 3D Studio Prize Render Preview on Left/Center */}
      <div className="relative z-10 flex items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={heroIconUrl}
          alt=""
          loading="lazy"
          className="w-11 h-11 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.55)]"
        />
      </div>

      <div className="relative z-10 flex flex-col items-end justify-between h-full py-1.5 shrink-0">
        {selected ? (
          <span
            className="w-5 h-5 rounded-full flex items-center justify-center text-white shadow"
            style={{ backgroundColor: theme.accent.main }}
          >
            <Check className="w-3 h-3 stroke-[3]" />
          </span>
        ) : (
          <span className="h-5" />
        )}

        <div className="flex items-center -space-x-1">
          {theme.previewSwatches.map((hex, sIdx) => (
            <span
              key={sIdx}
              className="w-3.5 h-3.5 rounded-full border border-black/30 shadow"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
