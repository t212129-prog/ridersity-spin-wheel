'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PrizeIcon } from './PrizeIcon';
import { soundEngine } from '@/lib/sound';
import type { PrizeIconKey } from '@/lib/types';

export interface WheelSliceItem {
  id: string;
  label: string;
  description: string;
  iconKey: PrizeIconKey;
  color: string;
  textColor: string;
}

interface PartialArcWheelProps {
  prizes: WheelSliceItem[];
  spinning: boolean;
  targetPrizeIndex: number | null;
  spinTriggerId: number;
  onSpinFinish?: () => void;
  viewMode?: 'partial-arc' | 'full-preview';
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSector(
  cx: number,
  cy: number,
  r: number,
  startAngleDeg: number,
  endAngleDeg: number
): string {
  const start = polarToCartesian(cx, cy, r, startAngleDeg);
  const end = polarToCartesian(cx, cy, r, endAngleDeg);
  const largeArcFlag = endAngleDeg - startAngleDeg <= 180 ? '0' : '1';
  return [
    'M',
    cx,
    cy,
    'L',
    start.x.toFixed(3),
    start.y.toFixed(3),
    'A',
    r,
    r,
    0,
    largeArcFlag,
    1,
    end.x.toFixed(3),
    end.y.toFixed(3),
    'Z',
  ].join(' ');
}

function isLightHex(hexColor: string): boolean {
  const clean = hexColor.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

export function PartialArcWheel({
  prizes,
  spinning,
  targetPrizeIndex,
  spinTriggerId,
  onSpinFinish,
  viewMode = 'partial-arc',
}: PartialArcWheelProps) {
  const [rotationDeg, setRotationDeg] = useState(0);
  const [pointerKick, setPointerKick] = useState(0);
  const [shiftPhase, setShiftPhase] = useState(0);

  const rotationRef = useRef(0);
  const animFrameRef = useRef<number | null>(null);
  const kickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onFinishRef = useRef(onSpinFinish);
  onFinishRef.current = onSpinFinish;

  const count = Math.max(2, prizes.length);
  const sliceAngle = 360 / count;

  // Racing RPM shift-light sequence
  useEffect(() => {
    const interval = setInterval(
      () => {
        setShiftPhase((prev) => (prev + 1) % 3);
      },
      spinning ? 110 : 520
    );
    return () => clearInterval(interval);
  }, [spinning]);

  // Physics deceleration animation
  useEffect(() => {
    if (spinTriggerId === 0 || targetPrizeIndex === null || prizes.length < 2) {
      return;
    }

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }

    const startDeg = rotationRef.current;
    const currentMod = ((startDeg % 360) + 360) % 360;

    const jitter = (Math.random() - 0.5) * sliceAngle * 0.5;
    const rawTarget = 360 - ((targetPrizeIndex * sliceAngle) % 360) + jitter;
    const desiredMod = ((rawTarget % 360) + 360) % 360;
    const forwardDelta = (((desiredMod - currentMod) % 360) + 360) % 360;

    const fullTurns = 6 * 360;
    const totalDelta = fullTurns + forwardDelta;
    const finalDeg = startDeg + totalDelta;

    const durationMs = 4750;
    const startTime = performance.now();
    let lastPegBucket = Math.floor((startDeg + sliceAngle / 2) / sliceAngle);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 4.4);
      const current = startDeg + totalDelta * eased;

      rotationRef.current = current;
      setRotationDeg(current);

      const currentBucket = Math.floor((current + sliceAngle / 2) / sliceAngle);
      if (currentBucket !== lastPegBucket) {
        lastPegBucket = currentBucket;
        const velocityRatio = Math.max(0.08, 1 - t);
        soundEngine.playTick(velocityRatio);

        setPointerKick(-12 - velocityRatio * 11);
        if (kickTimeoutRef.current) clearTimeout(kickTimeoutRef.current);
        kickTimeoutRef.current = setTimeout(() => {
          setPointerKick(0);
        }, 52);
      }

      if (t < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        rotationRef.current = finalDeg;
        setRotationDeg(finalDeg);
        setPointerKick(0);
        onFinishRef.current?.();
      }
    };

    animFrameRef.current = requestAnimationFrame(step);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (kickTimeoutRef.current) clearTimeout(kickTimeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinTriggerId]);

