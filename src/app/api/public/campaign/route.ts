import { NextResponse } from 'next/server';
import { getPublicKioskPayload } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug') || undefined;
    const headerToken = request.headers.get('x-kiosk-token');
    const payload = await getPublicKioskPayload(slug, headerToken);
    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': 'no-store, no-cache, max-age=0, must-revalidate',
        Pragma: 'no-cache',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '載入活動資料失敗' },
      { status: 500 }
    );
  }
}
