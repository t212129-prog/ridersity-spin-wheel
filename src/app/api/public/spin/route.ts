import { metric, waitUntil } from '@vercel/functions';
import { NextResponse } from 'next/server';
import { isAdminAuthenticated, isKioskDeviceAuthorized } from '@/lib/auth';
import {
  executeSpin,
  getRequireDeviceAuth,
  simulatePreviewSpin,
  updateSpinSheetStatus,
} from '@/lib/db';
import { pushSpinToGoogleSheet } from '@/lib/sheets-sync';
import { formatTaipeiDateTime, formatTaipeiTimeShort } from '@/lib/time';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const startedAt = performance.now();
  try {
    const body = (await request.json()) as {
      campaignId?: string;
      simulate?: boolean;
    };
    const campaignId = body.campaignId?.trim();
    if (!campaignId) {
      return NextResponse.json({ error: '缺少活動編號' }, { status: 400 });
    }

    const headerToken = request.headers.get('x-kiosk-token');

    // Pure Simulated Preview Spin (Zero stock deduction, zero DB logs, zero Google Sheets writes)
    if (body.simulate === true) {
      const requireAuth = await getRequireDeviceAuth();
      if (requireAuth) {
        const [isAdmin, isDevice] = await Promise.all([
          isAdminAuthenticated(),
          isKioskDeviceAuthorized(headerToken),
        ]);
        if (!isAdmin && !isDevice) {
          metric('spin.simulated', 1, { outcome: 'unauthorized' });
          return NextResponse.json(
            {
              error: '預覽試轉僅限已登入後台或已授權之門市裝置使用',
              code: 'DEVICE_UNAUTHORIZED',
            },
            { status: 403 }
          );
        }
      }

      const { prize, prizeIndex, simulatedAt } =
        await simulatePreviewSpin(campaignId);
      metric('spin.simulated', 1, {
        outcome: 'success',
        tier: prize.isJackpot ? 'jackpot' : 'standard',
      });

      return NextResponse.json({
        ok: true,
        simulated: true,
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
          id: `sim_${Date.now()}`,
          displayTitle: '預覽試轉（不扣庫存）',
          spinTimeFormatted: formatTaipeiDateTime(simulatedAt),
          timeAgoLabel: formatTaipeiTimeShort(simulatedAt),
          showInTicker: false,
          createdAt: simulatedAt,
        },
      });
    }

    const requireAuth = await getRequireDeviceAuth();
    if (requireAuth) {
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

    const { prize, prizeIndex, isRetrySpin, spinAt, log, webhookUrl } =
      await executeSpin(campaignId);

    if (isRetrySpin || !log) {
      metric('spin.completed', 1, {
        outcome: 'success',
        tier: 'retry',
      });
      return NextResponse.json({
        ok: true,
        isRetry: true,
        prizeIndex,
        prize: {
          id: prize.id,
          label: prize.label,
          description: prize.description,
          iconKey: prize.iconKey,
          color: prize.color,
          textColor: prize.textColor,
          isJackpot: false,
        },
        record: {
          id: `retry_${Date.now()}`,
          displayTitle: '好運加碼 · 免費再轉',
          spinTimeFormatted: formatTaipeiDateTime(spinAt),
          timeAgoLabel: formatTaipeiTimeShort(spinAt),
          showInTicker: false,
          createdAt: spinAt,
        },
      });
    }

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
