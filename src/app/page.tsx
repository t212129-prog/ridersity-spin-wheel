import React from 'react';
import { KioskGameClient } from '@/components/KioskGameClient';
import { getPublicKioskPayload } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const payload = await getPublicKioskPayload();
  return <KioskGameClient initialData={payload} />;
}
