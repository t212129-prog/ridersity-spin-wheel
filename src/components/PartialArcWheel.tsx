'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { splitMotorsportTokens } from './MixedMotorsportText';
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
  compactStage?: boolean;
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: round3(cx + r * Math.cos(rad)),
    y: round3(cy + r * Math.sin(rad)),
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
    start.x,
    start.y,
    'A',
    r,
    r,
    0,
    largeArcFlag,
    1,
    end.x,
    end.y,
    'Z',
  ].join(' ');
}

export function isLightHex(hexColor: string): boolean {
  const clean = hexColor.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.58;
}

export function PartialArcWheel({
  prizes,
  spinning,
  targetPrizeIndex,
  spinTriggerId,
  onSpinFinish,
  viewMode = 'partial-arc',
  compactStage = false,
}: PartialArcWheelProps) {
  const rawUid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const idPrefix = `rs_${rawUid}`;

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

  useEffect(() => {
    const interval = setInterval(
      () => {
        setShiftPhase((prev) => (prev + 1) % 3);
      },
      spinning ? 110 : 520
    );
    return () => clearInterval(interval);
  }, [spinning]);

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
  const fontSize = count > 10 ? 14.5 : count > 8 ? 16.5 : 19;

  const renderWheelSvg = () => (
    <svg
      viewBox="-280 -280 560 566"
      className="w-full h-full select-none"
      aria-label="RiderSity 立體機械碟盤轉盤"
    >
      <defs>
        <linearGradient id={`${idPrefix}_outerLip`} x1="25%" y1="0%" x2="75%" y2="100%">
          <stop offset="0%" stopColor="#7a7972" />
          <stop offset="22%" stopColor="#3b3b37" />
          <stop offset="55%" stopColor="#171715" />
          <stop offset="85%" stopColor="#2d2d2a" />
          <stop offset="100%" stopColor="#4f4e49" />
        </linearGradient>

        <linearGradient id={`${idPrefix}_innerDish`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#080807" />
          <stop offset="50%" stopColor="#1a1a18" />
          <stop offset="100%" stopColor="#2d2d29" />
        </linearGradient>

        <linearGradient id={`${idPrefix}_redFlange`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ff4755" />
          <stop offset="45%" stopColor="#e60012" />
          <stop offset="100%" stopColor="#780008" />
        </linearGradient>

        <linearGradient id={`${idPrefix}_brakeSteel`} x1="0%" y1="15%" x2="100%" y2="85%">
          <stop offset="0%" stopColor="#efede6" />
          <stop offset="22%" stopColor="#8d8b84" />
          <stop offset="46%" stopColor="#e2e0d8" />
          <stop offset="72%" stopColor="#66655f" />
          <stop offset="92%" stopColor="#cbc9c1" />
          <stop offset="100%" stopColor="#828079" />
        </linearGradient>

        <radialGradient id={`${idPrefix}_bobbinRed`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ff7580" />
          <stop offset="38%" stopColor="#e60012" />
          <stop offset="85%" stopColor="#800009" />
          <stop offset="100%" stopColor="#3d0004" />
        </radialGradient>

        <radialGradient id={`${idPrefix}_chromePin`} cx="32%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="42%" stopColor="#d2d0c8" />
          <stop offset="82%" stopColor="#5e5d58" />
          <stop offset="100%" stopColor="#1b1b19" />
        </radialGradient>

        <linearGradient id={`${idPrefix}_goldAnod`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffe596" />
          <stop offset="45%" stopColor="#e0a82e" />
          <stop offset="100%" stopColor="#7d580a" />
        </linearGradient>

        <linearGradient id={`${idPrefix}_caliperBody`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#3b3b37" />
          <stop offset="28%" stopColor="#1e1e1c" />
          <stop offset="100%" stopColor="#0c0c0b" />
        </linearGradient>

        <radialGradient id={`${idPrefix}_sliceLacquer`} cx="50%" cy="50%" r="50%">
          <stop offset="36%" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="68%" stopColor="#ffffff" stopOpacity="0.02" />
          <stop offset="91%" stopColor="#000000" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.46" />
        </radialGradient>

        <linearGradient id={`${idPrefix}_worldClearCoat`} x1="35%" y1="0%" x2="65%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.24" />
          <stop offset="34%" stopColor="#ffffff" stopOpacity="0.07" />
          <stop offset="58%" stopColor="#000000" stopOpacity="0" />
          <stop offset="88%" stopColor="#000000" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.42" />
        </linearGradient>

        <radialGradient id={`${idPrefix}_bezelInnerShadow`} cx="50%" cy="48%" r="52%">
          <stop offset="84%" stopColor="#000000" stopOpacity="0" />
          <stop offset="96%" stopColor="#000000" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.72" />
        </radialGradient>

        <pattern
          id={`${idPrefix}_hatchDark`}
          width="8"
          height="8"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <line x1="0" y1="0" x2="0" y2="8" stroke="#000000" strokeWidth="1.5" strokeOpacity="0.06" />
        </pattern>
        <pattern
          id={`${idPrefix}_hatchLight`}
          width="8"
          height="8"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
        >
          <line x1="0" y1="0" x2="0" y2="8" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.06" />
        </pattern>

        <filter id={`${idPrefix}_chassisShadow`} x="-20%" y="-20%" width="140%" height="145%">
          <feDropShadow dx="0" dy="16" stdDeviation="16" floodColor="#000000" floodOpacity="0.9" />
        </filter>

        <filter id={`${idPrefix}_rotorElevation`} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="8" stdDeviation="9" floodColor="#000000" floodOpacity="0.72" />
        </filter>

        <filter id={`${idPrefix}_caliperShadow`} x="-35%" y="-35%" width="170%" height="170%">
          <feDropShadow dx="0" dy="7" stdDeviation="6" floodColor="#000000" floodOpacity="0.88" />
        </filter>

        <filter id={`${idPrefix}_ledBloom`} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* 1. Outer Precision Tachometer 120-Tick Degree Scale */}
      <g>
        <circle
          cx="0"
          cy="0"
          r="268"
          fill="none"
          stroke="#2c2c29"
          strokeWidth="1"
          strokeDasharray="3 5"
        />
        {Array.from({ length: 120 }).map((_, idx) => {
          const deg = idx * 3;
          const isMajor = idx % 5 === 0;
          const isCardinal = idx % 15 === 0;
          const inRedline = deg >= 66 && deg <= 114;
          const innerR = isCardinal ? 253 : isMajor ? 256 : 258.5;
          const outerR = isCardinal ? 266.5 : 263.5;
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
                  ? '#ff1f30'
                  : isCardinal
                    ? '#dfdcd4'
                    : isMajor
                      ? '#7d7b74'
                      : '#3d3c38'
              }
              strokeWidth={isCardinal ? 2.1 : isMajor ? 1.3 : 0.85}
            />
          );
        })}
      </g>

      {/* 2. Stationary 3D Sculpted CNC Titanium Bezel + Glowing Shift-Lights */}
      <g filter={`url(#${idPrefix}_chassisShadow)`}>
        <circle
          cx="0"
          cy="0"
          r="250"
          fill={`url(#${idPrefix}_outerLip)`}
          stroke="#5c5b55"
          strokeWidth="1.5"
        />
        <circle
          cx="0"
          cy="0"
          r="243"
          fill={`url(#${idPrefix}_innerDish)`}
          stroke="#090908"
          strokeWidth="1.8"
        />
        <circle cx="0" cy="0" r="232" fill="none" stroke="#060605" strokeWidth="14" />
        <circle
          cx="0"
          cy="0"
          r="225"
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1"
        />
        <circle
          cx="0"
          cy="0"
          r="220.5"
          fill="none"
          stroke={`url(#${idPrefix}_redFlange)`}
          strokeWidth="5"
        />
        <circle cx="0" cy="0" r="215.5" fill="#0b0b0a" />

        {Array.from({ length: shiftLightCount }).map((_, idx) => {
          const deg = round3((idx * 360) / shiftLightCount);
          const isLit = spinning
            ? idx % 3 === shiftPhase
            : idx % 2 === shiftPhase % 2;
          const inBottomZone = deg >= 60 && deg <= 120;
          const ledColor = inBottomZone
            ? '#ff2938'
            : idx % 4 === 0
              ? '#ff6a00'
              : '#fff3d1';

          return (
            <g
              key={idx}
              transform={`rotate(${deg}) translate(232, 0) rotate(90)`}
            >
              <rect
                x="-7.5"
                y="-2.8"
                width="15"
                height="5.6"
                rx="1.8"
                fill={isLit ? ledColor : '#1c1c1a'}
                stroke={isLit ? '#ffffff' : '#0a0a09'}
                strokeOpacity={isLit ? '0.65' : '1'}
                strokeWidth="0.9"
                filter={isLit ? `url(#${idPrefix}_ledBloom)` : undefined}
              />
              {isLit && (
                <rect
                  x="-5.5"
                  y="-1.6"
                  width="11"
                  height="1.4"
                  rx="0.7"
                  fill="#ffffff"
                  fillOpacity="0.75"
                />
              )}
            </g>
          );
        })}

        {Array.from({ length: 8 }).map((_, bIdx) => {
          const deg = round3(bIdx * 45 + 7.5);
          return (
            <g key={bIdx} transform={`rotate(${deg}) translate(244.5, 0)`}>
              <circle cx="0" cy="0.8" r="4" fill="#000000" fillOpacity="0.7" />
              <circle cx="0" cy="0" r="3.8" fill={`url(#${idPrefix}_chromePin)`} stroke="#141413" strokeWidth="0.9" />
              <circle cx="0" cy="0" r="1.7" fill="#171715" />
            </g>
          );
        })}
      </g>

      {/* 3. Rotating Livery Turntable */}
      <g transform={`rotate(${round3(rotationDeg)})`}>
        {prizes.map((slice, idx) => {
          const centerAngle = 90 + idx * sliceAngle;
          const startAngle = centerAngle - sliceAngle / 2;
          const endAngle = centerAngle + sliceAngle / 2;
          const pathData = describeSector(0, 0, wheelRadius, startAngle, endAngle);
          const bevelEdgeStart = polarToCartesian(0, 0, wheelRadius, startAngle + 0.55);
          const lightSlice = isLightHex(slice.color);
          const inkColor = lightSlice ? '#121211' : slice.textColor || '#f2efe9';
          const indexTagColor = lightSlice
            ? '#d90011'
            : slice.color.toLowerCase() === '#e60012'
              ? 'rgba(255,255,255,0.88)'
              : '#a8a59c';

          return (
            <g key={slice.id || idx}>
              <path
                d={pathData}
                fill={slice.color}
                stroke="#090908"
                strokeWidth="2.4"
              />

              {idx % 2 === 0 && (
                <path
                  d={pathData}
                  fill={lightSlice ? `url(#${idPrefix}_hatchDark)` : `url(#${idPrefix}_hatchLight)`}
                  pointerEvents="none"
                />
              )}

              <line
                x1="0"
                y1="0"
                x2={bevelEdgeStart.x}
                y2={bevelEdgeStart.y}
                stroke="#ffffff"
                strokeOpacity={lightSlice ? '0.55' : '0.18'}
                strokeWidth="1.2"
                pointerEvents="none"
              />

              <g transform={`rotate(${round3(idx * sliceAngle)})`}>
                <text
                  x="0"
                  y="107"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={indexTagColor}
                  fontSize="9.5"
                  fontWeight="700"
                  fontStyle="italic"
                  letterSpacing="1.8"
                  style={{ fontFamily: 'var(--font-chakra-petch), monospace' }}
                >
                  {`NO.${String(idx + 1).padStart(2, '0')}`}
                </text>

                {/* Forward-Slanted (-6deg) Mixed Motorsport Typography with 3D Relief */}
                <g transform="translate(0, 131.5) skewX(-6)">
                  <text
                    x="0.8"
                    y="1.8"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={lightSlice ? 'rgba(0,0,0,0.14)' : 'rgba(0,0,0,0.68)'}
                    fontSize={fontSize}
                    fontWeight="900"
                    letterSpacing="0.5"
                  >
                    {splitMotorsportTokens(
                      slice.label.length > 6 ? slice.label.slice(0, 6) : slice.label
                    ).map((tok, tIdx) => (
                      <tspan
                        key={tIdx}
                        fontSize={tok.isAsciiNum ? round3(fontSize * 1.2) : fontSize}
                        fontStyle={tok.isAsciiNum ? 'italic' : 'normal'}
                        style={
                          tok.isAsciiNum
                            ? { fontFamily: 'var(--font-chakra-petch), sans-serif' }
                            : undefined
                        }
                      >
                        {tok.text}
                      </tspan>
                    ))}
                  </text>

                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={inkColor}
                    fontSize={fontSize}
                    fontWeight="900"
                    letterSpacing="0.5"
                  >
                    {splitMotorsportTokens(
                      slice.label.length > 6 ? slice.label.slice(0, 6) : slice.label
                    ).map((tok, tIdx) => (
                      <tspan
                        key={tIdx}
                        fontSize={tok.isAsciiNum ? round3(fontSize * 1.2) : fontSize}
                        fontStyle={tok.isAsciiNum ? 'italic' : 'normal'}
                        style={
                          tok.isAsciiNum
                            ? { fontFamily: 'var(--font-chakra-petch), sans-serif' }
                            : undefined
                        }
                      >
                        {tok.text}
                      </tspan>
                    ))}
                  </text>
                </g>

                <line
                  x1="-15"
                  y1="145.5"
                  x2="15"
                  y2="145.5"
                  stroke={lightSlice ? '#e60012' : inkColor}
                  strokeOpacity={lightSlice ? '0.9' : '0.4'}
                  strokeWidth="1.8"
                />

                <g transform="translate(0, 174)">
                  <polygon
                    points="-15,-20 15,-20 20,-15 20,15 15,20 -15,20 -20,15 -20,-15"
                    transform="translate(2.5, 3.2)"
                    fill={lightSlice ? 'rgba(17,17,17,0.24)' : 'rgba(0,0,0,0.62)'}
                  />
                  <polygon
                    points="-15,-20 15,-20 20,-15 20,15 15,20 -15,20 -20,15 -20,-15"
                    fill={lightSlice ? '#ffffff' : 'rgba(16,16,15,0.58)'}
                    stroke={lightSlice ? '#141413' : 'rgba(255,255,255,0.38)'}
                    strokeWidth="1.5"
                  />
                  <line
                    x1="-14"
                    y1="-18.5"
                    x2="14"
                    y2="-18.5"
                    stroke="#ffffff"
                    strokeOpacity={lightSlice ? '0.9' : '0.45'}
                    strokeWidth="1.2"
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
            </g>
          );
        })}

        <circle cx="0" cy="0" r={wheelRadius} fill={`url(#${idPrefix}_sliceLacquer)`} pointerEvents="none" />
        <circle
          cx="0"
          cy="0"
          r="200"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.16"
          strokeWidth="0.9"
          pointerEvents="none"
        />
        <circle
          cx="0"
          cy="0"
          r="99"
          fill="none"
          stroke="#000000"
          strokeOpacity="0.28"
          strokeWidth="1.2"
          strokeDasharray="2 3"
          pointerEvents="none"
        />

        {prizes.map((slice, idx) => {
          const startAngle = 90 + idx * sliceAngle - sliceAngle / 2;
          const pegPos = polarToCartesian(0, 0, wheelRadius - 8.5, startAngle);
          return (
            <g key={`pin_${slice.id || idx}`}>
              <circle
                cx={round3(pegPos.x + 1)}
                cy={round3(pegPos.y + 1.8)}
                r="5.2"
                fill="#000000"
                fillOpacity="0.65"
              />
              <circle
                cx={pegPos.x}
                cy={pegPos.y}
                r="5"
                fill={`url(#${idPrefix}_chromePin)`}
                stroke="#0c0c0b"
                strokeWidth="1.1"
              />
            </g>
          );
        })}
      </g>

      {/* 4. Stationary World-Space Studio Clear-Coat Sheen & Bezel Inner Shadow */}
      <g pointerEvents="none">
        <circle cx="0" cy="0" r={wheelRadius} fill={`url(#${idPrefix}_worldClearCoat)`} />
        <circle cx="0" cy="0" r={wheelRadius} fill={`url(#${idPrefix}_bezelInnerShadow)`} />
        <path
          d="M -175 -110 A 206 206 0 0 1 175 -110"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.16"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>

      {/* 5. Elevated 3D CNC Floating Brake Disc Rotor Hub */}
      <g transform={`rotate(${round3(rotationDeg)})`} filter={`url(#${idPrefix}_rotorElevation)`}>
        <circle
          cx="0"
          cy="0"
          r="94"
          fill={`url(#${idPrefix}_brakeSteel)`}
          stroke="#111110"
          strokeWidth="2.2"
        />
        <circle
          cx="0"
          cy="0"
          r="82"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.28"
          strokeWidth="0.8"
        />
        <circle
          cx="0"
          cy="0"
          r="70"
          fill="#131312"
          stroke="#3a3935"
          strokeWidth="2"
        />

        {Array.from({ length: 18 }).map((_, hIdx) => {
          const deg = hIdx * 20;
          const rHole = hIdx % 2 === 0 ? 85 : 78.5;
          const pos = polarToCartesian(0, 0, rHole, deg);
          return (
            <g key={hIdx}>
              <circle cx={round3(pos.x + 0.5)} cy={round3(pos.y + 0.7)} r="2.6" fill="#ffffff" fillOpacity="0.45" />
              <circle cx={pos.x} cy={pos.y} r="2.5" fill="#141413" />
            </g>
          );
        })}

        {Array.from({ length: 6 }).map((_, bIdx) => {
          const deg = bIdx * 60 + 10;
          const pos = polarToCartesian(0, 0, 70, deg);
          return (
            <g key={bIdx}>
              <circle cx={round3(pos.x + 0.8)} cy={round3(pos.y + 1.4)} r="7.4" fill="#000000" fillOpacity="0.65" />
              <circle
                cx={pos.x}
                cy={pos.y}
                r="7.2"
                fill={`url(#${idPrefix}_bobbinRed)`}
                stroke="#111110"
                strokeWidth="1.4"
              />
              <circle cx={pos.x} cy={pos.y} r="3" fill="#121211" stroke="#450005" strokeWidth="0.8" />
            </g>
          );
        })}

        <circle cx="0" cy="0" r="56" fill="#0e0e0d" stroke={`url(#${idPrefix}_goldAnod)`} strokeWidth="2.6" />
        <circle
          cx="0"
          cy="0"
          r="47"
          fill="#181816"
          stroke="#3b3a36"
          strokeWidth="1.2"
          strokeDasharray="6 4"
        />

        <g transform="translate(-18, -14.5) scale(0.78)">
          <polygon points="16,6 42,6 38,11 12,11" fill="#ff1e2d" />
          <polygon points="12,14 36,14 32,19 8,19" fill="#e60012" />
          <polygon points="8,22 30,22 26,27 4,27" fill="#f2efe9" />
          <polygon points="4,30 22,30 18,35 0,35" fill="#cfccc4" />
        </g>
      </g>

      {/* 6. Stationary 6 O'Clock 3D Split-Facet Billet Caliper Needle */}
      <g
        transform={`translate(0, 247) rotate(${round3(pointerKick)})`}
        filter={`url(#${idPrefix}_caliperShadow)`}
      >
        <polygon points="0,-54 -16,-3 -10,12 0,12" fill="#ff3341" />
        <polygon points="0,-54 16,-3 10,12 0,12" fill="#9e000b" />
        <polygon
          points="0,-54 16,-3 10,12 -10,12 -16,-3"
          fill="none"
          stroke="#f5f2ec"
          strokeWidth="1.8"
          strokeLinejoin="miter"
        />
        <line x1="0" y1="-48" x2="0" y2="-8" stroke="#ffffff" strokeWidth="2.2" />

        <polygon
          points="-26,3 26,3 30,16 21,25 -21,25 -30,16"
          fill={`url(#${idPrefix}_caliperBody)`}
          stroke="#6b6963"
          strokeWidth="1.5"
        />
        <line x1="-24" y1="4.5" x2="24" y2="4.5" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.2" />
        <circle cx="-16" cy="14.5" r="2.5" fill={`url(#${idPrefix}_chromePin)`} />
        <circle cx="16" cy="14.5" r="2.5" fill={`url(#${idPrefix}_chromePin)`} />
        <circle cx="0" cy="14.5" r="5" fill={`url(#${idPrefix}_goldAnod)`} stroke="#0c0c0b" strokeWidth="1.5" />
      </g>
    </svg>
  );

  if (viewMode === 'full-preview') {
    return (
      <div className="relative mx-auto w-full max-w-[260px] aspect-square p-1">
        {renderWheelSvg()}
      </div>
    );
  }

  return (
    <div className="RS-cockpit-well relative w-full overflow-hidden flex justify-center select-none border-b border-[#383733]">
      <div
        className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-[min(115vw,660px)] h-[340px] rounded-full blur-3xl opacity-55"
        style={{
          background:
            'radial-gradient(circle, rgba(230,0,18,0.48) 0%, rgba(255,90,0,0.18) 52%, transparent 76%)',
        }}
      />

      <div
        className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-[300px] h-12 rounded-full blur-2xl opacity-65"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255,50,30,0.55) 0%, transparent 75%)',
        }}
      />

      <div className="pointer-events-none absolute inset-0 flex justify-center">
        <div className="h-full w-px bg-white/[0.04]" />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-12 h-px bg-white/[0.04]" />

      {/* Show corner HUD labels only on xl (>=1280px) so they never overlap the wheel rim on 900px tablets */}
      <div className="hidden xl:flex pointer-events-none absolute top-4 left-6 flex-col gap-0.5 font-tech text-[10px] tracking-widest text-[#7c7a72]">
        <span>ROTOR // CNC-320MM</span>
        <span>FINISH // ANODIZED</span>
      </div>
      <div className="hidden xl:flex pointer-events-none absolute top-4 right-6 flex-col items-end gap-0.5 font-tech text-[10px] tracking-widest text-[#7c7a72]">
        <span>TARGET // 180-SOUTH</span>
        <span className="text-[#ff3341] drop-shadow-[0_0_8px_rgba(230,0,18,0.6)]">
          REDLINE ACTIVE
        </span>
      </div>

      {/* Giant 3D Cropped Rotor Wheel with balanced vertical budget */}
      <div
        className={`relative w-[min(138vw,700px)] shrink-0 ${
          compactStage
            ? 'h-[min(78vw,388px)] sm:h-[min(64vw,405px)]'
            : 'h-[min(82vw,418px)] sm:h-[min(68vw,432px)]'
        }`}
      >
        <div className="absolute left-1/2 -translate-x-1/2 bottom-[10px] w-[min(132vw,672px)] aspect-square">
          {renderWheelSvg()}
        </div>

        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-12"
          style={{
            background:
              'linear-gradient(to bottom, rgba(4,4,4,0.92) 0%, rgba(4,4,4,0.35) 55%, transparent 100%)',
          }}
        />
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
        style={{
          background:
            'linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.22) 35%, rgba(255,90,70,0.55) 50%, rgba(255,255,255,0.22) 65%, transparent 95%)',
        }}
      />
    </div>
  );
}
