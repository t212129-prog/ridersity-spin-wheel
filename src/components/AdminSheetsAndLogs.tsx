'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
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
  campaigns: Campaign[];
  onAppliedToAll?: () => Promise<void> | void;
  onUnsavedChange?: (unsaved: boolean) => void;
  onNotify?: (msg: string) => void;
}

export function AdminSheetsSection({
  campaigns,
  onAppliedToAll,
  onUnsavedChange,
  onNotify,
}: AdminSheetsSectionProps) {
  const firstWithUrl =
    campaigns.find((c) => c.sheetWebhookUrl.trim())?.sheetWebhookUrl ?? '';
  const distinctUrls = Array.from(
    new Set(campaigns.map((c) => c.sheetWebhookUrl.trim()))
  );
  const hasMismatch = campaigns.length > 1 && distinctUrls.length > 1;

  const [webhookUrl, setWebhookUrl] = useState(firstWithUrl);
  const prevSavedUrlRef = useRef(firstWithUrl);
  const [guideOpen, setGuideOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [testing, setTesting] = useState(false);
  const [applyingAll, setApplyingAll] = useState(false);
  const [retryingAll, setRetryingAll] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    if (prevSavedUrlRef.current !== firstWithUrl) {
      prevSavedUrlRef.current = firstWithUrl;
      setWebhookUrl(firstWithUrl);
    }
  }, [firstWithUrl]);

  const isUrlUnsaved =
    webhookUrl.trim() !== firstWithUrl.trim() || hasMismatch;

  useEffect(() => {
    onUnsavedChange?.(isUrlUnsaved);
  }, [isUrlUnsaved, onUnsavedChange]);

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
          campaignName: campaigns[0]?.name ?? 'RiderSity 騎域門市幸運轉盤',
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        const sheetInfo = data.spreadsheetName
          ? `試算表《${data.spreadsheetName}》`
          : 'Google 試算表';
        setTestFeedback({
          ok: true,
          text: isUrlUnsaved
            ? `連線成功！可寫入 ${sheetInfo}，請按「儲存並套用全部檔期」完成綁定`
            : `連線成功！目前已綁定寫入 ${sheetInfo}`,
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
      const count = data.updatedCount ?? campaigns.length;
      const msg = webhookUrl.trim()
        ? `已將此同步網址統一綁定至全部 ${count} 檔活動`
        : `已清除全部 ${count} 檔活動的試算表綁定`;
      setTestFeedback({ ok: true, text: msg });
      onNotify?.(msg);
    } catch {
      setTestFeedback({
        ok: false,
        text: '網路連線異常，請重試',
      });
    } finally {
      setApplyingAll(false);
    }
  };

  const handleRetryAllCampaignLogs = async () => {
    const targets = campaigns.filter((c) => c.sheetWebhookUrl.trim());
    if (targets.length === 0) {
      setTestFeedback({
        ok: false,
        text: '請先填寫並套用 Google 試算表同步網址',
      });
      return;
    }
    setRetryingAll(true);
    setTestFeedback(null);
    try {
      let totalAttempted = 0;
      let totalSynced = 0;
      let firstError: string | null = null;
      for (const camp of targets) {
        const res = await fetch('/api/admin/sheets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'retry_campaign',
            campaignId: camp.id,
          }),
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          totalAttempted += Number(data.attempted ?? 0);
          totalSynced += Number(data.syncedCount ?? 0);
        } else if (!firstError) {
          firstError = data.error || '部分檔期補傳失敗';
        }
      }
      if (firstError && totalAttempted === 0) {
        setTestFeedback({ ok: false, text: firstError });
      } else {
        const msg =
          totalAttempted === 0
            ? '目前所有檔期的紀錄皆已同步完成，無須補傳'
            : `補傳完成：共成功同步 ${totalSynced} / ${totalAttempted} 筆紀錄`;
        setTestFeedback({ ok: true, text: msg });
        onNotify?.(msg);
      }
    } catch {
      setTestFeedback({ ok: false, text: '補傳請求發送失敗，請檢查網路狀態' });
    } finally {
      setRetryingAll(false);
    }
  };

  const hasAnyBound = campaigns.some((c) => c.sheetWebhookUrl.trim());

  return (
    <section className="rounded-2xl border border-adm-line bg-adm-card p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FileSpreadsheet className="w-4 h-4 text-adm-ok shrink-0" />
          <h3 className="text-sm font-bold text-adm-fg whitespace-nowrap">
            Google 試算表同步
          </h3>
        </div>
        {isUrlUnsaved ? (
          <span className="inline-flex items-center rounded-full border border-adm-warn/40 bg-adm-warn/12 px-2 py-0.5 text-xs font-medium text-adm-warn whitespace-nowrap shrink-0">
            尚未儲存套用
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full border border-adm-ok/35 bg-adm-ok/12 px-2 py-0.5 text-xs font-medium text-adm-ok whitespace-nowrap shrink-0">
            即時生效
          </span>
        )}
      </div>

      <p className="text-xs text-adm-muted leading-relaxed">
        全店共用同一組 Apps Script 網址，每次抽完即刻寫入，並依各檔活動名稱自動建立分頁。
      </p>

      {hasMismatch && (
        <div className="flex items-center gap-2 rounded-lg border border-adm-warn/40 bg-adm-warn/12 px-3 py-2 text-xs font-medium text-adm-warn">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>各檔期網址不一致，儲存後將統一</span>
        </div>
      )}

      <div className="space-y-2">
        <label className="block text-xs font-semibold text-adm-fg2">
          共用同步網址
        </label>
        <input
          type="url"
          value={webhookUrl}
          onChange={(e) => setWebhookUrl(e.target.value)}
          placeholder="https://script.google.com/macros/s/AKfycb.../exec"
          className="h-10 w-full rounded-lg border border-adm-line-strong bg-adm-sunken px-3.5 text-sm text-adm-fg placeholder:text-adm-subtle focus:border-adm-red focus:outline-none font-mono"
        />
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            disabled={testing || !webhookUrl.trim()}
            onClick={handleTestWebhook}
            className="h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-adm-line-strong bg-adm-raised hover:bg-adm-hover disabled:opacity-40 px-3.5 text-xs font-semibold text-adm-fg transition cursor-pointer whitespace-nowrap shrink-0"
          >
            {testing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Send className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>測試連線</span>
          </button>

          <button
            type="button"
            disabled={applyingAll}
            onClick={handleApplyToAllCampaigns}
            className="h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-adm-red hover:bg-adm-red-hover disabled:opacity-50 px-3.5 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap shrink-0"
          >
            {applyingAll ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Layers className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>儲存並套用全部檔期</span>
          </button>

          {hasAnyBound && (
            <button
              type="button"
              disabled={retryingAll}
              onClick={handleRetryAllCampaignLogs}
              className="h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-adm-line-strong bg-adm-raised hover:bg-adm-hover disabled:opacity-50 px-3.5 text-xs font-semibold text-adm-fg transition cursor-pointer whitespace-nowrap shrink-0"
            >
              {retryingAll ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>補傳未同步紀錄</span>
            </button>
          )}
        </div>
      </div>

      {testFeedback && (
        <div
          className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
            testFeedback.ok
              ? 'border-adm-ok/40 bg-adm-ok/12 text-adm-ok'
              : 'border-adm-danger/40 bg-adm-danger/12 text-adm-danger'
          }`}
        >
          {testFeedback.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{testFeedback.text}</span>
        </div>
      )}

      {/* Collapsible Setup Guide */}
      <div className="border-t border-adm-line pt-3">
        <button
          type="button"
          onClick={() => setGuideOpen((v) => !v)}
          className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-adm-fg2 hover:text-adm-fg cursor-pointer py-1"
        >
          <span>首次綁定步驟</span>
          {guideOpen ? (
            <ChevronUp className="w-4 h-4 shrink-0 text-adm-muted" />
          ) : (
            <ChevronDown className="w-4 h-4 shrink-0 text-adm-muted" />
          )}
        </button>

        {guideOpen && (
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-adm-muted">
                只需設定 1 次，同一份試算表即可自動分頁接收所有滿額活動明細。
              </p>
              <button
                type="button"
                onClick={handleCopyScript}
                className="inline-flex items-center gap-1.5 rounded-lg border border-adm-line-strong bg-adm-raised hover:bg-adm-hover px-3 py-1.5 text-xs font-semibold text-adm-fg transition cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-adm-ok shrink-0" />
                    <span>已複製腳本</span>
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="w-3.5 h-3.5 shrink-0" />
                    <span>複製同步腳本</span>
                  </>
                )}
              </button>
            </div>

            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-adm-fg2">
              <li className="rounded-lg bg-adm-sunken border border-adm-line p-3">
                <strong className="text-adm-fg block mb-1">步驟 1：開啟 Apps Script</strong>
                在你的 Google 試算表上方選單點選「擴充功能」→「Apps Script」。
              </li>
              <li className="rounded-lg bg-adm-sunken border border-adm-line p-3">
                <strong className="text-adm-fg block mb-1">步驟 2：貼上同步腳本</strong>
                清空編輯器原有內容，貼上上方複製的腳本並按儲存。
              </li>
              <li className="rounded-lg bg-adm-sunken border border-adm-line p-3">
                <strong className="text-adm-fg block mb-1">步驟 3：部署網頁應用程式</strong>
                點選右上角「部署」→「新增部署作業」，誰可以存取選
                <strong className="text-adm-warn">「所有人」</strong>。
              </li>
              <li className="rounded-lg bg-adm-sunken border border-adm-line p-3">
                <strong className="text-adm-fg block mb-1">步驟 4：貼回網址並套用</strong>
                複製產生的 <code className="text-adm-fg font-mono">.../exec</code> 網址，貼至上方按「儲存並套用全部檔期」。
              </li>
            </ol>

            <pre className="max-h-52 overflow-auto rounded-lg bg-adm-sunken border border-adm-line p-3.5 text-[11px] text-adm-fg2 font-mono leading-relaxed">
              {GOOGLE_APPS_SCRIPT_CODE}
            </pre>
          </div>
        )}
      </div>
    </section>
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
  // Default to today's closing tally; manager can switch to all history or filter by campaign
  const [filterCampId, setFilterCampId] = useState<string>('ALL');
  const [dateRangeFilter, setDateRangeFilter] = useState<'all' | 'today'>('today');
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

  // Keep logs view independent from single-campaign selection (defaults to ALL + today)
  const _ignoredSelectedId = selectedCampaignId;
  void _ignoredSelectedId;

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
    <div className="p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-adm-fg">今日營運</h2>
        <span className="text-xs text-adm-muted whitespace-nowrap">
          {dateRangeFilter === 'today' ? '預設顯示今日發放與對帳紀錄' : '目前顯示全部歷史紀錄'}
        </span>
      </div>

      {/* Top Filter & Actions Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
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

          {/* Quick Time Segmented Toggle */}
          <div className="h-9 inline-flex items-center rounded-lg border border-adm-line-strong bg-adm-sunken p-0.5">
            <button
              type="button"
              onClick={() => {
                setDateRangeFilter('today');
                setSelectedIds(new Set());
                setShowClearConfirm(false);
              }}
              className={`h-full rounded-md px-2.5 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                dateRangeFilter === 'today'
                  ? 'bg-adm-red text-white'
                  : 'text-adm-muted hover:text-adm-fg'
              }`}
            >
              今日 ({todayLogsCount})
            </button>
            <button
              type="button"
              onClick={() => {
                setDateRangeFilter('all');
                setSelectedIds(new Set());
              }}
              className={`h-full rounded-md px-2.5 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                dateRangeFilter === 'all'
                  ? 'bg-adm-raised text-adm-fg border border-adm-line-strong'
                  : 'text-adm-muted hover:text-adm-fg'
              }`}
            >
              全部 ({logs.length})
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
            className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-adm-line-strong bg-adm-raised hover:bg-adm-hover px-3 text-xs font-semibold text-adm-fg transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`} />
            <span>重新整理</span>
          </button>

          <a
            href={csvHref}
            className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-adm-line-strong bg-adm-raised hover:bg-adm-hover px-3 text-xs font-semibold text-adm-fg transition whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>
              {dateRangeFilter === 'today' ? '匯出今日 CSV' : '匯出 CSV'}
            </span>
          </a>

          {logs.length > 0 &&
            filterCampId !== 'ALL' &&
            dateRangeFilter === 'all' && (
              <button
                type="button"
                onClick={() => {
                  setShowClearConfirm((v) => !v);
                  setBatchConfirmMode(null);
                }}
                className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-adm-danger/35 bg-adm-danger/12 hover:bg-adm-danger/20 px-3.5 text-xs font-semibold text-adm-danger transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>清空本檔全部紀錄</span>
              </button>
            )}
        </div>
      </div>

      {/* KPI Cards */}
      {!loading && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-adm-line bg-adm-card p-4">
            <div className="text-xs text-adm-muted">
              {dateRangeFilter === 'today' ? '今日抽獎人次' : '累計抽獎人次'}
            </div>
            <div className="text-2xl font-bold font-mono text-adm-fg mt-1">
              {dateFilteredLogs.length}
            </div>
          </div>
          <div className="rounded-2xl border border-adm-line bg-adm-card p-4">
            <div className="text-xs text-adm-muted">實發禮品／票券件數</div>
            <div className="text-2xl font-bold font-mono text-adm-ok mt-1">
              {redeemedItemsCount}
            </div>
          </div>
        </div>
      )}

      {/* Closing-Time Gift & Voucher Reconciliation Summary Card */}
      {!loading && dateFilteredLogs.length > 0 && (
        <div className="rounded-2xl border border-adm-line bg-adm-card p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-bold text-adm-fg whitespace-nowrap">
                {dateRangeFilter === 'today' ? '今日發放盤點摘要' : '累計發放盤點摘要'}
              </span>
              {retrySpinsCount > 0 && (
                <span className="text-adm-muted whitespace-nowrap">
                  免費重轉{' '}
                  <strong className="text-adm-warn font-mono">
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
                className="text-xs font-semibold text-adm-warn hover:underline cursor-pointer whitespace-nowrap"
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
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    activeChip
                      ? 'border-adm-red bg-adm-red/15 text-adm-fg'
                      : 'border-adm-line bg-adm-sunken text-adm-fg2 hover:border-adm-line-strong'
                  }`}
                >
                  <PrizeIcon iconKey={item.iconKey} size={17} />
                  <span>{item.label}</span>
                  <span className="rounded bg-adm-raised px-1.5 py-0.5 font-mono text-[11px] text-adm-warn">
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
        <div className="rounded-xl border border-adm-red/45 bg-adm-red/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap text-xs">
            <span className="font-bold text-adm-fg whitespace-nowrap">
              已勾選 {selectedLogs.length} 筆紀錄
            </span>
            {!allVisibleSelected && (
              <button
                type="button"
                onClick={handleToggleSelectAll}
                className="text-adm-warn hover:underline font-semibold cursor-pointer whitespace-nowrap"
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
              className="text-adm-muted hover:text-adm-fg cursor-pointer whitespace-nowrap"
            >
              取消選取
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {batchConfirmMode ? (
              <>
                <span className="text-xs text-adm-danger font-bold whitespace-nowrap mr-1">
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
                  className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-adm-red hover:bg-adm-red-hover px-3 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  {batchBusy && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
                  <span>確認執行</span>
                </button>
                <button
                  type="button"
                  disabled={batchBusy}
                  onClick={() => setBatchConfirmMode(null)}
                  className="h-8 inline-flex items-center rounded-lg border border-adm-line-strong bg-adm-card hover:bg-adm-hover px-3 text-xs text-adm-fg2 transition cursor-pointer whitespace-nowrap shrink-0"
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
                    className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-adm-line-strong bg-adm-card hover:bg-adm-hover px-3 text-xs font-semibold text-adm-fg transition cursor-pointer whitespace-nowrap shrink-0"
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
                    className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-adm-red hover:bg-adm-red-hover px-3 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>批量刪除並回補庫存</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={batchBusy}
                  onClick={() => setBatchConfirmMode('delete_only')}
                  className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-adm-danger/40 bg-adm-danger/15 hover:bg-adm-danger/25 px-3 text-xs font-semibold text-adm-danger transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{selectedFiniteCount > 0 ? '批量僅刪除' : '批量刪除所選'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {showClearConfirm &&
        logs.length > 0 &&
        filterCampId !== 'ALL' &&
        dateRangeFilter === 'all' && (
          <div className="rounded-xl border border-adm-danger/40 bg-adm-danger/12 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-adm-danger">
              <span>
                確定清空「
                <strong className="text-adm-fg">{selectedFilterName}</strong>
                」全部歷史共 {logs.length} 筆紀錄？（其他滿額轉盤不受影響）
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                disabled={clearingBusy}
                onClick={() => handleClearLogs(true)}
                className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-adm-red hover:bg-adm-red-hover px-3 text-xs font-bold text-white transition cursor-pointer whitespace-nowrap shrink-0"
              >
                {clearingBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>清空本檔並補滿庫存</span>
              </button>
              <button
                type="button"
                disabled={clearingBusy}
                onClick={() => handleClearLogs(false)}
                className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-adm-danger/40 bg-adm-danger/15 hover:bg-adm-danger/25 px-3 text-xs font-semibold text-adm-danger transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>僅清空本檔紀錄</span>
              </button>
              <button
                type="button"
                disabled={clearingBusy}
                onClick={() => setShowClearConfirm(false)}
                className="h-8 inline-flex items-center rounded-lg border border-adm-line-strong bg-adm-card hover:bg-adm-hover px-3 text-xs font-medium text-adm-fg2 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>取消</span>
              </button>
            </div>
          </div>
        )}

      {loading ? (
        <div className="py-14 flex items-center justify-center text-sm text-adm-muted gap-2 rounded-2xl border border-adm-line bg-adm-card">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>載入紀錄中...</span>
        </div>
      ) : visibleLogs.length === 0 ? (
        <div className="py-14 text-center space-y-3 rounded-2xl border border-adm-line bg-adm-card px-4">
          <p className="text-sm text-adm-muted">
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
              className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-adm-line-strong bg-adm-raised hover:bg-adm-hover px-3.5 text-xs font-semibold text-adm-warn transition cursor-pointer whitespace-nowrap"
            >
              <span>切換為全部時間（共 {logs.length} 筆歷史紀錄）</span>
            </button>
          ) : (
            filterCampId !== 'ALL' &&
            otherCampaignsCount > 0 && (
              <button
                type="button"
                onClick={() => setFilterCampId('ALL')}
                className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-adm-line-strong bg-adm-raised hover:bg-adm-hover px-3.5 text-xs font-semibold text-adm-warn transition cursor-pointer whitespace-nowrap"
              >
                <span>檢視跨檔期全部紀錄（其他轉盤共 {otherCampaignsCount} 筆）</span>
              </button>
            )
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-adm-line bg-adm-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[710px] text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-adm-line bg-adm-sunken text-adm-muted">
                  <th className="py-2.5 pl-4 pr-2 w-10">
                    <button
                      type="button"
                      aria-label="全選目前列表"
                      onClick={handleToggleSelectAll}
                      className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition cursor-pointer ${
                        allVisibleSelected || someVisibleSelected
                          ? 'border-adm-red bg-adm-red text-white'
                          : 'border-adm-line-strong bg-adm-card hover:border-adm-subtle'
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
                  <th className="py-2.5 pl-3 pr-4 font-bold text-right whitespace-nowrap">單筆操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-adm-line text-adm-fg2">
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
                        isChecked ? 'bg-adm-red/10' : 'hover:bg-adm-hover/60'
                      }`}
                    >
                      <td
                        className="py-3 pl-4 pr-2 w-10 cursor-pointer select-none"
                        onClick={(e) =>
                          handleToggleSelectRow(idx, log.id, e.shiftKey)
                        }
                      >
                        <span
                          role="checkbox"
                          aria-checked={isChecked}
                          className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition ${
                            isChecked
                              ? 'border-adm-red bg-adm-red text-white'
                              : 'border-adm-line-strong bg-adm-card hover:border-adm-subtle'
                          }`}
                        >
                          {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                      </td>
                      <td className="py-3 pr-3 font-mono text-adm-muted whitespace-nowrap">
                        {log.formattedTime}
                      </td>
                      <td className="py-3 px-3 font-bold text-adm-fg whitespace-nowrap">{log.displayTitle}</td>
                      <td className="py-3 px-3 text-adm-fg2 max-w-[160px] truncate">
                        {log.campaignName}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <span className="relative w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border border-adm-line-strong bg-adm-raised shadow-inner">
                            <PrizeIcon
                              iconKey={log.prizeIconKey}
                              size={22}
                            />
                            <span
                              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border ${
                                lightSwatch ? 'border-adm-subtle' : 'border-adm-card'
                              }`}
                              style={{ backgroundColor: log.prizeColor }}
                            />
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-adm-fg truncate max-w-[180px]">
                              {log.prizeLabel}
                            </div>
                            <div className="text-[11px] text-adm-muted truncate max-w-[220px]">
                              {log.prizeDescription}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono whitespace-nowrap">
                        {log.remainingAfterSpin === null ? (
                          <span className="text-adm-muted">無限量</span>
                        ) : (
                          <span className="text-adm-fg">{log.remainingAfterSpin}</span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {log.sheetSyncStatus === 'synced' ? (
                          <span className="inline-flex items-center rounded bg-adm-ok/15 border border-adm-ok/35 px-2 py-0.5 text-[11px] font-bold text-adm-ok whitespace-nowrap">
                            已同步
                          </span>
                        ) : log.sheetSyncStatus === 'failed' ? (
                          <div className="inline-flex items-center gap-2">
                            <span
                              title={log.sheetSyncError || ''}
                              className="inline-flex items-center rounded bg-adm-danger/15 border border-adm-danger/35 px-2 py-0.5 text-[11px] font-bold text-adm-danger whitespace-nowrap"
                            >
                              同步失敗
                            </span>
                            <button
                              type="button"
                              disabled={retryingId === log.id}
                              onClick={() => handleRetryOne(log.id)}
                              className="text-[11px] font-bold text-adm-fg underline hover:text-adm-red cursor-pointer whitespace-nowrap"
                            >
                              {retryingId === log.id ? '補傳中...' : '重試'}
                            </button>
                          </div>
                        ) : log.sheetSyncStatus === 'pending' ? (
                          <span className="inline-flex items-center rounded bg-adm-warn/15 border border-adm-warn/35 px-2 py-0.5 text-[11px] font-bold text-adm-warn whitespace-nowrap">
                            同步中
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded bg-adm-raised border border-adm-line px-2 py-0.5 text-[11px] text-adm-muted whitespace-nowrap">
                            未綁定
                          </span>
                        )}
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                        {isConfirmingThis ? (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {hasFiniteStock && (
                              <button
                                type="button"
                                disabled={isVoiding}
                                onClick={() => handleVoidLog(log, true)}
                                className="h-7 inline-flex items-center gap-1 rounded-md bg-adm-red hover:bg-adm-red-hover px-2 text-[11px] font-bold text-white transition cursor-pointer whitespace-nowrap shrink-0"
                              >
                                {isVoiding && <Loader2 className="w-3 h-3 animate-spin shrink-0" />}
                                <span>刪除並回補+1</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isVoiding}
                              onClick={() => handleVoidLog(log, false)}
                              className="h-7 inline-flex items-center gap-1 rounded-md border border-adm-danger/40 bg-adm-danger/15 hover:bg-adm-danger/25 px-2 text-[11px] font-bold text-adm-danger transition cursor-pointer whitespace-nowrap shrink-0"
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
                              className="h-7 inline-flex items-center rounded-md border border-adm-line-strong bg-adm-card hover:bg-adm-hover px-2 text-[11px] text-adm-fg2 transition cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <span>取消</span>
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isVoiding}
                            onClick={() => setConfirmRowId(log.id)}
                            className="h-7 inline-flex items-center gap-1 rounded-md border border-adm-danger/35 bg-adm-danger/10 hover:bg-adm-danger/20 px-2.5 text-[11px] font-semibold text-adm-danger transition cursor-pointer whitespace-nowrap shrink-0"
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
        </div>
      )}
    </div>
  );
}
