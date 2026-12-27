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
  ADMIN_MAIN_WINDOW_NAME,
  KIOSK_MAIN_WINDOW_NAME,
  KIOSK_PREVIEW_WINDOW_NAME,
  KIOSK_SYNC_CHANNEL,
  KIOSK_SYNC_STORAGE_KEY,
  focusOrOpenSiblingTab,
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
  const adminWinRef = useRef<Window | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.name = previewSlug ? KIOSK_PREVIEW_WINDOW_NAME : KIOSK_MAIN_WINDOW_NAME;
    }
  }, [previewSlug]);

  const handleOpenOrFocusAdmin = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      const handled = focusOrOpenSiblingTab({
        url: '/admin',
        windowName: ADMIN_MAIN_WINDOW_NAME,
        winRef: adminWinRef,
        matchPathname: (pathname) => pathname.startsWith('/admin'),
      });
      if (handled) {
        e.preventDefault();
      }
    },
    []
  );

  // Track initial app build/deployment version for zero-touch background auto-update
  const loadedVersionRef = useRef<string | undefined>(
    initialData.appVersion || process.env.NEXT_PUBLIC_APP_BUILD_ID
  );
  const [pendingVersionUpdate, setPendingVersionUpdate] = useState<string | null>(
    null
  );

  // Deduplication & adaptive sleep refs to prevent redundant calls and Neon DB overload
  const refreshInFlightRef = useRef(false);
  const lastRefreshAtRef = useRef<number>(0);
  const lastInteractionAtRef = useRef<number>(Date.now());

  const refreshCampaign = useCallback(
    async (overrideToken?: string, force = false) => {
      const now = Date.now();
      if (refreshInFlightRef.current) return;
      if (!force && !overrideToken && now - lastRefreshAtRef.current < 1500) {
        return;
      }
      refreshInFlightRef.current = true;
      lastRefreshAtRef.current = now;
      try {
        const params = new URLSearchParams();
        if (previewSlug) params.set('slug', previewSlug);
        params.set('_t', String(now));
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
      } finally {
        refreshInFlightRef.current = false;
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
    simulated?: boolean;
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

  // Adaptive low-load sync engine:
  // - Same-browser Admin changes sync in 0ms via BroadcastChannel / storage event (deduped).
  // - Active Kiosk polls gently every 45s while recently interacted with.
  // - Enters zero-DB sleep mode after 10 minutes of no touch/interaction so Neon Postgres
  //   cleanly scales to zero overnight; wakes & syncs immediately on the next touch/focus!
  useEffect(() => {
    const IDLE_SLEEP_MS = 10 * 60 * 1000; // 10 minutes -> pause polling & let Neon scale to 0
    const WAKE_SYNC_AGE_MS = 30 * 1000;
    const ACTIVE_POLL_INTERVAL_MS = 45 * 1000;

    const triggerIfIdle = (force = false) => {
      if (!isSpinning && !isRequesting && !activeWinModal) {
        refreshCampaign(undefined, force);
      }
    };

    const markUserActivity = () => {
      const now = Date.now();
      const wasAsleepOrStale =
        now - lastRefreshAtRef.current > WAKE_SYNC_AGE_MS &&
        now - lastInteractionAtRef.current > WAKE_SYNC_AGE_MS;
      lastInteractionAtRef.current = now;
      if (wasAsleepOrStale) {
        triggerIfIdle(false);
      }
    };

    // Preview tabs (/c/[slug]) never run background interval polling
    const intervalId = previewSlug
      ? null
      : setInterval(() => {
          if (
            typeof document !== 'undefined' &&
            document.visibilityState !== 'visible'
          ) {
            return;
          }
          if (Date.now() - lastInteractionAtRef.current > IDLE_SLEEP_MS) {
            return;
          }
          triggerIfIdle(false);
        }, ACTIVE_POLL_INTERVAL_MS);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        lastInteractionAtRef.current = Date.now();
        triggerIfIdle(false);
      }
    };
    const onFocus = () => {
      lastInteractionAtRef.current = Date.now();
      triggerIfIdle(false);
    };
    const onAdminBroadcast = () => {
      triggerIfIdle(true);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === KIOSK_SYNC_STORAGE_KEY) {
        triggerIfIdle(true);
      }
    };

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        bc = new BroadcastChannel(KIOSK_SYNC_CHANNEL);
        bc.onmessage = onAdminBroadcast;
      }
    } catch {
      bc = null;
    }

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onFocus);
    window.addEventListener('storage', onStorage);
    window.addEventListener('pointerdown', markUserActivity, { passive: true });
    window.addEventListener('keydown', markUserActivity, { passive: true });

    return () => {
      if (intervalId) clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onFocus);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pointerdown', markUserActivity);
      window.removeEventListener('keydown', markUserActivity);
      bc?.close();
    };
  }, [isSpinning, isRequesting, activeWinModal, previewSlug, refreshCampaign]);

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

  const isPreviewMode = Boolean(previewSlug);
  const isDeviceLocked =
    !isPreviewMode && Boolean(data.requireDeviceAuth) && !data.deviceAuthorized;

  const handleStartSpin = async () => {
    if (!currentCampaign || isSpinning || isRequesting) return;
    lastInteractionAtRef.current = Date.now();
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
        body: JSON.stringify({
          campaignId: currentCampaign.id,
          ...(isPreviewMode ? { simulate: true } : {}),
        }),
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
        simulated: Boolean(result.simulated),
        modalData,
        tickerItem: result.simulated ? null : tickerItem,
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

      // Pure preview simulation spins never pollute local counter history or live leaderboard
      if (!pending.simulated) {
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
    if (!isPreviewMode) {
      refreshCampaign(undefined, true);
    }
    if (hasMultiTiers && returnToLobbyRef.current && !wasRetry) {
      setShowTierLobby(true);
    }
  };

  const canDrawNow =
    currentCampaign?.canDraw ??
    Boolean(currentCampaign?.prizes.some((p) => p.isAvailable));
  const canSpin =
    Boolean(currentCampaign) &&
    (isPreviewMode || (currentCampaign?.status === 'active' && canDrawNow)) &&
    !isSpinning &&
    !isRequesting &&
    !isDeviceLocked;

  const isButtonInteractive =
    !isSpinning &&
    !isRequesting &&
    (isDeviceLocked ||
      (Boolean(currentCampaign) &&
        (isPreviewMode || (currentCampaign?.status === 'active' && canDrawNow))));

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
        className="w-full border-b h-12 sm:h-15 flex items-stretch justify-between shrink-0 z-30"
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
            className="px-2.5 sm:px-5 flex items-center border-r shrink-0"
            style={{
              borderColor:
                activeTheme.id === 'classic'
                  ? `${activeTheme.stage.headerBorder}66`
                  : 'rgba(255, 255, 255, 0.18)',
            }}
          >
            {activeTheme.id === 'lunar-gold' || activeTheme.id === 'valentine-rose' ? (
              <span className="inline-flex items-center rounded-lg bg-black/35 border border-white/20 px-2 sm:px-2.5 py-0.5 sm:py-1 shadow-inner">
                <RidersityLogo
                  height={22}
                  className="[&_img]:!h-[17px] sm:[&_img]:!h-[22px]"
                />
              </span>
            ) : (
              <RidersityLogo
                height={26}
                className="[&_img]:!h-[19px] sm:[&_img]:!h-[26px]"
              />
            )}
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
            <div className="flex items-center px-2 sm:px-3 min-w-0">
              <span className="rounded bg-gradient-to-b from-[#ff8800] to-[#d94800] text-white px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-[11px] font-black tracking-wide shadow whitespace-nowrap">
                <span className="sm:hidden">試轉模式</span>
                <span className="hidden sm:inline">預覽試轉 · 不扣庫存</span>
              </span>
            </div>
          )}
        </div>

        {/* Tactile Header Controls */}
        <div
          className={`flex items-stretch divide-x border-l shrink-0 ${
            activeTheme.id === 'classic'
              ? 'divide-[#292825] border-[#292825]'
              : 'divide-white/15 border-white/18'
          }`}
        >
          {hasMultiTiers && (
            <button
              type="button"
              disabled={isSpinning || isRequesting}
              onClick={() => setShowTierLobby((v) => !v)}
              className={`px-2.5 sm:px-3.5 flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                showTierLobby
                  ? ''
                  : activeTheme.id === 'classic'
                    ? 'text-[#f2efe9] hover:bg-white/[0.06]'
                    : 'hover:bg-white/15'
              }`}
              style={
                showTierLobby
                  ? activeTheme.id === 'classic'
                    ? { backgroundColor: activeTheme.accent.main, color: '#ffffff' }
                    : {
                        background: activeTheme.button.gradient,
                        color: activeTheme.button.textColor,
                      }
                  : activeTheme.id !== 'classic'
                    ? { color: activeTheme.stage.headerText }
                    : undefined
              }
            >
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden whitespace-nowrap">選單</span>
              <span className="hidden sm:inline whitespace-nowrap">滿額選單</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowRecentHistory(true)}
            className={`px-2.5 sm:px-3.5 flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              activeTheme.id === 'classic'
                ? 'text-[#d4d0c8] hover:bg-white/[0.06] hover:text-white'
                : 'hover:bg-white/15'
            }`}
            style={
              activeTheme.id !== 'classic'
                ? { color: activeTheme.stage.headerText }
                : undefined
            }
          >
            <History
              className="w-3.5 h-3.5 shrink-0"
              style={{
                color:
                  activeTheme.id === 'classic'
                    ? '#e6b43c'
                    : activeTheme.isFlatPoster
                      ? '#d6a85a'
                      : activeTheme.id === 'cyber-neon'
                        ? '#00f5d4'
                        : '#fde047',
              }}
            />
            <span className="whitespace-nowrap">紀錄</span>
            {recentLocalWins.length > 0 && (
              <span
                className={`hidden sm:inline-flex items-center justify-center min-w-[18px] h-[18px] rounded-full px-1 font-tech text-[10px] ${
                  activeTheme.id === 'classic'
                    ? 'bg-white/10 text-[#f2efe9]'
                    : 'bg-white/22 text-white font-bold'
                }`}
              >
                {recentLocalWins.length}
              </span>
            )}
          </button>

          {currentCampaign?.rulesText && (
            <button
              type="button"
              onClick={() => setShowRules(true)}
              aria-label="活動規則"
              className={`w-9 sm:w-auto sm:px-3.5 flex items-center justify-center gap-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                activeTheme.id === 'classic'
                  ? 'text-[#d4d0c8] hover:bg-white/[0.06] hover:text-white'
                  : 'hover:bg-white/15'
              }`}
              style={
                activeTheme.id !== 'classic'
                  ? { color: activeTheme.stage.headerText }
                  : undefined
              }
            >
              <FileText
                className={`w-3.5 h-3.5 shrink-0 ${
                  activeTheme.id === 'classic' ? 'text-[#9c9990]' : 'opacity-85'
                }`}
              />
              <span className="hidden sm:inline whitespace-nowrap">規則</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? '開啟音效' : '關閉音效'}
            className={`w-9 sm:w-12 flex items-center justify-center transition cursor-pointer ${
              activeTheme.id === 'classic'
                ? 'text-[#d4d0c8] hover:bg-white/[0.06] hover:text-white'
                : 'hover:bg-white/15'
            }`}
            style={
              activeTheme.id !== 'classic'
                ? { color: activeTheme.stage.headerText }
                : undefined
            }
          >
            {muted ? (
              <VolumeX
                className={`w-4 h-4 ${
                  activeTheme.id === 'classic' ? 'text-[#66645e]' : 'opacity-50'
                }`}
              />
            ) : (
              <Volume2
                className={`w-4 h-4 ${
                  activeTheme.id === 'classic' ? 'text-[#f2efe9]' : ''
                }`}
              />
            )}
          </button>

          <Link
            href="/admin"
            target={ADMIN_MAIN_WINDOW_NAME}
            onClick={handleOpenOrFocusAdmin}
            aria-label="管理後台"
            className={`w-9 sm:w-12 flex items-center justify-center transition ${
              activeTheme.id === 'classic'
                ? 'text-[#7c7a72] hover:bg-white/[0.06] hover:text-[#f2efe9]'
                : 'opacity-80 hover:opacity-100 hover:bg-white/15'
            }`}
            style={
              activeTheme.id !== 'classic'
                ? { color: activeTheme.stage.headerText }
                : undefined
            }
          >
            <Settings className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* SWITCHER MODE 1: Top Fixed Multi-Tier Quick Switcher Bar */}
      {hasMultiTiers && (
        <nav
          aria-label="滿額活動快速切換列"
          className={`w-full border-b px-2 sm:px-3 py-1.5 sm:py-2 z-20 shrink-0 ${
            activeTheme.id === 'classic' ? '' : 'backdrop-blur-md'
          }`}
          style={{
            backgroundColor:
              activeTheme.id === 'classic'
                ? activeTheme.stage.switcherBarBg
                : activeTheme.isLightPage
                  ? 'rgba(255, 255, 255, 0.62)'
                  : 'rgba(10, 10, 18, 0.52)',
            borderColor:
              activeTheme.id === 'classic'
                ? activeTheme.stage.headerBorder
                : activeTheme.isLightPage
                  ? 'rgba(255, 255, 255, 0.75)'
                  : 'rgba(255, 255, 255, 0.14)',
            boxShadow:
              activeTheme.id === 'classic'
                ? '0 8px 20px rgba(0,0,0,0.45)'
                : '0 8px 24px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.35)',
          }}
        >
          <div className="max-w-2xl mx-auto overflow-x-auto">
            <div className="w-fit min-w-full flex items-center justify-center gap-1.5 sm:gap-2.5 py-0.5">
              {kioskList.map((tier, idx) => {
                const active = tier.id === currentCampaign?.id && !showTierLobby;
                const tierTheme = getThemeConfig(tier.themeId);
                return (
                  <button
                    key={tier.id}
                    type="button"
                    disabled={isSpinning || isRequesting}
                    onClick={() => handleSelectTier(tier.id)}
                    className={`relative flex-1 min-w-[88px] sm:min-w-[105px] max-w-[210px] ${
                      activeTheme.id === 'classic' ? 'rounded-[4px]' : 'rounded-xl'
                    } px-2.5 sm:px-3 py-1 sm:py-1.5 text-left transition-all cursor-pointer select-none whitespace-nowrap border`}
                    style={
                      active
                        ? {
                            background: tierTheme.button.gradient,
                            color: tierTheme.button.textColor,
                            borderColor: 'rgba(255,255,255,0.65)',
                            boxShadow: `0 3px 0 ${tierTheme.button.ledge}, 0 8px 18px ${tierTheme.button.glow}, inset 0 1px 0 rgba(255,255,255,0.55)`,
                          }
                        : activeTheme.isLightPage
                          ? {
                              background: 'rgba(255,255,255,0.88)',
                              color: activeTheme.stage.textPrimary,
                              borderColor: 'rgba(255,255,255,0.95)',
                              boxShadow:
                                '0 3px 0 rgba(0,0,0,0.08), 0 6px 14px rgba(0,0,0,0.06)',
                            }
                          : {
                              background:
                                activeTheme.id === 'classic'
                                  ? activeTheme.panel.bgGradient
                                  : 'rgba(20, 20, 30, 0.72)',
                              color: activeTheme.stage.textPrimary,
                              borderColor: activeTheme.panel.borderColor,
                              boxShadow: '0 3px 0 rgba(0,0,0,0.35)',
                            }
                    }
                  >
                    <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                      <span className="font-mecha italic font-bold text-[9px] sm:text-[10px] tracking-widest opacity-80">
                        {`TIER 0${idx + 1}`}
                      </span>
                      {active && (
                        <span className="w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_6px_#fff]" />
                      )}
                    </div>
                    <div className="text-[11px] sm:text-sm font-black tracking-wide truncate -skew-x-3">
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
                target={ADMIN_MAIN_WINDOW_NAME}
                onClick={handleOpenOrFocusAdmin}
                className="inline-flex items-center justify-center bg-gradient-to-b from-[#ff2938] to-[#c4000f] px-5 py-2.5 text-sm font-bold text-white shadow-lg transition whitespace-nowrap"
              >
                前往管理後台查看狀態
              </Link>
            </div>
          </main>
        ) : !currentCampaign ? (
          <main className="flex-1 flex items-center justify-center p-6 text-center relative z-10">
            <div
              className="rounded-2xl border p-6 sm:p-8 backdrop-blur-xl shadow-2xl"
              style={{
                background: activeTheme.isLightPage
                  ? 'rgba(255,255,255,0.88)'
                  : 'rgba(18,18,24,0.82)',
                borderColor: activeTheme.isLightPage
                  ? 'rgba(255,255,255,0.95)'
                  : activeTheme.panel.borderColor,
              }}
            >
              <p
                className="text-lg font-bold mb-4"
                style={{ color: activeTheme.stage.textPrimary }}
              >
                目前尚無啟用中的抽獎活動
              </p>
              <Link
                href="/admin"
                target={ADMIN_MAIN_WINDOW_NAME}
                onClick={handleOpenOrFocusAdmin}
                className={`inline-flex items-center justify-center px-5 py-2.5 text-sm font-black shadow-lg whitespace-nowrap ${
                  activeTheme.button.pillRadius ? 'rounded-full' : 'rounded-lg'
                }`}
                style={{
                  background: activeTheme.button.gradient,
                  color: activeTheme.button.textColor,
                }}
              >
                前往管理後台建立活動
              </Link>
            </div>
          </main>
        ) : (
          <main className="RS-kiosk-stage relative flex-1 flex flex-col items-center justify-between pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:pb-8 min-w-0">
            {/* SWITCHER MODE 2: Full-Stage Multi-Tier Entrance Lobby (Native single-scroll on mobile, overlay on lg+) */}
            {hasMultiTiers && showTierLobby && (
              <div
                className="flex-1 w-full lg:absolute lg:inset-0 z-20 backdrop-blur-[4px] flex flex-col items-center p-3.5 sm:p-6 lg:overflow-y-auto animate-fadeIn"
                style={{
                  background:
                    activeTheme.id === 'classic'
                      ? activeTheme.stage.lobbyOverlayBg
                      : activeTheme.isLightPage
                        ? 'radial-gradient(ellipse 75% 65% at 50% 45%, rgba(255,255,255,0.58) 0%, rgba(255,248,242,0.32) 100%)'
                        : 'radial-gradient(ellipse 75% 65% at 50% 45%, rgba(12,12,22,0.56) 0%, rgba(6,6,14,0.42) 100%)',
                }}
              >
                <div className="relative z-10 w-full max-w-4xl mx-auto my-auto">
                  <div className="relative flex flex-col items-center text-center pt-1.5 sm:pt-4 mb-4 sm:mb-7">
                    {activeTheme.copy.scriptKicker ? (
                      <span
                        className="font-script -rotate-2 text-2xl sm:text-5xl mb-1"
                        style={{ color: activeTheme.stage.textPrimary }}
                      >
                        {activeTheme.copy.scriptKicker}
                      </span>
                    ) : activeTheme.id === 'classic' ? (
                      <div
                        aria-hidden="true"
                        className="RS-ghost-stroke pointer-events-none absolute -top-1 sm:-top-2 left-1/2 -translate-x-1/2 select-none font-mecha italic font-bold text-4xl sm:text-7xl leading-none tracking-widest whitespace-nowrap"
                      >
                        {activeTheme.copy.lobbyGhost}
                      </div>
                    ) : null}

                    <div
                      className={`relative z-10 inline-flex items-center gap-2 ${
                        activeTheme.button.pillRadius ? 'rounded-full px-3.5 sm:px-4 py-1' : 'rounded-[3px] px-2.5 sm:px-3 py-0.5 font-mecha italic'
                      } font-bold text-[11px] sm:text-xs tracking-[0.14em] sm:tracking-[0.16em] shadow-sm mb-2`}
                      style={{
                        background: activeTheme.button.gradient,
                        color: activeTheme.button.textColor,
                      }}
                    >
                      {activeTheme.copy.lobbyBadge}
                    </div>
                    <h2
                      className={`relative z-10 text-xl sm:text-4xl font-black tracking-wide px-2 ${
                        activeTheme.id === 'classic'
                          ? 'RS-silver-3d -skew-x-6'
                          : activeTheme.id === 'lunar-gold'
                            ? 'RS-lunar-3d-title font-serif-tc'
                            : activeTheme.id === 'winter-alpine' ||
                                activeTheme.id === 'mid-autumn' ||
                                activeTheme.id === 'valentine-rose'
                              ? 'font-serif-tc'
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
                      className="relative z-10 text-[11px] sm:text-sm mt-1.5 sm:mt-2 font-medium"
                      style={{ color: activeTheme.stage.textSecondary }}
                    >
                      點選對應滿額門檻進入抽獎，進入後亦可隨時由上方切換列快速切換
                    </p>
                  </div>

                  <div
                    className={`grid grid-cols-1 items-stretch gap-3 sm:gap-3.5 lg:gap-4 ${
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
                            tierTheme.id === 'classic'
                              ? 'RS-metal-panel rounded-lg border'
                              : 'rounded-2xl border backdrop-blur-xl'
                          } p-3.5 sm:p-4 lg:p-5 flex flex-col items-stretch justify-start transition-all sm:hover:-translate-y-1.5 cursor-pointer min-w-0 overflow-hidden`}
                          style={
                            tierTheme.id === 'classic'
                              ? {
                                  background: tierTheme.panel.bgGradient,
                                  borderColor: tierTheme.panel.borderColor,
                                }
                              : {
                                  background: cardLight
                                    ? 'rgba(255, 253, 250, 0.88)'
                                    : cardFlat
                                      ? 'rgba(74, 14, 19, 0.86)'
                                      : tierTheme.panel.bgGradient,
                                  borderColor: cardLight
                                    ? 'rgba(255, 255, 255, 0.95)'
                                    : tierTheme.panel.borderColor,
                                  boxShadow: cardLight
                                    ? `0 6px 0 ${tierTheme.panel.borderColor}, 0 22px 48px -10px rgba(0,0,0,0.22), inset 0 1.5px 0 #ffffff`
                                    : `0 6px 0 rgba(0,0,0,0.45), 0 24px 50px -10px rgba(0,0,0,0.55), inset 0 1.5px 0 rgba(255,255,255,0.28)`,
                                }
                          }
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
                          <div className="min-h-[20px] md:h-[38px] flex items-start justify-start text-left overflow-hidden mb-2.5 md:mb-3.5 shrink-0">
                            <p
                              className="text-xs leading-[18px] line-clamp-2 [overflow-wrap:anywhere]"
                              style={{ color: tierTheme.panel.cardTextMuted }}
                            >
                              {tier.subtitle || ''}
                            </p>
                          </div>

                          {/* Slot 3: Uniform Expandable Rewards Block — Top-Left Aligned */}
                          <div
                            className={`flex-1 min-h-0 md:min-h-[96px] w-full pt-2.5 md:pt-3 pb-3 md:pb-4 border-t flex flex-col items-start justify-start text-left ${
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
                  <div className="mt-4 sm:mt-6 flex items-center justify-center pb-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={returnToLobbyAfterWin}
                      onClick={() => handleToggleAutoReturn(!returnToLobbyAfterWin)}
                      className={`max-w-full inline-flex items-center gap-2.5 sm:gap-3 ${
                        activeTheme.id === 'classic'
                          ? 'rounded-lg'
                          : 'rounded-2xl sm:rounded-full backdrop-blur-md'
                      } border px-3.5 sm:px-4 py-2 sm:py-2.5 text-[11px] sm:text-xs font-bold transition cursor-pointer select-none text-left ${
                        activeTheme.id === 'classic'
                          ? returnToLobbyAfterWin
                            ? 'bg-black/65 text-[#f2efe9]'
                            : 'border-[#3a3935] bg-[#141413] text-[#b8b4aa] hover:border-[#57554f]'
                          : ''
                      }`}
                      style={
                        activeTheme.id === 'classic'
                          ? returnToLobbyAfterWin
                            ? { borderColor: activeTheme.accent.main }
                            : undefined
                          : activeTheme.isLightPage
                            ? {
                                background: 'rgba(255, 255, 255, 0.88)',
                                color: activeTheme.stage.textPrimary,
                                borderColor: returnToLobbyAfterWin
                                  ? activeTheme.accent.main
                                  : 'rgba(255, 255, 255, 0.95)',
                                boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
                              }
                            : {
                                background: activeTheme.isFlatPoster
                                  ? 'rgba(74, 14, 19, 0.92)'
                                  : 'rgba(14, 16, 32, 0.78)',
                                color: activeTheme.stage.textPrimary,
                                borderColor: returnToLobbyAfterWin
                                  ? activeTheme.panel.borderColor
                                  : 'rgba(255, 255, 255, 0.22)',
                                boxShadow: '0 10px 28px rgba(0,0,0,0.35)',
                              }
                      }
                    >
                      <span
                        className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors"
                        style={{
                          backgroundColor: returnToLobbyAfterWin
                            ? activeTheme.accent.main
                            : activeTheme.isLightPage
                              ? 'rgba(0,0,0,0.2)'
                              : '#343330',
                        }}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                            returnToLobbyAfterWin ? 'translate-x-[18px]' : 'translate-x-[3px]'
                          }`}
                        />
                      </span>
                      <span className="sm:hidden">
                        {returnToLobbyAfterWin
                          ? '每次核銷後：自動回滿額選單'
                          : '每次核銷後：停留於當前轉盤'}
                      </span>
                      <span className="hidden sm:inline">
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
            <div
              className={`RS-kiosk-wheel-pane relative z-10 w-full flex-col items-center justify-center ${
                hasMultiTiers && showTierLobby ? 'hidden lg:flex' : 'flex'
              }`}
            >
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

            {/* PANE 2: 3D Frosted-Glass & Beveled Architectural Console Dock (Themed) vs Classic Arcade Console */}
            <div
              className={`RS-kiosk-control-pane relative z-10 w-full flex-1 flex-col items-center justify-between min-w-0 ${
                activeTheme.id === 'classic' ? '' : 'px-2.5 sm:px-4'
              } ${hasMultiTiers && showTierLobby ? 'hidden lg:flex' : 'flex'}`}
            >
              <div
                className={
                  activeTheme.id === 'classic'
                    ? 'w-full flex-1 min-h-0 flex flex-col items-center justify-between'
                    : 'w-full max-w-xl mx-auto flex-1 min-h-0 flex flex-col items-center justify-between rounded-[20px] sm:rounded-[26px] border ring-1 ring-inset ring-white/25 backdrop-blur-xl py-2.5 sm:py-3.5 px-1 sm:px-2'
                }
                style={
                  activeTheme.id === 'classic'
                    ? undefined
                    : {
                        background: activeTheme.isLightPage
                          ? 'linear-gradient(180deg, rgba(255,255,255,0.78) 0%, rgba(255,250,245,0.64) 100%)'
                          : activeTheme.isFlatPoster
                            ? 'linear-gradient(180deg, rgba(84,17,22,0.82) 0%, rgba(62,11,15,0.76) 100%)'
                            : 'linear-gradient(180deg, rgba(18,24,48,0.76) 0%, rgba(10,14,30,0.68) 100%)',
                        borderColor: activeTheme.isLightPage
                          ? 'rgba(255, 255, 255, 0.92)'
                          : `${activeTheme.panel.borderColor}88`,
                        boxShadow: activeTheme.isLightPage
                          ? '0 24px 55px -12px rgba(70, 25, 20, 0.22), 0 5px 0 rgba(255,255,255,0.65), inset 0 1.5px 0 #ffffff'
                          : '0 28px 60px -12px rgba(0, 0, 0, 0.58), 0 5px 0 rgba(0,0,0,0.35), inset 0 1.5px 0 rgba(255,255,255,0.28)',
                      }
                }
              >
              {/* Theme-Tailored Campaign Title Header */}
              {activeTheme.id === 'lunar-gold' ? (
                /* Pin 220676450479228532 Style: Wavy Coral-Red Cloud Plaque + Thick Cream Border + 3D Outlined Title + Overlapping Gold Pill */
                <div className="RS-title-lockup relative w-full max-w-xl mx-auto px-2 sm:px-4 pt-1 sm:pt-2 pb-2 sm:pb-3 flex flex-col items-center text-center shrink-0">
                  <div className="relative w-full rounded-[22px] sm:rounded-[28px] border-[3px] sm:border-[4px] border-[#fff6e5] bg-gradient-to-b from-[#f04432] to-[#cc2316] px-3.5 sm:px-5 pt-2 sm:pt-3 pb-4 sm:pb-5 shadow-[0_10px_24px_rgba(185,28,28,0.28)]">
                    <h1 className="RS-lunar-3d-title font-serif-tc RS-kiosk-title text-lg sm:text-[30px] font-black tracking-wider leading-tight text-balance [overflow-wrap:anywhere]">
                      <MixedMotorsportText text={currentCampaign.name} />
                    </h1>
                    <div className="absolute -bottom-3 sm:-bottom-3.5 left-1/2 -translate-x-1/2 rounded-full border-2 border-[#fff8dc] bg-gradient-to-b from-[#ffe285] to-[#efa019] px-3 sm:px-4 py-0.5 text-[11px] sm:text-xs font-black text-[#7c1108] shadow whitespace-nowrap">
                      {currentCampaign.tierLabel
                        ? `${currentCampaign.tierLabel} · ${activeTheme.copy.ribbonSuffix}`
                        : activeTheme.copy.ribbonSuffix}
                    </div>
                  </div>
                  {currentCampaign.subtitle && (
                    <p className="text-[11px] sm:text-xs font-bold text-[#8c1d11] mt-3 sm:mt-4 max-w-full [overflow-wrap:anywhere] line-clamp-2">
                      {currentCampaign.subtitle}
                    </p>
                  )}
                </div>
              ) : activeTheme.isFlatPoster ? (
                /* Pin 461407924333959245 Style: Cursive "Merry Christmas" + Mustard Subtitle + Bold Flat Cream Headline */
                <div className="RS-title-lockup relative w-full max-w-xl mx-auto px-2 sm:px-4 pt-0.5 sm:pt-1 pb-1 flex flex-col items-center text-center shrink-0">
                  <span className="font-script -rotate-3 text-2xl sm:text-4xl text-[#ebe1cf] leading-none mb-0.5 sm:mb-1">
                    {activeTheme.copy.scriptKicker}
                  </span>
                  <span className="text-[11px] sm:text-xs font-bold tracking-[0.18em] sm:tracking-[0.22em] text-[#d6a85a] mb-0.5 sm:mb-1">
                    {currentCampaign.tierLabel || '12.20 - 12.31 · HOLIDAY SPECIAL'}
                  </span>
                  <h1 className="RS-kiosk-title font-serif-tc text-xl sm:text-[32px] font-black tracking-wider text-[#ebe1cf] leading-tight px-2 text-balance [overflow-wrap:anywhere]">
                    {currentCampaign.name}
                  </h1>
                  {currentCampaign.subtitle && (
                    <p className="text-[11px] sm:text-xs text-[#cfa59f] mt-0.5 sm:mt-1 max-w-full [overflow-wrap:anywhere] line-clamp-2">
                      {currentCampaign.subtitle}
                    </p>
                  )}
                </div>
              ) : (
                /* Classic Motorsport vs Pastel Valentine / Sunny Summer / Guochao Mid-Autumn / Spooky Halloween / Neon Cyber */
                <div className="RS-title-lockup relative w-full max-w-xl mx-auto px-2 sm:px-4 pt-1 sm:pt-2 pb-1 sm:pb-1.5 flex flex-col items-center text-center shrink-0">
                  {activeTheme.id === 'classic' && (
                    <div
                      aria-hidden="true"
                      className="RS-ghost-stroke pointer-events-none absolute inset-x-0 top-0 font-mecha italic font-bold text-3xl sm:text-5xl tracking-[0.18em] leading-none overflow-hidden whitespace-nowrap"
                    >
                      {activeTheme.copy.stageGhost}
                    </div>
                  )}

                  {activeTheme.copy.scriptKicker && (
                    <span
                      className="font-script -rotate-2 text-xl sm:text-3xl leading-none mb-0.5 sm:mb-1"
                      style={{ color: activeTheme.accent.main }}
                    >
                      {activeTheme.copy.scriptKicker}
                    </span>
                  )}

                  <div className="relative flex items-center justify-center gap-2 sm:gap-3 mb-0.5 sm:mb-1">
                    <span
                      className="h-px w-6 sm:w-8"
                      style={{
                        backgroundColor: activeTheme.isLightPage
                          ? `${activeTheme.accent.main}44`
                          : 'rgba(255,255,255,0.25)',
                      }}
                    />
                    <span
                      className={`${
                        activeTheme.button.pillRadius
                          ? 'rounded-full px-3 sm:px-3.5 py-0.5'
                          : 'rounded-[3px] px-2 sm:px-2.5 py-0.5 font-mecha italic'
                      } font-bold text-[10px] sm:text-[11px] tracking-[0.12em] sm:tracking-[0.14em] whitespace-nowrap`}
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
                      className="h-px w-6 sm:w-8"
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
                          : activeTheme.id === 'valentine-rose'
                            ? 'font-serif-tc drop-shadow-[0_2px_10px_rgba(225,29,72,0.16)]'
                            : ''
                    } text-lg sm:text-[29px] font-black tracking-wide leading-tight px-1.5 sm:px-2 text-balance [overflow-wrap:anywhere]`}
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
                      className="relative text-center text-[11px] sm:text-xs mt-0.5 font-bold tracking-wide max-w-full [overflow-wrap:anywhere] line-clamp-2"
                      style={{ color: activeTheme.stage.textSecondary }}
                    >
                      {currentCampaign.subtitle}
                    </p>
                  )}
                </div>
              )}

              {/* Leaderboard / Prize Cabinet */}
              <div className="RS-ticker-slot w-full my-1 sm:my-1.5">
                <WinnerTicker
                  items={currentCampaign.recentWins}
                  prizes={currentCampaign.prizes}
                  featuredPrizes={featuredPrizeNames}
                  themeId={activeTheme.id}
                />
              </div>

              {/* Action Trigger Button (Classic Industrial Switch Housing vs Festive Pill / Flat Poster Button) */}
              <div className="RS-spin-lockup w-full max-w-xl mx-auto px-2 sm:px-4 pt-0.5 sm:pt-1 flex flex-col items-center gap-1.5 shrink-0">
                {errorMsg && (
                  <div
                    className={`w-full flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold shadow-lg ${
                      activeTheme.isLightPage
                        ? 'border-red-300 bg-[#fff1f2] text-[#9f1239]'
                        : 'border-[#ff3341]/60 bg-[#33080c] text-[#ffd6d9]'
                    }`}
                  >
                    <AlertCircle
                      className={`w-4 h-4 shrink-0 ${
                        activeTheme.isLightPage ? 'text-[#e11d48]' : 'text-[#ff4d4d]'
                      }`}
                    />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div
                  className={
                    activeTheme.id === 'classic'
                      ? 'relative w-full rounded-md border p-2 pb-3'
                      : activeTheme.button.pillRadius
                        ? 'relative w-full rounded-full p-1.5 pb-2.5'
                        : 'relative w-full rounded-xl p-1.5 pb-2.5'
                  }
                  style={
                    activeTheme.id === 'classic'
                      ? {
                          borderColor: activeTheme.panel.borderColor,
                          background: activeTheme.panel.screenBg,
                          boxShadow:
                            'inset 0 6px 14px rgba(0,0,0,0.88), 0 1px 0 rgba(255,255,255,0.1)',
                        }
                      : {
                          background: activeTheme.isLightPage
                            ? 'rgba(0, 0, 0, 0.08)'
                            : 'rgba(0, 0, 0, 0.36)',
                          border: activeTheme.isLightPage
                            ? '1px solid rgba(255,255,255,0.85)'
                            : `1px solid ${activeTheme.panel.borderColor}66`,
                          boxShadow:
                            'inset 0 3px 8px rgba(0,0,0,0.22), 0 1px 0 rgba(255,255,255,0.45)',
                        }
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
                        ? 'rounded-full py-2.5 sm:py-3.5 px-4 sm:px-6'
                        : 'rounded-[5px] px-3 py-2.5 sm:py-3.5'
                    } overflow-hidden transition-all duration-100 select-none whitespace-nowrap ${
                      isDeviceLocked
                        ? activeTheme.id === 'classic'
                          ? 'bg-gradient-to-b from-[#332919] to-[#1e180e] text-[#f3cf7a] cursor-pointer border border-[#e6b43c]/50 shadow-lg hover:brightness-110'
                          : 'cursor-pointer border-t-2 border-white/65 hover:brightness-105'
                        : canSpin
                          ? 'cursor-pointer border-t-2 border-white/65 hover:brightness-105 active:translate-y-[4px]'
                          : activeTheme.isLightPage
                            ? 'bg-black/[0.08] text-black/45 border border-black/10 cursor-not-allowed'
                            : 'bg-black/30 text-white/50 border border-white/10 cursor-not-allowed'
                    }`}
                    style={
                      (canSpin || (isDeviceLocked && activeTheme.id !== 'classic'))
                        ? {
                            background: activeTheme.button.gradient,
                            color: activeTheme.button.textColor,
                            boxShadow: `0 6px 0 ${activeTheme.button.ledge}, 0 14px 28px ${activeTheme.button.glow}, inset 0 1.5px 1px rgba(255,255,255,0.55)`,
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

                      <div className="RS-spin-main-label mx-auto sm:mx-0 flex items-baseline gap-2 sm:gap-2.5 whitespace-nowrap">
                        {isDeviceLocked ? (
                          <span className="inline-flex items-center gap-1.5 sm:gap-2 text-sm sm:text-lg font-black tracking-wide sm:tracking-wider whitespace-nowrap">
                            <Lock className="w-4 h-4 shrink-0" />
                            <span className="sm:hidden">門市限定 · 店員點此授權</span>
                            <span className="hidden sm:inline">
                              門市櫃檯限定 · 店員點此授權本機
                            </span>
                          </span>
                        ) : isRequesting ? (
                          <span className="inline-flex items-center gap-2 text-base sm:text-lg font-black tracking-wider whitespace-nowrap">
                            <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin shrink-0" />
                            <span>抽獎連線中</span>
                          </span>
                        ) : isSpinning ? (
                          <span className="inline-flex items-center gap-2 text-base sm:text-lg font-black tracking-wider whitespace-nowrap">
                            <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin shrink-0" />
                            <span>好運轉動中...</span>
                          </span>
                        ) : !isPreviewMode && currentCampaign.status === 'paused' ? (
                          <span className="text-base sm:text-lg font-black tracking-wider whitespace-nowrap">
                            本檔活動暫停中
                          </span>
                        ) : !isPreviewMode && currentCampaign.status === 'ended' ? (
                          <span className="text-base sm:text-lg font-black tracking-wider whitespace-nowrap">
                            本檔活動已結束
                          </span>
                        ) : !isPreviewMode && !canDrawNow ? (
                          <span className="text-sm sm:text-lg font-black tracking-wide sm:tracking-wider whitespace-nowrap">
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
                              } font-black text-lg sm:text-2xl tracking-[0.06em]`}
                            >
                              {activeTheme.copy.spinVerb}
                            </span>
                            <span className="inline-block text-[15px] sm:text-xl font-black tracking-wider sm:tracking-widest whitespace-nowrap">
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
                  <div
                    className="text-[10px] font-bold tracking-[0.22em] uppercase pt-0.5 text-center opacity-85"
                    style={{ color: activeTheme.stage.textSecondary }}
                  >
                    {activeTheme.copy.footerQuote}
                  </div>
                )}
              </div>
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

      {/* Counter Local Recent Spins Lookup Modal (#5) — 100% Theme-Adaptive */}
      {showRecentHistory && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="本機近期開獎回看"
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          onClick={() => setShowRecentHistory(false)}
        >
          {activeTheme.id === 'classic' ? (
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
                          <div className="sm:hidden font-tech text-[10px] text-[#8f8d86] mt-0.5">
                            {item.spinTimeFormatted}
                          </div>
                        </div>

                        <div className="hidden sm:block font-tech text-[11px] text-[#8f8d86] shrink-0 whitespace-nowrap">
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
          ) : (
            <div
              className="relative w-full max-w-md rounded-2xl border-2 p-4 sm:p-5 overflow-hidden animate-fadeIn"
              style={{
                background: activeTheme.modal.cardSurface,
                borderColor: activeTheme.panel.borderColor,
                boxShadow: activeTheme.isFlatPoster
                  ? '0 24px 60px rgba(0,0,0,0.55)'
                  : `0 30px 75px rgba(0,0,0,0.7), 0 0 36px ${activeTheme.accent.glow}, inset 0 1.5px 0 rgba(255,255,255,0.35)`,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {!activeTheme.isFlatPoster && (
                <ThemePanelCorners
                  styleType={activeTheme.panel.cornerStyle}
                  color={activeTheme.panel.cornerColor}
                  size="sm"
                />
              )}

              <div className="relative flex items-center justify-between pb-3 mb-3 border-b border-white/20">
                <div className="flex items-center gap-2">
                  <History
                    className="w-4 h-4 shrink-0"
                    style={{
                      color: activeTheme.isFlatPoster
                        ? '#d6a85a'
                        : activeTheme.id === 'cyber-neon'
                          ? '#00f5d4'
                          : '#fde047',
                    }}
                  />
                  <h3
                    className="text-base font-black whitespace-nowrap"
                    style={{
                      color: activeTheme.isFlatPoster ? '#ebe1cf' : '#ffffff',
                    }}
                  >
                    本機近期開獎回看
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRecentHistory(false)}
                  aria-label="關閉"
                  className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                className="relative rounded-xl border p-2.5"
                style={{
                  background: activeTheme.panel.screenBg,
                  borderColor: activeTheme.isLightCard
                    ? 'rgba(0,0,0,0.1)'
                    : activeTheme.isFlatPoster
                      ? 'rgba(235,225,207,0.28)'
                      : 'rgba(255,255,255,0.15)',
                  boxShadow: activeTheme.isLightCard
                    ? 'inset 0 3px 10px rgba(0,0,0,0.08)'
                    : 'inset 0 4px 14px rgba(0,0,0,0.45)',
                }}
              >
                {recentLocalWins.length === 0 ? (
                  <div
                    className="py-10 text-center text-xs font-bold"
                    style={{ color: activeTheme.panel.cardTextMuted }}
                  >
                    此平板目前尚無近期開獎紀錄
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[56dvh] overflow-y-auto pr-0.5">
                    {recentLocalWins.map((item, idx) => {
                      const lightSwatch = isLightHex(item.prizeColor);
                      const swatchBg =
                        activeTheme.isLightCard && lightSwatch
                          ? activeTheme.accent.main
                          : item.prizeColor;
                      const swatchIconColor =
                        activeTheme.isLightCard && lightSwatch
                          ? '#ffffff'
                          : lightSwatch
                            ? '#111110'
                            : '#ffffff';
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border p-3 flex items-center gap-3 transition"
                          style={
                            activeTheme.isLightCard
                              ? idx === 0
                                ? {
                                    background: '#ffffff',
                                    borderColor: activeTheme.accent.main,
                                    borderWidth: '1.5px',
                                    boxShadow: '0 4px 14px rgba(0,0,0,0.07)',
                                  }
                                : {
                                    background: 'rgba(255, 255, 255, 0.78)',
                                    borderColor: 'rgba(0, 0, 0, 0.09)',
                                  }
                              : activeTheme.isFlatPoster
                                ? idx === 0
                                  ? {
                                      background: '#3d0b0f',
                                      borderColor: '#d6a85a',
                                    }
                                  : {
                                      background: 'rgba(74, 14, 19, 0.85)',
                                      borderColor: 'rgba(235, 225, 207, 0.2)',
                                    }
                                : idx === 0
                                  ? {
                                      background: 'rgba(255, 255, 255, 0.08)',
                                      borderColor: activeTheme.panel.borderColor,
                                    }
                                  : {
                                      background: 'rgba(0, 0, 0, 0.35)',
                                      borderColor: 'rgba(255, 255, 255, 0.1)',
                                    }
                          }
                        >
                          <span
                            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 shadow-sm ${
                              activeTheme.isLightCard
                                ? 'border-black/12'
                                : 'border-white/20'
                            }`}
                            style={{ backgroundColor: swatchBg }}
                          >
                            <PrizeIcon
                              iconKey={item.prizeIconKey}
                              size={20}
                              color={swatchIconColor}
                            />
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {idx === 0 && (
                                <span
                                  className="rounded-full px-2 py-0.5 text-[10px] font-black whitespace-nowrap shadow-2xs"
                                  style={{
                                    background: activeTheme.button.gradient,
                                    color: activeTheme.button.textColor,
                                  }}
                                >
                                  上一筆
                                </span>
                              )}
                              <span
                                className="text-xs font-black whitespace-nowrap"
                                style={{
                                  color: activeTheme.isLightCard
                                    ? activeTheme.accent.main
                                    : activeTheme.isFlatPoster
                                      ? '#d6a85a'
                                      : activeTheme.accent.badgeText,
                                }}
                              >
                                {item.displayTitle}
                              </span>
                              {item.tierLabel && (
                                <span
                                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                                    activeTheme.isLightCard
                                      ? 'bg-black/[0.06] text-black/70'
                                      : 'bg-white/12 text-white/85'
                                  }`}
                                >
                                  {item.tierLabel}
                                </span>
                              )}
                            </div>
                            <div
                              className="text-sm font-black truncate mt-0.5"
                              style={{ color: activeTheme.panel.cardTextPrimary }}
                            >
                              {item.prizeLabel}
                            </div>
                            <div
                              className="text-xs truncate"
                              style={{ color: activeTheme.panel.cardTextMuted }}
                            >
                              {item.prizeDescription}
                            </div>
                            <div
                              className="sm:hidden font-tech text-[10px] mt-0.5"
                              style={{ color: activeTheme.panel.cardTextMuted }}
                            >
                              {item.spinTimeFormatted}
                            </div>
                          </div>

                          <div
                            className="hidden sm:block font-tech text-[11px] shrink-0 whitespace-nowrap"
                            style={{ color: activeTheme.panel.cardTextMuted }}
                          >
                            {item.spinTimeFormatted}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="relative mt-3.5 pt-3 border-t border-white/20 flex items-center justify-between gap-3 text-[11px]">
                <span
                  className="font-medium"
                  style={{
                    color: activeTheme.isFlatPoster
                      ? 'rgba(235, 225, 207, 0.85)'
                      : 'rgba(255, 255, 255, 0.88)',
                  }}
                >
                  僅顯示本機最近 5 筆結果供現場核對
                </span>
                <button
                  type="button"
                  onClick={() => setShowRecentHistory(false)}
                  className={`${
                    activeTheme.button.pillRadius ? 'rounded-full px-4' : 'rounded-lg px-3.5'
                  } py-1.5 text-xs font-black transition cursor-pointer whitespace-nowrap shadow-md hover:brightness-105`}
                  style={{
                    background: activeTheme.button.gradient,
                    color: activeTheme.button.textColor,
                  }}
                >
                  關閉
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* One-Time Store Counter Tablet Authorization Modal (#1) — 100% Theme-Adaptive */}
      {showDeviceAuthModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="店員授權此櫃檯平板"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          onClick={() => setShowDeviceAuthModal(false)}
        >
          {activeTheme.id === 'classic' ? (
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
          ) : (
            <div
              className="relative w-full max-w-sm rounded-2xl border-2 p-5 overflow-hidden animate-fadeIn"
              style={{
                background: activeTheme.modal.cardSurface,
                borderColor: activeTheme.panel.borderColor,
                boxShadow: activeTheme.isFlatPoster
                  ? '0 24px 60px rgba(0,0,0,0.55)'
                  : `0 30px 75px rgba(0,0,0,0.7), 0 0 36px ${activeTheme.accent.glow}, inset 0 1.5px 0 rgba(255,255,255,0.35)`,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {!activeTheme.isFlatPoster && (
                <ThemePanelCorners
                  styleType={activeTheme.panel.cornerStyle}
                  color={activeTheme.panel.cornerColor}
                  size="sm"
                />
              )}

              <div className="relative flex items-center justify-between pb-3 mb-3.5 border-b border-white/20">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#fde047] shrink-0" />
                  <h3
                    className="text-base font-black whitespace-nowrap"
                    style={{
                      color: activeTheme.isFlatPoster ? '#ebe1cf' : '#ffffff',
                    }}
                  >
                    店員授權此櫃檯平板
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDeviceAuthModal(false)}
                  aria-label="關閉"
                  className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                className="relative rounded-xl border p-4"
                style={{
                  background: activeTheme.panel.screenBg,
                  borderColor: activeTheme.isLightCard
                    ? 'rgba(0,0,0,0.1)'
                    : 'rgba(255,255,255,0.15)',
                }}
              >
                <p
                  className="text-xs leading-relaxed mb-3.5 font-medium"
                  style={{ color: activeTheme.panel.cardTextMuted }}
                >
                  首次於此平板開啟時，請由門市人員輸入管理密碼完成綁定。授權成功後一年內客人可直接點擊抽獎，無須重複輸入。
                </p>

                <form onSubmit={handleAuthorizeDevice} className="space-y-3">
                  <input
                    type="password"
                    autoFocus
                    value={devicePassword}
                    onChange={(e) => setDevicePassword(e.target.value)}
                    placeholder="輸入管理員密碼"
                    className={`h-11 w-full rounded-xl border px-3.5 text-center text-base tracking-[0.25em] focus:outline-none ${
                      activeTheme.isLightCard
                        ? 'border-black/15 bg-white text-zinc-900 placeholder:text-zinc-400'
                        : 'border-white/20 bg-black/45 text-white placeholder:text-white/40'
                    }`}
                  />

                  {deviceAuthError && (
                    <p
                      className={`text-xs font-bold text-center ${
                        activeTheme.isLightCard ? 'text-red-600' : 'text-red-300'
                      }`}
                    >
                      {deviceAuthError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={deviceAuthBusy || !devicePassword}
                    className={`h-11 w-full inline-flex items-center justify-center gap-2 ${
                      activeTheme.button.pillRadius ? 'rounded-full' : 'rounded-xl'
                    } disabled:opacity-45 text-sm font-black transition cursor-pointer whitespace-nowrap shadow-md hover:brightness-105`}
                    style={{
                      background: activeTheme.button.gradient,
                      color: activeTheme.button.textColor,
                    }}
                  >
                    {deviceAuthBusy && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
                    <span>確認授權本機</span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Campaign Rules Modal — 100% Theme-Adaptive */}
      {showRules && currentCampaign && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="活動規則說明"
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          onClick={() => setShowRules(false)}
        >
          {activeTheme.id === 'classic' ? (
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
          ) : (
            <div
              className="relative w-full max-w-md rounded-2xl border-2 p-4 sm:p-5 overflow-hidden animate-fadeIn"
              style={{
                background: activeTheme.modal.cardSurface,
                borderColor: activeTheme.panel.borderColor,
                boxShadow: activeTheme.isFlatPoster
                  ? '0 24px 60px rgba(0,0,0,0.55)'
                  : `0 30px 75px rgba(0,0,0,0.7), 0 0 36px ${activeTheme.accent.glow}, inset 0 1.5px 0 rgba(255,255,255,0.35)`,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {!activeTheme.isFlatPoster && (
                <ThemePanelCorners
                  styleType={activeTheme.panel.cornerStyle}
                  color={activeTheme.panel.cornerColor}
                  size="sm"
                />
              )}

              <div className="relative flex items-center justify-between pb-3 mb-3 border-b border-white/20">
                <div className="flex items-center gap-2">
                  <FileText
                    className="w-4 h-4 shrink-0"
                    style={{
                      color: activeTheme.isFlatPoster
                        ? '#d6a85a'
                        : activeTheme.id === 'cyber-neon'
                          ? '#00f5d4'
                          : '#fde047',
                    }}
                  />
                  <h3
                    className="text-base font-black whitespace-nowrap"
                    style={{
                      color: activeTheme.isFlatPoster ? '#ebe1cf' : '#ffffff',
                    }}
                  >
                    活動規則說明
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRules(false)}
                  aria-label="關閉"
                  className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                className="relative rounded-xl border p-4 max-h-[58dvh] overflow-y-auto"
                style={{
                  background: activeTheme.panel.screenBg,
                  borderColor: activeTheme.isLightCard
                    ? 'rgba(0,0,0,0.1)'
                    : 'rgba(255,255,255,0.15)',
                  boxShadow: activeTheme.isLightCard
                    ? 'inset 0 3px 10px rgba(0,0,0,0.08)'
                    : 'inset 0 4px 14px rgba(0,0,0,0.45)',
                }}
              >
                <p
                  className="text-sm whitespace-pre-line leading-relaxed font-medium"
                  style={{ color: activeTheme.panel.cardTextPrimary }}
                >
                  {currentCampaign.rulesText}
                </p>
              </div>

              <div className="relative mt-3.5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowRules(false)}
                  className={`${
                    activeTheme.button.pillRadius ? 'rounded-full px-5' : 'rounded-lg px-4'
                  } py-1.5 text-xs font-black transition cursor-pointer whitespace-nowrap shadow-md hover:brightness-105`}
                  style={{
                    background: activeTheme.button.gradient,
                    color: activeTheme.button.textColor,
                  }}
                >
                  我知道了
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
