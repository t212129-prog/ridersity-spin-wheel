import React from 'react';
import { cookies } from 'next/headers';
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
import { getAppBuildVersion } from '@/lib/version';

export const dynamic = 'force-dynamic';

interface AdminPageProps {
  searchParams: Promise<{ campaignId?: string | string[] }>;
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const [resolvedSearchParams, authenticated, deviceAuthorized, cookieStore] =
    await Promise.all([
      searchParams,
      isAdminAuthenticated(),
      isKioskDeviceAuthorized(),
      cookies(),
    ]);
  const initialSkin: 'dark' | 'light' =
    cookieStore.get('rs_admin_skin')?.value === 'light' ? 'light' : 'dark';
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
      initialSkin={initialSkin}
      initialAppVersion={getAppBuildVersion()}
    />
  );
}
