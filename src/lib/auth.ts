import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE_NAME = 'ridersity_admin_session';
export const KIOSK_DEVICE_COOKIE_NAME = 'ridersity_kiosk_device';

function getExpectedPassword(): string {
  return process.env.ADMIN_PASSWORD || '6666';
}

function getSessionSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || `ridersity-secret-${getExpectedPassword()}`;
}

export function createAdminSessionToken(): string {
  const payload = `admin:${getExpectedPassword()}`;
  return crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('hex');
}

export function createKioskDeviceToken(): string {
  const payload = `kiosk-authorized-device:${getExpectedPassword()}`;
  return crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('hex');
}

export function verifyKioskDeviceTokenString(token: string | null | undefined): boolean {
  if (!token) return false;
  const expected = createKioskDeviceToken();
  const a = Buffer.from(token.trim(), 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyAdminPassword(input: string): boolean {
  const expected = getExpectedPassword();
  const a = Buffer.from(input.trim(), 'utf8');
  const b = Buffer.from(expected.trim(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return false;
  const expected = createAdminSessionToken();
  const a = Buffer.from(token, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isKioskDeviceAuthorized(headerToken?: string | null): Promise<boolean> {
  if (verifyKioskDeviceTokenString(headerToken)) return true;
  const store = await cookies();
  const cookieToken = store.get(KIOSK_DEVICE_COOKIE_NAME)?.value;
  if (verifyKioskDeviceTokenString(cookieToken)) return true;
  // An active admin session on the same device also counts as authorized
  return isAdminAuthenticated();
}
