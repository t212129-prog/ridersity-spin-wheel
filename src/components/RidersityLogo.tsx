'use client';

import React, { useState } from 'react';
import { RIDERSITY_LOGO_URL } from '@/lib/default-data';

interface RidersityLogoProps {
  className?: string;
  height?: number;
}

export function RidersityLogo({ className = '', height = 30 }: RidersityLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <div className={`inline-flex items-center shrink-0 select-none ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={RIDERSITY_LOGO_URL}
          alt="RiderSity 騎域騎士部品"
          style={{ height }}
          className="w-auto max-w-none shrink-0 object-contain block"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 shrink-0 select-none ${className}`}>
      <svg
        width={Math.round(height * 1.15)}
        height={height}
        viewBox="0 0 46 40"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <polygon points="16,6 42,6 38,11 12,11" fill="#e60012" />
        <polygon points="12,14 36,14 32,19 8,19" fill="#e60012" />
        <polygon points="8,22 30,22 26,27 4,27" fill="#e60012" />
        <polygon points="4,30 22,30 18,35 0,35" fill="#e60012" />
      </svg>
      <span
        className="font-black italic tracking-wider text-white whitespace-nowrap"
        style={{ fontSize: Math.round(height * 0.62) }}
      >
        RIDER<span className="text-[#e60012]">SITY</span>
      </span>
    </div>
  );
}
