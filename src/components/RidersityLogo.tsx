'use client';

import React, { useId } from 'react';
import type { ThemeId } from '@/lib/types';

export const RIDERSITY_BRAND_RED = '#e83227';

/**
 * Official 4-blade notched RiderSity wing mark extracted directly from `331.ai`
 * (normalized to tight bounding box `0 0 215.89 240`).
 */
export const RIDERSITY_WING_PATH =
  'M154.80 125.31L157.34 109.88L193.80 81.76L197.37 68.75L36.94 160.03L67.26 190.36L154.80 125.31ZM0.00 122.83L35.87 158.70L173.32 56.56L175.86 41.14L212.32 13.01L215.89 0.00L0.00 122.83ZM139.75 183.36L142.29 167.93L178.75 139.81L182.32 126.80L68.72 191.43L94.37 217.08L139.75 183.36ZM127.51 232.59L130.05 217.17L166.50 189.04L170.08 176.04L95.82 218.28L117.54 240.00L127.51 232.59Z';

/**
 * Official custom `RIDERSITY` logotype extracted directly from `331.ai`
 * (normalized to tight bounding box `0 0 650.30 60.04`).
 */
const RIDERSITY_WORD_PATH =
  'M44.19 37.95C45.49 37.95 46.25 37.46 46.50 36.49L54.31 6.95C54.39 6.88 54.43 6.75 54.43 6.59C54.43 5.86 53.90 5.49 52.85 5.49L43.11 5.49C41.81 5.49 41.04 5.98 40.80 6.97L32.99 36.50C32.99 36.58 32.95 36.71 32.89 36.87C32.89 37.59 33.41 37.95 34.47 37.95L44.19 37.95ZM80.42 10.86L74.69 32.58C74.03 35.02 72.29 37.24 69.44 39.23C66.59 41.23 63.54 42.51 60.29 43.08C60.37 43.48 61.51 46.15 63.70 51.07C65.90 56.00 67.00 58.53 67.00 58.70C67.00 59.35 66.51 59.67 65.54 59.67L42.24 59.67C40.94 59.67 40.13 59.23 39.80 58.33L35.05 44.79C34.64 43.89 33.91 43.44 32.85 43.44C31.72 43.44 30.98 43.93 30.66 44.91L27.25 58.22C26.92 59.19 26.14 59.67 24.92 59.67L1.59 59.67C0.53 59.67 0.00 59.31 0.00 58.58L0.00 58.21L13.67 6.95L13.67 6.34C13.67 5.37 12.98 4.23 11.59 2.93C10.21 1.63 9.52 0.85 9.52 0.61C9.52 0.20 9.89 0.00 10.62 0.00L69.68 0.00C72.86 0.00 75.48 0.81 77.55 2.44C79.63 4.07 80.67 6.14 80.67 8.66C80.67 9.39 80.58 10.13 80.42 10.86ZM82.69 59.67C81.64 59.67 81.11 59.31 81.11 58.58L81.11 58.21L94.77 6.95L94.77 6.34C94.77 5.37 94.08 4.23 92.70 2.93C91.31 1.63 90.63 0.85 90.63 0.61C90.63 0.20 90.99 -0.00 91.72 -0.00L121.87 -0.00C122.84 -0.00 123.33 0.41 123.33 1.22L123.33 1.59L108.32 58.21C108.00 59.19 107.22 59.67 106.00 59.67L82.69 59.67ZM165.79 6.96L153.58 52.73C153.58 52.89 153.57 53.01 153.55 53.09C153.55 53.90 154.08 54.30 155.13 54.30L164.90 54.30C166.12 54.30 166.89 53.78 167.21 52.72L179.30 6.95C179.37 6.88 179.42 6.75 179.42 6.59C179.42 5.86 178.89 5.49 177.84 5.49L168.10 5.49C166.80 5.49 166.03 5.98 165.79 6.96ZM136.58 2.93C135.20 1.63 134.51 0.85 134.51 0.61C134.51 0.20 134.88 -0.00 135.61 -0.00L194.67 -0.00C197.84 -0.00 200.47 0.81 202.54 2.44C204.62 4.07 205.66 6.14 205.66 8.66C205.66 9.39 205.57 10.13 205.41 10.86L195.28 48.81C194.55 51.83 192.58 54.39 189.36 56.50C186.15 58.62 182.67 59.67 178.93 59.67L126.58 59.67C125.52 59.67 124.99 59.31 124.99 58.58L124.99 58.21L138.66 6.95L138.66 6.34C138.66 5.37 137.97 4.23 136.58 2.93ZM283.83 0.00C284.89 0.00 285.42 0.41 285.42 1.22C285.42 4.07 284.40 5.49 282.37 5.49L252.35 5.49C251.04 5.49 250.27 5.98 250.03 6.95C246.69 19.48 245.02 25.83 245.02 25.99C245.02 26.81 245.55 27.21 246.61 27.21L276.63 27.21C277.28 27.21 277.61 27.34 277.61 27.58C277.61 27.74 277.36 27.95 276.87 28.19L271.99 31.48C270.94 32.22 269.75 32.58 268.45 32.58L245.14 32.58C243.84 32.58 243.07 33.11 242.83 34.17C239.49 46.70 237.83 53.00 237.83 53.08C237.83 53.90 238.35 54.30 239.41 54.30L269.43 54.30C270.08 54.30 270.41 54.43 270.41 54.67C270.41 54.83 270.16 55.08 269.67 55.40L264.80 58.58C263.73 59.31 262.60 59.67 261.37 59.67L210.86 59.67C209.79 59.67 209.27 59.31 209.27 58.58L209.27 58.21L222.94 6.95L222.94 6.34C222.94 5.37 222.25 4.23 220.86 2.93C219.48 1.63 218.78 0.85 218.78 0.61C218.78 0.20 219.15 0.00 219.88 0.00L283.83 0.00ZM355.70 5.58L327.38 5.49C326.08 5.49 325.31 5.98 325.07 6.97L317.25 36.50C317.25 36.58 317.22 36.71 317.16 36.87C317.16 37.59 317.68 37.95 318.74 37.95L355.70 5.58ZM364.69 10.86L358.95 32.58C358.30 35.02 356.55 37.24 353.71 39.23C350.86 41.23 347.81 42.51 344.55 43.08C344.64 43.48 345.77 46.15 347.97 51.07C350.17 56.00 351.27 58.53 351.27 58.70C351.27 59.35 350.78 59.67 349.80 59.67L326.51 59.67C325.21 59.67 324.39 59.23 324.07 58.33L319.31 44.79C318.91 43.89 318.18 43.44 317.12 43.44C315.98 43.44 315.25 43.93 314.93 44.91L311.51 58.22C311.18 59.19 310.41 59.67 309.19 59.67L285.86 59.67C284.80 59.67 284.27 59.31 284.27 58.58L284.27 58.21L297.94 6.95L297.94 6.34C297.94 5.37 297.25 4.23 295.86 2.93C294.48 1.63 293.79 0.85 293.79 0.61C293.79 0.20 294.16 0.00 294.89 0.00L353.95 0.00C357.12 0.00 359.75 0.81 361.82 2.44C363.90 4.07 364.93 6.14 364.93 8.66C364.93 9.39 364.85 10.13 364.69 10.86ZM403.45 21.72L428.71 21.72C431.88 21.72 434.51 22.52 436.58 24.10C438.65 25.69 439.69 27.74 439.69 30.26C439.69 31.08 439.57 31.85 439.33 32.58L435.06 48.81C434.24 51.83 432.25 54.39 429.08 56.50C425.90 58.62 422.40 59.67 418.58 59.67L366.23 59.67C365.66 59.67 365.38 59.55 365.38 59.31C365.38 59.14 365.58 58.90 365.99 58.58C370.38 55.73 373.23 54.30 374.53 54.30L404.55 54.30C405.85 54.30 406.62 53.78 406.86 52.72C409.22 43.77 410.41 39.26 410.41 39.17C410.41 38.36 409.92 37.95 408.94 37.95L383.68 37.95C380.51 37.95 377.88 37.16 375.81 35.57C373.73 33.99 372.70 31.93 372.70 29.41C372.70 28.68 372.82 27.95 373.06 27.21L377.33 10.86C378.15 7.93 380.14 5.39 383.31 3.23C386.49 1.08 389.98 -0.00 393.81 -0.00L446.16 -0.00C446.73 -0.00 447.01 0.12 447.01 0.37C447.01 0.61 446.81 0.85 446.40 1.10C442.01 4.03 439.16 5.49 437.86 5.49L407.84 5.49C406.54 5.49 405.77 5.98 405.52 6.95C403.16 15.90 401.98 20.42 401.98 20.50C401.98 21.31 402.47 21.72 403.45 21.72ZM447.57 59.67C446.52 59.67 445.99 59.31 445.99 58.58L445.99 58.21L459.66 6.95L459.66 6.34C459.66 5.37 458.97 4.23 457.58 2.93C456.20 1.63 455.51 0.85 455.51 0.61C455.51 0.20 455.87 -0.00 456.61 -0.00L486.75 -0.00C487.72 -0.00 488.21 0.41 488.21 1.22L488.21 1.59L473.20 58.21C472.88 59.19 472.10 59.67 470.88 59.67L447.57 59.67ZM508.30 58.33L521.97 7.08L521.97 6.83C521.97 6.02 521.44 5.61 520.38 5.61L503.91 5.61C502.61 5.61 501.63 5.25 500.98 4.51C498.62 2.16 497.44 0.89 497.44 0.73C497.44 0.41 497.81 0.24 498.54 0.24L569.32 0.24C570.37 0.24 570.90 0.61 570.90 1.34C570.90 4.19 569.88 5.61 567.85 5.61L551.38 5.61C550.08 5.61 549.30 6.10 549.06 7.08L535.51 58.33C535.19 59.31 534.41 59.80 533.19 59.80L509.89 59.80C508.83 59.80 508.30 59.43 508.30 58.70L508.30 58.33ZM649.20 0.12C649.93 0.12 650.30 0.33 650.30 0.73C650.30 0.89 650.18 1.14 649.93 1.46L623.33 31.24C622.52 32.14 621.99 33.11 621.74 34.17L615.40 58.21C615.07 59.27 614.30 59.80 613.08 59.80L590.02 60.04C588.96 60.04 588.43 59.63 588.43 58.82C588.43 58.74 588.47 58.66 588.55 58.58L595.02 34.17C595.18 33.60 595.26 33.07 595.26 32.58C594.94 32.26 594.65 31.85 594.41 31.36L582.57 6.83C582.16 6.10 581.19 4.90 579.64 3.23C578.10 1.57 577.32 0.69 577.32 0.61C577.32 0.29 577.69 0.12 578.42 0.12L608.56 0.12C609.87 0.12 610.68 0.57 611.01 1.46L617.72 20.38C617.88 20.79 618.13 20.99 618.45 20.99C618.77 20.99 619.10 20.79 619.43 20.38L636.39 1.46C637.20 0.57 638.22 0.12 639.44 0.12L649.20 0.12Z';

