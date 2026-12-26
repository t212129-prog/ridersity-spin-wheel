import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { getStoredAdminPasswordHash } from './db';

export const ADMIN_COOKIE_NAME = 'ridersity_admin_session';
export const KIOSK_DEVICE_COOKIE_NAME = 'ridersity_kiosk_device';

function getFallbackEnvPassword(): string {
  return process.env.ADMIN_PASSWORD || '6666';
}

function getSessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    `ridersity-secret-${getFallbackEnvPassword()}`
  );
}

export function hashAdminPassword(plainPassword: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plainPassword.trim(), salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordAgainstScryptHash(
  input: string,
  storedHash: string
): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (expectedBuf.length !== 32) return false;
  const actualBuf = crypto.scryptSync(input.trim(), salt, 32);
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function timingSafeStringMatch(aStr: string, bStr: string): boolean {
  const a = Buffer.from(aStr.trim(), 'utf8');
  const b = Buffer.from(bStr.trim(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function computeAdminSessionTokenSync(customHash: string | null): string {
  const payload = customHash
    ? `admin-custom:${customHash}`
    : `admin:${getFallbackEnvPassword()}`;
  return crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('hex');
}

function computeKioskDeviceTokenSync(customHash: string | null): string {
  const payload = customHash
    ? `kiosk-authorized-device-custom:${customHash}`
    : `kiosk-authorized-device:${getFallbackEnvPassword()}`;
  return crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('hex');
}

export async function createAdminSessionToken(
  overrideHash?: string | null
): Promise<string> {
  const customHash =
    overrideHash !== undefined ? overrideHash : await getStoredAdminPasswordHash();
  return computeAdminSessionTokenSync(customHash);
}

export async function createKioskDeviceToken(
  overrideHash?: string | null
): Promise<string> {
  const customHash =
    overrideHash !== undefined ? overrideHash : await getStoredAdminPasswordHash();
  return computeKioskDeviceTokenSync(customHash);
}

export async function verifyKioskDeviceTokenString(
  token: string | null | undefined,
  preloadedHash?: string | null
): Promise<boolean> {
  if (!token) return false;
  const customHash =
    preloadedHash !== undefined ? preloadedHash : await getStoredAdminPasswordHash();
  const expected = computeKioskDeviceTokenSync(customHash);
  return timingSafeStringMatch(token, expected);
}

export async function verifyAdminPassword(input: string): Promise<boolean> {
  const masterReset = process.env.ADMIN_MASTER_RESET_PASSWORD;
  if (masterReset && timingSafeStringMatch(input, masterReset)) {
    return true;
  }

  const customHash = await getStoredAdminPasswordHash();
  if (customHash) {
    return verifyPasswordAgainstScryptHash(input, customHash);
  }

  return timingSafeStringMatch(input, getFallbackEnvPassword());
}

export async function isAdminAuthenticated(
  preloadedHash?: string | null
): Promise<boolean> {
  let token: string | undefined;
  try {
    const store = await cookies();
    token = store.get(ADMIN_COOKIE_NAME)?.value;
  } catch {
    return false;
  }
  if (!token) return false;
  const customHash =
    preloadedHash !== undefined ? preloadedHash : await getStoredAdminPasswordHash();
  const expected = computeAdminSessionTokenSync(customHash);
  return timingSafeStringMatch(token, expected);
}

export async function isKioskDeviceAuthorized(
  headerToken?: string | null,
  preloadedHash?: string | null
): Promise<boolean> {
  // Resolve stored hash at most ONCE across header, device-cookie, and admin-cookie checks
  let resolvedHash: string | null | undefined = preloadedHash;
  const ensureHash = async (): Promise<string | null> => {
    if (resolvedHash === undefined) {
      resolvedHash = await getStoredAdminPasswordHash();
    }
    return resolvedHash;
  };

  if (headerToken) {
    const h = await ensureHash();
    if (timingSafeStringMatch(headerToken, computeKioskDeviceTokenSync(h))) {
      return true;
    }
  }

  let cookieDeviceToken: string | undefined;
  let cookieAdminToken: string | undefined;
  try {
    const store = await cookies();
    cookieDeviceToken = store.get(KIOSK_DEVICE_COOKIE_NAME)?.value;
    cookieAdminToken = store.get(ADMIN_COOKIE_NAME)?.value;
  } catch {
    // Outside request scope (e.g. standalone CLI stress test)
    return false;
  }

  if (!cookieDeviceToken && !cookieAdminToken) {
    return false;
  }

  const h = await ensureHash();
  if (
    cookieDeviceToken &&
    timingSafeStringMatch(cookieDeviceToken, computeKioskDeviceTokenSync(h))
  ) {
    return true;
  }
  if (
    cookieAdminToken &&
    timingSafeStringMatch(cookieAdminToken, computeAdminSessionTokenSync(h))
  ) {
    return true;
  }
  return false;
}
