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
  Eye,
  FileSpreadsheet,
  KeyRound,
  Layers,
  ListOrdered,
  Loader2,
  Lock,
  LogOut,
  Palette,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Sliders,
  Tablet,
  Trash2,
} from 'lucide-react';
import { AdminLogsSection, AdminSheetsSection } from './AdminSheetsAndLogs';
import { CustomSelect } from './CustomSelect';
import { isLightHex, PartialArcWheel } from './PartialArcWheel';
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
}

type AdminTab = 'prizes' | 'settings' | 'sheets' | 'logs';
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

function formatProbPercent(pct: number): string {
  if (!Number.isFinite(pct) || pct <= 0) return '0%';
  if (pct < 0.01) return `${Number(pct.toFixed(4))}%`;
  if (pct < 1) return `${Number(pct.toFixed(3))}%`;
  const rounded2 = Math.round(pct * 100) / 100;
  return Number.isInteger(rounded2 * 10)
    ? `${rounded2.toFixed(1)}%`
    : `${rounded2.toFixed(2)}%`;
}

/**
 * Finds the best fallback normal prize index to absorb weight differences or rounding
 * remainders — strictly NEVER picking a Jackpot (`isJackpot: true`) unless 100% of
 * prizes on the entire wheel are Jackpots.
 */
function pickBestFallbackNormalIndex(prizes: readonly PrizeInput[]): number {
  let bestNormalIdx = -1;
  let bestNormalWeight = -1;
  for (let i = 0; i < prizes.length; i++) {
    const p = prizes[i];
    if (p.isJackpot) continue;
    if (isRetryPrizeLike({ label: p.label, iconKey: p.iconKey, isJackpot: false })) {
      continue;
    }
    const w = Number(p.weight) || 0;
    if (w > bestNormalWeight) {
      bestNormalWeight = w;
      bestNormalIdx = i;
    }
  }
  if (bestNormalIdx !== -1) return bestNormalIdx;

  // Fallback to non-jackpot retry slice if no terminal normal slices exist
  const nonJackpotIdx = prizes.findIndex((p) => !p.isJackpot);
  if (nonJackpotIdx !== -1) return nonJackpotIdx;

  return 0;
}

interface NumericDraftInputProps {
  value: number;
  allowDecimal?: boolean;
  min?: number;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  onChange: (next: number) => void;
  onCommit?: (finalVal: number, initialValOnFocus: number) => void;
}

function parseLocalizedNumber(rawInput: string, allowDecimal: boolean): number | null {
  const halfWidth = rawInput
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/．/g, '.')
    .trim();

  if (halfWidth === '' || halfWidth === '.') return null;
  const cleaned = allowDecimal
    ? halfWidth.replace(/[^0-9.]/g, '')
    : halfWidth.replace(/[^0-9]/g, '');
  if (cleaned === '' || cleaned === '.') return null;

  const firstDot = cleaned.indexOf('.');
  const normalizedStr =
    allowDecimal && firstDot !== -1
      ? cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '')
      : cleaned;

  const num = Number(normalizedStr);
  if (!Number.isFinite(num)) return null;
  return allowDecimal ? Math.max(0, num) : Math.max(0, Math.floor(num));
}

/**
 * Uncontrolled-while-focused numeric input:
 * - Never overwrites DOM `input.value` during typing or macOS/iPadOS Safari CJK IME composition,
 *   completely preventing WebKit's `"1" -> "11"` double-commit bug and cursor jumps.
 * - Allows backspacing to an empty box cleanly and normalizes on blur.
 */
