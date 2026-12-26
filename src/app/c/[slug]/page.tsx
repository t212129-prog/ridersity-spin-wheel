import React from 'react';
import { KioskGameClient } from '@/components/KioskGameClient';
import { getActiveCampaign, getStorageMode, listRecentPublicWins } from '@/lib/db';
import { formatTaipeiTimeShort } from '@/lib/time';
import type { PublicCampaignPayload } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function CampaignPreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const storageMode = getStorageMode();

  const campaign =
    storageMode === 'unconfigured-vercel' ? null : await getActiveCampaign(slug);
  const logs = campaign ? await listRecentPublicWins(campaign.id, 30) : [];

  const payload: PublicCampaignPayload = {
    campaign: campaign
      ? {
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
        }
      : null,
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

  return <KioskGameClient initialData={payload} previewSlug={slug} />;
}
