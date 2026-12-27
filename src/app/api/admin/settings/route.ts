import { metric } from '@vercel/functions';
import { NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  KIOSK_DEVICE_COOKIE_NAME,
  createAdminSessionToken,
  createKioskDeviceToken,
  hashAdminPassword,
  isAdminAuthenticated,
  isKioskDeviceAuthorized,
  verifyAdminPassword,
} from '@/lib/auth';
import {
  getAutoReturnToLobby,
  getLobbyThemeSetting,
  getRequireDeviceAuth,
  isValidLobbyThemeSetting,
  setAllCampaignsThemeId,
  setAutoReturnToLobby,
  setLobbyThemeSetting,
  setRequireDeviceAuth,
  setStoredAdminPasswordHash,
} from '@/lib/db';
import { isValidThemeId } from '@/lib/themes';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '未授權存取' }, { status: 401 });
  }
  const [requireDeviceAuth, autoReturnToLobby, deviceAuthorized, lobbyThemeSetting] =
    await Promise.all([
      getRequireDeviceAuth(),
      getAutoReturnToLobby(),
      isKioskDeviceAuthorized(request.headers.get('x-kiosk-token')),
      getLobbyThemeSetting(),
    ]);
  return NextResponse.json({
    requireDeviceAuth,
    autoReturnToLobby,
    deviceAuthorized,
    lobbyThemeSetting,
  });
}

export async function PUT(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '未授權存取' }, { status: 401 });
  }
  try {
    const body = (await request.json()) as {
      requireDeviceAuth?: boolean;
      autoReturnToLobby?: boolean;
      authorizeCurrentDevice?: boolean;
      revokeCurrentDevice?: boolean;
      currentPassword?: string;
      newPassword?: string;
      applyThemeToAll?: string;
      syncSliceColors?: boolean;
      lobbyThemeSetting?: string;
    };

    if (typeof body.autoReturnToLobby === 'boolean') {
      await setAutoReturnToLobby(body.autoReturnToLobby);
      metric('admin.settings_updated', 1, {
        setting: 'auto_return_lobby',
        outcome: 'success',
      });
      return NextResponse.json({
        ok: true,
        autoReturnToLobby: body.autoReturnToLobby,
      });
    }

    // Handle Explicit Entrance Lobby Theme Setting ('auto' or manual ThemeId)
    if (typeof body.lobbyThemeSetting === 'string') {
      if (!isValidLobbyThemeSetting(body.lobbyThemeSetting)) {
        return NextResponse.json({ error: '無效的大廳主題設定' }, { status: 400 });
      }
      const saved = await setLobbyThemeSetting(body.lobbyThemeSetting);
      metric('admin.lobby_theme_updated', 1, {
        mode: saved === 'auto' ? 'auto' : 'manual',
        outcome: 'success',
      });
      return NextResponse.json({
        ok: true,
        lobbyThemeSetting: saved,
      });
    }

    // Handle 1-Click Whole-Store Theme Sync across all campaigns & Entrance Lobby
    if (typeof body.applyThemeToAll === 'string') {
      if (!isValidThemeId(body.applyThemeToAll)) {
        return NextResponse.json({ error: '無效的主題編號' }, { status: 400 });
      }
      const [updatedCount, lobbyThemeSetting] = await Promise.all([
        setAllCampaignsThemeId(
          body.applyThemeToAll,
          body.syncSliceColors !== false
        ),
        getLobbyThemeSetting(),
      ]);
      metric('admin.theme_applied_all', 1, {
        theme: body.applyThemeToAll,
        outcome: 'success',
      });
      return NextResponse.json({
        ok: true,
        themeId: body.applyThemeToAll,
        updatedCount,
        lobbyThemeSetting,
      });
    }

    // Handle Admin Password Change
    if (typeof body.newPassword === 'string') {
      const currentPwd = String(body.currentPassword ?? '');
      const nextPwd = body.newPassword.trim();

      if (!(await verifyAdminPassword(currentPwd))) {
        metric('admin.password_changed', 1, { outcome: 'invalid_current' });
        return NextResponse.json(
          { error: '目前密碼輸入錯誤，請重新確認' },
          { status: 401 }
        );
      }

      if (nextPwd.length < 4) {
        return NextResponse.json(
          { error: '新管理密碼長度至少需 4 個字元' },
          { status: 400 }
        );
      }

      const newHash = hashAdminPassword(nextPwd);
      await setStoredAdminPasswordHash(newHash);

      const [adminToken, deviceToken, requireDeviceAuth] = await Promise.all([
        createAdminSessionToken(newHash),
        createKioskDeviceToken(newHash),
        getRequireDeviceAuth(),
      ]);

      metric('admin.password_changed', 1, { outcome: 'success' });

      const res = NextResponse.json({
        ok: true,
        passwordUpdated: true,
        requireDeviceAuth,
        deviceAuthorized: true,
        deviceToken,
      });

      res.cookies.set(ADMIN_COOKIE_NAME, adminToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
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

    if (typeof body.requireDeviceAuth === 'boolean') {
      await setRequireDeviceAuth(body.requireDeviceAuth);
      metric('admin.settings_updated', 1, {
        setting: 'require_device_auth',
        outcome: 'success',
      });
    }

    const requireDeviceAuth = await getRequireDeviceAuth();

    if (body.authorizeCurrentDevice) {
      const deviceToken = await createKioskDeviceToken();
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
