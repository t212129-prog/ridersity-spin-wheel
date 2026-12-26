import React from 'react';
import { AdminDashboardClient } from '@/components/AdminDashboardClient';
import { isAdminAuthenticated, isKioskDeviceAuthorized } from '@/lib/auth';
import {
  getLobbyThemeSetting,
  getRequireDeviceAuth,
  getStorageMode,
  listAllCampaigns,
} from '@/lib/db';
import type { LobbyThemeSetting } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const [authenticated, deviceAuthorized] = await Promise.all([
    isAdminAuthenticated(),
    isKioskDeviceAuthorized(),
  ]);
  const storageMode = getStorageMode();
  const [campaigns, requireDeviceAuth, lobbyThemeSetting] =
    authenticated && storageMode !== 'unconfigured-vercel'
      ? await Promise.all([
          listAllCampaigns(),
          getRequireDeviceAuth(),
          getLobbyThemeSetting(),
        ])
      : [[], true, 'auto' as LobbyThemeSetting];

  return (
    <AdminDashboardClient
      initialAuthenticated={authenticated}
      initialCampaigns={campaigns}
      storageMode={storageMode}
      initialRequireDeviceAuth={requireDeviceAuth}
      initialDeviceAuthorized={deviceAuthorized}
      initialLobbyThemeSetting={lobbyThemeSetting}
    />
  );
}