export type RidersityLogoVariant = 'horizontal' | 'stacked' | 'mark';
export type RidersityLogoTone = 'on-dark' | 'on-light' | 'mono-white';

interface LogoPaletteSpec {
  wingStops: [string, string, string?];
  wordFill: string;
  dropShadow?: string;
}

const THEME_LOGO_PALETTES: Record<ThemeId, LogoPaletteSpec> = {
  classic: {
    wingStops: ['#ff3b30', '#e83227'],
    wordFill: '#f2efe9',
    dropShadow: 'drop-shadow(0 1px 4px rgba(232, 50, 39, 0.28))',
  },
  'lunar-gold': {
    wingStops: ['#fff6bf', '#f7c348', '#d98a12'],
    wordFill: '#fff9ed',
    dropShadow: 'drop-shadow(0 1px 2px rgba(88, 10, 4, 0.42))',
  },
  'cyber-neon': {
    wingStops: ['#00f5d4', '#38bdf8', '#ff2a85'],
    wordFill: '#ecfeff',
    dropShadow: 'drop-shadow(0 0 6px rgba(0, 245, 212, 0.36))',
  },
  'summer-apex': {
    wingStops: ['#fef08a', '#fb923c', '#f97316'],
    wordFill: '#f8fafc',
    dropShadow: 'drop-shadow(0 1px 2px rgba(4, 42, 74, 0.38))',
  },
  'winter-alpine': {
    wingStops: ['#fbedc6', '#deb368', '#b9873a'],
    wordFill: '#f5ebd8',
    dropShadow: 'drop-shadow(0 1px 2px rgba(32, 4, 7, 0.45))',
  },
  'phantom-halloween': {
    wingStops: ['#fde047', '#ff943d', '#ea580c'],
    wordFill: '#fef3c7',
    dropShadow: 'drop-shadow(0 0 6px rgba(255, 148, 61, 0.34))',
  },
  'mid-autumn': {
    wingStops: ['#fef9c3', '#facc15', '#ca8a04'],
    wordFill: '#fff8e7',
    dropShadow: 'drop-shadow(0 0 6px rgba(250, 204, 21, 0.3))',
  },
  'valentine-rose': {
    wingStops: ['#ffffff', '#ffe4e8', '#fecdd3'],
    wordFill: '#fff7f9',
    dropShadow: 'drop-shadow(0 1px 2px rgba(108, 10, 35, 0.38))',
  },
};