function NumericDraftInput({
  value,
  allowDecimal = false,
  min = 0,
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

  const emitLiveValue = (rawVal: string) => {
    const parsed = parseLocalizedNumber(rawVal, allowDecimal);
    if (parsed !== null) {
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    focusedRef.current = false;
    composingRef.current = false;
    const rawVal = inputRef.current?.value ?? '';
    const parsed = parseLocalizedNumber(rawVal, allowDecimal);
    const safe = parsed === null ? min : Math.max(min, parsed);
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

  const base: PrizeInput[] = [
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
    },
  ];
  return base;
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
}: AdminDashboardClientProps) {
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

  const [showPasswordDrawer, setShowPasswordDrawer] = useState(false);
  const [currentPwdInput, setCurrentPwdInput] = useState('');
  const [newPwdInput, setNewPwdInput] = useState('');
  const [confirmPwdInput, setConfirmPwdInput] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);

  const [storageMode, setStorageMode] = useState(initialStorageMode);
  const [campaigns, setCampaigns] = useState<Campaign[]>(initialCampaigns);
  const [selectedId, setSelectedId] = useState<string>(
    initialCampaigns.find((c) => c.id === initialSelectedCampaignId)?.id ??
      initialCampaigns.find((c) => c.isActive)?.id ??
      initialCampaigns[0]?.id ??
      ''
  );
  const [activeTab, setActiveTab] = useState<AdminTab>('prizes');
  const [expandedPrizeIdx, setExpandedPrizeIdx] = useState<number | null>(0);
  const [showWheelPreview, setShowWheelPreview] = useState<boolean>(false);
  const [editingHeaderMeta, setEditingHeaderMeta] = useState<boolean>(false);
  const headerTierInputRef = useRef<HTMLInputElement>(null);

  const selectedCampaign = useMemo(
    () => campaigns.find((c) => c.id === selectedId) ?? campaigns[0] ?? null,
    [campaigns, selectedId]
  );

  const [draftTierLabel, setDraftTierLabel] = useState(
    selectedCampaign?.tierLabel ?? ''
  );
  const [draftName, setDraftName] = useState(selectedCampaign?.name ?? '');
  const [draftSubtitle, setDraftSubtitle] = useState(selectedCampaign?.subtitle ?? '');
  const [draftRules, setDraftRules] = useState(selectedCampaign?.rulesText ?? '');
  const [draftStatus, setDraftStatus] = useState<CampaignStatus>(
    selectedCampaign?.status ?? 'active'
  );
  const [draftThemeId, setDraftThemeId] = useState<ThemeId>(
    selectedCampaign?.themeId ?? 'classic'
  );
  const [syncThemeSlices, setSyncThemeSlices] = useState(true);
  const [applyingThemeAll, setApplyingThemeAll] = useState(false);
  const [lobbyThemeSetting, setLobbyThemeSetting] = useState<LobbyThemeSetting>(
    initialLobbyThemeSetting
  );
  const [lobbyThemeBusy, setLobbyThemeBusy] = useState(false);
  const [draftWebhookUrl, setDraftWebhookUrl] = useState(
    selectedCampaign?.sheetWebhookUrl ?? ''
  );
  const [draftPrizes, setDraftPrizes] = useState<PrizeInput[]>(
    () =>
      selectedCampaign?.prizes.map((p, idx) => ({
        ...p,
        sortOrder: idx,
        stockModified: false,
      })) ?? []
  );

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const busyRef = useRef(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const token = window.localStorage.getItem('rs_device_token');
      if (token) setDeviceAuthorized(true);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  // Warn before closing/reloading browser tab when there are unsaved changes (#7)
  useEffect(() => {
    if (!dirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
    broadcastKioskSync();
  };

  const loadCampaignIntoDraft = (camp: Campaign | null) => {
    if (!camp) return;
    setSelectedId(camp.id);
    setDraftTierLabel(camp.tierLabel ?? '');
    setDraftName(camp.name);
    setDraftSubtitle(camp.subtitle);
    setDraftRules(camp.rulesText);
    setDraftStatus(camp.status);
    setDraftThemeId(camp.themeId ?? 'classic');
    setDraftWebhookUrl(camp.sheetWebhookUrl);
    setDraftPrizes(
      camp.prizes.map((p, idx) => ({
        ...p,
        sortOrder: idx,
        stockModified: false,
      }))
    );
    setExpandedPrizeIdx(null);
    setDirty(false);
  };

  const reloadCampaigns = async (
    preferId?: string,
    options?: { preserveDraft?: boolean }
  ) => {
    const res = await fetch('/api/admin/campaigns', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    const rawList = (data.campaigns ?? []) as Campaign[];
    // Deduplicate by id to prevent ghost buttons under rapid clicks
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

    // Never wipe unsaved prize/text draft when doing side actions (toggle publish, reorder, void logs, etc.)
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
        nextVal
          ? '已開啟：核銷後自動回滿額選單'
          : '已關閉：核銷後停留於同一轉盤'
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
      showToast(nextVal ? '已開啟門市設備鎖' : '已關閉門市設備鎖');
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
        body: JSON.stringify(
          shouldAuthorize
            ? { authorizeCurrentDevice: true }
            : { revokeCurrentDevice: true }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '變更本機授權狀態失敗');
        return;
      }
      try {
        if (shouldAuthorize && data.deviceToken) {
          window.localStorage.setItem('rs_device_token', data.deviceToken);
        } else if (!shouldAuthorize) {
          window.localStorage.removeItem('rs_device_token');
        }
      } catch {
        // Ignore storage errors
      }
      setDeviceAuthorized(shouldAuthorize);
      showToast(shouldAuthorize ? '本機已授權為門市櫃檯機' : '已解除本機櫃檯授權');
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
      if (data.deviceToken) {
        try {
          window.localStorage.setItem('rs_device_token', data.deviceToken);
        } catch {
          // Ignore storage errors
        }
        setDeviceAuthorized(true);
      }
      setAuthenticated(true);
      setPasswordInput('');
      await reloadCampaigns();
    } catch {
      setAuthError('連線異常，請重試');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (dirty && !confirm('目前尚有未儲存的變更，確定要直接登出嗎？')) {
      return;
    }
    await fetch('/api/admin/auth', { method: 'DELETE' });
    setAuthenticated(false);
  };

  const kioskWinRef = useRef<Window | null>(null);
  const previewWinRef = useRef<Window | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.name = ADMIN_MAIN_WINDOW_NAME;
    }
  }, []);

  const handleOpenOrFocusKiosk = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    if (authenticated && dirty && selectedCampaign && !saving) {
      void handleSaveCampaign();
    } else {
      broadcastKioskSync();
    }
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

  const handleOpenOrFocusPreview = (
    e: React.MouseEvent<HTMLAnchorElement>,
    slug: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    if (authenticated && dirty && selectedCampaign && !saving) {
      void handleSaveCampaign();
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
      if (data.deviceToken) {
        try {
          window.localStorage.setItem('rs_device_token', data.deviceToken);
        } catch {
          // Ignore storage errors
        }
        setDeviceAuthorized(true);
      }
      setCurrentPwdInput('');
      setNewPwdInput('');
      setConfirmPwdInput('');
      setShowPasswordDrawer(false);
      showToast('管理員密碼已更新生效');
    } catch {
      setPwdError('連線異常，請重試');
    } finally {
      setPwdSaving(false);
    }
  };

  if (!authenticated) {
    return (
      <div className="RS-paddock-bg min-h-dvh flex flex-col items-center justify-center p-4">
        <div className="RS-metal-panel w-full max-w-sm rounded-xl border border-[#343330] p-7">
          <div className="flex justify-center mb-6">
            <RidersityLogo height={30} />
          </div>
          <div className="flex items-center justify-center gap-2 text-sm font-bold text-zinc-200 mb-5">
            <Lock className="w-4 h-4 text-[#e60012] shrink-0" />
            <span>轉盤管理後台登入</span>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#9c9a92] mb-1.5">
                管理員密碼
              </label>
              <input
                type="password"
                autoFocus
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••"
                className="h-11 w-full rounded-lg border border-[#343330] bg-black/60 px-3.5 text-center text-lg tracking-[0.35em] text-white focus:border-[#e60012] focus:outline-none"
              />
            </div>

            {authError && (
              <p className="text-xs font-medium text-red-400 text-center">{authError}</p>
            )}

            <button
              type="submit"
              disabled={authLoading || !passwordInput}
              className="h-11 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#e60012] hover:bg-[#ff1a2b] disabled:opacity-40 text-sm font-bold text-white transition cursor-pointer whitespace-nowrap"
            >
              {authLoading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
              <span className="whitespace-nowrap">進入後台</span>
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-white/10 text-center">
            <Link
              href="/"
              onClick={handleOpenOrFocusKiosk}
              className="text-xs text-[#9c9a92] hover:text-white transition"
            >
              返回櫃檯轉盤頁
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const probBreakdown = computePrizeProbabilities(draftPrizes);
  const totalConfiguredWeight = probBreakdown.totalConfiguredWeight;
  const selectedCampIdx = campaigns.findIndex((c) => c.id === selectedCampaign?.id);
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

  const updatePrizeField = <K extends keyof PrizeInput>(
    index: number,
    key: K,
    value: PrizeInput[K]
  ) => {
    const touchesStock =
      key === 'remainingQty' || key === 'totalQty' || key === 'isUnlimited';
    setDraftPrizes((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const nextItem: PrizeInput = {
          ...item,
          [key]: value,
          ...(touchesStock ? { stockModified: true } : {}),
        };
        // Prevent "再轉一次" retry slice from accidentally keeping isJackpot=true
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
      })
    );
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
        // Raising total stock by +Δ adds +Δ to remaining stock (e.g. 10/10 -> 30/30, 0/10 -> 10/20);
        // lowering total stock below remaining clamps remaining down to safeTotal.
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

  const handleAddPrize = () => {
    const themeSlices = activeDraftTheme.recommendedSlices;
    const preset =
      themeSlices.length > 0
        ? themeSlices[draftPrizes.length % themeSlices.length]
        : WHEEL_COLOR_PRESETS[draftPrizes.length % WHEEL_COLOR_PRESETS.length];
    const newIndex = draftPrizes.length;
    setDraftPrizes((prev) => [
      ...prev,
      {
        id: `temp_${Date.now()}`,
        sortOrder: prev.length,
        label: `獎項${prev.length + 1}`,
        description: `門市專屬好禮 ${prev.length + 1}`,
        iconKey: 'gift',
        color: preset.bg,
        textColor: preset.text,
        weight: 10,
        isUnlimited: false,
        totalQty: 10,
        remainingQty: 10,
        showInTicker: true,
        isJackpot: false,
        stockModified: true,
      },
    ]);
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
        remainingQty: src.isUnlimited ? 999 : src.totalQty,
        stockModified: true,
      });
      return next.map((p, idx) => ({ ...p, sortOrder: idx }));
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
      prev.filter((_, idx) => idx !== index).map((p, idx) => ({ ...p, sortOrder: idx }))
    );
    setExpandedPrizeIdx(null);
    setDirty(true);
  };

  const handleNormalizeWeightsTo100 = () => {
    if (totalConfiguredWeight <= 0) return;
    setDraftPrizes((prev) => {
      if (prev.length === 0) return prev;
      // Preserve small non-zero prizes up to 4 decimals (never round 0.04% down to 0%!)
      const scaled = prev.map((p) => {
        const w = Number(p.weight) || 0;
        if (w <= 0) return 0;
        const exact = (w / totalConfiguredWeight) * 100;
        const r2 = Math.round(exact * 100) / 100;
        if (r2 > 0) return r2;
        return Math.max(0.0001, Math.round(exact * 10000) / 10000);
      });
      const sum = scaled.reduce((a, b) => a + b, 0);
      const diff = Math.round((100 - sum) * 10000) / 10000;
      if (Math.abs(diff) > 0) {
        // Strictly absorb rounding remainder into the largest Normal (non-Jackpot) prize
        const targetIdx = pickBestFallbackNormalIndex(prev);
        scaled[targetIdx] = Math.max(
          0,
          Math.round((scaled[targetIdx] + diff) * 10000) / 10000
        );
      }
      return prev.map((p, idx) => ({ ...p, weight: scaled[idx] }));
    });
    setDirty(true);
  };

  const handleFillDiffToNormalPrize = () => {
    const diff = Math.round((100 - totalConfiguredWeight) * 10000) / 10000;
    if (Math.abs(diff) < 0.0001 || draftPrizes.length === 0) return;

    const targetIdx = pickBestFallbackNormalIndex(draftPrizes);
    const targetPrize = draftPrizes[targetIdx];
    if (!targetPrize || targetPrize.isJackpot) {
      alert('目前所有獎項皆設為「頭獎鎖定」，無法自動將差額補入一般獎，請手動調整各格權重。');
      return;
    }

    const currentTargetW = Number(targetPrize.weight) || 0;
    if (currentTargetW + diff >= 0) {
      setDraftPrizes((prev) =>
        prev.map((p, idx) =>
          idx === targetIdx
            ? {
                ...p,
                weight: Math.round((currentTargetW + diff) * 10000) / 10000,
              }
            : p
        )
      );
      setDirty(true);
      return;
    }

    // Excess exceeds the single largest normal prize; absorb across all normal (non-jackpot, non-retry) prizes
    const normalIndices = draftPrizes
      .map((p, idx) => ({ p, idx }))
      .filter(
        ({ p }) =>
          !p.isJackpot &&
          !isRetryPrizeLike({ label: p.label, iconKey: p.iconKey, isJackpot: false })
      );
    const normalSum = normalIndices.reduce(
      (acc, { p }) => acc + (Number(p.weight) || 0),
      0
    );
    const desiredNormalSum = Math.round((normalSum + diff) * 10000) / 10000;
    if (desiredNormalSum <= 0 || normalSum <= 0) {
      alert('目前「頭獎鎖定＋再轉一次」權重總和已達或超過 100，請先手動調降。');
      return;
    }

    setDraftPrizes((prev) => {
      const next = [...prev];
      let allocated = 0;
      for (const { idx } of normalIndices) {
        const w = Number(prev[idx].weight) || 0;
        const scaledW =
          w <= 0
            ? 0
            : Math.max(0.01, Math.round(((w / normalSum) * desiredNormalSum) * 100) / 100);
        next[idx] = { ...prev[idx], weight: scaledW };
        allocated += scaledW;
      }
      const remDiff = Math.round((desiredNormalSum - allocated) * 10000) / 10000;
      next[targetIdx] = {
        ...next[targetIdx],
        weight: Math.max(0, Math.round((next[targetIdx].weight + remDiff) * 10000) / 10000),
      };
      return next;
    });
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
  };

  const applySlicesForTheme = (nextThemeId: ThemeId) => {
    const palette = getThemeConfig(nextThemeId).recommendedSlices;
    if (!palette.length) return;
    setDraftPrizes((prev) =>
      prev.map((p, idx) => {
        const swatch = palette[idx % palette.length];
        return {
          ...p,
          color: swatch.bg,
          textColor: swatch.text,
        };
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
    setToast(`已套用「${activeDraftTheme.name}」扇形配色，請點擊右上儲存變更`);
    setTimeout(() => setToast(null), 2800);
  };

  const handleApplyThemeToAllCampaigns = async () => {
    if (applyingThemeAll) return;
    setApplyingThemeAll(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applyThemeToAll: draftThemeId,
          syncSliceColors: syncThemeSlices,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        alert(data.error || '全館套用主題失敗');
        return;
      }
      if (syncThemeSlices) {
        applySlicesForTheme(draftThemeId);
      }
      // Preserve any unsaved prize/title/rule edits on the current draft if present!
      const hasOtherUnsavedFields =
        selectedCampaign &&
        (draftName !== selectedCampaign.name ||
          draftTierLabel !== (selectedCampaign.tierLabel ?? '') ||
          draftSubtitle !== selectedCampaign.subtitle ||
          draftRules !== selectedCampaign.rulesText ||
          draftStatus !== selectedCampaign.status ||
          draftWebhookUrl !== selectedCampaign.sheetWebhookUrl ||
          draftPrizes.length !== selectedCampaign.prizes.length ||
          draftPrizes.some((p, i) => {
            const orig = selectedCampaign.prizes[i];
            if (!orig) return true;
            return (
              p.label !== orig.label ||
              p.description !== orig.description ||
              p.iconKey !== orig.iconKey ||
              Number(p.weight) !== Number(orig.weight) ||
              Boolean(p.isJackpot) !== Boolean(orig.isJackpot) ||
              Boolean(p.showInTicker) !== Boolean(orig.showInTicker) ||
              Boolean(p.stockModified)
            );
          }));

      await reloadCampaigns(selectedCampaign?.id, {
        preserveDraft: Boolean(hasOtherUnsavedFields),
      });
      showToast(
        hasOtherUnsavedFields
          ? `全館已換膚為「${activeDraftTheme.name}」（本檔其他修改已保留，確認後請點儲存）`
          : `全館所有檔期已完整換膚為「${activeDraftTheme.name}」`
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
          ? `已手動儲存滿額大廳主題為「${chosenTheme.name}」`
          : '滿額大廳已設為自動跟隨首檔上架活動'
      );
    } finally {
      setLobbyThemeBusy(false);
    }
  };

  const handleSaveCampaign = async () => {
    if (!selectedCampaign) return;
    setSaving(true);
    try {
      const payload: CampaignUpsertInput = {
        tierLabel: draftTierLabel,
        name: draftName,
        subtitle: draftSubtitle,
        rulesText: draftRules,
        status: draftStatus,
        themeId: draftThemeId,
        sheetWebhookUrl: draftWebhookUrl,
        prizes: draftPrizes.map((p, idx) => {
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
        return;
      }
      await reloadCampaigns(selectedCampaign.id);
      setEditingHeaderMeta(false);
      showToast('設定已儲存生效');
    } finally {
      setSaving(false);
    }
  };

  // Support Cmd/Ctrl+S instant save & Kiosk-to-Admin cross-tab campaign focus
  const saveFnRef = useRef(handleSaveCampaign);
  saveFnRef.current = handleSaveCampaign;
  const campaignsRef = useRef(campaigns);
  campaignsRef.current = campaigns;
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  useEffect(() => {
    if (!authenticated) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (dirtyRef.current && !saving) {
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
          `櫃檯目前位於「${target.tierLabel || target.name}」（本頁尚有未儲存修改，請先儲存後切換）`
        );
        setTimeout(() => setToast(null), 3200);
        return;
      }
      loadCampaignIntoDraft(target);
      setEditingHeaderMeta(false);
      setToast(`已自動定位至櫃檯當前活動「${target.tierLabel || target.name}」`);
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

  const handleCreateCampaign = async () => {
    if (busyRef.current) return;
    if (dirty && !confirm('目前有尚未儲存的變更，確定要直接建立新活動嗎？')) return;
    busyRef.current = true;
    setBusyAction(true);
    try {
      const sharedWebhook =
        campaigns.find((c) => c.sheetWebhookUrl.trim())?.sheetWebhookUrl ?? '';
      const nextNum = campaigns.length + 1;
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
          themeId: draftThemeId ?? selectedCampaign?.themeId ?? 'classic',
          sheetWebhookUrl: sharedWebhook,
          prizes: buildStarterPrizes(
            draftThemeId ?? selectedCampaign?.themeId ?? 'classic'
          ),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '新增活動失敗');
        return;
      }
      await reloadCampaigns(data.campaign.id);
      setActiveTab('prizes');
      setEditingHeaderMeta(true);
      setTimeout(() => headerTierInputRef.current?.select(), 60);
      showToast('已新增活動檔期，可於上方直接修改級距與標題');
    } finally {
      busyRef.current = false;
      setBusyAction(false);
    }
  };

  const handleDuplicateCampaign = async () => {
    if (!selectedCampaign) return;
    if (
      dirty &&
      !confirm('目前有尚未儲存的變更，複製將以「上次已儲存」的內容為準，確定繼續嗎？')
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
      setEditingHeaderMeta(true);
      setTimeout(() => headerTierInputRef.current?.select(), 60);
      showToast('已複製活動檔期，可於上方直接修改級距與標題');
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
        alert(data.error || '更新上架與開放狀態失敗');
        return;
      }
      if (camp.id === selectedCampaign?.id) {
        setDraftStatus(nextStatus);
      }
      await reloadCampaigns(selectedCampaign?.id, { preserveDraft: true });
      showToast(
        nextStateKey === 'live'
          ? '已設為：櫃檯上架並開放抽獎'
          : nextStateKey === 'paused'
            ? '已設為：櫃檯顯示但暫停抽獎'
            : '已從櫃檯平板下架隱藏'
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
      setActiveTab('prizes');
      showToast('已刪除活動');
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
  const themeUnsavedOnThisCamp =
    Boolean(selectedCampaign) && draftThemeId !== selectedCampaign?.themeId;

  return (
    <div className="min-h-dvh bg-[#0c0c0b] text-[#f2efe9] flex flex-col">
      {/* 1. Single Clean Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-[#0b0b0a]/95 backdrop-blur border-b border-[#262624] px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <RidersityLogo height={22} />
          <span className="hidden sm:inline text-[#383733]">/</span>
          <span className="hidden sm:inline text-xs font-bold tracking-wider text-[#b8b4aa] whitespace-nowrap">
            轉盤管理後台
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/"
            target={KIOSK_MAIN_WINDOW_NAME}
            onClick={handleOpenOrFocusKiosk}
            className="h-8 inline-flex items-center gap-1.5 rounded-md border border-[#343330] bg-white/[0.04] hover:bg-white/[0.09] px-3 text-xs font-bold text-[#f2efe9] transition whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">開啟櫃檯頁</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="h-8 inline-flex items-center gap-1 rounded-md px-2.5 text-xs font-medium text-[#8f8d86] hover:text-white hover:bg-white/[0.05] transition cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">登出</span>
          </button>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-[#111c16] px-4 py-2.5 text-xs font-bold text-emerald-200 shadow-2xl animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {storageMode === 'unconfigured-vercel' ? (
        <div className="max-w-xl mx-auto p-6 mt-10 rounded-xl border border-[#e60012]/50 bg-[#141413]">
          <h2 className="text-lg font-black text-white mb-2">請先於 Vercel 專案掛載 Neon Postgres 資料庫</h2>
          <p className="text-sm text-zinc-300 leading-relaxed">
            請進入 Vercel 專案後台 → 點選上方 <strong>Storage</strong> → 點擊 <strong>Create Database</strong> 並選擇 <strong>Neon</strong>。掛載完成並重新部署後，系統將自動建立所有資料表與預設轉盤活動！
          </p>
        </div>
      ) : (
        <main
          className={`flex-1 max-w-5xl w-full mx-auto px-3 sm:px-6 py-5 space-y-4 ${
            dirty ? 'pb-24' : ''
          }`}
        >
          {/* Global Kiosk Device Authorization Lock, Auto-Return & Password Management Bar */}
          <div className="rounded-xl border border-[#262624] bg-[#141413] overflow-hidden">
            <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck
                  className={`w-4 h-4 shrink-0 ${
                    requireDeviceAuth ? 'text-emerald-400' : 'text-[#8f8d86]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white flex items-center gap-2 flex-wrap">
                    <span className="whitespace-nowrap">櫃檯全域控管</span>
                    <span className="text-[11px] font-normal text-[#8f8d86]">
                      {requireDeviceAuth
                        ? '已啟用門市平板授權鎖'
                        : '目前開放所有連線裝置抽獎'}
                      {campaigns.length > 1
                        ? autoReturnToLobby
                          ? ' · 核銷後自動回滿額選單'
                          : ' · 核銷後停留同一轉盤'
                        : ''}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 flex-wrap">
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoReturnToLobby}
                  disabled={deviceSettingBusy}
                  onClick={handleToggleAutoReturnToLobby}
                  title="多檔活動上架時，客人核銷完是否自動跳回滿額級距大廳（避免下一位客人誤抽錯門檻）"
                  className="inline-flex items-center gap-2 text-xs font-bold text-[#d4d0c8] cursor-pointer select-none whitespace-nowrap"
                >
                  <span
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                      autoReturnToLobby ? 'bg-emerald-500' : 'bg-[#343330]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                        autoReturnToLobby ? 'translate-x-[18px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </span>
                  <span>核銷回選單</span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={requireDeviceAuth}
                  disabled={deviceSettingBusy}
                  onClick={handleToggleRequireDeviceAuth}
                  className="inline-flex items-center gap-2 text-xs font-bold text-[#d4d0c8] cursor-pointer select-none whitespace-nowrap"
                >
                  <span
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                      requireDeviceAuth ? 'bg-emerald-500' : 'bg-[#343330]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                        requireDeviceAuth ? 'translate-x-[18px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </span>
                  <span>{requireDeviceAuth ? '設備鎖開啟' : '設備鎖關閉'}</span>
                </button>

                <button
                  type="button"
                  disabled={deviceSettingBusy}
                  onClick={handleToggleThisDeviceAuth}
                  className={`h-8 inline-flex items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    deviceAuthorized
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                      : 'border-[#343330] bg-[#0b0b0a] text-[#d4d0c8] hover:bg-white/5'
                  }`}
                >
                  <Tablet className="w-3.5 h-3.5 shrink-0" />
                  <span>{deviceAuthorized ? '本機已設為櫃檯機' : '授權本機為櫃檯機'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordDrawer((v) => !v);
                    setPwdError(null);
                  }}
                  className={`h-8 inline-flex items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    showPasswordDrawer
                      ? 'border-[#e60012] bg-[#e60012]/15 text-white'
                      : 'border-[#343330] bg-[#0b0b0a] text-[#d4d0c8] hover:bg-white/5'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5 shrink-0" />
                  <span>修改密碼</span>
                </button>
              </div>
            </div>

            {showPasswordDrawer && (
              <form
                onSubmit={handleChangeAdminPassword}
                className="px-4 py-3.5 bg-[#10100f] border-t border-[#242422] space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-[#9c9a92] mb-1">
                      目前管理密碼
                    </label>
                    <input
                      type="password"
                      value={currentPwdInput}
                      onChange={(e) => setCurrentPwdInput(e.target.value)}
                      placeholder="輸入目前密碼"
                      className="h-9 w-full rounded-lg border border-[#343330] bg-[#090908] px-3 text-xs text-white focus:border-[#e60012] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#9c9a92] mb-1">
                      新管理密碼（至少 4 碼）
                    </label>
                    <input
                      type="password"
                      value={newPwdInput}
                      onChange={(e) => setNewPwdInput(e.target.value)}
                      placeholder="輸入新密碼"
                      className="h-9 w-full rounded-lg border border-[#343330] bg-[#090908] px-3 text-xs text-white focus:border-[#e60012] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#9c9a92] mb-1">
                      再次確認新密碼
                    </label>
                    <input
                      type="password"
                      value={confirmPwdInput}
                      onChange={(e) => setConfirmPwdInput(e.target.value)}
                      placeholder="再次輸入新密碼"
                      className="h-9 w-full rounded-lg border border-[#343330] bg-[#090908] px-3 text-xs text-white focus:border-[#e60012] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] text-[#8f8d86]">
                    {pwdError ? (
                      <span className="text-red-400 font-bold">{pwdError}</span>
                    ) : (
                      <span>更新密碼後本機會自動保持授權，其他未重新授權裝置將立即失效。</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      disabled={pwdSaving}
                      onClick={() => {
                        setShowPasswordDrawer(false);
                        setPwdError(null);
                      }}
                      className="h-8 inline-flex items-center rounded-lg border border-white/15 bg-black/40 hover:bg-white/10 px-3 text-xs text-zinc-300 transition cursor-pointer whitespace-nowrap"
                    >
                      <span>取消</span>
                    </button>
                    <button
                      type="submit"
                      disabled={pwdSaving}
                      className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-[#e60012] hover:bg-[#ff1a2b] disabled:opacity-40 px-3.5 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap"
                    >
                      {pwdSaving && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
                      <span>確認更新密碼</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>

          {/* 2. Clean Horizontal Campaign Pill Bar (Shows Tier + Title + Live Status) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {campaigns.map((camp, cIdx) => {
              const isSelected = camp.id === selectedCampaign?.id;
              const liveTier = isSelected ? draftTierLabel : camp.tierLabel;
              const liveTitle = isSelected ? draftName : camp.name;
              const campProb = computePrizeProbabilities(
                isSelected ? draftPrizes : camp.prizes
              );
              const isOut = camp.isActive && !campProb.canDraw;
              const isPaused = camp.isActive && camp.status !== 'active';

              return (
                <button
                  key={camp.id}
                  type="button"
                  onClick={() => {
                    if (isSelected) return;
                    if (
                      dirty &&
                      !confirm('目前編輯中的活動尚有未儲存變更，確定要放棄並切換檔期嗎？')
                    ) {
                      return;
                    }
                    setEditingHeaderMeta(false);
                    loadCampaignIntoDraft(camp);
                  }}
                  className={`h-9 inline-flex items-center gap-2 rounded-lg border px-3 text-xs font-bold transition cursor-pointer shrink-0 whitespace-nowrap ${
                    isSelected
                      ? 'border-[#e60012] bg-[#e60012]/15 text-white'
                      : 'border-[#282825] bg-[#141413] text-[#b8b4aa] hover:text-white hover:border-[#3d3c38]'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      !camp.isActive
                        ? 'bg-zinc-600'
                        : isOut
                          ? 'bg-red-400 shadow-[0_0_6px_#f87171]'
                          : isPaused
                            ? 'bg-amber-400'
                            : 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                    }`}
                  />
                  <span>{liveTier || `檔期 ${cIdx + 1}`}</span>
                  {liveTitle && liveTitle !== liveTier && (
                    <span className="hidden sm:inline text-[11px] font-medium text-[#8f8d86] max-w-[115px] truncate">
                      · {liveTitle}
                    </span>
                  )}
                  {!camp.isActive ? (
                    <span className="rounded bg-white/[0.07] px-1.5 py-0.2 text-[10px] font-bold text-[#8f8d86]">
                      下架
                    </span>
                  ) : isOut ? (
                    <span className="rounded bg-red-500/20 px-1.5 py-0.2 text-[10px] font-bold text-red-300">
                      待補貨
                    </span>
                  ) : isPaused ? (
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.2 text-[10px] font-bold text-amber-300">
                      暫停
                    </span>
                  ) : null}
                </button>
              );
            })}

            <button
              type="button"
              disabled={busyAction}
              onClick={handleCreateCampaign}
              className="h-9 inline-flex items-center gap-1 rounded-lg border border-dashed border-[#3d3c38] hover:border-[#e60012] px-3 text-xs font-bold text-[#b8b4aa] hover:text-white transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>新增檔期</span>
            </button>
          </div>

          {duplicateActiveTierLabels.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-100">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  目前有多檔上架活動使用相同的級距短標「
                  <strong className="text-white">
                    {duplicateActiveTierLabels.join('、')}
                  </strong>
                  」，建議區分不同門檻名稱以免櫃檯選錯。
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingHeaderMeta(true);
                  setTimeout(() => headerTierInputRef.current?.select(), 40);
                }}
                className="h-7 inline-flex items-center gap-1 rounded-md bg-amber-400 hover:brightness-105 px-2.5 text-[11px] font-black text-[#171206] transition cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3 h-3 shrink-0" />
                <span>修改本檔級距名稱</span>
              </button>
            </div>
          )}

          {selectedCampaign && (
            <div className="rounded-xl border border-[#262624] bg-[#141413] overflow-hidden shadow-xl">
              {/* 3. Unified Campaign Summary, Inline Quick-Rename & Operational State Header */}
              <div className="px-4 sm:px-6 py-4 border-b border-[#242422] bg-[#171715] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h1
                        onClick={() => {
                          setEditingHeaderMeta((v) => !v);
                          if (!editingHeaderMeta) {
                            setTimeout(() => headerTierInputRef.current?.focus(), 40);
                          }
                        }}
                        title="點擊快速修改級距短標與活動標題"
                        className="text-base sm:text-lg font-black text-white truncate cursor-pointer hover:text-[#ffd88a] transition"
                      >
                        {draftName || selectedCampaign.name}
                      </h1>
                      {draftTierLabel && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingHeaderMeta((v) => !v);
                            if (!editingHeaderMeta) {
                              setTimeout(() => headerTierInputRef.current?.select(), 40);
                            }
                          }}
                          className="rounded bg-white/10 hover:bg-white/15 px-2 py-0.5 text-[11px] font-bold text-[#e6dfd1] transition cursor-pointer whitespace-nowrap"
                        >
                          {draftTierLabel}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingHeaderMeta((v) => !v);
                          if (!editingHeaderMeta) {
                            setTimeout(() => headerTierInputRef.current?.focus(), 40);
                          }
                        }}
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                          editingHeaderMeta
                            ? 'border-[#e60012] bg-[#e60012]/15 text-white'
                            : 'border-white/15 bg-black/45 hover:bg-white/[0.08] text-[#b8b4aa] hover:text-white'
                        }`}
                      >
                        <Pencil className="w-2.5 h-2.5 shrink-0" />
                        <span>改名／級距</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('settings')}
                        className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-black/45 hover:bg-white/[0.08] px-2 py-0.5 text-[11px] font-bold text-[#d4d0c8] transition cursor-pointer whitespace-nowrap"
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: activeDraftTheme.previewSwatches[0] }}
                        />
                        <span>{activeDraftTheme.badge}</span>
                      </button>
                    </div>
                    <p className="text-xs text-[#8f8d86] mt-0.5">
                      共 {draftPrizes.length} 個獎項 · 權重總和{' '}
                      <span
                        className={
                          Math.abs(totalConfiguredWeight - 100) < 0.05
                            ? 'text-emerald-400 font-bold'
                            : 'text-[#e6b43c] font-bold'
                        }
                      >
                        {Math.round(totalConfiguredWeight * 100) / 100}
                      </span>
                    </p>
                  </div>

                  {/* Right: Unified Instant-Save Operational Status + Primary Save Button */}
                  <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                    <div className="w-[172px] sm:w-[186px]">
                      <CustomSelect
                        size="sm"
                        value={currentOperationalState}
                        options={[
                          {
                            value: 'live',
                            label: '櫃檯上架 · 開放抽獎',
                            icon: (
                              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                            ),
                          },
                          {
                            value: 'paused',
                            label: '櫃檯上架 · 暫停抽獎',
                            icon: (
                              <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                            ),
                          },
                          {
                            value: 'hidden',
                            label: '櫃檯下架 · 隱藏入口',
                            icon: (
                              <span className="w-2 h-2 rounded-full bg-zinc-500 inline-block" />
                            ),
                          },
                        ]}
                        onChange={(val) =>
                          handleChangeOperationalState(
                            selectedCampaign,
                            val as OperationalStateKey
                          )
                        }
                      />
                    </div>

                    {(activeTab === 'prizes' || activeTab === 'settings') && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSaveCampaign}
                        className={`h-9 inline-flex items-center gap-1.5 rounded-lg px-4 text-xs font-black text-white transition cursor-pointer whitespace-nowrap ${
                          dirty
                            ? 'bg-[#e60012] hover:bg-[#ff1a2b] shadow-[0_0_16px_rgba(230,0,18,0.45)]'
                            : 'bg-[#2c2c29] hover:bg-[#3a3935] text-[#d4d0c8]'
                        }`}
                      >
                        {saving ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                          <Save className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{dirty ? '儲存變更' : '已儲存'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Quick-Rename Bar (Accessible from Tab 1 without digging into Tab 2!) */}
                {editingHeaderMeta && (
                  <div className="pt-3 border-t border-[#282825] grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end animate-fadeIn">
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-[#9c9a92] mb-1">
                        櫃檯級距短標
                      </label>
                      <input
                        ref={headerTierInputRef}
                        type="text"
                        maxLength={14}
                        placeholder="如：滿 3,000 元"
                        value={draftTierLabel}
                        onChange={(e) => {
                          setDraftTierLabel(e.target.value);
                          setDirty(true);
                        }}
                        className="h-9 w-full rounded-lg border border-[#343330] bg-[#0b0b0a] px-3 text-xs font-bold text-white focus:border-[#e60012] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-[#9c9a92] mb-1">
                        活動主標題
                      </label>
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => {
                          setDraftName(e.target.value);
                          setDirty(true);
                        }}
                        className="h-9 w-full rounded-lg border border-[#343330] bg-[#0b0b0a] px-3 text-xs font-bold text-white focus:border-[#e60012] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-[#9c9a92] mb-1">
                        櫃檯副標題
                      </label>
                      <input
                        type="text"
                        value={draftSubtitle}
                        onChange={(e) => {
                          setDraftSubtitle(e.target.value);
                          setDirty(true);
                        }}
                        className="h-9 w-full rounded-lg border border-[#343330] bg-[#0b0b0a] px-3 text-xs text-white focus:border-[#e60012] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
                      {dirty ? (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={handleSaveCampaign}
                          className="h-9 w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#e60012] hover:bg-[#ff1a2b] px-3 text-xs font-black text-white transition cursor-pointer whitespace-nowrap"
                        >
                          {saving && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
                          <span>儲存標題</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingHeaderMeta(false)}
                          className="h-9 w-full inline-flex items-center justify-center rounded-lg border border-[#343330] bg-[#0b0b0a] hover:bg-white/5 px-3 text-xs font-bold text-zinc-300 transition cursor-pointer whitespace-nowrap"
                        >
                          <span>收合</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 4. Focused 4-Tab Bar (Zero clutter per tab!) */}
              <div className="grid grid-cols-4 border-b border-[#242422] bg-[#111110]">
                {(
                  [
                    { key: 'prizes', label: '獎品與機率', icon: Sliders },
                    { key: 'settings', label: '主題與設定', icon: Palette },
                    { key: 'sheets', label: '試算表同步', icon: FileSpreadsheet },
                    { key: 'logs', label: '中獎明細', icon: ListOrdered },
                  ] as const
                ).map(({ key, label, icon: Icon }) => {
                  const active = activeTab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveTab(key)}
                      className={`h-11 inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1 sm:px-2 text-[11px] sm:text-xs font-bold border-b-2 outline-none focus:outline-none transition cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#e60012] text-white bg-white/[0.03]'
                          : 'border-transparent text-[#8f8d86] hover:text-zinc-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* ==================== TAB 1: CLEAN ACCORDION PRIZE LIST ==================== */}
              {activeTab === 'prizes' && (
                <div className="p-4 sm:p-6 space-y-4">
                  {/* Compact Single-Line Toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={handleAddPrize}
                        className="h-8 inline-flex items-center gap-1.5 rounded-md bg-[#e60012] hover:bg-[#ff1a2b] px-3 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5 shrink-0" />
                        <span>新增獎項</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowWheelPreview((v) => !v)}
                        className={`h-8 inline-flex items-center gap-1.5 rounded-md border px-3 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                          showWheelPreview
                            ? 'border-[#e60012] bg-[#e60012]/15 text-white'
                            : 'border-[#32312e] bg-white/[0.03] text-[#b8b4aa] hover:text-white'
                        }`}
                      >
                        <Palette className="w-3.5 h-3.5 shrink-0" />
                        <span>{showWheelPreview ? '收合轉盤預覽' : '預覽轉盤配色'}</span>
                      </button>

                      <Link
                        href={`/c/${selectedCampaign.slug}`}
                        target={KIOSK_PREVIEW_WINDOW_NAME}
                        onClick={(e) => handleOpenOrFocusPreview(e, selectedCampaign.slug)}
                        className="h-8 inline-flex items-center gap-1.5 rounded-md border border-[#32312e] bg-white/[0.03] hover:bg-white/[0.08] px-3 text-xs font-bold text-[#ffd88a] transition whitespace-nowrap"
                      >
                        <Play className="w-3 h-3 shrink-0" />
                        <span>{dirty ? '儲存並試轉' : '試轉預覽'}</span>
                      </Link>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={handleFillDiffToNormalPrize}
                        disabled={Math.abs(totalConfiguredWeight - 100) < 0.001}
                        className="h-8 inline-flex items-center rounded-md border border-[#32312e] bg-white/[0.03] hover:bg-white/[0.07] disabled:opacity-35 px-2.5 text-xs font-medium text-[#b8b4aa] hover:text-white transition cursor-pointer whitespace-nowrap"
                      >
                        <span>差額補入一般獎</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleNormalizeWeightsTo100}
                        className="h-8 inline-flex items-center rounded-md border border-[#32312e] bg-white/[0.03] hover:bg-white/[0.07] px-2.5 text-xs font-medium text-[#b8b4aa] hover:text-white transition cursor-pointer whitespace-nowrap"
                      >
                        <span>等比換算 100%</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRefillAllStock}
                        className="h-8 inline-flex items-center gap-1 rounded-md border border-[#32312e] bg-white/[0.03] hover:bg-white/[0.07] px-2.5 text-xs font-medium text-[#b8b4aa] hover:text-white transition cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-3 h-3 shrink-0" />
                        <span>補滿庫存</span>
                      </button>
                    </div>
                  </div>

                  {totalConfiguredWeight > 0 &&
                    Math.abs(totalConfiguredWeight - 100) >= 0.05 && (
                      <div className="rounded-xl border border-[#e6b43c]/35 bg-[#e6b43c]/[0.07] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#f2e2b8]">
                        <span>
                          目前手動權重總和為{' '}
                          <strong className="text-white font-mono">
                            {Math.round(totalConfiguredWeight * 1000) / 1000}
                          </strong>
                          （可自由維持任意比例，或一鍵將差額補入保底一般獎，絕不變動頭獎設定）
                        </span>
                        <button
                          type="button"
                          onClick={handleFillDiffToNormalPrize}
                          className="h-7 inline-flex items-center rounded-md bg-[#e6b43c] hover:brightness-105 px-2.5 text-[11px] font-black text-[#141109] transition cursor-pointer whitespace-nowrap"
                        >
                          差額補入一般獎（不動頭獎）
                        </button>
                      </div>
                    )}

                  {/* Collapsible Live Wheel Preview */}
                  {showWheelPreview && (
                    <div className="rounded-xl border border-[#2a2927] bg-[#0e0e0d] p-4 flex flex-col items-center">
                      <PartialArcWheel
                        prizes={draftPrizes.map((p, i) => ({
                          id: p.id || String(i),
                          label: p.label || `獎項${i + 1}`,
                          description: p.description,
                          iconKey: p.iconKey,
                          color: p.color,
                          textColor: p.textColor,
                          isAvailable:
                            (Number(p.weight) || 0) > 0 &&
                            (p.isUnlimited || Number(p.remainingQty) > 0),
                          isJackpot: Boolean(p.isJackpot),
                        }))}
                        spinning={false}
                        targetPrizeIndex={null}
                        spinTriggerId={0}
                        viewMode="full-preview"
                        themeId={draftThemeId}
                      />
                    </div>
                  )}

                  {!probBreakdown.canDraw &&
                    probBreakdown.haltReason === 'NORMAL_DEPLETED' && (
                      <div className="rounded-xl border border-amber-500/40 bg-amber-950/35 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-100">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>
                          目前一般獎項庫存皆為 0：系統已自動暫停開抽以保護頭獎固定機率不被放大，請補充一般獎項庫存或將保底獎設為無限量。
                        </span>
                      </div>
                    )}

                  {/* Clean Table-Style Accordion Rows */}
                  <div className="rounded-xl border border-[#282825] bg-[#0e0e0d] divide-y divide-[#222220] overflow-hidden">
                    {draftPrizes.map((prize, idx) => {
                      const isExpanded = expandedPrizeIdx === idx;
                      const actualProb = probBreakdown.percentages[idx] ?? 0;
                      const lightTile = isLightHex(prize.color);

                      return (
                        <div key={prize.id || idx} className="transition-colors">
                          {/* COMPACT SUMMARY ROW (1 Clean Line per Prize!) */}
                          <div
                            onClick={() =>
                              setExpandedPrizeIdx(isExpanded ? null : idx)
                            }
                            className={`flex items-center justify-between gap-2 sm:gap-2.5 px-2.5 sm:px-3.5 py-2.5 sm:py-3 cursor-pointer select-none ${
                              isExpanded ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
                            }`}
                          >
                            {/* Left: Index + Color/Icon Tile + Name */}
                            <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                              <span className="hidden xs:inline sm:inline font-tech text-[11px] text-[#787670] w-4 sm:w-5 shrink-0">
                                {String(idx + 1).padStart(2, '0')}
                              </span>

                              <span className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-lg border border-white/15 bg-[#121211] flex items-center justify-center shrink-0 shadow-inner">
                                <PrizeIcon
                                  iconKey={prize.iconKey}
                                  size={26}
                                  className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
                                />
                                <span
                                  title={`扇形底色 ${prize.color}`}
                                  className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border shadow ${
                                    lightTile ? 'border-black/40' : 'border-white/50'
                                  }`}
                                  style={{ backgroundColor: prize.color }}
                                />
                              </span>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                  <span className="text-xs sm:text-sm font-bold text-white truncate max-w-full">
                                    {prize.label || `獎項 ${idx + 1}`}
                                  </span>
                                  {prize.isJackpot && (
                                    <span className="inline-flex items-center gap-1 rounded bg-[#e6b43c]/15 border border-[#e6b43c]/40 px-1.5 py-0.5 text-[10px] font-bold text-[#f3cf7a] shrink-0 whitespace-nowrap">
                                      <Crown className="w-2.5 h-2.5 shrink-0" />
                                      <span className="hidden sm:inline">頭獎鎖定</span>
                                      <span className="sm:hidden">頭獎</span>
                                    </span>
                                  )}
                                  {!prize.isUnlimited && Number(prize.remainingQty) <= 0 && (
                                    <span className="inline-flex items-center rounded bg-red-500/15 border border-red-500/35 px-1.5 py-0.5 text-[10px] font-bold text-red-300 shrink-0 whitespace-nowrap">
                                      已完售
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-[#8f8d86] truncate">
                                  {prize.description}
                                </div>
                              </div>
                            </div>

                            {/* Right: Quick Weight Input + Live % + Mobile-Visible Stock Summary + Expand Arrow */}
                            <div
                              className="flex items-center gap-1.5 sm:gap-3 shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="flex items-center gap-1 sm:gap-1.5">
                                <NumericDraftInput
                                  allowDecimal
                                  min={0}
                                  ariaLabel="機率權重"
                                  value={prize.weight}
                                  onChange={(nextVal) =>
                                    updatePrizeField(idx, 'weight', nextVal)
                                  }
                                  className="h-8 w-12 sm:w-16 rounded-md border border-[#343330] bg-[#171715] px-1.5 sm:px-2 text-right text-xs font-mono font-bold text-white focus:border-[#e60012] focus:outline-none"
                                />
                                <span
                                  className={`w-12 sm:w-14 text-right font-mono text-[11px] sm:text-xs font-bold whitespace-nowrap ${
                                    actualProb <= 0
                                      ? 'text-red-400'
                                      : prize.isJackpot
                                        ? 'text-[#f3cf7a]'
                                        : 'text-emerald-400'
                                  }`}
                                >
                                  {formatProbPercent(actualProb)}
                                </span>
                              </div>

                              <div className="flex items-center justify-end min-w-[40px] sm:w-20 text-[11px] sm:text-xs font-mono">
                                {prize.isUnlimited ? (
                                  <span className="rounded bg-white/5 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] text-[#9c9a92] whitespace-nowrap">
                                    <span className="sm:hidden">無限</span>
                                    <span className="hidden sm:inline">無限量</span>
                                  </span>
                                ) : (
                                  <span
                                    className={`whitespace-nowrap ${
                                      prize.remainingQty === 0
                                        ? 'text-red-400 font-bold'
                                        : 'text-[#d4d0c8]'
                                    }`}
                                  >
                                    {prize.remainingQty}/{prize.totalQty}
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedPrizeIdx(isExpanded ? null : idx)
                                }
                                aria-label="展開詳細設定"
                                className="p-1.5 rounded-md text-[#8f8d86] hover:text-white hover:bg-white/10 cursor-pointer"
                              >
                                <ChevronDown
                                  className={`w-4 h-4 transition-transform ${
                                    isExpanded ? 'rotate-180 text-white' : ''
                                  }`}
                                />
                              </button>
                            </div>
                          </div>

                          {/* EXPANDED SYMMETRICAL DETAIL DRAWER */}
                          {isExpanded && (
                            <div className="px-4 pb-4 pt-3 bg-[#131312] border-t border-[#222220] space-y-4">
                              {/* Row A: Wheel Label & Full Prize Description */}
                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                                <div className="sm:col-span-4">
                                  <label className="block text-xs font-bold text-[#9c9a92] mb-1.5">
                                    轉盤扇形文字
                                  </label>
                                  <input
                                    type="text"
                                    maxLength={14}
                                    value={prize.label}
                                    onChange={(e) =>
                                      updatePrizeField(idx, 'label', e.target.value)
                                    }
                                    className="h-10 w-full rounded-lg border border-[#343330] bg-[#0b0b0a] px-3 text-sm font-bold text-white focus:border-[#e60012] focus:outline-none"
                                  />
                                </div>

                                <div className="sm:col-span-8">
                                  <label className="block text-xs font-bold text-[#9c9a92] mb-1.5">
                                    完整獎項說明
                                  </label>
                                  <input
                                    type="text"
                                    value={prize.description}
                                    onChange={(e) =>
                                      updatePrizeField(idx, 'description', e.target.value)
                                    }
                                    className="h-10 w-full rounded-lg border border-[#343330] bg-[#0b0b0a] px-3 text-sm text-white focus:border-[#e60012] focus:outline-none"
                                  />
                                </div>
                              </div>

                              {/* Row B: Safari-Fixed Icon Select + Stock Mode + Jackpot & Ticker Switches */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-3 items-end">
                                {/* Custom Cross-Browser Select with Live Vector Icons */}
                                <div className="md:col-span-3">
                                  <label className="block text-xs font-bold text-[#9c9a92] mb-1.5">
                                    獎項圖示
                                  </label>
                                  <CustomSelect
                                    value={prize.iconKey}
                                    options={PRIZE_ICON_OPTIONS.map((opt) => ({
                                      value: opt.key,
                                      label: opt.label,
                                      icon: <PrizeIcon iconKey={opt.key} size={20} />,
                                    }))}
                                    onChange={(nextVal) =>
                                      updatePrizeField(idx, 'iconKey', nextVal as PrizeIconKey)
                                    }
                                  />
                                </div>

                                {/* Stock Limit Controls */}
                                <div className="md:col-span-5">
                                  <div className="flex items-center justify-between gap-2 mb-1.5">
                                    <label className="text-xs font-bold text-[#9c9a92] whitespace-nowrap">
                                      手動庫存配置
                                    </label>
                                    <div className="flex items-center gap-1.5">
                                      {!prize.isUnlimited &&
                                        prize.remainingQty < prize.totalQty && (
                                          <button
                                            type="button"
                                            onClick={() => handleRefillSinglePrize(idx)}
                                            className="rounded px-2 py-0.5 text-[11px] font-bold bg-white/5 text-[#d4d0c8] border border-white/10 hover:text-white hover:bg-white/10 transition cursor-pointer whitespace-nowrap"
                                          >
                                            補滿此項
                                          </button>
                                        )}
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updatePrizeField(
                                            idx,
                                            'isUnlimited',
                                            !prize.isUnlimited
                                          )
                                        }
                                        className={`rounded px-2 py-0.5 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                                          prize.isUnlimited
                                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                            : 'bg-white/5 text-[#9c9a92] border border-white/10 hover:text-white'
                                        }`}
                                      >
                                        {prize.isUnlimited ? '無限量：開' : '切換無限量'}
                                      </button>
                                    </div>
                                  </div>

                                  {prize.isUnlimited ? (
                                    <div className="h-10 rounded-lg border border-[#282825] bg-[#0b0b0a]/60 px-3 flex items-center text-xs text-[#8f8d86]">
                                      無限量供應
                                    </div>
                                  ) : (
                                    <div className="grid grid-cols-2 gap-2">
                                      <div className="relative flex items-center">
                                        <span className="pointer-events-none absolute left-2.5 text-[11px] font-bold text-[#8f8d86] select-none">
                                          剩餘
                                        </span>
                                        <NumericDraftInput
                                          min={0}
                                          placeholder="0"
                                          ariaLabel="剩餘庫存"
                                          value={prize.remainingQty}
                                          onChange={(nextVal) =>
                                            updatePrizeField(idx, 'remainingQty', nextVal)
                                          }
                                          onCommit={(finalRem) =>
                                            syncTotalQtyFloor(idx, finalRem)
                                          }
                                          className="h-10 w-full rounded-lg border border-[#343330] bg-[#0b0b0a] pl-11 pr-2.5 text-right text-sm font-mono font-bold text-white focus:border-[#e60012] focus:outline-none"
                                        />
                                      </div>
                                      <div className="relative flex items-center">
                                        <span className="pointer-events-none absolute left-2.5 text-[11px] font-bold text-[#8f8d86] select-none">
                                          總數
                                        </span>
                                        <NumericDraftInput
                                          min={1}
                                          placeholder="1"
                                          ariaLabel="總數庫存"
                                          value={prize.totalQty}
                                          onChange={(nextVal) =>
                                            updatePrizeField(idx, 'totalQty', nextVal)
                                          }
                                          onCommit={(finalTotal, prevTotalOnFocus) =>
                                            handleCommitTotalQty(
                                              idx,
                                              finalTotal,
                                              prevTotalOnFocus
                                            )
                                          }
                                          className="h-10 w-full rounded-lg border border-[#343330] bg-[#0b0b0a] pl-11 pr-2.5 text-right text-sm font-mono text-zinc-300 focus:border-[#e60012] focus:outline-none"
                                        />
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* Grand Jackpot Lock & Effect Switch (Auto-disabled on Retry slice) */}
                                <div className="md:col-span-2">
                                  <label className="block text-xs font-bold text-[#9c9a92] mb-1.5 whitespace-nowrap">
                                    等級與機率鎖定
                                  </label>
                                  {isRetryPrizeLike({
                                    label: prize.label,
                                    iconKey: prize.iconKey,
                                    isJackpot: false,
                                  }) ? (
                                    <div className="h-10 w-full rounded-lg border border-[#2c2b28] bg-[#0b0b0a]/60 px-2.5 flex items-center justify-between text-xs font-bold text-[#8f8d86] select-none whitespace-nowrap">
                                      <span>免費重轉鎖定</span>
                                      <span className="w-2 h-2 rounded-full bg-amber-400/70 shrink-0" />
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updatePrizeField(
                                          idx,
                                          'isJackpot',
                                          !prize.isJackpot
                                        )
                                      }
                                      className={`h-10 w-full rounded-lg border px-2.5 flex items-center justify-between gap-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                                        prize.isJackpot
                                          ? 'border-[#e6b43c]/50 bg-[#e6b43c]/15 text-[#f3cf7a]'
                                          : 'border-[#343330] bg-[#0b0b0a] text-[#8f8d86]'
                                      }`}
                                    >
                                      <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                        <Crown className="w-3.5 h-3.5 shrink-0" />
                                        <span>
                                          {prize.isJackpot ? '頭獎鎖定' : '一般補位'}
                                        </span>
                                      </span>
                                      <span
                                        className={`w-2 h-2 rounded-full shrink-0 ${
                                          prize.isJackpot ? 'bg-[#e6b43c]' : 'bg-zinc-600'
                                        }`}
                                      />
                                    </button>
                                  )}
                                </div>

                                {/* Ticker Visibility Toggle Button */}
                                <div className="md:col-span-2">
                                  <label className="block text-xs font-bold text-[#9c9a92] mb-1.5 whitespace-nowrap">
                                    前台得獎榜單
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updatePrizeField(idx, 'showInTicker', !prize.showInTicker)
                                    }
                                    className={`h-10 w-full rounded-lg border px-2.5 flex items-center justify-between gap-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                                      prize.showInTicker
                                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                        : 'border-[#343330] bg-[#0b0b0a] text-[#8f8d86]'
                                    }`}
                                  >
                                    <span className="whitespace-nowrap">
                                      {prize.showInTicker ? '顯示榜單' : '隱藏榜單'}
                                    </span>
                                    <span
                                      className={`w-2 h-2 rounded-full shrink-0 ${
                                        prize.showInTicker ? 'bg-emerald-400' : 'bg-zinc-600'
                                      }`}
                                    />
                                  </button>
                                </div>
                              </div>

                              {/* Row C: Clean Color Swatches + Reorder & Delete Actions */}
                              <div className="pt-3 border-t border-[#222220] flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-xs font-bold text-[#9c9a92] mr-1">
                                    配色
                                  </span>
                                  {mergedColorSwatches.map((swatch) => (
                                    <button
                                      key={swatch.bg}
                                      type="button"
                                      title={swatch.name}
                                      onClick={() => {
                                        updatePrizeField(idx, 'color', swatch.bg);
                                        updatePrizeField(idx, 'textColor', swatch.text);
                                      }}
                                      className={`w-6 h-6 rounded-full border transition cursor-pointer ${
                                        prize.color.toLowerCase() === swatch.bg.toLowerCase()
                                          ? 'border-white scale-110 ring-2 ring-[#e60012]'
                                          : 'border-white/25 hover:scale-105'
                                      }`}
                                      style={{ backgroundColor: swatch.bg }}
                                    />
                                  ))}

                                  {/* Custom Color Swatch Circle (Hides ugly native browser color rectangle!) */}
                                  <label
                                    title="自訂色碼"
                                    className="relative w-6 h-6 rounded-full border border-dashed border-white/45 flex items-center justify-center cursor-pointer hover:border-white overflow-hidden"
                                    style={{ backgroundColor: prize.color }}
                                  >
                                    <Palette
                                      className="w-3 h-3"
                                      style={{
                                        color: lightTile ? '#111110' : '#ffffff',
                                      }}
                                    />
                                    <input
                                      type="color"
                                      value={prize.color}
                                      onChange={(e) => {
                                        const hex = e.target.value;
                                        updatePrizeField(idx, 'color', hex);
                                        updatePrizeField(
                                          idx,
                                          'textColor',
                                          pickContrastTextColor(hex)
                                        );
                                      }}
                                      className="sr-only"
                                    />
                                  </label>
                                </div>

                                <div className="flex items-center gap-1.5 ml-auto flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() => handleDuplicatePrize(idx)}
                                    className="h-8 inline-flex items-center gap-1 rounded-md border border-[#32312e] bg-[#0b0b0a] hover:bg-white/5 px-2.5 text-xs font-bold text-[#e6dfd1] cursor-pointer whitespace-nowrap"
                                  >
                                    <Copy className="w-3.5 h-3.5 shrink-0" />
                                    <span>複製獎項</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => handleMovePrize(idx, -1)}
                                    className="h-8 inline-flex items-center gap-1 rounded-md border border-[#32312e] bg-[#0b0b0a] hover:bg-white/5 disabled:opacity-30 px-2.5 text-xs text-[#d4d0c8] cursor-pointer whitespace-nowrap"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5 shrink-0" />
                                    <span>上移</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === draftPrizes.length - 1}
                                    onClick={() => handleMovePrize(idx, 1)}
                                    className="h-8 inline-flex items-center gap-1 rounded-md border border-[#32312e] bg-[#0b0b0a] hover:bg-white/5 disabled:opacity-30 px-2.5 text-xs text-[#d4d0c8] cursor-pointer whitespace-nowrap"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                                    <span>下移</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemovePrize(idx)}
                                    className="h-8 inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-2.5 text-xs font-bold text-red-300 cursor-pointer whitespace-nowrap"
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
                </div>
              )}

              {/* ==================== TAB 2: THEME SKINNING & CAMPAIGN BASIC SETTINGS ==================== */}
              {activeTab === 'settings' && (
                <div className="p-4 sm:p-6 space-y-6">
                  {/* 8-Theme Full-Design Festival & Brand Skinning Selector */}
                  <div className="rounded-xl border border-[#2a2926] bg-[#0f0f0e] p-4 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Palette className="w-4 h-4 text-[#e6b43c] shrink-0" />
                          <h2 className="text-sm font-black text-white whitespace-nowrap">
                            全場景主題換膚（8 款獨立視覺設計）
                          </h2>
                        </div>
                        <p className="text-xs text-[#8f8d86] mt-1">
                          一鍵更換整個舞台場景、動態粒子、轉盤外框與中心雕塑、指針、面板邊框與中獎彈窗造型。
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 flex-wrap shrink-0">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={syncThemeSlices}
                          onClick={() => setSyncThemeSlices((v) => !v)}
                          className="h-8 inline-flex items-center gap-2 rounded-lg border border-[#343330] bg-[#171715] px-2.5 text-xs font-bold text-[#d4d0c8] cursor-pointer select-none whitespace-nowrap"
                        >
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center border transition ${
                              syncThemeSlices
                                ? 'border-emerald-400 bg-emerald-500 text-black'
                                : 'border-white/25 bg-black/50'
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
                            className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-[#343330] bg-[#171715] hover:bg-white/[0.07] px-3 text-xs font-bold text-[#e6dfd1] transition cursor-pointer whitespace-nowrap"
                          >
                            <Palette className="w-3.5 h-3.5 shrink-0" />
                            <span>套用推薦扇形色</span>
                          </button>
                        )}

                        {themeUnsavedOnThisCamp && (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={handleSaveCampaign}
                            className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-[#e60012] hover:bg-[#ff1a2b] disabled:opacity-45 px-3 text-xs font-black text-white shadow-[0_0_14px_rgba(230,0,18,0.4)] transition cursor-pointer whitespace-nowrap"
                          >
                            {saving ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                            ) : (
                              <Save className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span>套用主題至本檔</span>
                          </button>
                        )}

                        {campaigns.length > 1 && (
                          <button
                            type="button"
                            disabled={applyingThemeAll}
                            onClick={handleApplyThemeToAllCampaigns}
                            className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-45 px-3 text-xs font-bold text-emerald-200 transition cursor-pointer whitespace-nowrap"
                          >
                            {applyingThemeAll ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                            ) : (
                              <Layers className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span>全館所有檔期一鍵換膚</span>
                          </button>
                        )}
                      </div>
                    </div>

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

                    {/* Explicit Entrance Lobby Theme Setting (Auto-Follow 1st Active vs Persistent Manual Choice) */}
                    {campaigns.length > 1 && (
                      <div className="pt-3 border-t border-[#242422] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#e6dfd1]">
                            多檔滿額選單大廳主題
                          </div>
                          <div className="text-[11px] text-[#8f8d86] mt-0.5">
                            預設自動跟隨第一檔上架活動；若各級距混搭不同主題，亦可手動指定並永久保存大廳專屬主題。
                          </div>
                        </div>
                        <div className="w-full sm:w-76 shrink-0 flex items-center gap-2">
                          {lobbyThemeBusy && (
                            <Loader2 className="w-3.5 h-3.5 text-[#e6b43c] animate-spin shrink-0" />
                          )}
                          <CustomSelect
                            size="sm"
                            className="flex-1"
                            value={lobbyThemeSetting}
                            options={[
                              {
                                value: 'auto',
                                label: `自動跟隨首檔上架活動（${
                                  getThemeConfig(
                                    (
                                      campaigns.find((c) => c.isActive) ??
                                      campaigns[0]
                                    )?.themeId
                                  ).badge
                                }）`,
                              },
                              ...KIOSK_THEME_LIST.map((t) => ({
                                value: t.id,
                                label: `手動固定：${t.badge} · ${t.name}`,
                              })),
                            ]}
                            onChange={(val) =>
                              handleUpdateLobbyThemeSetting(val as LobbyThemeSetting)
                            }
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                    <div className="sm:col-span-4">
                      <label className="block text-xs font-bold text-[#9c9a92] mb-1.5">
                        櫃檯級距短標
                      </label>
                      <input
                        type="text"
                        maxLength={14}
                        placeholder="如：滿 1,000 元"
                        value={draftTierLabel}
                        onChange={(e) => {
                          setDraftTierLabel(e.target.value);
                          setDirty(true);
                        }}
                        className="h-10 w-full rounded-lg border border-[#343330] bg-[#0b0b0a] px-3 text-sm font-bold text-white placeholder:text-zinc-600 focus:border-[#e60012] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-5">
                      <label className="block text-xs font-bold text-[#9c9a92] mb-1.5">
                        活動主標題
                      </label>
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => {
                          setDraftName(e.target.value);
                          setDirty(true);
                        }}
                        className="h-10 w-full rounded-lg border border-[#343330] bg-[#0b0b0a] px-3 text-sm text-white focus:border-[#e60012] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-xs font-bold text-[#9c9a92] mb-1.5">
                        上架與開放狀態
                      </label>
                      <CustomSelect
                        value={currentOperationalState}
                        options={[
                          {
                            value: 'live',
                            label: '櫃檯上架 · 開放抽獎',
                            icon: (
                              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                            ),
                          },
                          {
                            value: 'paused',
                            label: '櫃檯上架 · 暫停抽獎',
                            icon: (
                              <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                            ),
                          },
                          {
                            value: 'hidden',
                            label: '櫃檯下架 · 隱藏入口',
                            icon: (
                              <span className="w-2 h-2 rounded-full bg-zinc-500 inline-block" />
                            ),
                          },
                        ]}
                        onChange={(nextVal) =>
                          handleChangeOperationalState(
                            selectedCampaign,
                            nextVal as OperationalStateKey
                          )
                        }
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#9c9a92] mb-1.5">
                      櫃檯畫面副標題
                    </label>
                    <input
                      type="text"
                      value={draftSubtitle}
                      onChange={(e) => {
                        setDraftSubtitle(e.target.value);
                        setDirty(true);
                      }}
                      className="h-10 w-full rounded-lg border border-[#343330] bg-[#0b0b0a] px-3 text-sm text-white focus:border-[#e60012] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#9c9a92] mb-1.5">
                      活動規則說明
                    </label>
                    <textarea
                      rows={3}
                      value={draftRules}
                      onChange={(e) => {
                        setDraftRules(e.target.value);
                        setDirty(true);
                      }}
                      className="w-full rounded-lg border border-[#343330] bg-[#0b0b0a] px-3 py-2.5 text-sm text-zinc-200 focus:border-[#e60012] focus:outline-none"
                    />
                  </div>

                  {/* Secondary Campaign Management Footer */}
                  <div className="pt-4 border-t border-[#242422] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/c/${selectedCampaign.slug}`}
                        target={KIOSK_PREVIEW_WINDOW_NAME}
                        onClick={(e) => handleOpenOrFocusPreview(e, selectedCampaign.slug)}
                        className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-[#343330] bg-[#0b0b0a] hover:bg-white/5 px-3 text-xs font-bold text-zinc-200 transition whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5 shrink-0" />
                        <span>{dirty ? '儲存並預覽此活動單頁' : '預覽此活動單頁'}</span>
                      </Link>

                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={handleDuplicateCampaign}
                        className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-[#343330] bg-[#0b0b0a] hover:bg-white/5 px-3 text-xs font-bold text-zinc-200 transition cursor-pointer whitespace-nowrap"
                      >
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>複製為新活動</span>
                      </button>

                      {campaigns.length > 1 && (
                        <>
                          <button
                            type="button"
                            disabled={selectedCampIdx <= 0 || busyAction}
                            onClick={() => handleMoveCampaignOrder(selectedCampaign.id, -1)}
                            className="h-9 inline-flex items-center gap-1 rounded-lg border border-[#343330] bg-[#0b0b0a] hover:bg-white/5 disabled:opacity-30 px-2.5 text-xs text-zinc-300 cursor-pointer whitespace-nowrap"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                            <span>順序前移</span>
                          </button>
                          <button
                            type="button"
                            disabled={
                              selectedCampIdx === -1 ||
                              selectedCampIdx >= campaigns.length - 1 ||
                              busyAction
                            }
                            onClick={() => handleMoveCampaignOrder(selectedCampaign.id, 1)}
                            className="h-9 inline-flex items-center gap-1 rounded-lg border border-[#343330] bg-[#0b0b0a] hover:bg-white/5 disabled:opacity-30 px-2.5 text-xs text-zinc-300 cursor-pointer whitespace-nowrap"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                            <span>順序後移</span>
                          </button>
                        </>
                      )}
                    </div>

                    {campaigns.length > 1 && (
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={handleDeleteCampaign}
                        className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-3 text-xs font-bold text-red-300 transition cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>刪除此活動</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* ==================== TAB 3: GOOGLE SHEETS ==================== */}
              {activeTab === 'sheets' && (
                <div className="p-4 sm:p-6">
                  <AdminSheetsSection
                    campaign={selectedCampaign}
                    totalCampaignsCount={campaigns.length}
                    webhookUrl={draftWebhookUrl}
                    onWebhookUrlChange={(val) => {
                      setDraftWebhookUrl(val);
                      setDirty(true);
                    }}
                    onSaveCampaign={handleSaveCampaign}
                    onAppliedToAll={async () => {
                      await reloadCampaigns(selectedCampaign.id, {
                        preserveDraft: true,
                      });
                      showToast('已將試算表網址套用至全部活動檔期');
                    }}
                    isSaving={saving}
                  />
                </div>
              )}

              {/* ==================== TAB 4: SPIN LOGS ==================== */}
              {activeTab === 'logs' && (
                <div className="p-4 sm:p-6">
                  <AdminLogsSection
                    campaigns={campaigns}
                    selectedCampaignId={selectedCampaign.id}
                    onLogsChanged={() =>
                      reloadCampaigns(selectedCampaign.id, { preserveDraft: true })
                    }
                    onNotify={showToast}
                  />
                </div>
              )}
            </div>
          )}

          {/* Persistent Floating Unsaved Changes Action Dock */}
          {selectedCampaign && dirty && (
            <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-xl rounded-2xl border border-[#e60012]/60 bg-[#161212]/95 backdrop-blur-xl px-4 py-3 shadow-[0_20px_50px_rgba(0,0,0,0.85),0_0_28px_rgba(230,0,18,0.28)] flex flex-wrap items-center justify-between gap-3 animate-fadeIn">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-[#ff4755] animate-pulse shrink-0" />
                <span className="text-xs font-bold text-white truncate">
                  「{draftTierLabel || draftName || selectedCampaign.name}」有未儲存的修改
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0 ml-auto">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    loadCampaignIntoDraft(selectedCampaign);
                    setEditingHeaderMeta(false);
                  }}
                  className="h-8 inline-flex items-center rounded-lg border border-white/15 bg-black/45 hover:bg-white/10 px-3 text-xs font-bold text-zinc-300 transition cursor-pointer whitespace-nowrap"
                >
                  <span>放棄修改</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveCampaign}
                  className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-[#e60012] hover:bg-[#ff1a2b] disabled:opacity-45 px-4 text-xs font-black text-white shadow-md transition cursor-pointer whitespace-nowrap"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Save className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>立即儲存變更</span>
                </button>
              </div>
            </div>
          )}
        </main>
      )}
    </div>
  );
}
