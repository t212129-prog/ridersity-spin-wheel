'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Crown,
  ExternalLink,
  Loader2,
  Lock,
  Moon,
  MoreHorizontal,
  Palette,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Sun,
  Trash2,
} from 'lucide-react';
import { AdminLogsSection } from './AdminSheetsAndLogs';
import { AdminShell, type AdminSection, type AdminSkin } from './admin/AdminShell';
import { StoreSettingsPanel } from './admin/StoreSettingsPanel';
import {
  applyFallbackForSave,
  computePercentStats,
  ensureFallback,
  isNormalPrize,
  round2,
  toPercentDraft,
} from './admin/adminPercent';
import { CustomSelect } from './CustomSelect';
import { isLightHex } from './PartialArcWheel';
import { PRIZE_ICON_OPTIONS, PrizeIcon } from './PrizeIcon';
import { RidersityLogo } from './RidersityLogo';
import { ThemeArtPreviewBanner } from './ThemePanelChrome';
import { WHEEL_COLOR_PRESETS } from '@/lib/default-data';
import { computePrizeProbabilities, isRetryPrizeLike } from '@/lib/probability';
import { KIOSK_THEME_LIST, getThemeConfig } from '@/lib/themes';
import {
  ADMIN_MAIN_WINDOW_NAME,
  KIOSK_MAIN_WINDOW_NAME,
  KIOSK_PREVIEW_WINDOW_NAME,
  KIOSK_SYNC_CHANNEL,
  broadcastKioskSync,
  focusOrOpenSiblingTab,
  reserveOrFocusSiblingTab,
} from '@/lib/version';
import type {
  Campaign,
  CampaignStatus,
  CampaignUpsertInput,
  LobbyThemeSetting,
  PrizeIconKey,
  PrizeInput,
  ThemeId,
} from '@/lib/types';

interface AdminDashboardClientProps {
  initialAuthenticated: boolean;
  initialCampaigns: Campaign[];
  storageMode: 'postgres' | 'local-file' | 'unconfigured-vercel';
  initialRequireDeviceAuth?: boolean;
  initialAutoReturnToLobby?: boolean;
  initialDeviceAuthorized?: boolean;
  initialLobbyThemeSetting?: LobbyThemeSetting;
  initialSelectedCampaignId?: string;
  initialSkin?: AdminSkin;
  initialAppVersion?: string;
}

type OperationalStateKey = 'live' | 'paused' | 'hidden';

function toOperationalStateKey(
  isActive: boolean,
  status: CampaignStatus
): OperationalStateKey {
  if (!isActive) return 'hidden';
  return status === 'active' ? 'live' : 'paused';
}

function pickContrastTextColor(hexBg: string): string {
  return isLightHex(hexBg) ? '#111111' : '#ffffff';
}

function formatPct(pct: number): string {
  const r = round2(pct);
  if (Math.abs(r - Math.round(r)) < 0.005) return String(Math.round(r));
  return r.toFixed(2).replace(/\.?0+$/, '');
}

function parseLocalizedNumber(rawInput: string, allowDecimal: boolean): number | null {
  const halfWidth = rawInput
    .replace(/[\uFF10-\uFF19]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0xfee0)
    )
    .replace(/．/g, '.')
    .trim();
  const cleaned = allowDecimal
    ? halfWidth.replace(/[^\d.]/g, '')
    : halfWidth.replace(/[^\d]/g, '');
  if (cleaned === '' || cleaned === '.') return null;
  const firstDot = cleaned.indexOf('.');
  const normalizedStr =
    firstDot === -1
      ? cleaned
      : cleaned.slice(0, firstDot + 1) +
        cleaned.slice(firstDot + 1).replace(/\./g, '');
  const num = Number(normalizedStr);
  return Number.isFinite(num) ? num : null;
}

interface NumericDraftInputProps {
  value: number;
  allowDecimal?: boolean;
  min?: number;
  max?: number;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  onChange: (next: number) => void;
  onCommit?: (finalVal: number, initialValOnFocus: number) => void;
}

function NumericDraftInput({
  value,
  allowDecimal = false,
  min = 0,
  max,
  placeholder,
  ariaLabel,
  className,
  onChange,
  onCommit,
}: NumericDraftInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const focusedRef = useRef(false);
  const composingRef = useRef(false);
  const focusStartValRef = useRef<number>(value);

  useEffect(() => {
    if (!focusedRef.current && inputRef.current) {
      inputRef.current.value = String(value);
    }
  }, [value]);

  const clamp = (n: number) => {
    const low = Math.max(min, n);
    return typeof max === 'number' ? Math.min(max, low) : low;
  };

  const emitLiveValue = (rawVal: string) => {
    const parsed = parseLocalizedNumber(rawVal, allowDecimal);
    if (parsed !== null) {
      onChange(clamp(parsed));
    }
  };

  const handleBlur = () => {
    focusedRef.current = false;
    composingRef.current = false;
    const rawVal = inputRef.current?.value ?? '';
    const parsed = parseLocalizedNumber(rawVal, allowDecimal);
    const safe = parsed === null ? min : clamp(parsed);
    if (inputRef.current) {
      inputRef.current.value = String(safe);
    }
    onChange(safe);
    onCommit?.(safe, focusStartValRef.current);
  };

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      aria-label={ariaLabel}
      placeholder={placeholder ?? String(min)}
      defaultValue={String(value)}
      onFocus={() => {
        focusedRef.current = true;
        focusStartValRef.current = value;
      }}
      onCompositionStart={() => {
        composingRef.current = true;
      }}
      onCompositionEnd={(e) => {
        composingRef.current = false;
        emitLiveValue(e.currentTarget.value);
      }}
      onChange={(e) => {
        if (composingRef.current) return;
        emitLiveValue(e.currentTarget.value);
      }}
      onBlur={handleBlur}
      className={className}
    />
  );
}

function buildStarterPrizes(themeId: ThemeId = 'classic'): PrizeInput[] {
  const palette = getThemeConfig(themeId).recommendedSlices;
  const pick = (i: number, fallbackBg: string, fallbackText: string) =>
    palette.length > 0
      ? palette[i % palette.length]
      : { bg: fallbackBg, text: fallbackText };

  return [
    {
      sortOrder: 0,
      label: '頭獎好禮',
      description: 'RiderSity 精選騎士裝備頭獎',
      iconKey: 'helmet',
      color: pick(0, '#e60012', '#ffffff').bg,
      textColor: pick(0, '#e60012', '#ffffff').text,
      weight: 4,
      isUnlimited: false,
      totalQty: 3,
      remainingQty: 3,
      showInTicker: true,
      isJackpot: true,
      isFallback: false,
    },
    {
      sortOrder: 1,
      label: '品牌車貼',
      description: 'RiderSity 防水反光車貼組',
      iconKey: 'sparkles',
      color: pick(1, '#f2efe9', '#111111').bg,
      textColor: pick(1, '#f2efe9', '#111111').text,
      weight: 30,
      isUnlimited: true,
      totalQty: 999,
      remainingQty: 999,
      showInTicker: false,
      isJackpot: false,
      isFallback: true,
    },
    {
      sortOrder: 2,
      label: '300元券',
      description: '門市單筆消費 300 元折抵優惠',
      iconKey: 'coupon',
      color: pick(2, '#161615', '#f2efe9').bg,
      textColor: pick(2, '#161615', '#f2efe9').text,
      weight: 16,
      isUnlimited: false,
      totalQty: 30,
      remainingQty: 30,
      showInTicker: true,
      isJackpot: false,
      isFallback: false,
    },
    {
      sortOrder: 3,
      label: '100元券',
      description: '門市全館配件 100 元折抵優惠',
      iconKey: 'cash',
      color: pick(3, '#ff4d00', '#ffffff').bg,
      textColor: pick(3, '#ff4d00', '#ffffff').text,
      weight: 30,
      isUnlimited: false,
      totalQty: 80,
      remainingQty: 80,
      showInTicker: true,
      isJackpot: false,
      isFallback: false,
    },
    {
      sortOrder: 4,
      label: '帽袋好禮',
      description: '騎士刷毛安全帽收納袋',
      iconKey: 'gift',
      color: pick(4, '#f2efe9', '#111111').bg,
      textColor: pick(4, '#f2efe9', '#111111').text,
      weight: 10,
      isUnlimited: false,
      totalQty: 20,
      remainingQty: 20,
      showInTicker: true,
      isJackpot: false,
      isFallback: false,
    },
    {
      sortOrder: 5,
      label: '再轉一次',
      description: '好運加碼！免費再轉一次',
      iconKey: 'retry',
      color: pick(5, '#e6b43c', '#111111').bg,
      textColor: pick(5, '#e6b43c', '#111111').text,
      weight: 10,
      isUnlimited: true,
      totalQty: 999,
      remainingQty: 999,
      showInTicker: false,
      isJackpot: false,
      isFallback: false,
    },
  ];
}

function hasCampaignLowStock(camp: Campaign): boolean {
  return camp.prizes.some((p) => !p.isUnlimited && p.remainingQty <= 0);
}

function statusDotClass(opState: OperationalStateKey): string {
  if (opState === 'live') return 'bg-adm-ok';
  if (opState === 'paused') return 'bg-adm-warn';
  return 'bg-adm-subtle';
}

