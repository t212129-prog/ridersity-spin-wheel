'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Database,
  FileText,
  History,
  LayoutGrid,
  Loader2,
  Lock,
  Settings,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { isLightHex, PartialArcWheel } from './PartialArcWheel';
import { MixedMotorsportText } from './MixedMotorsportText';
import { PrizeIcon } from './PrizeIcon';
import { RidersityLogo } from './RidersityLogo';
import { ThemePanelCorners } from './ThemePanelChrome';
import { ThemeStageBackdrop } from './ThemeStageBackdrop';
import { WinnerTicker } from './WinnerTicker';
import { WinningModal, type WinningModalData } from './WinningModal';
import { soundEngine } from '@/lib/sound';
import { getThemeConfig, getThemeCssVars } from '@/lib/themes';
import {
  KIOSK_SYNC_CHANNEL,
  KIOSK_SYNC_STORAGE_KEY,
} from '@/lib/version';
import type {
  KioskHistorySyncState,
  PrizeIconKey,
  PublicCampaignItem,
  PublicCampaignPayload,
  PublicTickerItem,
} from '@/lib/types';

interface KioskGameClientProps {
  initialData: PublicCampaignPayload;
  previewSlug?: string;
}

interface LocalRecentWinItem {
  id: string;
  campaignId?: string;
  createdAt?: string;
  displayTitle: string;
  campaignName: string;
  tierLabel: string;
  prizeLabel: string;
  prizeDescription: string;
  prizeIconKey: PrizeIconKey;
  prizeColor: string;
  isJackpot?: boolean;
  spinTimeFormatted: string;
}

function filterRecentHistoryByServerSync(
  items: LocalRecentWinItem[],
  sync?: KioskHistorySyncState
): LocalRecentWinItem[] {
  if (!sync) return items;
  const voidedSet = new Set(sync.voidedIds ?? []);
  return items.filter((item) => {
    if (voidedSet.has(item.id)) return false;
    if (sync.clearedAt) {
      if (!item.createdAt || item.createdAt <= sync.clearedAt) return false;
    }
    if (item.campaignId && sync.clearedCampaigns?.[item.campaignId]) {
      const campClearedAt = sync.clearedCampaigns[item.campaignId];
      if (!item.createdAt || item.createdAt <= campClearedAt) return false;
    }
    return true;
  });
}

