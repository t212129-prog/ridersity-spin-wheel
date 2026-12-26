'use client';

import React from 'react';
import type { ThemeId } from '@/lib/types';

interface ThemeStageBackdropProps {
  themeId: ThemeId;
}

const FALLING_SLOTS = [
  { left: '6%', delay: '0s', dur: '13s', size: 16 },
  { left: '15%', delay: '3.2s', dur: '15s', size: 12 },
  { left: '26%', delay: '6.5s', dur: '12s', size: 18 },
  { left: '38%', delay: '1.8s', dur: '16s', size: 13 },
  { left: '52%', delay: '5.1s', dur: '14s', size: 15 },
  { left: '64%', delay: '2.4s', dur: '13.5s', size: 11 },
  { left: '75%', delay: '7.4s', dur: '15.5s', size: 17 },
  { left: '86%', delay: '0.9s', dur: '12.5s', size: 14 },
  { left: '93%', delay: '4.3s', dur: '14.5s', size: 12 },
];

const RISING_SLOTS = [
  { left: '10%', delay: '0s', dur: '9s', size: 5 },
  { left: '22%', delay: '2.5s', dur: '11s', size: 4 },
  { left: '36%', delay: '4.2s', dur: '8.5s', size: 6 },
  { left: '58%', delay: '1.4s', dur: '10.5s', size: 5 },
  { left: '73%', delay: '3.6s', dur: '9.5s', size: 4 },
  { left: '88%', delay: '5.2s', dur: '11.5s', size: 6 },
];

