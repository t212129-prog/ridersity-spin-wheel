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
  Radio,
  RotateCcw,
  Save,
  Sliders,
  Trash2,
} from 'lucide-react';
import { AdminLogsSection, AdminSheetsSection } from './AdminSheetsAndLogs';
import { PartialArcWheel } from './PartialArcWheel';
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
  const clean = hexBg.replace('#', '');
  if (clean.length !== 6) return '#ffffff';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#111111' : '#ffffff';
}

function buildStarterPrizes(): PrizeInput[] {
  return [
    {
      sortOrder: 0,
      label: '頭獎好禮',
      description: 'RiderSity 精選騎士裝備頭獎',
      iconKey: 'helmet',
      color: '#eb0000',
      textColor: '#ffffff',
      weight: 3,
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
      color: '#1b1d22',
      textColor: '#ffffff',
      weight: 32,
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
      color: '#eb4600',
      textColor: '#ffffff',
      weight: 15,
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
      color: '#2e323a',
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
      color: '#9e0b14',
      textColor: '#ffffff',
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
      color: '#454a54',
      textColor: '#ffffff',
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

  // Editable draft of currently selected campaign
  const selectedCampaign = useMemo(
    () => campaigns.find((c) => c.id === selectedId) ?? campaigns[0] ?? null,
    [campaigns, selectedId]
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
    setTimeout(() => setToast(null), 3000);
  };

  const loadCampaignIntoDraft = (camp: Campaign | null) => {
    if (!camp) return;
    setSelectedId(camp.id);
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

  // ==================== Login Gate ====================
  if (!authenticated) {
    return (
      <div className="RS-carbon-bg min-h-dvh flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#12141b] p-7 shadow-2xl">
          <div className="flex justify-center mb-6">
            <RidersityLogo height={36} />
          </div>
          <div className="flex items-center justify-center gap-2 text-sm font-bold text-zinc-200 mb-5">
            <Lock className="w-4 h-4 text-[#eb0000]" />
            <span>轉盤管理後台登入</span>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                請輸入管理員密碼
              </label>
              <input
                type="password"
                autoFocus
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="輸入密碼"
                className="w-full rounded-lg border border-white/15 bg-black/60 px-3.5 py-2.5 text-center text-lg tracking-[0.3em] text-white focus:border-[#eb0000] focus:outline-none"
              />
            </div>

            {authError && (
              <p className="text-xs font-medium text-red-400 text-center">{authError}</p>
            )}

            <button
              type="submit"
              disabled={authLoading || !passwordInput}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#eb0000] hover:bg-[#ff1a1a] disabled:opacity-40 py-2.5 text-sm font-bold text-white transition cursor-pointer whitespace-nowrap"
            >
              {authLoading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
              <span className="whitespace-nowrap">進入管理後台</span>
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-white/10 text-center">
            <Link
              href="/"
              className="text-xs text-zinc-400 hover:text-white transition"
            >
              返回櫃檯轉盤遊戲頁
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ==================== Probability Calculations ====================
  const totalConfiguredWeight = draftPrizes.reduce(
    (sum, p) => sum + Math.max(0, Number(p.weight) || 0),
    0
  );
  const activeStockWeight = draftPrizes.reduce((sum, p) => {
    const inStock = p.isUnlimited || Number(p.remainingQty) > 0;
    return inStock ? sum + Math.max(0, Number(p.weight) || 0) : sum;
  }, 0);

  // ==================== Campaign & Prize Handlers ====================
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
        label: `新獎項 ${prev.length + 1}`,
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
      const res = await fetch('/api/admin/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `新檔期抽獎活動 ${campaigns.length + 1}`,
          subtitle: '結帳完成即可點擊啟動 · 抽中獎項現場立即兌換',
          rulesText: '每筆符合資格之門市消費即可參與轉盤乙次，獎項限當場核銷領取。',
          status: 'active',
          isActive: false,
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
      showToast('已建立新活動');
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

  const handleActivateForKiosk = async (id: string) => {
    setBusyAction(true);
    try {
      const res = await fetch(`/api/admin/campaigns/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'activate' }),
      });
      if (!res.ok) {
        const err = await res.json();
        alert(err.error || '切換失敗');
        return;
      }
      await reloadCampaigns(id);
      showToast('已切換為櫃檯平板目前顯示活動');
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
    <div className="min-h-dvh bg-[#0a0c10] text-white flex flex-col">
      {/* Top Admin Navbar */}
      <header className="sticky top-0 z-30 bg-black/95 backdrop-blur border-b border-white/10 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <RidersityLogo height={28} />
          <span className="text-zinc-600">/</span>
          <span className="text-sm font-bold text-zinc-200 whitespace-nowrap">
            幸運轉盤管理後台
          </span>
          <span
            className={`hidden md:inline-flex items-center rounded px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${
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

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs font-bold text-zinc-200 transition whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">開啟櫃檯轉盤頁</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 hover:bg-white/10 px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-white transition cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">登出</span>
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-[#121c17] px-4 py-3 text-xs font-bold text-emerald-200 shadow-2xl animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {storageMode === 'unconfigured-vercel' ? (
        <div className="max-w-2xl mx-auto p-6 mt-8 rounded-2xl border border-[#eb0000]/40 bg-[#14171f]">
          <h2 className="text-lg font-black text-white mb-2">請先於 Vercel 專案掛載 Neon Postgres 資料庫</h2>
          <p className="text-sm text-zinc-300 leading-relaxed">
            請進入 Vercel 專案後台 → 點選上方 <strong>Storage</strong> → 點擊 <strong>Create Database</strong> 並選擇 <strong>Neon</strong>。掛載完成並重新部署（Redeploy）後，系統將自動建立所有資料表與預設轉盤活動！
          </p>
        </div>
      ) : (
        <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Multi-Campaign Switcher */}
          <aside className="lg:col-span-3 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                活動檔期列表 ({campaigns.length})
              </h2>
              <button
                type="button"
                disabled={busyAction}
                onClick={handleCreateCampaign}
                className="inline-flex items-center gap-1 rounded-lg bg-[#eb0000] hover:bg-[#ff1a1a] px-2.5 py-1.5 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span className="whitespace-nowrap">新增活動</span>
              </button>
            </div>

            <div className="space-y-2">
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
                    className={`w-full text-left rounded-xl border p-3.5 transition cursor-pointer ${
                      isSelected
                        ? 'border-[#eb0000] bg-[#eb0000]/10 shadow-[0_0_20px_rgba(235,0,0,0.15)]'
                        : 'border-white/10 bg-[#14171f] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      {camp.isActive ? (
                        <span className="inline-flex items-center gap-1 rounded bg-[#eb0000] px-2 py-0.5 text-[10px] font-black text-white whitespace-nowrap">
                          <Radio className="w-2.5 h-2.5 shrink-0" />
                          <span>櫃檯啟用中</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded bg-white/10 px-2 py-0.5 text-[10px] font-medium text-zinc-300 whitespace-nowrap">
                          備用檔期
                        </span>
                      )}
                      <span className="text-[11px] text-zinc-400 whitespace-nowrap">
                        {camp.prizes.length} 個獎項
                      </span>
                    </div>
                    <div className="font-bold text-sm text-white truncate">{camp.name}</div>
                    <div className="text-[11px] text-zinc-400 mt-0.5 flex items-center gap-2">
                      <span>
                        {camp.status === 'active'
                          ? '進行中'
                          : camp.status === 'paused'
                            ? '已暫停'
                            : '已結束'}
                      </span>
                      {camp.sheetWebhookUrl.trim() && (
                        <span className="text-emerald-400">· 已綁試算表</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Main Workspace */}
          {selectedCampaign && (
            <section className="lg:col-span-9 space-y-5">
              {/* Top Campaign Action Bar */}
              <div className="rounded-xl border border-white/10 bg-[#14171f] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  {!selectedCampaign.isActive ? (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleActivateForKiosk(selectedCampaign.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap"
                    >
                      <Radio className="w-3.5 h-3.5 shrink-0" />
                      <span className="whitespace-nowrap">設為目前櫃檯啟用活動</span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-300 whitespace-nowrap">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>目前櫃檯平板正顯示本檔活動</span>
                    </span>
                  )}

                  <Link
                    href={`/c/${selectedCampaign.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-2 text-xs font-bold text-zinc-200 transition whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap">單獨預覽此活動</span>
                  </Link>

                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={handleDuplicateCampaign}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-2 text-xs font-bold text-zinc-200 transition cursor-pointer whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap">複製活動</span>
                  </button>

                  {campaigns.length > 1 && (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={handleDeleteCampaign}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-3 py-2 text-xs font-bold text-red-300 transition cursor-pointer whitespace-nowrap"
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
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-black tracking-wider text-white transition cursor-pointer whitespace-nowrap ${
                      dirty
                        ? 'bg-[#eb0000] hover:bg-[#ff1a1a] shadow-[0_0_20px_rgba(235,0,0,0.45)]'
                        : 'bg-[#535353] hover:bg-[#666666]'
                    }`}
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <Save className="w-4 h-4 shrink-0" />
                    )}
                    <span className="whitespace-nowrap">
                      {dirty ? '儲存變更（尚未儲存）' : '儲存活動設定'}
                    </span>
                  </button>
                )}
              </div>

              {/* Navigation Tabs */}
              <div className="flex items-center gap-2 border-b border-white/10 pb-px overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab('prizes')}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer whitespace-nowrap ${
                    activeTab === 'prizes'
                      ? 'border-[#eb0000] text-white'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Sliders className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">獎品／機率／庫存設置</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('sheets')}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer whitespace-nowrap ${
                    activeTab === 'sheets'
                      ? 'border-[#eb0000] text-white'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <FileSpreadsheet className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">Google 試算表即時同步</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('logs')}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer whitespace-nowrap ${
                    activeTab === 'logs'
                      ? 'border-[#eb0000] text-white'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <ListOrdered className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">中獎明細紀錄表</span>
                </button>
              </div>

              {/* TAB 1: Campaign Info + Prizes + Live Wheel Preview */}
              {activeTab === 'prizes' && (
                <div className="space-y-6">
                  {/* Basic Campaign Info + Live Wheel Preview */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                    <div className="xl:col-span-7 rounded-xl border border-white/10 bg-[#14171f] p-5 space-y-4">
                      <h3 className="text-sm font-bold text-white">活動基本資訊</h3>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-xs text-zinc-400 mb-1">活動主標題</label>
                          <input
                            type="text"
                            value={draftName}
                            onChange={(e) => {
                              setDraftName(e.target.value);
                              setDirty(true);
                            }}
                            className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-sm text-white focus:border-[#eb0000] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs text-zinc-400 mb-1">活動開放狀態</label>
                          <select
                            value={draftStatus}
                            onChange={(e) => {
                              setDraftStatus(e.target.value as CampaignStatus);
                              setDirty(true);
                            }}
                            className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-sm text-white focus:border-[#eb0000] focus:outline-none"
                          >
                            <option value="active">進行中（開放抽獎）</option>
                            <option value="paused">暫停中</option>
                            <option value="ended">已結束</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs text-zinc-400 mb-1">櫃檯畫面副標題</label>
                        <input
                          type="text"
                          value={draftSubtitle}
                          onChange={(e) => {
                            setDraftSubtitle(e.target.value);
                            setDirty(true);
                          }}
                          className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-sm text-white focus:border-[#eb0000] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-zinc-400 mb-1">
                          活動規則說明（選填，點擊遊戲頁右上角「活動說明」顯示）
                        </label>
                        <textarea
                          rows={2}
                          value={draftRules}
                          onChange={(e) => {
                            setDraftRules(e.target.value);
                            setDirty(true);
                          }}
                          className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-xs text-zinc-200 focus:border-[#eb0000] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Live Full Wheel Visual Preview */}
                    <div className="xl:col-span-5 rounded-xl border border-white/10 bg-[#14171f] p-5 flex flex-col items-center justify-center">
                      <div className="text-xs font-bold text-zinc-400 mb-2">
                        轉盤配色即時預覽（正下方 6 點鐘為停靠指針）
                      </div>
                      <div className="w-56 h-56">
                        <PartialArcWheel
                          prizes={draftPrizes.map((p, i) => ({
                            id: p.id || String(i),
                            label: p.label || `獎項 ${i + 1}`,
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
                  </div>

                  {/* Prize Settings & Probability Table */}
                  <div className="rounded-xl border border-white/10 bg-[#14171f] p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-white">
                          轉盤獎品、機率權重與庫存上限 ({draftPrizes.length} 格)
                        </h3>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          目前設定權重總和為{' '}
                          <strong
                            className={
                              Math.abs(totalConfiguredWeight - 100) < 0.05
                                ? 'text-emerald-400'
                                : 'text-[#ffd166]'
                            }
                          >
                            {Math.round(totalConfiguredWeight * 100) / 100}
                          </strong>
                          （系統會自動依各格權重比例計算實際機率；庫存歸 0 的獎項將自動排除不再抽出）
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={handleNormalizeWeightsTo100}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs font-bold text-zinc-200 transition cursor-pointer whitespace-nowrap"
                        >
                          <span className="whitespace-nowrap">權重自動換算為 100%</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleRefillAllStock}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs font-bold text-zinc-200 transition cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                          <span className="whitespace-nowrap">全部補滿庫存</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleAddPrize}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#eb0000] hover:bg-[#ff1a1a] px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5 shrink-0" />
                          <span className="whitespace-nowrap">新增獎項格子</span>
                        </button>
                      </div>
                    </div>

                    {/* Prize Cards List */}
                    <div className="space-y-3">
                      {draftPrizes.map((prize, idx) => {
                        const inStock = prize.isUnlimited || Number(prize.remainingQty) > 0;
                        const actualProb =
                          !inStock || activeStockWeight <= 0
                            ? 0
                            : ((Math.max(0, Number(prize.weight) || 0) / activeStockWeight) * 100);

                        return (
                          <div
                            key={prize.id || idx}
                            className="rounded-xl border border-white/10 bg-black/40 p-4 space-y-3"
                          >
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                              {/* Order & Icon Preview */}
                              <div className="md:col-span-2 flex items-center gap-2">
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
                                  className="w-11 h-11 rounded-lg border border-white/20 flex items-center justify-center shrink-0 shadow"
                                  style={{ backgroundColor: prize.color }}
                                >
                                  <PrizeIcon
                                    iconKey={prize.iconKey}
                                    size={22}
                                    color={prize.textColor || '#ffffff'}
                                  />
                                </div>

                                <span className="text-xs font-mono text-zinc-400">#{idx + 1}</span>
                              </div>

                              {/* Short Label & Full Description */}
                              <div className="md:col-span-4 grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                                <div className="sm:col-span-2">
                                  <label className="block text-[11px] text-zinc-400 mb-1">
                                    轉盤短字 (最多6字)
                                  </label>
                                  <input
                                    type="text"
                                    maxLength={8}
                                    value={prize.label}
                                    onChange={(e) =>
                                      updatePrizeField(idx, 'label', e.target.value)
                                    }
                                    className="w-full rounded-lg border border-white/15 bg-[#14171f] px-2.5 py-1.5 text-xs font-bold text-white focus:border-[#eb0000] focus:outline-none"
                                  />
                                </div>

                                <div className="sm:col-span-3">
                                  <label className="block text-[11px] text-zinc-400 mb-1">
                                    完整獎項內容 (彈窗與試算表顯示)
                                  </label>
                                  <input
                                    type="text"
                                    value={prize.description}
                                    onChange={(e) =>
                                      updatePrizeField(idx, 'description', e.target.value)
                                    }
                                    className="w-full rounded-lg border border-white/15 bg-[#14171f] px-2.5 py-1.5 text-xs text-white focus:border-[#eb0000] focus:outline-none"
                                  />
                                </div>
                              </div>

                              {/* Weight & Live Calculated % */}
                              <div className="md:col-span-2">
                                <label className="block text-[11px] text-zinc-400 mb-1">
                                  機率權重 / 實際機率
                                </label>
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
                                    className="w-20 rounded-lg border border-white/15 bg-[#14171f] px-2.5 py-1.5 text-xs font-mono font-bold text-white focus:border-[#eb0000] focus:outline-none"
                                  />
                                  <span
                                    className={`text-xs font-mono font-bold whitespace-nowrap ${
                                      actualProb > 0 ? 'text-emerald-400' : 'text-red-400'
                                    }`}
                                  >
                                    {actualProb.toFixed(1)}%
                                  </span>
                                </div>
                              </div>

                              {/* Inventory Limit */}
                              <div className="md:col-span-3">
                                <div className="flex items-center justify-between mb-1">
                                  <label className="text-[11px] text-zinc-400">
                                    剩餘庫存 / 總庫存上限
                                  </label>
                                  <label className="inline-flex items-center gap-1 text-[11px] text-zinc-300 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={prize.isUnlimited}
                                      onChange={(e) =>
                                        updatePrizeField(idx, 'isUnlimited', e.target.checked)
                                      }
                                      className="accent-[#eb0000]"
                                    />
                                    <span>無限量</span>
                                  </label>
                                </div>

                                {prize.isUnlimited ? (
                                  <div className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-zinc-400 text-center">
                                    無限量供應（不扣庫存）
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-1.5">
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
                                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs font-mono font-bold focus:outline-none ${
                                        prize.remainingQty === 0
                                          ? 'border-red-500/50 bg-red-950/40 text-red-300'
                                          : 'border-white/15 bg-[#14171f] text-white focus:border-[#eb0000]'
                                      }`}
                                    />
                                    <span className="text-zinc-500 text-xs">/</span>
                                    <input
                                      type="number"
                                      min={1}
                                      value={prize.totalQty}
                                      onChange={(e) => {
                                        const nextTotal = Math.max(
                                          0,
                                          Math.floor(Number(e.target.value) || 0)
                                        );
                                        updatePrizeField(idx, 'totalQty', nextTotal);
                                      }}
                                      className="w-full rounded-lg border border-white/15 bg-[#14171f] px-2.5 py-1.5 text-xs font-mono text-zinc-300 focus:border-[#eb0000] focus:outline-none"
                                    />
                                  </div>
                                )}
                              </div>

                              {/* Delete Button */}
                              <div className="md:col-span-1 flex md:justify-end pt-1">
                                <button
                                  type="button"
                                  onClick={() => handleRemovePrize(idx)}
                                  aria-label="刪除此獎項"
                                  className="p-2 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {/* Bottom Row: Icon Picker + Swatch Presets + Show in Ticker Toggle */}
                            <div className="pt-2 border-t border-white/5 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-3">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[11px] text-zinc-400 whitespace-nowrap">
                                    圖示：
                                  </span>
                                  <select
                                    value={prize.iconKey}
                                    onChange={(e) =>
                                      updatePrizeField(
                                        idx,
                                        'iconKey',
                                        e.target.value as PrizeIconKey
                                      )
                                    }
                                    className="rounded-md border border-white/15 bg-[#14171f] px-2 py-1 text-xs text-zinc-200 focus:border-[#eb0000] focus:outline-none"
                                  >
                                    {PRIZE_ICON_OPTIONS.map((opt) => (
                                      <option key={opt.key} value={opt.key}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <span className="text-[11px] text-zinc-400 whitespace-nowrap">
                                    色票：
                                  </span>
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
                                        className={`w-5 h-5 rounded-full border transition cursor-pointer ${
                                          prize.color.toLowerCase() === swatch.bg.toLowerCase()
                                            ? 'border-white scale-110 ring-2 ring-[#eb0000]'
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
                                      className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer ml-1"
                                      title="自訂顏色"
                                    />
                                  </div>
                                </div>
                              </div>

                              <label className="inline-flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={prize.showInTicker}
                                  onChange={(e) =>
                                    updatePrizeField(idx, 'showInTicker', e.target.checked)
                                  }
                                  className="accent-[#eb0000]"
                                />
                                <span className="whitespace-nowrap">抽中時顯示於前台滾動榜單</span>
                              </label>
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
                        className="inline-flex items-center gap-2 rounded-lg bg-[#eb0000] hover:bg-[#ff1a1a] px-6 py-2.5 text-sm font-black text-white shadow-lg transition cursor-pointer whitespace-nowrap"
                      >
                        {saving ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : (
                          <Save className="w-4 h-4 shrink-0" />
                        )}
                        <span className="whitespace-nowrap">儲存全部獎品與機率設定</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: Google Sheets Live Sync */}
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

              {/* TAB 3: Spin Records Table & CSV */}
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
