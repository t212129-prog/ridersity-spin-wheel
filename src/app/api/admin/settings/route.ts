import { NextResponse } from 'next/server';
import {
  KIOSK_DEVICE_COOKIE_NAME,
  createKioskDeviceToken,
  isAdminAuthenticated,
  isKioskDeviceAuthorized,
} from '@/lib/auth';
import { getRequireDeviceAuth, setRequireDeviceAuth } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '未授權存取' }, { status: 401 });
  }
  const [requireDeviceAuth, deviceAuthorized] = await Promise.all([
    getRequireDeviceAuth(),
    isKioskDeviceAuthorized(request.headers.get('x-kiosk-token')),
  ]);
  return NextResponse.json({ requireDeviceAuth, deviceAuthorized });
}

export async function PUT(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '未授權存取' }, { status: 401 });
  }
  try {
    const body = (await request.json()) as {
      requireDeviceAuth?: boolean;
      authorizeCurrentDevice?: boolean;
      revokeCurrentDevice?: boolean;
    };

    if (typeof body.requireDeviceAuth === 'boolean') {
      await setRequireDeviceAuth(body.requireDeviceAuth);
    }

    const requireDeviceAuth = await getRequireDeviceAuth();

    if (body.authorizeCurrentDevice) {
      const deviceToken = createKioskDeviceToken();
      const res = NextResponse.json({
        ok: true,
        requireDeviceAuth,
        deviceAuthorized: true,
        deviceToken,
      });
      res.cookies.set(KIOSK_DEVICE_COOKIE_NAME, deviceToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
      });
      return res;
    }

    if (body.revokeCurrentDevice) {
      const res = NextResponse.json({
        ok: true,
        requireDeviceAuth,
        deviceAuthorized: false,
      });
      res.cookies.set(KIOSK_DEVICE_COOKIE_NAME, '', {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 0,
      });
      return res;
    }

    const deviceAuthorized = await isKioskDeviceAuthorized(
      request.headers.get('x-kiosk-token')
    );
    return NextResponse.json({ ok: true, requireDeviceAuth, deviceAuthorized });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '儲存系統設定失敗' },
      { status: 400 }
    );
  }
}
