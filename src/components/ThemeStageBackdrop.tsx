'use client';

import React from 'react';
import type { ThemeId } from '@/lib/types';

interface ThemeStageBackdropProps {
  themeId: ThemeId;
}

const FALLING_SLOTS = [
  { left: '7%', delay: '0s', dur: '13s', size: 17 },
  { left: '18%', delay: '3.2s', dur: '15s', size: 13 },
  { left: '29%', delay: '6.5s', dur: '12s', size: 18 },
  { left: '43%', delay: '1.8s', dur: '16s', size: 14 },
  { left: '57%', delay: '5.1s', dur: '14s', size: 16 },
  { left: '71%', delay: '2.4s', dur: '13.5s', size: 12 },
  { left: '83%', delay: '7.4s', dur: '15.5s', size: 17 },
  { left: '92%', delay: '0.9s', dur: '12.5s', size: 14 },
];

export function ThemeStageBackdrop({ themeId }: ThemeStageBackdropProps) {
  if (themeId === 'classic') return null;

  // ===========================================================================
  // 02. LUNAR NEW YEAR — Bright Warm Peach-Cream Sunburst, Clouds & Festive Foliage
  //     (Faithful to Pinterest Pin 220676450479228532)
  // ===========================================================================
  if (themeId === 'lunar-gold') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      >
        {/* Warm Radiating Sunburst Rays */}
        <div
          className="absolute inset-0 opacity-45"
          style={{
            background:
              'repeating-conic-gradient(from 0deg at 36% 48%, rgba(255,255,255,0.46) 0deg 9deg, transparent 9deg 20deg)',
          }}
        />

        {/* Pastel Peach-Coral Layered Horizon Clouds & Festive Foliage */}
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full"
        >
          {/* Soft Peach Clouds in Midground */}
          <g fill="#ffffff" fillOpacity="0.45">
            <circle cx="140" cy="310" r="78" />
            <circle cx="220" cy="325" r="58" />
            <circle cx="1260" cy="270" r="86" />
            <circle cx="1175" cy="295" r="62" />
          </g>

          {/* Bottom Warm Coral Stage Horizon & Cloud Waves */}
          <path
            d="M0,710 C160,640 320,730 500,680 C680,630 840,735 1040,675 C1210,625 1340,690 1440,660 L1440,900 L0,900 Z"
            fill="#ee5a3e"
            fillOpacity="0.45"
          />
          <path
            d="M0,775 C210,720 420,810 660,755 C900,700 1150,805 1440,745 L1440,900 L0,900 Z"
            fill="#d93223"
            fillOpacity="0.6"
          />

          {/* Left Colorful Festive Leaves & Curling Red Ribbon (Pin 1 Motif) */}
          <g transform="translate(0, 120)">
            <path d="M-10,90 Q55,35 95,78 Q45,115 -10,90 Z" fill="#2bb6a8" />
            <path d="M-15,135 Q70,95 108,142 Q48,175 -15,135 Z" fill="#8b5cf6" />
            <path d="M-10,50 Q48,10 74,45 Q36,75 -10,50 Z" fill="#fbbf24" />
            <path
              d="M0,180 C45,155 75,195 115,175 C95,212 52,202 0,218 Z"
              fill="#e02d1f"
            />
          </g>

          {/* Right Colorful Festive Leaves & Curling Red Ribbon */}
          <g transform="translate(1440, 130) scale(-1, 1)">
            <path d="M-10,90 Q55,35 95,78 Q45,115 -10,90 Z" fill="#2bb6a8" />
            <path d="M-15,135 Q70,95 108,142 Q48,175 -15,135 Z" fill="#8b5cf6" />
            <path d="M-10,50 Q48,10 74,45 Q36,75 -10,50 Z" fill="#fbbf24" />
            <path
              d="M0,180 C45,155 75,195 115,175 C95,212 52,202 0,218 Z"
              fill="#e02d1f"
            />
          </g>

          {/* Floating Glossy 3D Star Gold Coins */}
          {[
            { x: 135, y: 175, r: 18 },
            { x: 1295, y: 195, r: 20 },
            { x: 112, y: 620, r: 16 },
            { x: 1330, y: 590, r: 18 },
          ].map((c, i) => (
            <g key={i} transform={`translate(${c.x}, ${c.y})`}>
              <circle cx="2" cy="3" r={c.r} fill="#b45309" fillOpacity="0.35" />
              <circle cx="0" cy="0" r={c.r} fill="#fbbf24" stroke="#fffbeb" strokeWidth="2" />
              <circle cx="0" cy="0" r={c.r * 0.68} fill="#f59e0b" />
              <polygon
                points="0,-7 2,-2 7,-2 3,1 4.5,6 0,3 -4.5,6 -3,1 -7,-2 -2,-2"
                fill="#fef08a"
              />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  // ===========================================================================
  // 05. CHRISTMAS — Flat Retro Mulled-Wine Poster + Hanging Baubles & Snowflakes
  //     (Faithful to Pinterest Pin 461407924333959245!)
  // ===========================================================================
  if (themeId === 'winter-alpine') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full"
        >
          {/* Top Hanging Flat Translucent Bauble Ornaments on Thin Strings */}
          {/* Top-Left Green Bauble */}
          <line x1="110" y1="0" x2="110" y2="86" stroke="#ebe1cf" strokeOpacity="0.35" strokeWidth="1.5" />
          <rect x="98" y="82" width="24" height="12" rx="2" fill="#214d3d" fillOpacity="0.7" />
          <circle cx="110" cy="154" r="64" fill="#1f4e3d" fillOpacity="0.62" />

          {/* Top-Left Small Ochre Bauble */}
          <line x1="235" y1="0" x2="235" y2="54" stroke="#ebe1cf" strokeOpacity="0.3" strokeWidth="1.2" />
          <rect x="227" y="52" width="16" height="8" rx="2" fill="#b0822c" fillOpacity="0.65" />
          <circle cx="235" cy="96" r="38" fill="#b0822c" fillOpacity="0.45" />

          {/* Top-Right Dusty-Teal Bauble */}
          <line x1="1310" y1="0" x2="1310" y2="70" stroke="#ebe1cf" strokeOpacity="0.35" strokeWidth="1.5" />
          <rect x="1296" y="66" width="28" height="13" rx="2" fill="#285263" fillOpacity="0.7" />
          <circle cx="1310" cy="148" r="72" fill="#285263" fillOpacity="0.58" />

          {/* Top-Right Berry-Crimson Bauble */}
          <line x1="1165" y1="0" x2="1165" y2="45" stroke="#ebe1cf" strokeOpacity="0.28" strokeWidth="1.2" />
          <circle cx="1165" cy="88" r="42" fill="#821f25" fillOpacity="0.65" />

          {/* Bottom-Left Clustered Flat Translucent Ornaments (Pin 2 Signature!) */}
          <g transform="translate(85, 790)">
            <rect x="-16" y="-118" width="32" height="14" rx="3" fill="#285263" fillOpacity="0.75" transform="rotate(-14)" />
            <circle cx="0" cy="-16" r="96" fill="#285263" fillOpacity="0.62" />
            <circle cx="135" cy="45" r="82" fill="#1f4e3d" fillOpacity="0.65" />
            <circle cx="235" cy="78" r="56" fill="#b0822c" fillOpacity="0.48" />
          </g>

          {/* Bottom-Right Clustered Flat Translucent Ornaments */}
          <g transform="translate(1335, 800)">
            <rect x="-16" y="-122" width="32" height="14" rx="3" fill="#1f4e3d" fillOpacity="0.75" transform="rotate(12)" />
            <circle cx="0" cy="-18" r="102" fill="#1f4e3d" fillOpacity="0.65" />
            <circle cx="-135" cy="48" r="78" fill="#852026" fillOpacity="0.7" />
            <circle cx="-225" cy="70" r="50" fill="#b0822c" fillOpacity="0.5" />
          </g>

          {/* Scattered Crisp Flat Cream Snowflakes & 4-Point Stars */}
          {[
            { x: 76, y: 360, s: 1 },
            { x: 245, y: 540, s: 0.8 },
            { x: 1210, y: 330, s: 1 },
            { x: 1355, y: 520, s: 0.85 },
            { x: 640, y: 125, s: 0.75 },
            { x: 860, y: 790, s: 0.85 },
          ].map((flake, idx) => (
            <g
              key={idx}
              transform={`translate(${flake.x}, ${flake.y}) scale(${flake.s})`}
              stroke="#ebe1cf"
              strokeOpacity="0.55"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <line x1="0" y1="-11" x2="0" y2="11" />
              <line x1="-9.5" y1="-5.5" x2="9.5" y2="5.5" />
              <line x1="-9.5" y1="5.5" x2="9.5" y2="-5.5" />
            </g>
          ))}

          {[
            { x: 185, y: 255 },
            { x: 340, y: 165 },
            { x: 1085, y: 215 },
            { x: 1275, y: 425 },
            { x: 520, y: 760 },
          ].map((st, idx) => (
            <polygon
              key={idx}
              transform={`translate(${st.x}, ${st.y})`}
              points="0,-6 1.6,-1.6 6,0 1.6,1.6 0,6 -1.6,1.6 -6,0 -1.6,-1.6"
              fill="#d6a85a"
              fillOpacity="0.7"
            />
          ))}
        </svg>
      </div>
    );
  }

  // ===========================================================================
  // 04. SUMMER APEX — Bright Daylight Blue Sky, Fluffy Clouds, Palm Fronds & Ocean Waves
  // ===========================================================================
  if (themeId === 'summer-apex') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full"
        >
          {/* Bright Golden Summer Sun */}
          <circle cx="1160" cy="140" r="68" fill="#fef08a" fillOpacity="0.85" />
          <circle cx="1160" cy="140" r="98" fill="#fde047" fillOpacity="0.25" />

          {/* Fluffy White Summer Clouds */}
          <g fill="#ffffff" fillOpacity="0.82">
            <path d="M90,210 C70,210 65,185 88,180 C96,152 135,148 150,170 C168,145 212,150 222,178 C245,176 250,210 225,210 Z" />
            <path d="M940,245 C922,245 918,224 938,218 C946,195 980,192 994,210 C1012,190 1050,194 1058,218 C1078,216 1082,245 1060,245 Z" />
          </g>

          {/* Tropical Palm Fronds in Upper Left & Right */}
          <g fill="#16a34a" fillOpacity="0.55">
            <path d="M-10,55 Q95,55 170,115 Q105,95 65,105 Q115,128 145,165 Q78,138 25,135 Q62,165 75,205 Q25,170 -10,150 Z" />
            <path
              transform="translate(1450, 10) scale(-1, 1)"
              d="M-10,55 Q95,55 170,115 Q105,95 65,105 Q115,128 145,165 Q78,138 25,135 Q62,165 75,205 Q25,170 -10,150 Z"
            />
          </g>

          {/* Turquoise Ocean Wave Bands & Golden Sandy Beach Base */}
          <path
            d="M0,695 C240,650 480,735 720,690 C960,645 1200,725 1440,680 L1440,900 L0,900 Z"
            fill="#0ea5e9"
            fillOpacity="0.32"
          />
          <path
            d="M0,745 C260,705 520,780 780,735 C1040,690 1250,765 1440,730 L1440,900 L0,900 Z"
            fill="#38bdf8"
            fillOpacity="0.38"
          />
          <path
            d="M0,795 C340,755 680,830 1040,785 C1240,762 1360,785 1440,795 L1440,900 L0,900 Z"
            fill="#fcd34d"
            fillOpacity="0.65"
          />
        </svg>
      </div>
    );
  }

  // ===========================================================================
  // 08. VALENTINE ROSE — Bright Pastel Blush-Pink, Satin Ribbons & Floating 3D Hearts
  // ===========================================================================
  if (themeId === 'valentine-rose') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full"
        >
          {/* Soft Cream-White Romantic Clouds at Base */}
          <g fill="#ffffff" fillOpacity="0.7">
            <circle cx="120" cy="820" r="130" />
            <circle cx="310" cy="850" r="115" />
            <circle cx="1320" cy="820" r="140" />
            <circle cx="1130" cy="855" r="110" />
          </g>

          {/* Sweeping Pastel Rose Satin Ribbons */}
          <path
            d="M-40,150 C140,80 220,240 360,170"
            fill="none"
            stroke="#fb7185"
            strokeOpacity="0.35"
            strokeWidth="16"
            strokeLinecap="round"
          />
          <path
            d="M1480,170 C1300,90 1210,250 1070,180"
            fill="none"
            stroke="#fb7185"
            strokeOpacity="0.35"
            strokeWidth="16"
            strokeLinecap="round"
          />
        </svg>

        {/* Gently Drifting Pastel & Ruby Hearts */}
        {FALLING_SLOTS.map((s, idx) => (
          <svg
            key={idx}
            viewBox="0 0 28 28"
            className="RS-petal-drift absolute -top-8 opacity-75"
            style={{
              left: s.left,
              width: s.size + 4,
              height: s.size + 4,
              animationDelay: s.delay,
              animationDuration: s.dur,
            }}
          >
            <path
              d="M14 24 C14 24 4 17 4 10.2 C4 6.6 6.8 4 10.2 4 C12.2 4 13.5 5.1 14 6.5 C14.5 5.1 15.8 4 17.8 4 C21.2 4 24 6.6 24 10.2 C24 17 14 24 14 24 Z"
              fill={idx % 2 === 0 ? '#fb7185' : '#f9a8d4'}
              stroke="#ffffff"
              strokeWidth="1.5"
            />
          </svg>
        ))}
      </div>
    );
  }

  // ===========================================================================
  // 07. MID-AUTUMN — Guochao Paper-Cut Full Moon, Layered Golden Clouds & Sky Lanterns
  // ===========================================================================
  if (themeId === 'mid-autumn') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full"
        >
          {/* Giant Warm Cream-Gold Full Moon Halo */}
          <circle cx="1180" cy="175" r="105" fill="#fde68a" fillOpacity="0.16" />
          <circle cx="1180" cy="175" r="76" fill="#fffbeb" fillOpacity="0.92" />
          <circle cx="1180" cy="175" r="70" fill="#fef08a" fillOpacity="0.55" />

          {/* Golden Osmanthus Branches from Upper Left */}
          <g stroke="#f59e0b" strokeWidth="3" fill="none">
            <path d="M0,95 Q95,115 175,75" />
            <path d="M65,103 Q115,145 160,138" />
          </g>
          {[
            { x: 88, y: 98 },
            { x: 135, y: 84 },
            { x: 175, y: 74 },
            { x: 122, y: 136 },
            { x: 158, y: 138 },
          ].map((b, i) => (
            <circle key={i} cx={b.x} cy={b.y} r="7" fill="#fde047" />
          ))}

          {/* Floating Warm Sky Lanterns (天燈) */}
          {[
            { x: 155, y: 245, s: 0.9 },
            { x: 1015, y: 135, s: 0.7 },
            { x: 1320, y: 320, s: 0.85 },
          ].map((l, i) => (
            <g key={i} transform={`translate(${l.x}, ${l.y}) scale(${l.s})`}>
              <path
                d="M-16,-20 C-10,-28 10,-28 16,-20 L12,14 L-12,14 Z"
                fill="#fb923c"
                stroke="#fef08a"
                strokeWidth="1.5"
              />
              <ellipse cx="0" cy="14" rx="12" ry="3.5" fill="#fef08a" />
              <circle cx="0" cy="5" r="5" fill="#fffbeb" fillOpacity="0.85" />
            </g>
          ))}

          {/* Guochao Paper-Cut Layered Golden & Cream Clouds along Bottom */}
          <path
            d="M0,790 C120,730 240,765 340,810 C450,735 610,750 720,815 C840,740 1010,745 1120,810 C1240,745 1360,755 1440,795 L1440,900 L0,900 Z"
            fill="#f59e0b"
            fillOpacity="0.32"
          />
          <path
            d="M0,835 C150,785 290,815 420,855 C560,790 740,800 880,855 C1030,785 1230,795 1440,840 L1440,900 L0,900 Z"
            fill="#fff8e7"
            fillOpacity="0.22"
          />
        </svg>

        {/* Falling Golden Osmanthus Petals */}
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
            <g fill="#fde047">
              <ellipse cx="0" cy="-4.5" rx="2.6" ry="4" />
              <ellipse cx="0" cy="4.5" rx="2.6" ry="4" />
              <ellipse cx="-4.5" cy="0" rx="4" ry="2.6" />
              <ellipse cx="4.5" cy="0" rx="4" ry="2.6" />
            </g>
          </svg>
        ))}
      </div>
    );
  }

  // ===========================================================================
  // 06. PHANTOM HALLOWEEN — Spooky Cartoon Castle Hill, Big Moon, Cobwebs & Bats
  // ===========================================================================
  if (themeId === 'phantom-halloween') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full"
        >
          {/* Giant Cartoon Golden-Orange Full Moon & Flying Bats */}
          <circle cx="1190" cy="185" r="88" fill="#fb923c" fillOpacity="0.9" />
          <circle cx="1190" cy="185" r="76" fill="#fde047" fillOpacity="0.85" />
          <path
            d="M1135,175 Q1158,158 1176,172 Q1185,164 1192,170 Q1199,164 1208,172 Q1226,158 1249,175 Q1226,179 1216,192 Q1203,182 1192,190 Q1181,182 1168,192 Q1158,179 1135,175 Z"
            fill="#2e1065"
          />

          {/* Top-Left Corner Cobweb + Dangling Cute Spider */}
          <g stroke="#e9d5ff" strokeOpacity="0.38" strokeWidth="1.5" fill="none">
            <line x1="0" y1="56" x2="195" y2="80" />
            <line x1="0" y1="56" x2="165" y2="155" />
            <line x1="0" y1="56" x2="105" y2="215" />
            <path d="M75,66 Q68,95 62,98 Q48,120 38,125" />
            <path d="M135,74 Q122,120 112,125 Q88,162 72,168" />
            <line x1="112" y1="125" x2="112" y2="195" strokeOpacity="0.55" />
          </g>
          <circle cx="112" cy="203" r="9" fill="#17062b" stroke="#a3e635" strokeWidth="1.5" />
          <circle cx="109" cy="202" r="1.8" fill="#fde047" />
          <circle cx="115" cy="202" r="1.8" fill="#fde047" />

          {/* Spooky Haunted Hill & Crooked Castle Silhouette at Bottom */}
          <path
            d="M0,785 C260,715 520,820 820,760 C1080,708 1280,755 1440,735 L1440,900 L0,900 Z"
            fill="#120424"
          />
          <polygon
            points="1265,745 1265,665 1282,630 1299,665 1299,680 1322,680 1322,645 1336,615 1350,645 1350,745"
            fill="#120424"
          />
          <rect x="1278" y="675" width="8" height="12" rx="4" fill="#fde047" />
          <rect x="1332" y="658" width="8" height="12" rx="4" fill="#a3e635" />
        </svg>
      </div>
    );
  }

  // ===========================================================================
  // 03. CYBER NEON — Synthwave Neon Arcade Laser Grid & Hologram Portal
  // ===========================================================================
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 w-full h-[46vh] opacity-50"
      >
        <defs>
          <linearGradient id="rs_cyber_arcade_grid" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#00f5d4" stopOpacity="0" />
            <stop offset="30%" stopColor="#00f5d4" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#ff007f" stopOpacity="0.85" />
          </linearGradient>
        </defs>
        <line x1="0" y1="55" x2="1440" y2="55" stroke="#00f5d4" strokeOpacity="0.5" strokeWidth="2" />
        {[90, 132, 184, 248, 326, 414].map((y, i) => (
          <line
            key={i}
            x1="0"
            y1={y}
            x2="1440"
            y2={y}
            stroke={i % 2 === 0 ? '#00f5d4' : '#ff007f'}
            strokeOpacity={0.22 + i * 0.08}
            strokeWidth="1.4"
          />
        ))}
        {[-420, -180, 60, 260, 440, 600, 720, 840, 1000, 1180, 1380, 1620, 1860].map(
          (bx, i) => (
            <line
              key={i}
              x1="720"
              y1="55"
              x2={bx}
              y2="420"
              stroke="url(#rs_cyber_arcade_grid)"
              strokeWidth="1.4"
            />
          )
        )}
      </svg>

      <div
        className="RS-cyber-scan absolute inset-x-0 h-[2px]"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, #00f5d4 25%, #ff007f 75%, transparent 100%)',
          boxShadow: '0 0 18px #00f5d4',
        }}
      />
    </div>
  );
}