const TONE_LOGO_PALETTES: Record<RidersityLogoTone, LogoPaletteSpec> = {
  'on-dark': {
    wingStops: ['#ff4136', '#e83227'],
    wordFill: '#f2efe9',
  },
  'on-light': {
    wingStops: ['#f03a2f', '#d92318'],
    wordFill: '#1b1a17',
  },
  'mono-white': {
    wingStops: ['#ffffff', '#ffffff'],
    wordFill: '#ffffff',
  },
};

interface RidersityLogoProps {
  className?: string;
  height?: number;
  variant?: RidersityLogoVariant;
  tone?: RidersityLogoTone;
  themeId?: ThemeId;
}

export function RidersityLogo({
  className = '',
  height = 34,
  variant = 'horizontal',
  tone = 'on-dark',
  themeId,
}: RidersityLogoProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `rsLogoWing_${uid}`;
  const palette = themeId
    ? THEME_LOGO_PALETTES[themeId]
    : TONE_LOGO_PALETTES[tone];

  const renderDefs = () => (
    <defs>
      <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={palette.wingStops[0]} />
        {palette.wingStops[2] ? (
          <>
            <stop offset="52%" stopColor={palette.wingStops[1]} />
            <stop offset="100%" stopColor={palette.wingStops[2]} />
          </>
        ) : (
          <stop offset="100%" stopColor={palette.wingStops[1]} />
        )}
      </linearGradient>
    </defs>
  );

  const filterStyle = palette.dropShadow
    ? { height, filter: palette.dropShadow }
    : { height };

  if (variant === 'mark') {
    return (
      <div className={`inline-flex items-center shrink-0 select-none ${className}`}>
        <svg
          style={filterStyle}
          viewBox="0 0 215.89 240"
          fill="none"
          role="img"
          aria-label="RiderSity 騎域騎士部品"
          className="w-auto max-w-none shrink-0 block"
        >
          {renderDefs()}
          <path d={RIDERSITY_WING_PATH} fill={`url(#${gradId})`} />
        </svg>
      </div>
    );
  }

  if (variant === 'stacked') {
    return (
      <div className={`inline-flex items-center shrink-0 select-none ${className}`}>
        <svg
          style={filterStyle}
          viewBox="0 0 259.33 284"
          fill="none"
          role="img"
          aria-label="RiderSity 騎域騎士部品"
          className="w-auto max-w-none shrink-0 block"
        >
          {renderDefs()}
          <g transform="translate(21.72, 0)">
            <path d={RIDERSITY_WING_PATH} fill={`url(#${gradId})`} />
          </g>
          <g transform="translate(0, 260) scale(0.398786)">
            <path
              d={RIDERSITY_WORD_PATH}
              fill={palette.wordFill}
              fillRule="evenodd"
            />
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center shrink-0 select-none ${className}`}>
      <svg
        style={filterStyle}
        viewBox="0 0 1002 240"
        fill="none"
        role="img"
        aria-label="RiderSity 騎域騎士部品"
        className="w-auto max-w-none shrink-0 block"
      >
        {renderDefs()}
        <path d={RIDERSITY_WING_PATH} fill={`url(#${gradId})`} />
        <g transform="translate(195.61, 136) scale(1.24)">
          <path
            d={RIDERSITY_WORD_PATH}
            fill={palette.wordFill}
            fillRule="evenodd"
          />
        </g>
      </svg>
    </div>
  );
}
