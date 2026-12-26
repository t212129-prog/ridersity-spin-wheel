import React from 'react';
import { AdminDashboardClient } from '@/components/AdminDashboardClient';
import { isAdminAuthenticated, isKioskDeviceAuthorized } from '@/lib/auth';
import { getRequireDeviceAuth, getStorageMode, listAllCampaigns } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const [authenticated, deviceAuthorized] = await Promise.all([
    isAdminAuthenticated(),
    isKioskDeviceAuthorized(),
  ]);
  const storageMode = getStorageMode();
  const [campaigns, requireDeviceAuth] =
    authenticated && storageMode !== 'unconfigured-vercel'
      ? await Promise.all([listAllCampaigns(), getRequireDeviceAuth()])
      : [[], true];

  return (
    <AdminDashboardClient
      initialAuthenticated={authenticated}
      initialCampaigns={campaigns}
      storageMode={storageMode}
      initialRequireDeviceAuth={requireDeviceAuth}
      initialDeviceAuthorized={deviceAuthorized}
    />
  );
}
