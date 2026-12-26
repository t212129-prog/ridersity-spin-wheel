import { metric } from '@vercel/functions';
import { NextResponse } from 'next/server';
import {
  KIOSK_DEVICE_COOKIE_NAME,
  createKioskDeviceToken,
  verifyAdminPassword,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { password?: string };
    const password = String(body.password ?? '');

    if (!(await verifyAdminPassword(password))) {
      metric('kiosk.device_auth', 1, { outcome: 'invalid_password' });
      return NextResponse.json({ error: '授權密碼錯誤' }, { status: 401 });
    }

    const deviceToken = await createKioskDeviceToken();
    metric('kiosk.device_auth', 1, { outcome: 'success' });
    const res = NextResponse.json({ ok: true, deviceToken });

    res.cookies.set(KIOSK_DEVICE_COOKIE_NAME, deviceToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    });

    return res;
  } catch {
    return NextResponse.json({ error: '授權請求格式錯誤' }, { status: 400 });
  }
}
