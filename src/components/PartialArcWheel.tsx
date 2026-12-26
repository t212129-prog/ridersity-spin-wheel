'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { splitMotorsportTokens } from './MixedMotorsportText';
import { PrizeIcon } from './PrizeIcon';
import { soundEngine } from '@/lib/sound';
import { getThemeConfig, type ThemeConfig } from '@/lib/themes';
import type { PrizeIconKey, ThemeId } from '@/lib/types';

export interface WheelSliceItem {
  id: string;
  label: string;
  description: string;
  iconKey: PrizeIconKey;
  color: string;
  textColor: string;
  isAvailable?: boolean;
}

interface PartialArcWheelProps {
  prizes: WheelSliceItem[];
  spinning: boolean;
  targetPrizeIndex: number | null;
  spinTriggerId: number;
  onSpinFinish?: () => void;
  onRequestSpin?: () => void;
  canSpin?: boolean;
  viewMode?: 'partial-arc' | 'full-preview';
  compactStage?: boolean;
  themeId?: ThemeId;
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

function measureVisualUnits(str: string): number {
  let units = 0;
  for (const ch of str) {
    if (/[0-9]/.test(ch)) {
      units += 0.82;
    } else if (/[A-Z]/.test(ch)) {
      units += 0.82;
    } else if (/[a-z$,.%+#/-]/.test(ch)) {
      units += 0.64;
    } else if (/\s/.test(ch)) {
      units += 0.35;
    } else {
      units += 1.05;
    }
  }
  return Math.max(1, units);
}

function layoutWedgeLabel(
  rawLabel: string,
  sliceCount: number,
  rSingle = 131,
  rLine1 = 123,
  rLine2 = 139
): {
  lines: string[];
  fontSize: number;
  lineMaxChords: number[];
  lineEstWidths: number[];
} {
  const trimmed = rawLabel.trim() || '獎項';
  const clamped = trimmed.length > 14 ? `${trimmed.slice(0, 13)}…` : trimmed;
  const totalUnits = measureVisualUnits(clamped);

  const halfAngleRad = Math.PI / Math.max(2, sliceCount);
  const safeChordAt = (r: number) => 2 * Math.abs(r) * Math.sin(halfAngleRad) * 0.76;

  const singleLineThreshold = sliceCount >= 10 ? 3.8 : 5.1;

  if (totalUnits <= singleLineThreshold || clamped.length <= 3) {
    const maxW = safeChordAt(rSingle);
    const baseMax = sliceCount > 10 ? 15 : sliceCount > 8 ? 17 : 20;
    const fitted = Math.min(baseMax, maxW / totalUnits);
    const finalSize = round3(Math.max(6.8, fitted));
    return {
      lines: [clamped],
      fontSize: finalSize,
      lineMaxChords: [round3(maxW)],
      lineEstWidths: [round3(totalUnits * finalSize)],
    };
  }

  const chars = Array.from(clamped);
  let bestIdx = Math.ceil(chars.length / 2);
  let bestScore = Infinity;

  for (let i = 2; i <= chars.length - 2; i++) {
    const left = chars.slice(0, i).join('');
    const right = chars.slice(i).join('');
    const diff = Math.abs(measureVisualUnits(left) - measureVisualUnits(right));
    const leftIsAscii = /[0-9A-Za-z]/.test(chars[i - 1]);
    const rightIsAscii = /[0-9A-Za-z]/.test(chars[i]);
    const midNumberPenalty =
      leftIsAscii && rightIsAscii ? 3.5 : leftIsAscii !== rightIsAscii ? -0.25 : 0;
    const score = diff + midNumberPenalty;
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  const line1 = chars.slice(0, bestIdx).join('');
  const line2 = chars.slice(bestIdx).join('');
  const u1 = measureVisualUnits(line1);
  const u2 = measureVisualUnits(line2);
  const maxW1 = safeChordAt(rLine1);
  const maxW2 = safeChordAt(rLine2);

  const fit1 = maxW1 / u1;
  const fit2 = maxW2 / u2;
  const baseTwoLineMax = sliceCount > 10 ? 12.6 : sliceCount > 8 ? 14.5 : 16.5;
  const fitted = Math.min(baseTwoLineMax, fit1, fit2);
  const finalSize = round3(Math.max(6.5, fitted));

  return {
    lines: [line1, line2],
    fontSize: finalSize,
    lineMaxChords: [round3(maxW1), round3(maxW2)],
    lineEstWidths: [round3(u1 * finalSize), round3(u2 * finalSize)],
  };
}

export function PartialArcWheel({
  prizes,
  spinning,
  targetPrizeIndex,
  spinTriggerId,
  onSpinFinish,
  onRequestSpin,
  canSpin = false,
  viewMode = 'partial-arc',
  compactStage = false,
  themeId = 'classic',
}: PartialArcWheelProps) {
  const rawUid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const idPrefix = `rs_${rawUid}`;
  const theme = getThemeConfig(themeId);
  const wTheme = theme.wheel;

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
  const stampScale = count >= 13 ? 0.72 : count >= 10 ? 0.84 : 1;
  const clipHalfAngle = Math.max(4, sliceAngle / 2 - 1.4);

  // ===========================================================================
  // PARADIGM A: 01 初版經典 — 100% Original v1.0-classic CNC Brake Rotor
  // ===========================================================================
  if (theme.wheelArchetype === 'classic-rotor') {
    const wedgeClipPathData = describeSector(
      0,
      0,
      wheelRadius - 4,
      90 - clipHalfAngle,
      90 + clipHalfAngle
    );

    const renderClassicSvg = () => (
      <svg
        viewBox="-280 -280 560 566"
        className="w-full h-full select-none"
        aria-label="RiderSity 立體機械碟盤轉盤"
      >
        <defs>
          <clipPath id={`${idPrefix}_wedgeSafeClip`}>
            <path d={wedgeClipPathData} />
          </clipPath>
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
          <circle cx="0" cy="0" r="225" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
          <circle cx="0" cy="0" r="220.5" fill="none" stroke={`url(#${idPrefix}_redFlange)`} strokeWidth="5" />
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
              <g key={idx} transform={`rotate(${deg}) translate(232, 0) rotate(90)`}>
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

        <g transform={`rotate(${round3(rotationDeg)})`}>
          {prizes.map((slice, idx) => {
            const centerAngle = 90 + idx * sliceAngle;
            const startAngle = centerAngle - sliceAngle / 2;
            const endAngle = centerAngle + sliceAngle / 2;
            const pathData = describeSector(0, 0, wheelRadius, startAngle, endAngle);
            const bevelEdgeStart = polarToCartesian(0, 0, wheelRadius, startAngle + 0.55);
            const lightSlice = isLightHex(slice.color);
            const isSoldOut = slice.isAvailable === false;
            const soldOutScale = count >= 11 ? 0.72 : count >= 9 ? 0.84 : 1;
            const inkColor = lightSlice ? '#121211' : slice.textColor || '#f2efe9';
            const indexTagColor = lightSlice
              ? '#d90011'
              : slice.color.toLowerCase() === '#e60012'
                ? 'rgba(255,255,255,0.88)'
                : '#a8a59c';

            const {
              lines,
              fontSize: sliceFontSize,
              lineMaxChords,
              lineEstWidths,
            } = layoutWedgeLabel(slice.label, count);
            const isTwoLine = lines.length === 2;

            const renderFormattedLine = (
              lineStr: string,
              lineIdx: number,
              yPos: number,
              isShadow: boolean
            ) => {
              const maxChord = lineMaxChords[lineIdx] ?? 80;
              const estW = lineEstWidths[lineIdx] ?? 0;
              const needsClamp = estW > maxChord * 0.88 || /[WM]{3,}/.test(lineStr);

              return (
                <g transform={`translate(0, ${yPos}) skewX(-6)`}>
                  <text
                    x={isShadow ? '0.8' : '0'}
                    y={isShadow ? '1.5' : '0'}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={
                      isShadow
                        ? lightSlice
                          ? 'rgba(0,0,0,0.14)'
                          : 'rgba(0,0,0,0.68)'
                        : inkColor
                    }
                    fontSize={sliceFontSize}
                    fontWeight="900"
                    letterSpacing="0.3"
                    {...(needsClamp
                      ? {
                          textLength: maxChord,
                          lengthAdjust: 'spacingAndGlyphs' as const,
                        }
                      : {})}
                  >
                    {splitMotorsportTokens(lineStr).map((tok, tIdx) => {
                      const isNumericOnly = /^[0-9$,.%+-]+$/.test(tok.text);
                      return (
                        <tspan
                          key={tIdx}
                          fontSize={isNumericOnly ? round3(sliceFontSize * 1.14) : sliceFontSize}
                          fontStyle={tok.isAsciiNum ? 'italic' : 'normal'}
                          style={
                            tok.isAsciiNum
                              ? { fontFamily: 'var(--font-chakra-petch), sans-serif' }
                              : undefined
                          }
                        >
                          {tok.text}
                        </tspan>
                      );
                    })}
                  </text>
                </g>
              );
            };

            return (
              <g key={slice.id || idx}>
                <path d={pathData} fill={slice.color} stroke="#090908" strokeWidth="2.4" />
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
                <g
                  transform={`rotate(${round3(idx * sliceAngle)})`}
                  clipPath={`url(#${idPrefix}_wedgeSafeClip)`}
                >
                  {count <= 14 && (
                    <text
                      x="0"
                      y={isTwoLine ? '104.5' : '107'}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill={indexTagColor}
                      fontSize={count >= 11 ? '8' : '9.2'}
                      fontWeight="700"
                      fontStyle="italic"
                      letterSpacing="1.6"
                      style={{ fontFamily: 'var(--font-chakra-petch), monospace' }}
                    >
                      {`NO.${String(idx + 1).padStart(2, '0')}`}
                    </text>
                  )}

                  {isTwoLine ? (
                    <>
                      {renderFormattedLine(lines[0], 0, 123, true)}
                      {renderFormattedLine(lines[0], 0, 123, false)}
                      {renderFormattedLine(lines[1], 1, 139, true)}
                      {renderFormattedLine(lines[1], 1, 139, false)}
                    </>
                  ) : (
                    <>
                      {renderFormattedLine(lines[0], 0, 131, true)}
                      {renderFormattedLine(lines[0], 0, 131, false)}
                      <line
                        x1="-14"
                        y1="145.5"
                        x2="14"
                        y2="145.5"
                        stroke={lightSlice ? '#e60012' : inkColor}
                        strokeOpacity={lightSlice ? '0.9' : '0.4'}
                        strokeWidth="1.8"
                      />
                    </>
                  )}

                  <g transform={`translate(0, ${isTwoLine ? 176 : 174}) scale(${stampScale})`}>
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

                {isSoldOut && (
                  <>
                    <path d={pathData} fill="rgba(7, 7, 6, 0.66)" pointerEvents="none" />
                    <g
                      transform={`rotate(${round3(idx * sliceAngle)})`}
                      clipPath={`url(#${idPrefix}_wedgeSafeClip)`}
                      pointerEvents="none"
                    >
                      <g transform={`translate(0, 149) rotate(-11) scale(${soldOutScale})`}>
                        <rect x="-32" y="-10" width="64" height="20" rx="3" transform="translate(1.5, 2)" fill="rgba(0,0,0,0.78)" />
                        <rect x="-32" y="-10" width="64" height="20" rx="3" fill="#141312" stroke="#ff3b47" strokeWidth="1.6" />
                        <text x="0" y="0.5" textAnchor="middle" dominantBaseline="middle" fill="#ff6b75" fontSize="10.2" fontWeight="900" letterSpacing="1.2">
                          已完售
                        </text>
                      </g>
                    </g>
                  </>
                )}
              </g>
            );
          })}

          <circle cx="0" cy="0" r={wheelRadius} fill={`url(#${idPrefix}_sliceLacquer)`} pointerEvents="none" />
          <circle cx="0" cy="0" r="200" fill="none" stroke="#ffffff" strokeOpacity="0.16" strokeWidth="0.9" pointerEvents="none" />

          {prizes.map((slice, idx) => {
            const startAngle = 90 + idx * sliceAngle - sliceAngle / 2;
            const pegPos = polarToCartesian(0, 0, wheelRadius - 8.5, startAngle);
            return (
              <g key={`pin_${slice.id || idx}`}>
                <circle cx={round3(pegPos.x + 1)} cy={round3(pegPos.y + 1.8)} r="5.2" fill="#000000" fillOpacity="0.65" />
                <circle cx={pegPos.x} cy={pegPos.y} r="5" fill={`url(#${idPrefix}_chromePin)`} stroke="#0c0c0b" strokeWidth="1.1" />
              </g>
            );
          })}
        </g>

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

        <g transform={`rotate(${round3(rotationDeg)})`} filter={`url(#${idPrefix}_rotorElevation)`}>
          <circle cx="0" cy="0" r="94" fill={`url(#${idPrefix}_brakeSteel)`} stroke="#111110" strokeWidth="2.2" />
          <circle cx="0" cy="0" r="82" fill="none" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="0.8" />
          <circle cx="0" cy="0" r="70" fill="#131312" stroke="#3a3935" strokeWidth="2" />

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
                <circle cx={pos.x} cy={pos.y} r="7.2" fill={`url(#${idPrefix}_bobbinRed)`} stroke="#111110" strokeWidth="1.4" />
                <circle cx={pos.x} cy={pos.y} r="3" fill="#121211" stroke="#450005" strokeWidth="0.8" />
              </g>
            );
          })}

          <circle cx="0" cy="0" r="56" fill="#0e0e0d" stroke={`url(#${idPrefix}_goldAnod)`} strokeWidth="2.6" />
          <circle cx="0" cy="0" r="47" fill="#181816" stroke="#3b3a36" strokeWidth="1.2" strokeDasharray="6 4" />

          <g transform="translate(-18, -14.5) scale(0.78)">
            <polygon points="16,6 42,6 38,11 12,11" fill="#ff1e2d" />
            <polygon points="12,14 36,14 32,19 8,19" fill="#e60012" />
            <polygon points="8,22 30,22 26,27 4,27" fill="#f2efe9" />
            <polygon points="4,30 22,30 18,35 0,35" fill="#cfccc4" />
          </g>
        </g>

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
          {renderClassicSvg()}
        </div>
      );
    }

    return (
      <div className="RS-cockpit-well RS-wheel-well relative w-full overflow-hidden flex justify-center select-none border-b border-[#383733]">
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

        <div
          className={`RS-wheel-stage relative flex justify-center w-[min(142vw,760px)] shrink-0 ${
            compactStage
              ? 'h-[min(84vw,432px)] sm:h-[min(70vw,476px,50dvh)]'
              : 'h-[min(88vw,462px)] sm:h-[min(74vw,506px,53dvh)]'
          }`}
        >
          <div className="RS-wheel-disc absolute bottom-[10px] w-[min(138vw,736px,104dvh)] aspect-square">
            {renderClassicSvg()}
          </div>
          <div
            className="RS-wheel-top-fade pointer-events-none absolute inset-x-0 top-0 h-12"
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

  // ===========================================================================
  // PARADIGM B: 7 Upright Full-360° Festival / Poster / Illustrated Wheels
  //             (12-O'Clock Upright Pointer + Clickable Center Spin Button + Stage Props)
  // ===========================================================================
  const arch = theme.wheelArchetype;
  const isXmasFlat = arch === 'xmas-poster';
  const hasPedestal = !isXmasFlat && viewMode !== 'full-preview';

  const topClipData = describeSector(
    0,
    0,
    wheelRadius - 3,
    -90 - clipHalfAngle,
    -90 + clipHalfAngle
  );

  const renderStagePedestalAndProps = (t: ThemeConfig) => {
    if (!hasPedestal) return null;

    switch (t.wheelArchetype) {
      case 'lunar-carnival':
        // Pin 220676450479228532 Style: Golden-Red Cylindrical Stage Pedestal + 3D Gift Box + Red Envelopes + Gold Coins
        return (
          <g transform="translate(0, 232)">
            {/* Floor Soft Shadow */}
            <ellipse cx="0" cy="64" rx="225" ry="20" fill="#991b1b" fillOpacity="0.28" />
            {/* Curved 3D Red & Gold Stage Pedestal */}
            <path
              d="M-168,14 L168,14 L184,48 C184,64 -184,64 -184,48 Z"
              fill="#d92d20"
              stroke="#fbbf24"
              strokeWidth="3"
            />
            <ellipse
              cx="0"
              cy="14"
              rx="168"
              ry="24"
              fill={`url(#${idPrefix}_lunarGoldGrad)`}
              stroke="#fff8dc"
              strokeWidth="2.2"
            />
            <ellipse cx="0" cy="12" rx="134" ry="15" fill="#e02d1f" stroke="#fde047" strokeWidth="1.5" />

            {/* LEFT PROP: 3D Glossy Red Gift Box with Gold Ribbon + Gold Coins */}
            <g transform="translate(-188, 12)">
              <polygon points="-32,0 0,-12 32,0 0,12" fill="#ff5a43" stroke="#fde047" strokeWidth="1.2" />
              <polygon points="-32,0 0,12 0,46 -32,33" fill="#dc2626" />
              <polygon points="32,0 0,12 0,46 32,33" fill="#991b1b" />
              {/* Gold Ribbon Cross */}
              <polygon points="-16,-6 16,6 16,40 -16,27" fill="#fbbf24" fillOpacity="0.9" />
              {/* Gold Bow Loops */}
              <ellipse cx="-10" cy="-10" rx="11" ry="6" transform="rotate(-22 -10 -10)" fill="#fde047" stroke="#b45309" strokeWidth="1" />
              <ellipse cx="10" cy="-10" rx="11" ry="6" transform="rotate(22 10 -10)" fill="#fde047" stroke="#b45309" strokeWidth="1" />
              <circle cx="0" cy="-7" r="4.5" fill="#f59e0b" />
              {/* Scattered Gold Coins */}
              <ellipse cx="38" cy="40" rx="12" ry="6" fill="#fbbf24" stroke="#fffbeb" strokeWidth="1.2" />
              <ellipse cx="26" cy="46" rx="11" ry="5.5" fill="#f59e0b" stroke="#fffbeb" strokeWidth="1.2" />
            </g>

            {/* RIGHT PROP: Lucky Red Envelopes (紅包) + Stacked Gold Ingot & Coins */}
            <g transform="translate(184, 8)">
              <g transform="rotate(12)">
                <rect x="-24" y="-16" width="46" height="58" rx="5" fill="#dc2626" stroke="#fde047" strokeWidth="1.8" />
                <path d="M-24,-2 Q-1,14 22,-2" fill="none" stroke="#fde047" strokeWidth="1.6" />
                <circle cx="-1" cy="7" r="8" fill="#fbbf24" stroke="#fffbeb" strokeWidth="1" />
                <rect x="-4" y="4" width="6" height="6" fill="#b91c1c" />
              </g>
              {/* Gold Coin Stack */}
              <ellipse cx="-32" cy="44" rx="14" ry="6" fill="#d97706" />
              <ellipse cx="-32" cy="39" rx="14" ry="6" fill="#fbbf24" stroke="#fffbeb" strokeWidth="1.1" />
              <ellipse cx="-32" cy="34" rx="14" ry="6" fill="#fde047" stroke="#fffbeb" strokeWidth="1.1" />
            </g>
          </g>
        );

      case 'midautumn-guochao':
        // Guochao Golden Cloud Pedestal + Twin White Jade Rabbits Looking at the Moon!
        return (
          <g transform="translate(0, 232)">
            <ellipse cx="0" cy="58" rx="220" ry="18" fill="#09152e" fillOpacity="0.45" />
            {/* Layered Paper-Cut Golden & Cream Auspicious Cloud Podium */}
            <path
              d="M-195,46 C-195,22 -162,16 -146,28 C-132,6 -92,6 -78,24 C-56,0 -12,-2 0,18 C12,-2 56,0 78,24 C92,6 132,6 146,28 C162,16 195,22 195,46 C195,58 -195,58 -195,46 Z"
              fill="#f59e0b"
              stroke="#fffbeb"
              strokeWidth="2.2"
            />
            <path
              d="M-160,52 C-160,34 -130,30 -116,40 C-102,22 -64,22 -50,38 C-30,18 30,18 50,38 C64,22 102,22 116,40 C130,30 160,34 160,52 Z"
              fill="#fff9eb"
              stroke="#fcd34d"
              strokeWidth="1.8"
            />
            {/* Left Cute White Jade Rabbit */}
            <g transform="translate(-174, 16)">
              <ellipse cx="0" cy="14" rx="20" ry="15" fill="#ffffff" stroke="#fde68a" strokeWidth="1.5" />
              <circle cx="12" cy="-2" r="12" fill="#ffffff" stroke="#fde68a" strokeWidth="1.5" />
              <ellipse cx="6" cy="-20" rx="4" ry="12" transform="rotate(-14 6 -20)" fill="#ffffff" stroke="#fbcfe8" strokeWidth="1.2" />
              <ellipse cx="15" cy="-19" rx="3.8" ry="11" transform="rotate(10 15 -19)" fill="#ffffff" stroke="#fbcfe8" strokeWidth="1.2" />
              <circle cx="16" cy="-4" r="2" fill="#e11d48" />
              <circle cx="-20" cy="16" r="5.5" fill="#ffffff" />
            </g>
            {/* Right Cute White Jade Rabbit */}
            <g transform="translate(174, 16) scale(-1, 1)">
              <ellipse cx="0" cy="14" rx="20" ry="15" fill="#ffffff" stroke="#fde68a" strokeWidth="1.5" />
              <circle cx="12" cy="-2" r="12" fill="#ffffff" stroke="#fde68a" strokeWidth="1.5" />
              <ellipse cx="6" cy="-20" rx="4" ry="12" transform="rotate(-14 6 -20)" fill="#ffffff" stroke="#fbcfe8" strokeWidth="1.2" />
              <ellipse cx="15" cy="-19" rx="3.8" ry="11" transform="rotate(10 15 -19)" fill="#ffffff" stroke="#fbcfe8" strokeWidth="1.2" />
              <circle cx="16" cy="-4" r="2" fill="#e11d48" />
              <circle cx="-20" cy="16" r="5.5" fill="#ffffff" />
            </g>
          </g>
        );

      case 'valentine-boutique':
        // Pastel Pink Satin-Ribbon Podium + Love-Letter Envelopes & 3D Hearts
        return (
          <g transform="translate(0, 232)">
            <ellipse cx="0" cy="56" rx="210" ry="16" fill="#f43f5e" fillOpacity="0.18" />
            <path
              d="M-155,14 L155,14 L168,46 C168,60 -168,60 -168,46 Z"
              fill="#fb7185"
              stroke="#ffffff"
              strokeWidth="2.5"
            />
            <ellipse cx="0" cy="14" rx="155" ry="20" fill="#ffe4e6" stroke="#ffffff" strokeWidth="2.5" />
            {/* Left Love Letter Envelope with Heart Wax Seal */}
            <g transform="translate(-178, 22) rotate(-10)">
              <rect x="-26" y="-18" width="52" height="36" rx="4" fill="#ffffff" stroke="#fb7185" strokeWidth="1.8" />
              <polyline points="-25,-17 0,4 25,-17" fill="none" stroke="#fda4af" strokeWidth="1.6" />
              <path
                d="M0,9 C0,9 -8,3 -8,-1.5 C-8,-4 -6,-5.5 -4,-5.5 C-2,-5.5 0,-4 0,-2.5 C0,-4 2,-5.5 4,-5.5 C6,-5.5 8,-4 8,-1.5 C8,3 0,9 0,9 Z"
                fill="#e11d48"
              />
            </g>
            {/* Right Glossy 3D Twin Hearts */}
            <g transform="translate(178, 20) rotate(12)">
              <path
                d="M0,24 C0,24 -26,6 -26,-10 C-26,-20 -18,-26 -10,-26 C-4,-26 0,-21 0,-16 C0,-21 4,-26 10,-26 C18,-26 26,-20 26,-10 C26,6 0,24 0,24 Z"
                fill="#e11d48"
                stroke="#ffffff"
                strokeWidth="2"
              />
              <circle cx="-10" cy="-15" r="4" fill="#ffffff" fillOpacity="0.55" />
            </g>
          </g>
        );

      case 'summer-coaster':
        // Turquoise Ocean Splash & Golden Sand Podium + Beach Ball & Starfish
        return (
          <g transform="translate(0, 232)">
            <ellipse cx="0" cy="44" rx="195" ry="22" fill="#38bdf8" fillOpacity="0.35" />
            <path
              d="M-175,26 C-120,6 -60,36 0,18 C60,0 120,34 175,22 C190,44 150,56 0,56 C-150,56 -190,44 -175,26 Z"
              fill="#0284c7"
              stroke="#ffffff"
              strokeWidth="2.5"
            />
            {/* Left Beach Ball */}
            <g transform="translate(-174, 24)">
              <circle cx="0" cy="0" r="22" fill="#ffffff" stroke="#0284c7" strokeWidth="1.8" />
              <path d="M0,-22 A22,22 0 0,1 22,0 L0,0 Z" fill="#ff5e1a" />
              <path d="M0,22 A22,22 0 0,1 -22,0 L0,0 Z" fill="#fde047" />
              <circle cx="0" cy="0" r="5" fill="#0284c7" />
            </g>
            {/* Right Coral Starfish */}
            <g transform="translate(174, 28) rotate(15)">
              <polygon
                points="0,-22 6,-7 22,-5 10,6 14,21 0,13 -14,21 -10,6 -22,-5 -6,-7"
                fill="#ff6b2b"
                stroke="#fffbeb"
                strokeWidth="1.6"
              />
            </g>
          </g>
        );

      case 'halloween-carnival':
        // Haunted Purple Podium + Smiling Carved Jack-o'-Lantern Pumpkins & Candy
        return (
          <g transform="translate(0, 232)">
            <ellipse cx="0" cy="54" rx="205" ry="18" fill="#0f031f" fillOpacity="0.6" />
            <path
              d="M-162,14 L162,14 L176,46 C176,60 -176,60 -176,46 Z"
              fill="#4c1d95"
              stroke="#ff7518"
              strokeWidth="2.5"
            />
            <ellipse cx="0" cy="14" rx="162" ry="18" fill="#6d28d9" stroke="#a3e635" strokeWidth="2" />
            {/* Left Jack-o'-Lantern Pumpkin */}
            <g transform="translate(-178, 22)">
              <rect x="-4" y="-28" width="8" height="9" rx="2" fill="#65a30d" />
              <ellipse cx="0" cy="0" rx="26" ry="21" fill="#ff7518" stroke="#fde047" strokeWidth="1.5" />
              <polygon points="-11,-5 -5,-12 -2,-3" fill="#fde047" />
              <polygon points="11,-5 5,-12 2,-3" fill="#fde047" />
              <path d="M-13,5 Q0,15 13,5" stroke="#fde047" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            </g>
            {/* Right Wrapped Spooky Candy */}
            <g transform="translate(178, 26) rotate(-14)">
              <polygon points="-28,-10 -14,0 -28,10" fill="#a3e635" />
              <polygon points="28,-10 14,0 28,10" fill="#a3e635" />
              <circle cx="0" cy="0" r="15" fill="#ff7518" stroke="#fde047" strokeWidth="1.8" />
            </g>
          </g>
        );

      case 'cyber-arcade':
      default:
        // Holographic Neon Projector Emitter Pad
        return (
          <g transform="translate(0, 236)">
            <polygon
              points="-150,-20 150,-20 190,34 -190,34"
              fill="rgba(0, 245, 212, 0.12)"
            />
            <ellipse
              cx="0"
              cy="34"
              rx="176"
              ry="20"
              fill="#0c0826"
              stroke="#00f5d4"
              strokeWidth="2.5"
            />
            <ellipse
              cx="0"
              cy="34"
              rx="132"
              ry="12"
              fill="none"
              stroke="#ff007f"
              strokeWidth="2"
              strokeDasharray="16 8"
            />
          </g>
        );
    }
  };

  const renderOuterWheelRim = (t: ThemeConfig) => {
    switch (t.wheelArchetype) {
      case 'xmas-poster':
        // Pin 461407924333959245: Pure Flat Thick Warm-Cream Ring (No bulbs, no metal bevels!)
        return (
          <g>
            <circle cx="0" cy="0" r="242" fill="#ebe1cf" />
            <circle cx="0" cy="0" r="215" fill="#5b1318" />
          </g>
        );

      case 'lunar-carnival':
        // Pin 220676450479228532: Glossy Crimson-Red Bezel + Warm Cream/Gold Inner Rim + 24 Glowing Golden Marquee Bulbs
        return (
          <g filter={`url(#${idPrefix}_softWheelShadow)`}>
            <circle cx="0" cy="0" r="250" fill="#fff6e5" />
            <circle
              cx="0"
              cy="0"
              r="245"
              fill={`url(#${idPrefix}_lunarRimGrad)`}
              stroke="#f59e0b"
              strokeWidth="2"
            />
            <circle cx="0" cy="0" r="219" fill="#f59e0b" />
            <circle cx="0" cy="0" r="215" fill="#fff8e8" />
            {Array.from({ length: 20 }).map((_, idx) => {
              const deg = (idx * 360) / 20;
              const isLit = spinning
                ? idx % 3 === shiftPhase
                : idx % 2 === shiftPhase % 2;
              return (
                <g key={idx} transform={`rotate(${deg}) translate(232, 0)`}>
                  <circle
                    cx="0"
                    cy="0"
                    r="6.2"
                    fill={isLit ? '#fffbeb' : '#fbbf24'}
                    stroke="#b45309"
                    strokeWidth="1.2"
                    filter={isLit ? `url(#${idPrefix}_bulbGlow)` : undefined}
                  />
                </g>
              );
            })}
          </g>
        );

      case 'midautumn-guochao':
        // Scalloped 24-Petal Golden Mooncake / Palace-Fan Rim
        return (
          <g filter={`url(#${idPrefix}_softWheelShadow)`}>
            {Array.from({ length: 24 }).map((_, i) => {
              const p = polarToCartesian(0, 0, 236, i * 15);
              return (
                <circle
                  key={i}
                  cx={p.x}
                  cy={p.y}
                  r="20"
                  fill="#f5b841"
                  stroke="#fffbeb"
                  strokeWidth="1.8"
                />
              );
            })}
            <circle cx="0" cy="0" r="240" fill="#e59e1c" stroke="#fff8dc" strokeWidth="2.5" />
            <circle cx="0" cy="0" r="222" fill="#16315e" stroke="#fde68a" strokeWidth="2" />
            <circle cx="0" cy="0" r="215" fill="#fff9eb" />
            {Array.from({ length: 16 }).map((_, idx) => {
              const deg = (idx * 360) / 16;
              const isLit = idx % 2 === shiftPhase % 2;
              return (
                <g key={idx} transform={`rotate(${deg}) translate(231, 0)`}>
                  <circle cx="0" cy="0" r="4.8" fill={isLit ? '#ffffff' : '#fde047'} />
                </g>
              );
            })}
          </g>
        );

      case 'valentine-boutique':
        // Scalloped Cream-White Lace & Strawberry-Rose Pearl Rim
        return (
          <g filter={`url(#${idPrefix}_softWheelShadow)`}>
            {Array.from({ length: 24 }).map((_, i) => {
              const p = polarToCartesian(0, 0, 236, i * 15);
              return (
                <circle
                  key={i}
                  cx={p.x}
                  cy={p.y}
                  r="19"
                  fill="#ffffff"
                  stroke="#fda4af"
                  strokeWidth="1.6"
                />
              );
            })}
            <circle cx="0" cy="0" r="240" fill="#fb7185" stroke="#ffffff" strokeWidth="3" />
            <circle cx="0" cy="0" r="220" fill="#fff1f2" />
            {Array.from({ length: 20 }).map((_, idx) => {
              const deg = (idx * 360) / 20;
              const isLit = idx % 2 === shiftPhase % 2;
              return (
                <g key={idx} transform={`rotate(${deg}) translate(230, 0)`}>
                  <circle
                    cx="0"
                    cy="0"
                    r="5"
                    fill={isLit ? '#ffffff' : '#ffe4e6'}
                    stroke="#e11d48"
                    strokeWidth="1"
                  />
                </g>
              );
            })}
          </g>
        );

      case 'summer-coaster':
        // Sunlit White & Coral-Orange Lifebuoy (救生圈) Coastal Rim
        return (
          <g filter={`url(#${idPrefix}_softWheelShadow)`}>
            <circle cx="0" cy="0" r="246" fill="#ffffff" stroke="#0284c7" strokeWidth="3" />
            <circle
              cx="0"
              cy="0"
              r="231"
              fill="none"
              stroke="#ff5e1a"
              strokeWidth="26"
              strokeDasharray="48 48"
            />
            <circle cx="0" cy="0" r="218" fill="#0284c7" stroke="#ffffff" strokeWidth="2.5" />
          </g>
        );

      case 'halloween-carnival':
        // Spooky Purple & Pumpkin-Orange Marquee Rim with Glowing Lime Bulbs
        return (
          <g filter={`url(#${idPrefix}_softWheelShadow)`}>
            <circle cx="0" cy="0" r="246" fill="#4c1d95" stroke="#ff7518" strokeWidth="4" />
            <circle cx="0" cy="0" r="220" fill="#ff7518" />
            {Array.from({ length: 20 }).map((_, idx) => {
              const deg = (idx * 360) / 20;
              const isLit = idx % 2 === shiftPhase % 2;
              return (
                <g key={idx} transform={`rotate(${deg}) translate(233, 0)`}>
                  <circle
                    cx="0"
                    cy="0"
                    r="5.6"
                    fill={isLit ? '#a3e635' : '#fde047'}
                    stroke="#1e0638"
                    strokeWidth="1.4"
                  />
                </g>
              );
            })}
          </g>
        );

      case 'cyber-arcade':
      default:
        // Dual Neon Cyan & Hot-Pink Glowing Arcade Rim
        return (
          <g filter={`url(#${idPrefix}_softWheelShadow)`}>
            <circle
              cx="0"
              cy="0"
              r="248"
              fill="#11082e"
              stroke="#00f5d4"
              strokeWidth="3.5"
            />
            <circle
              cx="0"
              cy="0"
              r="233"
              fill="none"
              stroke="#ff007f"
              strokeWidth="2"
              strokeDasharray="24 12"
            />
            <circle cx="0" cy="0" r="219" fill="#00f5d4" />
            {Array.from({ length: 20 }).map((_, idx) => {
              const deg = (idx * 360) / 20;
              const isLit = idx % 2 === shiftPhase % 2;
              return (
                <g key={idx} transform={`rotate(${deg}) translate(234, 0) rotate(45)`}>
                  <rect
                    x="-4.5"
                    y="-4.5"
                    width="9"
                    height="9"
                    fill={isLit ? '#00f5d4' : '#ff007f'}
                    stroke="#ffffff"
                    strokeWidth="0.9"
                  />
                </g>
              );
            })}
          </g>
        );
    }
  };

  // Theme-Specific Slice Stamp (Notched Coupon Ticket on Xmas; Gold Coin/Gift Badge on Lunar; Clean Stamp on others)
  const renderThemedSliceBadge = (
    slice: WheelSliceItem,
    lightSlice: boolean,
    inkColor: string
  ) => {
    if (isXmasFlat) {
      // Pin 461407924333959245: Flat Warm-Cream Perforated Coupon Ticket / Point Badge!
      return (
        <g transform={`translate(0, -120) scale(${stampScale})`}>
          <path
            d="M-24,-15 H24 V-5 A5,5 0 0,0 24,5 V15 H-24 V5 A5,5 0 0,0 -24,-5 Z"
            fill="#ebe1cf"
          />
          <rect
            x="-19"
            y="-11"
            width="38"
            height="22"
            fill="none"
            stroke={slice.color}
            strokeWidth="1.2"
            strokeDasharray="2.5 2"
          />
          <g transform="translate(-10, -10)">
            <PrizeIcon iconKey={slice.iconKey} size={20} color={slice.color} />
          </g>
        </g>
      );
    }

    if (arch === 'lunar-carnival') {
      // Pin 220676450479228532: Glossy Golden Coin / Festive Red Badge
      const isCoinLike =
        slice.iconKey === 'cash' ||
        slice.iconKey === 'coupon' ||
        slice.iconKey === 'trophy';
      return (
        <g transform={`translate(0, -124) scale(${stampScale})`}>
          <circle cx="1.5" cy="2.5" r="20" fill="#d97706" fillOpacity="0.28" />
          <circle
            cx="0"
            cy="0"
            r="20"
            fill={isCoinLike ? '#fbbf24' : '#e02d1f'}
            stroke="#fffbeb"
            strokeWidth="2"
          />
          <g transform="translate(-11, -11)">
            <PrizeIcon
              iconKey={slice.iconKey}
              size={22}
              color={isCoinLike ? '#881313' : '#fffbeb'}
            />
          </g>
        </g>
      );
    }

    return (
      <g transform={`translate(0, -122) scale(${stampScale})`}>
        <circle
          cx="1.5"
          cy="2.2"
          r="19"
          fill={lightSlice ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.35)'}
        />
        <circle
          cx="0"
          cy="0"
          r="19"
          fill={lightSlice ? '#ffffff' : 'rgba(255,255,255,0.16)'}
          stroke={lightSlice ? inkColor : '#ffffff'}
          strokeOpacity="0.45"
          strokeWidth="1.6"
        />
        <g transform="translate(-11, -11)">
          <PrizeIcon iconKey={slice.iconKey} size={22} color={inkColor} />
        </g>
      </g>
    );
  };

  // Stationary Interactive Center Spin Button + Integrated 12-O'Clock Upward Pointer
  const renderCenterSpinHub = (t: ThemeConfig) => {
    const kickDeg = round3(pointerKick * 0.42);
    const interactive = Boolean(onRequestSpin) && canSpin && viewMode !== 'full-preview';

    const handleHubClick = () => {
      if (interactive) {
        onRequestSpin?.();
      }
    };

    if (t.wheelArchetype === 'xmas-poster') {
      // Pin 461407924333959245 Exact Centerpiece: Flat Warm-Cream Circle + Integrated Upward Triangle Pointer + "點我 / 拿禮物"
      return (
        <g
          onClick={handleHubClick}
          className={interactive ? 'cursor-pointer' : undefined}
          role={interactive ? 'button' : undefined}
          aria-label={interactive ? '點我拿禮物' : undefined}
        >
          <g transform={`rotate(${kickDeg})`}>
            <polygon points="-19,-54 0,-94 19,-54" fill="#ebe1cf" />
          </g>
          <circle cx="0" cy="0" r="63" fill="#ebe1cf" />
          <text
            x="0"
            y="-10"
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#381917"
            fontSize="21"
            fontWeight="900"
            letterSpacing="2"
          >
            {spinning ? '轉動中' : wTheme.hubTopText}
          </text>
          <text
            x="0"
            y="16"
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#381917"
            fontSize="20"
            fontWeight="900"
            letterSpacing="1.5"
          >
            {spinning ? '請稍候' : wTheme.hubBottomText}
          </text>
        </g>
      );
    }

    if (t.wheelArchetype === 'lunar-carnival') {
      // Pin 220676450479228532 Exact Centerpiece: Inner Decorative Ring + Glossy Golden "GO" Button + Pointing Hand Cue!
      return (
        <g
          onClick={handleHubClick}
          className={interactive ? 'cursor-pointer' : undefined}
          role={interactive ? 'button' : undefined}
          aria-label={interactive ? '點擊 GO 開抽' : undefined}
        >
          {/* Decorative Inner Red-Orange Ring with Gold Rivets (Pin 1 Motif) */}
          <circle
            cx="0"
            cy="0"
            r="84"
            fill="#e03a26"
            stroke="#fde047"
            strokeWidth="2.5"
          />
          {[30, 90, 150, 210, 270, 330].map((d) => {
            const p = polarToCartesian(0, 0, 75, d);
            return <circle key={d} cx={p.x} cy={p.y} r="2.4" fill="#fff6d6" />;
          })}

          {/* Upward 12-O'Clock Golden-Red Pointer Needle */}
          <g transform={`rotate(${kickDeg})`}>
            <polygon
              points="-14,-62 0,-106 14,-62"
              fill="#fbbf24"
              stroke="#fffbeb"
              strokeWidth="2"
            />
            <polygon points="0,-104 12,-62 0,-62" fill="#d97706" />
          </g>

          {/* Glossy 3D Golden Circular "GO" Button */}
          <circle
            cx="0"
            cy="0"
            r="64"
            fill="#b91c1c"
            stroke="#fff6e5"
            strokeWidth="3"
          />
          <circle
            cx="0"
            cy="0"
            r="54"
            fill={`url(#${idPrefix}_lunarGoldGrad)`}
            stroke="#fffbeb"
            strokeWidth="2"
          />
          <ellipse
            cx="0"
            cy="-24"
            rx="34"
            ry="14"
            fill="#ffffff"
            fillOpacity="0.35"
          />
          <text
            x="0"
            y="-5"
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#b91c1c"
            fontSize="32"
            fontWeight="900"
          >
            {spinning ? '...' : wTheme.hubTopText}
          </text>
          <text
            x="0"
            y="22"
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#991b1b"
            fontSize="11.5"
            fontWeight="900"
          >
            {spinning ? '好運開獎中' : wTheme.hubBottomText}
          </text>

          {/* 3D White Cartoon Pointing Hand Cue (Pin 1 Signature!) */}
          {interactive && !spinning && (
            <g transform="translate(42, 42)" className="RS-hand-tap pointer-events-none">
              <g transform="rotate(-35)">
                <ellipse cx="0" cy="14" rx="15" ry="17" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.6" />
                <rect x="-6" y="-14" width="11" height="22" rx="5.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.6" />
                <rect x="4" y="-3" width="9" height="14" rx="4.5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.4" />
                <rect x="11" y="1" width="8" height="13" rx="4" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1.4" />
              </g>
            </g>
          )}
        </g>
      );
    }

    // Center Interactive Button + Upward Pointer for Valentine, Summer, Mid-Autumn, Halloween, Cyber
    const hubBg =
      arch === 'valentine-boutique'
        ? '#e11d48'
        : arch === 'summer-coaster'
          ? '#fde047'
          : arch === 'midautumn-guochao'
            ? '#fffbeb'
            : arch === 'halloween-carnival'
              ? '#ff7518'
              : '#0e1338';
    const hubRing =
      arch === 'valentine-boutique'
        ? '#ffffff'
        : arch === 'summer-coaster'
          ? '#ffffff'
          : arch === 'midautumn-guochao'
            ? '#f59e0b'
            : arch === 'halloween-carnival'
              ? '#a3e635'
              : '#00f5d4';
    const hubInk =
      arch === 'summer-coaster'
        ? '#0c3559'
        : arch === 'midautumn-guochao'
          ? '#132a52'
          : arch === 'halloween-carnival'
            ? '#1e0638'
            : '#ffffff';

    return (
      <g
        onClick={handleHubClick}
        className={interactive ? 'cursor-pointer' : undefined}
        role={interactive ? 'button' : undefined}
        aria-label={interactive ? wTheme.hubBottomText : undefined}
      >
        <g transform={`rotate(${kickDeg})`}>
          <polygon
            points="-15,-56 0,-98 15,-56"
            fill={arch === 'cyber-arcade' ? '#ff007f' : hubRing}
            stroke={hubBg}
            strokeWidth="2"
          />
        </g>
        <circle
          cx="0"
          cy="0"
          r="64"
          fill={hubBg}
          stroke={hubRing}
          strokeWidth="5"
          filter={`url(#${idPrefix}_softWheelShadow)`}
        />
        {arch === 'valentine-boutique' && (
          <path
            d="M0,38 C0,38 -38,12 -38,-12 C-38,-26 -26,-35 -14,-35 C-5,-35 0,-29 0,-22 C0,-29 5,-35 14,-35 C26,-35 38,-26 38,-12 C38,12 0,38 0,38 Z"
            fill="#fb7185"
            fillOpacity="0.45"
          />
        )}
        <text
          x="0"
          y="-7"
          textAnchor="middle"
          dominantBaseline="middle"
          fill={hubInk}
          fontSize="24"
          fontWeight="900"
          letterSpacing="1.5"
        >
          {spinning ? '...' : wTheme.hubTopText}
        </text>
        <text
          x="0"
          y="17"
          textAnchor="middle"
          dominantBaseline="middle"
          fill={hubInk}
          fillOpacity="0.9"
          fontSize="12"
          fontWeight="900"
        >
          {spinning ? '開獎中' : wTheme.hubBottomText}
        </text>
      </g>
    );
  };

  const renderFestivalSvg = () => (
    <svg
      viewBox={hasPedestal ? '-285 -264 570 572' : '-262 -262 524 524'}
      className="w-full h-full select-none"
      aria-label={`RiderSity ${theme.name} 幸運轉盤`}
    >
      <defs>
        <clipPath id={`${idPrefix}_wedgeSafeClipTop`}>
          <path d={topClipData} />
        </clipPath>
        <linearGradient id={`${idPrefix}_lunarRimGrad`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ff5f45" />
          <stop offset="50%" stopColor="#e02d1f" />
          <stop offset="100%" stopColor="#b0180d" />
        </linearGradient>
        <linearGradient id={`${idPrefix}_lunarGoldGrad`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff3b0" />
          <stop offset="48%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <radialGradient id={`${idPrefix}_warmSoftGlow`} cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="75%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.08" />
        </radialGradient>
        <filter id={`${idPrefix}_softWheelShadow`} x="-20%" y="-20%" width="140%" height="145%">
          <feDropShadow
            dx="0"
            dy="10"
            stdDeviation="12"
            floodColor={theme.isLightPage ? '#7c2d12' : '#000000'}
            floodOpacity={theme.isLightPage ? '0.22' : '0.5'}
          />
        </filter>
        <filter id={`${idPrefix}_bulbGlow`} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* 1. Stationary Stage Pedestal & Flanking Illustrated 3D/Vector Props */}
      {renderStagePedestalAndProps(theme)}

      {/* 2. Theme-Specific Outer Rim Frame */}
      {renderOuterWheelRim(theme)}

      {/* 3. Rotating Upright 12-O'Clock Slices */}
      <g transform={`rotate(${round3(rotationDeg)})`}>
        {prizes.map((slice, idx) => {
          const centerAngle = -90 + idx * sliceAngle;
          const startAngle = centerAngle - sliceAngle / 2;
          const endAngle = centerAngle + sliceAngle / 2;
          const pathData = describeSector(0, 0, wheelRadius, startAngle, endAngle);
          const lightSlice = isLightHex(slice.color);
          const isSoldOut = slice.isAvailable === false;
          const soldOutScale = count >= 11 ? 0.72 : count >= 9 ? 0.84 : 1;

          const inkColor = lightSlice
            ? slice.textColor && !isLightHex(slice.textColor)
              ? slice.textColor
              : '#3b1512'
            : slice.textColor || '#ffffff';

          const dividerColor = isXmasFlat
            ? '#ebe1cf'
            : arch === 'lunar-carnival'
              ? '#e02d1f'
              : arch === 'valentine-boutique'
                ? '#ffffff'
                : arch === 'summer-coaster'
                  ? '#ffffff'
                  : arch === 'midautumn-guochao'
                    ? '#f59e0b'
                    : arch === 'cyber-arcade'
                      ? '#00f5d4'
                      : '#1e0638';

          const {
            lines,
            fontSize: sliceFontSize,
            lineMaxChords,
            lineEstWidths,
          } = layoutWedgeLabel(slice.label, count, 174, 182, 162);
          const isTwoLine = lines.length === 2;

          const renderUprightLine = (
            lineStr: string,
            lineIdx: number,
            yPos: number
          ) => {
            const maxChord = lineMaxChords[lineIdx] ?? 95;
            const estW = lineEstWidths[lineIdx] ?? 0;
            const needsClamp = estW > maxChord * 0.88 || /[WM]{3,}/.test(lineStr);

            return (
              <text
                x="0"
                y={yPos}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={inkColor}
                fontSize={sliceFontSize}
                fontWeight="900"
                letterSpacing="0.4"
                {...(needsClamp
                  ? {
                      textLength: maxChord,
                      lengthAdjust: 'spacingAndGlyphs' as const,
                    }
                  : {})}
              >
                {lineStr}
              </text>
            );
          };

          return (
            <g key={slice.id || idx}>
              <path
                d={pathData}
                fill={slice.color}
                stroke={dividerColor}
                strokeWidth={isXmasFlat ? '2.4' : '2'}
              />

              <g
                transform={`rotate(${round3(idx * sliceAngle)})`}
                clipPath={`url(#${idPrefix}_wedgeSafeClipTop)`}
              >
                {isTwoLine ? (
                  <>
                    {renderUprightLine(lines[0], 0, -182)}
                    {renderUprightLine(lines[1], 1, -162)}
                  </>
                ) : (
                  renderUprightLine(lines[0], 0, -172)
                )}

                {renderThemedSliceBadge(slice, lightSlice, inkColor)}
              </g>

              {isSoldOut && (
                <>
                  <path
                    d={pathData}
                    fill={isXmasFlat ? 'rgba(30, 8, 10, 0.65)' : 'rgba(15, 12, 12, 0.52)'}
                    pointerEvents="none"
                  />
                  <g
                    transform={`rotate(${round3(idx * sliceAngle)})`}
                    clipPath={`url(#${idPrefix}_wedgeSafeClipTop)`}
                    pointerEvents="none"
                  >
                    <g transform={`translate(0, -150) rotate(-8) scale(${soldOutScale})`}>
                      <rect
                        x="-32"
                        y="-10"
                        width="64"
                        height="20"
                        rx="4"
                        fill={isXmasFlat ? '#ebe1cf' : '#991b1b'}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                      <text
                        x="0"
                        y="0.5"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill={isXmasFlat ? '#5b1318' : '#ffffff'}
                        fontSize="10.2"
                        fontWeight="900"
                        letterSpacing="1.2"
                      >
                        已完售
                      </text>
                    </g>
                  </g>
                </>
              )}
            </g>
          );
        })}

        {!isXmasFlat && (
          <circle
            cx="0"
            cy="0"
            r={wheelRadius}
            fill={`url(#${idPrefix}_warmSoftGlow)`}
            pointerEvents="none"
          />
        )}
      </g>

      {/* 4. Stationary Interactive Center Spin Button + Integrated 12-O'Clock Pointer */}
      {renderCenterSpinHub(theme)}
    </svg>
  );

  if (viewMode === 'full-preview') {
    return (
      <div
        className="relative mx-auto w-full max-w-[270px] aspect-square rounded-xl p-2 border"
        style={{
          borderColor: theme.panel.borderColor,
          background: theme.stage.pageBg,
        }}
      >
        {renderFestivalSvg()}
      </div>
    );
  }

  return (
    <div className="RS-wheel-well relative w-full flex items-center justify-center select-none py-2 sm:py-3">
      <div
        className={`RS-open-festival-wheel relative mx-auto aspect-square ${
          compactStage
            ? 'w-[min(86vw,430px,50dvh)]'
            : 'w-[min(90vw,460px,54dvh)]'
        }`}
      >
        {renderFestivalSvg()}
      </div>
    </div>
  );
}
