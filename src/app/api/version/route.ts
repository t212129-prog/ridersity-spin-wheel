import { NextResponse } from 'next/server';
import { getAppBuildVersion } from '@/lib/version';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(
    { appVersion: getAppBuildVersion() },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}
