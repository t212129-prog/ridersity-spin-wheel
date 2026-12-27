import { isRetryPrizeLike } from '@/lib/probability';
import type { PrizeInput } from '@/lib/types';

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function isNormalPrize(p: Pick<PrizeInput, 'label' | 'iconKey' | 'isJackpot'>): boolean {
  return (
    !p.isJackpot &&
    !isRetryPrizeLike({
      label: p.label,
      iconKey: p.iconKey,
      isJackpot: false,
    })
  );
}

/**
 * Resolves the fallback prize index:
 * 1. First normal prize explicitly flagged `isFallback: true`.
 * 2. Otherwise the highest-weight normal prize.
 * 3. Returns -1 when no normal prize exists (never picks a jackpot or retry slice).
 */
export function resolveFallbackIndex(prizes: readonly PrizeInput[]): number {
  const flaggedIdx = prizes.findIndex((p) => Boolean(p.isFallback) && isNormalPrize(p));
  if (flaggedIdx !== -1) return flaggedIdx;

  let bestIdx = -1;
  let bestWeight = -1;
  for (let i = 0; i < prizes.length; i++) {
    const p = prizes[i];
    if (!isNormalPrize(p)) continue;
    const w = Math.max(0, Number(p.weight) || 0);
    if (w > bestWeight) {
      bestWeight = w;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function toPercentDraft(prizes: readonly PrizeInput[]): {
  prizes: PrizeInput[];
  converted: boolean;
} {
  if (prizes.length === 0) return { prizes: [], converted: false };

  const total = prizes.reduce((acc, p) => acc + Math.max(0, Number(p.weight) || 0), 0);
  const converted = Math.abs(total - 100) > 0.01;
  const fb = resolveFallbackIndex(prizes);

  if (total <= 0) {
    return {
      prizes: prizes.map((p, i) => ({
        ...p,
        weight: i === fb ? 100 : 0,
        isFallback: i === fb,
      })),
      converted,
    };
  }

  let othersSum = 0;
  const scaled = prizes.map((p, i) => {
    if (i === fb) return 0;
    const w = Math.max(0, Number(p.weight) || 0);
    if (w <= 0) return 0;
    const exact = (w / total) * 100;
    let pct = round2(exact);
    if (pct === 0) pct = 0.01;
    othersSum += pct;
    return pct;
  });

  if (fb !== -1) {
    scaled[fb] = Math.max(0, round2(100 - othersSum));
  }

  return {
    prizes: prizes.map((p, i) => ({
      ...p,
      weight: scaled[i],
      isFallback: i === fb,
    })),
    converted,
  };
}

export interface PercentStats {
  fallbackIndex: number;
  othersSum: number;
  fallbackPct: number;
  over: boolean;
  mismatch: boolean;
}

export function computePercentStats(prizes: readonly PrizeInput[]): PercentStats {
  const fb = prizes.findIndex((p) => Boolean(p.isFallback) && isNormalPrize(p));
  if (fb !== -1) {
    let othersRaw = 0;
    for (let i = 0; i < prizes.length; i++) {
      if (i === fb) continue;
      othersRaw += Math.max(0, Number(prizes[i].weight) || 0);
    }
    const othersSum = round2(othersRaw);
    const fallbackPct = Math.max(0, round2(100 - othersSum));
    return {
      fallbackIndex: fb,
      othersSum,
      fallbackPct,
      over: othersSum > 100.001,
      mismatch: false,
    };
  }

  const sumRaw = prizes.reduce((acc, p) => acc + Math.max(0, Number(p.weight) || 0), 0);
  const sum = round2(sumRaw);
  return {
    fallbackIndex: -1,
    othersSum: sum,
    fallbackPct: 0,
    over: sum > 100.001,
    mismatch: Math.abs(sum - 100) > 0.01,
  };
}

export function applyFallbackForSave(prizes: readonly PrizeInput[]): PrizeInput[] {
  const stats = computePercentStats(prizes);
  if (stats.fallbackIndex === -1) return prizes.map((p) => ({ ...p, isFallback: false }));
  return prizes.map((p, i) => ({
    ...p,
    weight: i === stats.fallbackIndex ? stats.fallbackPct : Math.max(0, Number(p.weight) || 0),
    isFallback: i === stats.fallbackIndex,
  }));
}

export function ensureFallback(prizes: readonly PrizeInput[]): PrizeInput[] {
  const validIdx = prizes.findIndex((p) => Boolean(p.isFallback) && isNormalPrize(p));
  if (validIdx !== -1) {
    return prizes.map((p, i) => ({ ...p, isFallback: i === validIdx }));
  }
  const cleared = prizes.map((p) => ({ ...p, isFallback: false }));
  const nextIdx = resolveFallbackIndex(cleared);
  return cleared.map((p, i) => ({ ...p, isFallback: i === nextIdx }));
}
