import { metric, waitUntil } from '@vercel/functions';
import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import {
  clearCampaignSpinLogs,
  listAdminSpinLogs,
  voidMultipleSpinLogs,
  voidSpinLog,
} from '@/lib/db';
import { pushVoidToGoogleSheet } from '@/lib/sheets-sync';
import { formatTaipeiDateTime, getTaipeiDateKey } from '@/lib/time';

export const dynamic = 'force-dynamic';

function escapeCsvField(val: string): string {
  if (val.includes('"') || val.includes(',') || val.includes('\n')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '未授權存取' }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(request.url);
    const campaignId = searchParams.get('campaignId') || undefined;
    const dateRange = searchParams.get('dateRange') || 'all';
    const prizeFilter = searchParams.get('prizeLabel') || '';
    const format = searchParams.get('format');
    const limit = Math.min(1000, Math.max(10, Number(searchParams.get('limit') || 300)));
    const todayTaipeiDate = getTaipeiDateKey();

    const rawLogs = await listAdminSpinLogs(campaignId, limit);
    const logs = rawLogs.filter((l) => {
      if (dateRange === 'today' && getTaipeiDateKey(l.createdAt) !== todayTaipeiDate) {
        return false;
      }
      if (prizeFilter && l.prizeLabel !== prizeFilter) {
        return false;
      }
      return true;
    });

    if (format === 'csv') {
      const headers = [
        '抽獎時間',
        '當日編號',
        '活動名稱',
        '獎項簡稱',
        '獎項完整內容',
        '抽後剩餘庫存',
        '試算表同步狀態',
        '紀錄ID',
      ];
      const rows = logs.map((l) =>
        [
          formatTaipeiDateTime(l.createdAt),
          l.displayTitle,
          l.campaignName,
          l.prizeLabel,
          l.prizeDescription,
          l.remainingAfterSpin === null ? '無限量' : String(l.remainingAfterSpin),
          l.sheetSyncStatus === 'synced'
            ? '已同步'
            : l.sheetSyncStatus === 'failed'
              ? `失敗(${l.sheetSyncError || ''})`
              : l.sheetSyncStatus === 'pending'
                ? '同步中'
                : '未綁定',
          l.id,
        ]
          .map(escapeCsvField)
          .join(',')
      );
      const csv = `\uFEFF${headers.join(',')}\n${rows.join('\n')}`;
      const suffix = dateRange === 'today' ? `-${todayTaipeiDate}` : '';
      return new Response(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="ridersity-spin-logs${suffix}.csv"`,
        },
      });
    }

    const otherCampaignsCount =
      campaignId && rawLogs.length === 0
        ? (await listAdminSpinLogs(undefined, 200)).length
        : 0;

    return NextResponse.json({
      todayTaipeiDate,
      logs: rawLogs.map((l) => ({
        ...l,
        formattedTime: formatTaipeiDateTime(l.createdAt),
        taipeiDateKey: getTaipeiDateKey(l.createdAt),
      })),
      otherCampaignsCount,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '讀取中獎紀錄失敗' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '未授權存取' }, { status: 401 });
  }
  const startedAt = performance.now();
  try {
    const { searchParams } = new URL(request.url);
    const logId = searchParams.get('logId');
    const clearCampaignId = searchParams.get('clearCampaignId');

    if (logId) {
      const restoreStock = searchParams.get('restoreStock') !== 'false';
      const result = await voidSpinLog(logId, restoreStock);
      if (result.webhookUrl && result.campaignName) {
        waitUntil(
          pushVoidToGoogleSheet(result.webhookUrl, result.campaignName, [logId])
        );
      }
      metric('spin.voided', 1, { action: 'single_void', outcome: 'success' });
      return NextResponse.json({ ok: true, stockRestored: result.stockRestored });
    }

    if (clearCampaignId) {
      const refillStock = searchParams.get('refillStock') === 'true';
      const result = await clearCampaignSpinLogs(clearCampaignId, refillStock);
      if (result.sheetTargets.length > 0) {
        waitUntil(
          Promise.all(
            result.sheetTargets.map((t) =>
              pushVoidToGoogleSheet(t.webhookUrl, t.campaignName, t.spinIds)
            )
          )
        );
      }
      metric('spin.voided', 1, { action: 'bulk_clear', outcome: 'success' });
      return NextResponse.json({ ok: true, deletedCount: result.deletedCount });
    }

    const body = (await request.json().catch(() => null)) as {
      logIds?: string[];
      restoreStock?: boolean;
    } | null;

    if (body && Array.isArray(body.logIds) && body.logIds.length > 0) {
      const restoreStock = body.restoreStock !== false;
      const result = await voidMultipleSpinLogs(body.logIds, restoreStock);
      if (result.sheetTargets.length > 0) {
        waitUntil(
          Promise.all(
            result.sheetTargets.map((t) =>
              pushVoidToGoogleSheet(t.webhookUrl, t.campaignName, t.spinIds)
            )
          )
        );
      }
      metric('spin.voided', result.deletedCount || 1, {
        action: 'batch_void',
        outcome: 'success',
      });
      return NextResponse.json({
        ok: true,
        deletedCount: result.deletedCount,
        restoredUnits: result.restoredUnits,
      });
    }

    return NextResponse.json({ error: '缺少欲作廢的紀錄或活動編號' }, { status: 400 });
  } catch (err) {
    metric('spin.voided', 1, { action: 'unknown', outcome: 'error' });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '刪除紀錄失敗' },
      { status: 400 }
    );
  } finally {
    metric('spin.void_duration_ms', performance.now() - startedAt);
  }
}