export function AdminDashboardClient({
  initialAuthenticated,
  initialCampaigns,
  storageMode: initialStorageMode,
  initialRequireDeviceAuth = true,
  initialAutoReturnToLobby = true,
  initialDeviceAuthorized = false,
  initialLobbyThemeSetting = 'auto',
  initialSelectedCampaignId,
  initialSkin = 'dark',
  initialAppVersion = 'dev',
}: AdminDashboardClientProps) {
  const [skin, setSkin] = useState<AdminSkin>(initialSkin);
  const [section, setSection] = useState<AdminSection>('campaigns');
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [requireDeviceAuth, setRequireDeviceAuth] = useState(
    initialRequireDeviceAuth
  );
  const [autoReturnToLobby, setAutoReturnToLobby] = useState(
    initialAutoReturnToLobby
  );
  const [deviceAuthorized, setDeviceAuthorized] = useState(
    initialDeviceAuthorized
  );
  const [deviceSettingBusy, setDeviceSettingBusy] = useState(false);

  const [currentPwdInput, setCurrentPwdInput] = useState('');
  const [newPwdInput, setNewPwdInput] = useState('');
  const [confirmPwdInput, setConfirmPwdInput] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);

  const [storageMode, setStorageMode] = useState(initialStorageMode);
  const [campaigns, setCampaigns] = useState<Campaign[]>(initialCampaigns);
  const initialSelectedCamp =
    (initialSelectedCampaignId
      ? initialCampaigns.find((c) => c.id === initialSelectedCampaignId)
      : null) ??
    initialCampaigns.find((c) => c.isActive) ??
    initialCampaigns[0] ??
    null;

  const initialPercent = useMemo(
    () =>
      toPercentDraft(
        initialSelectedCamp?.prizes.map((p, idx) => ({
          ...p,
          sortOrder: idx,
          stockModified: false,
        })) ?? []
      ),
    // Run strictly once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedCamp?.id ?? ''
  );
  const [expandedPrizeIdx, setExpandedPrizeIdx] = useState<number | null>(null);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const tierInputRef = useRef<HTMLInputElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const kioskWinRef = useRef<Window | null>(null);
  const previewWinRef = useRef<Window | null>(null);

  const selectedCampaign = useMemo(
    () => campaigns.find((c) => c.id === selectedId) ?? campaigns[0] ?? null,
    [campaigns, selectedId]
  );

  const [draftTierLabel, setDraftTierLabel] = useState(
    initialSelectedCamp?.tierLabel ?? ''
  );
  const [draftName, setDraftName] = useState(initialSelectedCamp?.name ?? '');
  const [draftSubtitle, setDraftSubtitle] = useState(
    initialSelectedCamp?.subtitle ?? ''
  );
  const [draftRules, setDraftRules] = useState(
    initialSelectedCamp?.rulesText ?? ''
  );
  const [draftStatus, setDraftStatus] = useState<CampaignStatus>(
    initialSelectedCamp?.status ?? 'active'
  );
  const [draftThemeId, setDraftThemeId] = useState<ThemeId>(
    initialSelectedCamp?.themeId ?? 'classic'
  );
  const [syncThemeSlices, setSyncThemeSlices] = useState(true);
  const [applyingThemeAll, setApplyingThemeAll] = useState(false);
  const [lobbyThemeSetting, setLobbyThemeSetting] = useState<LobbyThemeSetting>(
    initialLobbyThemeSetting
  );
  const [lobbyThemeBusy, setLobbyThemeBusy] = useState(false);
  const [draftPrizes, setDraftPrizes] = useState<PrizeInput[]>(
    initialPercent.prizes
  );
  const [convertedNotice, setConvertedNotice] = useState<boolean>(
    initialPercent.converted
  );

  const [dirty, setDirty] = useState(false);
  const [sheetsUnsaved, setSheetsUnsaved] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const loadedAppVersionRef = useRef<string>(initialAppVersion);
  const lastVersionCheckAtRef = useRef<number>(0);
  const [saving, setSaving] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const busyRef = useRef(false);
  const [toast, setToast] = useState<string | null>(null);

  // Compute active theme + swatches BEFORE any conditional return (Rules of Hooks)
  const activeDraftTheme = getThemeConfig(draftThemeId);
  const mergedColorSwatches = useMemo(() => {
    const seen = new Set<string>();
    const out: Array<{ bg: string; text: string; name: string }> = [];
    for (const s of activeDraftTheme.recommendedSlices) {
      const k = s.bg.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        out.push({ bg: s.bg, text: s.text, name: `${activeDraftTheme.badge}推薦色` });
      }
    }
    for (const preset of WHEEL_COLOR_PRESETS) {
      const k = preset.bg.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        out.push(preset);
      }
    }
    return out;
  }, [activeDraftTheme]);

  const percentStats = useMemo(
    () => computePercentStats(draftPrizes),
    [draftPrizes]
  );

  const normalizedDraftForProb = useMemo(
    () => applyFallbackForSave(draftPrizes),
    [draftPrizes]
  );
  const probBreakdown = useMemo(
    () => computePrizeProbabilities(normalizedDraftForProb),
    [normalizedDraftForProb]
  );

  const needsSave = dirty || convertedNotice;
  const saveFnRef = useRef<() => Promise<Campaign | null>>(async () => null);
  const campaignsRef = useRef(campaigns);
  campaignsRef.current = campaigns;
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const needsSaveRef = useRef(needsSave);
  needsSaveRef.current = needsSave;

  // Toggle light/dark admin skin (per-device cookie, zero flicker on SSR)
  const handleToggleSkin = () => {
    setSkin((prev) => {
      const next: AdminSkin = prev === 'light' ? 'dark' : 'light';
      document.cookie = `rs_admin_skin=${next}; path=/; max-age=31536000; samesite=lax`;
      return next;
    });
  };

  useEffect(() => {
    try {
      const token = window.localStorage.getItem('rs_device_token');
      if (token) setDeviceAuthorized(true);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.name = ADMIN_MAIN_WINDOW_NAME;
    }
  }, []);

  useEffect(() => {
    if (!moreMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [moreMenuOpen]);

  useEffect(() => {
    if (!dirty && !sheetsUnsaved) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty, sheetsUnsaved]);

  useEffect(() => {
    const checkVersion = async (force = false) => {
      const now = Date.now();
      if (!force && now - lastVersionCheckAtRef.current < 30_000) return;
      lastVersionCheckAtRef.current = now;
      try {
        const res = await fetch(`/api/version?_t=${now}`, { cache: 'no-store' });
        if (!res.ok) return;
        const payload = (await res.json()) as { appVersion?: string };
        const remoteVer = payload.appVersion;
        if (
          remoteVer &&
          remoteVer !== 'dev' &&
          loadedAppVersionRef.current !== 'dev' &&
          remoteVer !== loadedAppVersionRef.current
        ) {
          setUpdateAvailable(true);
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const onFocus = () => {
      if (document.visibilityState === 'visible') {
        void checkVersion(false);
      }
    };

    const isChunkError = (msg: string) =>
      /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module/i.test(
        msg
      );
    const onWindowError = (e: ErrorEvent) => {
      if (isChunkError(String(e.message || ''))) {
        setUpdateAvailable(true);
      }
    };
    const onUnhandledRejection = (e: PromiseRejectionEvent) => {
      const reasonMsg =
        e.reason instanceof Error ? e.reason.message : String(e.reason ?? '');
      if (isChunkError(reasonMsg)) {
        setUpdateAvailable(true);
      }
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkVersion(true);
      }
    }, 180_000);

    document.addEventListener('visibilitychange', onFocus);
    window.addEventListener('focus', onFocus);
    window.addEventListener('error', onWindowError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onFocus);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
    broadcastKioskSync();
  };

  const loadCampaignIntoDraft = (camp: Campaign | null) => {
    if (!camp) return;
    const convertedDraft = toPercentDraft(
      camp.prizes.map((p, idx) => ({
        ...p,
        sortOrder: idx,
        stockModified: false,
      }))
    );
    setSelectedId(camp.id);
    setDraftTierLabel(camp.tierLabel ?? '');
    setDraftName(camp.name);
    setDraftSubtitle(camp.subtitle);
    setDraftRules(camp.rulesText);
    setDraftStatus(camp.status);
    setDraftThemeId(camp.themeId ?? 'classic');
    setDraftPrizes(convertedDraft.prizes);
    setConvertedNotice(convertedDraft.converted);
    setExpandedPrizeIdx(null);
    setMoreMenuOpen(false);
    setDirty(false);
  };

  const reloadCampaigns = async (
    preferId?: string,
    options?: { preserveDraft?: boolean }
  ) => {
    const res = await fetch('/api/admin/campaigns', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (
      typeof data.appVersion === 'string' &&
      data.appVersion !== 'dev' &&
      loadedAppVersionRef.current !== 'dev' &&
      data.appVersion !== loadedAppVersionRef.current
    ) {
      setUpdateAvailable(true);
    }
    const rawList = (data.campaigns ?? []) as Campaign[];
    const seen = new Set<string>();
    const list = rawList.filter((c) => {
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
    setCampaigns(list);
    if (data.storageMode) setStorageMode(data.storageMode);
    if (typeof data.requireDeviceAuth === 'boolean') {
      setRequireDeviceAuth(data.requireDeviceAuth);
    }
    if (typeof data.autoReturnToLobby === 'boolean') {
      setAutoReturnToLobby(data.autoReturnToLobby);
    }
    if (
      typeof data.lobbyThemeSetting === 'string' &&
      (data.lobbyThemeSetting === 'auto' ||
        KIOSK_THEME_LIST.some((t) => t.id === data.lobbyThemeSetting))
    ) {
      setLobbyThemeSetting(data.lobbyThemeSetting as LobbyThemeSetting);
    }
    const targetId = preferId ?? selectedId;
    const nextCamp =
      list.find((c) => c.id === targetId) ??
      list.find((c) => c.isActive) ??
      list[0] ??
      null;

    if (options?.preserveDraft && dirty && nextCamp && nextCamp.id === selectedId) {
      const livePrizeMap = new Map(nextCamp.prizes.map((p) => [p.id, p]));
      setDraftPrizes((prev) =>
        prev.map((item) => {
          if (item.stockModified || !item.id) return item;
          const live = livePrizeMap.get(item.id);
          if (!live) return item;
          return {
            ...item,
            isUnlimited: live.isUnlimited,
            totalQty: live.totalQty,
            remainingQty: live.remainingQty,
          };
        })
      );
      return;
    }

    loadCampaignIntoDraft(nextCamp);
  };

  const handleToggleAutoReturnToLobby = async () => {
    setDeviceSettingBusy(true);
    try {
      const nextVal = !autoReturnToLobby;
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ autoReturnToLobby: nextVal }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '更新核銷後回選單設定失敗');
        return;
      }
      setAutoReturnToLobby(Boolean(data.autoReturnToLobby));
      showToast(
        data.autoReturnToLobby
          ? '已開啟：核銷後自動回滿額選單'
          : '已關閉：核銷後停留同一轉盤'
      );
    } finally {
      setDeviceSettingBusy(false);
    }
  };

  const handleToggleRequireDeviceAuth = async () => {
    setDeviceSettingBusy(true);
    try {
      const nextVal = !requireDeviceAuth;
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requireDeviceAuth: nextVal }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '更新設備鎖設定失敗');
        return;
      }
      setRequireDeviceAuth(Boolean(data.requireDeviceAuth));
      showToast(data.requireDeviceAuth ? '已開啟設備鎖' : '已關閉設備鎖');
    } finally {
      setDeviceSettingBusy(false);
    }
  };

  const handleToggleThisDeviceAuth = async () => {
    setDeviceSettingBusy(true);
    try {
      const shouldAuthorize = !deviceAuthorized;
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ authorizeThisDevice: shouldAuthorize }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '更新本機授權失敗');
        return;
      }
      if (shouldAuthorize && data.deviceToken) {
        try {
          window.localStorage.setItem('rs_device_token', data.deviceToken);
        } catch {
          // Ignore storage errors
        }
        setDeviceAuthorized(true);
        showToast('已授權本機為櫃檯機');
      } else {
        try {
          window.localStorage.removeItem('rs_device_token');
        } catch {
          // Ignore storage errors
        }
        setDeviceAuthorized(false);
        showToast('已取消本機櫃檯授權');
      }
    } finally {
      setDeviceSettingBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || '密碼驗證失敗');
        return;
      }
      setAuthenticated(true);
      setPasswordInput('');
      await reloadCampaigns(initialSelectedCampaignId);
    } catch {
      setAuthError('連線異常，請重試');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSectionChange = (next: AdminSection) => {
    if (next === section) return;
    if (
      section === 'settings' &&
      sheetsUnsaved &&
      !confirm('Google 試算表同步網址尚未按「儲存並套用全部檔期」，確定要離開嗎？')
    ) {
      return;
    }
    if (section === 'settings') {
      setSheetsUnsaved(false);
    }
    setSection(next);
  };

  const handleReloadForNewVersion = () => {
    if (
      (dirty || sheetsUnsaved) &&
      !confirm('目前尚有未儲存的設定變更，重新整理將放棄未儲存內容，確定立即重新整理嗎？')
    ) {
      return;
    }
    window.location.reload();
  };

  const handleLogout = async () => {
    if (
      (dirty || sheetsUnsaved) &&
      !confirm('目前尚有未儲存的變更，確定要直接登出嗎？')
    ) {
      return;
    }
    await fetch('/api/admin/auth', { method: 'DELETE' });
    setAuthenticated(false);
  };

  const handleOpenOrFocusKiosk = async (
    e: React.MouseEvent<HTMLAnchorElement>
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    if (authenticated && needsSave && selectedCampaign) {
      if (percentStats.over || percentStats.mismatch) {
        e.preventDefault();
        if (
          !confirm(
            '目前編輯中的活動機率合計異常而無法自動儲存，確定要以上次已儲存的設定開啟櫃檯頁嗎？'
          )
        ) {
          return;
        }
        focusOrOpenSiblingTab({
          url: '/',
          windowName: KIOSK_MAIN_WINDOW_NAME,
          winRef: kioskWinRef,
          matchPathname: (pathname) => pathname === '/',
        });
        return;
      }
      if (!saving) {
        e.preventDefault();
        const { win, isBlankNewTab } = reserveOrFocusSiblingTab({
          windowName: KIOSK_MAIN_WINDOW_NAME,
          winRef: kioskWinRef,
          matchPathname: (pathname) => pathname === '/',
          loadingText: '正在儲存最新設定並開啟櫃檯畫面...',
        });
        const saved = await handleSaveCampaign();
        if (saved && win && !win.closed) {
          try {
            if (win.location.pathname !== '/') {
              win.location.replace('/');
            }
            win.focus();
          } catch {
            window.open('/', KIOSK_MAIN_WINDOW_NAME);
          }
        } else if (!saved && isBlankNewTab && win && !win.closed) {
          win.close();
        }
        return;
      }
    }

    broadcastKioskSync();
    const handled = focusOrOpenSiblingTab({
      url: '/',
      windowName: KIOSK_MAIN_WINDOW_NAME,
      winRef: kioskWinRef,
      matchPathname: (pathname) => pathname === '/',
    });
    if (handled) {
      e.preventDefault();
    }
  };

  const handleOpenOrFocusPreview = async (
    e: React.MouseEvent<HTMLAnchorElement>,
    slug: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    if (authenticated && needsSave && selectedCampaign) {
      e.preventDefault();
      if (percentStats.over || percentStats.mismatch) {
        alert('目前獎項機率合計超過或未達 100%，請先修正機率設定後再試轉。');
        return;
      }
      if (saving) return;

      const { win, isBlankNewTab } = reserveOrFocusSiblingTab({
        windowName: KIOSK_PREVIEW_WINDOW_NAME,
        winRef: previewWinRef,
        matchPathname: (pathname) => pathname.startsWith('/c/'),
        loadingText: '正在儲存最新設定並載入試轉畫面...',
      });
      const saved = await handleSaveCampaign();
      if (saved && win && !win.closed) {
        const targetPath = `/c/${saved.slug}`;
        try {
          win.location.replace(targetPath);
          win.focus();
        } catch {
          window.open(targetPath, KIOSK_PREVIEW_WINDOW_NAME);
        }
      } else if (!saved && isBlankNewTab && win && !win.closed) {
        win.close();
      }
      return;
    }

    const targetPath = `/c/${slug}`;
    const handled = focusOrOpenSiblingTab({
      url: targetPath,
      windowName: KIOSK_PREVIEW_WINDOW_NAME,
      winRef: previewWinRef,
      matchPathname: (pathname) => pathname === targetPath,
    });
    if (handled) {
      e.preventDefault();
    }
  };

  const handleChangeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError(null);
    const trimmedNew = newPwdInput.trim();
    if (!currentPwdInput) {
      setPwdError('請輸入目前管理員密碼');
      return;
    }
    if (trimmedNew.length < 4) {
      setPwdError('新密碼長度至少需 4 個字元');
      return;
    }
    if (trimmedNew !== confirmPwdInput.trim()) {
      setPwdError('兩次輸入的新密碼不一致');
      return;
    }

    setPwdSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: currentPwdInput,
          newPassword: trimmedNew,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setPwdError(data.error || '更新密碼失敗');
        return;
      }
      setCurrentPwdInput('');
      setNewPwdInput('');
      setConfirmPwdInput('');
      showToast('管理員密碼已更新生效');
    } catch {
      setPwdError('連線異常，請重試');
    } finally {
      setPwdSaving(false);
    }
  };

  const handleSelectCampaign = (camp: Campaign) => {
    if (camp.id === selectedCampaign?.id) return;
    if (
      dirty &&
      !confirm('目前編輯中的活動尚有未儲存變更，確定放棄並切換檔期嗎？')
    ) {
      return;
    }
    loadCampaignIntoDraft(camp);
  };

  const updatePrizeField = <K extends keyof PrizeInput>(
    index: number,
    key: K,
    value: PrizeInput[K]
  ) => {
    const touchesStock =
      key === 'remainingQty' || key === 'totalQty' || key === 'isUnlimited';
    setDraftPrizes((prev) => {
      const mapped = prev.map((item, idx) => {
        if (idx !== index) return item;
        const nextItem: PrizeInput = {
          ...item,
          [key]: value,
          ...(touchesStock ? { stockModified: true } : {}),
        };
        if (
          isRetryPrizeLike({
            label: nextItem.label,
            iconKey: nextItem.iconKey,
            isJackpot: false,
          })
        ) {
          nextItem.isJackpot = false;
        }
        return nextItem;
      });
      return ensureFallback(mapped);
    });
    setDirty(true);
  };

  const handleSetFallbackPrize = (index: number) => {
    setDraftPrizes((prev) => {
      const target = prev[index];
      if (!target || !isNormalPrize(target)) return prev;
      const stats = computePercentStats(prev);
      if (stats.fallbackIndex === index) return prev;
      return prev.map((p, i) => {
        if (i === stats.fallbackIndex) {
          return { ...p, weight: stats.fallbackPct, isFallback: false };
        }
        if (i === index) {
          return { ...p, isFallback: true };
        }
        return { ...p, isFallback: false };
      });
    });
    setDirty(true);
  };

  const syncTotalQtyFloor = (index: number, committedRem: number) => {
    setDraftPrizes((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        if (committedRem > item.totalQty) {
          return { ...item, totalQty: committedRem, stockModified: true };
        }
        return item;
      })
    );
  };

  const handleCommitTotalQty = (
    index: number,
    committedTotal: number,
    initialTotalOnFocus?: number
  ) => {
    setDraftPrizes((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const safeTotal = Math.max(1, committedTotal);
        const prevTotal =
          typeof initialTotalOnFocus === 'number' && initialTotalOnFocus >= 1
            ? initialTotalOnFocus
            : item.totalQty;
        const addedDelta = safeTotal - prevTotal;
        const nextRem =
          addedDelta > 0
            ? Math.min(safeTotal, Math.max(0, item.remainingQty + addedDelta))
            : Math.min(item.remainingQty, safeTotal);
        return {
          ...item,
          totalQty: safeTotal,
          remainingQty: nextRem,
          stockModified: true,
        };
      })
    );
    setDirty(true);
  };

  const handleRefillSinglePrize = (index: number) => {
    setDraftPrizes((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? { ...item, remainingQty: item.totalQty, stockModified: true }
          : item
      )
    );
    setDirty(true);
  };

  const handleRefillAllStock = () => {
    setDraftPrizes((prev) =>
      prev.map((p) => ({
        ...p,
        remainingQty: p.totalQty,
        stockModified: true,
      }))
    );
    setDirty(true);
    showToast('已補滿本檔庫存（按儲存後生效）');
  };

  const handleAddPrize = () => {
    const themeSlices = activeDraftTheme.recommendedSlices;
    const preset =
      themeSlices.length > 0
        ? themeSlices[draftPrizes.length % themeSlices.length]
        : WHEEL_COLOR_PRESETS[draftPrizes.length % WHEEL_COLOR_PRESETS.length];
    const newIndex = draftPrizes.length;
    setDraftPrizes((prev) =>
      ensureFallback([
        ...prev,
        {
          id: `temp_${Date.now()}`,
          sortOrder: prev.length,
          label: `獎項${prev.length + 1}`,
          description: `門市專屬好禮 ${prev.length + 1}`,
          iconKey: 'gift',
          color: preset.bg,
          textColor: preset.text,
          weight: 0,
          isUnlimited: false,
          totalQty: 10,
          remainingQty: 10,
          showInTicker: true,
          isJackpot: false,
          isFallback: false,
          stockModified: true,
        },
      ])
    );
    setExpandedPrizeIdx(newIndex);
    setDirty(true);
  };

  const handleDuplicatePrize = (index: number) => {
    const src = draftPrizes[index];
    if (!src) return;
    const baseLabel = (src.label || `獎項${index + 1}`).trim();
    const dupLabel =
      baseLabel.length <= 11 ? `${baseLabel}副本` : baseLabel.slice(0, 14);
    const insertIdx = index + 1;
    setDraftPrizes((prev) => {
      const next = [...prev];
      next.splice(insertIdx, 0, {
        ...src,
        id: `temp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        label: dupLabel,
        weight: 0,
        isFallback: false,
        remainingQty: src.isUnlimited ? 999 : src.totalQty,
        stockModified: true,
      });
      return ensureFallback(next.map((p, idx) => ({ ...p, sortOrder: idx })));
    });
    setExpandedPrizeIdx(insertIdx);
    setDirty(true);
  };

  const handleMovePrize = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= draftPrizes.length) return;
    setDraftPrizes((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy.map((p, idx) => ({ ...p, sortOrder: idx }));
    });
    if (expandedPrizeIdx === index) setExpandedPrizeIdx(target);
    else if (expandedPrizeIdx === target) setExpandedPrizeIdx(index);
    setDirty(true);
  };

  const handleRemovePrize = (index: number) => {
    if (draftPrizes.length <= 2) {
      alert('轉盤至少需保留 2 個獎項');
      return;
    }
    setDraftPrizes((prev) =>
      ensureFallback(
        prev
          .filter((_, idx) => idx !== index)
          .map((p, idx) => ({ ...p, sortOrder: idx }))
      )
    );
    setExpandedPrizeIdx(null);
    setDirty(true);
  };

  const applySlicesForTheme = (nextThemeId: ThemeId) => {
    const palette = getThemeConfig(nextThemeId).recommendedSlices;
    if (!palette.length) return;
    setDraftPrizes((prev) =>
      prev.map((p, idx) => {
        const swatch = palette[idx % palette.length];
        return { ...p, color: swatch.bg, textColor: swatch.text };
      })
    );
  };

  const handleSelectDraftTheme = (nextThemeId: ThemeId) => {
    setDraftThemeId(nextThemeId);
    if (syncThemeSlices) {
      applySlicesForTheme(nextThemeId);
    }
    setDirty(true);
  };

  const handleApplyRecommendedThemeSlices = () => {
    applySlicesForTheme(draftThemeId);
    setDirty(true);
    showToast(`已套用「${activeDraftTheme.name}」扇形配色（按儲存後生效）`);
  };

  const handleApplyThemeToAllCampaigns = async (themeId: ThemeId) => {
    if (applyingThemeAll) return;
    setApplyingThemeAll(true);
    const chosenTheme = getThemeConfig(themeId);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applyThemeToAll: themeId,
          syncSliceColors: syncThemeSlices,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        alert(data.error || '全館套用主題失敗');
        return;
      }
      setDraftThemeId(themeId);
      if (syncThemeSlices) {
        applySlicesForTheme(themeId);
      }
      await reloadCampaigns(selectedCampaign?.id, {
        preserveDraft: dirty,
      });
      showToast(
        dirty
          ? `全館已換膚為「${chosenTheme.name}」（本檔其他修改已保留）`
          : `全館所有檔期已切換為「${chosenTheme.name}」`
      );
    } finally {
      setApplyingThemeAll(false);
    }
  };

  const handleUpdateLobbyThemeSetting = async (nextSetting: LobbyThemeSetting) => {
    setLobbyThemeBusy(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lobbyThemeSetting: nextSetting }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        alert(data.error || '儲存滿額大廳主題失敗');
        return;
      }
      setLobbyThemeSetting(data.lobbyThemeSetting as LobbyThemeSetting);
      const chosenTheme =
        nextSetting === 'auto' ? null : getThemeConfig(nextSetting);
      showToast(
        chosenTheme
          ? `滿額大廳主題已設為「${chosenTheme.name}」`
          : '滿額大廳已設為自動跟隨首檔'
      );
    } finally {
      setLobbyThemeBusy(false);
    }
  };

  const handleSaveCampaign = async (): Promise<Campaign | null> => {
    if (!selectedCampaign) return null;
    if (percentStats.over || percentStats.mismatch) return null;
    setSaving(true);
    try {
      const savedPrizes = applyFallbackForSave(draftPrizes);
      const payload: CampaignUpsertInput = {
        tierLabel: draftTierLabel,
        name: draftName,
        subtitle: draftSubtitle,
        rulesText: draftRules,
        status: draftStatus,
        themeId: draftThemeId,
        // Keep store-wide Sheets URL from live campaign record to avoid overwriting Store Settings updates
        sheetWebhookUrl: selectedCampaign.sheetWebhookUrl,
        prizes: savedPrizes.map((p, idx) => {
          const safeTotal = Math.max(1, Math.floor(Number(p.totalQty) || 1));
          const safeRem = Math.min(
            safeTotal,
            Math.max(0, Math.floor(Number(p.remainingQty) || 0))
          );
          return {
            ...p,
            sortOrder: idx,
            totalQty: safeTotal,
            remainingQty: safeRem,
          };
        }),
      };

      const res = await fetch(`/api/admin/campaigns/${selectedCampaign.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '儲存失敗');
        return null;
      }
      const savedCampaign = (data.campaign as Campaign | undefined) ?? selectedCampaign;
      await reloadCampaigns(savedCampaign.id);
      setConvertedNotice(false);
      showToast('設定已儲存生效');
      return savedCampaign;
    } finally {
      setSaving(false);
    }
  };

  saveFnRef.current = handleSaveCampaign;

  useEffect(() => {
    if (!authenticated) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (needsSaveRef.current && !saving) {
          void saveFnRef.current();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authenticated, saving]);

  useEffect(() => {
    if (!authenticated) return;
    const focusCampaignFromKiosk = (campId?: string) => {
      if (!campId || campId === selectedIdRef.current) return;
      const target = campaignsRef.current.find((c) => c.id === campId);
      if (!target) return;
      if (dirtyRef.current) {
        setToast(
          `櫃檯目前位於「${target.tierLabel || target.name}」（本頁有未儲存修改）`
        );
        setTimeout(() => setToast(null), 3200);
        return;
      }
      loadCampaignIntoDraft(target);
      setSection('campaigns');
      setToast(`已定位至櫃檯活動「${target.tierLabel || target.name}」`);
      setTimeout(() => setToast(null), 2400);
    };

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        bc = new BroadcastChannel(KIOSK_SYNC_CHANNEL);
        bc.onmessage = (ev) => {
          if (ev.data?.type === 'FOCUS_CAMPAIGN') {
            focusCampaignFromKiosk(ev.data.campaignId);
          }
        };
      }
    } catch {
      bc = null;
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'rs_admin_focus_campaign' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as { campaignId?: string };
          focusCampaignFromKiosk(parsed.campaignId);
        } catch {
          // Ignore malformed JSON
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
      bc?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated]);

  const focusTierInput = () => {
    setTimeout(() => {
      tierInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      tierInputRef.current?.select();
    }, 80);
  };

  const handleCreateCampaign = async () => {
    if (busyRef.current) return;
    if (dirty && !confirm('目前有尚未儲存的變更，確定直接建立新檔期嗎？')) return;
    busyRef.current = true;
    setBusyAction(true);
    try {
      const sharedWebhook =
        campaigns.find((c) => c.sheetWebhookUrl.trim())?.sheetWebhookUrl ?? '';
      const nextNum = campaigns.length + 1;
      const starterTheme = draftThemeId ?? selectedCampaign?.themeId ?? 'classic';
      const starterPrizes = applyFallbackForSave(
        toPercentDraft(buildStarterPrizes(starterTheme)).prizes
      );
      const res = await fetch('/api/admin/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tierLabel: `滿 ${nextNum * 2},000 元`,
          name: `滿額抽獎活動 ${nextNum}`,
          subtitle: '結帳完成即可點擊啟動 · 抽中獎項現場立即兌換',
          rulesText: '每筆符合資格之門市消費即可參與轉盤乙次，獎項限當場核銷領取。',
          status: 'active',
          isActive: true,
          themeId: starterTheme,
          sheetWebhookUrl: sharedWebhook,
          prizes: starterPrizes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '新增活動失敗');
        return;
      }
      await reloadCampaigns(data.campaign.id);
      setSection('campaigns');
      focusTierInput();
      showToast('已新增活動檔期');
    } finally {
      busyRef.current = false;
      setBusyAction(false);
    }
  };

  const handleDuplicateCampaign = async () => {
    if (!selectedCampaign) return;
    setMoreMenuOpen(false);
    if (
      dirty &&
      !confirm('目前有未儲存變更，複製將以上次已儲存的內容為準，確定繼續嗎？')
    ) {
      return;
    }
    setBusyAction(true);
    try {
      const res = await fetch('/api/admin/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ duplicateFromId: selectedCampaign.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '複製失敗');
        return;
      }
      await reloadCampaigns(data.campaign.id);
      focusTierInput();
      showToast('已複製為新檔期');
    } finally {
      setBusyAction(false);
    }
  };

  const handleChangeOperationalState = async (
    camp: Campaign,
    nextStateKey: OperationalStateKey
  ) => {
    setBusyAction(true);
    try {
      const nextActive = nextStateKey !== 'hidden';
      const nextStatus: CampaignStatus =
        nextStateKey === 'live' ? 'active' : 'paused';
      const res = await fetch(`/api/admin/campaigns/${camp.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'set_operational_state',
          isActive: nextActive,
          status: nextStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '更新狀態失敗');
        return;
      }
      if (camp.id === selectedCampaign?.id) {
        setDraftStatus(nextStatus);
      }
      await reloadCampaigns(selectedCampaign?.id, { preserveDraft: true });
      showToast(
        nextStateKey === 'live'
          ? '已切換為開放抽獎（即時生效）'
          : nextStateKey === 'paused'
            ? '已切換為暫停（即時生效）'
            : '已切換為下架（即時生效）'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleMoveCampaignOrder = async (campId: string, direction: -1 | 1) => {
    setBusyAction(true);
    try {
      const res = await fetch(`/api/admin/campaigns/${campId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'move_order', direction }),
      });
      if (res.ok) {
        await reloadCampaigns(selectedCampaign?.id, { preserveDraft: true });
        broadcastKioskSync();
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteCampaign = async () => {
    if (!selectedCampaign) return;
    setMoreMenuOpen(false);
    if (campaigns.length <= 1) {
      alert('系統至少需保留一檔活動');
      return;
    }
    if (!confirm(`確定要永久刪除「${selectedCampaign.name}」嗎？`)) return;

    setBusyAction(true);
    try {
      const res = await fetch(`/api/admin/campaigns/${selectedCampaign.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const err = await res.json();
        alert(err.error || '刪除失敗');
        return;
      }
      await reloadCampaigns();
      showToast('已刪除檔期');
    } finally {
      setBusyAction(false);
    }
  };

  const duplicateActiveTierLabels = Array.from(
    campaigns
      .filter((c) => c.isActive)
      .reduce((acc, c) => {
        const lbl = (
          c.id === selectedCampaign?.id ? draftTierLabel : c.tierLabel
        ).trim();
        if (!lbl) return acc;
        acc.set(lbl, (acc.get(lbl) ?? 0) + 1);
        return acc;
      }, new Map<string, number>())
      .entries()
  )
    .filter(([, cnt]) => cnt >= 2)
    .map(([lbl]) => lbl);

  const currentOperationalState: OperationalStateKey = selectedCampaign
    ? toOperationalStateKey(selectedCampaign.isActive, selectedCampaign.status)
    : 'live';
  const saveBlocked = percentStats.over || percentStats.mismatch;
  const fallbackPrize =
    percentStats.fallbackIndex !== -1
      ? draftPrizes[percentStats.fallbackIndex]
      : null;
  const isLight = skin === 'light';

  // ==================== LOGIN SCREEN (All hooks already called above) ====================
  if (!authenticated) {
    return (
      <div
        className="RS-admin min-h-dvh bg-adm-bg text-adm-fg flex flex-col items-center justify-center p-4 relative"
        data-skin={skin}
      >
        <button
          type="button"
          onClick={handleToggleSkin}
          aria-label={`切換為${isLight ? '深色' : '淺色'}模式`}
          className="absolute top-4 right-4 h-9 inline-flex items-center gap-1.5 rounded-lg border border-adm-line-strong bg-adm-card hover:bg-adm-hover px-3 text-xs font-medium text-adm-fg2 cursor-pointer whitespace-nowrap"
        >
          {isLight ? (
            <Moon className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Sun className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{isLight ? '深色' : '淺色'}</span>
        </button>

        <div className="w-full max-w-sm rounded-2xl border border-adm-line bg-adm-card p-7 shadow-xl">
          <div className="flex justify-center mb-5">
            <RidersityLogo
              variant="stacked"
              height={84}
              tone={isLight ? 'on-light' : 'on-dark'}
            />
          </div>
          <div className="flex items-center justify-center gap-2 text-sm font-bold text-adm-fg mb-5">
            <Lock className="w-4 h-4 text-adm-red shrink-0" />
            <span>轉盤管理後台登入</span>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-adm-muted mb-1.5">
                管理員密碼
              </label>
              <input
                type="password"
                autoFocus
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••"
                className="h-11 w-full rounded-lg border border-adm-line-strong bg-adm-sunken px-3.5 text-center text-lg tracking-[0.35em] text-adm-fg focus:border-adm-red focus:outline-none"
              />
            </div>

            {authError && (
              <p className="text-xs font-medium text-adm-danger text-center">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading || !passwordInput}
              className="h-11 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-adm-red hover:bg-adm-red-hover disabled:opacity-40 text-sm font-bold text-white transition cursor-pointer whitespace-nowrap"
            >
              {authLoading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
              <span>進入後台</span>
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-adm-line text-center">
            <Link
              href="/"
              onClick={handleOpenOrFocusKiosk}
              className="text-xs text-adm-muted hover:text-adm-fg transition"
            >
              返回櫃檯轉盤頁
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ==================== MAIN ADMIN SHELL ====================
  const kioskLinkDesktop = (
    <Link
      href="/"
      target={KIOSK_MAIN_WINDOW_NAME}
      onClick={handleOpenOrFocusKiosk}
      className="w-full flex items-center gap-2 rounded-xl border border-adm-line-strong bg-adm-raised hover:bg-adm-hover px-3 py-2 text-xs font-medium text-adm-fg whitespace-nowrap shrink-0 transition-colors"
    >
      <ExternalLink className="w-4 h-4 shrink-0 text-adm-muted" />
      <span>開啟櫃檯頁</span>
    </Link>
  );

  const kioskLinkMobile = (
    <Link
      href="/"
      target={KIOSK_MAIN_WINDOW_NAME}
      onClick={handleOpenOrFocusKiosk}
      aria-label="開啟櫃檯頁"
      className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-adm-line bg-adm-raised text-adm-fg2"
    >
      <ExternalLink className="w-4 h-4" />
    </Link>
  );

  return (
    <AdminShell
      section={section}
      onSectionChange={handleSectionChange}
      campaignsDirty={needsSave}
      settingsDirty={sheetsUnsaved}
      skin={skin}
      onToggleSkin={handleToggleSkin}
      kioskLink={kioskLinkDesktop}
      mobileKioskLink={kioskLinkMobile}
      onLogout={handleLogout}
    >
      {/* New Deployment Update Banner */}
      {updateAvailable && (
        <div className="border-b border-adm-info/35 bg-adm-info/12 px-4 py-2 text-xs text-adm-info flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium">
            系統已發布新版本，重新整理即可載入最新畫面
          </span>
          <button
            type="button"
            onClick={handleReloadForNewVersion}
            className="h-7 inline-flex items-center gap-1.5 rounded-lg border border-adm-info/40 bg-adm-card hover:bg-adm-hover px-2.5 text-xs font-semibold text-adm-fg whitespace-nowrap shrink-0 cursor-pointer transition"
          >
            <RefreshCw className="w-3.5 h-3.5 shrink-0 text-adm-info" />
            <span>重新整理</span>
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-14 md:top-4 right-4 left-4 md:left-auto z-50 flex items-center gap-2 rounded-xl border border-adm-ok/45 bg-adm-card px-4 py-2.5 text-xs font-bold text-adm-ok shadow-2xl">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Storage Mode Warning */}
      {storageMode === 'unconfigured-vercel' && (
        <div className="mx-4 mt-4 rounded-xl border border-adm-warn/40 bg-adm-warn/12 px-4 py-3 text-xs text-adm-warn flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            尚未連接雲端資料庫，請至 Vercel 專案設定綁定 Neon Postgres 後再修改活動。
          </span>
        </div>
      )}

      {/* ==================== SECTION A: 活動檔期 ==================== */}
      {section === 'campaigns' && (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Desktop inner campaign list (>= 1024px) */}
          <aside className="hidden lg:block lg:w-[220px] lg:shrink-0 border-r border-adm-line bg-adm-side/60">
            <div className="sticky top-0 max-h-dvh overflow-y-auto p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 px-1 pb-1">
              <span className="text-xs font-semibold text-adm-muted whitespace-nowrap">
                檔期清單 ({campaigns.length})
              </span>
              <button
                type="button"
                disabled={busyAction}
                onClick={handleCreateCampaign}
                className="inline-flex items-center gap-1 rounded-lg border border-adm-line-strong bg-adm-raised hover:bg-adm-hover px-2 py-1 text-xs font-semibold text-adm-fg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>新增</span>
              </button>
            </div>

            <div className="space-y-1.5">
              {campaigns.map((camp, idx) => {
                const active = camp.id === selectedCampaign?.id;
                const op = toOperationalStateKey(camp.isActive, camp.status);
                const low = hasCampaignLowStock(camp);
                const displayTier =
                  (active ? draftTierLabel : camp.tierLabel).trim() ||
                  `檔期 ${idx + 1}`;
                const displayName = (active ? draftName : camp.name) || '未命名活動';

                return (
                  <div
                    key={camp.id}
                    onClick={() => handleSelectCampaign(camp)}
                    className={`rounded-xl border p-2.5 transition-colors cursor-pointer ${
                      active
                        ? 'border-adm-red/60 bg-adm-card shadow-sm'
                        : 'border-adm-line bg-adm-card/60 hover:border-adm-line-strong'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${statusDotClass(op)}`}
                          />
                          <span className="text-xs font-bold text-adm-fg truncate">
                            {displayTier}
                          </span>
                        </div>
                        <div className="text-xs text-adm-muted truncate mt-0.5 pl-3.5">
                          {displayName}
                        </div>
                      </div>

                      {campaigns.length > 1 && (
                        <div
                          className="flex flex-col gap-0.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            disabled={idx === 0 || busyAction}
                            onClick={() => handleMoveCampaignOrder(camp.id, -1)}
                            aria-label="上移檔期"
                            className="p-0.5 rounded text-adm-muted hover:text-adm-fg disabled:opacity-25 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === campaigns.length - 1 || busyAction}
                            onClick={() => handleMoveCampaignOrder(camp.id, 1)}
                            aria-label="下移檔期"
                            className="p-0.5 rounded text-adm-muted hover:text-adm-fg disabled:opacity-25 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {(op !== 'live' || low) && (
                      <div className="flex flex-wrap items-center gap-1 mt-2 pl-3.5">
                        {op === 'paused' && (
                          <span className="px-1.5 py-0.5 rounded text-[11px] font-medium bg-adm-warn/15 text-adm-warn whitespace-nowrap">
                            暫停
                          </span>
                        )}
                        {op === 'hidden' && (
                          <span className="px-1.5 py-0.5 rounded text-[11px] font-medium bg-adm-raised text-adm-muted whitespace-nowrap">
                            下架
                          </span>
                        )}
                        {low && (
                          <span className="px-1.5 py-0.5 rounded text-[11px] font-medium bg-adm-danger/15 text-adm-danger whitespace-nowrap">
                            待補貨
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            </div>
          </aside>

          {/* Mobile / Tablet horizontal campaign pill bar (< 1024px) */}
          <div className="lg:hidden border-b border-adm-line bg-adm-side/70 px-3 py-2.5 flex items-center gap-2 overflow-x-auto">
            {campaigns.map((camp, idx) => {
              const active = camp.id === selectedCampaign?.id;
              const op = toOperationalStateKey(camp.isActive, camp.status);
              const low = hasCampaignLowStock(camp);
              const displayTier =
                (active ? draftTierLabel : camp.tierLabel).trim() ||
                `檔期 ${idx + 1}`;
              return (
                <button
                  key={camp.id}
                  type="button"
                  onClick={() => handleSelectCampaign(camp)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition ${
                    active
                      ? 'border-adm-red bg-adm-card text-adm-fg'
                      : 'border-adm-line bg-adm-sunken text-adm-muted'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusDotClass(op)}`}
                  />
                  <span>{displayTier}</span>
                  {op === 'paused' && <span className="text-adm-warn">暫停</span>}
                  {op === 'hidden' && <span className="text-adm-subtle">下架</span>}
                  {low && <span className="text-adm-danger">待補貨</span>}
                </button>
              );
            })}
            <button
              type="button"
              disabled={busyAction}
              onClick={handleCreateCampaign}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-adm-line-strong px-3 py-1.5 text-xs font-medium text-adm-muted hover:text-adm-fg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>新增</span>
            </button>
          </div>

          {/* Campaign Single-Page Editor */}
          {!selectedCampaign ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3">
              <p className="text-sm text-adm-muted">目前尚無任何活動檔期</p>
              <button
                type="button"
                onClick={handleCreateCampaign}
                className="h-9 inline-flex items-center gap-1.5 rounded-lg bg-adm-red hover:bg-adm-red-hover px-4 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>建立第一檔活動</span>
              </button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-w-0">
              {/* Sticky Action Bar */}
              <div className="sticky top-12 md:top-0 z-20 border-b border-adm-line bg-adm-card px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${statusDotClass(currentOperationalState)}`}
                    />
                    <h1 className="text-sm font-bold text-adm-fg truncate">
                      {draftTierLabel.trim()
                        ? `${draftTierLabel.trim()} · ${draftName || '未命名活動'}`
                        : draftName || '未命名活動'}
                    </h1>
                  </div>

                  {/* Mobile quick action buttons on row 1 right */}
                  <div className="flex sm:hidden items-center gap-1.5 shrink-0">
                    <Link
                      href={`/c/${selectedCampaign.slug}`}
                      target={KIOSK_PREVIEW_WINDOW_NAME}
                      onClick={(e) =>
                        handleOpenOrFocusPreview(e, selectedCampaign.slug)
                      }
                      className="h-8 inline-flex items-center gap-1 rounded-lg border border-adm-line-strong bg-adm-raised px-2.5 text-xs font-semibold text-adm-fg whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3.5 h-3.5 shrink-0" />
                      <span>試轉</span>
                    </Link>
                    <button
                      type="button"
                      disabled={!needsSave || saving || saveBlocked}
                      onClick={() => void handleSaveCampaign()}
                      className={`h-8 inline-flex items-center gap-1 rounded-lg px-3 text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                        saveBlocked
                          ? 'bg-adm-raised text-adm-subtle border border-adm-line-strong cursor-not-allowed'
                          : needsSave
                            ? 'bg-adm-red hover:bg-adm-red-hover text-white'
                            : 'bg-adm-raised text-adm-muted border border-adm-line-strong cursor-default'
                      }`}
                    >
                      {saving ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      ) : needsSave ? (
                        <Save className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{needsSave ? '儲存' : '已儲存'}</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-nowrap w-full sm:w-auto shrink-0">
                  {/* Segmented status toggle (instant save) */}
                  <div className="flex items-center gap-1.5 flex-1 min-w-0 sm:flex-initial">
                    <div className="flex-1 sm:flex-initial grid grid-cols-3 sm:inline-flex rounded-lg border border-adm-line-strong bg-adm-sunken p-0.5">
                      {(
                        [
                          { key: 'live', label: '開放抽獎' },
                          { key: 'paused', label: '暫停' },
                          { key: 'hidden', label: '下架' },
                        ] as const
                      ).map((s) => {
                        const active = currentOperationalState === s.key;
                        let cls = 'text-adm-muted hover:text-adm-fg';
                        if (active && s.key === 'live') {
                          cls = 'bg-adm-ok/18 text-adm-ok font-bold';
                        } else if (active && s.key === 'paused') {
                          cls = 'bg-adm-warn/18 text-adm-warn font-bold';
                        } else if (active && s.key === 'hidden') {
                          cls = 'bg-adm-raised text-adm-fg font-bold border border-adm-line-strong';
                        }
                        return (
                          <button
                            key={s.key}
                            type="button"
                            disabled={busyAction}
                            onClick={() =>
                              handleChangeOperationalState(selectedCampaign, s.key)
                            }
                            className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition ${cls}`}
                          >
                            {s.label}
                          </button>
                        );
                      })}
                    </div>
                    <span className="hidden sm:inline text-xs text-adm-ok whitespace-nowrap shrink-0">
                      即時生效
                    </span>
                  </div>

                  {/* Desktop/Tablet action buttons */}
                  <Link
                    href={`/c/${selectedCampaign.slug}`}
                    target={KIOSK_PREVIEW_WINDOW_NAME}
                    onClick={(e) =>
                      handleOpenOrFocusPreview(e, selectedCampaign.slug)
                    }
                    className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg border border-adm-line-strong bg-adm-raised hover:bg-adm-hover px-2.5 text-xs font-semibold text-adm-fg whitespace-nowrap shrink-0 transition"
                  >
                    <Play className="w-3.5 h-3.5 shrink-0" />
                    <span>試轉</span>
                  </Link>

                  <div ref={moreMenuRef} className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setMoreMenuOpen((v) => !v)}
                      aria-label="更多檔期操作"
                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-adm-line-strong bg-adm-raised hover:bg-adm-hover text-adm-fg2 cursor-pointer"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                    {moreMenuOpen && (
                      <div className="absolute right-0 mt-1.5 w-40 rounded-xl border border-adm-line-strong bg-adm-card p-1 shadow-2xl z-30">
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={handleDuplicateCampaign}
                          className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-adm-fg hover:bg-adm-hover whitespace-nowrap cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5 shrink-0" />
                          <span>複製為新檔期</span>
                        </button>
                        {campaigns.length > 1 && (
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={handleDeleteCampaign}
                            className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-adm-danger hover:bg-adm-danger/12 whitespace-nowrap cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span>刪除檔期</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!needsSave || saving || saveBlocked}
                    onClick={() => void handleSaveCampaign()}
                    className={`hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                      saveBlocked
                        ? 'bg-adm-raised text-adm-subtle border border-adm-line-strong cursor-not-allowed'
                        : needsSave
                          ? 'bg-adm-red hover:bg-adm-red-hover text-white'
                          : 'bg-adm-raised text-adm-muted border border-adm-line-strong cursor-default'
                    }`}
                  >
                    {saving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : needsSave ? (
                      <Save className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{needsSave ? '儲存' : '已儲存'}</span>
                  </button>
                </div>
              </div>

              {/* Scrollable Single-Page Body */}
              <div className="p-4 sm:p-6 space-y-5">
                {/* ① 基本資訊 */}
                <section className="rounded-2xl border border-adm-line bg-adm-card p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-adm-red/18 text-xs font-bold text-adm-danger shrink-0">
                      1
                    </span>
                    <h2 className="text-sm font-bold text-adm-fg">基本資訊</h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-adm-muted">
                        級距短標
                      </span>
                      <input
                        ref={tierInputRef}
                        type="text"
                        value={draftTierLabel}
                        onChange={(e) => {
                          setDraftTierLabel(e.target.value);
                          setDirty(true);
                        }}
                        placeholder="例：滿 1,000 元"
                        className="h-10 w-full rounded-lg border border-adm-line-strong bg-adm-sunken px-3 text-sm text-adm-fg placeholder:text-adm-subtle focus:border-adm-red focus:outline-none"
                      />
                      {duplicateActiveTierLabels.length > 0 &&
                        duplicateActiveTierLabels.includes(draftTierLabel.trim()) && (
                          <span className="inline-flex items-center gap-1 text-xs text-adm-warn pt-0.5">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              與其他上架檔期的級距「{draftTierLabel.trim()}」重複
                            </span>
                          </span>
                        )}
                    </label>

                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-adm-muted">
                        活動標題
                      </span>
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => {
                          setDraftName(e.target.value);
                          setDirty(true);
                        }}
                        placeholder="例：輕裝騎士"
                        className="h-10 w-full rounded-lg border border-adm-line-strong bg-adm-sunken px-3 text-sm text-adm-fg placeholder:text-adm-subtle focus:border-adm-red focus:outline-none"
                      />
                    </label>

                    <label className="block space-y-1 sm:col-span-2">
                      <span className="text-xs font-medium text-adm-muted">
                        副標題
                      </span>
                      <input
                        type="text"
                        value={draftSubtitle}
                        onChange={(e) => {
                          setDraftSubtitle(e.target.value);
                          setDirty(true);
                        }}
                        placeholder="單筆消費滿額即可抽獎一次"
                        className="h-10 w-full rounded-lg border border-adm-line-strong bg-adm-sunken px-3 text-sm text-adm-fg placeholder:text-adm-subtle focus:border-adm-red focus:outline-none"
                      />
                    </label>

                    <label className="block space-y-1 sm:col-span-2">
                      <span className="text-xs font-medium text-adm-muted">
                        活動規則
                      </span>
                      <textarea
                        rows={2}
                        value={draftRules}
                        onChange={(e) => {
                          setDraftRules(e.target.value);
                          setDirty(true);
                        }}
                        className="w-full rounded-lg border border-adm-line-strong bg-adm-sunken px-3 py-2 text-sm text-adm-fg placeholder:text-adm-subtle focus:border-adm-red focus:outline-none resize-y"
                      />
                    </label>
                  </div>
                </section>

                {/* ② 獎品與機率 */}
                <section className="@container rounded-2xl border border-adm-line bg-adm-card p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-adm-red/18 text-xs font-bold text-adm-danger shrink-0">
                        2
                      </span>
                      <h2 className="text-sm font-bold text-adm-fg">
                        獎品與機率
                      </h2>
                      <span className="text-xs text-adm-muted whitespace-nowrap">
                        ({draftPrizes.length} 項)
                      </span>
                    </div>
                    <span className="text-xs text-adm-muted whitespace-nowrap">
                      直接填 % · 保底自動補滿 100%
                    </span>
                  </div>

                  {/* Converted notice */}
                  {convertedNotice && (
                    <div className="rounded-xl border border-adm-info/35 bg-adm-info/12 px-3.5 py-2 text-xs font-medium text-adm-info">
                      已將原比例換算為百分比，按儲存後生效
                    </div>
                  )}

                  {/* Summary bar */}
                  {percentStats.over ? (
                    <div className="rounded-xl border border-adm-danger/45 bg-adm-danger/12 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-adm-danger">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>
                        非保底合計 {formatPct(percentStats.othersSum)}%，已超過 100%，請調降後再儲存
                      </span>
                    </div>
                  ) : percentStats.mismatch ? (
                    <div className="rounded-xl border border-adm-warn/45 bg-adm-warn/12 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-adm-warn">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>
                        合計須等於 100%（目前 {formatPct(percentStats.othersSum)}%）
                      </span>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-adm-line bg-adm-sunken px-3.5 py-2.5 text-xs text-adm-fg2 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                      <span className="whitespace-nowrap">
                        非保底合計{' '}
                        <strong className="font-mono text-adm-fg">
                          {formatPct(percentStats.othersSum)}%
                        </strong>
                      </span>
                      <span className="hidden @md:inline text-adm-subtle">·</span>
                      {fallbackPrize ? (
                        <span className="whitespace-nowrap">
                          剩下{' '}
                          <strong className="font-mono text-adm-ok">
                            {formatPct(percentStats.fallbackPct)}%
                          </strong>{' '}
                          自動給保底獎「{fallbackPrize.label || '未命名獎項'}」
                        </span>
                      ) : (
                        <span className="text-adm-warn">
                          目前沒有一般獎可設為保底，合計須手動湊滿 100%
                        </span>
                      )}
                    </div>
                  )}

                  {/* Desktop column header */}
                  <div className="hidden @2xl:flex items-center gap-3 px-3 text-xs text-adm-subtle">
                    <span className="flex-1 min-w-0">獎項</span>
                    <span className="w-[88px] text-right">機率 %</span>
                    <span className="w-[68px] text-center">保底</span>
                    <span className="w-[116px] text-right">剩餘庫存</span>
                    <span className="w-8" />
                  </div>

                  {/* Prize Rows */}
                  <div className="space-y-2">
                    {draftPrizes.map((prize, idx) => {
                      const isRetry = isRetryPrizeLike({
                        label: prize.label,
                        iconKey: prize.iconKey,
                        isJackpot: false,
                      });
                      const canBeFallback = !prize.isJackpot && !isRetry;
                      const isFallback = idx === percentStats.fallbackIndex;
                      const expanded = expandedPrizeIdx === idx;
                      const soldOut = !prize.isUnlimited && prize.remainingQty <= 0;
                      const nominalPct = isFallback
                        ? percentStats.fallbackPct
                        : Math.max(0, Number(prize.weight) || 0);
                      const effectivePct = probBreakdown.percentages[idx] ?? 0;
                      const showEffectiveDiff =
                        probBreakdown.canDraw &&
                        !percentStats.over &&
                        Math.abs(effectivePct - nominalPct) > 0.05;

                      return (
                        <div
                          key={prize.id ?? `row-${idx}`}
                          className={`rounded-xl border transition-colors ${
                            isFallback
                              ? 'border-adm-ok/40 bg-adm-ok/[0.06]'
                              : 'border-adm-line bg-adm-sunken/70'
                          }`}
                        >
                          {/* Row summary */}
                          <div className="p-3 flex flex-wrap items-center gap-x-3 gap-y-2.5">
                            {/* A: Icon + Name + Role Badge */}
                            <div className="flex items-center gap-2.5 min-w-0 flex-1 basis-[160px]">
                              <span
                                className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center border border-adm-line-strong shadow-inner"
                                style={{ backgroundColor: prize.color }}
                              >
                                <PrizeIcon iconKey={prize.iconKey} size={22} />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="text-sm font-semibold text-adm-fg truncate">
                                    {prize.label || `獎項 ${idx + 1}`}
                                  </span>
                                  {prize.isJackpot ? (
                                    <span className="inline-flex items-center rounded-md border border-adm-warn/40 bg-adm-warn/15 px-1.5 py-0.5 text-[11px] font-bold text-adm-warn whitespace-nowrap shrink-0">
                                      大獎
                                    </span>
                                  ) : isRetry ? (
                                    <span className="inline-flex items-center rounded-md border border-adm-info/40 bg-adm-info/15 px-1.5 py-0.5 text-[11px] font-bold text-adm-info whitespace-nowrap shrink-0">
                                      再轉
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center rounded-md border border-adm-line-strong bg-adm-raised px-1.5 py-0.5 text-[11px] font-medium text-adm-fg2 whitespace-nowrap shrink-0">
                                      一般
                                    </span>
                                  )}
                                </div>
                                {showEffectiveDiff && (
                                  <div className="text-[11px] text-adm-warn mt-0.5 whitespace-nowrap">
                                    目前實際 {formatPct(effectivePct)}%
                                    {soldOut ? '（已售完）' : ''}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* B: Controls */}
                            <div className="order-3 @2xl:order-none w-full @2xl:w-auto flex flex-wrap @2xl:flex-nowrap items-center justify-between @2xl:justify-end gap-x-3 gap-y-2 pt-2 @2xl:pt-0 border-t border-adm-line @2xl:border-t-0">
                              {/* Direct % input OR read-only fallback % */}
                              <div className="w-[84px] @2xl:w-[88px] flex justify-end shrink-0">
                                {isFallback ? (
                                  <div className="h-8 w-full inline-flex items-center justify-end gap-0.5 rounded-lg border border-adm-ok/40 bg-adm-ok/12 px-2.5 text-xs font-mono font-bold text-adm-ok whitespace-nowrap">
                                    <span>{formatPct(percentStats.fallbackPct)}</span>
                                    <span>%</span>
                                  </div>
                                ) : (
                                  <label
                                    className={`h-8 w-full inline-flex items-center rounded-lg border bg-adm-card px-2 focus-within:border-adm-red ${
                                      percentStats.over
                                        ? 'border-adm-danger/60'
                                        : 'border-adm-line-strong'
                                    }`}
                                  >
                                    <NumericDraftInput
                                      value={Math.max(0, Number(prize.weight) || 0)}
                                      allowDecimal
                                      min={0}
                                      max={100}
                                      ariaLabel={`${prize.label} 機率百分比`}
                                      onChange={(val) =>
                                        updatePrizeField(idx, 'weight', val)
                                      }
                                      className="w-full bg-transparent text-right text-xs font-mono font-bold text-adm-fg outline-none"
                                    />
                                    <span className="text-xs text-adm-muted ml-0.5">
                                      %
                                    </span>
                                  </label>
                                )}
                              </div>

                              {/* Fallback radio (only for normal prizes) */}
                              <div className="w-auto @2xl:w-[68px] flex items-center justify-center shrink-0">
                                {canBeFallback ? (
                                  <button
                                    type="button"
                                    onClick={() => handleSetFallbackPrize(idx)}
                                    className={`h-7 inline-flex items-center gap-1.5 rounded-full border px-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition ${
                                      isFallback
                                        ? 'border-adm-ok/50 bg-adm-ok/15 text-adm-ok font-bold'
                                        : 'border-adm-line-strong bg-adm-card text-adm-muted hover:text-adm-fg'
                                    }`}
                                  >
                                    <span
                                      className={`w-2.5 h-2.5 rounded-full border flex items-center justify-center shrink-0 ${
                                        isFallback
                                          ? 'border-adm-ok'
                                          : 'border-adm-subtle'
                                      }`}
                                    >
                                      {isFallback && (
                                        <span className="w-1.5 h-1.5 rounded-full bg-adm-ok" />
                                      )}
                                    </span>
                                    <span>保底</span>
                                  </button>
                                ) : (
                                  <span className="text-xs text-adm-subtle">--</span>
                                )}
                              </div>

                              {/* Stock summary + quick refill */}
                              <div className="w-auto @2xl:w-[116px] flex items-center justify-end gap-1.5 shrink-0">
                                {prize.isUnlimited ? (
                                  <span className="text-xs text-adm-muted whitespace-nowrap">
                                    無限
                                  </span>
                                ) : (
                                  <>
                                    <span
                                      className={`text-xs font-mono whitespace-nowrap ${
                                        soldOut
                                          ? 'text-adm-danger font-bold'
                                          : 'text-adm-fg2'
                                      }`}
                                    >
                                      {prize.remainingQty} / {prize.totalQty}
                                    </span>
                                    {prize.remainingQty < prize.totalQty && (
                                      <button
                                        type="button"
                                        onClick={() => handleRefillSinglePrize(idx)}
                                        className="rounded-md border border-adm-line-strong bg-adm-raised hover:bg-adm-hover px-1.5 py-0.5 text-[11px] font-semibold text-adm-warn whitespace-nowrap shrink-0 cursor-pointer"
                                      >
                                        補滿
                                      </button>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>

                            {/* C: Expand button */}
                            <button
                              type="button"
                              aria-label="展開獎項明細設定"
                              onClick={() =>
                                setExpandedPrizeIdx(expanded ? null : idx)
                              }
                              className="order-2 @2xl:order-none h-8 w-8 inline-flex items-center justify-center rounded-lg border border-adm-line-strong bg-adm-card hover:bg-adm-hover text-adm-muted hover:text-adm-fg shrink-0 cursor-pointer"
                            >
                              <ChevronDown
                                className={`w-4 h-4 transition-transform ${
                                  expanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                          </div>

                          {/* Expanded detail drawer */}
                          {expanded && (
                            <div className="border-t border-adm-line bg-adm-card/70 p-4 rounded-b-xl space-y-4">
                              <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
                                <label className="block space-y-1">
                                  <span className="text-xs font-medium text-adm-muted">
                                    輪盤顯示短字
                                  </span>
                                  <input
                                    type="text"
                                    value={prize.label}
                                    onChange={(e) =>
                                      updatePrizeField(idx, 'label', e.target.value)
                                    }
                                    className="h-9 w-full rounded-lg border border-adm-line-strong bg-adm-sunken px-3 text-sm text-adm-fg focus:border-adm-red focus:outline-none"
                                  />
                                </label>
                                <label className="block space-y-1">
                                  <span className="text-xs font-medium text-adm-muted">
                                    完整獎項說明
                                  </span>
                                  <input
                                    type="text"
                                    value={prize.description}
                                    onChange={(e) =>
                                      updatePrizeField(
                                        idx,
                                        'description',
                                        e.target.value
                                      )
                                    }
                                    className="h-9 w-full rounded-lg border border-adm-line-strong bg-adm-sunken px-3 text-sm text-adm-fg focus:border-adm-red focus:outline-none"
                                  />
                                </label>
                              </div>

                              <div className="grid grid-cols-1 @md:grid-cols-2 @2xl:grid-cols-4 gap-3 items-end">
                                <div className="space-y-1">
                                  <span className="block text-xs font-medium text-adm-muted">
                                    圖示選擇
                                  </span>
                                  <CustomSelect
                                    size="sm"
                                    value={prize.iconKey}
                                    options={PRIZE_ICON_OPTIONS.map((opt) => ({
                                      value: opt.key,
                                      label: opt.label,
                                      icon: <PrizeIcon iconKey={opt.key} size={18} />,
                                    }))}
                                    onChange={(val) =>
                                      updatePrizeField(
                                        idx,
                                        'iconKey',
                                        val as PrizeIconKey
                                      )
                                    }
                                  />
                                </div>

                                <div className="space-y-1">
                                  <span className="block text-xs font-medium text-adm-muted">
                                    庫存上限
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextUnlimited = !prize.isUnlimited;
                                        updatePrizeField(
                                          idx,
                                          'isUnlimited',
                                          nextUnlimited
                                        );
                                        if (!nextUnlimited && prize.totalQty >= 999) {
                                          updatePrizeField(idx, 'totalQty', 10);
                                          updatePrizeField(idx, 'remainingQty', 10);
                                        }
                                      }}
                                      className={`h-9 rounded-lg border px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition ${
                                        prize.isUnlimited
                                          ? 'w-full border-adm-ok/40 bg-adm-ok/15 text-adm-ok'
                                          : 'border-adm-line-strong bg-adm-raised hover:bg-adm-hover text-adm-fg2'
                                      }`}
                                    >
                                      {prize.isUnlimited ? '無限量' : '限量'}
                                    </button>
                                    {!prize.isUnlimited && (
                                      <div className="flex items-center gap-1 flex-1 min-w-0">
                                        <NumericDraftInput
                                          value={prize.remainingQty}
                                          min={0}
                                          ariaLabel="剩餘數量"
                                          onChange={(val) =>
                                            updatePrizeField(
                                              idx,
                                              'remainingQty',
                                              Math.floor(val)
                                            )
                                          }
                                          onCommit={(finalVal) =>
                                            syncTotalQtyFloor(
                                              idx,
                                              Math.floor(finalVal)
                                            )
                                          }
                                          className="h-9 w-full min-w-0 rounded-lg border border-adm-line-strong bg-adm-sunken px-2 text-center text-xs font-mono text-adm-fg focus:border-adm-red focus:outline-none"
                                        />
                                        <span className="text-xs text-adm-subtle">
                                          /
                                        </span>
                                        <NumericDraftInput
                                          value={prize.totalQty}
                                          min={1}
                                          ariaLabel="總庫存數量"
                                          onChange={(val) =>
                                            updatePrizeField(
                                              idx,
                                              'totalQty',
                                              Math.max(1, Math.floor(val))
                                            )
                                          }
                                          onCommit={(finalVal, initVal) =>
                                            handleCommitTotalQty(
                                              idx,
                                              Math.floor(finalVal),
                                              Math.floor(initVal)
                                            )
                                          }
                                          className="h-9 w-full min-w-0 rounded-lg border border-adm-line-strong bg-adm-sunken px-2 text-center text-xs font-mono text-adm-fg focus:border-adm-red focus:outline-none"
                                        />
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  disabled={isRetry}
                                  onClick={() =>
                                    updatePrizeField(
                                      idx,
                                      'isJackpot',
                                      !prize.isJackpot
                                    )
                                  }
                                  className={`h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap cursor-pointer transition disabled:opacity-40 disabled:cursor-not-allowed ${
                                    prize.isJackpot
                                      ? 'border-adm-warn/50 bg-adm-warn/15 text-adm-warn'
                                      : 'border-adm-line-strong bg-adm-raised text-adm-fg2 hover:bg-adm-hover'
                                  }`}
                                >
                                  <Crown className="w-3.5 h-3.5 shrink-0" />
                                  <span>{prize.isJackpot ? '已設為大獎' : '設為大獎'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    updatePrizeField(
                                      idx,
                                      'showInTicker',
                                      !prize.showInTicker
                                    )
                                  }
                                  className={`h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                                    prize.showInTicker
                                      ? 'border-adm-ok/40 bg-adm-ok/15 text-adm-ok'
                                      : 'border-adm-line-strong bg-adm-raised text-adm-muted hover:bg-adm-hover'
                                  }`}
                                >
                                  <span>
                                    {prize.showInTicker ? '顯示於榜單：開' : '顯示於榜單：關'}
                                  </span>
                                </button>
                              </div>

                              {/* Swatches + Row Actions */}
                              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-adm-line">
                                <div className="flex items-start gap-2 min-w-0">
                                  <span className="text-xs text-adm-muted whitespace-nowrap shrink-0 pt-1">
                                    扇形配色
                                  </span>
                                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                    {mergedColorSwatches.map((swatch) => {
                                      const picked =
                                        prize.color.toLowerCase() ===
                                        swatch.bg.toLowerCase();
                                      return (
                                        <button
                                          key={swatch.bg}
                                          type="button"
                                          title={swatch.name}
                                          onClick={() => {
                                            updatePrizeField(idx, 'color', swatch.bg);
                                            updatePrizeField(
                                              idx,
                                              'textColor',
                                              swatch.text
                                            );
                                          }}
                                          className={`w-6 h-6 rounded-full border-2 cursor-pointer transition ${
                                            picked
                                              ? 'border-adm-red scale-110'
                                              : 'border-adm-line-strong'
                                          }`}
                                          style={{ backgroundColor: swatch.bg }}
                                        />
                                      );
                                    })}
                                    <label
                                      title="自訂色碼"
                                      className="w-6 h-6 rounded-full border border-adm-line-strong overflow-hidden cursor-pointer relative shrink-0"
                                      style={{ backgroundColor: prize.color }}
                                    >
                                      <input
                                        type="color"
                                        value={prize.color}
                                        onChange={(e) => {
                                          const c = e.target.value;
                                          updatePrizeField(idx, 'color', c);
                                          updatePrizeField(
                                            idx,
                                            'textColor',
                                            pickContrastTextColor(c)
                                          );
                                        }}
                                        className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                                      />
                                    </label>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 flex-wrap ml-auto">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => handleMovePrize(idx, -1)}
                                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-adm-line-strong bg-adm-raised hover:bg-adm-hover disabled:opacity-30 text-adm-fg2 cursor-pointer"
                                    aria-label="上移獎項"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === draftPrizes.length - 1}
                                    onClick={() => handleMovePrize(idx, 1)}
                                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-adm-line-strong bg-adm-raised hover:bg-adm-hover disabled:opacity-30 text-adm-fg2 cursor-pointer"
                                    aria-label="下移獎項"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDuplicatePrize(idx)}
                                    className="h-8 inline-flex items-center gap-1 rounded-lg border border-adm-line-strong bg-adm-raised hover:bg-adm-hover px-2.5 text-xs font-semibold text-adm-fg whitespace-nowrap cursor-pointer"
                                  >
                                    <Copy className="w-3.5 h-3.5 shrink-0" />
                                    <span>複製</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemovePrize(idx)}
                                    className="h-8 inline-flex items-center gap-1 rounded-lg border border-adm-danger/35 bg-adm-danger/12 hover:bg-adm-danger/20 px-2.5 text-xs font-semibold text-adm-danger whitespace-nowrap cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>刪除</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Bottom prize toolbar */}
                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAddPrize}
                      className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-adm-line-strong hover:border-adm-red bg-adm-sunken px-3.5 text-xs font-semibold text-adm-fg whitespace-nowrap shrink-0 cursor-pointer transition"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" />
                      <span>新增獎項</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRefillAllStock}
                      className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-adm-line-strong bg-adm-raised hover:bg-adm-hover px-3.5 text-xs font-semibold text-adm-warn whitespace-nowrap shrink-0 cursor-pointer transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>全部補滿庫存</span>
                    </button>
                  </div>
                </section>

                {/* ③ 外觀主題（保留原本精緻深色主題卡樣式） */}
                <section className="rounded-2xl border border-adm-line bg-adm-card p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-adm-red/18 text-xs font-bold text-adm-danger shrink-0">
                          3
                        </span>
                        <h2 className="text-sm font-bold text-adm-fg whitespace-nowrap">
                          外觀主題
                        </h2>
                        <span className="text-xs text-adm-muted whitespace-nowrap">
                          按儲存後套用本檔
                        </span>
                      </div>
                      <p className="text-xs text-adm-muted mt-1">
                        更換本檔轉盤的舞台場景、外框與中心雕塑、指針、面板與中獎彈窗造型。
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={syncThemeSlices}
                        onClick={() => setSyncThemeSlices((v) => !v)}
                        className="h-8 inline-flex items-center gap-2 rounded-lg border border-adm-line-strong bg-adm-raised px-2.5 text-xs font-semibold text-adm-fg2 cursor-pointer select-none whitespace-nowrap"
                      >
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center border transition ${
                            syncThemeSlices
                              ? 'border-adm-ok bg-adm-ok text-white'
                              : 'border-adm-subtle bg-adm-card'
                          }`}
                        >
                          {syncThemeSlices && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span>連同扇形配色一併換膚</span>
                      </button>

                      {!syncThemeSlices && (
                        <button
                          type="button"
                          onClick={handleApplyRecommendedThemeSlices}
                          className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-adm-line-strong bg-adm-raised hover:bg-adm-hover px-3 text-xs font-semibold text-adm-fg transition cursor-pointer whitespace-nowrap"
                        >
                          <Palette className="w-3.5 h-3.5 shrink-0" />
                          <span>套用推薦扇形色</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Preserved rich dark ThemeArtPreviewBanner cards in both dark and light skins */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {KIOSK_THEME_LIST.map((themeItem) => {
                      const selected = draftThemeId === themeItem.id;
                      return (
                        <button
                          key={themeItem.id}
                          type="button"
                          onClick={() => handleSelectDraftTheme(themeItem.id)}
                          className={`group relative rounded-lg border p-3 text-left transition-all cursor-pointer overflow-hidden ${
                            selected
                              ? 'bg-[#1a1918]'
                              : 'border-[#2a2926] bg-[#141413] hover:border-[#46443f]'
                          }`}
                          style={
                            selected
                              ? {
                                  borderColor: themeItem.accent.hi,
                                  boxShadow: `0 0 18px ${themeItem.accent.glow}`,
                                }
                              : undefined
                          }
                        >
                          <ThemeArtPreviewBanner
                            theme={themeItem}
                            selected={selected}
                          />

                          <div
                            className="font-tech text-[10px] font-bold tracking-wider whitespace-nowrap mb-0.5"
                            style={{ color: themeItem.accent.badgeText }}
                          >
                            {themeItem.badge}
                          </div>
                          <div className="text-xs font-black text-white truncate">
                            {themeItem.name}
                          </div>
                          <div className="text-[11px] text-[#8f8d86] truncate mt-0.5">
                            {themeItem.occasion}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== SECTION B: 今日營運 ==================== */}
      {section === 'ops' && (
        <AdminLogsSection
          campaigns={campaigns}
          selectedCampaignId={selectedId}
          onLogsChanged={() =>
            reloadCampaigns(selectedCampaign?.id, { preserveDraft: true })
          }
          onNotify={showToast}
        />
      )}

      {/* ==================== SECTION C: 門市設定 ==================== */}
      {section === 'settings' && (
        <StoreSettingsPanel
          campaigns={campaigns}
          requireDeviceAuth={requireDeviceAuth}
          autoReturnToLobby={autoReturnToLobby}
          deviceAuthorized={deviceAuthorized}
          deviceSettingBusy={deviceSettingBusy}
          onToggleRequireDeviceAuth={handleToggleRequireDeviceAuth}
          onToggleAutoReturnToLobby={handleToggleAutoReturnToLobby}
          onToggleThisDeviceAuth={handleToggleThisDeviceAuth}
          lobbyThemeSetting={lobbyThemeSetting}
          lobbyThemeBusy={lobbyThemeBusy}
          onUpdateLobbyThemeSetting={handleUpdateLobbyThemeSetting}
          applyingThemeAll={applyingThemeAll}
          syncThemeSlices={syncThemeSlices}
          onToggleSyncThemeSlices={() => setSyncThemeSlices((v) => !v)}
          onApplyThemeToAll={handleApplyThemeToAllCampaigns}
          onSheetsAppliedToAll={async () => {
            await reloadCampaigns(selectedCampaign?.id, { preserveDraft: true });
          }}
          onSheetsUnsavedChange={setSheetsUnsaved}
          onNotify={showToast}
          currentPwdInput={currentPwdInput}
          newPwdInput={newPwdInput}
          confirmPwdInput={confirmPwdInput}
          pwdSaving={pwdSaving}
          pwdError={pwdError}
          onCurrentPwdChange={setCurrentPwdInput}
          onNewPwdChange={setNewPwdInput}
          onConfirmPwdChange={setConfirmPwdInput}
          onChangePassword={handleChangeAdminPassword}
        />
      )}
    </AdminShell>
  );
}
