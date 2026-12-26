import { metric, waitUntil } from '@vercel/functions';
import { NextResponse } from 'next/server';
import { isKioskDeviceAuthorized } from '@/lib/auth';
import {
  executeSpin,
  getRequireDeviceAuth,
  updateSpinSheetStatus,
} from '@/lib/db';
import { pushSpinToGoogleSheet } from '@/lib/sheets-sync';
import { formatTaipeiDateTime, formatTaipeiTimeShort } from '@/lib/time';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const startedAt = performance.now();
  try {
    const requireAuth = await getRequireDeviceAuth();
    if (requireAuth) {
      const headerToken = request.headers.get('x-kiosk-token');
      const authorized = await isKioskDeviceAuthorized(headerToken);
      if (!authorized) {
        metric('spin.completed', 1, { outcome: 'device_unauthorized' });
        return NextResponse.json(
          {
            error: '此為門市現場限定活動，請於店內授權櫃檯平板參與抽獎',
            code: 'DEVICE_UNAUTHORIZED',
          },
          { status: 403 }
        );
      }
    }

    const body = (await request.json()) as { campaignId?: string };
    const campaignId = body.campaignId?.trim();
    if (!campaignId) {
      return NextResponse.json({ error: '缺少活動編號' }, { status: 400 });
    }

    const { prize, prizeIndex, log, webhookUrl } = await executeSpin(campaignId);
    metric('spin.completed', 1, {
      outcome: 'success',
      tier: prize.isJackpot ? 'jackpot' : 'standard',
    });

    if (webhookUrl) {
      const syncPromise = (async () => {
        try {
          const result = await pushSpinToGoogleSheet(webhookUrl, log);
          await updateSpinSheetStatus(
            log.id,
            result.ok ? 'synced' : 'failed',
            result.ok ? null : result.error || '寫入失敗'
          );
        } catch (err) {
          await updateSpinSheetStatus(
            log.id,
            'failed',
            err instanceof Error ? err.message : '背景同步異常'
          );
        }
      })();
      waitUntil(syncPromise);
    }

    return NextResponse.json({
      ok: true,
      prizeIndex,
      prize: {
        id: prize.id,
        label: prize.label,
        description: prize.description,
        iconKey: prize.iconKey,
        color: prize.color,
        textColor: prize.textColor,
        isJackpot: Boolean(prize.isJackpot),
      },
      record: {
        id: log.id,
        displayTitle: log.displayTitle,
        spinTimeFormatted: formatTaipeiDateTime(log.createdAt),
        timeAgoLabel: formatTaipeiTimeShort(log.createdAt),
        showInTicker: log.showInTicker,
        createdAt: log.createdAt,
      },
    });
  } catch (err) {
    metric('spin.completed', 1, { outcome: 'error' });
    const message = err instanceof Error ? err.message : '抽獎處理失敗';
    return NextResponse.json({ error: message }, { status: 400 });
  } finally {
    metric('spin.duration_ms', performance.now() - startedAt);
  }
}
