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
  const [bulbPhase, setBulbPhase] = useState(0);

  const rotationRef = useRef(0);
  const animFrameRef = useRef<number | null>(null);
  const kickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onFinishRef = useRef(onSpinFinish);
  onFinishRef.current = onSpinFinish;

  const count = Math.max(2, prizes.length);
  const sliceAngle = 360 / count;

  // Marquee chase light animation
  useEffect(() => {
    const interval = setInterval(
      () => {
        setBulbPhase((prev) => (prev + 1) % 2);
      },
      spinning ? 140 : 480
    );
    return () => clearInterval(interval);
  }, [spinning]);

  // Physics deceleration animation when spinTriggerId increments
  useEffect(() => {
    if (spinTriggerId === 0 || targetPrizeIndex === null || prizes.length < 2) {
      return;
    }

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }

    const startDeg = rotationRef.current;
    const currentMod = ((startDeg % 360) + 360) % 360;

    // Slight realistic jitter strictly inside central 52% of the slice
    const jitter = (Math.random() - 0.5) * sliceAngle * 0.52;
    const rawTarget = 360 - ((targetPrizeIndex * sliceAngle) % 360) + jitter;
    const desiredMod = ((rawTarget % 360) + 360) % 360;
    const forwardDelta = (((desiredMod - currentMod) % 360) + 360) % 360;

    const fullTurns = 6 * 360;
    const totalDelta = fullTurns + forwardDelta;
    const finalDeg = startDeg + totalDelta;

    const durationMs = 4700;
    const startTime = performance.now();
    let lastPegBucket = Math.floor((startDeg + sliceAngle / 2) / sliceAngle);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth quintic ease-out curve for dramatic edge suspense
      const eased = 1 - Math.pow(1 - t, 4.35);
      const current = startDeg + totalDelta * eased;

      rotationRef.current = current;
      setRotationDeg(current);

      const currentBucket = Math.floor((current + sliceAngle / 2) / sliceAngle);
      if (currentBucket !== lastPegBucket) {
        lastPegBucket = currentBucket;
        const velocityRatio = Math.max(0.08, 1 - t);
        soundEngine.playTick(velocityRatio);

        setPointerKick(-11 - velocityRatio * 10);
        if (kickTimeoutRef.current) clearTimeout(kickTimeoutRef.current);
        kickTimeoutRef.current = setTimeout(() => {
          setPointerKick(0);
        }, 55);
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

  const wheelRadius = 214;
  const bulbCount = 24;
  const fontSize = count > 10 ? 15 : count > 8 ? 17 : 20;

  const renderWheelSvg = () => (
    <svg
      viewBox="-260 -260 520 520"
      className="w-full h-full select-none overflow-visible"
      aria-label="RiderSity 幸運轉盤"
    >
      <defs>
        <radialGradient id="wheelRimMetal" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#3a3e47" />
          <stop offset="72%" stopColor="#16181d" />
          <stop offset="100%" stopColor="#090a0c" />
        </radialGradient>
        <radialGradient id="sliceGloss" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="68%" stopColor="#ffffff" stopOpacity="0.03" />
          <stop offset="93%" stopColor="#000000" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.36" />
        </radialGradient>
        <linearGradient id="pointerGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffd166" />
          <stop offset="45%" stopColor="#eb4600" />
          <stop offset="100%" stopColor="#b80000" />
        </linearGradient>
        <filter id="rimShadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="#000000" floodOpacity="0.72" />
        </filter>
        <filter id="pointerShadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#000000" floodOpacity="0.75" />
        </filter>
      </defs>

      {/* Outer Stationary Metallic Bezel + Racing Red Ring + Marquee Bulbs */}
      <g filter="url(#rimShadow)">
        <circle cx="0" cy="0" r="250" fill="url(#wheelRimMetal)" stroke="#4c515c" strokeWidth="2.5" />
        <circle cx="0" cy="0" r="222" fill="none" stroke="#eb0000" strokeWidth="5" />
        <circle cx="0" cy="0" r="216" fill="#0d0e11" />

        {Array.from({ length: bulbCount }).map((_, idx) => {
          const angle = (idx * 360) / bulbCount;
          const pos = polarToCartesian(0, 0, 236, angle);
          const isLit = idx % 2 === bulbPhase;
          return (
            <g key={idx}>
              {isLit && (
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r="8.5"
                  fill={idx % 4 === 0 ? '#eb4600' : '#ffd166'}
                  fillOpacity="0.38"
                />
              )}
              <circle
                cx={pos.x}
                cy={pos.y}
                r={isLit ? '4.8' : '3.8'}
                fill={isLit ? '#fff8db' : '#555963'}
                stroke={isLit ? '#f5b942' : '#2a2d34'}
                strokeWidth="1.2"
              />
            </g>
          );
        })}
      </g>

      {/* Rotating Wheel Slices Group */}
      <g transform={`rotate(${rotationDeg})`}>
        {prizes.map((slice, idx) => {
          // Slice 0 is centered at 90 deg (6 o'clock bottom pointer)
          const centerAngle = 90 + idx * sliceAngle;
          const startAngle = centerAngle - sliceAngle / 2;
          const endAngle = centerAngle + sliceAngle / 2;
          const pathData = describeSector(0, 0, wheelRadius, startAngle, endAngle);
          const pegPos = polarToCartesian(0, 0, wheelRadius - 7, startAngle);
          const isLightBg =
            slice.textColor === '#111111' || slice.textColor.toLowerCase() === '#141414';

          return (
            <g key={slice.id || idx}>
              <path
                d={pathData}
                fill={slice.color}
                stroke="#0f1014"
                strokeWidth="2.2"
              />

              {/* Upright Prize Text & SVG Icon aligned for 6 o'clock viewing */}
              <g transform={`rotate(${idx * sliceAngle})`}>
                <text
                  x="0"
                  y="126"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={slice.textColor || '#ffffff'}
                  fontSize={fontSize}
                  fontWeight="900"
                  letterSpacing="0.5"
                  stroke={isLightBg ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.65)'}
                  strokeWidth={isLightBg ? '1.5' : '3.5'}
                  paintOrder="stroke"
                >
                  {slice.label.length > 6 ? `${slice.label.slice(0, 6)}` : slice.label}
                </text>

                {/* Icon Badge near outer arc */}
                <g transform="translate(0, 169)">
                  <circle
                    cx="0"
                    cy="0"
                    r="21"
                    fill={isLightBg ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.28)'}
                    stroke={isLightBg ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.24)'}
                    strokeWidth="1.4"
                  />
                  <g transform="translate(-13, -13)">
                    <PrizeIcon
                      iconKey={slice.iconKey}
                      size={26}
                      color={slice.textColor || '#ffffff'}
                    />
                  </g>
                </g>
              </g>

              {/* Metallic Rim Divider Peg */}
              <circle
                cx={pegPos.x}
                cy={pegPos.y}
                r="4.2"
                fill="#e5e7eb"
                stroke="#111317"
                strokeWidth="1.4"
              />
            </g>
          );
        })}

        {/* Glossy 3D Arcade Overlay */}
        <circle cx="0" cy="0" r={wheelRadius} fill="url(#sliceGloss)" pointerEvents="none" />

        {/* Center Motorsport Hub Cap */}
        <circle cx="0" cy="0" r="56" fill="#111318" stroke="#eb0000" strokeWidth="4" />
        <circle cx="0" cy="0" r="46" fill="#1b1e26" stroke="#3f4451" strokeWidth="1.5" />
        <g transform="translate(-18, -15) scale(0.78)">
          <polygon points="16,6 42,6 38,11 12,11" fill="#eb0000" />
          <polygon points="12,14 36,14 32,19 8,19" fill="#eb0000" />
          <polygon points="8,22 30,22 26,27 4,27" fill="#eb0000" />
          <polygon points="4,30 22,30 18,35 0,35" fill="#eb0000" />
        </g>
      </g>

      {/* Stationary 6 O'Clock Upward Pointer (Guitar-Pick / Tachometer Needle) */}
      <g
        transform={`translate(0, 240) rotate(${pointerKick})`}
        filter="url(#pointerShadow)"
      >
        <path
          d="M 0 -44 L 22 6 C 24 14 17 22 8 22 L -8 22 C -17 22 -24 14 -22 6 Z"
          fill="url(#pointerGrad)"
          stroke="#ffffff"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <circle cx="0" cy="6" r="6" fill="#14161b" stroke="#ffd166" strokeWidth="2" />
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

  // Pinterest-inspired Giant Cropped Bottom-Arc Stage:
  // Exposes the dramatic lower ~52% arc of an oversized wheel so slices are huge and legible!
  return (
    <div className="relative w-full overflow-hidden flex justify-center select-none">
      {/* Ambient red/amber spotlight under the wheel rim */}
      <div
        className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-[85%] max-w-[540px] h-28 rounded-full blur-3xl opacity-55"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(235,0,0,0.55) 0%, rgba(235,70,0,0.22) 55%, transparent 80%)',
        }}
      />

      {/* Oversized wheel shifted upward so top half is cropped off-stage */}
      <div className="relative w-[min(142vw,740px)] h-[min(78vw,405px)] sm:h-[min(72vw,420px)] shrink-0">
        <div className="absolute left-1/2 -translate-x-1/2 bottom-[14px] w-[min(138vw,720px)] aspect-square">
          {renderWheelSvg()}
        </div>

        {/* Subtle top edge vignette so the giant cropped wheel blends seamlessly into header */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-12"
          style={{
            background:
              'linear-gradient(to bottom, rgba(8,9,11,0.96) 0%, rgba(8,9,11,0.35) 55%, transparent 100%)',
          }}
        />
      </div>
    </div>
  );
}
