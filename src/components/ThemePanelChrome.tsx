'use client';

import React from 'react';
import { Check } from 'lucide-react';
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
              strokeWidth="1.6"
            />
          </svg>
        );
      case 'cyber-hud':
        return (
          <svg width={dim} height={dim} viewBox="0 0 18 18" fill="none">
            <path
              d="M1 15 V4 L4 1 H15"
              stroke={color}
              strokeWidth="2"
            />
            <rect x="4" y="4" width="3" height="3" fill={color} />
          </svg>
        );
      case 'aero-slash':
        return (
          <svg width={dim} height={dim} viewBox="0 0 18 18" fill="none">
            <polygon points="1,1 15,1 11,4 4,4 4,11 1,15" fill={color} />
          </svg>
        );
      case 'star-brass':
        return (
          <svg width={dim} height={dim} viewBox="0 0 18 18" fill="none">
            <path d="M1 14 V1 H14" stroke={color} strokeWidth="1.5" />
            <polygon
              points="6,2 7.2,4.8 10,6 7.2,7.2 6,10 4.8,7.2 2,6 4.8,4.8"
              fill={color}
            />
          </svg>
        );
      case 'gothic-spike':
        return (
          <svg width={dim} height={dim} viewBox="0 0 18 18" fill="none">
            <path d="M1 16 V1 H16" stroke={color} strokeWidth="1.6" />
            <polygon points="1,1 8,3 5,5 3,8" fill={color} />
          </svg>
        );
      case 'cloud-inlay':
        return (
          <svg width={dim} height={dim} viewBox="0 0 18 18" fill="none">
            <path
              d="M1 15 V5 C1 2.5 2.5 1 5 1 H15 M5 9 C5 6.5 6.5 5 9 5"
              stroke={color}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <circle cx="5" cy="5" r="1.5" fill={color} />
          </svg>
        );
      case 'rose-filigree':
      default:
        return (
          <svg width={dim} height={dim} viewBox="0 0 18 18" fill="none">
            <path
              d="M1 14 V4 C1 2 2 1 4 1 H14"
              stroke={color}
              strokeWidth="1.5"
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

/**
 * Miniature SVG Scene + Wheel Sculpture Preview Banner for Admin 8-Theme Selector Cards
 */
export function ThemeArtPreviewBanner({
  theme,
  selected,
}: {
  theme: ThemeConfig;
  selected: boolean;
}) {
  return (
    <div
      className="relative h-14 w-full rounded-md border px-2.5 flex items-center justify-between mb-2.5 overflow-hidden"
      style={{
        borderColor: theme.panel.borderColor,
        background: `radial-gradient(ellipse 85% 90% at 30% 25%, ${theme.stage.spotPrimary} 0%, transparent 75%), linear-gradient(135deg, ${theme.stage.bgTop} 0%, ${theme.stage.bgMid} 100%)`,
      }}
    >
      {/* Mini Theme-Specific Scenic + Wheel Hub Emblem */}
      <svg viewBox="0 0 130 48" className="h-11 w-28 shrink-0">
        {theme.id === 'classic' && (
          <>
            <circle cx="24" cy="24" r="19" fill="#171715" stroke="#e60012" strokeWidth="2.2" />
            <circle cx="24" cy="24" r="11" fill="#b8b5ad" stroke="#111" strokeWidth="1.2" />
            <circle cx="24" cy="24" r="6" fill="#111" stroke="#e6b43c" strokeWidth="1" />
            <polygon points="24,41 20,47 28,47" fill="#ff3341" />
            <rect x="52" y="13" width="62" height="9" rx="2" fill="#21211f" stroke="#45443f" strokeWidth="1" />
            <rect x="52" y="26" width="62" height="10" rx="2" fill="#e60012" />
          </>
        )}

        {theme.id === 'lunar-gold' && (
          <>
            {/* Mini Gold Coin Drum Wheel + Hanging Lantern */}
            <circle cx="24" cy="24" r="19" fill="#7f1d1d" stroke="#fbbf24" strokeWidth="2.5" />
            <circle cx="24" cy="24" r="10" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.2" />
            <rect x="20.5" y="20.5" width="7" height="7" fill="#450a0a" stroke="#fef08a" strokeWidth="0.9" />
            <ellipse cx="104" cy="18" rx="9" ry="8" fill="#dc2626" stroke="#fbbf24" strokeWidth="1.2" />
            <line x1="104" y1="26" x2="104" y2="36" stroke="#fde047" strokeWidth="1.4" />
            <rect x="50" y="27" width="42" height="9" rx="2" fill="#f59e0b" />
          </>
        )}

        {theme.id === 'cyber-neon' && (
          <>
            {/* Mini Holographic Reactor + Perspective Laser Grid */}
            <line x1="46" y1="36" x2="126" y2="36" stroke="#22d3ee" strokeWidth="1" />
            <line x1="86" y1="22" x2="54" y2="44" stroke="#e879f9" strokeWidth="0.9" />
            <line x1="86" y1="22" x2="118" y2="44" stroke="#22d3ee" strokeWidth="0.9" />
            <polygon
              points="24,4 41,14 41,34 24,44 7,34 7,14"
              fill="#090d24"
              stroke="#22d3ee"
              strokeWidth="2"
            />
            <circle cx="24" cy="24" r="9" fill="none" stroke="#e879f9" strokeWidth="1.6" strokeDasharray="4 2" />
            <circle cx="24" cy="24" r="4" fill="#67e8f9" />
          </>
        )}

        {theme.id === 'summer-apex' && (
          <>
            {/* Mini Sunburst Compass Wheel + Mountain Ridge */}
            <circle cx="102" cy="14" r="9" fill="#fde047" fillOpacity="0.85" />
            <polygon points="48,42 72,24 94,35 114,20 128,42" fill="#0c263e" stroke="#38bdf8" strokeWidth="1.1" />
            <circle cx="24" cy="24" r="19" fill="#0284c7" stroke="#f8fafc" strokeWidth="2.4" />
            <polygon points="24,8 27,21 40,24 27,27 24,40 21,27 8,24 21,21" fill="#ff5500" stroke="#fff" strokeWidth="0.8" />
          </>
        )}

        {theme.id === 'winter-alpine' && (
          <>
            {/* Mini Snowflake Wreath Wheel + Holly */}
            <circle cx="24" cy="24" r="19" fill="#0f5c3e" stroke="#fde68a" strokeWidth="2.4" />
            <circle cx="24" cy="24" r="15" fill="none" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="4 3" />
            <g stroke="#ffffff" strokeWidth="1.6">
              <line x1="24" y1="13" x2="24" y2="35" />
              <line x1="14.5" y1="18.5" x2="33.5" y2="29.5" />
              <line x1="14.5" y1="29.5" x2="33.5" y2="18.5" />
            </g>
            <rect x="52" y="25" width="58" height="10" rx="2" fill="#c81e32" stroke="#fde68a" strokeWidth="1" />
          </>
        )}

        {theme.id === 'phantom-halloween' && (
          <>
            {/* Mini Gothic Pumpkin Wheel + Harvest Moon & Bat */}
            <circle cx="104" cy="17" r="10" fill="#fb923c" />
            <path d="M94,17 Q100,12 104,16 Q108,12 114,17 Q107,19 104,22 Q101,19 94,17 Z" fill="#1e0b36" />
            <circle cx="24" cy="24" r="19" fill="#2e1065" stroke="#ff6b00" strokeWidth="2.3" />
            <circle cx="24" cy="24" r="9" fill="#ff6b00" />
            <polygon points="20,22 22,19 23,22" fill="#160626" />
            <polygon points="25,22 26,19 28,22" fill="#160626" />
            <path d="M19,26 Q24,30 29,26" stroke="#160626" strokeWidth="1.6" fill="none" />
          </>
        )}

        {theme.id === 'mid-autumn' && (
          <>
            {/* Mini Full-Moon Astrolabe Wheel + Clouds */}
            <circle cx="104" cy="16" r="10" fill="#fef08a" />
            <path d="M78,25 C84,19 96,20 100,25 H118 C122,25 122,31 116,31 H78 Z" fill="#1e3f7a" stroke="#fcd34d" strokeWidth="1" />
            <circle cx="24" cy="24" r="19" fill="#152c59" stroke="#fcd34d" strokeWidth="2.4" />
            <circle cx="24" cy="24" r="10" fill="#fef3c7" />
            <ellipse cx="25" cy="25" rx="4.5" ry="3" fill="#d97706" />
            <ellipse cx="22" cy="20" rx="1.4" ry="3.2" transform="rotate(-20 22 20)" fill="#d97706" />
          </>
        )}

        {theme.id === 'valentine-rose' && (
          <>
            {/* Mini Rose-Gold Pearl Jewelry Wheel + Ruby Heart */}
            <circle cx="24" cy="24" r="19" fill="#4c0519" stroke="#fecdd3" strokeWidth="2.4" />
            <circle cx="24" cy="24" r="15" fill="none" stroke="#fff1f2" strokeWidth="1.2" strokeDasharray="2 3" />
            <path
              d="M24 31 C24 31 16 25.5 16 20.5 C16 18 18 16.5 20.2 16.5 C22 16.5 23.3 17.6 24 19 C24.7 17.6 26 16.5 27.8 16.5 C30 16.5 32 18 32 20.5 C32 25.5 24 31 24 31 Z"
              fill="#fb7185"
              stroke="#fff1f2"
              strokeWidth="1"
            />
            <rect x="52" y="25" width="58" height="10" rx="5" fill="#e11d48" stroke="#fecdd3" strokeWidth="1" />
          </>
        )}
      </svg>

      {/* Right Swatch Triad & Selected Check */}
      <div className="flex flex-col items-end justify-between h-full py-1 shrink-0">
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
              className="w-3.5 h-3.5 rounded-full border border-white/50 shadow"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
