'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  ListOrdered,
  Loader2,
  Lock,
  LogOut,
  Plus,
  Power,
  RotateCcw,
  Save,
  Sliders,
  Trash2,
} from 'lucide-react';
import { AdminLogsSection, AdminSheetsSection } from './AdminSheetsAndLogs';
import { isLightHex, PartialArcWheel } from './PartialArcWheel';
import { PRIZE_ICON_OPTIONS, PrizeIcon } from './PrizeIcon';
import { RidersityLogo } from './RidersityLogo';
import { WHEEL_COLOR_PRESETS } from '@/lib/default-data';
import type {
  Campaign,
  CampaignStatus,
  CampaignUpsertInput,
  PrizeIconKey,
  PrizeInput,
} from '@/lib/types';

interface AdminDashboardClientProps {
  initialAuthenticated: boolean;
  initialCampaigns: Campaign[];
  storageMode: 'postgres' | 'local-file' | 'unconfigured-vercel';
}

type AdminTab = 'prizes' | 'sheets' | 'logs';

function pickContrastTextColor(hexBg: string): string {
  return isLightHex(hexBg) ? '#111111' : '#ffffff';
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
    },
  ];
}

export function AdminDashboardClient({
  initialAuthenticated,
  initialCampaigns,
  storageMode: initialStorageMode,
}: AdminDashboardClientProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [storageMode, setStorageMode] = useState(initialStorageMode);
  const [campaigns, setCampaigns] = useState<Campaign[]>(initialCampaigns);
  const [selectedId, setSelectedId] = useState<string>(
    initialCampaigns.find((c) => c.isActive)?.id ?? initialCampaigns[0]?.id ?? ''
  );
  const [activeTab, setActiveTab] = useState<AdminTab>('prizes');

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
  const [draftWebhookUrl, setDraftWebhookUrl] = useState(
    selectedCampaign?.sheetWebhookUrl ?? ''
  );
  const [draftPrizes, setDraftPrizes] = useState<PrizeInput[]>(
    selectedCampaign?.prizes ?? []
  );

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const loadCampaignIntoDraft = (camp: Campaign | null) => {
    if (!camp) return;
    setSelectedId(camp.id);
    setDraftTierLabel(camp.tierLabel ?? '');
    setDraftName(camp.name);
    setDraftSubtitle(camp.subtitle);
    setDraftRules(camp.rulesText);
    setDraftStatus(camp.status);
    setDraftWebhookUrl(camp.sheetWebhookUrl);
    setDraftPrizes(camp.prizes.map((p, idx) => ({ ...p, sortOrder: idx })));
    setDirty(false);
  };

  const reloadCampaigns = async (preferId?: string) => {
    const res = await fetch('/api/admin/campaigns', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    const list = (data.campaigns ?? []) as Campaign[];
    setCampaigns(list);
    if (data.storageMode) setStorageMode(data.storageMode);
    const nextCamp =
      list.find((c) => c.id === (preferId ?? selectedId)) ??
      list.find((c) => c.isActive) ??
      list[0] ??
      null;
    loadCampaignIntoDraft(nextCamp);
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
      await reloadCampaigns();
    } catch {
      setAuthError('連線異常，請重試');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    setAuthenticated(false);
  };

  if (!authenticated) {
    return (
      <div className="RS-paddock-bg min-h-dvh flex flex-col items-center justify-center p-4">
        <div className="RS-metal-panel w-full max-w-sm rounded-xl border border-[#343330] p-7">
          <div className="flex justify-center mb-6">
            <RidersityLogo height={32} />
          </div>
          <div className="flex items-center justify-center gap-2 text-sm font-bold text-zinc-200 mb-5">
            <Lock className="w-4 h-4 text-[#e60012] shrink-0" />
            <span>轉盤管理後台登入</span>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#9c9a92] mb-1.5">
                請輸入管理員密碼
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
              <span className="whitespace-nowrap">進入管理後台</span>
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-white/10 text-center">
            <Link href="/" className="text-xs text-[#9c9a92] hover:text-white transition">
              返回櫃檯轉盤遊戲頁
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totalConfiguredWeight = draftPrizes.reduce(
    (sum, p) => sum + Math.max(0, Number(p.weight) || 0),
    0
  );
  const activeStockWeight = draftPrizes.reduce((sum, p) => {
    const inStock = p.isUnlimited || Number(p.remainingQty) > 0;
    return inStock ? sum + Math.max(0, Number(p.weight) || 0) : sum;
  }, 0);
  const activeKioskCount = campaigns.filter((c) => c.isActive).length;

  const updatePrizeField = <K extends keyof PrizeInput>(
    index: number,
    key: K,
    value: PrizeInput[K]
  ) => {
    setDraftPrizes((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [key]: value } : item))
    );
    setDirty(true);
  };

  const handleAddPrize = () => {
    const preset = WHEEL_COLOR_PRESETS[draftPrizes.length % WHEEL_COLOR_PRESETS.length];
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
      },
    ]);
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
      }))
    );
    setDirty(true);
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
        sheetWebhookUrl: draftWebhookUrl,
        prizes: draftPrizes.map((p, idx) => ({ ...p, sortOrder: idx })),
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
      showToast('活動與獎品設定已儲存生效');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCampaign = async () => {
    if (dirty && !confirm('目前有尚未儲存的變更，確定要直接建立新活動嗎？')) return;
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
      showToast('已建立新滿額活動並上架至櫃檯');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDuplicateCampaign = async () => {
    if (!selectedCampaign) return;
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
      showToast('已複製活動與全部獎項設定');
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleKioskActive = async (camp: Campaign, e?: React.MouseEvent) => {
    e?.stopPropagation();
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
      showToast(nextActive ? '已同時上架至櫃檯平板切換選單' : '已從櫃檯平板下架');
    } finally {
      setBusyAction(false);
    }
  };

  const handleMoveCampaignOrder = async (
    campId: string,
    direction: -1 | 1,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    setBusyAction(true);
    try {
      const res = await fetch(`/api/admin/campaigns/${campId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'move_order', direction }),
      });
      if (res.ok) {
        await reloadCampaigns(selectedCampaign?.id);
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
      showToast('已刪除活動');
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div className="min-h-dvh RS-paddock-bg text-[#f2efe9] flex flex-col">
      {/* Responsive Top Admin Navbar — Never Overlaps even at 360px */}
      <header className="sticky top-0 z-30 bg-[#0b0b0a]/95 backdrop-blur border-b border-[#2c2b28] px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <RidersityLogo height={24} />
          <span className="hidden sm:inline text-[#3d3c38]">/</span>
          <span className="hidden sm:inline text-sm font-bold text-[#f2efe9] whitespace-nowrap">
            幸運轉盤管理後台
          </span>
          <span
            className={`hidden lg:inline-flex items-center rounded px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${
              storageMode === 'postgres'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : storageMode === 'local-file'
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  : 'bg-red-500/15 text-red-300 border border-red-500/30'
            }`}
          >
            {storageMode === 'postgres'
              ? 'Neon 雲端資料庫連線中'
              : storageMode === 'local-file'
                ? '本機測試儲存模式'
                : '尚未掛載 Vercel 資料庫'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/"
            target="_blank"
            className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-[#3a3935] bg-white/5 hover:bg-white/10 px-3 text-xs font-bold text-[#f2efe9] transition whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">開啟櫃檯轉盤頁</span>
            <span className="sm:hidden whitespace-nowrap">櫃檯頁</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-white/10 hover:bg-white/10 px-2.5 sm:px-3 text-xs font-medium text-[#9c9a92] hover:text-white transition cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">登出</span>
          </button>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-[#121c17] px-4 py-3 text-xs font-bold text-emerald-200 shadow-2xl animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {storageMode === 'unconfigured-vercel' ? (
        <div className="max-w-2xl mx-auto p-6 mt-8 rounded-xl border border-[#e60012]/50 bg-[#141413]">
          <h2 className="text-lg font-black text-white mb-2">請先於 Vercel 專案掛載 Neon Postgres 資料庫</h2>
          <p className="text-sm text-zinc-300 leading-relaxed">
            請進入 Vercel 專案後台 → 點選上方 <strong>Storage</strong> → 點擊 <strong>Create Database</strong> 並選擇 <strong>Neon</strong>。掛載完成並重新部署（Redeploy）後，系統將自動建立所有資料表與預設轉盤活動！
          </p>
        </div>
      ) : (
        <div className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sticky Left Column: Multi-Tier Campaign Switcher */}
          <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-20 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-bold text-[#d4d0c8] whitespace-nowrap">
                  滿額活動列表 ({campaigns.length})
                </h2>
                <p className="text-[11px] text-[#8f8d86]">
                  目前同時上架 <strong className="text-emerald-400">{activeKioskCount}</strong> 檔至櫃檯
                </p>
              </div>
              <button
                type="button"
                disabled={busyAction}
                onClick={handleCreateCampaign}
                className="h-8 inline-flex items-center gap-1 rounded-lg bg-[#e60012] hover:bg-[#ff1a2b] px-3 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span className="whitespace-nowrap">新增活動</span>
              </button>
            </div>

            <div className="space-y-2">
              {campaigns.map((camp, idx) => {
                const isSelected = camp.id === selectedCampaign?.id;
                return (
                  <div
                    key={camp.id}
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
                    className={`w-full text-left rounded-xl border p-3.5 transition cursor-pointer ${
                      isSelected
                        ? 'border-[#e60012] bg-[#1b1213] shadow-[0_0_24px_rgba(230,0,18,0.16)]'
                        : 'border-[#2c2b28] bg-[#141413] hover:border-[#454440]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={(e) => handleToggleKioskActive(camp, e)}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                          camp.isActive
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
                            : 'bg-white/5 text-[#8f8d86] border border-white/10 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Power className="w-3 h-3 shrink-0" />
                        <span>{camp.isActive ? '櫃檯上架中' : '未上架'}</span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0 || busyAction}
                          onClick={(e) => handleMoveCampaignOrder(camp.id, -1, e)}
                          title="排序上移"
                          className="p-1 rounded bg-white/5 hover:bg-white/15 disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === campaigns.length - 1 || busyAction}
                          onClick={(e) => handleMoveCampaignOrder(camp.id, 1, e)}
                          title="排序下移"
                          className="p-1 rounded bg-white/5 hover:bg-white/15 disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {camp.tierLabel && (
                      <div className="mb-1">
                        <span className="inline-block rounded bg-[#e60012]/20 border border-[#e60012]/40 px-1.5 py-0.5 text-[10px] font-black text-[#ff6b75] whitespace-nowrap">
                          {camp.tierLabel}
                        </span>
                      </div>
                    )}

                    <div className="font-bold text-sm text-white truncate">{camp.name}</div>
                    <div className="text-[11px] text-[#8f8d86] mt-1 flex items-center justify-between">
                      <span>
                        {camp.status === 'active'
                          ? '進行中'
                          : camp.status === 'paused'
                            ? '已暫停'
                            : '已結束'}
                        {' · '}
                        {camp.prizes.length} 格
                      </span>
                      {camp.sheetWebhookUrl.trim() && (
                        <span className="text-emerald-400 whitespace-nowrap">已綁試算表</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right Main Workspace */}
          {selectedCampaign && (
            <section className="lg:col-span-8 xl:col-span-9 min-w-0 space-y-5">
              {/* Top Campaign Action Bar */}
              <div className="rounded-xl border border-[#2c2b28] bg-[#141413] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleToggleKioskActive(selectedCampaign)}
                    className={`h-9 inline-flex items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                      selectedCampaign.isActive
                        ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap">
                      {selectedCampaign.isActive ? '櫃檯上架中（點擊下架）' : '上架至櫃檯平板'}
                    </span>
                  </button>

                  <Link
                    href={`/c/${selectedCampaign.slug}`}
                    target="_blank"
                    className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-[#3a3935] bg-white/5 hover:bg-white/10 px-3 text-xs font-bold text-zinc-200 transition whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap">預覽單頁</span>
                  </Link>

                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={handleDuplicateCampaign}
                    className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-[#3a3935] bg-white/5 hover:bg-white/10 px-3 text-xs font-bold text-zinc-200 transition cursor-pointer whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap">複製</span>
                  </button>

                  {campaigns.length > 1 && (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={handleDeleteCampaign}
                      className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-3 text-xs font-bold text-red-300 transition cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="whitespace-nowrap">刪除</span>
                    </button>
                  )}
                </div>

                {activeTab === 'prizes' && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveCampaign}
                    className={`h-9 inline-flex items-center gap-1.5 rounded-lg px-4 text-xs font-black tracking-wider text-white transition cursor-pointer whitespace-nowrap ${
                      dirty
                        ? 'bg-[#e60012] hover:bg-[#ff1a2b] shadow-[0_0_18px_rgba(230,0,18,0.45)]'
                        : 'bg-[#343330] hover:bg-[#454440]'
                    }`}
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <Save className="w-4 h-4 shrink-0" />
                    )}
                    <span className="whitespace-nowrap">
                      {dirty ? '儲存變更' : '已儲存'}
                    </span>
                  </button>
                )}
              </div>

              {/* Clean 3-Tab Navigation — Fits 360px cleanly with zero focus-box artifacts */}
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#2c2b28] bg-[#141413] p-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('prizes')}
                  className={`h-9 inline-flex items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold outline-none focus:outline-none transition cursor-pointer whitespace-nowrap ${
                    activeTab === 'prizes'
                      ? 'bg-[#e60012] text-white shadow'
                      : 'text-[#9c9a92] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">獎品與機率</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('sheets')}
                  className={`h-9 inline-flex items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold outline-none focus:outline-none transition cursor-pointer whitespace-nowrap ${
                    activeTab === 'sheets'
                      ? 'bg-[#e60012] text-white shadow'
                      : 'text-[#9c9a92] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">試算表同步</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('logs')}
                  className={`h-9 inline-flex items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold outline-none focus:outline-none transition cursor-pointer whitespace-nowrap ${
                    activeTab === 'logs'
                      ? 'bg-[#e60012] text-white shadow'
                      : 'text-[#9c9a92] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <ListOrdered className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">中獎明細</span>
                </button>
              </div>

              {/* TAB 1: Campaign Info + Structured 2-Row Prize Editor */}
              {activeTab === 'prizes' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                    {/* Basic Info Form — Exact h-10 Aligned Inputs */}
                    <div className="xl:col-span-8 rounded-xl border border-[#2c2b28] bg-[#141413] p-5 space-y-4">
                      <h3 className="text-sm font-bold text-white">活動基本資訊</h3>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div className="sm:col-span-4">
                          <label className="block text-xs font-bold text-[#9c9a92] mb-1.5 whitespace-nowrap">
                            櫃檯切換短標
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
                            className="h-10 w-full rounded-lg border border-[#343330] bg-black/60 px-3 text-sm font-bold text-white placeholder:text-zinc-600 focus:border-[#e60012] focus:outline-none"
                          />
                        </div>

                        <div className="sm:col-span-5">
                          <label className="block text-xs font-bold text-[#9c9a92] mb-1.5 whitespace-nowrap">
                            活動主標題
                          </label>
                          <input
                            type="text"
                            value={draftName}
                            onChange={(e) => {
                              setDraftName(e.target.value);
                              setDirty(true);
                            }}
                            className="h-10 w-full rounded-lg border border-[#343330] bg-black/60 px-3 text-sm text-white focus:border-[#e60012] focus:outline-none"
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label className="block text-xs font-bold text-[#9c9a92] mb-1.5 whitespace-nowrap">
                            開放狀態
                          </label>
                          <select
                            value={draftStatus}
                            onChange={(e) => {
                              setDraftStatus(e.target.value as CampaignStatus);
                              setDirty(true);
                            }}
                            className="h-10 w-full rounded-lg border border-[#343330] bg-black/60 px-3 text-sm text-white focus:border-[#e60012] focus:outline-none"
                          >
                            <option value="active">進行中</option>
                            <option value="paused">暫停中</option>
                            <option value="ended">已結束</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#9c9a92] mb-1.5 whitespace-nowrap">
                          櫃檯畫面副標題
                        </label>
                        <input
                          type="text"
                          value={draftSubtitle}
                          onChange={(e) => {
                            setDraftSubtitle(e.target.value);
                            setDirty(true);
                          }}
                          className="h-10 w-full rounded-lg border border-[#343330] bg-black/60 px-3 text-sm text-white focus:border-[#e60012] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#9c9a92] mb-1.5 whitespace-nowrap">
                          活動規則說明
                        </label>
                        <textarea
                          rows={2}
                          value={draftRules}
                          onChange={(e) => {
                            setDraftRules(e.target.value);
                            setDirty(true);
                          }}
                          className="w-full rounded-lg border border-[#343330] bg-black/60 px-3 py-2 text-xs text-zinc-200 focus:border-[#e60012] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Compact Live Wheel Preview */}
                    <div className="xl:col-span-4 rounded-xl border border-[#2c2b28] bg-[#141413] p-5 flex flex-col items-center justify-center">
                      <div className="text-xs font-bold text-[#9c9a92] mb-3 whitespace-nowrap">
                        轉盤配色即時預覽
                      </div>
                      <PartialArcWheel
                        prizes={draftPrizes.map((p, i) => ({
                          id: p.id || String(i),
                          label: p.label || `獎項${i + 1}`,
                          description: p.description,
                          iconKey: p.iconKey,
                          color: p.color,
                          textColor: p.textColor,
                        }))}
                        spinning={false}
                        targetPrizeIndex={null}
                        spinTriggerId={0}
                        viewMode="full-preview"
                      />
                    </div>
                  </div>

                  {/* Structured 2-Row Prize List Editor */}
                  <div className="rounded-xl border border-[#2c2b28] bg-[#141413] p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-white">
                          轉盤獎品、機率與庫存 ({draftPrizes.length} 格)
                        </h3>
                        <p className="text-xs text-[#9c9a92] mt-0.5">
                          目前權重總和{' '}
                          <strong
                            className={
                              Math.abs(totalConfiguredWeight - 100) < 0.05
                                ? 'text-emerald-400'
                                : 'text-[#e6b43c]'
                            }
                          >
                            {Math.round(totalConfiguredWeight * 100) / 100}
                          </strong>
                          ，庫存歸 0 的獎項將自動排除不抽出。
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={handleNormalizeWeightsTo100}
                          className="h-8 inline-flex items-center rounded-lg border border-[#3a3935] bg-white/5 hover:bg-white/10 px-3 text-xs font-bold text-zinc-200 transition cursor-pointer whitespace-nowrap"
                        >
                          <span className="whitespace-nowrap">權重換算為 100%</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleRefillAllStock}
                          className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-[#3a3935] bg-white/5 hover:bg-white/10 px-3 text-xs font-bold text-zinc-200 transition cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                          <span className="whitespace-nowrap">補滿全部庫存</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleAddPrize}
                          className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-[#e60012] hover:bg-[#ff1a2b] px-3 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5 shrink-0" />
                          <span className="whitespace-nowrap">新增格子</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {draftPrizes.map((prize, idx) => {
                        const inStock = prize.isUnlimited || Number(prize.remainingQty) > 0;
                        const actualProb =
                          !inStock || activeStockWeight <= 0
                            ? 0
                            : (Math.max(0, Number(prize.weight) || 0) / activeStockWeight) * 100;
                        const lightTile = isLightHex(prize.color);

                        return (
                          <div
                            key={prize.id || idx}
                            className="rounded-xl border border-[#2c2b28] bg-[#0d0d0c] p-3.5 sm:p-4 space-y-3"
                          >
                            {/* ROW 1: Order + Swatch Tile + Short Label + Full Prize Name + Delete */}
                            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                              <div className="flex items-center justify-between sm:justify-start gap-2.5 shrink-0">
                                <div className="flex items-center gap-2">
                                  <div className="flex flex-col gap-1">
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() => handleMovePrize(idx, -1)}
                                      aria-label="上移"
                                      className="p-1 rounded bg-white/5 hover:bg-white/15 disabled:opacity-25 cursor-pointer"
                                    >
                                      <ArrowUp className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === draftPrizes.length - 1}
                                      onClick={() => handleMovePrize(idx, 1)}
                                      aria-label="下移"
                                      className="p-1 rounded bg-white/5 hover:bg-white/15 disabled:opacity-25 cursor-pointer"
                                    >
                                      <ArrowDown className="w-3 h-3" />
                                    </button>
                                  </div>

                                  <div
                                    className="w-10 h-10 rounded-lg border border-white/20 flex items-center justify-center shrink-0 shadow"
                                    style={{ backgroundColor: prize.color }}
                                  >
                                    <PrizeIcon
                                      iconKey={prize.iconKey}
                                      size={21}
                                      color={lightTile ? '#111110' : prize.textColor || '#ffffff'}
                                    />
                                  </div>

                                  <span className="font-tech text-xs font-bold text-[#8f8d86]">
                                    #{String(idx + 1).padStart(2, '0')}
                                  </span>
                                </div>

                                {/* Mobile Trash Button right inside header row (never orphaned!) */}
                                <button
                                  type="button"
                                  onClick={() => handleRemovePrize(idx)}
                                  aria-label="刪除此獎項"
                                  className="sm:hidden p-2 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>

                              <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-3 min-w-0">
                                <div className="sm:col-span-4">
                                  <label className="block text-[11px] font-bold text-[#9c9a92] mb-1 whitespace-nowrap">
                                    轉盤短字
                                  </label>
                                  <input
                                    type="text"
                                    maxLength={8}
                                    value={prize.label}
                                    onChange={(e) =>
                                      updatePrizeField(idx, 'label', e.target.value)
                                    }
                                    className="h-9 w-full rounded-lg border border-[#343330] bg-[#161615] px-3 text-xs font-bold text-white focus:border-[#e60012] focus:outline-none"
                                  />
                                </div>

                                <div className="sm:col-span-8">
                                  <label className="block text-[11px] font-bold text-[#9c9a92] mb-1 whitespace-nowrap">
                                    完整獎項名稱
                                  </label>
                                  <input
                                    type="text"
                                    value={prize.description}
                                    onChange={(e) =>
                                      updatePrizeField(idx, 'description', e.target.value)
                                    }
                                    className="h-9 w-full rounded-lg border border-[#343330] bg-[#161615] px-3 text-xs text-white focus:border-[#e60012] focus:outline-none"
                                  />
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleRemovePrize(idx)}
                                aria-label="刪除此獎項"
                                className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            {/* ROW 2: Weight + Stock + Icon & Color Swatches + Ticker Toggle */}
                            <div className="pt-3 border-t border-white/[0.06] grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                              {/* Probability Weight */}
                              <div className="md:col-span-3 flex items-center justify-between md:justify-start gap-2">
                                <span className="text-[11px] font-bold text-[#9c9a92] whitespace-nowrap">
                                  權重：
                                </span>
                                <div className="flex items-center gap-2">
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.5"
                                    value={prize.weight}
                                    onChange={(e) =>
                                      updatePrizeField(
                                        idx,
                                        'weight',
                                        Math.max(0, Number(e.target.value) || 0)
                                      )
                                    }
                                    className="h-8 w-20 rounded-lg border border-[#343330] bg-[#161615] px-2.5 text-xs font-mono font-bold text-white focus:border-[#e60012] focus:outline-none"
                                  />
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[11px] font-mono font-bold whitespace-nowrap ${
                                      actualProb > 0
                                        ? 'bg-emerald-500/15 text-emerald-300'
                                        : 'bg-red-500/15 text-red-300'
                                    }`}
                                  >
                                    {actualProb.toFixed(1)}%
                                  </span>
                                </div>
                              </div>

                              {/* Inventory Control */}
                              <div className="md:col-span-4 flex items-center justify-between md:justify-start gap-2">
                                <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#d4d0c8] cursor-pointer whitespace-nowrap shrink-0">
                                  <input
                                    type="checkbox"
                                    checked={prize.isUnlimited}
                                    onChange={(e) =>
                                      updatePrizeField(idx, 'isUnlimited', e.target.checked)
                                    }
                                    className="accent-[#e60012]"
                                  />
                                  <span>無限量</span>
                                </label>

                                {prize.isUnlimited ? (
                                  <span className="text-[11px] text-[#7c7a72] whitespace-nowrap">
                                    不限庫存
                                  </span>
                                ) : (
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] text-[#9c9a92] whitespace-nowrap">
                                      剩餘
                                    </span>
                                    <input
                                      type="number"
                                      min={0}
                                      value={prize.remainingQty}
                                      onChange={(e) =>
                                        updatePrizeField(
                                          idx,
                                          'remainingQty',
                                          Math.max(0, Math.floor(Number(e.target.value) || 0))
                                        )
                                      }
                                      className={`h-8 w-16 rounded-lg border px-2 text-xs font-mono font-bold focus:outline-none ${
                                        prize.remainingQty === 0
                                          ? 'border-red-500/50 bg-red-950/40 text-red-300'
                                          : 'border-[#343330] bg-[#161615] text-white focus:border-[#e60012]'
                                      }`}
                                    />
                                    <span className="text-zinc-500 text-xs">/</span>
                                    <input
                                      type="number"
                                      min={1}
                                      value={prize.totalQty}
                                      onChange={(e) =>
                                        updatePrizeField(
                                          idx,
                                          'totalQty',
                                          Math.max(0, Math.floor(Number(e.target.value) || 0))
                                        )
                                      }
                                      className="h-8 w-16 rounded-lg border border-[#343330] bg-[#161615] px-2 text-xs font-mono text-zinc-300 focus:border-[#e60012] focus:outline-none"
                                    />
                                  </div>
                                )}
                              </div>

                              {/* Icon + Swatches + Ticker */}
                              <div className="md:col-span-5 flex flex-wrap items-center justify-between gap-2.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <select
                                    value={prize.iconKey}
                                    onChange={(e) =>
                                      updatePrizeField(
                                        idx,
                                        'iconKey',
                                        e.target.value as PrizeIconKey
                                      )
                                    }
                                    className="h-8 rounded-lg border border-[#343330] bg-[#161615] px-2 text-xs text-zinc-200 focus:border-[#e60012] focus:outline-none"
                                  >
                                    {PRIZE_ICON_OPTIONS.map((opt) => (
                                      <option key={opt.key} value={opt.key}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>

                                  <div className="flex items-center gap-1">
                                    {WHEEL_COLOR_PRESETS.map((swatch) => (
                                      <button
                                        key={swatch.bg}
                                        type="button"
                                        title={swatch.name}
                                        onClick={() => {
                                          updatePrizeField(idx, 'color', swatch.bg);
                                          updatePrizeField(idx, 'textColor', swatch.text);
                                        }}
                                        className={`w-4 h-4 rounded-full border transition cursor-pointer ${
                                          prize.color.toLowerCase() === swatch.bg.toLowerCase()
                                            ? 'border-white scale-115 ring-2 ring-[#e60012]'
                                            : 'border-white/25 hover:scale-105'
                                        }`}
                                        style={{ backgroundColor: swatch.bg }}
                                      />
                                    ))}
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
                                      className="w-5 h-5 rounded bg-transparent border-0 cursor-pointer ml-0.5"
                                      title="自訂顏色"
                                    />
                                  </div>
                                </div>

                                <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#d4d0c8] cursor-pointer whitespace-nowrap">
                                  <input
                                    type="checkbox"
                                    checked={prize.showInTicker}
                                    onChange={(e) =>
                                      updatePrizeField(idx, 'showInTicker', e.target.checked)
                                    }
                                    className="accent-[#e60012]"
                                  />
                                  <span>上榜單</span>
                                </label>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-2 flex justify-end">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSaveCampaign}
                        className="h-10 inline-flex items-center gap-2 rounded-lg bg-[#e60012] hover:bg-[#ff1a2b] px-6 text-sm font-black text-white shadow-lg transition cursor-pointer whitespace-nowrap"
                      >
                        {saving ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : (
                          <Save className="w-4 h-4 shrink-0" />
                        )}
                        <span className="whitespace-nowrap">儲存本檔活動設定</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'sheets' && (
                <AdminSheetsSection
                  campaign={selectedCampaign}
                  webhookUrl={draftWebhookUrl}
                  onWebhookUrlChange={(val) => {
                    setDraftWebhookUrl(val);
                    setDirty(true);
                  }}
                  onSaveCampaign={handleSaveCampaign}
                  isSaving={saving}
                />
              )}

              {activeTab === 'logs' && (
                <AdminLogsSection
                  campaigns={campaigns}
                  selectedCampaignId={selectedCampaign.id}
                />
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