const RECENT_HISTORY_STORAGE_KEY = 'rs_kiosk_recent_history';
const DEVICE_TOKEN_STORAGE_KEY = 'rs_device_token';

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

  const deviceTokenRef = useRef<string>('');
  const [showDeviceAuthModal, setShowDeviceAuthModal] = useState(false);
  const [devicePassword, setDevicePassword] = useState('');
  const [deviceAuthBusy, setDeviceAuthBusy] = useState(false);
  const [deviceAuthError, setDeviceAuthError] = useState<string | null>(null);

  const [recentLocalWins, setRecentLocalWins] = useState<LocalRecentWinItem[]>([]);
  const [showRecentHistory, setShowRecentHistory] = useState(false);

  // Track initial app build/deployment version for zero-touch background auto-update
  const loadedVersionRef = useRef<string | undefined>(
    initialData.appVersion || process.env.NEXT_PUBLIC_APP_BUILD_ID
  );
  const [pendingVersionUpdate, setPendingVersionUpdate] = useState<string | null>(
    null
  );

  const refreshCampaign = useCallback(
    async (overrideToken?: string) => {
      try {
        const params = new URLSearchParams();
        if (previewSlug) params.set('slug', previewSlug);
        params.set('_t', String(Date.now()));
        const token = overrideToken ?? deviceTokenRef.current;
        const headers: Record<string, string> = {};
        if (token) {
          headers['x-kiosk-token'] = token;
        }
        const res = await fetch(`/api/public/campaign?${params.toString()}`, {
          cache: 'no-store',
          headers,
        });
        if (!res.ok) return;
        const next = (await res.json()) as PublicCampaignPayload;

        if (next.appVersion) {
          if (!loadedVersionRef.current) {
            loadedVersionRef.current = next.appVersion;
          } else if (next.appVersion !== loadedVersionRef.current) {
            setPendingVersionUpdate(next.appVersion);
          }
        }

        setData(next);
      } catch {
        // Keep existing state on transient network hiccup
      }
    },
    [previewSlug]
  );

  // Restore persisted Kiosk preferences, device token & local spin history after hydration
  useEffect(() => {
    try {
      const savedToken = window.localStorage.getItem(DEVICE_TOKEN_STORAGE_KEY) || '';
      if (savedToken) {
        deviceTokenRef.current = savedToken;
        if (!initialData.deviceAuthorized) {
          refreshCampaign(savedToken);
        }
      }

      const rawHistory = window.localStorage.getItem(RECENT_HISTORY_STORAGE_KEY);
      if (rawHistory) {
        const parsed = JSON.parse(rawHistory);
        if (Array.isArray(parsed)) {
          const reconciled = filterRecentHistoryByServerSync(
            parsed.slice(0, 5),
            initialData.historySync
          );
          setRecentLocalWins(reconciled);
          window.localStorage.setItem(
            RECENT_HISTORY_STORAGE_KEY,
            JSON.stringify(reconciled)
          );
        }
      }
    } catch {
      // Ignore storage access errors in private/restricted webviews
    }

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
      // Ignore storage access errors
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
    campaignName: string;
    tierLabel: string;
    createdAt: string;
    modalData: WinningModalData;
    tickerItem: PublicTickerItem | null;
  } | null>(null);
  const [activeWinModal, setActiveWinModal] = useState<WinningModalData | null>(null);

  const currentCampaign: PublicCampaignItem | null = useMemo(() => {
    if (kioskList.length === 0) return null;
    return kioskList.find((c) => c.id === selectedCampaignId) ?? kioskList[0];
  }, [kioskList, selectedCampaignId]);

  useEffect(() => {
    if (!data.historySync) return;
    setRecentLocalWins((prev) => {
      const reconciled = filterRecentHistoryByServerSync(prev, data.historySync);
      if (reconciled.length !== prev.length) {
        try {
          window.localStorage.setItem(
            RECENT_HISTORY_STORAGE_KEY,
            JSON.stringify(reconciled)
          );
        } catch {
          // Ignore storage errors
        }
      }
      return reconciled;
    });
  }, [data.historySync]);

  // Keep Kiosk tablet display awake on the store counter via Screen Wake Lock API (#4)
  useEffect(() => {
    if (typeof window === 'undefined' || !('wakeLock' in navigator)) return;
    type WakeLockSentinelLike = { release: () => Promise<void> };
    const navWithWakeLock = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
    };

    let sentinel: WakeLockSentinelLike | null = null;
    let cancelled = false;

    const acquireWakeLock = async () => {
      if (cancelled || document.visibilityState !== 'visible') return;
      try {
        sentinel = (await navWithWakeLock.wakeLock?.request('screen')) ?? null;
      } catch {
        // Ignore if battery saver / browser policy blocks wake lock
      }
    };

    acquireWakeLock();
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        acquireWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      sentinel?.release().catch(() => undefined);
    };
  }, []);

  const isKioskIdle =
    !isSpinning &&
    !isRequesting &&
    !activeWinModal &&
    !showDeviceAuthModal &&
    !showRecentHistory &&
    !showRules;

  // Safe zero-touch reload when a new deployment version is detected and the Kiosk is idle
  useEffect(() => {
    if (!pendingVersionUpdate || !isKioskIdle) return;
    try {
      const lastReloadedVer = window.sessionStorage.getItem(
        'rs_auto_reloaded_version'
      );
      if (lastReloadedVer === pendingVersionUpdate) {
        // Already reloaded once for this target version; update ref to prevent loops
        loadedVersionRef.current = pendingVersionUpdate;
        setPendingVersionUpdate(null);
        return;
      }
      window.sessionStorage.setItem(
        'rs_auto_reloaded_version',
        pendingVersionUpdate
      );
    } catch {
      // Ignore sessionStorage restrictions
    }
    window.location.reload();
  }, [pendingVersionUpdate, isKioskIdle]);

  // Recover automatically from stale dynamic chunk errors after a new Vercel deployment
  useEffect(() => {
    const isChunkError = (msg: string) =>
      /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module/i.test(
        msg
      );

    const onWindowError = (e: ErrorEvent) => {
      if (isChunkError(String(e.message || ''))) {
        setPendingVersionUpdate(`chunk-recovery-${Date.now()}`);
      }
    };
    const onUnhandledRejection = (e: PromiseRejectionEvent) => {
      const reasonMsg =
        e.reason instanceof Error
          ? e.reason.message
          : String(e.reason ?? '');
      if (isChunkError(reasonMsg)) {
        setPendingVersionUpdate(`chunk-recovery-${Date.now()}`);
      }
    };

    window.addEventListener('error', onWindowError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => {
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, []);

  // Fast 8s visible-only polling + instant sync on tab focus, network reconnect, or local admin broadcast
  useEffect(() => {
    const triggerIfIdle = () => {
      if (!isSpinning && !isRequesting && !activeWinModal) {
        refreshCampaign();
      }
    };

    const intervalId = setInterval(() => {
      if (
        typeof document === 'undefined' ||
        document.visibilityState === 'visible'
      ) {
        triggerIfIdle();
      }
    }, 8000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        triggerIfIdle();
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === KIOSK_SYNC_STORAGE_KEY) {
        triggerIfIdle();
      }
    };

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        bc = new BroadcastChannel(KIOSK_SYNC_CHANNEL);
        bc.onmessage = () => triggerIfIdle();
      }
    } catch {
      bc = null;
    }

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', triggerIfIdle);
    window.addEventListener('online', triggerIfIdle);
    window.addEventListener('storage', onStorage);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', triggerIfIdle);
      window.removeEventListener('online', triggerIfIdle);
      window.removeEventListener('storage', onStorage);
      bc?.close();
    };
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

  const handleAuthorizeDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!devicePassword) return;
    setDeviceAuthBusy(true);
    setDeviceAuthError(null);
    try {
      const res = await fetch('/api/public/device-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: devicePassword }),
      });
      const result = await res.json();
      if (!res.ok || !result.ok) {
        setDeviceAuthError(result.error || '密碼驗證失敗');
        return;
      }
      if (result.deviceToken) {
        deviceTokenRef.current = result.deviceToken;
        try {
          window.localStorage.setItem(DEVICE_TOKEN_STORAGE_KEY, result.deviceToken);
        } catch {
          // Ignore storage errors
        }
      }
      setData((prev) => ({ ...prev, deviceAuthorized: true }));
      setDevicePassword('');
      setShowDeviceAuthModal(false);
      setErrorMsg(null);
    } catch {
      setDeviceAuthError('連線異常，請重試');
    } finally {
      setDeviceAuthBusy(false);
    }
  };

  const isDeviceLocked =
    !previewSlug && Boolean(data.requireDeviceAuth) && !data.deviceAuthorized;

  const handleStartSpin = async () => {
    if (!currentCampaign || isSpinning || isRequesting) return;
    if (isDeviceLocked) {
      setDeviceAuthError(null);
      setShowDeviceAuthModal(true);
      return;
    }

    setErrorMsg(null);
    soundEngine.unlock();
    setIsRequesting(true);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (deviceTokenRef.current) {
        headers['x-kiosk-token'] = deviceTokenRef.current;
      }

      const res = await fetch('/api/public/spin', {
        method: 'POST',
        headers,
        body: JSON.stringify({ campaignId: currentCampaign.id }),
      });

      const result = await res.json();
      if (!res.ok || !result.ok) {
        if (res.status === 403 && result.code === 'DEVICE_UNAUTHORIZED') {
          deviceTokenRef.current = '';
          try {
            window.localStorage.removeItem(DEVICE_TOKEN_STORAGE_KEY);
          } catch {
            // Ignore storage errors
          }
          setData((prev) => ({ ...prev, deviceAuthorized: false }));
          setShowDeviceAuthModal(true);
          setIsRequesting(false);
          return;
        }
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
        campaignName: currentCampaign.name,
        tierLabel: currentCampaign.tierLabel,
        createdAt: result.record.createdAt,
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

    const pending = pendingWinRef.current;
    if (pending) {
      const prize = pending.modalData.prize;
      const isRetry = prize.iconKey === 'retry' || prize.label.includes('再轉');

      if (isRetry) {
        soundEngine.playRetryChime();
      } else if (prize.isJackpot) {
        soundEngine.playJackpotFanfare();
      } else {
        soundEngine.playWinFanfare();
      }

      setActiveWinModal(pending.modalData);

      // Persist to local tablet recent history (latest 5 spins) for counter verification
      const localEntry: LocalRecentWinItem = {
        id: pending.modalData.record.id,
        campaignId: pending.campaignId,
        createdAt: pending.createdAt,
        displayTitle: pending.modalData.record.displayTitle,
        campaignName: pending.campaignName,
        tierLabel: pending.tierLabel,
        prizeLabel: prize.label,
        prizeDescription: prize.description,
        prizeIconKey: prize.iconKey,
        prizeColor: prize.color,
        isJackpot: prize.isJackpot,
        spinTimeFormatted: pending.modalData.record.spinTimeFormatted,
      };
      setRecentLocalWins((prev) => {
        const next = [
          localEntry,
          ...prev.filter((item) => item.id !== localEntry.id),
        ].slice(0, 5);
        try {
          window.localStorage.setItem(RECENT_HISTORY_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });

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
    } else {
      soundEngine.playWinFanfare();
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

  const canDrawNow =
    currentCampaign?.canDraw ??
    Boolean(currentCampaign?.prizes.some((p) => p.isAvailable));
  const canSpin =
    Boolean(currentCampaign) &&
    currentCampaign?.status === 'active' &&
    canDrawNow &&
    !isSpinning &&
    !isRequesting &&
    !isDeviceLocked;

  const isButtonInteractive =
    !isSpinning &&
    !isRequesting &&
    (isDeviceLocked ||
      (Boolean(currentCampaign) &&
        currentCampaign?.status === 'active' &&
        canDrawNow));

  const featuredPrizeNames =
    currentCampaign?.prizes.filter((p) => p.isAvailable).map((p) => p.label) ?? [];

  const activeTheme = useMemo(() => {
    if (hasMultiTiers && showTierLobby) {
      return getThemeConfig(data.lobbyThemeId ?? currentCampaign?.themeId);
    }
    return getThemeConfig(currentCampaign?.themeId ?? data.lobbyThemeId);
  }, [hasMultiTiers, showTierLobby, data.lobbyThemeId, currentCampaign?.themeId]);

  const themeCssVars = useMemo(() => getThemeCssVars(activeTheme), [activeTheme]);

  return (
    <div
      className="RS-paddock-bg min-h-dvh flex flex-col justify-between overflow-x-hidden relative"
      style={{
        ...(themeCssVars as React.CSSProperties),
        ...(activeTheme.id !== 'classic'
          ? { background: activeTheme.stage.pageBg }
          : {}),
      }}
    >
      {/* Full-Stage Theme Scenic Backdrop & Ambient Illustrations */}
      <ThemeStageBackdrop themeId={activeTheme.id} />

      {/* Architectural / Themed Header Bar */}
      <header
        className="w-full border-b h-14 sm:h-15 flex items-stretch justify-between shrink-0 z-30"
        style={{
          background: activeTheme.stage.headerBg,
          borderColor: activeTheme.stage.headerBorder,
          color: activeTheme.stage.headerText,
          boxShadow: activeTheme.isFlatPoster
            ? 'none'
            : '0 8px 24px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.14)',
        }}
      >
        <div className="flex items-stretch min-w-0">
          <div
            className="px-4 sm:px-5 flex items-center border-r shrink-0"
            style={{ borderColor: `${activeTheme.stage.headerBorder}66` }}
          >
            <RidersityLogo height={26} />
          </div>

          <div
            className="hidden md:flex items-center gap-3 px-4 font-tech text-[11px] tracking-widest opacity-85"
            style={{ color: activeTheme.stage.headerText }}
          >
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{
                backgroundColor:
                  activeTheme.id === 'lunar-gold' || activeTheme.id === 'valentine-rose'
                    ? '#fde047'
                    : activeTheme.accent.hi,
              }}
            />
            <span>{activeTheme.copy.headerTagline}</span>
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
              className={`px-3 sm:px-3.5 flex items-center gap-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                showTierLobby
                  ? 'text-white'
                  : 'text-[#f2efe9] hover:bg-white/[0.06]'
              }`}
              style={
                showTierLobby
                  ? { backgroundColor: activeTheme.accent.main }
                  : undefined
              }
            >
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
              <span className="whitespace-nowrap">滿額選單</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowRecentHistory(true)}
            className="px-3 sm:px-3.5 flex items-center gap-1.5 text-xs font-bold text-[#d4d0c8] hover:bg-white/[0.06] hover:text-white transition cursor-pointer whitespace-nowrap"
          >
            <History className="w-3.5 h-3.5 text-[#e6b43c] shrink-0" />
            <span className="whitespace-nowrap">紀錄</span>
            {recentLocalWins.length > 0 && (
              <span className="hidden sm:inline-flex items-center justify-center min-w-[18px] h-[18px] rounded-full bg-white/10 px-1 font-tech text-[10px] text-[#f2efe9]">
                {recentLocalWins.length}
              </span>
            )}
          </button>

          {currentCampaign?.rulesText && (
            <button
              type="button"
              onClick={() => setShowRules(true)}
              className="px-3 sm:px-3.5 flex items-center gap-1.5 text-xs font-bold text-[#d4d0c8] hover:bg-white/[0.06] hover:text-white transition cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-[#9c9990] shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">規則</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? '開啟音效' : '關閉音效'}
            className="w-10 sm:w-12 flex items-center justify-center text-[#d4d0c8] hover:bg-white/[0.06] hover:text-white transition cursor-pointer"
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
            className="w-10 sm:w-12 flex items-center justify-center text-[#7c7a72] hover:bg-white/[0.06] hover:text-[#f2efe9] transition"
          >
            <Settings className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* SWITCHER MODE 1: Top Fixed Multi-Tier Quick Switcher Bar */}
      {hasMultiTiers && (
        <nav
          aria-label="滿額活動快速切換列"
          className="w-full border-b px-3 py-2 z-20 shrink-0"
          style={{
            backgroundColor: activeTheme.stage.switcherBarBg,
            borderColor: activeTheme.stage.headerBorder,
            boxShadow: activeTheme.isFlatPoster
              ? 'none'
              : activeTheme.isLightPage
                ? '0 4px 14px rgba(0,0,0,0.06)'
                : '0 8px 20px rgba(0,0,0,0.45)',
          }}
        >
          <div className="max-w-2xl mx-auto overflow-x-auto">
            <div className="w-fit min-w-full flex items-center justify-center gap-2">
              {kioskList.map((tier, idx) => {
                const active = tier.id === currentCampaign?.id && !showTierLobby;
                const tierTheme = getThemeConfig(tier.themeId);
                return (
                  <button
                    key={tier.id}
                    type="button"
                    disabled={isSpinning || isRequesting}
                    onClick={() => handleSelectTier(tier.id)}
                    className={`relative flex-1 min-w-[105px] max-w-[210px] ${
                      activeTheme.button.pillRadius ? 'rounded-xl' : 'rounded-[4px]'
                    } px-3 py-1.5 text-left transition-all cursor-pointer select-none whitespace-nowrap border`}
                    style={
                      active
                        ? {
                            background: tierTheme.button.gradient,
                            color: tierTheme.button.textColor,
                            borderColor: activeTheme.isFlatPoster
                              ? '#ebe1cf'
                              : 'rgba(255,255,255,0.55)',
                            boxShadow: activeTheme.isFlatPoster
                              ? 'none'
                              : `0 3px 0 ${tierTheme.button.ledge}, 0 6px 14px ${tierTheme.button.glow}`,
                          }
                        : activeTheme.isLightPage
                          ? {
                              background: '#ffffff',
                              color: activeTheme.stage.textPrimary,
                              borderColor: `${activeTheme.accent.main}44`,
                            }
                          : {
                              background: activeTheme.panel.bgGradient,
                              color: activeTheme.stage.textPrimary,
                              borderColor: activeTheme.panel.borderColor,
                            }
                    }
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
        {activeTheme.id === 'classic' && (
          <aside className="hidden 2xl:flex w-10 border-r border-white/[0.06] bg-black/25 flex-col items-center justify-between py-6 select-none shrink-0 text-[#66645d]">
            <span className="font-tech text-[10px]">+</span>
            <span className="font-tech text-[10px] tracking-[0.26em] [writing-mode:vertical-rl] rotate-180">
              RIDERSITY MOTORCYCLE SELECT SHOP
            </span>
            <span className="font-tech text-[10px]">+</span>
          </aside>
        )}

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
          <main className="RS-kiosk-stage relative flex-1 flex flex-col items-center justify-between pb-6 sm:pb-8 min-w-0">
            {/* SWITCHER MODE 2: Full-Stage Multi-Tier Entrance Lobby */}
            {hasMultiTiers && showTierLobby && (
              <div
                className="absolute inset-0 z-20 backdrop-blur-md flex flex-col items-center p-4 sm:p-6 overflow-y-auto animate-fadeIn"
                style={{
                  background:
                    activeTheme.id === 'classic'
                      ? activeTheme.stage.lobbyOverlayBg
                      : activeTheme.stage.pageBg,
                }}
              >
                <ThemeStageBackdrop themeId={activeTheme.id} />

                <div className="relative z-10 w-full max-w-4xl mx-auto my-auto">
                  <div className="relative flex flex-col items-center text-center pt-3 sm:pt-4 mb-7">
                    {activeTheme.copy.scriptKicker ? (
                      <span
                        className="font-script -rotate-2 text-3xl sm:text-5xl mb-1"
                        style={{ color: activeTheme.stage.textPrimary }}
                      >
                        {activeTheme.copy.scriptKicker}
                      </span>
                    ) : activeTheme.id === 'classic' ? (
                      <div
                        aria-hidden="true"
                        className="RS-ghost-stroke pointer-events-none absolute -top-1 sm:-top-2 left-1/2 -translate-x-1/2 select-none font-mecha italic font-bold text-5xl sm:text-7xl leading-none tracking-widest whitespace-nowrap"
                      >
                        {activeTheme.copy.lobbyGhost}
                      </div>
                    ) : null}

                    <div
                      className={`relative z-10 inline-flex items-center gap-2 ${
                        activeTheme.button.pillRadius ? 'rounded-full px-4 py-1' : 'rounded-[3px] px-3 py-0.5 font-mecha italic'
                      } font-bold text-xs tracking-[0.16em] shadow-sm mb-2.5`}
                      style={{
                        background: activeTheme.button.gradient,
                        color: activeTheme.button.textColor,
                      }}
                    >
                      {activeTheme.copy.lobbyBadge}
                    </div>
                    <h2
                      className={`relative z-10 text-2xl sm:text-4xl font-black tracking-wide px-2 ${
                        activeTheme.id === 'classic'
                          ? 'RS-silver-3d -skew-x-6'
                          : activeTheme.id === 'lunar-gold'
                            ? 'RS-lunar-3d-title'
                            : ''
                      }`}
                      style={
                        activeTheme.id !== 'classic' && activeTheme.id !== 'lunar-gold'
                          ? { color: activeTheme.stage.textPrimary }
                          : undefined
                      }
                    >
                      請選擇本次消費滿額轉盤
                    </h2>
                    <p
                      className="relative z-10 text-xs sm:text-sm mt-2 font-medium"
                      style={{ color: activeTheme.stage.textSecondary }}
                    >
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
                      const tierTheme = getThemeConfig(tier.themeId);
                      const cardLight = tierTheme.isLightCard;
                      const cardFlat = tierTheme.isFlatPoster;
                      const displayPrizes = tier.prizes.filter(
                        (p) => p.iconKey !== 'retry' && !p.label.includes('再轉')
                      );
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() => handleSelectTier(tier.id)}
                          className={`relative group w-full h-full text-left ${
                            cardFlat
                              ? 'rounded-2xl border-2'
                              : tierTheme.id === 'classic'
                                ? 'RS-metal-panel rounded-lg border'
                                : 'rounded-2xl border-2 shadow-lg'
                          } p-4 lg:p-5 flex flex-col items-stretch justify-start transition-all hover:-translate-y-1 cursor-pointer min-w-0 overflow-hidden`}
                          style={{
                            background: cardLight
                              ? tierTheme.panel.screenBg
                              : tierTheme.panel.bgGradient,
                            borderColor: tierTheme.panel.borderColor,
                          }}
                        >
                          {tierTheme.id !== 'classic' && !cardFlat && (
                            <ThemePanelCorners
                              styleType={tierTheme.panel.cornerStyle}
                              color={
                                cardLight
                                  ? tierTheme.accent.main
                                  : tierTheme.panel.cornerColor
                              }
                              size="sm"
                            />
                          )}

                          {/* Slot 0: Fixed-Height Tier Badge Header (28px) */}
                          <div className="h-7 flex items-center justify-between gap-2 mb-3 shrink-0">
                            <span
                              className="font-tech text-[11px] font-bold tracking-widest whitespace-nowrap"
                              style={{ color: tierTheme.panel.cardTextMuted }}
                            >
                              {`TIER 0${idx + 1}`}
                            </span>
                            <span
                              className={`${
                                tierTheme.button.pillRadius ? 'rounded-full' : 'rounded-[3px] -skew-x-3'
                              } px-2.5 py-0.5 text-[11px] lg:text-xs font-black shadow-sm whitespace-nowrap`}
                              style={{
                                background: tierTheme.button.gradient,
                                color: tierTheme.button.textColor,
                              }}
                            >
                              <MixedMotorsportText text={tier.tierLabel || `級距 ${idx + 1}`} />
                            </span>
                          </div>

                          {/* Slot 1: Single-Line Fixed-Height Title Block — Top-Left Aligned */}
                          <div className="h-7 w-full flex items-center justify-start text-left overflow-hidden mb-1.5 shrink-0">
                            <h3
                              title={tier.name}
                              className={`w-full truncate pr-1 text-[15px] lg:text-[18px] font-black tracking-tight ${
                                tierTheme.id === 'classic' ? '-skew-x-3 text-white' : ''
                              } transition leading-7`}
                              style={
                                tierTheme.id !== 'classic'
                                  ? { color: tierTheme.panel.cardTextPrimary }
                                  : undefined
                              }
                            >
                              <MixedMotorsportText text={tier.name} />
                            </h3>
                          </div>

                          {/* Slot 2: Fixed-Height Description Block — Top-Left Aligned */}
                          <div className="h-[38px] flex items-start justify-start text-left overflow-hidden mb-3.5 shrink-0">
                            <p
                              className="text-xs leading-[18px] line-clamp-2 [overflow-wrap:anywhere]"
                              style={{ color: tierTheme.panel.cardTextMuted }}
                            >
                              {tier.subtitle || ''}
                            </p>
                          </div>

                          {/* Slot 3: Uniform Expandable Rewards Block — Top-Left Aligned */}
                          <div
                            className={`flex-1 min-h-[96px] w-full pt-3 pb-4 border-t flex flex-col items-start justify-start text-left ${
                              cardLight ? 'border-black/10' : 'border-white/10'
                            }`}
                          >
                            <div
                              className="font-tech text-[10px] tracking-wider mb-2 shrink-0"
                              style={{ color: tierTheme.panel.cardTextMuted }}
                            >
                              FEATURED REWARDS
                            </div>
                            <div className="w-full flex flex-wrap content-start items-start justify-start gap-1.5">
                              {displayPrizes.map((p) => {
                                const lightChip = isLightHex(p.color);
                                const soldOut = !p.isAvailable;
                                return (
                                  <span
                                    key={p.id}
                                    className={`max-w-full inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold ${
                                      soldOut
                                        ? cardLight
                                          ? 'bg-black/[0.04] border-black/10 text-black/40'
                                          : 'bg-black/30 border-white/[0.06] text-[#787670]'
                                        : cardLight
                                          ? 'bg-white border-black/12 text-zinc-800 shadow-2xs'
                                          : 'bg-black/45 border-white/15 text-[#f2efe9]'
                                    }`}
                                  >
                                    <span
                                      className={`w-3.5 h-3.5 rounded-[3px] flex items-center justify-center shrink-0 ${
                                        soldOut ? 'opacity-40 grayscale' : ''
                                      }`}
                                      style={{
                                        backgroundColor: lightChip
                                          ? tierTheme.accent.main
                                          : p.color,
                                      }}
                                    >
                                      <PrizeIcon
                                        iconKey={p.iconKey}
                                        size={10}
                                        color="#ffffff"
                                      />
                                    </span>
                                    <span
                                      className={`truncate max-w-[135px] ${
                                        soldOut ? 'line-through' : ''
                                      }`}
                                    >
                                      {p.label}
                                    </span>
                                    {soldOut && (
                                      <span className="rounded bg-red-500/15 border border-red-500/35 px-1 py-0.2 text-[9px] font-black text-red-500 shrink-0 whitespace-nowrap">
                                        已完售
                                      </span>
                                    )}
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                          {/* Slot 4: Aligned Bottom Action Footer */}
                          <div
                            className={`w-full pt-3 border-t flex items-center justify-between text-xs font-black transition shrink-0 ${
                              cardLight ? 'border-black/10' : 'border-white/10'
                            }`}
                            style={{
                              color: cardLight
                                ? tierTheme.accent.main
                                : tierTheme.accent.badgeText,
                            }}
                          >
                            <span className="whitespace-nowrap">
                              {!tier.canDraw
                                ? tier.haltReason === 'NORMAL_DEPLETED'
                                  ? '一般獎已抽完 · 待補貨'
                                  : '本級距獎項已全數抽完'
                                : '進入此級距轉盤'}
                            </span>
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
                          ? 'bg-black/65 text-[#f2efe9]'
                          : 'border-[#3a3935] bg-[#141413] text-[#b8b4aa] hover:border-[#57554f]'
                      }`}
                      style={
                        returnToLobbyAfterWin
                          ? { borderColor: activeTheme.accent.main }
                          : undefined
                      }
                    >
                      <span
                        className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors"
                        style={{
                          backgroundColor: returnToLobbyAfterWin
                            ? activeTheme.accent.main
                            : '#343330',
                        }}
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

            {/* PANE 1: Wheel Stage (Classic CNC Rotor vs 7 Upright Illustrated/Poster Wheels) */}
            <div className="RS-kiosk-wheel-pane relative z-10 w-full flex flex-col items-center justify-center">
              <PartialArcWheel
                prizes={currentCampaign.prizes}
                spinning={isSpinning}
                targetPrizeIndex={targetPrizeIndex}
                spinTriggerId={spinTriggerId}
                onSpinFinish={handleWheelStop}
                onRequestSpin={handleStartSpin}
                canSpin={isButtonInteractive}
                viewMode="partial-arc"
                compactStage={hasMultiTiers}
                themeId={activeTheme.id}
              />
            </div>

            {/* PANE 2: Theme-Tailored Campaign Title Plaque + Leaderboard + Trigger Button */}
            <div className="RS-kiosk-control-pane relative z-10 w-full flex-1 flex flex-col items-center justify-between min-w-0">
              {/* Theme-Tailored Campaign Title Header */}
              {activeTheme.id === 'lunar-gold' ? (
                /* Pin 220676450479228532 Style: Wavy Coral-Red Cloud Plaque + Thick Cream Border + 3D Outlined Title + Overlapping Gold Pill */
                <div className="RS-title-lockup relative w-full max-w-xl mx-auto px-3 sm:px-4 pt-2 pb-3 flex flex-col items-center text-center shrink-0">
                  <div className="relative w-full rounded-[28px] border-[4px] border-[#fff6e5] bg-gradient-to-b from-[#f04432] to-[#cc2316] px-5 pt-3 pb-5 shadow-[0_10px_24px_rgba(185,28,28,0.28)]">
                    <h1 className="RS-lunar-3d-title RS-kiosk-title text-xl sm:text-[30px] font-black tracking-wider leading-tight text-balance [overflow-wrap:anywhere]">
                      <MixedMotorsportText text={currentCampaign.name} />
                    </h1>
                    <div className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 rounded-full border-2 border-[#fff8dc] bg-gradient-to-b from-[#ffe285] to-[#efa019] px-4 py-0.5 text-xs font-black text-[#7c1108] shadow whitespace-nowrap">
                      {currentCampaign.tierLabel
                        ? `${currentCampaign.tierLabel} · ${activeTheme.copy.ribbonSuffix}`
                        : activeTheme.copy.ribbonSuffix}
                    </div>
                  </div>
                  {currentCampaign.subtitle && (
                    <p className="text-xs font-bold text-[#8c1d11] mt-4 max-w-full [overflow-wrap:anywhere] line-clamp-2">
                      {currentCampaign.subtitle}
                    </p>
                  )}
                </div>
              ) : activeTheme.isFlatPoster ? (
                /* Pin 461407924333959245 Style: Cursive "Merry Christmas" + Mustard Subtitle + Bold Flat Cream Headline */
                <div className="RS-title-lockup relative w-full max-w-xl mx-auto px-3 sm:px-4 pt-1 pb-1 flex flex-col items-center text-center shrink-0">
                  <span className="font-script -rotate-3 text-3xl sm:text-4xl text-[#ebe1cf] leading-none mb-1">
                    {activeTheme.copy.scriptKicker}
                  </span>
                  <span className="text-xs font-bold tracking-[0.22em] text-[#d6a85a] mb-1">
                    {currentCampaign.tierLabel || '12.20 - 12.31 · HOLIDAY SPECIAL'}
                  </span>
                  <h1 className="RS-kiosk-title text-2xl sm:text-[32px] font-black tracking-wider text-[#ebe1cf] leading-tight px-2 text-balance [overflow-wrap:anywhere]">
                    {currentCampaign.name}
                  </h1>
                  {currentCampaign.subtitle && (
                    <p className="text-xs text-[#cfa59f] mt-1 max-w-full [overflow-wrap:anywhere] line-clamp-2">
                      {currentCampaign.subtitle}
                    </p>
                  )}
                </div>
              ) : (
                /* Classic Motorsport vs Pastel Valentine / Sunny Summer / Guochao Mid-Autumn / Spooky Halloween / Neon Cyber */
                <div className="RS-title-lockup relative w-full max-w-xl mx-auto px-3 sm:px-4 pt-2 pb-1.5 flex flex-col items-center text-center shrink-0">
                  {activeTheme.id === 'classic' && (
                    <div
                      aria-hidden="true"
                      className="RS-ghost-stroke pointer-events-none absolute inset-x-0 top-0 font-mecha italic font-bold text-4xl sm:text-5xl tracking-[0.18em] leading-none overflow-hidden whitespace-nowrap"
                    >
                      {activeTheme.copy.stageGhost}
                    </div>
                  )}

                  {activeTheme.copy.scriptKicker && (
                    <span
                      className="font-script -rotate-2 text-2xl sm:text-3xl leading-none mb-1"
                      style={{ color: activeTheme.accent.main }}
                    >
                      {activeTheme.copy.scriptKicker}
                    </span>
                  )}

                  <div className="relative flex items-center justify-center gap-3 mb-1">
                    <span
                      className="h-px w-8"
                      style={{
                        backgroundColor: activeTheme.isLightPage
                          ? `${activeTheme.accent.main}44`
                          : 'rgba(255,255,255,0.25)',
                      }}
                    />
                    <span
                      className={`${
                        activeTheme.button.pillRadius
                          ? 'rounded-full px-3.5 py-0.5'
                          : 'rounded-[3px] px-2.5 py-0.5 font-mecha italic'
                      } font-bold text-[11px] tracking-[0.14em] whitespace-nowrap`}
                      style={{
                        background: activeTheme.button.gradient,
                        color: activeTheme.button.textColor,
                        boxShadow: `0 3px 10px ${activeTheme.button.glow}`,
                      }}
                    >
                      {currentCampaign.tierLabel
                        ? `${currentCampaign.tierLabel} · ${activeTheme.copy.ribbonSuffix}`
                        : activeTheme.copy.ribbonSuffix}
                    </span>
                    <span
                      className="h-px w-8"
                      style={{
                        backgroundColor: activeTheme.isLightPage
                          ? `${activeTheme.accent.main}44`
                          : 'rgba(255,255,255,0.25)',
                      }}
                    />
                  </div>

                  <h1
                    className={`RS-kiosk-title relative max-w-full ${
                      activeTheme.id === 'classic'
                        ? 'RS-silver-3d -skew-x-6'
                        : activeTheme.id === 'mid-autumn'
                          ? 'font-serif-tc text-[#fff8dc] drop-shadow-[0_3px_12px_rgba(180,83,9,0.5)]'
                          : ''
                    } text-xl sm:text-[29px] font-black tracking-wide leading-tight px-2 text-balance [overflow-wrap:anywhere]`}
                    style={
                      activeTheme.id !== 'classic' && activeTheme.id !== 'mid-autumn'
                        ? { color: activeTheme.stage.textPrimary }
                        : undefined
                    }
                  >
                    <MixedMotorsportText text={currentCampaign.name} />
                  </h1>

                  {currentCampaign.subtitle && (
                    <p
                      className="relative text-center text-xs mt-0.5 font-bold tracking-wide max-w-full [overflow-wrap:anywhere] line-clamp-2"
                      style={{ color: activeTheme.stage.textSecondary }}
                    >
                      {currentCampaign.subtitle}
                    </p>
                  )}
                </div>
              )}

              {/* Leaderboard / Prize Cabinet */}
              <div className="RS-ticker-slot w-full my-1.5">
                <WinnerTicker
                  items={currentCampaign.recentWins}
                  prizes={currentCampaign.prizes}
                  featuredPrizes={featuredPrizeNames}
                  themeId={activeTheme.id}
                />
              </div>

              {/* Action Trigger Button (Classic Industrial Switch Housing vs Festive Pill / Flat Poster Button) */}
              <div className="RS-spin-lockup w-full max-w-xl mx-auto px-3 sm:px-4 pt-1 flex flex-col items-center gap-1.5 shrink-0">
                {errorMsg && (
                  <div className="w-full flex items-center justify-center gap-2 rounded-lg border border-[#ff3341]/60 bg-[#33080c] px-3.5 py-2 text-xs font-bold text-[#ffd6d9] shadow-lg">
                    <AlertCircle className="w-4 h-4 text-[#ff4d4d] shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div
                  className={
                    activeTheme.id === 'classic'
                      ? 'relative w-full rounded-md border p-2 pb-3'
                      : 'relative w-full'
                  }
                  style={
                    activeTheme.id === 'classic'
                      ? {
                          borderColor: activeTheme.panel.borderColor,
                          background: activeTheme.panel.screenBg,
                          boxShadow:
                            'inset 0 6px 14px rgba(0,0,0,0.88), 0 1px 0 rgba(255,255,255,0.1)',
                        }
                      : undefined
                  }
                >
                  {activeTheme.id === 'classic' && (
                    <ThemePanelCorners
                      styleType="rivets"
                      color="#8c8a82"
                      size="sm"
                    />
                  )}

                  <button
                    type="button"
                    disabled={!isButtonInteractive}
                    onClick={handleStartSpin}
                    className={`group relative w-full ${
                      activeTheme.button.pillRadius
                        ? 'rounded-full py-3.5 px-6'
                        : 'rounded-[5px] px-3 py-3.5'
                    } overflow-hidden transition-all duration-100 select-none whitespace-nowrap ${
                      isDeviceLocked
                        ? 'bg-gradient-to-b from-[#332919] to-[#1e180e] text-[#f3cf7a] cursor-pointer border border-[#e6b43c]/50 shadow-lg hover:brightness-110'
                        : canSpin
                          ? activeTheme.isFlatPoster
                            ? 'cursor-pointer border-2 border-[#ebe1cf] hover:brightness-110 active:translate-y-[2px]'
                            : 'cursor-pointer border-t-2 border-white/60 hover:brightness-105 active:translate-y-[4px]'
                          : 'bg-black/30 text-white/50 border border-white/10 cursor-not-allowed'
                    }`}
                    style={
                      !isDeviceLocked && canSpin
                        ? {
                            background: activeTheme.button.gradient,
                            color: activeTheme.button.textColor,
                            boxShadow: activeTheme.isFlatPoster
                              ? 'none'
                              : `0 6px 0 ${activeTheme.button.ledge}, 0 12px 26px ${activeTheme.button.glow}`,
                          }
                        : undefined
                    }
                  >
                    {canSpin && !activeTheme.isFlatPoster && (
                      <span
                        aria-hidden="true"
                        className="RS-sheen-sweep pointer-events-none absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                      />
                    )}

                    <div className="relative flex items-center justify-between gap-4">
                      <span className="RS-spin-side-deco hidden sm:inline-block font-tech text-[10px] tracking-[0.18em] opacity-85 whitespace-nowrap">
                        {isDeviceLocked
                          ? 'KIOSK // LOCKED'
                          : isSpinning
                            ? 'SPINNING...'
                            : activeTheme.copy.spinLeftDeco}
                      </span>

                      <div className="RS-spin-main-label mx-auto sm:mx-0 flex items-baseline gap-2.5 whitespace-nowrap">
                        {isDeviceLocked ? (
                          <span className="inline-flex items-center gap-2 text-base sm:text-lg font-black tracking-wider whitespace-nowrap">
                            <Lock className="w-4 h-4 shrink-0" />
                            <span>門市櫃檯限定 · 店員點此授權本機</span>
                          </span>
                        ) : isRequesting ? (
                          <span className="inline-flex items-center gap-2 text-lg font-black tracking-wider whitespace-nowrap">
                            <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                            <span>抽獎連線中</span>
                          </span>
                        ) : isSpinning ? (
                          <span className="inline-flex items-center gap-2 text-lg font-black tracking-wider whitespace-nowrap">
                            <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                            <span>好運轉動中...</span>
                          </span>
                        ) : currentCampaign.status === 'paused' ? (
                          <span className="text-lg font-black tracking-wider whitespace-nowrap">
                            本檔活動暫停中
                          </span>
                        ) : currentCampaign.status === 'ended' ? (
                          <span className="text-lg font-black tracking-wider whitespace-nowrap">
                            本檔活動已結束
                          </span>
                        ) : !canDrawNow ? (
                          <span className="text-base sm:text-lg font-black tracking-wider whitespace-nowrap">
                            {currentCampaign.haltReason === 'NORMAL_DEPLETED'
                              ? '一般獎項已抽完 · 請店員補貨'
                              : '本檔獎項已全數抽完'}
                          </span>
                        ) : (
                          <>
                            <span
                              className={`${
                                activeTheme.id === 'classic'
                                  ? 'font-mecha italic'
                                  : ''
                              } font-black text-xl sm:text-2xl tracking-[0.06em]`}
                            >
                              {activeTheme.copy.spinVerb}
                            </span>
                            <span className="inline-block text-base sm:text-xl font-black tracking-widest whitespace-nowrap">
                              {activeTheme.copy.spinLabel}
                            </span>
                          </>
                        )}
                      </div>

                      <span className="RS-spin-side-deco hidden sm:inline-block font-bold text-xs tracking-widest opacity-85 whitespace-nowrap">
                        {isDeviceLocked ? 'AUTH' : activeTheme.copy.spinRightDeco}
                      </span>
                    </div>
                  </button>
                </div>

                {activeTheme.copy.footerQuote && (
                  <div className="text-[10px] font-bold tracking-[0.22em] text-[#ebe1cf]/75 uppercase pt-0.5 text-center">
                    {activeTheme.copy.footerQuote}
                  </div>
                )}
              </div>
            </div>
          </main>
        )}

        {activeTheme.id === 'classic' && (
          <aside className="hidden 2xl:flex w-10 border-l border-white/[0.06] bg-black/25 flex-col items-center justify-between py-6 select-none shrink-0 text-[#66645d]">
            <span className="font-tech text-[10px]">+</span>
            <span className="font-tech text-[10px] tracking-[0.26em] [writing-mode:vertical-rl]">
              SAFETY GEAR // CASUAL RIDING LIFE
            </span>
            <span className="font-tech text-[10px]">+</span>
          </aside>
        )}
      </div>

      <WinningModal
        winData={activeWinModal}
        onClose={handleCloseModal}
        themeId={activeTheme.id}
      />

      {/* Counter Local Recent Spins Lookup Modal (#5) */}
      {showRecentHistory && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="本機近期開獎回看"
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          onClick={() => setShowRecentHistory(false)}
        >
          <div
            className="RS-metal-panel w-full max-w-md rounded-xl border border-[#3c3b36] p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#e6b43c] shrink-0" />
                <h3 className="text-base font-black text-[#f2efe9] whitespace-nowrap">
                  本機近期開獎回看
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRecentHistory(false)}
                className="p-1 text-[#8f8d86] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {recentLocalWins.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#9c9a92]">
                此平板目前尚無近期開獎紀錄
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[60dvh] overflow-y-auto pr-0.5">
                {recentLocalWins.map((item, idx) => {
                  const lightSwatch = isLightHex(item.prizeColor);
                  return (
                    <div
                      key={item.id}
                      className={`rounded-lg border p-3 flex items-center gap-3 ${
                        idx === 0
                          ? 'border-[#e6b43c]/50 bg-[#1a1710]'
                          : 'border-white/10 bg-black/45'
                      }`}
                    >
                      <span
                        className="w-10 h-10 rounded-lg border border-white/20 flex items-center justify-center shrink-0 shadow"
                        style={{ backgroundColor: item.prizeColor }}
                      >
                        <PrizeIcon
                          iconKey={item.prizeIconKey}
                          size={20}
                          color={lightSwatch ? '#111110' : '#ffffff'}
                        />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {idx === 0 && (
                            <span className="rounded bg-[#e6b43c] px-1.5 py-0.5 font-tech text-[10px] font-bold text-black whitespace-nowrap">
                              上一筆
                            </span>
                          )}
                          <span className="text-xs font-black text-[#ffd88a] whitespace-nowrap">
                            {item.displayTitle}
                          </span>
                          {item.tierLabel && (
                            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300 whitespace-nowrap">
                              {item.tierLabel}
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-black text-white truncate mt-0.5">
                          {item.prizeLabel}
                        </div>
                        <div className="text-xs text-[#9c9a92] truncate">
                          {item.prizeDescription}
                        </div>
                      </div>

                      <div className="font-tech text-[11px] text-[#8f8d86] shrink-0 whitespace-nowrap">
                        {item.spinTimeFormatted}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-[#8f8d86]">
              <span>僅顯示本機最近 5 筆結果供現場核對</span>
              <button
                type="button"
                onClick={() => setShowRecentHistory(false)}
                className="rounded-md bg-white/10 hover:bg-white/15 px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap"
              >
                關閉
              </button>
            </div>
          </div>
        </div>
      )}

      {/* One-Time Store Counter Tablet Authorization Modal (#1) */}
      {showDeviceAuthModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="店員授權此櫃檯平板"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          onClick={() => setShowDeviceAuthModal(false)}
        >
          <div
            className="RS-metal-panel w-full max-w-sm rounded-xl border border-[#3c3b36] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <h3 className="text-base font-black text-[#f2efe9] whitespace-nowrap">
                  店員授權此櫃檯平板
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDeviceAuthModal(false)}
                className="p-1 text-[#8f8d86] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#a3a097] leading-relaxed mb-4">
              首次於此平板開啟時，請由門市人員輸入管理密碼完成綁定。授權成功後一年內客人可直接點擊抽獎，無須重複輸入。
            </p>

            <form onSubmit={handleAuthorizeDevice} className="space-y-3.5">
              <input
                type="password"
                autoFocus
                value={devicePassword}
                onChange={(e) => setDevicePassword(e.target.value)}
                placeholder="輸入管理員密碼"
                className="h-11 w-full rounded-lg border border-[#343330] bg-black/60 px-3.5 text-center text-base tracking-[0.25em] text-white focus:border-[#e60012] focus:outline-none"
              />

              {deviceAuthError && (
                <p className="text-xs font-bold text-red-400 text-center">
                  {deviceAuthError}
                </p>
              )}

              <button
                type="submit"
                disabled={deviceAuthBusy || !devicePassword}
                className="h-11 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#e60012] hover:bg-[#ff1a2b] disabled:opacity-40 text-sm font-bold text-white transition cursor-pointer whitespace-nowrap"
              >
                {deviceAuthBusy && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
                <span>確認授權本機</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {showRules && currentCampaign && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="活動規則說明"
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setShowRules(false)}
        >
          <div
            className="RS-metal-panel w-full max-w-md rounded-md border border-[#3c3b36] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span
                  className="w-1.5 h-4"
                  style={{
                    background: `linear-gradient(180deg, ${activeTheme.accent.hi} 0%, ${activeTheme.accent.lo} 100%)`,
                  }}
                />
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
