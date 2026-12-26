import React from 'react';
import { KioskGameClient } from '@/components/KioskGameClient';
import { getPublicKioskPayload } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function CampaignPreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const payload = await getPublicKioskPayload(slug);
  return <KioskGameClient initialData={payload} previewSlug={slug} />;
}
