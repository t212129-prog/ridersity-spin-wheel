'use client';

import React from 'react';
import type { ThemeId } from '@/lib/types';

interface ThemeStageBackdropProps {
  themeId: ThemeId;
}

const STUDIO_BACKDROP_MAP: Partial<Record<ThemeId, string>> = {
  'lunar-gold': '/themes/lunar-gold.jpg',
  'cyber-neon': '/themes/cyber-neon.jpg',
  'summer-apex': '/themes/summer-apex.jpg',
  'winter-alpine': '/themes/winter-alpine.jpg',
  'phantom-halloween': '/themes/phantom-halloween.jpg',
  'mid-autumn': '/themes/mid-autumn.jpg',
  'valentine-rose': '/themes/valentine-rose.jpg',
};

const AMBIENT_MOTES = [
  { left: '12%', delay: '0s', dur: '14s', size: 6 },
  { left: '28%', delay: '3.5s', dur: '16s', size: 5 },
  { left: '46%', delay: '1.8s', dur: '13s', size: 7 },
  { left: '65%', delay: '5.2s', dur: '15s', size: 5 },
  { left: '82%', delay: '2.2s', dur: '14.5s', size: 6 },
];

export function getThemeBackdropUrl(themeId: ThemeId): string | null {
  return STUDIO_BACKDROP_MAP[themeId] ?? null;
}

export function ThemeStageBackdrop({ themeId }: ThemeStageBackdropProps) {
  if (themeId === 'classic') return null;

  const imgSrc = STUDIO_BACKDROP_MAP[themeId];
  if (!imgSrc) return null;

  const moteColor =
    themeId === 'winter-alpine'
      ? 'rgba(255, 250, 240, 0.75)'
      : themeId === 'valentine-rose'
        ? 'rgba(255, 182, 198, 0.7)'
        : themeId === 'cyber-neon'
          ? 'rgba(0, 245, 212, 0.65)'
          : themeId === 'summer-apex'
            ? 'rgba(255, 255, 255, 0.65)'
            : 'rgba(254, 232, 138, 0.72)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      {/* Nano Banana 3D Studio Architectural Stage Key-Art */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imgSrc}
        alt=""
        decoding="async"
        fetchPriority="high"
        className="w-full h-full object-cover object-[50%_62%] sm:object-center scale-[1.01] transition-opacity duration-300"
      />

      {/* Subtle Studio Atmospheric Depth & Center UI Legibility Veil */}
      <div
        className="absolute inset-0"
        style={{
          background:
            themeId === 'summer-apex'
              ? 'radial-gradient(ellipse 75% 65% at 50% 48%, rgba(255,255,255,0.12) 0%, rgba(7,45,78,0.14) 100%)'
              : themeId === 'lunar-gold' || themeId === 'valentine-rose'
                ? 'radial-gradient(ellipse 80% 70% at 50% 50%, rgba(255,255,255,0.06) 0%, rgba(90,15,25,0.1) 100%)'
                : 'radial-gradient(ellipse 80% 70% at 50% 48%, transparent 35%, rgba(0,0,0,0.34) 100%)',
        }}
      />

      {/* Gentle Floating 3D Studio Light Bokeh Motes */}
      {AMBIENT_MOTES.map((m, idx) => (
        <span
          key={idx}
          className="RS-ember-rise absolute bottom-8 rounded-full blur-[1px]"
          style={{
            left: m.left,
            width: m.size,
            height: m.size,
            backgroundColor: moteColor,
            boxShadow: `0 0 10px ${moteColor}`,
            animationDelay: m.delay,
            animationDuration: m.dur,
          }}
        />
      ))}
    </div>
  );
}
