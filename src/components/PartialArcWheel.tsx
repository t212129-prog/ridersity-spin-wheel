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
  isJackpot?: boolean;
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

function describeAnnularSector(
  rOuter: number,
  rInner: number,
  startAngleDeg: number,
  endAngleDeg: number
): string {
  const outerStart = polarToCartesian(0, 0, rOuter, startAngleDeg);
  const outerEnd = polarToCartesian(0, 0, rOuter, endAngleDeg);
  const innerEnd = polarToCartesian(0, 0, rInner, endAngleDeg);
  const innerStart = polarToCartesian(0, 0, rInner, startAngleDeg);
  const largeArcFlag = endAngleDeg - startAngleDeg <= 180 ? '0' : '1';
  return [
    'M',
    outerStart.x,
    outerStart.y,
    'A',
    rOuter,
    rOuter,
    0,
    largeArcFlag,
    1,
    outerEnd.x,
    outerEnd.y,
    'L',
    innerEnd.x,
    innerEnd.y,
    'A',
    rInner,
    rInner,
    0,
    largeArcFlag,
    0,
    innerStart.x,
    innerStart.y,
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
  const [landedWinnerIdx, setLandedWinnerIdx] = useState<number | null>(null);

  const rotationRef = useRef(0);
  const animFrameRef = useRef<number | null>(null);
  const kickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const landedHoldTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const landedClearTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onFinishRef = useRef(onSpinFinish);
  onFinishRef.current = onSpinFinish;

  const count = Math.max(2, prizes.length);
  const sliceAngle = 360 / count;

  useEffect(() => {
    setLandedWinnerIdx(null);
  }, [prizes.length, themeId]);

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
    if (landedHoldTimeoutRef.current) {
      clearTimeout(landedHoldTimeoutRef.current);
    }
    if (landedClearTimeoutRef.current) {
      clearTimeout(landedClearTimeoutRef.current);
    }
    setLandedWinnerIdx(null);

    const startDeg = rotationRef.current;
    const currentMod = ((startDeg % 360) + 360) % 360;

    const jitter = (Math.random() - 0.5) * sliceAngle * 0.5;
    const rawTarget = 360 - ((targetPrizeIndex * sliceAngle) % 360) + jitter;
    const desiredMod = ((rawTarget % 360) + 360) % 360;
    const forwardDelta = (((desiredMod - currentMod) % 360) + 360) % 360;

    const fullTurns = 6 * 360;
    const totalDelta = fullTurns + forwardDelta;
    const finalDeg = startDeg + totalDelta;

    const durationMs = 4550;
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

        // 0.42s Winning-Wedge Spotlight Freeze Choreography before opening WinningModal
        soundEngine.playTick(0.26);
        setPointerKick(-5);
        if (kickTimeoutRef.current) clearTimeout(kickTimeoutRef.current);
        kickTimeoutRef.current = setTimeout(() => {
          setPointerKick(0);
        }, 65);

        setLandedWinnerIdx(targetPrizeIndex);
        landedHoldTimeoutRef.current = setTimeout(() => {
          onFinishRef.current?.();
          landedClearTimeoutRef.current = setTimeout(() => {
            setLandedWinnerIdx(null);
          }, 400);
        }, 420);
      }
    };

    animFrameRef.current = requestAnimationFrame(step);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (kickTimeoutRef.current) clearTimeout(kickTimeoutRef.current);
      if (landedHoldTimeoutRef.current) clearTimeout(landedHoldTimeoutRef.current);
      if (landedClearTimeoutRef.current) clearTimeout(landedClearTimeoutRef.current);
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

            const isJackpotSlice = Boolean(slice.isJackpot) && !isSoldOut;
            const isLandedWinner = landedWinnerIdx === idx;
            const isDimmedOther = landedWinnerIdx !== null && landedWinnerIdx !== idx;
            const insetPadDeg = Math.min(2.2, sliceAngle * 0.055);
            const classicInsetFrame = describeAnnularSector(
              wheelRadius - 6.5,
              97,
              startAngle + insetPadDeg,
              endAngle - insetPadDeg
            );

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
                {isJackpotSlice && (
                  <path
                    d={classicInsetFrame}
                    fill="rgba(255, 209, 102, 0.08)"
                    stroke={`url(#${idPrefix}_goldAnod)`}
                    strokeWidth="1.6"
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
                      fill={isJackpotSlice ? (lightSlice ? '#b45309' : '#ffd88a') : indexTagColor}
                      fontSize={count >= 11 ? '8' : '9.2'}
                      fontWeight="700"
                      fontStyle="italic"
                      letterSpacing="1.6"
                      style={{ fontFamily: 'var(--font-chakra-petch), monospace' }}
                    >
                      {isJackpotSlice
                        ? `JACKPOT · ${String(idx + 1).padStart(2, '0')}`
                        : `NO.${String(idx + 1).padStart(2, '0')}`}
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

                {isDimmedOther && (
                  <path d={pathData} fill="rgba(0, 0, 0, 0.34)" pointerEvents="none" />
                )}
                {isLandedWinner && (
                  <path
                    d={classicInsetFrame}
                    fill="rgba(255, 245, 200, 0.16)"
                    stroke="#fff6cc"
                    strokeWidth="3.4"
                    className="RS-winning-wedge-pulse"
                    pointerEvents="none"
                  />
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
          className={`RS-wheel-stage relative flex justify-center w-[min(120vw,540px)] sm:w-[min(142vw,760px)] shrink-0 ${
            compactStage
              ? 'h-[min(64vw,276px,35dvh)] sm:h-[min(70vw,476px,50dvh)]'
              : 'h-[min(70vw,310px,40dvh)] sm:h-[min(74vw,506px,53dvh)]'
          }`}
        >
          <div className="RS-wheel-disc absolute bottom-[8px] sm:bottom-[10px] w-[min(116vw,516px,86dvh)] sm:w-[min(138vw,736px,104dvh)] aspect-square">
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
  // PARADIGM B: 7 Studio-Grade 3D Sculpted Upright Wheels
  // ===========================================================================
  const arch = theme.wheelArchetype;
  const isXmas = arch === 'xmas-poster';
  const hasPedestal = viewMode !== 'full-preview';

  const topClipData = describeSector(
    0,
    0,
    wheelRadius - 3,
    -90 - clipHalfAngle,
    -90 + clipHalfAngle
  );

  const renderArchitecturalPlinth = (t: ThemeConfig) => {
    if (!hasPedestal) return null;

    if (t.wheelArchetype === 'cyber-arcade') {
      return (
        <g transform="translate(0, 232)">
          <ellipse cx="0" cy="42" rx="195" ry="22" fill="rgba(0,245,212,0.16)" />
          <polygon
            points="-135,-16 135,-16 178,34 -178,34"
            fill={`url(#${idPrefix}_cyberBeamGrad)`}
          />
          <ellipse
            cx="0"
            cy="38"
            rx="168"
            ry="20"
            fill="#070a1e"
            stroke="#00f5d4"
            strokeWidth="2.2"
          />
          <ellipse
            cx="0"
            cy="34"
            rx="148"
            ry="15"
            fill={`url(#${idPrefix}_plinthTopGrad)`}
            stroke="#ff007f"
            strokeWidth="1.5"
          />
          <ellipse
            cx="0"
            cy="34"
            rx="105"
            ry="9"
            fill="none"
            stroke="#67e8f9"
            strokeOpacity="0.65"
            strokeWidth="1.2"
            strokeDasharray="16 8"
          />
        </g>
      );
    }

    if (t.wheelArchetype === 'xmas-poster') {
      return (
        <g transform="translate(0, 230)">
          <ellipse cx="0" cy="58" rx="195" ry="18" fill="rgba(18, 2, 4, 0.58)" />
          <path
            d="M-150,22 L150,22 L162,48 C162,60 -162,60 -162,48 Z"
            fill={`url(#${idPrefix}_xmasInnerLip)`}
          />
          <ellipse
            cx="0"
            cy="22"
            rx="150"
            ry="19"
            fill={`url(#${idPrefix}_xmasIvoryBevel)`}
            stroke="#fffdf7"
            strokeWidth="1.6"
          />
          <ellipse
            cx="0"
            cy="18"
            rx="116"
            ry="12"
            fill="#4a0e13"
            stroke="#c99b49"
            strokeWidth="1.3"
          />
        </g>
      );
    }

    return (
      <g transform="translate(0, 230)">
        <ellipse
          cx="0"
          cy="58"
          rx="200"
          ry="20"
          fill={t.isLightPage ? 'rgba(90, 25, 20, 0.22)' : 'rgba(0, 0, 0, 0.52)'}
        />
        <ellipse
          cx="0"
          cy="54"
          rx="156"
          ry="14"
          fill={t.isLightPage ? 'rgba(90, 25, 20, 0.26)' : 'rgba(0, 0, 0, 0.65)'}
        />

        <path
          d="M-158,22 L158,22 L170,48 C170,62 -170,62 -170,48 Z"
          fill={`url(#${idPrefix}_plinthSideGrad)`}
        />
        <path
          d="M-169,46 C-169,60 169,60 169,46"
          fill="none"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.4"
        />

        <ellipse
          cx="0"
          cy="22"
          rx="158"
          ry="21"
          fill={`url(#${idPrefix}_plinthTopGrad)`}
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="1.8"
        />

        <path
          d="M-124,6 L124,6 L132,20 C132,30 -132,30 -132,20 Z"
          fill={`url(#${idPrefix}_bezelOuterGrad)`}
        />
        <ellipse
          cx="0"
          cy="6"
          rx="124"
          ry="13"
          fill="rgba(0,0,0,0.28)"
          stroke="rgba(255,255,255,0.5)"
          strokeWidth="1.2"
        />
      </g>
    );
  };

  const renderSculpted3DRim = (t: ThemeConfig) => {
    if (t.wheelArchetype === 'xmas-poster') {
      return (
        <g filter={`url(#${idPrefix}_wheelElevation)`}>
          <circle
            cx="0"
            cy="0"
            r="246"
            fill={`url(#${idPrefix}_xmasIvoryBevel)`}
            stroke="#fffbf2"
            strokeWidth="1.8"
          />
          <circle
            cx="0"
            cy="0"
            r="233"
            fill="none"
            stroke="#c99b49"
            strokeOpacity="0.65"
            strokeWidth="1.4"
          />
          <circle
            cx="0"
            cy="0"
            r="219"
            fill={`url(#${idPrefix}_xmasInnerLip)`}
            stroke="#b88938"
            strokeOpacity="0.55"
            strokeWidth="1.2"
          />
          <circle cx="0" cy="0" r="215" fill="#4a0e13" />
        </g>
      );
    }

    const isScalloped =
      t.wheelArchetype === 'midautumn-guochao' ||
      t.wheelArchetype === 'valentine-boutique';

    return (
      <g filter={`url(#${idPrefix}_wheelElevation)`}>
        {isScalloped && (
          <g>
            {Array.from({ length: 24 }).map((_, i) => {
              const p = polarToCartesian(0, 0, 239, i * 15);
              return (
                <circle
                  key={i}
                  cx={p.x}
                  cy={p.y}
                  r="17.5"
                  fill={`url(#${idPrefix}_flangeGrad)`}
                  stroke="rgba(255,255,255,0.75)"
                  strokeWidth="1.4"
                />
              );
            })}
          </g>
        )}

        <circle
          cx="0"
          cy="0"
          r="249"
          fill={`url(#${idPrefix}_bezelOuterGrad)`}
          stroke="rgba(255,255,255,0.65)"
          strokeWidth="1.6"
        />

        {t.wheelArchetype === 'summer-coaster' && (
          <circle
            cx="0"
            cy="0"
            r="233.5"
            fill="none"
            stroke={`url(#${idPrefix}_flangeGrad)`}
            strokeWidth="26"
            strokeDasharray="48.5 48.5"
          />
        )}

        {t.wheelArchetype !== 'summer-coaster' && (
          <>
            <circle
              cx="0"
              cy="0"
              r="241"
              fill={`url(#${idPrefix}_bezelChannelGrad)`}
              stroke="rgba(0,0,0,0.35)"
              strokeWidth="1.6"
            />
            <circle
              cx="0"
              cy="0"
              r="232"
              fill="none"
              stroke="rgba(0,0,0,0.28)"
              strokeWidth="11"
            />
          </>
        )}

        <circle
          cx="0"
          cy="0"
          r="221"
          fill="none"
          stroke={`url(#${idPrefix}_flangeGrad)`}
          strokeWidth="6"
        />
        <circle
          cx="0"
          cy="0"
          r="224"
          fill="none"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="1"
        />
        <circle cx="0" cy="0" r="215" fill="#141210" />

        {Array.from({ length: 20 }).map((_, idx) => {
          const deg = (idx * 360) / 20;
          const isLit = spinning
            ? idx % 3 === shiftPhase
            : idx % 2 === shiftPhase % 2;

          return (
            <g key={idx} transform={`rotate(${deg}) translate(232.5, 0)`}>
              <circle cx="0.6" cy="1.2" r="6.6" fill="rgba(0,0,0,0.38)" />
              <circle
                cx="0"
                cy="0"
                r="6.3"
                fill={`url(#${idPrefix}_flangeGrad)`}
                stroke="rgba(255,255,255,0.65)"
                strokeWidth="0.8"
              />
              <circle
                cx="0"
                cy="0"
                r="4.7"
                fill={
                  isLit
                    ? `url(#${idPrefix}_bulbLitGrad)`
                    : `url(#${idPrefix}_bulbDimGrad)`
                }
                filter={isLit ? `url(#${idPrefix}_bulbGlow)` : undefined}
              />
              <circle
                cx="-1.5"
                cy="-1.5"
                r="1.4"
                fill="#ffffff"
                fillOpacity={isLit ? '0.95' : '0.55'}
              />
            </g>
          );
        })}

        <path
          d="M -185 -162 A 246 246 0 0 1 185 -162"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.38"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>
    );
  };

  const render3DSliceBadge = (
    slice: WheelSliceItem,
    lightSlice: boolean,
    inkColor: string
  ) => {
    const isJackpotBadge = Boolean(slice.isJackpot) && slice.isAvailable !== false;

    if (isXmas) {
      return (
        <g transform={`translate(0, -121) scale(${stampScale})`}>
          <path
            d="M-24,-15 H24 V-5 A5,5 0 0,0 24,5 V15 H-24 V5 A5,5 0 0,0 -24,-5 Z"
            transform="translate(1.2, 2.2)"
            fill="rgba(0,0,0,0.32)"
          />
          <path
            d="M-24,-15 H24 V-5 A5,5 0 0,0 24,5 V15 H-24 V5 A5,5 0 0,0 -24,-5 Z"
            fill={`url(#${idPrefix}_xmasIvoryBevel)`}
            stroke={isJackpotBadge ? '#d6a85a' : '#fffdf7'}
            strokeWidth={isJackpotBadge ? '1.8' : '1'}
          />
          <rect
            x="-19"
            y="-11"
            width="38"
            height="22"
            fill="none"
            stroke={isJackpotBadge ? '#b8862d' : slice.color}
            strokeOpacity="0.82"
            strokeWidth="1.2"
            strokeDasharray="2.5 2"
          />
          <g transform="translate(-10, -10)">
            <PrizeIcon iconKey={slice.iconKey} size={20} color={slice.color} />
          </g>
        </g>
      );
    }

    return (
      <g transform={`translate(0, -123) scale(${stampScale})`}>
        <circle
          cx="1.4"
          cy="2.6"
          r="20.5"
          fill={lightSlice ? 'rgba(80,30,15,0.2)' : 'rgba(0,0,0,0.42)'}
        />
        <circle
          cx="0"
          cy="0"
          r="20.5"
          fill={
            isJackpotBadge
              ? `url(#${idPrefix}_jackpotGoldTrim)`
              : lightSlice
                ? `url(#${idPrefix}_flangeGrad)`
                : 'rgba(255,255,255,0.28)'
          }
          stroke={isJackpotBadge ? '#fffbeb' : 'rgba(255,255,255,0.75)'}
          strokeWidth={isJackpotBadge ? '1.6' : '1.2'}
        />
        <circle
          cx="0"
          cy="0"
          r="17.2"
          fill={
            arch === 'lunar-carnival'
              ? slice.iconKey === 'cash' || slice.iconKey === 'coupon' || slice.iconKey === 'trophy'
                ? '#f59e0b'
                : '#d92d20'
              : lightSlice
                ? '#ffffff'
                : 'rgba(12, 12, 20, 0.58)'
          }
        />
        <path
          d="M -12 -9 A 15 15 0 0 1 12 -9"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.55"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <g transform="translate(-10.5, -10.5)">
          <PrizeIcon
            iconKey={slice.iconKey}
            size={21}
            color={
              arch === 'lunar-carnival'
                ? '#fffdf5'
                : lightSlice
                  ? inkColor
                  : '#ffffff'
            }
          />
        </g>
      </g>
    );
  };

  const renderElevated3DCenterHub = (t: ThemeConfig) => {
    const kickDeg = round3(pointerKick * 0.42);
    const interactive = Boolean(onRequestSpin) && canSpin && viewMode !== 'full-preview';

    const handleHubClick = () => {
      if (interactive) {
        onRequestSpin?.();
      }
    };

    if (t.wheelArchetype === 'xmas-poster') {
      return (
        <g
          onClick={handleHubClick}
          className={interactive ? 'cursor-pointer group' : undefined}
          role={interactive ? 'button' : undefined}
          aria-label={interactive ? '點我拿禮物' : undefined}
          filter={`url(#${idPrefix}_hubElevation)`}
        >
          <g transform={`rotate(${kickDeg})`}>
            <polygon points="-19,-52 0,-98 0,-52" fill="#fffaf0" />
            <polygon points="0,-98 19,-52 0,-52" fill="#dfd2bc" />
            <line x1="0" y1="-95" x2="0" y2="-56" stroke="#ffffff" strokeWidth="1.4" />
          </g>
          <circle
            cx="0"
            cy="0"
            r="65"
            fill={`url(#${idPrefix}_xmasIvoryBevel)`}
            stroke="#fffdf8"
            strokeWidth="2"
          />
          <circle
            cx="0"
            cy="0"
            r="56"
            fill="none"
            stroke="#c99b49"
            strokeOpacity="0.65"
            strokeWidth="1.4"
          />
          <text
            x="0"
            y="-10"
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#3b1614"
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
            fill="#5b1318"
            fontSize="19"
            fontWeight="900"
            letterSpacing="1.5"
          >
            {spinning ? '請稍候' : wTheme.hubBottomText}
          </text>
        </g>
      );
    }

    const hubInk =
      arch === 'lunar-carnival'
        ? '#88130c'
        : arch === 'summer-coaster'
          ? '#0c3559'
          : arch === 'midautumn-guochao'
            ? '#102347'
            : arch === 'halloween-carnival'
              ? '#1e0638'
              : '#ffffff';

    return (
      <g
        onClick={handleHubClick}
        className={interactive ? 'cursor-pointer' : undefined}
        role={interactive ? 'button' : undefined}
        aria-label={interactive ? wTheme.hubBottomText : undefined}
        filter={`url(#${idPrefix}_hubElevation)`}
      >
        <circle
          cx="0"
          cy="0"
          r="76"
          fill={`url(#${idPrefix}_bezelOuterGrad)`}
          stroke="rgba(255,255,255,0.7)"
          strokeWidth="2"
        />
        <circle
          cx="0"
          cy="0"
          r="67"
          fill="rgba(0,0,0,0.38)"
          stroke={`url(#${idPrefix}_flangeGrad)`}
          strokeWidth="2.2"
        />

        <g transform={`rotate(${kickDeg})`}>
          <polygon points="-15,-62 0,-108 0,-62" fill={wTheme.caliperLeft} />
          <polygon points="0,-108 15,-62 0,-62" fill={wTheme.caliperRight} />
          <polygon
            points="-15,-62 0,-108 15,-62"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.85"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <line x1="0" y1="-103" x2="0" y2="-66" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="1.5" />
        </g>

        <circle
          cx="0"
          cy="0"
          r="58"
          fill={`url(#${idPrefix}_hubCapGrad)`}
          stroke="rgba(255,255,255,0.85)"
          strokeWidth="2.2"
        />
        <ellipse cx="0" cy="-25" rx="34" ry="14" fill={`url(#${idPrefix}_domeGloss)`} />

        <text
          x="0"
          y="-6"
          textAnchor="middle"
          dominantBaseline="middle"
          fill={hubInk}
          fontSize={wTheme.hubTopText.length <= 3 ? '28' : '22'}
          fontWeight="900"
          letterSpacing="1.2"
        >
          {spinning ? '...' : wTheme.hubTopText}
        </text>
        <text
          x="0"
          y="20"
          textAnchor="middle"
          dominantBaseline="middle"
          fill={hubInk}
          fillOpacity="0.88"
          fontSize="11.5"
          fontWeight="900"
          letterSpacing="0.8"
        >
          {spinning ? '好運開獎中' : wTheme.hubBottomText}
        </text>
      </g>
    );
  };

  const renderFestivalSvg = () => (
    <svg
      viewBox={hasPedestal ? '-270 -264 540 562' : '-262 -262 524 524'}
      className="w-full h-full select-none"
      aria-label={`RiderSity ${theme.name} 幸運轉盤`}
    >
      <defs>
        <clipPath id={`${idPrefix}_wedgeSafeClipTop`}>
          <path d={topClipData} />
        </clipPath>

        <linearGradient id={`${idPrefix}_bezelOuterGrad`} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor={wTheme.bezelOuterStops[0]} />
          <stop offset="25%" stopColor={wTheme.bezelOuterStops[1]} />
          <stop offset="55%" stopColor={wTheme.bezelOuterStops[2]} />
          <stop offset="82%" stopColor={wTheme.bezelOuterStops[3]} />
          <stop offset="100%" stopColor={wTheme.bezelOuterStops[4]} />
        </linearGradient>

        <linearGradient id={`${idPrefix}_bezelChannelGrad`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={wTheme.bezelDishStops[2]} />
          <stop offset="50%" stopColor={wTheme.bezelDishStops[1]} />
          <stop offset="100%" stopColor={wTheme.bezelDishStops[0]} />
        </linearGradient>

        <linearGradient id={`${idPrefix}_flangeGrad`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={wTheme.flangeStops[0]} />
          <stop offset="48%" stopColor={wTheme.flangeStops[1]} />
          <stop offset="100%" stopColor={wTheme.flangeStops[2]} />
        </linearGradient>

        <radialGradient id={`${idPrefix}_hubCapGrad`} cx="36%" cy="28%" r="72%">
          <stop offset="0%" stopColor={wTheme.bobbinStops[0]} />
          <stop offset="42%" stopColor={wTheme.bobbinStops[1]} />
          <stop offset="86%" stopColor={wTheme.bobbinStops[2]} />
          <stop offset="100%" stopColor={wTheme.bobbinStops[3]} />
        </radialGradient>

        <linearGradient id={`${idPrefix}_xmasIvoryBevel`} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#fffdf7" />
          <stop offset="45%" stopColor="#ebe1cf" />
          <stop offset="100%" stopColor="#cbbca4" />
        </linearGradient>

        <linearGradient id={`${idPrefix}_xmasInnerLip`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d8cab3" />
          <stop offset="50%" stopColor="#fffaf0" />
          <stop offset="100%" stopColor="#bfb097" />
        </linearGradient>

        <linearGradient id={`${idPrefix}_plinthTopGrad`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={wTheme.flangeStops[0]} />
          <stop offset="50%" stopColor={wTheme.flangeStops[1]} />
          <stop offset="100%" stopColor={wTheme.flangeStops[2]} />
        </linearGradient>

        <linearGradient id={`${idPrefix}_plinthSideGrad`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={wTheme.bezelOuterStops[2]} />
          <stop offset="28%" stopColor={wTheme.bezelOuterStops[0]} />
          <stop offset="55%" stopColor={wTheme.bezelOuterStops[1]} />
          <stop offset="85%" stopColor={wTheme.bezelOuterStops[2]} />
          <stop offset="100%" stopColor={wTheme.bezelOuterStops[3]} />
        </linearGradient>

        <linearGradient id={`${idPrefix}_cyberBeamGrad`} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#00f5d4" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ff007f" stopOpacity="0" />
        </linearGradient>

        <radialGradient id={`${idPrefix}_bulbLitGrad`} cx="35%" cy="35%" r="68%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor={wTheme.shiftLeds[0]} />
          <stop offset="100%" stopColor={wTheme.flangeStops[1]} />
        </radialGradient>

        <radialGradient id={`${idPrefix}_bulbDimGrad`} cx="35%" cy="35%" r="68%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
          <stop offset="60%" stopColor={wTheme.shiftLeds[1]} stopOpacity="0.7" />
          <stop offset="100%" stopColor={wTheme.flangeStops[2]} stopOpacity="0.9" />
        </radialGradient>

        <linearGradient id={`${idPrefix}_domeGloss`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>

        <linearGradient id={`${idPrefix}_studioSatinSheen`} x1="25%" y1="0%" x2="75%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.24" />
          <stop offset="38%" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="68%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.16" />
        </linearGradient>

        <radialGradient id={`${idPrefix}_innerRimShadow`} cx="50%" cy="48.5%" r="51.5%">
          <stop offset="86%" stopColor="#000000" stopOpacity="0" />
          <stop offset="96%" stopColor="#000000" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.38" />
        </radialGradient>

        {/* Radial Silk / Enamel Surface Gradients for Pie Wedges */}
        <radialGradient id={`${idPrefix}_wedgeSilkLight`} cx="50%" cy="50%" r="50%">
          <stop offset="28%" stopColor="#000000" stopOpacity="0.06" />
          <stop offset="68%" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="93%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.07" />
        </radialGradient>

        <radialGradient id={`${idPrefix}_wedgeSilkDark`} cx="50%" cy="50%" r="50%">
          <stop offset="28%" stopColor="#000000" stopOpacity="0.22" />
          <stop offset="70%" stopColor="#ffffff" stopOpacity="0.03" />
          <stop offset="93%" stopColor="#ffffff" stopOpacity="0.17" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.14" />
        </radialGradient>

        {/* 24K Gold Foil Trim & Aura for Grand Jackpot Wedges */}
        <linearGradient id={`${idPrefix}_jackpotGoldTrim`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff9db" />
          <stop offset="35%" stopColor="#facc15" />
          <stop offset="70%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#fef08a" />
        </linearGradient>

        <radialGradient id={`${idPrefix}_jackpotFoilGlow`} cx="50%" cy="50%" r="50%">
          <stop offset="38%" stopColor="#fbbf24" stopOpacity="0.03" />
          <stop offset="82%" stopColor="#fde047" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.34" />
        </radialGradient>

        {/* 0.42s Winning-Wedge Landing Spotlight */}
        <radialGradient id={`${idPrefix}_winnerSpotlight`} cx="50%" cy="50%" r="50%">
          <stop offset="25%" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="85%" stopColor="#fffbeb" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#fde047" stopOpacity="0.48" />
        </radialGradient>

        <filter id={`${idPrefix}_wheelElevation`} x="-22%" y="-20%" width="144%" height="148%">
          <feDropShadow
            dx="0"
            dy="16"
            stdDeviation="16"
            floodColor={theme.isLightPage ? '#5c1912' : '#000000'}
            floodOpacity={theme.isLightPage ? '0.28' : '0.62'}
          />
        </filter>

        <filter id={`${idPrefix}_hubElevation`} x="-35%" y="-35%" width="170%" height="175%">
          <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#000000" floodOpacity="0.42" />
        </filter>

        <filter id={`${idPrefix}_bulbGlow`} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="2.4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {renderArchitecturalPlinth(theme)}
      {renderSculpted3DRim(theme)}

      <g transform={`rotate(${round3(rotationDeg)})`}>
        {prizes.map((slice, idx) => {
          const centerAngle = -90 + idx * sliceAngle;
          const startAngle = centerAngle - sliceAngle / 2;
          const endAngle = centerAngle + sliceAngle / 2;
          const pathData = describeSector(0, 0, wheelRadius, startAngle, endAngle);
          const bevelEdge = polarToCartesian(0, 0, wheelRadius, startAngle + 0.5);
          const lightSlice = isLightHex(slice.color);
          const isSoldOut = slice.isAvailable === false;
          const soldOutScale = count >= 11 ? 0.72 : count >= 9 ? 0.84 : 1;

          const inkColor = lightSlice
            ? slice.textColor && !isLightHex(slice.textColor)
              ? slice.textColor
              : '#3b1512'
            : slice.textColor || '#ffffff';

          const dividerColor = isXmas
            ? '#ebe1cf'
            : arch === 'lunar-carnival'
              ? '#d92d20'
              : arch === 'valentine-boutique'
                ? '#ffffff'
                : arch === 'summer-coaster'
                  ? '#ffffff'
                  : arch === 'midautumn-guochao'
                    ? '#e59e1c'
                    : arch === 'cyber-arcade'
                      ? '#00f5d4'
                      : '#2e1065';

          const isJackpotSlice = Boolean(slice.isJackpot) && !isSoldOut;
          const isLandedWinner = landedWinnerIdx === idx;
          const isDimmedOther = landedWinnerIdx !== null && landedWinnerIdx !== idx;
          const insetPadDeg = Math.min(2.3, sliceAngle * 0.06);
          const insetFramePath = describeAnnularSector(
            wheelRadius - 6.5,
            82,
            startAngle + insetPadDeg,
            endAngle - insetPadDeg
          );
          const useEditorialSerifSlice =
            isXmas ||
            arch === 'midautumn-guochao' ||
            arch === 'valentine-boutique';

          const {
            lines,
            fontSize: sliceFontSize,
            lineMaxChords,
            lineEstWidths,
          } = layoutWedgeLabel(
            slice.label,
            count,
            isJackpotSlice ? 168 : 173,
            isJackpotSlice ? 177 : 181,
            isJackpotSlice ? 157 : 161
          );
          const isTwoLine = lines.length === 2;

          const renderUprightLine = (
            lineStr: string,
            lineIdx: number,
            yPos: number,
            isShadow: boolean
          ) => {
            const maxChord = lineMaxChords[lineIdx] ?? 95;
            const estW = lineEstWidths[lineIdx] ?? 0;
            const needsClamp = estW > maxChord * 0.88 || /[WM]{3,}/.test(lineStr);

            return (
              <text
                x={isShadow ? '0.6' : '0'}
                y={isShadow ? yPos + 1.3 : yPos}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={
                  isShadow
                    ? lightSlice
                      ? 'rgba(0,0,0,0.08)'
                      : 'rgba(0,0,0,0.38)'
                    : inkColor
                }
                fontSize={sliceFontSize}
                fontWeight="900"
                letterSpacing={useEditorialSerifSlice ? '0.7' : '0.4'}
                style={
                  useEditorialSerifSlice
                    ? { fontFamily: 'var(--font-serif-tc), var(--font-noto-sans-tc), serif' }
                    : undefined
                }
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
                strokeWidth="2.2"
              />

              {/* Silk / Enamel Radial Depth Shading */}
              <path
                d={pathData}
                fill={
                  lightSlice
                    ? `url(#${idPrefix}_wedgeSilkLight)`
                    : `url(#${idPrefix}_wedgeSilkDark)`
                }
                pointerEvents="none"
              />

              {/* Die-Cut Inset Embossed Border (24K Gold Foil on Jackpot Slices!) */}
              <path
                d={insetFramePath}
                fill={isJackpotSlice ? `url(#${idPrefix}_jackpotFoilGlow)` : 'none'}
                stroke={
                  isJackpotSlice
                    ? `url(#${idPrefix}_jackpotGoldTrim)`
                    : lightSlice
                      ? 'rgba(140, 80, 30, 0.18)'
                      : 'rgba(255, 255, 255, 0.2)'
                }
                strokeWidth={isJackpotSlice ? '2' : '0.95'}
                pointerEvents="none"
              />

              <line
                x1="0"
                y1="0"
                x2={bevelEdge.x}
                y2={bevelEdge.y}
                stroke="#ffffff"
                strokeOpacity={lightSlice ? '0.65' : '0.22'}
                strokeWidth="1.1"
                pointerEvents="none"
              />

              <g
                transform={`rotate(${round3(idx * sliceAngle)})`}
                clipPath={`url(#${idPrefix}_wedgeSafeClipTop)`}
              >
                {/* Exclusive Miniature Grand Jackpot Crown & Star Crest */}
                {isJackpotSlice && count <= 12 && (
                  <g transform="translate(0, -196)" pointerEvents="none">
                    <polygon
                      points="-8,3 -6,-3.5 -2.5,-0.5 0,-5 2.5,-0.5 6,-3.5 8,3"
                      fill={lightSlice ? '#d97706' : '#fde047'}
                      stroke={lightSlice ? '#fffbeb' : 'rgba(120,53,15,0.6)'}
                      strokeWidth="0.7"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx="0"
                      cy="-6.4"
                      r="1.1"
                      fill={lightSlice ? '#b45309' : '#fffbeb'}
                    />
                  </g>
                )}

                {isTwoLine ? (
                  <>
                    {renderUprightLine(lines[0], 0, isJackpotSlice ? -177 : -181, true)}
                    {renderUprightLine(lines[0], 0, isJackpotSlice ? -177 : -181, false)}
                    {renderUprightLine(lines[1], 1, isJackpotSlice ? -157 : -161, true)}
                    {renderUprightLine(lines[1], 1, isJackpotSlice ? -157 : -161, false)}
                  </>
                ) : (
                  <>
                    {renderUprightLine(lines[0], 0, isJackpotSlice ? -168 : -172, true)}
                    {renderUprightLine(lines[0], 0, isJackpotSlice ? -168 : -172, false)}
                  </>
                )}

                {render3DSliceBadge(slice, lightSlice, inkColor)}
              </g>

              {isSoldOut && (
                <>
                  <path
                    d={pathData}
                    fill={isXmas ? 'rgba(30, 8, 10, 0.65)' : 'rgba(15, 12, 12, 0.55)'}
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
                        fill={isXmas ? '#ebe1cf' : '#991b1b'}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                      <text
                        x="0"
                        y="0.5"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill={isXmas ? '#5b1318' : '#ffffff'}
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

              {/* 0.42s Winning-Wedge Spotlight & Rim Flash on Landing */}
              {isDimmedOther && (
                <path d={pathData} fill="rgba(0, 0, 0, 0.26)" pointerEvents="none" />
              )}
              {isLandedWinner && (
                <path
                  d={insetFramePath}
                  fill={`url(#${idPrefix}_winnerSpotlight)`}
                  stroke="#fffdf0"
                  strokeWidth="3.8"
                  className="RS-winning-wedge-pulse"
                  pointerEvents="none"
                />
              )}
            </g>
          );
        })}

        {!isXmas &&
          prizes.map((slice, idx) => {
            const startAngle = -90 + idx * sliceAngle - sliceAngle / 2;
            const pegPos = polarToCartesian(0, 0, wheelRadius - 7.5, startAngle);
            return (
              <g key={`peg_${slice.id || idx}`}>
                <circle cx={round3(pegPos.x + 0.8)} cy={round3(pegPos.y + 1.4)} r="4.2" fill="rgba(0,0,0,0.35)" />
                <circle
                  cx={pegPos.x}
                  cy={pegPos.y}
                  r="3.8"
                  fill={`url(#${idPrefix}_flangeGrad)`}
                  stroke="#ffffff"
                  strokeOpacity="0.8"
                  strokeWidth="0.9"
                />
              </g>
            );
          })}
      </g>

      <g pointerEvents="none">
        <circle cx="0" cy="0" r={wheelRadius} fill={`url(#${idPrefix}_studioSatinSheen)`} />
        <circle cx="0" cy="0" r={wheelRadius} fill={`url(#${idPrefix}_innerRimShadow)`} />
        <path
          d="M -165 -125 A 208 208 0 0 1 165 -125"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.22"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>

      {renderElevated3DCenterHub(theme)}
    </svg>
  );

  if (viewMode === 'full-preview') {
    return (
      <div
        className="relative mx-auto w-full max-w-[270px] aspect-square rounded-xl p-2 border shadow-lg"
        style={{
          borderColor: theme.panel.borderColor,
          background: theme.stage.pageBg,
        }}
      >
        {renderFestivalSvg()}
      </div>
    );
  }

  const activeAuraGlow =
    wTheme.wellGlowPrimary && wTheme.wellGlowPrimary !== 'transparent'
      ? wTheme.wellGlowPrimary
      : theme.isFlatPoster
        ? 'rgba(214, 168, 90, 0.24)'
        : theme.accent.glow;
  const activeFloorBeam =
    wTheme.bottomBeam && wTheme.bottomBeam !== 'transparent'
      ? wTheme.bottomBeam
      : theme.isFlatPoster
        ? 'rgba(214, 168, 90, 0.28)'
        : theme.accent.glow;

  return (
    <div className="RS-wheel-well relative w-full flex items-center justify-center select-none pt-1.5 pb-1 sm:py-3 px-2">
      <div
        className={`RS-open-festival-wheel relative mx-auto ${
          hasPedestal ? 'aspect-[540/562]' : 'aspect-square'
        } ${
          compactStage
            ? 'w-[min(76vw,328px,39dvh)] sm:w-[min(86vw,436px,51dvh)]'
            : 'w-[min(82vw,356px,43dvh)] sm:w-[min(90vw,468px,55dvh)]'
        }`}
      >
        {/* Volumetric 3D Stage Backlight Aura */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-6 sm:-inset-10 rounded-full blur-2xl sm:blur-3xl transition-all duration-500 ${
            spinning || landedWinnerIdx !== null
              ? 'opacity-95 scale-105'
              : 'RS-stage-aura'
          }`}
          style={{
            background: `radial-gradient(circle at 50% 46%, ${activeAuraGlow} 0%, ${
              wTheme.wellGlowSecondary && wTheme.wellGlowSecondary !== 'transparent'
                ? wTheme.wellGlowSecondary
                : 'transparent'
            } 48%, transparent 74%)`,
          }}
        />

        {/* 3D Studio Floor Contact Light Spill & Grounding Reflection */}
        {hasPedestal && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 w-[78%] h-10 sm:h-14 rounded-full blur-xl opacity-80"
            style={{
              background: `radial-gradient(ellipse at center, ${activeFloorBeam} 0%, transparent 72%)`,
            }}
          />
        )}

        <div className="relative z-10 w-full h-full">{renderFestivalSvg()}</div>
      </div>
    </div>
  );
}