  const wheelRadius = 215;
  const shiftLightCount = 24;
  const fontSize = count > 10 ? 14.5 : count > 8 ? 16.5 : 18.5;

  const renderWheelSvg = () => (
    <svg
      viewBox="-276 -276 552 552"
      className="w-full h-full select-none overflow-visible"
      aria-label="RiderSity 機械碟盤轉盤"
    >
      <defs>
        {/* Brushed Anodized Titanium Bezel Gradient */}
        <linearGradient id="cncBezelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2c2c29" />
          <stop offset="45%" stopColor="#151514" />
          <stop offset="100%" stopColor="#0a0a09" />
        </linearGradient>

        {/* Stainless Steel Brake Rotor Track Gradient */}
        <linearGradient id="brakeSteelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d8d6cf" />
          <stop offset="35%" stopColor="#94928b" />
          <stop offset="70%" stopColor="#cac8c0" />
          <stop offset="100%" stopColor="#6e6d68" />
        </linearGradient>

        {/* Subtle 45-deg Screenprint Diagonal Hatch for Editorial Texture */}
        <pattern
          id="liveryHatchDark"
          width="8"
          height="8"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <line x1="0" y1="0" x2="0" y2="8" stroke="#000000" strokeWidth="1.5" strokeOpacity="0.065" />
        </pattern>
        <pattern
          id="liveryHatchLight"
          width="8"
          height="8"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <line x1="0" y1="0" x2="0" y2="8" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.055" />
        </pattern>

        {/* Subtle Tactile Vignette along Outer Rim */}
        <radialGradient id="turntableDepth" cx="50%" cy="50%" r="50%">
          <stop offset="75%" stopColor="#000000" stopOpacity="0" />
          <stop offset="96%" stopColor="#000000" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.34" />
        </radialGradient>

        <filter id="chassisShadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000000" floodOpacity="0.82" />
        </filter>
        <filter id="caliperShadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000000" floodOpacity="0.85" />
        </filter>
      </defs>

      {/* 1. Outer Precision Tachometer 120-Tick Degree Scale */}
      <g>
        <circle
          cx="0"
          cy="0"
          r="266"
          fill="none"
          stroke="#262624"
          strokeWidth="1"
          strokeDasharray="3 5"
        />
        {Array.from({ length: 120 }).map((_, idx) => {
          const deg = idx * 3;
          const isMajor = idx % 5 === 0;
          const isCardinal = idx % 15 === 0;
          // 6 o'clock (90 deg) active redline zone: 66..114 deg
          const inRedline = deg >= 66 && deg <= 114;
          const innerR = isCardinal ? 250 : isMajor ? 253 : 256;
          const outerR = isCardinal ? 264 : 261;
          const p1 = polarToCartesian(0, 0, innerR, deg);
          const p2 = polarToCartesian(0, 0, outerR, deg);
          return (
            <line
              key={idx}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={
                inRedline
                  ? '#e60012'
                  : isCardinal
                    ? '#d4d0c8'
                    : isMajor
                      ? '#787670'
                      : '#3a3936'
              }
              strokeWidth={isCardinal ? 2 : isMajor ? 1.3 : 0.8}
            />
          );
        })}
      </g>

      {/* 2. Stationary CNC Machined Housing Bezel + Stadium Shift-Lights + Allen Bolts */}
      <g filter="url(#chassisShadow)">
        <circle
          cx="0"
          cy="0"
          r="247"
          fill="url(#cncBezelGrad)"
          stroke="#454440"
          strokeWidth="2"
        />
        {/* Recessed Shift-Light Channel */}
        <circle
          cx="0"
          cy="0"
          r="232"
          fill="none"
          stroke="#0b0b0a"
          strokeWidth="14"
        />
        {/* Twin Motorsport Pinstripe */}
        <circle cx="0" cy="0" r="221" fill="none" stroke="#e60012" strokeWidth="3" />
        <circle cx="0" cy="0" r="216" fill="#0d0d0c" stroke="#2c2c2a" strokeWidth="1.5" />

        {/* 24 Tangential Stadium Shift-Light Bars + 8 CNC Hex Bolts */}
        {Array.from({ length: shiftLightCount }).map((_, idx) => {
          const deg = (idx * 360) / shiftLightCount;
          const isBoltSlot = idx % 3 === 0 && !spinning && false; // keep clean 24 LEDs + 8 bolts offset
          const isLit = spinning
            ? idx % 3 === shiftPhase
            : idx % 2 === shiftPhase % 2;
          const inBottomZone = deg >= 60 && deg <= 120;
          const ledColor = inBottomZone
            ? '#ff2a1a'
            : idx % 4 === 0
              ? '#ff5500'
              : '#f4efe6';

          return (
            <g
              key={idx}
              transform={`rotate(${deg}) translate(232, 0) rotate(90)`}
            >
              {!isBoltSlot && (
                <rect
                  x="-7"
                  y="-2.4"
                  width="14"
                  height="4.8"
                  rx="1.4"
                  fill={isLit ? ledColor : '#242422'}
                  stroke="#090908"
                  strokeWidth="1"
                />
              )}
            </g>
          );
        })}

        {/* 8 CNC Allen Socket Bolts around Outer Bezel */}
        {Array.from({ length: 8 }).map((_, bIdx) => {
          const deg = bIdx * 45 + 7.5;
          return (
            <g key={bIdx} transform={`rotate(${deg}) translate(241.5, 0)`}>
              <circle cx="0" cy="0" r="3.6" fill="#575651" stroke="#111110" strokeWidth="1" />
              <circle cx="0" cy="0" r="1.6" fill="#181816" />
            </g>
          );
        })}
      </g>

      {/* 3. Rotating Livery Turntable + Central Floating Brake Disc Rotor */}
      <g transform={`rotate(${rotationDeg})`}>
        {prizes.map((slice, idx) => {
          const centerAngle = 90 + idx * sliceAngle;
          const startAngle = centerAngle - sliceAngle / 2;
          const endAngle = centerAngle + sliceAngle / 2;
          const pathData = describeSector(0, 0, wheelRadius, startAngle, endAngle);
          const pegPos = polarToCartesian(0, 0, wheelRadius - 7.5, startAngle);
          const lightSlice = isLightHex(slice.color);
          const inkColor = lightSlice ? '#121211' : slice.textColor || '#f2efe9';
          const indexTagColor = lightSlice
            ? '#e60012'
            : slice.color.toLowerCase() === '#e60012'
              ? 'rgba(255,255,255,0.85)'
              : '#9e9b93';

          return (
            <g key={slice.id || idx}>
              {/* Base Livery Color */}
              <path
                d={pathData}
                fill={slice.color}
                stroke="#0c0c0b"
                strokeWidth="2.4"
              />

              {/* Subtle Screenprint Hatch Texture on Alternating Sectors */}
              {idx % 2 === 0 && (
                <path
                  d={pathData}
                  fill={lightSlice ? 'url(#liveryHatchDark)' : 'url(#liveryHatchLight)'}
                  pointerEvents="none"
                />
              )}

              {/* Upright Editorial Typography & Chamfered Stamp Emblem at 6 O'Clock */}
              <g transform={`rotate(${idx * sliceAngle})`}>
                {/* Micro Sector Number Stamp */}
                <text
                  x="0"
                  y="107"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={indexTagColor}
                  fontSize="9"
                  fontWeight="800"
                  letterSpacing="1.6"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                >
                  {`NO.${String(idx + 1).padStart(2, '0')}`}
                </text>

                {/* Primary Prize Headline — Crisp Graphic Ink, Zero Cartoon Outline */}
                <text
                  x="0"
                  y="131"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={inkColor}
                  fontSize={fontSize}
                  fontWeight="900"
                  letterSpacing="0.6"
                >
                  {slice.label.length > 6 ? slice.label.slice(0, 6) : slice.label}
                </text>

                {/* Precision Micro Accent Rule under Headline */}
                <line
                  x1="-14"
                  y1="145"
                  x2="14"
                  y2="145"
                  stroke={lightSlice ? '#e60012' : inkColor}
                  strokeOpacity={lightSlice ? '0.85' : '0.35'}
                  strokeWidth="1.6"
                />

                {/* Chamfered Industrial Stamp Frame + Vector Icon */}
                <g transform="translate(0, 174)">
                  {/* Hard Offset Print Shadow */}
                  <polygon
                    points="-15,-20 15,-20 20,-15 20,15 15,20 -15,20 -20,15 -20,-15"
                    transform="translate(2, 2)"
                    fill={lightSlice ? 'rgba(17,17,17,0.18)' : 'rgba(0,0,0,0.45)'}
                  />
                  {/* Main Stamp Plate */}
                  <polygon
                    points="-15,-20 15,-20 20,-15 20,15 15,20 -15,20 -20,15 -20,-15"
                    fill={lightSlice ? '#ffffff' : 'rgba(12,12,11,0.38)'}
                    stroke={lightSlice ? '#121211' : 'rgba(242,239,233,0.32)'}
                    strokeWidth="1.4"
                  />
                  <g transform="translate(-12.5, -12.5)">
                    <PrizeIcon
                      iconKey={slice.iconKey}
                      size={25}
                      color={lightSlice ? '#121211' : inkColor}
                    />
                  </g>
                </g>
              </g>

              {/* Stainless Steel Rim Striker Pin */}
              <circle
                cx={pegPos.x}
                cy={pegPos.y}
                r="4.5"
                fill="#111110"
              />
              <circle
                cx={pegPos.x}
                cy={pegPos.y}
                r="2.7"
                fill="#e5e3dc"
              />
            </g>
          );
        })}

        {/* Concentric Architectural Dial Hairlines */}
        <circle
          cx="0"
          cy="0"
          r="201"
          fill="none"
          stroke="#000000"
          strokeOpacity="0.18"
          strokeWidth="1"
        />
        <circle
          cx="0"
          cy="0"
          r="98"
          fill="none"
          stroke="#000000"
          strokeOpacity="0.22"
          strokeWidth="1"
          strokeDasharray="2 3"
        />
        <circle cx="0" cy="0" r={wheelRadius} fill="url(#turntableDepth)" pointerEvents="none" />

        {/* 4. Central CNC Motorcycle Floating Brake Disc Rotor & Anodized Bobbins */}
        <g>
          {/* Drilled Steel Brake Disc Track (r = 70..92) */}
          <circle
            cx="0"
            cy="0"
            r="92"
            fill="url(#brakeSteelGrad)"
            stroke="#111110"
            strokeWidth="2.5"
          />
          <circle
            cx="0"
            cy="0"
            r="70"
            fill="#141413"
            stroke="#2e2e2b"
            strokeWidth="2"
          />

          {/* 18 Cross-Drilled Brake Rotor Ventilation Holes */}
          {Array.from({ length: 18 }).map((_, hIdx) => {
            const deg = hIdx * 20;
            const rHole = hIdx % 2 === 0 ? 84 : 78;
            const pos = polarToCartesian(0, 0, rHole, deg);
            return (
              <circle
                key={hIdx}
                cx={pos.x}
                cy={pos.y}
                r="2.3"
                fill="#181816"
              />
            );
          })}

          {/* 6 Anodized Racing-Red Floating Rotor Bobbins (浮動碟扣) */}
          {Array.from({ length: 6 }).map((_, bIdx) => {
            const deg = bIdx * 60 + 10;
            const pos = polarToCartesian(0, 0, 70, deg);
            return (
              <g key={bIdx}>
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r="6.8"
                  fill="#e60012"
                  stroke="#0c0c0b"
                  strokeWidth="1.6"
                />
                <circle cx={pos.x} cy={pos.y} r="2.8" fill="#121211" />
              </g>
            );
          })}

          {/* Inner CNC Anodized Carrier & Axle Nut */}
          <circle cx="0" cy="0" r="56" fill="#0e0e0d" stroke="#e6b43c" strokeWidth="1.8" />
          <circle
            cx="0"
            cy="0"
            r="48"
            fill="#171715"
            stroke="#2f2f2c"
            strokeWidth="1"
            strokeDasharray="6 4"
          />

          {/* Center RiderSity 4-Wing Machined Emblem */}
          <g transform="translate(-18, -14.5) scale(0.78)">
            <polygon points="16,6 42,6 38,11 12,11" fill="#e60012" />
            <polygon points="12,14 36,14 32,19 8,19" fill="#e60012" />
            <polygon points="8,22 30,22 26,27 4,27" fill="#f2efe9" />
            <polygon points="4,30 22,30 18,35 0,35" fill="#f2efe9" />
          </g>
        </g>
      </g>

      {/* 5. Stationary 6 O'Clock CNC Billet Caliper Indicator Assembly */}
      <g
        transform={`translate(0, 246) rotate(${pointerKick})`}
        filter="url(#caliperShadow)"
      >
        {/* Machined Needle Blade */}
        <polygon
          points="0,-50 15,-4 10,12 -10,12 -15,-4"
          fill="#e60012"
          stroke="#f2efe9"
          strokeWidth="2"
          strokeLinejoin="miter"
        />
        {/* Precision Sight Hairline */}
        <line x1="0" y1="-45" x2="0" y2="-10" stroke="#ffffff" strokeWidth="2" />

        {/* Anodized Caliper Mounting Bracket */}
        <polygon
          points="-24,4 24,4 28,16 20,24 -20,24 -28,16"
          fill="#171715"
          stroke="#52514c"
          strokeWidth="1.6"
        />
        <circle cx="-15" cy="14" r="2.2" fill="#9c9a92" />
        <circle cx="15" cy="14" r="2.2" fill="#9c9a92" />
        <circle cx="0" cy="14" r="4.5" fill="#e6b43c" stroke="#0c0c0b" strokeWidth="1.5" />
      </g>
    </svg>
  );

