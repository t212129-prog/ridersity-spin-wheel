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

interface PrizeIconProps {
  iconKey: PrizeIconKey;
  className?: string;
  size?: number;
  color?: string;
}

export function PrizeIcon({
  iconKey,
  className = '',
  size = 28,
  color = 'currentColor',
}: PrizeIconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
  };

  switch (iconKey) {
    case 'helmet':
      // Full-face motorcycle helmet profile
      return (
        <svg {...common}>
          <path d="M12 3a9 9 0 0 0-9 9c0 3.2 1.4 5.8 3.8 7.3.6.4 1.3.7 2 .7h9.4c1.5 0 2.8-1.2 2.8-2.7V15l-6.5-1.2L13 10h7.8A9 9 0 0 0 12 3Z" />
          <path d="M13 10l1.5 3.8L21 15v-2a9 9 0 0 0-.2-3H13Z" fill={color} fillOpacity="0.22" />
          <path d="M6 16.5h4.5" />
        </svg>
      );

    case 'gloves':
      // Riding protective glove
      return (
        <svg {...common}>
          <path d="M8 11V5.5a1.5 1.5 0 0 1 3 0V10" />
          <path d="M11 10V4.5a1.5 1.5 0 0 1 3 0V10" />
          <path d="M14 10V5.5a1.5 1.5 0 0 1 3 0V11" />
          <path d="M17 10.5V7.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-3.5a5.5 5.5 0 0 1-5.2-3.7L4 13.5a1.5 1.5 0 0 1 2.8-1l1.2 2" />
          <circle cx="12.5" cy="14.5" r="1.8" fill={color} fillOpacity="0.25" />
        </svg>
      );

    case 'jacket':
      // Riding jacket / apparel
      return (
        <svg {...common}>
          <path d="M8.5 3 12 6l3.5-3 4.5 2.5 2 6.5-3.5 1.5-.5-4v11.5H6V9.5l-.5 4L2 12l2-6.5L8.5 3Z" />
          <path d="M12 6v15" />
        </svg>
      );

    case 'intercom':
      // Helmet Bluetooth headset
      return (
        <svg {...common}>
          <path d="M4 13a8 8 0 0 1 16 0" />
          <rect x="2.5" y="12.5" width="4" height="6.5" rx="1.8" fill={color} fillOpacity="0.2" />
          <rect x="17.5" y="12.5" width="4" height="6.5" rx="1.8" fill={color} fillOpacity="0.2" />
          <path d="M19.5 19v1a2 2 0 0 1-2 2H13" />
          <circle cx="12" cy="22" r="1" fill={color} />
        </svg>
      );

    case 'coupon':
      // Perforated discount ticket
      return (
        <svg {...common}>
          <path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2.2a2.2 2.2 0 0 0 0 3.6V16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2.2a2.2 2.2 0 0 0 0-3.6V8Z" />
          <path d="M9.5 6v12" strokeDasharray="2.5 2.5" />
          <path d="M13.5 10.5l3 3" />
          <circle cx="13.5" cy="13.5" r="0.7" fill={color} />
          <circle cx="16.5" cy="10.5" r="0.7" fill={color} />
        </svg>
      );

    case 'cash':
      // Coin / shopping credit
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" fill={color} fillOpacity="0.16" />
          <path d="M14.8 9.2a2.8 2.8 0 0 0-2.8-1.7c-1.7 0-2.8.9-2.8 2.2 0 3 5.8 1.6 5.8 4.6 0 1.4-1.2 2.3-3 2.3-1.5 0-2.6-.7-3-1.8" />
          <path d="M12 5.8v12.4" />
        </svg>
      );

    case 'trophy':
      return (
        <svg {...common}>
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" fill={color} fillOpacity="0.18" />
          <path d="M7 6H4v1a3 3 0 0 0 3 3" />
          <path d="M17 6h3v1a3 3 0 0 1-3 3" />
          <path d="M12 14v4" />
          <path d="M8 21h8" />
          <path d="M9.5 18h5l.8 3H8.7l.8-3Z" />
        </svg>
      );

    case 'star':
      return (
        <svg {...common}>
          <polygon
            points="12 2.5 14.9 8.5 21.5 9.4 16.7 14.1 17.9 20.7 12 17.6 6.1 20.7 7.3 14.1 2.5 9.4 9.1 8.5 12 2.5"
            fill={color}
            fillOpacity="0.24"
          />
        </svg>
      );

    case 'sparkles':
      return (
        <svg {...common}>
          <path
            d="M12 3l2.1 5.4L19.5 10.5l-5.4 2.1L12 18l-2.1-5.4-5.4-2.1 5.4-2.1L12 3Z"
            fill={color}
            fillOpacity="0.2"
          />
          <path d="M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16Z" />
          <path d="M5 3l.7 1.8L7.5 5.5 5.7 6.2 5 8l-.7-1.8L2.5 5.5l1.8-.7L5 3Z" />
        </svg>
      );

    case 'retry':
      return (
        <svg {...common}>
          <path d="M21 12a9 9 0 1 1-2.6-6.4L21 8" />
          <path d="M21 3v5h-5" />
          <circle cx="12" cy="12" r="2.2" fill={color} />
        </svg>
      );

    case 'shield':
      return (
        <svg {...common}>
          <path
            d="M12 2.8 4.5 6v5.6c0 5.1 3.2 8.9 7.5 10.4 4.3-1.5 7.5-5.3 7.5-10.4V6L12 2.8Z"
            fill={color}
            fillOpacity="0.18"
          />
          <path d="M9 12.2l2.1 2.1 4.2-4.4" />
        </svg>
      );

    case 'gift':
    default:
      return (
        <svg {...common}>
          <rect x="3" y="8.5" width="18" height="4" rx="1" fill={color} fillOpacity="0.2" />
          <path d="M5 12.5v7.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7.5" />
          <path d="M12 8.5V21" />
          <path d="M12 8.5H7.8a2.3 2.3 0 1 1 0-4.5c2.6 0 4.2 4.5 4.2 4.5Z" />
          <path d="M12 8.5h4.2a2.3 2.3 0 1 0 0-4.5c-2.6 0-4.2 4.5-4.2 4.5Z" />
        </svg>
      );
  }
}
