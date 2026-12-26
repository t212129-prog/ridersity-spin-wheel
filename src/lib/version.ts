export const KIOSK_SYNC_CHANNEL = 'ridersity_kiosk_sync';
export const KIOSK_SYNC_STORAGE_KEY = 'rs_admin_sync_ping';

export function getAppBuildVersion(): string {
  return (
    process.env.VERCEL_DEPLOYMENT_ID ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.NEXT_PUBLIC_APP_BUILD_ID ||
    'dev'
  );
}

/**
 * Broadcasts an instant refresh signal to any open Kiosk tab on the same browser/device.
 */
export function broadcastKioskSync(): void {
  if (typeof window === 'undefined') return;
  const stamp = String(Date.now());
  try {
    window.localStorage.setItem(KIOSK_SYNC_STORAGE_KEY, stamp);
  } catch {
    // Ignore storage errors
  }
  try {
    if ('BroadcastChannel' in window) {
      const bc = new BroadcastChannel(KIOSK_SYNC_CHANNEL);
      bc.postMessage({ type: 'SYNC', ts: stamp });
      bc.close();
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
}
