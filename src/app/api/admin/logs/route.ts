import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { listAdminSpinLogs } from '@/lib/db';
import { formatTaipeiDateTime } from '@/lib/time';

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
    const format = searchParams.get('format');
    const limit = Math.min(1000, Math.max(10, Number(searchParams.get('limit') || 200)));

    const logs = await listAdminSpinLogs(campaignId, limit);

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
      return new Response(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="ridersity-spin-logs.csv"`,
        },
      });
    }

    return NextResponse.json({
      logs: logs.map((l) => ({
        ...l,
        formattedTime: formatTaipeiDateTime(l.createdAt),
      })),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '讀取中獎紀錄失敗' },
      { status: 500 }
    );
  }
}
