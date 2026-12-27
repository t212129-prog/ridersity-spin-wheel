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
  variant?: 'line' | 'emblem';
}

export function PrizeIcon({
  iconKey,
  className = '',
  size = 28,
  color = 'currentColor',
  variant,
}: PrizeIconProps) {
  const isEmblem = variant ? variant === 'emblem' : size >= 18;

  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: isEmblem ? 1.85 : 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
  };

  if (!isEmblem) {
    switch (iconKey) {
      case 'helmet':
        return (
          <svg {...common}>
            <path d="M12 3a9 9 0 0 0-9 9c0 3.2 1.4 5.8 3.8 7.3.6.4 1.3.7 2 .7h9.4c1.5 0 2.8-1.2 2.8-2.7V15l-6.5-1.2L13 10h7.8A9 9 0 0 0 12 3Z" />
            <path d="M13 10l1.5 3.8L21 15v-2a9 9 0 0 0-.2-3H13Z" fill={color} fillOpacity="0.22" />
            <path d="M6 16.5h4.5" />
          </svg>
        );
      case 'gloves':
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
        return (
          <svg {...common}>
            <path d="M8.5 3 12 6l3.5-3 4.5 2.5 2 6.5-3.5 1.5-.5-4v11.5H6V9.5l-.5 4L2 12l2-6.5L8.5 3Z" />
            <path d="M12 6v15" />
          </svg>
        );
      case 'intercom':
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

  // ===========================================================================
  // SCULPTED DUOTONE ENAMEL EMBLEM ART (Used on Wheel Badges & Winning Medallion)
  // ===========================================================================
  switch (iconKey) {
    case 'helmet':
      return (
        <svg {...common}>
          {/* Sculpted aero shell body */}
          <path
            d="M11.8 2.8a9.2 9.2 0 0 0-9.1 9.2c0 3.3 1.5 5.9 3.9 7.4.6.4 1.3.6 2.1.6h9.5c1.5 0 2.8-1.2 2.8-2.7V15l-6.6-1.2L12.8 9.8h8A9.2 9.2 0 0 0 11.8 2.8Z"
            fill={color}
            fillOpacity="0.24"
          />
          {/* Top crown specular sheen */}
          <path
            d="M5.6 8.2A6.8 6.8 0 0 1 14.8 4.8"
            strokeWidth="1.5"
            strokeOpacity="0.85"
          />
          {/* Recessed visor shield with solid duotone depth */}
          <path
            d="M12.8 9.8l1.6 4L21 15v-2.1c0-1.1-.1-2.1-.4-3.1h-7.8Z"
            fill={color}
            fillOpacity="0.52"
          />
          {/* Visor diagonal reflection gleam */}
          <path d="M15.3 11.1l2.2 2.4" strokeWidth="1.4" />
          {/* Chin aero intake vent */}
          <path d="M5.8 16.6h4.6" strokeWidth="2" />
          <circle cx="12.2" cy="12.1" r="0.9" fill={color} stroke="none" />
        </svg>
      );

    case 'gloves':
      return (
        <svg {...common}>
          {/* Gauntlet body fill */}
          <path
            d="M8 11V5.5a1.5 1.5 0 0 1 3 0V10V4.5a1.5 1.5 0 0 1 3 0V10V5.5a1.5 1.5 0 0 1 3 0V10.5V7.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-3.5a5.5 5.5 0 0 1-5.2-3.7L4 13.5a1.5 1.5 0 0 1 2.8-1l1.2 2V11Z"
            fill={color}
            fillOpacity="0.22"
          />
          <path d="M8 11V5.5a1.5 1.5 0 0 1 3 0V10" />
          <path d="M11 10V4.5a1.5 1.5 0 0 1 3 0V10" />
          <path d="M14 10V5.5a1.5 1.5 0 0 1 3 0V11" />
          <path d="M17 10.5V7.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-3.5a5.5 5.5 0 0 1-5.2-3.7L4 13.5a1.5 1.5 0 0 1 2.8-1l1.2 2" />
          {/* Molded carbon-knuckle armor plate */}
          <rect
            x="8.6"
            y="11.6"
            width="8.8"
            height="3.4"
            rx="1.6"
            fill={color}
            fillOpacity="0.48"
            strokeWidth="1.4"
          />
          {/* Wrist cuff strap */}
          <path d="M8.8 18.2h7.6" strokeWidth="1.6" />
        </svg>
      );

    case 'jacket':
      return (
        <svg {...common}>
          {/* Jacket torso & sleeves */}
          <path
            d="M8.5 3 12 6l3.5-3 4.6 2.5 2 6.5-3.6 1.5-.5-4V21H6V9.5l-.5 4L2 12l2-6.5L8.5 3Z"
            fill={color}
            fillOpacity="0.22"
          />
          {/* armored shoulder & chest pads */}
          <path
            d="M6.2 7.2h4.2v4.3H6.2zM13.6 7.2h4.2v4.3h-4.2z"
            fill={color}
            fillOpacity="0.34"
            stroke="none"
          />
          <path d="M12 6v15" strokeWidth="1.8" />
          <path d="M7.8 15.5h2.6M13.6 15.5h2.6" strokeWidth="1.5" />
        </svg>
      );

    case 'intercom':
      return (
        <svg {...common}>
          {/* Headband arch with dual inner cushion */}
          <path d="M4.2 13a7.8 7.8 0 0 1 15.6 0" strokeWidth="2.1" />
          <path d="M6.4 11a5.8 5.8 0 0 1 11.2 0" strokeWidth="1.1" strokeOpacity="0.55" />
          {/* Sculpted Bluetooth ear modules */}
          <rect
            x="2.2"
            y="12"
            width="4.4"
            height="7"
            rx="2"
            fill={color}
            fillOpacity="0.46"
          />
          <rect
            x="17.4"
            y="12"
            width="4.4"
            height="7"
            rx="2"
            fill={color}
            fillOpacity="0.46"
          />
          {/* Boom mic arm & capsule */}
          <path d="M19.6 19v.8a2.2 2.2 0 0 1-2.2 2.2H13" strokeWidth="1.8" />
          <rect
            x="10.2"
            y="20.7"
            width="3.2"
            height="2.2"
            rx="1.1"
            fill={color}
            stroke="none"
          />
        </svg>
      );

    case 'coupon':
      return (
        <svg {...common}>
          {/* Scalloped die-cut boutique voucher body */}
          <path
            d="M2.8 7.8A1.8 1.8 0 0 1 4.6 6h14.8a1.8 1.8 0 0 1 1.8 1.8v2.3a2.1 2.1 0 0 0 0 3.8v2.3a1.8 1.8 0 0 1-1.8 1.8H4.6a1.8 1.8 0 0 1-1.8-1.8v-2.3a2.1 2.1 0 0 0 0-3.8V7.8Z"
            fill={color}
            fillOpacity="0.24"
          />
          {/* Left stub dark accent */}
          <path
            d="M4.6 6h4.6v12H4.6a1.8 1.8 0 0 1-1.8-1.8v-2.3a2.1 2.1 0 0 0 0-3.8V7.8A1.8 1.8 0 0 1 4.6 6Z"
            fill={color}
            fillOpacity="0.25"
            stroke="none"
          />
          <path d="M9.2 6.5v11" strokeDasharray="2.2 2.2" strokeWidth="1.6" />
          {/* Bold discount percentage emblem */}
          <path d="M12.8 14.3l4.2-4.6" strokeWidth="1.9" />
          <circle cx="13" cy="10.1" r="1.15" fill={color} stroke="none" />
          <circle cx="16.8" cy="13.9" r="1.15" fill={color} stroke="none" />
        </svg>
      );

    case 'cash':
      return (
        <svg {...common}>
          {/* Outer minted coin medallion */}
          <circle cx="12" cy="12" r="9.2" fill={color} fillOpacity="0.24" />
          <circle
            cx="12"
            cy="12"
            r="6.8"
            fill={color}
            fillOpacity="0.18"
            strokeWidth="1.2"
            strokeOpacity="0.7"
          />
          {/* Bold currency crest */}
          <path
            d="M14.5 9.4c-.4-.9-1.3-1.4-2.5-1.4-1.5 0-2.5.8-2.5 1.9 0 2.6 5.2 1.4 5.2 4.1 0 1.2-1.1 2-2.7 2-1.3 0-2.3-.6-2.7-1.5"
            strokeWidth="1.9"
          />
          <path d="M12 6.4v11.2" strokeWidth="1.8" />
        </svg>
      );

    case 'trophy':
      return (
        <svg {...common}>
          {/* Championship cup bowl with inner specular half */}
          <path
            d="M6.8 3.8h10.4v5.2a5.2 5.2 0 0 1-10.4 0V3.8Z"
            fill={color}
            fillOpacity="0.32"
          />
          <path
            d="M6.8 3.8H12v10.4A5.2 5.2 0 0 1 6.8 9V3.8Z"
            fill={color}
            fillOpacity="0.24"
            stroke="none"
          />
          {/* Handles */}
          <path d="M6.8 5.6H4v1.2a3.2 3.2 0 0 0 3.2 3.2" />
          <path d="M17.2 5.6H20v1.2a3.2 3.2 0 0 1-3.2 3.2" />
          {/* Stem & tiered plinth */}
          <path d="M12 14.2v3.6" strokeWidth="2.1" />
          <path
            d="M9 17.8h6l1 3.2H8l1-3.2Z"
            fill={color}
            fillOpacity="0.45"
          />
          <path d="M7.2 21h9.6" strokeWidth="2" />
          {/* Center star highlight */}
          <circle cx="12" cy="8.2" r="1.25" fill={color} stroke="none" />
        </svg>
      );

    case 'star':
      return (
        <svg {...common}>
          {/* 3D Faceted Star Crest */}
          <polygon
            points="12 2.3 15 8.4 21.7 9.3 16.8 14 18 20.8 12 17.6 6 20.8 7.2 14 2.3 9.3 9 8.4 12 2.3"
            fill={color}
            fillOpacity="0.28"
          />
          {/* Left lit bevel facet */}
          <polygon
            points="12 2.3 12 17.6 6 20.8 7.2 14 2.3 9.3 9 8.4 12 2.3"
            fill={color}
            fillOpacity="0.26"
            stroke="none"
          />
          <circle cx="12" cy="11.8" r="1.4" fill={color} stroke="none" />
        </svg>
      );

    case 'sparkles':
      return (
        <svg {...common}>
          <path
            d="M11.5 2.8l2.2 5.5 5.5 2.2-5.5 2.2-2.2 5.5-2.2-5.5-5.5-2.2 5.5-2.2 2.2-5.5Z"
            fill={color}
            fillOpacity="0.34"
          />
          <circle cx="11.5" cy="10.5" r="1.4" fill={color} stroke="none" />
          <path
            d="M18.8 15.5l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1 1-2.2Z"
            fill={color}
            fillOpacity="0.5"
          />
          <path
            d="M5.2 2.8l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7.7-1.7Z"
            fill={color}
            fillOpacity="0.5"
          />
        </svg>
      );

    case 'retry':
      return (
        <svg {...common}>
          <circle
            cx="12"
            cy="12"
            r="6.2"
            fill={color}
            fillOpacity="0.18"
            stroke="none"
          />
          <path d="M20.8 12a8.8 8.8 0 1 1-2.5-6.2L20.8 8" strokeWidth="2.1" />
          <path d="M20.8 3.2V8H16" strokeWidth="2.1" />
          <circle cx="12" cy="12" r="2.6" fill={color} stroke="none" />
        </svg>
      );

    case 'shield':
      return (
        <svg {...common}>
          {/* Heraldic armor shield */}
          <path
            d="M12 2.6 4.4 5.8v5.7c0 5.2 3.2 9 7.6 10.5 4.4-1.5 7.6-5.3 7.6-10.5V5.8L12 2.6Z"
            fill={color}
            fillOpacity="0.24"
          />
          {/* Left bevel highlight */}
          <path
            d="M12 2.6 4.4 5.8v5.7c0 5.2 3.2 9 7.6 10.5V2.6Z"
            fill={color}
            fillOpacity="0.2"
            stroke="none"
          />
          <path d="M8.8 12.2l2.2 2.2 4.4-4.5" strokeWidth="2.2" />
        </svg>
      );

    case 'gift':
    default:
      return (
        <svg {...common}>
          {/* Lower gift box body */}
          <path
            d="M4.8 12.2h14.4v7.6a1.2 1.2 0 0 1-1.2 1.2H6a1.2 1.2 0 0 1-1.2-1.2v-7.6Z"
            fill={color}
            fillOpacity="0.22"
          />
          {/* Overhanging boutique lid */}
          <rect
            x="3"
            y="8.4"
            width="18"
            height="3.8"
            rx="1.1"
            fill={color}
            fillOpacity="0.44"
          />
          {/* Vertical satin ribbon band */}
          <rect
            x="10.4"
            y="8.4"
            width="3.2"
            height="12.6"
            fill={color}
            fillOpacity="0.45"
            stroke="none"
          />
          <path d="M12 8.4V21" strokeWidth="1.6" />
          {/* Sculpted double bow */}
          <path
            d="M12 8.4H7.7a2.2 2.2 0 1 1 0-4.4c2.5 0 4.3 4.4 4.3 4.4Z"
            fill={color}
            fillOpacity="0.28"
          />
          <path
            d="M12 8.4h4.3a2.2 2.2 0 1 0 0-4.4c-2.5 0-4.3 4.4-4.3 4.4Z"
            fill={color}
            fillOpacity="0.28"
          />
        </svg>
      );
  }
}
