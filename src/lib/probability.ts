import type { DrawHaltReason, PrizeIconKey } from './types';

export interface ProbabilityPrizeInput {
  label?: string;
  iconKey?: PrizeIconKey | string;
  weight: number;
  isUnlimited: boolean;
  remainingQty: number;
  isJackpot?: boolean;
}

export interface ProbabilityBreakdown {
  /** Effective probability in [0, 1] per prize (sums to 1.0 when canDraw === true) */
  probabilities: number[];
  /** Effective percentage in [0, 100] per prize */
  percentages: number[];
  /** Nominal configured percentage in [0, 100] assuming full stock */
  nominalPercentages: number[];
  /** Sum of all configured weights across the wheel */
  totalConfiguredWeight: number;
  /** Whether spinning is currently allowed */
  canDraw: boolean;
  /** Reason spinning is halted when canDraw === false */
  haltReason: DrawHaltReason;
}

export function isRetryPrizeLike(p: {
  label?: string;
  iconKey?: PrizeIconKey | string;
  isJackpot?: boolean;
}): boolean {
  if (p.isJackpot) return false;
  return p.iconKey === 'retry' || Boolean(p.label && p.label.includes('再轉'));
}

function sanitizeWeight(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function isPrizeInStock(p: ProbabilityPrizeInput): boolean {
  if (p.isUnlimited) return true;
  const q = Number(p.remainingQty);
  return Number.isFinite(q) && Math.floor(q) > 0;
}

/**
 * Computes exact prize draw probabilities with strict Jackpot & Retry probability lock:
 * - Available Jackpot prizes (`isJackpot: true`) keep their exact nominal share `w_j / W_total`
 *   and NEVER inflate when normal prizes (or other jackpots) run out of stock.
 * - Available Retry prizes (`再轉一次`) also keep their exact nominal share `w_r / W_total`
 *   when terminal normal prizes exist, preventing indirect multi-spin Markov inflation.
 * - Available Terminal Normal prizes proportionally absorb 100% of freed shares from any
 *   sold-out normal or jackpot prizes, keeping total probability at 100%.
 * - If a wheel had Terminal Normal prizes configured (`configuredNormalWeight > 0`) and ALL
 *   of them reach 0 stock while Jackpots remain, drawing halts (`NORMAL_DEPLETED`) so Jackpots
 *   are never forced out at inflated odds.
 */
export function computePrizeProbabilities(
  prizes: readonly ProbabilityPrizeInput[]
): ProbabilityBreakdown {
  const count = prizes.length;
  const weights = prizes.map((p) => sanitizeWeight(p.weight));
  const totalConfiguredWeight = weights.reduce((acc, w) => acc + w, 0);

  if (count === 0 || totalConfiguredWeight <= 0) {
    return {
      probabilities: new Array(count).fill(0),
      percentages: new Array(count).fill(0),
      nominalPercentages: new Array(count).fill(0),
      totalConfiguredWeight: 0,
      canDraw: false,
      haltReason: 'ALL_DEPLETED',
    };
  }

  const nominalPercentages = weights.map((w) => (w / totalConfiguredWeight) * 100);
  const eligible = prizes.map((p, i) => weights[i] > 0 && isPrizeInStock(p));

  let configuredNormalWeight = 0;
  let availJackpotWeight = 0;
  let availRetryWeight = 0;
  let availNormalWeight = 0;

  const roles: Array<'jackpot' | 'retry' | 'normal'> = prizes.map((p, i) => {
    const w = weights[i];
    if (p.isJackpot) {
      if (eligible[i]) availJackpotWeight += w;
      return 'jackpot';
    }
    if (isRetryPrizeLike(p)) {
      if (eligible[i]) availRetryWeight += w;
      return 'retry';
    }
    configuredNormalWeight += w;
    if (eligible[i]) availNormalWeight += w;
    return 'normal';
  });

  const totalAvailWeight = availJackpotWeight + availRetryWeight + availNormalWeight;
  if (totalAvailWeight <= 0) {
    return {
      probabilities: new Array(count).fill(0),
      percentages: new Array(count).fill(0),
      nominalPercentages,
      totalConfiguredWeight,
      canDraw: false,
      haltReason: 'ALL_DEPLETED',
    };
  }

  // Case 1: Standard operation — at least one terminal normal prize is available
  if (availNormalWeight > 0) {
    const lockedShare = (availJackpotWeight + availRetryWeight) / totalConfiguredWeight;
    const normalPoolShare = Math.max(0, 1 - lockedShare);

    const probabilities = prizes.map((_, i) => {
      if (!eligible[i]) return 0;
      const role = roles[i];
      if (role === 'jackpot' || role === 'retry') {
        return weights[i] / totalConfiguredWeight;
      }
      return normalPoolShare * (weights[i] / availNormalWeight);
    });

    return {
      probabilities,
      percentages: probabilities.map((p) => p * 100),
      nominalPercentages,
      totalConfiguredWeight,
      canDraw: true,
      haltReason: 'NONE',
    };
  }

  // Case 2: No terminal normal prizes available (availNormalWeight === 0)
  // 2a: Only Retry slices remain -> halt to avoid infinite re-spin trap with zero real prizes
  if (availJackpotWeight <= 0) {
    return {
      probabilities: new Array(count).fill(0),
      percentages: new Array(count).fill(0),
      nominalPercentages,
      totalConfiguredWeight,
      canDraw: false,
      haltReason: 'ALL_DEPLETED',
    };
  }

  // 2b: Campaign originally had normal prizes configured, and they all sold out -> halt to protect Jackpot odds
  if (configuredNormalWeight > 0) {
    return {
      probabilities: new Array(count).fill(0),
      percentages: new Array(count).fill(0),
      nominalPercentages,
      totalConfiguredWeight,
      canDraw: false,
      haltReason: 'NORMAL_DEPLETED',
    };
  }

  // 2c: Intentional all-Jackpot VIP wheel (admin configured zero normal prizes from the start)
  const retryLockedShare = availRetryWeight / totalConfiguredWeight;
  const jackpotPoolShare = Math.max(0, 1 - retryLockedShare);
  const probabilities = prizes.map((_, i) => {
    if (!eligible[i]) return 0;
    if (roles[i] === 'retry') {
      return weights[i] / totalConfiguredWeight;
    }
    return jackpotPoolShare * (weights[i] / availJackpotWeight);
  });

  return {
    probabilities,
    percentages: probabilities.map((p) => p * 100),
    nominalPercentages,
    totalConfiguredWeight,
    canDraw: true,
    haltReason: 'NONE',
  };
}

function secureRandom01(): number {
  const buf = new Uint32Array(2);
  globalThis.crypto.getRandomValues(buf);
  // 53-bit uniform float in [0, 1)
  const high = buf[0] >>> 5;
  const low = buf[1] >>> 6;
  return (high * 67108864 + low) / 9007199254740992;
}

export function drawPrizeWithJackpotLock<T extends ProbabilityPrizeInput>(
  prizes: readonly T[],
  customRand01?: number
): T {
  const breakdown = computePrizeProbabilities(prizes);
  if (!breakdown.canDraw) {
    if (breakdown.haltReason === 'NORMAL_DEPLETED') {
      throw new Error(
        '一般獎項已全數抽完，為保護頭獎機率固定不膨脹，請通知門市人員補充一般獎項庫存'
      );
    }
    throw new Error('目前所有獎項皆已抽完或機率權重為 0，請通知門市人員補充庫存');
  }

  const r =
    typeof customRand01 === 'number'
      ? Math.min(0.999999999999, Math.max(0, customRand01))
      : secureRandom01();

  let cursor = r;
  let lastEligible: T | null = null;

  for (let i = 0; i < prizes.length; i++) {
    const prob = breakdown.probabilities[i];
    if (prob <= 0) continue;
    lastEligible = prizes[i];
    cursor -= prob;
    if (cursor < 0) {
      return prizes[i];
    }
  }

  if (!lastEligible) {
    throw new Error('目前所有獎項皆已抽完或機率權重為 0，請通知門市人員補充庫存');
  }
  return lastEligible;
}
