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
import { WHEEL_COLOR_PRESETS } from '@/lib/default-data';
import { computePrizeProbabilities } from '@/lib/probability';
import { KIOSK_THEME_LIST, getThemeConfig } from '@/lib/themes';
import { broadcastKioskSync } from '@/lib/version';
import type {
  Campaign,
  CampaignStatus,
  CampaignUpsertInput,
  PrizeIconKey,
  PrizeInput,
  ThemeId,
} from '@/lib/types';

interface AdminDashboardClientProps {
  initialAuthenticated: boolean;
  initialCampaigns: Campaign[];
  storageMode: 'postgres' | 'local-file' | 'unconfigured-vercel';
  initialRequireDeviceAuth?: boolean;
  initialDeviceAuthorized?: boolean;
}

type AdminTab = 'prizes' | 'settings' | 'sheets' | 'logs';

function pickContrastTextColor(hexBg: string): string {
  return isLightHex(hexBg) ? '#111111' : '#ffffff';
}

interface NumericDraftInputProps {
  value: number;
  allowDecimal?: boolean;
  min?: number;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  onChange: (next: number) => void;
  onCommit?: (finalVal: number) => void;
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
    onCommit?.(safe);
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

function buildStarterPrizes(): PrizeInput[] {
  return [
    {
      sortOrder: 0,
      label: '頭獎好禮',
      description: 'RiderSity 精選騎士裝備頭獎',
      iconKey: 'helmet',
      color: '#e60012',
      textColor: '#ffffff',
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
      color: '#f2efe9',
      textColor: '#111111',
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
      color: '#161615',
      textColor: '#f2efe9',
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
      color: '#ff4d00',
      textColor: '#ffffff',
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
      color: '#f2efe9',
      textColor: '#111111',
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
      color: '#e6b43c',
      textColor: '#111111',
      weight: 10,
      isUnlimited: true,
      totalQty: 999,
      remainingQty: 999,
      showInTicker: false,
      isJackpot: false,
    },
  ];
}

export function AdminDashboardClient({
  initialAuthenticated,
  initialCampaigns,
  storageMode: initialStorageMode,
  initialRequireDeviceAuth = true,
  initialDeviceAuthorized = false,
}: AdminDashboardClientProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [requireDeviceAuth, setRequireDeviceAuth] = useState(
    initialRequireDeviceAuth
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
    initialCampaigns.find((c) => c.isActive)?.id ?? initialCampaigns[0]?.id ?? ''
  );
  const [activeTab, setActiveTab] = useState<AdminTab>('prizes');
  const [expandedPrizeIdx, setExpandedPrizeIdx] = useState<number | null>(0);
  const [showWheelPreview, setShowWheelPreview] = useState<boolean>(false);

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
  const [applyingThemeAll, setApplyingThemeAll] = useState(false);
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

  const reloadCampaigns = async (preferId?: string) => {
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
    const nextCamp =
      list.find((c) => c.id === (preferId ?? selectedId)) ??
      list.find((c) => c.isActive) ??
      list[0] ??
      null;
    loadCampaignIntoDraft(nextCamp);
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
            <Link href="/" className="text-xs text-[#9c9a92] hover:text-white transition">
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
      prev.map((item, idx) =>
        idx === index
          ? {
              ...item,
              [key]: value,
              ...(touchesStock ? { stockModified: true } : {}),
            }
          : item
      )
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

  const handleCommitTotalQty = (index: number, committedTotal: number) => {
    setDraftPrizes((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const safeTotal = Math.max(1, committedTotal);
        // If total stock was lowered below remaining stock (e.g. 6/6 -> total changed to 1), clamp remaining down to 1!
        const nextRem = Math.min(item.remainingQty, safeTotal);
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

  const handleAddPrize = () => {
    const preset = WHEEL_COLOR_PRESETS[draftPrizes.length % WHEEL_COLOR_PRESETS.length];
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
      const scaled = prev.map((p) =>
        Math.round(((Number(p.weight) || 0) / totalConfiguredWeight) * 1000) / 10
      );
      const diff = Math.round((100 - scaled.reduce((a, b) => a + b, 0)) * 10) / 10;
      if (scaled.length > 0) {
        scaled[0] = Math.max(0, Math.round((scaled[0] + diff) * 10) / 10);
      }
      return prev.map((p, idx) => ({ ...p, weight: scaled[idx] }));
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

  const handleApplyRecommendedThemeSlices = () => {
    const palette = activeDraftTheme.recommendedSlices;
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
    setDirty(true);
    setToast(`已套用「${activeDraftTheme.name}」推薦扇形配色，請點擊右上儲存變更`);
    setTimeout(() => setToast(null), 2800);
  };

  const handleApplyThemeToAllCampaigns = async () => {
    if (applyingThemeAll) return;
    setApplyingThemeAll(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applyThemeToAll: draftThemeId }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        alert(data.error || '全館套用主題失敗');
        return;
      }
      setCampaigns((prev) =>
        prev.map((c) => ({ ...c, themeId: draftThemeId }))
      );
      if (selectedCampaign) {
        const hasOtherDraftEdits =
          draftTierLabel !== (selectedCampaign.tierLabel ?? '') ||
          draftName !== selectedCampaign.name ||
          draftSubtitle !== selectedCampaign.subtitle ||
          draftRules !== selectedCampaign.rulesText ||
          draftStatus !== selectedCampaign.status ||
          draftWebhookUrl !== selectedCampaign.sheetWebhookUrl ||
          JSON.stringify(
            draftPrizes.map((p) => ({
              id: p.id,
              label: p.label,
              description: p.description,
              iconKey: p.iconKey,
              color: p.color,
              textColor: p.textColor,
              weight: p.weight,
              isUnlimited: p.isUnlimited,
              totalQty: p.totalQty,
              remainingQty: p.remainingQty,
              showInTicker: p.showInTicker,
              isJackpot: p.isJackpot,
            }))
          ) !==
            JSON.stringify(
              selectedCampaign.prizes.map((p) => ({
                id: p.id,
                label: p.label,
                description: p.description,
                iconKey: p.iconKey,
                color: p.color,
                textColor: p.textColor,
                weight: p.weight,
                isUnlimited: p.isUnlimited,
                totalQty: p.totalQty,
                remainingQty: p.remainingQty,
                showInTicker: p.showInTicker,
                isJackpot: p.isJackpot,
              }))
            );
        if (!hasOtherDraftEdits) {
          setDirty(false);
        }
      }
      showToast(`全館檔期已同步套用「${activeDraftTheme.name}」`);
    } finally {
      setApplyingThemeAll(false);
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
      showToast('設定已儲存生效');
    } finally {
      setSaving(false);
    }
  };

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
          themeId: selectedCampaign?.themeId ?? 'classic',
          sheetWebhookUrl: sharedWebhook,
          prizes: buildStarterPrizes(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '新增活動失敗');
        return;
      }
      await reloadCampaigns(data.campaign.id);
      setActiveTab('prizes');
      showToast('已新增活動檔期');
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
      showToast('已複製活動檔期');
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleKioskActive = async (camp: Campaign) => {
    setBusyAction(true);
    try {
      const nextActive = !camp.isActive;
      const res = await fetch(`/api/admin/campaigns/${camp.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_kiosk', isActive: nextActive }),
      });
      if (!res.ok) {
        const err = await res.json();
        alert(err.error || '切換上架狀態失敗');
        return;
      }
      await reloadCampaigns(selectedCampaign?.id);
      showToast(nextActive ? '已上架至櫃檯平板' : '已從櫃檯平板下架');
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
        await reloadCampaigns(selectedCampaign?.id);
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
            target="_blank"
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
        <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-6 py-5 space-y-4">
          {/* Global Kiosk Device Authorization Lock & Password Management Bar */}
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
                    <span className="whitespace-nowrap">門市櫃檯設備鎖</span>
                    <span className="text-[11px] font-normal text-[#8f8d86]">
                      {requireDeviceAuth
                        ? '僅完成授權的門市平板可啟動轉盤，防止外部訪客遠端偷抽庫存'
                        : '目前已開放所有連線裝置直接抽獎'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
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

          {/* 2. Clean Horizontal Campaign Pill Bar (Replaces bulky sidebar cards) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {campaigns.map((camp) => {
              const isSelected = camp.id === selectedCampaign?.id;
              return (
                <button
                  key={camp.id}
                  type="button"
                  onClick={() => {
                    if (
                      dirty &&
                      !isSelected &&
                      !confirm('目前編輯中的活動尚有未儲存變更，確定要切換嗎？')
                    ) {
                      return;
                    }
                    loadCampaignIntoDraft(camp);
                  }}
                  className={`h-9 inline-flex items-center gap-2 rounded-lg border px-3.5 text-xs font-bold transition cursor-pointer shrink-0 whitespace-nowrap ${
                    isSelected
                      ? 'border-[#e60012] bg-[#e60012]/15 text-white'
                      : 'border-[#282825] bg-[#141413] text-[#9c9a92] hover:text-white hover:border-[#3d3c38]'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      camp.isActive
                        ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                        : 'bg-zinc-600'
                    }`}
                  />
                  <span>{camp.tierLabel || camp.name}</span>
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

          {selectedCampaign && (
            <div className="rounded-xl border border-[#262624] bg-[#141413] overflow-hidden shadow-xl">
              {/* 3. Unified Campaign Summary & Single Save Header */}
              <div className="px-4 sm:px-6 py-4 border-b border-[#242422] flex flex-wrap items-center justify-between gap-3 bg-[#171715]">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="text-base sm:text-lg font-black text-white truncate">
                      {draftName || selectedCampaign.name}
                    </h1>
                    {draftTierLabel && (
                      <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-bold text-[#e6dfd1] whitespace-nowrap">
                        {draftTierLabel}
                      </span>
                    )}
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

                {/* Right: Kiosk Publish Switch + Single Primary Save Button */}
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={selectedCampaign.isActive}
                    disabled={busyAction}
                    onClick={() => handleToggleKioskActive(selectedCampaign)}
                    className="inline-flex items-center gap-2 text-xs font-bold text-[#d4d0c8] cursor-pointer select-none whitespace-nowrap"
                  >
                    <span
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                        selectedCampaign.isActive ? 'bg-emerald-500' : 'bg-[#343330]'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                          selectedCampaign.isActive ? 'translate-x-[18px]' : 'translate-x-[3px]'
                        }`}
                      />
                    </span>
                    <span>{selectedCampaign.isActive ? '櫃檯已上架' : '未上架'}</span>
                  </button>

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
                      className={`h-11 inline-flex items-center justify-center gap-1.5 px-2 text-xs font-bold border-b-2 outline-none focus:outline-none transition cursor-pointer whitespace-nowrap ${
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
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleNormalizeWeightsTo100}
                        className="h-8 inline-flex items-center rounded-md border border-[#32312e] bg-white/[0.03] hover:bg-white/[0.07] px-2.5 text-xs font-medium text-[#b8b4aa] hover:text-white transition cursor-pointer whitespace-nowrap"
                      >
                        <span>權重湊滿 100%</span>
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
                            className={`flex items-center justify-between gap-2.5 px-3.5 py-3 cursor-pointer select-none ${
                              isExpanded ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
                            }`}
                          >
                            {/* Left: Index + Color/Icon Tile + Name */}
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <span className="font-tech text-[11px] text-[#787670] w-5 shrink-0">
                                {String(idx + 1).padStart(2, '0')}
                              </span>

                              <span
                                className="w-9 h-9 rounded-lg border border-white/20 flex items-center justify-center shrink-0 shadow-sm"
                                style={{ backgroundColor: prize.color }}
                              >
                                <PrizeIcon
                                  iconKey={prize.iconKey}
                                  size={18}
                                  color={lightTile ? '#111110' : prize.textColor || '#ffffff'}
                                />
                              </span>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="text-sm font-bold text-white truncate">
                                    {prize.label || `獎項 ${idx + 1}`}
                                  </span>
                                  {prize.isJackpot && (
                                    <span className="inline-flex items-center gap-1 rounded bg-[#e6b43c]/15 border border-[#e6b43c]/40 px-1.5 py-0.5 text-[10px] font-bold text-[#f3cf7a] shrink-0 whitespace-nowrap">
                                      <Crown className="w-2.5 h-2.5 shrink-0" />
                                      <span>頭獎鎖定</span>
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

                            {/* Right: Quick Weight Input + Live % + Stock Summary + Expand Arrow */}
                            <div
                              className="flex items-center gap-2 sm:gap-3 shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="flex items-center gap-1.5">
                                <NumericDraftInput
                                  allowDecimal
                                  min={0}
                                  ariaLabel="機率權重"
                                  value={prize.weight}
                                  onChange={(nextVal) =>
                                    updatePrizeField(idx, 'weight', nextVal)
                                  }
                                  className="h-8 w-14 sm:w-16 rounded-md border border-[#343330] bg-[#171715] px-2 text-right text-xs font-mono font-bold text-white focus:border-[#e60012] focus:outline-none"
                                />
                                <span
                                  className={`w-13 text-right font-mono text-xs font-bold whitespace-nowrap ${
                                    actualProb <= 0
                                      ? 'text-red-400'
                                      : prize.isJackpot
                                        ? 'text-[#f3cf7a]'
                                        : 'text-emerald-400'
                                  }`}
                                >
                                  {actualProb.toFixed(1)}%
                                </span>
                              </div>

                              <div className="hidden sm:flex items-center justify-end w-20 text-xs font-mono">
                                {prize.isUnlimited ? (
                                  <span className="rounded bg-white/5 px-2 py-0.5 text-[11px] text-[#9c9a92]">
                                    無限量
                                  </span>
                                ) : (
                                  <span
                                    className={
                                      prize.remainingQty === 0
                                        ? 'text-red-400 font-bold'
                                        : 'text-[#d4d0c8]'
                                    }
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
                                      icon: <PrizeIcon iconKey={opt.key} size={15} color="#f2efe9" />,
                                    }))}
                                    onChange={(nextVal) =>
                                      updatePrizeField(idx, 'iconKey', nextVal as PrizeIconKey)
                                    }
                                  />
                                </div>

                                {/* Stock Limit Controls */}
                                <div className="md:col-span-5">
                                  <div className="flex items-center justify-between mb-1.5">
                                    <label className="text-xs font-bold text-[#9c9a92]">
                                      庫存數量（剩餘 / 總數）
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updatePrizeField(idx, 'isUnlimited', !prize.isUnlimited)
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

                                  {prize.isUnlimited ? (
                                    <div className="h-10 rounded-lg border border-[#282825] bg-[#0b0b0a]/60 px-3 flex items-center text-xs text-[#8f8d86]">
                                      無限量供應
                                    </div>
                                  ) : (
                                    <div className="grid grid-cols-2 gap-2">
                                      <NumericDraftInput
                                        min={0}
                                        placeholder="剩餘"
                                        ariaLabel="剩餘庫存"
                                        value={prize.remainingQty}
                                        onChange={(nextVal) =>
                                          updatePrizeField(idx, 'remainingQty', nextVal)
                                        }
                                        onCommit={(finalRem) =>
                                          syncTotalQtyFloor(idx, finalRem)
                                        }
                                        className="h-10 w-full rounded-lg border border-[#343330] bg-[#0b0b0a] px-3 text-sm font-mono font-bold text-white focus:border-[#e60012] focus:outline-none"
                                      />
                                      <NumericDraftInput
                                        min={1}
                                        placeholder="總數"
                                        ariaLabel="總數庫存"
                                        value={prize.totalQty}
                                        onChange={(nextVal) =>
                                          updatePrizeField(idx, 'totalQty', nextVal)
                                        }
                                        onCommit={(finalTotal) =>
                                          handleCommitTotalQty(idx, finalTotal)
                                        }
                                        className="h-10 w-full rounded-lg border border-[#343330] bg-[#0b0b0a] px-3 text-sm font-mono text-zinc-300 focus:border-[#e60012] focus:outline-none"
                                      />
                                    </div>
                                  )}
                                </div>

                                {/* Grand Jackpot Lock & Effect Switch */}
                                <div className="md:col-span-2">
                                  <label className="block text-xs font-bold text-[#9c9a92] mb-1.5 whitespace-nowrap">
                                    等級與機率鎖定
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updatePrizeField(idx, 'isJackpot', !prize.isJackpot)
                                    }
                                    className={`h-10 w-full rounded-lg border px-2.5 flex items-center justify-between gap-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                                      prize.isJackpot
                                        ? 'border-[#e6b43c]/50 bg-[#e6b43c]/15 text-[#f3cf7a]'
                                        : 'border-[#343330] bg-[#0b0b0a] text-[#8f8d86]'
                                    }`}
                                  >
                                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                      <Crown className="w-3.5 h-3.5 shrink-0" />
                                      <span>{prize.isJackpot ? '頭獎鎖定' : '一般補位'}</span>
                                    </span>
                                    <span
                                      className={`w-2 h-2 rounded-full shrink-0 ${
                                        prize.isJackpot ? 'bg-[#e6b43c]' : 'bg-zinc-600'
                                      }`}
                                    />
                                  </button>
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

                                <div className="flex items-center gap-1.5 ml-auto">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => handleMovePrize(idx, -1)}
                                    className="h-8 inline-flex items-center gap-1 rounded-md border border-[#32312e] bg-[#0b0b0a] hover:bg-white/5 disabled:opacity-30 px-2.5 text-xs text-[#d4d0c8] cursor-pointer"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                    <span>上移</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === draftPrizes.length - 1}
                                    onClick={() => handleMovePrize(idx, 1)}
                                    className="h-8 inline-flex items-center gap-1 rounded-md border border-[#32312e] bg-[#0b0b0a] hover:bg-white/5 disabled:opacity-30 px-2.5 text-xs text-[#d4d0c8] cursor-pointer"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                    <span>下移</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemovePrize(idx)}
                                    className="h-8 inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-2.5 text-xs font-bold text-red-300 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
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
                  {/* 8-Theme Festival & Brand Skinning Selector */}
                  <div className="rounded-xl border border-[#2a2926] bg-[#0f0f0e] p-4 space-y-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Palette className="w-4 h-4 text-[#e6b43c] shrink-0" />
                          <h2 className="text-sm font-black text-white whitespace-nowrap">
                            櫃檯視覺主題換膚
                          </h2>
                        </div>
                        <p className="text-xs text-[#8f8d86] mt-1">
                          切換舞台光影、3D 碟盤陽極金屬、啟動鍵與中獎彈窗氛圍；切換主題不會覆蓋您自訂的扇形顏色。
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap shrink-0">
                        <button
                          type="button"
                          onClick={handleApplyRecommendedThemeSlices}
                          className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-[#343330] bg-[#171715] hover:bg-white/[0.07] px-3 text-xs font-bold text-[#e6dfd1] transition cursor-pointer whitespace-nowrap"
                        >
                          <Palette className="w-3.5 h-3.5 shrink-0" />
                          <span>套用主題推薦扇形色</span>
                        </button>

                        {campaigns.length > 1 && (
                          <button
                            type="button"
                            disabled={applyingThemeAll}
                            onClick={handleApplyThemeToAllCampaigns}
                            className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/12 hover:bg-emerald-500/20 disabled:opacity-45 px-3 text-xs font-bold text-emerald-200 transition cursor-pointer whitespace-nowrap"
                          >
                            {applyingThemeAll ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                            ) : (
                              <Layers className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span>全館檔期同步此主題</span>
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
                            onClick={() => {
                              if (draftThemeId !== themeItem.id) {
                                setDraftThemeId(themeItem.id);
                                setDirty(true);
                              }
                            }}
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
                            {/* Mini Stage Preview Banner */}
                            <div
                              className="h-9 w-full rounded-md border border-white/10 px-2.5 flex items-center justify-between mb-2.5 overflow-hidden"
                              style={{
                                background: `radial-gradient(ellipse 90% 90% at 25% 20%, ${themeItem.stage.spotPrimary} 0%, transparent 75%), linear-gradient(135deg, ${themeItem.stage.bgTop} 0%, ${themeItem.stage.bgMid} 100%)`,
                              }}
                            >
                              <div className="flex items-center -space-x-1">
                                {themeItem.previewSwatches.map((hex, sIdx) => (
                                  <span
                                    key={sIdx}
                                    className="w-4 h-4 rounded-full border border-white/40 shadow"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>

                              {selected && (
                                <span
                                  className="w-5 h-5 rounded-full flex items-center justify-center text-white shadow"
                                  style={{ backgroundColor: themeItem.accent.main }}
                                >
                                  <Check className="w-3 h-3 stroke-[3]" />
                                </span>
                              )}
                            </div>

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
                        開放狀態
                      </label>
                      <CustomSelect
                        value={draftStatus}
                        options={[
                          { value: 'active', label: '進行中' },
                          { value: 'paused', label: '暫停中' },
                          { value: 'ended', label: '已結束' },
                        ]}
                        onChange={(nextVal) => {
                          setDraftStatus(nextVal as CampaignStatus);
                          setDirty(true);
                        }}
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
                        target="_blank"
                        className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-[#343330] bg-[#0b0b0a] hover:bg-white/5 px-3 text-xs font-bold text-zinc-200 transition whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5 shrink-0" />
                        <span>預覽此活動單頁</span>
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
                      await reloadCampaigns(selectedCampaign.id);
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
                    onLogsChanged={() => reloadCampaigns(selectedCampaign.id)}
                    onNotify={showToast}
                  />
                </div>
              )}
            </div>
          )}
        </main>
      )}
    </div>
  );
}
