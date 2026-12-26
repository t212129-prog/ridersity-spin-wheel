import { NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  KIOSK_DEVICE_COOKIE_NAME,
  createAdminSessionToken,
  createKioskDeviceToken,
  isAdminAuthenticated,
  verifyAdminPassword,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { password?: string };
    const password = String(body.password ?? '');

    if (!(await verifyAdminPassword(password))) {
      return NextResponse.json({ error: '管理員密碼錯誤' }, { status: 401 });
    }

    const [adminToken, deviceToken] = await Promise.all([
      createAdminSessionToken(),
      createKioskDeviceToken(),
    ]);
    const res = NextResponse.json({ ok: true, deviceToken });

    res.cookies.set(ADMIN_COOKIE_NAME, adminToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    // Automatically authorize this browser/tablet as an approved Kiosk device for 365 days
    res.cookies.set(KIOSK_DEVICE_COOKIE_NAME, deviceToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    });

    return res;
  } catch {
    return NextResponse.json({ error: '登入請求格式錯誤' }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return res;
}
