'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileSpreadsheet,
  Layers,
  Loader2,
  Minus,
  RefreshCw,
  RotateCcw,
  Send,
  Trash2,
} from 'lucide-react';
import { CustomSelect } from './CustomSelect';
import { isLightHex } from './PartialArcWheel';
import { PrizeIcon } from './PrizeIcon';
import { GOOGLE_APPS_SCRIPT_CODE } from '@/lib/sheets-sync';
import { broadcastKioskSync } from '@/lib/version';
import type { Campaign, SpinLog } from '@/lib/types';

interface AdminLogItem extends SpinLog {
  formattedTime: string;
  taipeiDateKey?: string;
}

interface AdminSheetsSectionProps {
  campaign: Campaign;
  totalCampaignsCount?: number;
  webhookUrl: string;
  onWebhookUrlChange: (val: string) => void;
  onSaveCampaign: () => Promise<void>;
  onAppliedToAll?: () => Promise<void> | void;
  isSaving: boolean;
}

export function AdminSheetsSection({
  campaign,
  totalCampaignsCount = 1,
  webhookUrl,
  onWebhookUrlChange,
  onSaveCampaign,
  onAppliedToAll,
  isSaving,
}: AdminSheetsSectionProps) {
  const [copied, setCopied] = useState(false);
  const [testing, setTesting] = useState(false);
  const [applyingAll, setApplyingAll] = useState(false);
  const [retryingAll, setRetryingAll] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const el = document.createElement('textarea');
      el.value = GOOGLE_APPS_SCRIPT_CODE;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleTestWebhook = async () => {
    setTesting(true);
    setTestFeedback(null);
    try {
      const res = await fetch('/api/admin/sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'test',
          webhookUrl,
          campaignName: campaign.name,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        const sheetInfo = data.spreadsheetName
          ? `試算表《${data.spreadsheetName}》分頁《${data.tabName || campaign.name}》`
          : 'Google 試算表';
        setTestFeedback({
          ok: true,
          text: `連線成功！已就緒寫入 ${sheetInfo}（請點擊儲存綁定）`,
        });
      } else {
        setTestFeedback({
          ok: false,
          text: data.error || '測試失敗，請檢查網址與部署存取權限',
        });
      }
    } catch {
      setTestFeedback({
        ok: false,
        text: '測試請求發送失敗，請檢查網路狀態',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleApplyToAllCampaigns = async () => {
    setApplyingAll(true);
    setTestFeedback(null);
    try {
      const res = await fetch('/api/admin/sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'apply_all_campaigns',
          webhookUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setTestFeedback({
          ok: false,
          text: data.error || '套用至全部檔期失敗',
        });
        return;
      }
      await onAppliedToAll?.();
      setTestFeedback({
        ok: true,
        text: webhookUrl.trim()
          ? `已將此同步網址一鍵綁定至全部 ${data.updatedCount ?? totalCampaignsCount} 檔活動`
          : `已清除全部 ${data.updatedCount ?? totalCampaignsCount} 檔活動的試算表綁定`,
      });
    } catch {
      setTestFeedback({
        ok: false,
        text: '網路連線異常，請重試',
      });
    } finally {
      setApplyingAll(false);
    }
  };

  const handleRetryCampaignLogs = async () => {
    setRetryingAll(true);
    setTestFeedback(null);
    try {
      const res = await fetch('/api/admin/sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'retry_campaign',
          campaignId: campaign.id,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setTestFeedback({
          ok: true,
          text:
            data.attempted === 0
              ? '目前本活動所有紀錄皆已同步完成，無須補傳'
              : `補傳完成：共成功同步 ${data.syncedCount} / ${data.attempted} 筆紀錄`,
        });
      } else {
        setTestFeedback({
          ok: false,
          text: data.error || '批次補傳失敗',
        });
      }
    } finally {
      setRetryingAll(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#282825] bg-[#0e0e0d] p-4 sm:p-5">
        <div className="mb-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-[#22c55e] shrink-0" />
            <span>Google 雲端試算表即時同步綁定</span>
          </h3>
          <p className="text-xs text-[#9c9a92] mt-1 leading-relaxed">
            多檔滿額活動可共用同一組同步網址！每次抽完即刻在背景自動寫入，並依「{campaign.name}」自動在試算表建立專屬分頁。
          </p>
        </div>

        <label className="block text-xs font-bold text-[#d4d0c8] mb-2">
          Apps Script 網頁應用程式網址
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="url"
            value={webhookUrl}
            onChange={(e) => onWebhookUrlChange(e.target.value)}
            placeholder="https://script.google.com/macros/s/AKfycb.../exec"
            className="h-10 flex-1 min-w-0 rounded-lg border border-[#343330] bg-black/60 px-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#e60012] focus:outline-none font-mono"
          />
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              disabled={testing || !webhookUrl.trim()}
              onClick={handleTestWebhook}
              className="h-10 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#3a3935] bg-white/5 hover:bg-white/10 disabled:opacity-40 px-3.5 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap"
            >
              {testing ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Send className="w-4 h-4 shrink-0" />
              )}
              <span className="whitespace-nowrap">測試連線</span>
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={onSaveCampaign}
              className="h-10 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#e60012] hover:bg-[#ff1a2b] disabled:opacity-50 px-3.5 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
              <span className="whitespace-nowrap">儲存本檔</span>
            </button>

            {totalCampaignsCount > 1 && (
              <button
                type="button"
                disabled={applyingAll}
                onClick={handleApplyToAllCampaigns}
                className="h-10 inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-50 px-3.5 text-xs font-bold text-emerald-200 transition cursor-pointer whitespace-nowrap"
              >
                {applyingAll ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Layers className="w-4 h-4 shrink-0" />
                )}
                <span className="whitespace-nowrap">套用至全部檔期</span>
              </button>
            )}
          </div>
        </div>

        {testFeedback && (
          <div
            className={`mt-3 flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
              testFeedback.ok
                ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200'
                : 'border-red-500/40 bg-red-950/50 text-red-200'
            }`}
          >
            {testFeedback.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{testFeedback.text}</span>
          </div>
        )}

        {campaign.sheetWebhookUrl.trim() && (
          <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#9c9a92]">
              若先前有未綁定或因網路瞬斷尚未寫入試算表的紀錄，可一鍵補傳：
            </span>
            <button
              type="button"
              disabled={retryingAll}
              onClick={handleRetryCampaignLogs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3a3935] bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs font-bold text-zinc-200 transition cursor-pointer whitespace-nowrap"
            >
              {retryingAll ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="whitespace-nowrap">補傳本活動未同步紀錄</span>
            </button>
          </div>
        )}
      </div>

      {/* Step-by-Step Setup */}
      <div className="rounded-xl border border-[#282825] bg-[#0e0e0d] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h4 className="text-sm font-bold text-white">首次綁定步驟（v2 支援防重複寫入與作廢標註）</h4>
            <p className="text-xs text-[#9c9a92] mt-0.5">
              只需設定 1 次，同一份試算表即可自動分頁接收所有滿額活動明細，後台刪除紀錄時亦會同步於試算表標註「[已作廢]」。
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyScript}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#f2efe9] text-[#111110] hover:bg-white px-3.5 py-2 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="whitespace-nowrap">已複製腳本程式碼</span>
              </>
            ) : (
              <>
                <ClipboardCopy className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">一鍵複製同步腳本</span>
              </>
            )}
          </button>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-zinc-300 mb-4">
          <li className="rounded-lg bg-black/40 border border-white/10 p-3">
            <strong className="text-white block mb-1">步驟 1：開啟 Apps Script</strong>
            在你的 Google 試算表上方選單點選「擴充功能」→「Apps Script」。
          </li>
          <li className="rounded-lg bg-black/40 border border-white/10 p-3">
            <strong className="text-white block mb-1">步驟 2：貼上同步腳本</strong>
            清空編輯器原有內容，點擊上方「一鍵複製同步腳本」貼上並按儲存。
          </li>
          <li className="rounded-lg bg-black/40 border border-white/10 p-3">
            <strong className="text-white block mb-1">步驟 3：新增網頁應用程式部署</strong>
            點選右上角「部署」→「新增部署作業」，類型選「網頁應用程式」，誰可以存取選<strong className="text-[#e6b43c]">「所有人」</strong>。
          </li>
          <li className="rounded-lg bg-black/40 border border-white/10 p-3">
            <strong className="text-white block mb-1">步驟 4：貼回網址並儲存</strong>
            授權完成後複製產生的 <code className="text-zinc-200">.../exec</code> 網址，貼至上方點「測試連線」與「儲存綁定」。
          </li>
        </ol>

        <pre className="max-h-52 overflow-auto rounded-lg bg-black/70 border border-white/10 p-3.5 text-[11px] text-zinc-300 font-mono leading-relaxed">
          {GOOGLE_APPS_SCRIPT_CODE}
        </pre>
      </div>
    </div>
  );
}

interface AdminLogsSectionProps {
  campaigns: Campaign[];
  selectedCampaignId: string;
  onLogsChanged?: () => Promise<void> | void;
  onNotify?: (msg: string) => void;
}

export function AdminLogsSection({
  campaigns,
  selectedCampaignId,
  onLogsChanged,
  onNotify,
}: AdminLogsSectionProps) {
  // Always follow the currently selected campaign tab so clearing on 6000 NEVER touches 1000/3000!
  const [filterCampId, setFilterCampId] = useState<string>(selectedCampaignId);
  const [dateRangeFilter, setDateRangeFilter] = useState<'all' | 'today'>('all');
  const [prizeFilterLabel, setPrizeFilterLabel] = useState<string>('ALL');
  const [todayTaipeiDate, setTodayTaipeiDate] = useState<string>('');
  const [logs, setLogs] = useState<AdminLogItem[]>([]);
  const [otherCampaignsCount, setOtherCampaignsCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [voidingId, setVoidingId] = useState<string | null>(null);
  const [confirmRowId, setConfirmRowId] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearingBusy, setClearingBusy] = useState(false);

  // Multi-select batch state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [batchConfirmMode, setBatchConfirmMode] = useState<
    null | 'restore' | 'delete_only'
  >(null);
  const [batchBusy, setBatchBusy] = useState(false);
  const lastClickedIdxRef = useRef<number | null>(null);

  useEffect(() => {
    setFilterCampId(selectedCampaignId);
    setPrizeFilterLabel('ALL');
    setSelectedIds(new Set());
    setBatchConfirmMode(null);
    setShowClearConfirm(false);
    setConfirmRowId(null);
  }, [selectedCampaignId]);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const qs =
        filterCampId === 'ALL'
          ? '?limit=300'
          : `?campaignId=${encodeURIComponent(filterCampId)}&limit=300`;
      const res = await fetch(`/api/admin/logs${qs}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const nextLogs = (data.logs ?? []) as AdminLogItem[];
      setLogs(nextLogs);
      if (typeof data.todayTaipeiDate === 'string') {
        setTodayTaipeiDate(data.todayTaipeiDate);
      }
      setOtherCampaignsCount(Number(data.otherCampaignsCount ?? 0));
      const validSet = new Set(nextLogs.map((l) => l.id));
      setSelectedIds((prev) => {
        const filtered = new Set<string>();
        prev.forEach((id) => {
          if (validSet.has(id)) filtered.add(id);
        });
        return filtered;
      });
    } finally {
      setLoading(false);
    }
  }, [filterCampId]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const purgeLocalKioskHistory = (
    deletedLogIds?: string[],
    clearedCampId?: string
  ) => {
    try {
      if (!deletedLogIds && (!clearedCampId || clearedCampId === 'ALL')) {
        window.localStorage.removeItem('rs_kiosk_recent_history');
        return;
      }
      const raw = window.localStorage.getItem('rs_kiosk_recent_history');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      const delSet = deletedLogIds ? new Set(deletedLogIds) : null;
      const next = parsed.filter((item: { id?: string; campaignId?: string }) => {
        if (delSet && item.id && delSet.has(item.id)) return false;
        if (clearedCampId && item.campaignId === clearedCampId) return false;
        return true;
      });
      window.localStorage.setItem('rs_kiosk_recent_history', JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const todayLogsCount = useMemo(
    () =>
      todayTaipeiDate
        ? logs.filter((l) => l.taipeiDateKey === todayTaipeiDate).length
        : 0,
    [logs, todayTaipeiDate]
  );

  const dateFilteredLogs = useMemo(() => {
    if (dateRangeFilter === 'today' && todayTaipeiDate) {
      return logs.filter((l) => l.taipeiDateKey === todayTaipeiDate);
    }
    return logs;
  }, [logs, dateRangeFilter, todayTaipeiDate]);

  const prizeTallyItems = useMemo(() => {
    const map = new Map<
      string,
      {
        label: string;
        iconKey: SpinLog['prizeIconKey'];
        color: string;
        count: number;
        isRetry: boolean;
      }
    >();
    for (const l of dateFilteredLogs) {
      const isRetry =
        l.prizeIconKey === 'retry' || l.prizeLabel.includes('再轉');
      const existing = map.get(l.prizeLabel);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(l.prizeLabel, {
          label: l.prizeLabel,
          iconKey: l.prizeIconKey,
          color: l.prizeColor,
          count: 1,
          isRetry,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.isRetry !== b.isRetry) return a.isRetry ? 1 : -1;
      return b.count - a.count;
    });
  }, [dateFilteredLogs]);

  const redeemedItemsCount = useMemo(
    () =>
      prizeTallyItems
        .filter((t) => !t.isRetry)
        .reduce((acc, t) => acc + t.count, 0),
    [prizeTallyItems]
  );

  const retrySpinsCount = useMemo(
    () =>
      prizeTallyItems
        .filter((t) => t.isRetry)
        .reduce((acc, t) => acc + t.count, 0),
    [prizeTallyItems]
  );

  const visibleLogs = useMemo(() => {
    if (prizeFilterLabel === 'ALL') return dateFilteredLogs;
    return dateFilteredLogs.filter((l) => l.prizeLabel === prizeFilterLabel);
  }, [dateFilteredLogs, prizeFilterLabel]);

  const selectedLogs = useMemo(
    () => visibleLogs.filter((l) => selectedIds.has(l.id)),
    [visibleLogs, selectedIds]
  );
  const allVisibleSelected =
    visibleLogs.length > 0 && selectedLogs.length === visibleLogs.length;
  const someVisibleSelected =
    selectedLogs.length > 0 && selectedLogs.length < visibleLogs.length;
  const selectedFiniteCount = useMemo(
    () => selectedLogs.filter((l) => l.remainingAfterSpin !== null).length,
    [selectedLogs]
  );
  const webhookCampIdSet = useMemo(
    () =>
      new Set(
        campaigns.filter((c) => Boolean(c.sheetWebhookUrl.trim())).map((c) => c.id)
      ),
    [campaigns]
  );
  const selectedUnsyncedWithWebhookCount = useMemo(
    () =>
      selectedLogs.filter(
        (l) => l.sheetSyncStatus !== 'synced' && webhookCampIdSet.has(l.campaignId)
      ).length,
    [selectedLogs, webhookCampIdSet]
  );

  const handleToggleSelectAll = () => {
    setBatchConfirmMode(null);
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(visibleLogs.map((l) => l.id)));
    }
  };

  const handleToggleSelectRow = (
    idx: number,
    logId: string,
    shiftKey: boolean
  ) => {
    setBatchConfirmMode(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      const shouldSelect = !next.has(logId);

      if (
        shiftKey &&
        lastClickedIdxRef.current !== null &&
        lastClickedIdxRef.current >= 0 &&
        lastClickedIdxRef.current < visibleLogs.length
      ) {
        const start = Math.min(lastClickedIdxRef.current, idx);
        const end = Math.max(lastClickedIdxRef.current, idx);
        for (let i = start; i <= end; i++) {
          if (shouldSelect) next.add(visibleLogs[i].id);
          else next.delete(visibleLogs[i].id);
        }
      } else {
        if (shouldSelect) next.add(logId);
        else next.delete(logId);
      }

      lastClickedIdxRef.current = idx;
      return next;
    });
  };

  const handleRetryOne = async (logId: string) => {
    setRetryingId(logId);
    try {
      const res = await fetch('/api/admin/sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'retry_one', logId }),
      });
      await fetchLogs();
      if (!res.ok) {
        const err = await res.json();
        alert(err.error || '補傳失敗');
      }
    } finally {
      setRetryingId(null);
    }
  };

  const handleVoidLog = async (log: AdminLogItem, restoreStock: boolean) => {
    setVoidingId(log.id);
    try {
      const res = await fetch(
        `/api/admin/logs?logId=${encodeURIComponent(log.id)}&restoreStock=${restoreStock ? 'true' : 'false'}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '刪除失敗');
        return;
      }
      purgeLocalKioskHistory([log.id]);
      setConfirmRowId(null);
      await fetchLogs();
      await onLogsChanged?.();
      broadcastKioskSync();
      onNotify?.(
        data.stockRestored ? '已刪除此筆紀錄並回補 1 件庫存' : '已刪除此筆抽獎紀錄'
      );
    } finally {
      setVoidingId(null);
    }
  };

  const handleBatchDelete = async (restoreStock: boolean) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBatchBusy(true);
    try {
      const res = await fetch('/api/admin/logs', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logIds: ids, restoreStock }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '批量刪除失敗');
        return;
      }
      purgeLocalKioskHistory(ids);
      setSelectedIds(new Set());
      setBatchConfirmMode(null);
      await fetchLogs();
      await onLogsChanged?.();
      broadcastKioskSync();
      onNotify?.(
        restoreStock && (data.restoredUnits ?? 0) > 0
          ? `已批量刪除 ${data.deletedCount ?? ids.length} 筆紀錄，並回補 ${data.restoredUnits} 件庫存`
          : `已批量刪除 ${data.deletedCount ?? ids.length} 筆抽獎紀錄`
      );
    } finally {
      setBatchBusy(false);
    }
  };

  const handleBatchRetrySheets = async () => {
    const ids = selectedLogs
      .filter(
        (l) => l.sheetSyncStatus !== 'synced' && webhookCampIdSet.has(l.campaignId)
      )
      .map((l) => l.id);
    if (ids.length === 0) return;
    setBatchBusy(true);
    try {
      const res = await fetch('/api/admin/sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'retry_batch', logIds: ids }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '批量補傳失敗');
        return;
      }
      await fetchLogs();
      onNotify?.(`批量補傳完成：成功同步 ${data.syncedCount ?? 0} / ${data.attempted ?? ids.length} 筆`);
    } finally {
      setBatchBusy(false);
    }
  };

  const handleClearLogs = async (refillStock: boolean) => {
    setClearingBusy(true);
    try {
      const res = await fetch(
        `/api/admin/logs?clearCampaignId=${encodeURIComponent(filterCampId)}&refillStock=${refillStock ? 'true' : 'false'}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '清空紀錄失敗');
        return;
      }
      purgeLocalKioskHistory(undefined, filterCampId);
      setSelectedIds(new Set());
      setBatchConfirmMode(null);
      setShowClearConfirm(false);
      await fetchLogs();
      await onLogsChanged?.();
      broadcastKioskSync();
      onNotify?.(
        refillStock
          ? `已清空 ${data.deletedCount ?? 0} 筆紀錄並補滿庫存`
          : `已清空 ${data.deletedCount ?? 0} 筆測試紀錄`
      );
    } finally {
      setClearingBusy(false);
    }
  };

  const selectedCampObj = campaigns.find((c) => c.id === filterCampId) ?? null;
  const selectedFilterName =
    filterCampId === 'ALL'
      ? '全部活動（所有滿額轉盤）'
      : selectedCampObj
        ? selectedCampObj.tierLabel
          ? `[${selectedCampObj.tierLabel}] ${selectedCampObj.name}`
          : selectedCampObj.name
        : '本檔活動';

  const csvHref = useMemo(() => {
    const params = new URLSearchParams();
    params.set('format', 'csv');
    if (filterCampId !== 'ALL') params.set('campaignId', filterCampId);
    if (dateRangeFilter === 'today') params.set('dateRange', 'today');
    if (prizeFilterLabel !== 'ALL') params.set('prizeLabel', prizeFilterLabel);
    return `/api/admin/logs?${params.toString()}`;
  }, [filterCampId, dateRangeFilter, prizeFilterLabel]);

  return (
    <div>
      {/* Top Filter & Actions Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <CustomSelect
            size="sm"
            value={filterCampId}
            className="w-[175px] sm:w-[230px]"
            options={[
              { value: 'ALL', label: '全部活動檔期' },
              ...campaigns.map((c) => ({
                value: c.id,
                label: c.tierLabel ? `[${c.tierLabel}] ${c.name}` : c.name,
              })),
            ]}
            onChange={(val) => {
              setFilterCampId(val);
              setPrizeFilterLabel('ALL');
              setSelectedIds(new Set());
              setBatchConfirmMode(null);
              setShowClearConfirm(false);
              setConfirmRowId(null);
            }}
          />

          {/* Quick Time Segmented Toggle: All vs Today's Closing Tally */}
          <div className="h-8 inline-flex items-center rounded-lg border border-[#343330] bg-[#0b0b0a] p-0.5">
            <button
              type="button"
              onClick={() => {
                setDateRangeFilter('today');
                setSelectedIds(new Set());
              }}
              className={`h-full rounded-md px-2.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                dateRangeFilter === 'today'
                  ? 'bg-[#e60012] text-white'
                  : 'text-[#9c9a92] hover:text-white'
              }`}
            >
              今日盤點 ({todayLogsCount})
            </button>
            <button
              type="button"
              onClick={() => {
                setDateRangeFilter('all');
                setSelectedIds(new Set());
              }}
              className={`h-full rounded-md px-2.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                dateRangeFilter === 'all'
                  ? 'bg-white/12 text-white'
                  : 'text-[#9c9a92] hover:text-white'
              }`}
            >
              全部時間 ({logs.length})
            </button>
          </div>

          {prizeTallyItems.length > 1 && (
            <CustomSelect
              size="sm"
              value={prizeFilterLabel}
              className="w-[140px] sm:w-[165px]"
              options={[
                { value: 'ALL', label: '全部獎項' },
                ...prizeTallyItems.map((t) => ({
                  value: t.label,
                  label: `${t.label} (${t.count})`,
                  icon: <PrizeIcon iconKey={t.iconKey} size={16} />,
                })),
              ]}
              onChange={(val) => {
                setPrizeFilterLabel(val);
                setSelectedIds(new Set());
              }}
            />
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={fetchLogs}
            className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-[#3a3935] bg-white/5 hover:bg-white/10 px-3 text-xs font-bold text-zinc-200 transition cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`} />
            <span className="whitespace-nowrap">重新整理</span>
          </button>

          <a
            href={csvHref}
            className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-[#3a3935] bg-white/5 hover:bg-white/10 px-3 text-xs font-bold text-zinc-200 transition whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">
              {dateRangeFilter === 'today' ? '匯出今日 CSV' : '匯出 CSV'}
            </span>
          </a>

          {logs.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setShowClearConfirm((v) => !v);
                setBatchConfirmMode(null);
              }}
              className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/15 hover:bg-red-500/25 px-3.5 text-xs font-bold text-red-200 transition cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span className="whitespace-nowrap">
                {filterCampId === 'ALL' ? '清空所有活動紀錄' : '清空本檔紀錄'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Closing-Time Gift & Voucher Reconciliation Summary Card */}
      {!loading && dateFilteredLogs.length > 0 && (
        <div className="mb-4 rounded-xl border border-[#282825] bg-[#0e0e0d] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-black text-white whitespace-nowrap">
                {dateRangeFilter === 'today' ? '今日發放盤點摘要' : '累計發放盤點摘要'}
              </span>
              <span className="text-[#9c9a92] whitespace-nowrap">
                實發禮品／票券{' '}
                <strong className="text-emerald-400 font-mono">
                  {redeemedItemsCount}
                </strong>{' '}
                件
              </span>
              {retrySpinsCount > 0 && (
                <span className="text-[#8f8d86] whitespace-nowrap">
                  免費重轉{' '}
                  <strong className="text-[#e6b43c] font-mono">
                    {retrySpinsCount}
                  </strong>{' '}
                  次
                </span>
              )}
            </div>

            {prizeFilterLabel !== 'ALL' && (
              <button
                type="button"
                onClick={() => setPrizeFilterLabel('ALL')}
                className="text-[11px] font-bold text-[#ffd88a] hover:underline cursor-pointer whitespace-nowrap"
              >
                顯示全部獎項
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {prizeTallyItems.map((item) => {
              const activeChip = prizeFilterLabel === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setPrizeFilterLabel(activeChip ? 'ALL' : item.label);
                    setSelectedIds(new Set());
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    activeChip
                      ? 'border-[#e60012] bg-[#e60012]/20 text-white'
                      : 'border-[#2c2b28] bg-[#161615] text-zinc-200 hover:border-[#474641]'
                  }`}
                >
                  <PrizeIcon iconKey={item.iconKey} size={17} />
                  <span>{item.label}</span>
                  <span className="rounded bg-white/10 px-1.5 py-0.2 font-mono text-[11px] text-[#ffd88a]">
                    ×{item.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Multi-Select Batch Action Toolbar */}
      {selectedLogs.length > 0 && (
        <div className="mb-4 rounded-xl border border-[#e60012]/50 bg-[#1c1011] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap text-xs">
            <span className="font-black text-white whitespace-nowrap">
              已勾選 {selectedLogs.length} 筆紀錄
            </span>
            {!allVisibleSelected && (
              <button
                type="button"
                onClick={handleToggleSelectAll}
                className="text-[#ffd88a] hover:underline font-bold cursor-pointer whitespace-nowrap"
              >
                全選目前 {visibleLogs.length} 筆
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSelectedIds(new Set());
                setBatchConfirmMode(null);
              }}
              className="text-[#9c9a92] hover:text-white cursor-pointer whitespace-nowrap"
            >
              取消選取
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {batchConfirmMode ? (
              <>
                <span className="text-xs text-red-200 font-bold whitespace-nowrap mr-1">
                  {batchConfirmMode === 'restore'
                    ? `確定刪除 ${selectedLogs.length} 筆並回補 ${selectedFiniteCount} 件限量庫存？`
                    : `確定僅刪除這 ${selectedLogs.length} 筆紀錄？`}
                </span>
                <button
                  type="button"
                  disabled={batchBusy}
                  onClick={() =>
                    handleBatchDelete(batchConfirmMode === 'restore')
                  }
                  className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-[#e60012] hover:bg-[#ff1a2b] px-3 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap"
                >
                  {batchBusy && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
                  <span>確認執行</span>
                </button>
                <button
                  type="button"
                  disabled={batchBusy}
                  onClick={() => setBatchConfirmMode(null)}
                  className="h-8 inline-flex items-center rounded-lg border border-white/15 bg-black/40 hover:bg-white/10 px-3 text-xs text-zinc-300 transition cursor-pointer whitespace-nowrap"
                >
                  <span>返回</span>
                </button>
              </>
            ) : (
              <>
                {selectedUnsyncedWithWebhookCount > 0 && (
                  <button
                    type="button"
                    disabled={batchBusy}
                    onClick={handleBatchRetrySheets}
                    className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-[#3a3935] bg-white/5 hover:bg-white/10 px-3 text-xs font-bold text-zinc-200 transition cursor-pointer whitespace-nowrap"
                  >
                    {batchBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>批量補傳試算表 ({selectedUnsyncedWithWebhookCount})</span>
                  </button>
                )}

                {selectedFiniteCount > 0 && (
                  <button
                    type="button"
                    disabled={batchBusy}
                    onClick={() => setBatchConfirmMode('restore')}
                    className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-[#e60012] hover:bg-[#ff1a2b] px-3 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>批量刪除並回補庫存</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={batchBusy}
                  onClick={() => setBatchConfirmMode('delete_only')}
                  className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-red-400/40 bg-red-500/20 hover:bg-red-500/30 px-3 text-xs font-bold text-red-100 transition cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{selectedFiniteCount > 0 ? '批量僅刪除' : '批量刪除所選'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {showClearConfirm && logs.length > 0 && (
        <div className="mb-4 rounded-xl border border-red-500/40 bg-red-950/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-red-100">
            {filterCampId === 'ALL' ? (
              <span>
                注意：目前篩選為「<strong className="text-white">全部活動</strong>」，執行後將一次清空<strong>所有滿額轉盤</strong>共 {logs.length} 筆紀錄！
              </span>
            ) : (
              <span>
                確定清空「<strong className="text-white">{selectedFilterName}</strong>」共 {logs.length} 筆紀錄？（其他滿額轉盤的紀錄與庫存不會受影響）
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              disabled={clearingBusy}
              onClick={() => handleClearLogs(true)}
              className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-[#e60012] hover:bg-[#ff1a2b] px-3 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap"
            >
              {clearingBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {filterCampId === 'ALL' ? '清空全部並補滿所有庫存' : '清空本檔並補滿本檔庫存'}
              </span>
            </button>
            <button
              type="button"
              disabled={clearingBusy}
              onClick={() => handleClearLogs(false)}
              className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-red-400/40 bg-red-500/20 hover:bg-red-500/30 px-3 text-xs font-bold text-red-100 transition cursor-pointer whitespace-nowrap"
            >
              <span>{filterCampId === 'ALL' ? '僅清空全部紀錄' : '僅清空本檔紀錄'}</span>
            </button>
            <button
              type="button"
              disabled={clearingBusy}
              onClick={() => setShowClearConfirm(false)}
              className="h-8 inline-flex items-center rounded-lg border border-white/15 bg-black/40 hover:bg-white/10 px-3 text-xs font-medium text-zinc-300 transition cursor-pointer whitespace-nowrap"
            >
              <span>取消</span>
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="py-14 flex items-center justify-center text-sm text-zinc-400 gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>載入紀錄中...</span>
        </div>
      ) : visibleLogs.length === 0 ? (
        <div className="py-14 text-center space-y-3">
          <p className="text-sm text-zinc-400">
            {logs.length > 0 && dateRangeFilter === 'today'
              ? '今日尚無符合條件的抽獎紀錄'
              : logs.length > 0 && prizeFilterLabel !== 'ALL'
                ? `尚無「${prizeFilterLabel}」的中獎紀錄`
                : filterCampId === 'ALL'
                  ? '目前所有活動皆尚無抽獎明細紀錄'
                  : `「${selectedFilterName}」目前尚無抽獎明細紀錄`}
          </p>
          {logs.length > 0 && (dateRangeFilter === 'today' || prizeFilterLabel !== 'ALL') ? (
            <button
              type="button"
              onClick={() => {
                setDateRangeFilter('all');
                setPrizeFilterLabel('ALL');
              }}
              className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-[#3a3935] bg-white/5 hover:bg-white/10 px-3.5 text-xs font-bold text-[#ffd88a] transition cursor-pointer whitespace-nowrap"
            >
              <span>重置時間與獎項篩選（共 {logs.length} 筆歷史紀錄）</span>
            </button>
          ) : (
            filterCampId !== 'ALL' &&
            otherCampaignsCount > 0 && (
              <button
                type="button"
                onClick={() => setFilterCampId('ALL')}
                className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-[#3a3935] bg-white/5 hover:bg-white/10 px-3.5 text-xs font-bold text-[#ffd88a] transition cursor-pointer whitespace-nowrap"
              >
                <span>檢視跨檔期全部紀錄（其他轉盤共 {otherCampaignsCount} 筆）</span>
              </button>
            )
          )}
        </div>
      ) : (
        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full min-w-[710px] text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-[#9c9a92]">
                <th className="py-2.5 pr-2 w-9">
                  <button
                    type="button"
                    aria-label="全選目前列表"
                    onClick={handleToggleSelectAll}
                    className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition cursor-pointer ${
                      allVisibleSelected || someVisibleSelected
                        ? 'border-[#e60012] bg-[#e60012] text-white'
                        : 'border-[#4a4842] bg-[#0b0b0a] hover:border-zinc-300'
                    }`}
                  >
                    {allVisibleSelected ? (
                      <Check className="w-3 h-3 stroke-[3]" />
                    ) : someVisibleSelected ? (
                      <Minus className="w-3 h-3 stroke-[3]" />
                    ) : null}
                  </button>
                </th>
                <th className="py-2.5 pr-3 font-bold whitespace-nowrap">抽獎時間</th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap">當日編號</th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap">活動名稱</th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap">中獎項目</th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap">剩餘庫存</th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap">試算表同步</th>
                <th className="py-2.5 pl-3 font-bold text-right whitespace-nowrap">單筆操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-zinc-200">
              {visibleLogs.map((log, idx) => {
                const lightSwatch = isLightHex(log.prizeColor);
                const isVoiding = voidingId === log.id;
                const isConfirmingThis = confirmRowId === log.id;
                const hasFiniteStock = log.remainingAfterSpin !== null;
                const isChecked = selectedIds.has(log.id);

                return (
                  <tr
                    key={log.id}
                    className={`transition-colors ${
                      isChecked ? 'bg-[#e60012]/[0.08]' : 'hover:bg-white/[0.02]'
                    }`}
                  >
                    <td
                      className="py-3 pr-2 w-9 cursor-pointer select-none"
                      onClick={(e) =>
                        handleToggleSelectRow(idx, log.id, e.shiftKey)
                      }
                    >
                      <span
                        role="checkbox"
                        aria-checked={isChecked}
                        className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition ${
                          isChecked
                            ? 'border-[#e60012] bg-[#e60012] text-white'
                            : 'border-[#4a4842] bg-[#0b0b0a] hover:border-zinc-300'
                        }`}
                      >
                        {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-mono text-zinc-400 whitespace-nowrap">
                      {log.formattedTime}
                    </td>
                    <td className="py-3 px-3 font-bold whitespace-nowrap">{log.displayTitle}</td>
                    <td className="py-3 px-3 text-zinc-300 max-w-[160px] truncate">
                      {log.campaignName}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <span className="relative w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border border-white/15 bg-white/[0.06] shadow-inner">
                          <PrizeIcon
                            iconKey={log.prizeIconKey}
                            size={22}
                            className="drop-shadow-[0_2px_3px_rgba(0,0,0,0.55)]"
                          />
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border ${
                              lightSwatch ? 'border-black/40' : 'border-white/45'
                            }`}
                            style={{ backgroundColor: log.prizeColor }}
                          />
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate max-w-[180px]">
                            {log.prizeLabel}
                          </div>
                          <div className="text-[11px] text-[#9c9a92] truncate max-w-[220px]">
                            {log.prizeDescription}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono whitespace-nowrap">
                      {log.remainingAfterSpin === null ? (
                        <span className="text-zinc-400">無限量</span>
                      ) : (
                        <span>{log.remainingAfterSpin}</span>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {log.sheetSyncStatus === 'synced' ? (
                        <span className="inline-flex items-center rounded bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-bold text-emerald-300 whitespace-nowrap">
                          已同步
                        </span>
                      ) : log.sheetSyncStatus === 'failed' ? (
                        <div className="inline-flex items-center gap-2">
                          <span
                            title={log.sheetSyncError || ''}
                            className="inline-flex items-center rounded bg-red-500/15 border border-red-500/30 px-2 py-0.5 text-[11px] font-bold text-red-300 whitespace-nowrap"
                          >
                            同步失敗
                          </span>
                          <button
                            type="button"
                            disabled={retryingId === log.id}
                            onClick={() => handleRetryOne(log.id)}
                            className="text-[11px] font-bold text-white underline hover:text-[#ff4d00] cursor-pointer whitespace-nowrap"
                          >
                            {retryingId === log.id ? '補傳中...' : '重試'}
                          </button>
                        </div>
                      ) : log.sheetSyncStatus === 'pending' ? (
                        <span className="inline-flex items-center rounded bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[11px] font-bold text-amber-300 whitespace-nowrap">
                          同步中
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded bg-white/5 border border-white/10 px-2 py-0.5 text-[11px] text-zinc-400 whitespace-nowrap">
                          未綁定
                        </span>
                      )}
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      {isConfirmingThis ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {hasFiniteStock && (
                            <button
                              type="button"
                              disabled={isVoiding}
                              onClick={() => handleVoidLog(log, true)}
                              className="h-7 inline-flex items-center gap-1 rounded-md bg-[#e60012] hover:bg-[#ff1a2b] px-2 text-[11px] font-bold text-white transition cursor-pointer whitespace-nowrap"
                            >
                              {isVoiding && <Loader2 className="w-3 h-3 animate-spin shrink-0" />}
                              <span>刪除並回補+1</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isVoiding}
                            onClick={() => handleVoidLog(log, false)}
                            className="h-7 inline-flex items-center gap-1 rounded-md border border-red-400/40 bg-red-500/20 hover:bg-red-500/30 px-2 text-[11px] font-bold text-red-100 transition cursor-pointer whitespace-nowrap"
                          >
                            {isVoiding && !hasFiniteStock && (
                              <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                            )}
                            <span>{hasFiniteStock ? '僅刪除' : '確認刪除'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isVoiding}
                            onClick={() => setConfirmRowId(null)}
                            className="h-7 inline-flex items-center rounded-md border border-white/15 bg-black/40 hover:bg-white/10 px-2 text-[11px] text-zinc-300 transition cursor-pointer whitespace-nowrap"
                          >
                            <span>取消</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isVoiding}
                          onClick={() => setConfirmRowId(log.id)}
                          className="h-7 inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-2.5 text-[11px] font-bold text-red-200 transition cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 className="w-3 h-3 shrink-0" />
                          <span>{hasFiniteStock ? '刪除／回補' : '刪除'}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
