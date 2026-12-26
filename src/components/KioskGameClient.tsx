'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Database,
  Info,
  Loader2,
  Play,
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

  // Periodically sync active campaign & winners every 30s when idle on counter Kiosk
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

  return (
    <div className="RS-carbon-bg min-h-dvh flex flex-col justify-between overflow-x-hidden">
      {/* Top Official Pitch-Black Navigation Bar */}
      <header className="w-full bg-black border-b border-white/10 px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between shrink-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <RidersityLogo height={30} />
          {previewSlug && (
            <span className="rounded bg-[#eb4600]/20 border border-[#eb4600]/50 px-2 py-0.5 text-[11px] font-bold text-[#eb4600] whitespace-nowrap shrink-0">
              預覽模式
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {campaign?.rulesText && (
            <button
              type="button"
              onClick={() => setShowRules(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition cursor-pointer whitespace-nowrap"
            >
              <Info className="w-3.5 h-3.5 text-[#9a9ea2] shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">活動說明</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? '開啟音效' : '關閉音效'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 text-zinc-200 transition cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-zinc-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <Link
            href="/admin"
            aria-label="管理後台"
            className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-white/10 bg-transparent hover:bg-white/10 text-zinc-500 hover:text-zinc-200 transition"
          >
            <Settings className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Vercel Database Setup Guide when deployed before connecting Neon */}
      {data.storageMode === 'unconfigured-vercel' ? (
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-2xl border border-[#eb0000]/40 bg-[#12141a] p-6 sm:p-8 shadow-2xl">
            <div className="w-12 h-12 rounded-xl bg-[#eb0000]/15 border border-[#eb0000]/30 flex items-center justify-center mb-4">
              <Database className="w-6 h-6 text-[#eb0000]" />
            </div>
            <h1 className="text-xl font-black text-white mb-2">
              尚差最後一步：於 Vercel 掛載雲端資料庫
            </h1>
            <p className="text-sm text-zinc-300 leading-relaxed mb-4">
              網站已成功部署至 Vercel！請在 Vercel 專案後台啟用免費的 Neon Postgres 資料庫以保存多檔活動與獎品庫存：
            </p>
            <ol className="text-sm text-zinc-300 space-y-2 mb-6 list-decimal list-inside bg-black/40 rounded-xl p-4 border border-white/10">
              <li>開啟 Vercel 專案頁籤中的 <strong className="text-white">Storage</strong></li>
              <li>點擊 <strong className="text-white">Create Database</strong> 並選擇 <strong className="text-white">Neon (Serverless Postgres)</strong></li>
              <li>連結至此專案後重新整理本頁，系統將自動建立資料表與預設騎士轉盤！</li>
            </ol>
            <Link
              href="/admin"
              className="inline-flex items-center justify-center rounded-lg bg-[#eb0000] hover:bg-[#ff1a1a] px-5 py-2.5 text-sm font-bold text-white transition whitespace-nowrap"
            >
              前往管理後台查看狀態
            </Link>
          </div>
        </main>
      ) : !campaign ? (
        <main className="flex-1 flex items-center justify-center p-6 text-center">
          <div>
            <p className="text-lg font-bold text-zinc-200 mb-3">目前尚無啟用中的抽獎活動</p>
            <Link
              href="/admin"
              className="inline-flex items-center justify-center rounded-lg bg-[#eb0000] px-5 py-2.5 text-sm font-bold text-white whitespace-nowrap"
            >
              前往管理後台建立活動
            </Link>
          </div>
        </main>
      ) : (
        <>
          {/* Giant Cropped Bottom-Arc Wheel Stage (Top-Flush like Pinterest Reference) */}
          <main className="flex-1 flex flex-col items-center justify-between pb-5 sm:pb-7">
            <div className="w-full flex flex-col items-center">
              {/* Partial-Arc Giant Wheel */}
              <PartialArcWheel
                prizes={campaign.prizes}
                spinning={isSpinning}
                targetPrizeIndex={targetPrizeIndex}
                spinTriggerId={spinTriggerId}
                onSpinFinish={handleWheelStop}
                viewMode="partial-arc"
              />

              {/* Campaign Title & Subtitle Pill right below the 6 o'clock Pointer */}
              <div className="text-center px-4 mt-1 mb-3 max-w-xl">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white drop-shadow">
                  {campaign.name}
                </h1>
                {campaign.subtitle && (
                  <p className="text-xs sm:text-sm text-[#9a9ea2] mt-1 font-medium">
                    {campaign.subtitle}
                  </p>
                )}
              </div>
            </div>

            {/* Scrolling Previous Winners Marquee */}
            <div className="w-full my-2">
              <WinnerTicker items={recentWins} />
            </div>

            {/* Bottom Oversized Launch CTA Button */}
            <div className="w-full max-w-md mx-auto px-4 pt-2 flex flex-col items-center gap-2.5">
              {errorMsg && (
                <div className="w-full flex items-center justify-center gap-2 rounded-lg border border-red-500/40 bg-red-950/60 px-3.5 py-2 text-xs font-medium text-red-200">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="button"
                disabled={!canSpin}
                onClick={handleStartSpin}
                className={`group relative w-full rounded-xl px-8 py-4 sm:py-5 text-xl sm:text-2xl font-black tracking-widest uppercase transition-all select-none whitespace-nowrap ${
                  canSpin
                    ? 'bg-gradient-to-b from-[#ff1e1e] via-[#eb0000] to-[#b50000] text-white shadow-[0_8px_0_#6e0000,0_14px_32px_rgba(235,0,0,0.5)] hover:brightness-110 active:translate-y-1 active:shadow-[0_4px_0_#6e0000,0_8px_20px_rgba(235,0,0,0.45)] cursor-pointer border border-white/25'
                    : 'bg-[#2a2d35] text-zinc-400 border border-white/10 cursor-not-allowed'
                }`}
              >
                <span className="inline-flex items-center justify-center gap-3 whitespace-nowrap">
                  {isRequesting ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin shrink-0" />
                      <span className="whitespace-nowrap">抽獎連線中...</span>
                    </>
                  ) : isSpinning ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin shrink-0" />
                      <span className="whitespace-nowrap">幸運輪盤運轉中...</span>
                    </>
                  ) : campaign.status === 'paused' ? (
                    <span className="whitespace-nowrap">本檔活動暫停中</span>
                  ) : campaign.status === 'ended' ? (
                    <span className="whitespace-nowrap">本檔活動已結束</span>
                  ) : !hasStock ? (
                    <span className="whitespace-nowrap">本檔獎項已全數抽完</span>
                  ) : (
                    <>
                      <Play className="w-6 h-6 fill-current shrink-0" />
                      <span className="whitespace-nowrap">開始抽獎 SPIN IT</span>
                    </>
                  )}
                </span>
              </button>
            </div>
          </main>
        </>
      )}

      {/* Winning Burst Modal */}
      <WinningModal winData={activeWinModal} onClose={handleCloseModal} />

      {/* Rules Modal */}
      {showRules && campaign && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setShowRules(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-white/15 bg-[#151820] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-white">活動規則說明</h3>
              <button
                type="button"
                onClick={() => setShowRules(false)}
                className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-zinc-300 whitespace-pre-line leading-relaxed">
              {campaign.rulesText}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
