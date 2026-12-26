import { NextResponse } from 'next/server';
import { getActiveCampaign, getStorageMode, listRecentPublicWins } from '@/lib/db';
import { formatTaipeiTimeShort } from '@/lib/time';
import type { PublicCampaignPayload } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug') || undefined;
    const storageMode = getStorageMode();

    if (storageMode === 'unconfigured-vercel') {
      const payload: PublicCampaignPayload = {
        campaign: null,
        recentWins: [],
        storageMode,
      };
      return NextResponse.json(payload);
    }

    const campaign = await getActiveCampaign(slug);
    if (!campaign) {
      const payload: PublicCampaignPayload = {
        campaign: null,
        recentWins: [],
        storageMode,
      };
      return NextResponse.json(payload);
    }

    const logs = await listRecentPublicWins(campaign.id, 30);

    const payload: PublicCampaignPayload = {
      campaign: {
        id: campaign.id,
        slug: campaign.slug,
        name: campaign.name,
        subtitle: campaign.subtitle,
        rulesText: campaign.rulesText,
        status: campaign.status,
        prizes: campaign.prizes.map((p) => ({
          id: p.id,
          sortOrder: p.sortOrder,
          label: p.label,
          description: p.description,
          iconKey: p.iconKey,
          color: p.color,
          textColor: p.textColor,
          isAvailable: p.weight > 0 && (p.isUnlimited || p.remainingQty > 0),
        })),
      },
      recentWins: logs.map((l) => ({
        id: l.id,
        displayTitle: l.displayTitle,
        prizeLabel: l.prizeLabel,
        prizeDescription: l.prizeDescription,
        prizeIconKey: l.prizeIconKey,
        prizeColor: l.prizeColor,
        timeAgoLabel: formatTaipeiTimeShort(l.createdAt),
        createdAt: l.createdAt,
      })),
      storageMode,
    };

    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '載入活動資料失敗' },
      { status: 500 }
    );
  }
}
