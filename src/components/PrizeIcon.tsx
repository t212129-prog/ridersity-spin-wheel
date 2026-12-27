import React from 'react';
import type { PrizeIconKey } from '@/lib/types';

export const PRIZE_ICON_OPTIONS: Array<{ key: PrizeIconKey; label: string }> = [
  { key: 'helmet', label: '全罩安全帽' },
  { key: 'gloves', label: '防摔手套' },
  { key: 'jacket', label: '防摔衣／服飾' },
  { key: 'intercom', label: '藍芽耳機' },
  { key: 'coupon', label: '折價票券' },
  { key: 'cash', label: '購物金／折抵' },
  { key: 'gift', label: '精選好禮' },
  { key: 'trophy', label: '頭獎獎盃' },
  { key: 'star', label: '幸運星章' },
  { key: 'sparkles', label: '周邊貼紙' },
  { key: 'retry', label: '再轉一次' },
  { key: 'shield', label: '騎士護具' },
];

export const PRIZE_3D_ASSET_MAP: Record<PrizeIconKey, string> = {
  helmet: '/prizes/helmet.webp?v=2',
  gloves: '/prizes/gloves.webp?v=2',
  jacket: '/prizes/jacket.webp?v=2',
  intercom: '/prizes/intercom.webp?v=2',
  coupon: '/prizes/coupon.webp?v=2',
  cash: '/prizes/cash.webp?v=2',
  gift: '/prizes/gift.webp?v=2',
  trophy: '/prizes/trophy.webp?v=2',
  star: '/prizes/star.webp?v=2',
  sparkles: '/prizes/sparkles.webp?v=2',
  retry: '/prizes/retry.webp?v=2',
  shield: '/prizes/shield.webp?v=2',
};

export function getPrize3DAssetUrl(iconKey: PrizeIconKey): string {
  return PRIZE_3D_ASSET_MAP[iconKey] ?? PRIZE_3D_ASSET_MAP.gift;
}

interface PrizeIconProps {
  iconKey: PrizeIconKey;
  className?: string;
  size?: number;
  color?: string;
}

/**
 * Renders the studio-grade 3D prize object asset (`/prizes/<iconKey>.webp`).
 * Wrapped in an inline `<svg><image /></svg>` so it works seamlessly BOTH inside
 * HTML containers (`<span>`, `<button>`, modals) AND nested inside `<PartialArcWheel>`'s
 * rotating `<svg><g>` groups across Safari, iOS WebKit, and Chrome.
 */
export function PrizeIcon({
  iconKey,
  className = '',
  size = 28,
}: PrizeIconProps) {
  const assetHref = getPrize3DAssetUrl(iconKey);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <image
        href={assetHref}
        x="0"
        y="0"
        width="256"
        height="256"
        preserveAspectRatio="xMidYMid meet"
      />
    </svg>
  );
}
