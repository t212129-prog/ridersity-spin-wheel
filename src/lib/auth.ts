import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE_NAME = 'ridersity_admin_session';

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