  if (viewMode === 'full-preview') {
    return (
      <div className="relative mx-auto w-full max-w-[360px] aspect-square">
        {renderWheelSvg()}
      </div>
    );
  }

  // Partial-Arc Motorsport Stage:
  // Shows lower ~62% of the oversized rotor wheel so BOTH the central CNC floating brake disc
  // bobbins at top-center AND the massive high-contrast livery wedges at bottom are visible!
  return (
    <div className="relative w-full overflow-hidden flex justify-center select-none border-b border-[#272725]">
      {/* Architectural Crosshair Blueprint Lines Behind Wheel */}
      <div className="pointer-events-none absolute inset-0 flex justify-center">
        <div className="h-full w-px bg-[#222220]" />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-12 h-px bg-[#1e1e1c]" />

      {/* Corner Technical Spec Annotations */}
      <div className="hidden sm:flex pointer-events-none absolute top-3 left-4 flex-col gap-0.5 font-tech text-[10px] tracking-widest text-[#6e6c66]">
        <span>ROTOR // CNC-320MM</span>
        <span>SCALE // 120-DEG</span>
      </div>
      <div className="hidden sm:flex pointer-events-none absolute top-3 right-4 flex-col items-end gap-0.5 font-tech text-[10px] tracking-widest text-[#6e6c66]">
        <span>TARGET // 180-SOUTH</span>
        <span className="text-[#e60012]">REDLINE ACTIVE</span>
      </div>

      {/* Giant Cropped Rotor Wheel */}
      <div className="relative w-[min(142vw,740px)] h-[min(86vw,452px)] sm:h-[min(78vw,465px)] shrink-0">
        <div className="absolute left-1/2 -translate-x-1/2 bottom-[14px] w-[min(136vw,710px)] aspect-square">
          {renderWheelSvg()}
        </div>

        {/* Crisp Top Edge Vignette */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-8"
          style={{
            background:
              'linear-gradient(to bottom, rgba(11,11,10,0.92) 0%, transparent 100%)',
          }}
        />
      </div>
    </div>
  );
}