export function ThemeStageBackdrop({ themeId }: ThemeStageBackdropProps) {
  if (themeId === 'classic') return null;

  if (themeId === 'lunar-gold') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      >
        {/* Subtle Oriental Brocade Lattice Watermark */}
        <svg className="absolute inset-0 w-full h-full opacity-[0.11]">
          <defs>
            <pattern
              id="rs_lunar_lattice"
              width="56"
              height="56"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M28 0 L56 28 L28 56 L0 28 Z M28 10 L46 28 L28 46 L10 28 Z"
                fill="none"
                stroke="#fcd34d"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#rs_lunar_lattice)" />
        </svg>

        {/* Top-Left & Top-Right Golden Auspicious Cloud & Fretwork Framing */}
        <svg
          viewBox="0 0 220 160"
          className="absolute top-12 left-0 w-44 sm:w-60 opacity-40"
        >
          <path
            d="M0,12 H110 V32 H90 V22 H20 V95 H32 V115 H12 Z"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2"
          />
          <path
            d="M18,68 C18,52 38,46 48,58 C56,40 84,42 90,60 C106,56 118,72 106,84 H24 C14,84 12,74 18,68 Z"
            fill="#fbbf24"
            fillOpacity="0.22"
            stroke="#fde68a"
            strokeWidth="1.4"
          />
        </svg>
        <svg
          viewBox="0 0 220 160"
          className="absolute top-12 right-0 w-44 sm:w-60 opacity-40 -scale-x-100"
        >
          <path
            d="M0,12 H110 V32 H90 V22 H20 V95 H32 V115 H12 Z"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2"
          />
          <path
            d="M18,68 C18,52 38,46 48,58 C56,40 84,42 90,60 C106,56 118,72 106,84 H24 C14,84 12,74 18,68 Z"
            fill="#fbbf24"
            fillOpacity="0.22"
            stroke="#fde68a"
            strokeWidth="1.4"
          />
        </svg>

        {/* Swaying Hanging 3D Imperial Palace Lanterns (Left & Right) */}
        <div className="hidden md:block absolute top-14 left-8 lg:left-14 RS-lantern-sway opacity-85">
          <svg width="74" height="156" viewBox="0 0 74 156">
            <line x1="37" y1="0" x2="37" y2="24" stroke="#fbbf24" strokeWidth="2" />
            <rect x="23" y="22" width="28" height="7" rx="2" fill="#f59e0b" stroke="#fef08a" strokeWidth="1" />
            <ellipse cx="37" cy="58" rx="30" ry="28" fill="#dc2626" stroke="#fbbf24" strokeWidth="2" />
            <ellipse cx="37" cy="58" rx="18" ry="27" fill="none" stroke="#fde68a" strokeOpacity="0.55" strokeWidth="1.2" />
            <ellipse cx="37" cy="58" rx="7" ry="27" fill="none" stroke="#fde68a" strokeOpacity="0.45" strokeWidth="1" />
            <circle cx="37" cy="58" r="9" fill="#fef08a" fillOpacity="0.35" />
            <rect x="24" y="84" width="26" height="7" rx="2" fill="#f59e0b" stroke="#fef08a" strokeWidth="1" />
            <polygon points="37,93 43,100 37,107 31,100" fill="#fbbf24" />
            <line x1="33" y1="106" x2="31" y2="148" stroke="#f59e0b" strokeWidth="1.6" />
            <line x1="37" y1="107" x2="37" y2="152" stroke="#fde047" strokeWidth="1.8" />
            <line x1="41" y1="106" x2="43" y2="148" stroke="#f59e0b" strokeWidth="1.6" />
          </svg>
        </div>

        <div
          className="hidden md:block absolute top-14 right-8 lg:right-14 RS-lantern-sway opacity-85"
          style={{ animationDelay: '-2.2s' }}
        >
          <svg width="64" height="140" viewBox="0 0 74 156">
            <line x1="37" y1="0" x2="37" y2="24" stroke="#fbbf24" strokeWidth="2" />
            <rect x="23" y="22" width="28" height="7" rx="2" fill="#f59e0b" stroke="#fef08a" strokeWidth="1" />
            <ellipse cx="37" cy="58" rx="30" ry="28" fill="#dc2626" stroke="#fbbf24" strokeWidth="2" />
            <ellipse cx="37" cy="58" rx="18" ry="27" fill="none" stroke="#fde68a" strokeOpacity="0.55" strokeWidth="1.2" />
            <circle cx="37" cy="58" r="9" fill="#fef08a" fillOpacity="0.35" />
            <rect x="24" y="84" width="26" height="7" rx="2" fill="#f59e0b" stroke="#fef08a" strokeWidth="1" />
            <polygon points="37,93 43,100 37,107 31,100" fill="#fbbf24" />
            <line x1="33" y1="106" x2="31" y2="146" stroke="#f59e0b" strokeWidth="1.6" />
            <line x1="37" y1="107" x2="37" y2="150" stroke="#fde047" strokeWidth="1.8" />
            <line x1="41" y1="106" x2="43" y2="146" stroke="#f59e0b" strokeWidth="1.6" />
          </svg>
        </div>

        {/* Rising Gold-Foil Sparks */}
        {RISING_SLOTS.map((s, idx) => (
          <span
            key={idx}
            className="RS-ember-rise absolute bottom-4 rotate-45 bg-gradient-to-br from-[#fffbeb] to-[#f59e0b] shadow-[0_0_10px_#fbbf24]"
            style={{
              left: s.left,
              width: s.size,
              height: s.size,
              animationDelay: s.delay,
              animationDuration: s.dur,
            }}
          />
        ))}
      </div>
    );
  }

  if (themeId === 'cyber-neon') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      >
        {/* Perspective Neon Laser Synthwave Grid Floor */}
        <svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 w-full h-[46vh] opacity-40"
        >
          <defs>
            <linearGradient id="rs_cyber_grid_fade" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0" />
              <stop offset="28%" stopColor="#22d3ee" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#d946ef" stopOpacity="0.75" />
            </linearGradient>
          </defs>
          <line x1="0" y1="60" x2="1440" y2="60" stroke="#22d3ee" strokeOpacity="0.35" strokeWidth="1.5" />
          {[95, 138, 190, 255, 330, 415].map((y, i) => (
            <line
              key={i}
              x1="0"
              y1={y}
              x2="1440"
              y2={y}
              stroke={i % 2 === 0 ? '#22d3ee' : '#e879f9'}
              strokeOpacity={0.18 + i * 0.08}
              strokeWidth="1.2"
            />
          ))}
          {[-400, -160, 80, 280, 460, 620, 720, 820, 980, 1160, 1360, 1600, 1840].map(
            (bx, i) => (
              <line
                key={i}
                x1="720"
                y1="60"
                x2={bx}
                y2="420"
                stroke="url(#rs_cyber_grid_fade)"
                strokeWidth="1.3"
              />
            )
          )}
        </svg>

        {/* Holographic HUD Corner Brackets & Circuit Traces */}
        <svg viewBox="0 0 240 160" className="absolute top-14 left-2 w-48 sm:w-64 opacity-45">
          <polyline
            points="10,76 10,16 26,4 148,4"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="2"
          />
          <polyline
            points="22,52 22,20 105,20 122,34 195,34"
            fill="none"
            stroke="#e879f9"
            strokeWidth="1.2"
            strokeDasharray="5 3"
          />
          <circle cx="195" cy="34" r="3" fill="#e879f9" />
          <rect x="24" y="8" width="18" height="4" fill="#22d3ee" />
          <rect x="46" y="8" width="8" height="4" fill="#22d3ee" fillOpacity="0.5" />
        </svg>

        <svg
          viewBox="0 0 240 160"
          className="absolute top-14 right-2 w-48 sm:w-64 opacity-45 -scale-x-100"
        >
          <polyline
            points="10,76 10,16 26,4 148,4"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="2"
          />
          <polyline
            points="22,52 22,20 105,20 122,34 195,34"
            fill="none"
            stroke="#e879f9"
            strokeWidth="1.2"
            strokeDasharray="5 3"
          />
          <circle cx="195" cy="34" r="3" fill="#e879f9" />
          <rect x="24" y="8" width="18" height="4" fill="#22d3ee" />
        </svg>

        {/* Sweeping Laser Scanline */}
        <div
          className="RS-cyber-scan absolute inset-x-0 h-[2px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #22d3ee 25%, #e879f9 75%, transparent 100%)',
            boxShadow: '0 0 16px #22d3ee',
          }}
        />
      </div>
    );
  }

  if (themeId === 'summer-apex') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      >
        {/* Top Solar Sunburst Halo & Diagonal Sunbeams */}
        <div
          className="absolute -top-28 right-[12%] w-[460px] h-[460px] rounded-full blur-3xl opacity-45"
          style={{
            background:
              'radial-gradient(circle, rgba(253,224,71,0.65) 0%, rgba(255,115,0,0.35) 42%, transparent 72%)',
          }}
        />

        {/* Topographic Mountain Pass Contour Lines & Coastal Ridge SVG */}
        <svg
          viewBox="0 0 1440 800"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full opacity-30"
        >
          <path
            d="M-50,240 C260,150 480,340 780,220 C1060,110 1240,260 1500,170"
            fill="none"
            stroke="#7dd3fc"
            strokeWidth="1.3"
            strokeDasharray="8 5"
          />
          <path
            d="M-50,310 C280,210 510,400 810,275 C1090,165 1260,310 1500,225"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1.2"
          />
          <path
            d="M-50,390 C310,290 540,470 840,340 C1120,220 1290,375 1500,290"
            fill="none"
            stroke="#fb923c"
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
          {/* Distant Mountain Pass Horizon Silhouette */}
          <polygon
            points="0,800 0,660 210,565 410,635 670,520 930,630 1190,545 1440,640 1440,800"
            fill="#07192b"
            fillOpacity="0.7"
          />
          <path
            d="M0,660 L210,565 L410,635 L670,520 L930,630 L1190,545 L1440,640"
            fill="none"
            stroke="#ff8533"
            strokeOpacity="0.45"
            strokeWidth="2"
          />
        </svg>
      </div>
    );
  }

  if (themeId === 'winter-alpine') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      >
        {/* Festive Pine Bough, Holly Berries & Golden Star Corner Garlands */}
        <svg viewBox="0 0 260 150" className="absolute top-12 left-0 w-52 sm:w-68 opacity-75">
          <path
            d="M0,18 Q70,55 155,10 Q110,45 185,32 Q105,68 45,62 Q35,96 0,115 Z"
            fill="#0a4730"
            stroke="#34d399"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <circle cx="46" cy="38" r="6" fill="#dc2626" />
          <circle cx="57" cy="43" r="5" fill="#ef4444" />
          <circle cx="49" cy="50" r="5" fill="#b91c1c" />
          <circle cx="44" cy="36" r="1.6" fill="#ffffff" fillOpacity="0.7" />
          {/* Hanging Golden Ornament Ball */}
          <line x1="98" y1="12" x2="98" y2="54" stroke="#fde68a" strokeWidth="1.4" />
          <circle cx="98" cy="64" r="11" fill="#d97706" stroke="#fef08a" strokeWidth="1.5" />
          <circle cx="94" cy="60" r="3" fill="#fffbeb" fillOpacity="0.7" />
        </svg>

        <svg
          viewBox="0 0 260 150"
          className="absolute top-12 right-0 w-52 sm:w-68 opacity-75 -scale-x-100"
        >
          <path
            d="M0,18 Q70,55 155,10 Q110,45 185,32 Q105,68 45,62 Q35,96 0,115 Z"
            fill="#0a4730"
            stroke="#34d399"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <circle cx="46" cy="38" r="6" fill="#dc2626" />
          <circle cx="57" cy="43" r="5" fill="#ef4444" />
          <circle cx="49" cy="50" r="5" fill="#b91c1c" />
          <line x1="98" y1="12" x2="98" y2="54" stroke="#fde68a" strokeWidth="1.4" />
          <circle cx="98" cy="64" r="11" fill="#c81e32" stroke="#fef08a" strokeWidth="1.5" />
          <circle cx="94" cy="60" r="3" fill="#fffbeb" fillOpacity="0.7" />
        </svg>

        {/* Animated Falling Vector Crystal Snowflakes */}
        {FALLING_SLOTS.map((s, idx) => (
          <svg
            key={idx}
            viewBox="-12 -12 24 24"
            className="RS-petal-drift absolute -top-6 opacity-70"
            style={{
              left: s.left,
              width: s.size,
              height: s.size,
              animationDelay: s.delay,
              animationDuration: s.dur,
            }}
          >
            <g stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round">
              <line x1="0" y1="-10" x2="0" y2="10" />
              <line x1="-8.6" y1="-5" x2="8.6" y2="5" />
              <line x1="-8.6" y1="5" x2="8.6" y2="-5" />
            </g>
            <circle cx="0" cy="0" r="2.2" fill="#fde68a" />
          </svg>
        ))}
      </div>
    );
  }

  if (themeId === 'phantom-halloween') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      >
        {/* Glowing Harvest Blood-Amber Full Moon & Bats */}
        <div className="hidden sm:block absolute top-20 right-12 lg:right-20 opacity-75">
          <div className="relative w-32 h-32 rounded-full bg-gradient-to-br from-[#fef08a] via-[#fb923c] to-[#ea580c] shadow-[0_0_70px_rgba(255,115,0,0.55)]">
            <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full">
              <circle cx="38" cy="42" r="11" fill="#c2410c" fillOpacity="0.22" />
              <circle cx="76" cy="68" r="15" fill="#9a3412" fillOpacity="0.2" />
              {/* Flying Bat Silhouette Across Moon */}
              <path
                d="M18,56 Q34,42 48,54 Q54,48 60,52 Q66,48 72,54 Q86,42 102,56 Q86,58 78,68 Q68,60 60,66 Q52,60 42,68 Q34,58 18,56 Z"
                fill="#1b0730"
              />
            </svg>
          </div>
        </div>

        {/* Wrought-Iron Gothic Spiderwebs in Top Corners */}
        <svg viewBox="0 0 180 180" className="absolute top-14 left-0 w-44 sm:w-56 opacity-35">
          <g stroke="#c084fc" strokeWidth="1.2" fill="none">
            <line x1="0" y1="0" x2="170" y2="25" />
            <line x1="0" y1="0" x2="150" y2="85" />
            <line x1="0" y1="0" x2="105" y2="145" />
            <line x1="0" y1="0" x2="35" y2="170" />
            <path d="M45,7 Q42,24 38,22 Q32,38 25,36 Q16,46 9,45" />
            <path d="M90,13 Q84,42 78,45 Q66,70 55,76 Q34,92 18,90" />
            <path d="M135,20 Q122,64 115,66 Q96,102 80,110 Q50,132 27,132" />
          </g>
        </svg>

        <svg
          viewBox="0 0 180 180"
          className="absolute top-14 right-0 w-44 sm:w-56 opacity-30 -scale-x-100"
        >
          <g stroke="#fb923c" strokeWidth="1.2" fill="none">
            <line x1="0" y1="0" x2="170" y2="25" />
            <line x1="0" y1="0" x2="150" y2="85" />
            <line x1="0" y1="0" x2="105" y2="145" />
            <line x1="0" y1="0" x2="35" y2="170" />
            <path d="M90,13 Q84,42 78,45 Q66,70 55,76 Q34,92 18,90" />
            <path d="M135,20 Q122,64 115,66 Q96,102 80,110 Q50,132 27,132" />
          </g>
        </svg>

        {/* Rising Pumpkin-Flame Embers */}
        {RISING_SLOTS.map((s, idx) => (
          <span
            key={idx}
            className="RS-ember-rise absolute bottom-3 rounded-full bg-gradient-to-t from-[#ff6b00] to-[#fde047] shadow-[0_0_10px_#ff6b00]"
            style={{
              left: s.left,
              width: s.size,
              height: s.size,
              animationDelay: s.delay,
              animationDuration: s.dur,
            }}
          />
        ))}
      </div>
    );
  }

  if (themeId === 'mid-autumn') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      >
        {/* Radiant Full Moon & Drifting Auspicious Silver-Gold Clouds */}
        <div className="hidden sm:block absolute top-18 right-10 lg:right-20 opacity-85">
          <div className="relative w-36 h-36 rounded-full bg-gradient-to-br from-[#fffef5] via-[#fef08a] to-[#f59e0b] shadow-[0_0_90px_rgba(253,224,71,0.55)]">
            <div className="absolute -inset-5 rounded-full border border-[#fde68a]/25" />
          </div>
          <svg
            viewBox="0 0 220 70"
            className="RS-cloud-drift absolute -bottom-3 -left-14 w-52 opacity-85"
          >
            <path
              d="M22,52 C12,52 10,38 22,36 C26,20 50,18 58,30 C68,12 102,14 110,32 C124,24 146,32 146,46 C160,44 166,54 152,56 H22 Z"
              fill="#173263"
              stroke="#fde68a"
              strokeWidth="1.6"
            />
          </svg>
        </div>

        {/* Left Drifting Golden Cloud & Constellation Stars */}
        <svg
          viewBox="0 0 240 90"
          className="RS-cloud-drift absolute top-24 left-4 w-48 sm:w-60 opacity-45"
          style={{ animationDelay: '-5s' }}
        >
          <path
            d="M20,62 C8,62 8,46 22,44 C28,26 56,24 66,38 C78,18 114,20 124,40 C140,32 162,42 160,56 H20 Z"
            fill="#1e3a6e"
            stroke="#fcd34d"
            strokeWidth="1.5"
          />
        </svg>

        {/* Falling Golden Osmanthus Blossoms (4-Petal Gold Flowers) */}
        {FALLING_SLOTS.map((s, idx) => (
          <svg
            key={idx}
            viewBox="-10 -10 20 20"
            className="RS-petal-drift absolute -top-6 opacity-80"
            style={{
              left: s.left,
              width: s.size - 2,
              height: s.size - 2,
              animationDelay: s.delay,
              animationDuration: s.dur,
            }}
          >
            <g fill="#fcd34d">
              <ellipse cx="0" cy="-4.5" rx="2.6" ry="4" />
              <ellipse cx="0" cy="4.5" rx="2.6" ry="4" />
              <ellipse cx="-4.5" cy="0" rx="4" ry="2.6" />
              <ellipse cx="4.5" cy="0" rx="4" ry="2.6" />
            </g>
            <circle cx="0" cy="0" r="1.6" fill="#fffbeb" />
          </svg>
        ))}
      </div>
    );
  }

  // valentine-rose
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      {/* Champagne-Pink & Rose-Gold Silk Ribbon Waves */}
      <svg
        viewBox="0 0 1440 800"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-30"
      >
        <defs>
          <linearGradient id="rs_rose_silk" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fecdd3" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#fb7185" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.4" />
          </linearGradient>
        </defs>
        <path
          d="M-80,140 C320,20 620,310 980,150 C1220,40 1380,160 1520,110"
          fill="none"
          stroke="url(#rs_rose_silk)"
          strokeWidth="2.2"
        />
        <path
          d="M-80,620 C290,480 680,740 1060,570 C1260,480 1390,560 1520,520"
          fill="none"
          stroke="url(#rs_rose_silk)"
          strokeWidth="1.8"
        />
      </svg>

      {/* Art-Nouveau Rose-Gold Filigree Corners */}
      <svg viewBox="0 0 180 140" className="absolute top-14 left-2 w-40 sm:w-52 opacity-45">
        <path
          d="M10,110 V24 C10,14 18,10 28,10 H130 M10,44 C34,44 46,28 46,10"
          fill="none"
          stroke="#fecdd3"
          strokeWidth="1.6"
        />
        <path
          d="M28,28 C28,21 37,21 37,27 C37,21 46,21 46,28 C46,35 37,41 37,41 C37,41 28,35 28,28 Z"
          fill="#fb7185"
          stroke="#ffe4e6"
          strokeWidth="1"
        />
      </svg>
      <svg
        viewBox="0 0 180 140"
        className="absolute top-14 right-2 w-40 sm:w-52 opacity-45 -scale-x-100"
      >
        <path
          d="M10,110 V24 C10,14 18,10 28,10 H130 M10,44 C34,44 46,28 46,10"
          fill="none"
          stroke="#fecdd3"
          strokeWidth="1.6"
        />
        <path
          d="M28,28 C28,21 37,21 37,27 C37,21 46,21 46,28 C46,35 37,41 37,41 C37,41 28,35 28,28 Z"
          fill="#fb7185"
          stroke="#ffe4e6"
          strokeWidth="1"
        />
      </svg>

      {/* Drifting Luminous Vector Rose Petals & Hearts */}
      {FALLING_SLOTS.map((s, idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          className="RS-petal-drift absolute -top-6 opacity-65"
          style={{
            left: s.left,
            width: s.size,
            height: s.size,
            animationDelay: s.delay,
            animationDuration: s.dur,
          }}
        >
          {idx % 2 === 0 ? (
            <path
              d="M12 20.5 C12 20.5 4 14.8 4 9.2 C4 6.2 6.4 4 9.2 4 C10.9 4 12 5 12 6.2 C12 5 13.1 4 14.8 4 C17.6 4 20 6.2 20 9.2 C20 14.8 12 20.5 12 20.5 Z"
              fill="#fb7185"
              stroke="#ffe4e6"
              strokeWidth="1.2"
            />
          ) : (
            <path
              d="M12 3 C17 5 20 11 17 17 C14 21 8 20 6 15 C4 10 7 4 12 3 Z"
              fill="#fda4af"
              fillOpacity="0.85"
            />
          )}
        </svg>
      ))}
    </div>
  );
}
