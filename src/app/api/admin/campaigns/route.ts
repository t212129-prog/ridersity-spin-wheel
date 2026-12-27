import { NextResponse } from 'next/server';
import { metric } from '@vercel/functions';
import { isAdminAuthenticated } from '@/lib/auth';
import {
  createCampaign,
  duplicateCampaign,
  getAutoReturnToLobby,
  getLobbyThemeSetting,
  getRequireDeviceAuth,
  getStorageMode,
  listAllCampaigns,
} from '@/lib/db';
import type { CampaignUpsertInput } from '@/lib/types';
import { getAppBuildVersion } from '@/lib/version';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '未授權存取' }, { status: 401 });
  }
  try {
    const storageMode = getStorageMode();
    const [campaigns, requireDeviceAuth, autoReturnToLobby, lobbyThemeSetting] =
      await Promise.all([
        listAllCampaigns(),
        getRequireDeviceAuth(),
        getAutoReturnToLobby(),
        getLobbyThemeSetting(),
      ]);
    return NextResponse.json({
      campaigns,
      storageMode,
      requireDeviceAuth,
      autoReturnToLobby,
      lobbyThemeSetting,
      appVersion: getAppBuildVersion(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '讀取活動失敗' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '未授權存取' }, { status: 401 });
  }
  try {
    const body = (await request.json()) as
      | ({ duplicateFromId: string } & Partial<CampaignUpsertInput>)
      | CampaignUpsertInput;

    if ('duplicateFromId' in body && body.duplicateFromId) {
      const duplicated = await duplicateCampaign(body.duplicateFromId);
      metric('admin.campaign_created', 1, { mode: 'duplicate', outcome: 'success' });
      return NextResponse.json({ campaign: duplicated });
    }

    const input = body as CampaignUpsertInput;
    if (!Array.isArray(input.prizes) || input.prizes.length < 2) {
      return NextResponse.json({ error: '每檔活動至少需設定 2 個獎項' }, { status: 400 });
    }

    const created = await createCampaign(input);
    metric('admin.campaign_created', 1, { mode: 'new', outcome: 'success' });
    return NextResponse.json({ campaign: created });
  } catch (err) {
    metric('admin.campaign_created', 1, { outcome: 'error' });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '建立活動失敗' },
      { status: 400 }
    );
  }
}
