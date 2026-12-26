import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import {
  getCampaignById,
  getSpinLogById,
  listAdminSpinLogs,
  setAllCampaignsWebhookUrl,
  updateSpinSheetStatus,
} from '@/lib/db';
import {
  pushSpinToGoogleSheet,
  testGoogleSheetWebhook,
} from '@/lib/sheets-sync';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '未授權存取' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      action?:
        | 'test'
        | 'retry_one'
        | 'retry_batch'
        | 'retry_campaign'
        | 'apply_all_campaigns';
      webhookUrl?: string;
      campaignName?: string;
      logId?: string;
      logIds?: string[];
      campaignId?: string;
    };

    if (body.action === 'apply_all_campaigns') {
      const updatedCount = await setAllCampaignsWebhookUrl(body.webhookUrl ?? '');
      return NextResponse.json({ ok: true, updatedCount });
    }

    if (body.action === 'test') {
      const result = await testGoogleSheetWebhook(
        body.webhookUrl ?? '',
        body.campaignName ?? 'RiderSity 騎域門市幸運轉盤'
      );
      return NextResponse.json(result, { status: result.ok ? 200 : 400 });
    }

    if (body.action === 'retry_one' && body.logId) {
      const item = await getSpinLogById(body.logId);
      if (!item) {
        return NextResponse.json({ error: '找不到該筆抽獎紀錄' }, { status: 404 });
      }
      if (!item.webhookUrl) {
        return NextResponse.json(
          { error: '該活動尚未設定 Google 試算表同步網址，請先儲存網址後再試' },
          { status: 400 }
        );
      }
      const res = await pushSpinToGoogleSheet(item.webhookUrl, item.log);
      await updateSpinSheetStatus(
        item.log.id,
        res.ok ? 'synced' : 'failed',
        res.ok ? null : res.error || '補傳失敗'
      );
      if (!res.ok) {
        return NextResponse.json({ error: res.error || '補傳失敗' }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'retry_batch' && Array.isArray(body.logIds)) {
      const uniqueIds = Array.from(new Set(body.logIds.filter(Boolean))).slice(0, 200);
      let attempted = 0;
      let syncedCount = 0;
      for (const id of uniqueIds) {
        const item = await getSpinLogById(id);
        if (!item || !item.webhookUrl) continue;
        attempted++;
        const res = await pushSpinToGoogleSheet(item.webhookUrl, item.log);
        await updateSpinSheetStatus(
          item.log.id,
          res.ok ? 'synced' : 'failed',
          res.ok ? null : res.error || '補傳失敗'
        );
        if (res.ok) syncedCount++;
      }
      return NextResponse.json({ ok: true, attempted, syncedCount });
    }

    if (body.action === 'retry_campaign' && body.campaignId) {
      const camp = await getCampaignById(body.campaignId);
      if (!camp || !camp.sheetWebhookUrl.trim()) {
        return NextResponse.json(
          { error: '請先於活動設定中填寫並儲存 Google 試算表同步網址' },
          { status: 400 }
        );
      }
      const logs = await listAdminSpinLogs(camp.id, 100);
      const targets = logs.filter((l) => l.sheetSyncStatus !== 'synced');
      let syncedCount = 0;
      for (const log of targets) {
        const res = await pushSpinToGoogleSheet(camp.sheetWebhookUrl, log);
        await updateSpinSheetStatus(
          log.id,
          res.ok ? 'synced' : 'failed',
          res.ok ? null : res.error || '補傳失敗'
        );
        if (res.ok) syncedCount++;
      }
      return NextResponse.json({
        ok: true,
        attempted: targets.length,
        syncedCount,
      });
    }

    return NextResponse.json({ error: '不支援的同步操作' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '試算表同步請求失敗' },
      { status: 500 }
    );
  }
}
