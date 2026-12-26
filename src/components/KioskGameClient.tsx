'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Database,
  FileText,
  LayoutGrid,
  Loader2,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { isLightHex, PartialArcWheel } from './PartialArcWheel';
import { MixedMotorsportText } from './MixedMotorsportText';
import { PrizeIcon } from './PrizeIcon';
import { RidersityLogo } from './RidersityLogo';
import { WinnerTicker } from './WinnerTicker';
import { WinningModal, type WinningModalData } from './WinningModal';
import { soundEngine } from '@/lib/sound';
import type {
  PublicCampaignItem,
  PublicCampaignPayload,
  PublicTickerItem,
} from '@/lib/types';

interface KioskGameClientProps {
  initialData: PublicCampaignPayload;
  previewSlug?: string;
}

export function KioskGameClient({ initialData, previewSlug }: KioskGameClientProps) {
  const [data, setData] = useState<PublicCampaignPayload>(initialData);
  const kioskList = useMemo(
    () =>
      data.kioskCampaigns && data.kioskCampaigns.length > 0
        ? data.kioskCampaigns
        : data.campaign
          ? [data.campaign]
          : [],
    [data]
  );

  const hasMultiTiers = !previewSlug && kioskList.length >= 2;

  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(
    initialData.campaign?.id ?? initialData.kioskCampaigns?.[0]?.id ?? ''
  );

  // Dual switching modes:
  // 1) Top Fixed Tier Switcher Bar (always visible above wheel when >=2 tiers)
  // 2) Full Entrance Tier Selection Overlay (shown initially + optionally after each redemption)
  const [showTierLobby, setShowTierLobby] = useState<boolean>(
    !previewSlug && (initialData.kioskCampaigns?.length ?? 0) >= 2
  );
  const [returnToLobbyAfterWin, setReturnToLobbyAfterWin] = useState<boolean>(true);
  const returnToLobbyRef = useRef<boolean>(true);

  // Restore persisted Kiosk preferences from localStorage after hydration
  useEffect(() => {
    if (previewSlug) return;
    try {
      const savedAutoReturn = window.localStorage.getItem('rs_kiosk_auto_return');
      const savedTierId = window.localStorage.getItem('rs_kiosk_selected_tier');
      const autoReturn = savedAutoReturn === null ? true : savedAutoReturn === 'true';

      setReturnToLobbyAfterWin(autoReturn);
      returnToLobbyRef.current = autoReturn;

      if (savedTierId && kioskList.some((c) => c.id === savedTierId)) {
        setSelectedCampaignId(savedTierId);
      }
      if (!autoReturn) {
        setShowTierLobby(false);
      }
    } catch {
      // Ignore storage access errors in private/restricted webviews
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewSlug]);

  const handleToggleAutoReturn = (nextVal: boolean) => {
    setReturnToLobbyAfterWin(nextVal);
    returnToLobbyRef.current = nextVal;
    try {
      window.localStorage.setItem('rs_kiosk_auto_return', String(nextVal));
    } catch {
      // Ignore storage errors
    }
  };

  const [muted, setMuted] = useState(false);
  const [showRules, setShowRules] = useState(false);

  const [isRequesting, setIsRequesting] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [targetPrizeIndex, setTargetPrizeIndex] = useState<number | null>(null);
  const [spinTriggerId, setSpinTriggerId] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pendingWinRef = useRef<{
    campaignId: string;
    modalData: WinningModalData;
    tickerItem: PublicTickerItem | null;
  } | null>(null);
  const [activeWinModal, setActiveWinModal] = useState<WinningModalData | null>(null);

  const currentCampaign: PublicCampaignItem | null = useMemo(() => {
    if (kioskList.length === 0) return null;
    return kioskList.find((c) => c.id === selectedCampaignId) ?? kioskList[0];
  }, [kioskList, selectedCampaignId]);

  const refreshCampaign = useCallback(async () => {
    try {
      const qs = previewSlug ? `?slug=${encodeURIComponent(previewSlug)}` : '';
      const res = await fetch(`/api/public/campaign${qs}`, { cache: 'no-store' });
      if (!res.ok) return;
      const next = (await res.json()) as PublicCampaignPayload;
      setData(next);
    } catch {
      // Keep existing state on transient network hiccup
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

  const handleSelectTier = (campId: string) => {
    if (isSpinning || isRequesting) return;
    setSelectedCampaignId(campId);
    setTargetPrizeIndex(null);
    setErrorMsg(null);
    setShowTierLobby(false);
    try {
      window.localStorage.setItem('rs_kiosk_selected_tier', campId);
    } catch {
      // Ignore storage errors
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.muted = next;
  };

  const handleStartSpin = async () => {
    if (!currentCampaign || isSpinning || isRequesting) return;
    setErrorMsg(null);
    soundEngine.unlock();
    setIsRequesting(true);

    try {
      const res = await fetch('/api/public/spin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaignId: currentCampaign.id }),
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

      pendingWinRef.current = {
        campaignId: currentCampaign.id,
        modalData,
        tickerItem,
      };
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
        setData((prev) => ({
          ...prev,
          kioskCampaigns: prev.kioskCampaigns.map((c) =>
            c.id === pending.campaignId
              ? { ...c, recentWins: [pending.tickerItem!, ...c.recentWins.slice(0, 29)] }
              : c
          ),
        }));
      }
      pendingWinRef.current = null;
    }
  };

  const handleCloseModal = () => {
    const wasRetry =
      activeWinModal?.prize.iconKey === 'retry' ||
      activeWinModal?.prize.label.includes('再轉');
    setActiveWinModal(null);
    refreshCampaign();
    if (hasMultiTiers && returnToLobbyRef.current && !wasRetry) {
      setShowTierLobby(true);
    }
  };

  const hasStock = currentCampaign?.prizes.some((p) => p.isAvailable) ?? false;
  const canSpin =
    Boolean(currentCampaign) &&
    currentCampaign?.status === 'active' &&
    hasStock &&
    !isSpinning &&
    !isRequesting;

  const featuredPrizeNames =
    currentCampaign?.prizes.filter((p) => p.isAvailable).map((p) => p.label) ?? [];

  return (
    <div className="RS-paddock-bg min-h-dvh flex flex-col justify-between overflow-x-hidden relative">
      {/* Brushed Dark-Metal Architectural Header Bar */}
      <header
        className="w-full bg-gradient-to-b from-[#171715] to-[#0a0a09] border-b border-[#2e2d29] h-14 sm:h-15 flex items-stretch justify-between shrink-0 z-30"
        style={{
          boxShadow: '0 10px 28px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.08)',
        }}
      >
        <div className="flex items-stretch min-w-0">
          <div className="px-4 sm:px-5 flex items-center border-r border-[#292825] shrink-0">
            <RidersityLogo height={26} />
          </div>

          <div className="hidden md:flex items-center gap-3 px-4 font-tech text-[11px] tracking-widest text-[#8c8980]">
            <span className="inline-block w-2 h-2 rounded-[1px] bg-[#ff2433] shadow-[0_0_8px_#e60012]" />
            <span>TAINAN GARAGE // HELMET &amp; RIDING GEAR</span>
          </div>

          {previewSlug && (
            <div className="flex items-center px-3">
              <span className="bg-gradient-to-b from-[#ff6a00] to-[#d93d00] text-black px-2 py-0.5 font-tech text-[10px] font-bold tracking-wider shadow whitespace-nowrap">
                PREVIEW
              </span>
            </div>
          )}
        </div>

        {/* Tactile Header Controls */}
        <div className="flex items-stretch divide-x divide-[#292825] border-l border-[#292825] shrink-0">
          {hasMultiTiers && (
            <button
              type="button"
              disabled={isSpinning || isRequesting}
              onClick={() => setShowTierLobby((v) => !v)}
              className={`px-3.5 flex items-center gap-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                showTierLobby
                  ? 'bg-[#e60012] text-white'
                  : 'text-[#f2efe9] hover:bg-white/[0.06]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
              <span className="whitespace-nowrap">滿額選單</span>
            </button>
          )}

          {currentCampaign?.rulesText && (
            <button
              type="button"
              onClick={() => setShowRules(true)}
              className="px-3.5 flex items-center gap-1.5 text-xs font-bold text-[#d4d0c8] hover:bg-white/[0.06] hover:text-white transition cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-[#9c9990] shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">規則</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? '開啟音效' : '關閉音效'}
            className="w-11 sm:w-13 flex items-center justify-center text-[#d4d0c8] hover:bg-white/[0.06] hover:text-white transition cursor-pointer"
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
            className="w-11 sm:w-13 flex items-center justify-center text-[#7c7a72] hover:bg-white/[0.06] hover:text-[#f2efe9] transition"
          >
            <Settings className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* SWITCHER MODE 1: Top Fixed Multi-Tier Quick Switcher Bar */}
      {hasMultiTiers && (
        <nav
          aria-label="滿額活動快速切換列"
          className="w-full bg-[#111110] border-b border-[#2e2d29] px-3 py-2 z-20 shrink-0"
          style={{
            boxShadow: '0 8px 20px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.05)',
          }}
        >
          <div className="max-w-2xl mx-auto overflow-x-auto">
            <div className="w-fit min-w-full flex items-center justify-center gap-2">
            {kioskList.map((tier, idx) => {
              const active = tier.id === currentCampaign?.id && !showTierLobby;
              return (
                <button
                  key={tier.id}
                  type="button"
                  disabled={isSpinning || isRequesting}
                  onClick={() => handleSelectTier(tier.id)}
                  className={`relative flex-1 min-w-[105px] max-w-[210px] rounded-[4px] px-3 py-1.5 text-left transition-all cursor-pointer select-none whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-b from-[#ff3341] via-[#e60012] to-[#a3000c] text-white border border-white/30 shadow-[0_3px_0_#590006,0_6px_16px_rgba(230,0,18,0.4)]'
                      : 'bg-gradient-to-b from-[#232320] to-[#161614] text-[#b8b4aa] border border-[#383733] hover:border-[#5c5a54] hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mecha italic font-bold text-[10px] tracking-widest opacity-80">
                      {`TIER 0${idx + 1}`}
                    </span>
                    {active && (
                      <span className="w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_6px_#fff]" />
                    )}
                  </div>
                  <div className="text-xs sm:text-sm font-black tracking-wide truncate -skew-x-3">
                    <MixedMotorsportText text={tier.tierLabel || tier.name} />
                  </div>
                </button>
              );
            })}
            </div>
          </div>
        </nav>
      )}

      {/* Editorial Body Shell */}
      <div className="flex-1 flex items-stretch relative">
        <aside className="hidden lg:flex w-10 border-r border-white/[0.06] bg-black/25 flex-col items-center justify-between py-6 select-none shrink-0 text-[#66645d]">
          <span className="font-tech text-[10px]">+</span>
          <span className="font-tech text-[10px] tracking-[0.26em] [writing-mode:vertical-rl] rotate-180">
            RIDERSITY MOTORCYCLE SELECT SHOP
          </span>
          <span className="font-tech text-[10px]">+</span>
        </aside>

        {data.storageMode === 'unconfigured-vercel' ? (
          <main className="flex-1 flex items-center justify-center p-6">
            <div className="RS-metal-panel max-w-lg w-full rounded-md border border-[#e60012]/60 p-6 sm:p-8">
              <div className="w-11 h-11 border border-[#e60012] bg-[#e60012]/15 flex items-center justify-center mb-4">
                <Database className="w-5 h-5 text-[#ff3341]" />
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
                className="inline-flex items-center justify-center bg-gradient-to-b from-[#ff2938] to-[#c4000f] px-5 py-2.5 text-sm font-bold text-white shadow-lg transition whitespace-nowrap"
              >
                前往管理後台查看狀態
              </Link>
            </div>
          </main>
        ) : !currentCampaign ? (
          <main className="flex-1 flex items-center justify-center p-6 text-center">
            <div>
              <p className="text-lg font-bold text-[#d4d0c8] mb-3">目前尚無啟用中的抽獎活動</p>
              <Link
                href="/admin"
                className="inline-flex items-center justify-center bg-gradient-to-b from-[#ff2938] to-[#c4000f] px-5 py-2.5 text-sm font-bold text-white shadow-lg whitespace-nowrap"
              >
                前往管理後台建立活動
              </Link>
            </div>
          </main>
        ) : (
          <main className="relative flex-1 flex flex-col items-center justify-between pb-6 sm:pb-8 min-w-0">
            {/* SWITCHER MODE 2: Full-Stage Multi-Tier Entrance Lobby (Scroll-Safe without Top Clipping) */}
            {hasMultiTiers && showTierLobby && (
              <div className="absolute inset-0 z-20 bg-[#080807]/95 backdrop-blur-md flex flex-col items-center p-4 sm:p-6 overflow-y-auto animate-fadeIn">
                <div className="w-full max-w-4xl mx-auto my-auto">
                  <div className="relative flex flex-col items-center text-center pt-3 sm:pt-4 mb-7">
                    <div
                      aria-hidden="true"
                      className="RS-ghost-stroke pointer-events-none absolute -top-1 sm:-top-2 left-1/2 -translate-x-1/2 select-none font-mecha italic font-bold text-5xl sm:text-7xl leading-none tracking-widest whitespace-nowrap"
                    >
                      SELECT TIER
                    </div>
                    <div className="relative z-10 inline-flex items-center gap-2 rounded-[2px] bg-gradient-to-b from-[#ff3341] to-[#b5000d] px-3 py-0.5 font-mecha italic font-bold text-xs tracking-[0.22em] text-white shadow mb-2.5">
                      RIDERSITY PADDOCK
                    </div>
                    <h2 className="RS-silver-3d relative z-10 -skew-x-6 text-2xl sm:text-4xl font-black tracking-wide px-2">
                      請選擇本次消費滿額轉盤
                    </h2>
                    <p className="relative z-10 text-xs sm:text-sm text-[#9c9a92] mt-2">
                      點選對應滿額門檻進入抽獎，進入後亦可隨時由上方切換列快速切換
                    </p>
                  </div>

                  <div
                    className={`grid grid-cols-1 items-stretch gap-3.5 lg:gap-4 ${
                      kioskList.length === 2
                        ? 'md:grid-cols-2 max-w-2xl mx-auto'
                        : 'md:grid-cols-3'
                    }`}
                  >
                    {kioskList.map((tier, idx) => {
                      const availablePrizes = tier.prizes.filter(
                        (p) => p.isAvailable && p.iconKey !== 'retry'
                      );
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() => handleSelectTier(tier.id)}
                          className="RS-metal-panel group w-full h-full text-left rounded-lg border border-[#3a3935] hover:border-[#ff3341] p-4 lg:p-5 flex flex-col items-stretch justify-start transition-all hover:-translate-y-1 cursor-pointer min-w-0"
                        >
                          {/* Slot 0: Fixed-Height Tier Badge Header (28px) */}
                          <div className="h-7 flex items-center justify-between gap-2 mb-3 shrink-0">
                            <span className="font-mecha italic text-[11px] font-bold tracking-widest text-[#8f8d86] whitespace-nowrap">
                              {`TIER 0${idx + 1}`}
                            </span>
                            <span className="rounded-[3px] bg-gradient-to-b from-[#ff3b47] to-[#b8000e] px-2 lg:px-2.5 py-0.5 text-[11px] lg:text-xs font-black text-white shadow whitespace-nowrap -skew-x-3">
                              <MixedMotorsportText text={tier.tierLabel || `級距 ${idx + 1}`} />
                            </span>
                          </div>

                          {/* Slot 1: Single-Line Fixed-Height Title Block — Top-Left Aligned */}
                          <div className="h-7 w-full flex items-center justify-start text-left overflow-hidden mb-1.5 shrink-0">
                            <h3
                              title={tier.name}
                              className="w-full truncate pr-1 text-[15px] lg:text-[18px] font-black tracking-tight text-white -skew-x-3 group-hover:text-[#ffd8db] transition leading-7"
                            >
                              <MixedMotorsportText text={tier.name} />
                            </h3>
                          </div>

                          {/* Slot 2: Fixed-Height Description Block — Top-Left Aligned */}
                          <div className="h-[38px] flex items-start justify-start text-left overflow-hidden mb-3.5 shrink-0">
                            <p className="text-xs text-[#9c9a92] leading-[18px] line-clamp-2 [overflow-wrap:anywhere]">
                              {tier.subtitle || ''}
                            </p>
                          </div>

                          {/* Slot 3: Uniform Expandable Rewards Block — Top-Left Aligned */}
                          <div className="flex-1 min-h-[96px] w-full pt-3 pb-4 border-t border-white/[0.08] flex flex-col items-start justify-start text-left">
                            <div className="font-tech text-[10px] tracking-wider text-[#7c7a72] mb-2 shrink-0">
                              FEATURED REWARDS
                            </div>
                            <div className="w-full flex flex-wrap content-start items-start justify-start gap-1.5">
                              {availablePrizes.map((p) => {
                                const lightChip = isLightHex(p.color);
                                return (
                                  <span
                                    key={p.id}
                                    className="max-w-full inline-flex items-center gap-1 rounded bg-black/55 border border-white/10 px-2 py-1 text-[11px] font-bold text-[#f2efe9]"
                                  >
                                    <span
                                      className="w-3.5 h-3.5 rounded-[2px] flex items-center justify-center shrink-0"
                                      style={{ backgroundColor: p.color }}
                                    >
                                      <PrizeIcon
                                        iconKey={p.iconKey}
                                        size={10}
                                        color={lightChip ? '#111110' : '#ffffff'}
                                      />
                                    </span>
                                    <span className="truncate max-w-[165px]">{p.label}</span>
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                          {/* Slot 4: Aligned Bottom Action Footer */}
                          <div className="w-full pt-3 border-t border-white/10 flex items-center justify-between text-xs font-black text-[#ff4755] group-hover:text-white transition shrink-0">
                            <span className="whitespace-nowrap">進入此級距轉盤</span>
                            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform shrink-0" />
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Post-Redemption Return Preference Toggle */}
                  <div className="mt-6 flex items-center justify-center">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={returnToLobbyAfterWin}
                      onClick={() => handleToggleAutoReturn(!returnToLobbyAfterWin)}
                      className={`inline-flex items-center gap-3 rounded-lg border px-4 py-2.5 text-xs font-bold transition cursor-pointer select-none ${
                        returnToLobbyAfterWin
                          ? 'border-[#e60012]/60 bg-[#1f0d0f] text-[#f2efe9]'
                          : 'border-[#3a3935] bg-[#141413] text-[#b8b4aa] hover:border-[#57554f]'
                      }`}
                    >
                      <span
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                          returnToLobbyAfterWin ? 'bg-[#e60012]' : 'bg-[#343330]'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                            returnToLobbyAfterWin ? 'translate-x-[18px]' : 'translate-x-[3px]'
                          }`}
                        />
                      </span>
                      <span>
                        {returnToLobbyAfterWin
                          ? '每次核銷後：自動回到此滿額級距選單'
                          : '每次核銷後：停留在當前轉盤，不自動回選單'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Recessed 3D Rotor Wheel + Sculpted Campaign Title Lockup */}
            <div className="w-full flex flex-col items-center">
              <PartialArcWheel
                prizes={currentCampaign.prizes}
                spinning={isSpinning}
                targetPrizeIndex={targetPrizeIndex}
                spinTriggerId={spinTriggerId}
                onSpinFinish={handleWheelStop}
                viewMode="partial-arc"
                compactStage={hasMultiTiers}
              />

              <div className="relative w-full max-w-xl mx-auto px-4 pt-3 pb-1.5 flex flex-col items-center text-center">
                {/* Hollow Stroke Ghost Watermark Behind Main Title */}
                <div
                  aria-hidden="true"
                  className="RS-ghost-stroke pointer-events-none absolute inset-x-0 top-1 font-mecha italic font-bold text-4xl sm:text-5xl tracking-[0.18em] leading-none overflow-hidden whitespace-nowrap"
                >
                  LUCKY WHEEL
                </div>

                <div className="relative flex items-center justify-center gap-3 mb-1">
                  <span className="h-px w-10 bg-gradient-to-r from-transparent to-[#4a4842]" />
                  <span
                    className="rounded-[2px] bg-gradient-to-b from-[#ff3341] via-[#e60012] to-[#a8000c] text-white font-mecha italic font-bold text-[11px] tracking-[0.18em] px-2.5 py-0.5 border border-white/20 whitespace-nowrap"
                    style={{
                      boxShadow:
                        '0 4px 14px rgba(230,0,18,0.45), inset 0 1px 0 rgba(255,255,255,0.4)',
                    }}
                  >
                    {currentCampaign.tierLabel
                      ? `${currentCampaign.tierLabel} // LUCKY DRAW`
                      : 'IN-STORE LUCKY DRAW'}
                  </span>
                  <span className="h-px w-10 bg-gradient-to-l from-transparent to-[#4a4842]" />
                </div>

                <h1 className="RS-silver-3d relative max-w-full -skew-x-6 text-xl sm:text-[29px] font-black tracking-wide leading-tight px-2 [overflow-wrap:anywhere]">
                  <MixedMotorsportText text={currentCampaign.name} />
                </h1>

                {currentCampaign.subtitle && (
                  <p className="relative text-center text-xs text-[#a3a097] mt-0.5 font-medium tracking-wide max-w-full [overflow-wrap:anywhere] line-clamp-2">
                    <MixedMotorsportText
                      text={currentCampaign.subtitle}
                      numClassName="font-mecha italic font-bold text-[#e6dfd1]"
                    />
                  </p>
                )}
              </div>
            </div>

            {/* 3D Brushed Gunmetal Pit-Board Winner Ticker */}
            <div className="w-full my-1.5">
              <WinnerTicker
                items={currentCampaign.recentWins}
                featuredPrizes={featuredPrizeNames}
              />
            </div>

            {/* 3D Tactile Cockpit Ignition Switch Housing & Raised Mechanical Keycap */}
            <div className="w-full max-w-xl mx-auto px-4 pt-1.5 flex flex-col items-center gap-2">
              {errorMsg && (
                <div className="w-full flex items-center justify-center gap-2 rounded border border-[#ff3341]/60 bg-gradient-to-b from-[#33080c] to-[#1f0407] px-3.5 py-2 text-xs font-bold text-[#ffd6d9] shadow-lg">
                  <AlertCircle className="w-4 h-4 text-[#ff4d4d] shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div
                className="relative w-full rounded-md border border-[#3a3935] p-2.5 pb-3.5"
                style={{
                  background: 'linear-gradient(180deg, #0c0c0b 0%, #191917 100%)',
                  boxShadow:
                    'inset 0 6px 14px rgba(0,0,0,0.92), 0 1px 0 rgba(255,255,255,0.1)',
                }}
              >
                <span className="pointer-events-none absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-gradient-to-br from-[#8c8a82] to-[#2b2b28]" />
                <span className="pointer-events-none absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-gradient-to-br from-[#8c8a82] to-[#2b2b28]" />
                <span className="pointer-events-none absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-gradient-to-br from-[#8c8a82] to-[#2b2b28]" />
                <span className="pointer-events-none absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-gradient-to-br from-[#8c8a82] to-[#2b2b28]" />

                <button
                  type="button"
                  disabled={!canSpin}
                  onClick={handleStartSpin}
                  className={`group relative w-full rounded-[5px] px-6 py-3.5 overflow-hidden transition-all duration-100 select-none whitespace-nowrap ${
                    canSpin
                      ? 'bg-gradient-to-b from-[#ff3d4a] via-[#e60012] to-[#a8000c] text-white cursor-pointer border-t border-white/40 shadow-[0_6px_0_#590006,0_14px_30px_rgba(230,0,18,0.5),inset_0_1px_1px_rgba(255,255,255,0.45)] hover:brightness-108 active:translate-y-[4px] active:shadow-[0_2px_0_#590006,0_6px_16px_rgba(230,0,18,0.4)]'
                      : 'bg-gradient-to-b from-[#2c2c29] to-[#1e1e1c] text-[#787670] border-t border-white/10 shadow-[0_4px_0_#0d0d0c] cursor-not-allowed'
                  }`}
                >
                  {canSpin && (
                    <span
                      aria-hidden="true"
                      className="RS-sheen-sweep pointer-events-none absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                    />
                  )}

                  <div className="relative flex items-center justify-between gap-4">
                    <span className="hidden sm:inline-block font-tech text-[10px] tracking-[0.22em] opacity-85 drop-shadow whitespace-nowrap">
                      {isSpinning ? 'RPM // DECELERATING' : 'IGNITION // READY'}
                    </span>

                    <div className="mx-auto sm:mx-0 flex items-baseline gap-2.5 drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)] whitespace-nowrap">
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
                      ) : currentCampaign.status === 'paused' ? (
                        <span className="text-lg font-black tracking-wider whitespace-nowrap">
                          本檔活動暫停中
                        </span>
                      ) : currentCampaign.status === 'ended' ? (
                        <span className="text-lg font-black tracking-wider whitespace-nowrap">
                          本檔活動已結束
                        </span>
                      ) : !hasStock ? (
                        <span className="text-lg font-black tracking-wider whitespace-nowrap">
                          本檔獎項已全數抽完
                        </span>
                      ) : (
                        <>
                          <span className="font-mecha italic font-bold text-2xl sm:text-3xl tracking-[0.1em]">
                            SPIN
                          </span>
                          <span className="-skew-x-6 inline-block text-lg sm:text-xl font-black tracking-widest whitespace-nowrap">
                            點擊啟動轉盤
                          </span>
                        </>
                      )}
                    </div>

                    <span className="hidden sm:inline-block font-display italic font-extrabold text-sm tracking-widest opacity-90 drop-shadow whitespace-nowrap">
                      /// GO
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </main>
        )}

        <aside className="hidden lg:flex w-10 border-l border-white/[0.06] bg-black/25 flex-col items-center justify-between py-6 select-none shrink-0 text-[#66645d]">
          <span className="font-tech text-[10px]">+</span>
          <span className="font-tech text-[10px] tracking-[0.26em] [writing-mode:vertical-rl]">
            SAFETY GEAR // CASUAL RIDING LIFE
          </span>
          <span className="font-tech text-[10px]">+</span>
        </aside>
      </div>

      <WinningModal winData={activeWinModal} onClose={handleCloseModal} />

      {showRules && currentCampaign && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setShowRules(false)}
        >
          <div
            className="RS-metal-panel w-full max-w-md rounded-md border border-[#3c3b36] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-4 bg-gradient-to-b from-[#ff3b47] to-[#b5000d]" />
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
              {currentCampaign.rulesText}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
