'use client';

import React, { useState } from 'react';
import { RIDERSITY_LOGO_URL } from '@/lib/default-data';

interface RidersityLogoProps {
  className?: string;
  height?: number;
}

export function RidersityLogo({ className = '', height = 34 }: RidersityLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <div className={`inline-flex items-center select-none ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={RIDERSITY_LOGO_URL}
          alt="RiderSity 騎域騎士部品"
          style={{ height }}
          className="w-auto object-contain"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  // Slanted 4-bar wing emblem + italic RIDERSITY wordmark vector fallback
  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      <svg
        width={height * 1.15}
        height={height}
        viewBox="0 0 46 40"
        fill="none"
        aria-hidden="true"
      >
        <polygon points="16,6 42,6 38,11 12,11" fill="#eb0000" />
        <polygon points="12,14 36,14 32,19 8,19" fill="#eb0000" />
        <polygon points="8,22 30,22 26,27 4,27" fill="#eb0000" />
        <polygon points="4,30 22,30 18,35 0,35" fill="#eb0000" />
      </svg>
      <span
        className="font-black italic tracking-wider text-white"
        style={{ fontSize: Math.round(height * 0.62) }}
      >
        RIDER<span className="text-[#eb0000]">SITY</span>
      </span>
    </div>
  );
}
