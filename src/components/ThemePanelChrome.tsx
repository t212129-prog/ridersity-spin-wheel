'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { getThemeBackdropUrl } from './ThemeStageBackdrop';
import type { ThemeConfig, ThemeCornerStyle } from '@/lib/themes';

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

export function ThemeArtPreviewBanner({
  theme,
  selected,
}: {
  theme: ThemeConfig;
  selected: boolean;
}) {
  const backdropUrl = getThemeBackdropUrl(theme.id);

  return (
    <div
      className="relative h-16 w-full rounded-md border px-2.5 flex items-center justify-between mb-2.5 overflow-hidden"
      style={{
        borderColor: theme.panel.borderColor,
        background: theme.stage.pageBg,
      }}
    >
      {backdropUrl && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={backdropUrl}
            alt=""
            loading="lazy"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/35 via-transparent to-black/35" />
        </>
      )}

      <svg viewBox="0 0 132 52" className="relative z-10 h-12 w-28 shrink-0 drop-shadow-md">
        {theme.id === 'classic' && (
          <>
            <circle cx="24" cy="26" r="19" fill="#171715" stroke="#e60012" strokeWidth="2.2" />
            <circle cx="24" cy="26" r="11" fill="#b8b5ad" stroke="#111" strokeWidth="1.2" />
            <circle cx="24" cy="26" r="6" fill="#111" stroke="#e6b43c" strokeWidth="1" />
            <polygon points="24,43 20,49 28,49" fill="#ff3341" />
            <rect x="52" y="15" width="62" height="9" rx="2" fill="#21211f" stroke="#45443f" strokeWidth="1" />
            <rect x="52" y="28" width="62" height="10" rx="2" fill="#e60012" />
          </>
        )}

        {theme.id === 'lunar-gold' && (
          <>
            {/* Pin 1 Style: Warm Peach Sky, Red Marquee Wheel on Gold Pedestal + Gift Box */}
            <ellipse cx="26" cy="45" rx="18" ry="4" fill="#d97706" />
            <circle cx="26" cy="24" r="18" fill="#fff6e5" stroke="#e02d1f" strokeWidth="3.2" />
            <circle cx="26" cy="24" r="7" fill="#fbbf24" stroke="#e02d1f" strokeWidth="1.4" />
            <rect x="8" y="37" width="8" height="8" rx="1" fill="#dc2626" stroke="#fde047" strokeWidth="0.9" />
            <rect x="54" y="10" width="64" height="13" rx="6" fill="#e02d1f" stroke="#fff6e5" strokeWidth="1.4" />
            <rect x="54" y="28" width="64" height="14" rx="3" fill="#fff8eb" stroke="#e02d1f" strokeWidth="1.3" />
          </>
        )}

        {theme.id === 'cyber-neon' && (
          <>
            <line x1="46" y1="40" x2="126" y2="40" stroke="#00f5d4" strokeWidth="1" />
            <line x1="86" y1="24" x2="54" y2="48" stroke="#ff007f" strokeWidth="1" />
            <line x1="86" y1="24" x2="118" y2="48" stroke="#00f5d4" strokeWidth="1" />
            <circle cx="25" cy="25" r="18" fill="#160a38" stroke="#00f5d4" strokeWidth="2.4" />
            <circle cx="25" cy="25" r="7" fill="#ff007f" stroke="#ffffff" strokeWidth="1" />
          </>
        )}

        {theme.id === 'summer-apex' && (
          <>
            <circle cx="108" cy="13" r="8" fill="#fde047" />
            <path d="M0,44 Q66,36 132,44 L132,52 L0,52 Z" fill="#38bdf8" fillOpacity="0.6" />
            <circle cx="26" cy="25" r="18" fill="#38bdf8" stroke="#ffffff" strokeWidth="3.2" />
            <circle cx="26" cy="25" r="18" fill="none" stroke="#ff5e1a" strokeWidth="3.2" strokeDasharray="8 8" />
            <circle cx="26" cy="25" r="7" fill="#fde047" stroke="#0284c7" strokeWidth="1.3" />
          </>
        )}

        {theme.id === 'winter-alpine' && (
          <>
            {/* Pin 2 Style: Flat Mulled-Wine Poster, Cream Rim Wheel, Pine/Wine Wedges, Flat Baubles */}
            <circle cx="112" cy="14" r="11" fill="#285263" fillOpacity="0.7" />
            <circle cx="96" cy="44" r="12" fill="#1f4e3d" fillOpacity="0.75" />
            <circle cx="26" cy="26" r="18" fill="#1f4e3d" stroke="#ebe1cf" strokeWidth="3.2" />
            <path d="M26,26 L42,18 A18,18 0 0,1 42,34 Z" fill="#9e2b2c" />
            <path d="M26,26 L10,18 A18,18 0 0,0 10,34 Z" fill="#9e2b2c" />
            <circle cx="26" cy="26" r="7" fill="#ebe1cf" />
            <polygon points="26,15 23,20 29,20" fill="#ebe1cf" />
          </>
        )}

        {theme.id === 'phantom-halloween' && (
          <>
            <circle cx="106" cy="16" r="10" fill="#fde047" />
            <circle cx="26" cy="26" r="18" fill="#5b21b6" stroke="#ff7518" strokeWidth="2.8" />
            <circle cx="26" cy="26" r="8" fill="#ff7518" stroke="#a3e635" strokeWidth="1.2" />
            <rect x="54" y="27" width="60" height="12" rx="6" fill="#ff7518" />
          </>
        )}

        {theme.id === 'mid-autumn' && (
          <>
            <circle cx="108" cy="15" r="10" fill="#fffbeb" />
            <circle cx="26" cy="25" r="18" fill="#fff8e7" stroke="#f59e0b" strokeWidth="2.8" />
            <circle cx="26" cy="25" r="7.5" fill="#fde047" />
            <circle cx="10" cy="43" r="4.5" fill="#ffffff" />
            <circle cx="42" cy="43" r="4.5" fill="#ffffff" />
            <rect x="54" y="27" width="62" height="13" rx="3" fill="#fff9eb" stroke="#f59e0b" strokeWidth="1.2" />
          </>
        )}

        {theme.id === 'valentine-rose' && (
          <>
            <circle cx="26" cy="25" r="18" fill="#fbcfe8" stroke="#ffffff" strokeWidth="3" />
            <path
              d="M26 31 C26 31 19 26 19 21.5 C19 19.2 21 18 22.8 18 C24.3 18 25.4 19 26 20.2 C26.6 19 27.7 18 29.2 18 C31 18 33 19.2 33 21.5 C33 26 26 31 26 31 Z"
              fill="#e11d48"
              stroke="#ffffff"
              strokeWidth="1"
            />
            <rect x="54" y="26" width="62" height="14" rx="5" fill="#ffffff" stroke="#f43f5e" strokeWidth="1.2" />
          </>
        )}
      </svg>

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
              className="w-3.5 h-3.5 rounded-full border border-black/25 shadow"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
