'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Database,
  FileText,
  Loader2,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { PartialArcWheel } from './PartialArcWheel';
import { RidersityLogo } from './RidersityLogo';
import { WinnerTicker } from './WinnerTicker';
import { WinningModal, type WinningModalData } from './WinningModal';
import { soundEngine } from '@/lib/sound';
import type { PublicCampaignPayload, PublicTickerItem } from '@/lib/types';

interface KioskGameClientProps {
  initialData: PublicCampaignPayload;
  previewSlug?: string;
}

export function KioskGameClient({ initialData, previewSlug }: KioskGameClientProps) {
  const [data, setData] = useState<PublicCampaignPayload>(initialData);
  const [recentWins, setRecentWins] = useState<PublicTickerItem[]>(initialData.recentWins);
  const [muted, setMuted] = useState(false);
  const [showRules, setShowRules] = useState(false);

  const [isRequesting, setIsRequesting] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [targetPrizeIndex, setTargetPrizeIndex] = useState<number | null>(null);
  const [spinTriggerId, setSpinTriggerId] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pendingWinRef = useRef<{
    modalData: WinningModalData;
    tickerItem: PublicTickerItem | null;
  } | null>(null);
  const [activeWinModal, setActiveWinModal] = useState<WinningModalData | null>(null);

  const refreshCampaign = useCallback(async () => {
    try {
      const qs = previewSlug ? `?slug=${encodeURIComponent(previewSlug)}` : '';
      const res = await fetch(`/api/public/campaign${qs}`, { cache: 'no-store' });
      if (!res.ok) return;
      const next = (await res.json()) as PublicCampaignPayload;
      setData(next);
      setRecentWins(next.recentWins);
    } catch {
      // Keep existing state silently on transient network hiccup
    }
  }, [previewSlug]);

  useEffect(() => {
    const id = setInterval(() => {
      if (!isSpinning && !isRequesting && !activeWinModal) {
        refreshCampaign();
      }
    }, 30000);
    return () => clearInterval(id);
  }, [isSpinning, isRequesting, activeWinModal, refreshCampaign]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.muted = next;
  };

  const handleStartSpin = async () => {
    if (!data.campaign || isSpinning || isRequesting) return;
    setErrorMsg(null);
    soundEngine.unlock();
    setIsRequesting(true);

    try {
      const res = await fetch('/api/public/spin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaignId: data.campaign.id }),
      });

      const result = await res.json();
      if (!res.ok || !result.ok) {
        setErrorMsg(result.error || '目前無法啟動抽獎，請洽詢門市人員');
        setIsRequesting(false);
        return;
      }

      const modalData: WinningModalData = {
        prize: result.prize,
        record: {
          id: result.record.id,
          displayTitle: result.record.displayTitle,
          spinTimeFormatted: result.record.spinTimeFormatted,
        },
      };

      const tickerItem: PublicTickerItem | null = result.record.showInTicker
        ? {
            id: result.record.id,
            displayTitle: result.record.displayTitle,
            prizeLabel: result.prize.label,
            prizeDescription: result.prize.description,
            prizeIconKey: result.prize.iconKey,
            prizeColor: result.prize.color,
            timeAgoLabel: result.record.timeAgoLabel,
            createdAt: result.record.createdAt,
          }
        : null;

      pendingWinRef.current = { modalData, tickerItem };
      setTargetPrizeIndex(result.prizeIndex);
      setIsRequesting(false);
      setIsSpinning(true);
      setSpinTriggerId((prev) => prev + 1);
    } catch {
      setErrorMsg('網路連線異常，請確認網路後再試一次');
      setIsRequesting(false);
    }
  };

  const handleWheelStop = () => {
    setIsSpinning(false);
    soundEngine.playWinFanfare();

    const pending = pendingWinRef.current;
    if (pending) {
      setActiveWinModal(pending.modalData);
      if (pending.tickerItem) {
        setRecentWins((prev) => [pending.tickerItem!, ...prev.slice(0, 29)]);
      }
      pendingWinRef.current = null;
    }
  };

  const handleCloseModal = () => {
    setActiveWinModal(null);
    refreshCampaign();
  };

  const campaign = data.campaign;
  const hasStock = campaign?.prizes.some((p) => p.isAvailable) ?? false;
  const canSpin =
    Boolean(campaign) &&
    campaign?.status === 'active' &&
    hasStock &&
    !isSpinning &&
    !isRequesting;

  const featuredPrizeNames =
    campaign?.prizes.filter((p) => p.isAvailable).map((p) => p.label) ?? [];

  return (
    <div className="RS-paddock-bg min-h-dvh flex flex-col justify-between overflow-x-hidden relative">
      {/* Architectural Swiss-Grid Header Bar */}
      <header className="w-full bg-[#0a0a09] border-b border-[#272725] h-14 sm:h-16 flex items-stretch justify-between shrink-0 z-20">
        <div className="flex items-stretch min-w-0">
          <div className="px-4 sm:px-5 flex items-center border-r border-[#272725]">
            <RidersityLogo height={28} />
          </div>

          <div className="hidden md:flex items-center gap-3 px-4 font-tech text-[11px] tracking-widest text-[#7c7a72]">
            <span className="inline-block w-2 h-2 bg-[#e60012]" />
            <span>TAINAN GARAGE // HELMET &amp; RIDING GEAR</span>
          </div>

          {previewSlug && (
            <div className="flex items-center px-3">
              <span className="bg-[#ff4d00] text-black px-2 py-0.5 font-tech text-[10px] font-bold tracking-wider whitespace-nowrap">
                PREVIEW
              </span>
            </div>
          )}
        </div>

        {/* Mechanical Square Header Switches */}
        <div className="flex items-stretch divide-x divide-[#272725] border-l border-[#272725] shrink-0">
          {campaign?.rulesText && (
            <button
              type="button"
              onClick={() => setShowRules(true)}
              className="px-3.5 flex items-center gap-1.5 text-xs font-bold text-[#d4d0c8] hover:bg-[#1a1a18] hover:text-white transition cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-[#8f8d86] shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">規則</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? '開啟音效' : '關閉音效'}
            className="w-12 sm:w-14 flex items-center justify-center text-[#d4d0c8] hover:bg-[#1a1a18] hover:text-white transition cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-[#66645e]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#f2efe9]" />
            )}
          </button>

          <Link
            href="/admin"
            aria-label="管理後台"
            className="w-12 sm:w-14 flex items-center justify-center text-[#6e6c65] hover:bg-[#1a1a18] hover:text-[#f2efe9] transition"
          >
            <Settings className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Editorial Body Shell with Left & Right Margin Rails on Tablet/Desktop */}
      <div className="flex-1 flex items-stretch relative">
        {/* Left Vertical Editorial Margin Rail */}
        <aside className="hidden lg:flex w-10 border-r border-[#222220] flex-col items-center justify-between py-6 select-none shrink-0 text-[#57554f]">
          <span className="font-tech text-[10px]">+</span>
          <span className="font-tech text-[10px] tracking-[0.26em] [writing-mode:vertical-rl] rotate-180">
            RIDERSITY MOTORCYCLE SELECT SHOP
          </span>
          <span className="font-tech text-[10px]">+</span>
        </aside>

        {/* Center Interactive Stage */}
        {data.storageMode === 'unconfigured-vercel' ? (
          <main className="flex-1 flex items-center justify-center p-6">
            <div className="max-w-lg w-full border border-[#e60012] bg-[#131312] p-6 sm:p-8">
              <div className="w-11 h-11 border border-[#e60012] bg-[#e60012]/10 flex items-center justify-center mb-4">
                <Database className="w-5 h-5 text-[#e60012]" />
              </div>
              <h1 className="text-xl font-black text-[#f2efe9] mb-2">
                尚差最後一步：於 Vercel 掛載雲端資料庫
              </h1>
              <p className="text-sm text-[#a3a098] leading-relaxed mb-4">
                網站已部署至 Vercel！請在專案後台掛載免費的 Neon Postgres 資料庫以保存多檔活動與獎品庫存：
              </p>
              <ol className="text-sm text-[#d4d0c8] space-y-2 mb-6 list-decimal list-inside bg-[#0b0b0a] p-4 border border-[#272725]">
                <li>開啟 Vercel 專案頁籤中的 <strong className="text-white">Storage</strong></li>
                <li>點擊 <strong className="text-white">Create Database</strong> 並選擇 <strong className="text-white">Neon (Serverless Postgres)</strong></li>
                <li>連結至此專案並 Redeploy 後，系統將自動建立資料表與預設騎士轉盤！</li>
              </ol>
              <Link
                href="/admin"
                className="inline-flex items-center justify-center bg-[#e60012] hover:bg-[#ff1a2b] px-5 py-2.5 text-sm font-bold text-white transition whitespace-nowrap"
              >
                前往管理後台查看狀態
              </Link>
            </div>
          </main>
        ) : !campaign ? (
          <main className="flex-1 flex items-center justify-center p-6 text-center">
            <div>
              <p className="text-lg font-bold text-[#d4d0c8] mb-3">目前尚無啟用中的抽獎活動</p>
              <Link
                href="/admin"
                className="inline-flex items-center justify-center bg-[#e60012] px-5 py-2.5 text-sm font-bold text-white whitespace-nowrap"
              >
                前往管理後台建立活動
              </Link>
            </div>
          </main>
        ) : (
          <main className="flex-1 flex flex-col items-center justify-between pb-5 sm:pb-6 min-w-0">
            {/* Top Mechanical Rotor Wheel + Editorial Title Lockup */}
            <div className="w-full flex flex-col items-center">
              <PartialArcWheel
                prizes={campaign.prizes}
                spinning={isSpinning}
                targetPrizeIndex={targetPrizeIndex}
                spinTriggerId={spinTriggerId}
                onSpinFinish={handleWheelStop}
                viewMode="partial-arc"
              />

              {/* Editorial Poster Title Lockup */}
              <div className="w-full max-w-xl mx-auto px-4 pt-3 pb-2">
                <div className="flex items-center justify-center gap-2.5 mb-1">
                  <span className="h-px w-8 bg-[#343430]" />
                  <span className="bg-[#e60012] text-white font-display italic font-extrabold text-[11px] tracking-[0.2em] px-2 py-0.5 whitespace-nowrap">
                    IN-STORE LUCKY DRAW
                  </span>
                  <span className="h-px w-8 bg-[#343430]" />
                </div>

                <h1 className="text-center text-2xl sm:text-[28px] font-black tracking-tight text-[#f2efe9] leading-tight">
                  {campaign.name}
                </h1>

                {campaign.subtitle && (
                  <p className="text-center text-xs text-[#9c9990] mt-1 font-medium tracking-wide">
                    {campaign.subtitle}
                  </p>
                )}
              </div>
            </div>

            {/* Pit-Board Timing Tower Winner Ticker */}
            <div className="w-full my-1.5">
              <WinnerTicker
                items={recentWins}
                featuredPrizes={featuredPrizeNames}
              />
            </div>

            {/* Cockpit Ignition Switch Launch Button */}
            <div className="w-full max-w-xl mx-auto px-4 pt-2 flex flex-col items-center gap-2">
              {errorMsg && (
                <div className="w-full flex items-center justify-center gap-2 border border-[#e60012] bg-[#26070a] px-3.5 py-2 text-xs font-bold text-[#ffd6d9]">
                  <AlertCircle className="w-4 h-4 text-[#ff4d4d] shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Recessed Machined Bezel Housing around Trigger */}
              <div className="w-full border border-[#2e2e2b] bg-[#141413] p-2">
                <button
                  type="button"
                  disabled={!canSpin}
                  onClick={handleStartSpin}
                  className={`RS-chamfer relative w-full px-6 py-3.5 sm:py-4 transition-all select-none whitespace-nowrap ${
                    canSpin
                      ? 'bg-[#e60012] hover:bg-[#ff0f22] text-white cursor-pointer active:translate-y-[2px]'
                      : 'bg-[#242422] text-[#787670] cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="hidden sm:inline-block font-tech text-[10px] tracking-[0.22em] opacity-80 whitespace-nowrap">
                      {isSpinning ? 'RPM // DECELERATING' : 'IGNITION // READY'}
                    </span>

                    <div className="mx-auto sm:mx-0 flex items-baseline gap-2.5 whitespace-nowrap">
                      {isRequesting ? (
                        <span className="inline-flex items-center gap-2 text-lg font-black tracking-wider whitespace-nowrap">
                          <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                          <span>抽獎連線中</span>
                        </span>
                      ) : isSpinning ? (
                        <span className="inline-flex items-center gap-2 text-lg font-black tracking-wider whitespace-nowrap">
                          <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                          <span>碟盤高速運轉中...</span>
                        </span>
                      ) : campaign.status === 'paused' ? (
                        <span className="text-lg font-black tracking-wider whitespace-nowrap">
                          本檔活動暫停中
                        </span>
                      ) : campaign.status === 'ended' ? (
                        <span className="text-lg font-black tracking-wider whitespace-nowrap">
                          本檔活動已結束
                        </span>
                      ) : !hasStock ? (
                        <span className="text-lg font-black tracking-wider whitespace-nowrap">
                          本檔獎項已全數抽完
                        </span>
                      ) : (
                        <>
                          <span className="font-display italic font-extrabold text-2xl sm:text-3xl tracking-[0.08em]">
                            SPIN
                          </span>
                          <span className="text-lg sm:text-xl font-black tracking-widest whitespace-nowrap">
                            點擊啟動轉盤
                          </span>
                        </>
                      )}
                    </div>

                    <span className="hidden sm:inline-block font-display italic font-extrabold text-sm tracking-widest opacity-85 whitespace-nowrap">
                      /// GO
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </main>
        )}

        {/* Right Vertical Editorial Margin Rail */}
        <aside className="hidden lg:flex w-10 border-l border-[#222220] flex-col items-center justify-between py-6 select-none shrink-0 text-[#57554f]">
          <span className="font-tech text-[10px]">+</span>
          <span className="font-tech text-[10px] tracking-[0.26em] [writing-mode:vertical-rl]">
            SAFETY GEAR // CASUAL RIDING LIFE
          </span>
          <span className="font-tech text-[10px]">+</span>
        </aside>
      </div>

      {/* Physical Perforated Winner Pass Modal */}
      <WinningModal winData={activeWinModal} onClose={handleCloseModal} />

      {/* Editorial Rules Modal */}
      {showRules && campaign && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setShowRules(false)}
        >
          <div
            className="w-full max-w-md border border-[#383834] bg-[#141413] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#272725]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-4 bg-[#e60012]" />
                <h3 className="text-base font-black text-[#f2efe9]">活動規則說明</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRules(false)}
                className="p-1 text-[#8f8d86] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#d4d0c8] whitespace-pre-line leading-relaxed">
              {campaign.rulesText}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
