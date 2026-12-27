import React from 'react';
import { AdminDashboardClient } from '@/components/AdminDashboardClient';
import { isAdminAuthenticated, isKioskDeviceAuthorized } from '@/lib/auth';
import {
  getAutoReturnToLobby,
  getLobbyThemeSetting,
  getRequireDeviceAuth,
  getStorageMode,
  listAllCampaigns,
} from '@/lib/db';
import type { LobbyThemeSetting } from '@/lib/types';

export const dynamic = 'force-dynamic';

interface AdminPageProps {
  searchParams: Promise<{ campaignId?: string | string[] }>;
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const [resolvedSearchParams, authenticated, deviceAuthorized] =
    await Promise.all([
      searchParams,
      isAdminAuthenticated(),
      isKioskDeviceAuthorized(),
    ]);
  const rawCampParam = resolvedSearchParams?.campaignId;
  const requestedCampaignId = Array.isArray(rawCampParam)
    ? rawCampParam[0]
    : rawCampParam;

  const storageMode = getStorageMode();
  const [campaigns, requireDeviceAuth, autoReturnToLobby, lobbyThemeSetting] =
    authenticated && storageMode !== 'unconfigured-vercel'
      ? await Promise.all([
          listAllCampaigns(),
          getRequireDeviceAuth(),
          getAutoReturnToLobby(),
          getLobbyThemeSetting(),
        ])
      : [[], true, true, 'auto' as LobbyThemeSetting];

  return (
    <AdminDashboardClient
      initialAuthenticated={authenticated}
      initialCampaigns={campaigns}
      storageMode={storageMode}
      initialRequireDeviceAuth={requireDeviceAuth}
      initialAutoReturnToLobby={autoReturnToLobby}
      initialDeviceAuthorized={deviceAuthorized}
      initialLobbyThemeSetting={lobbyThemeSetting}
      initialSelectedCampaignId={requestedCampaignId}
    />
  );
}
