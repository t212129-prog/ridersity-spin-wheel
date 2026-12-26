import React from 'react';
import { AdminDashboardClient } from '@/components/AdminDashboardClient';
import { isAdminAuthenticated } from '@/lib/auth';
import { getStorageMode, listAllCampaigns } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();
  const storageMode = getStorageMode();
  const campaigns =
    authenticated && storageMode !== 'unconfigured-vercel'
      ? await listAllCampaigns()
      : [];

  return (
    <AdminDashboardClient
      initialAuthenticated={authenticated}
      initialCampaigns={campaigns}
      storageMode={storageMode}
    />
  );
}
