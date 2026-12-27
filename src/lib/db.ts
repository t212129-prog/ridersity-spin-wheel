import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { isKioskDeviceAuthorized } from './auth';
import { buildDefaultSeedCampaigns } from './default-data';
import {
  computePrizeProbabilities,
  drawPrizeWithJackpotLock,
  isRetryPrizeLike,
} from './probability';
import { getThemeConfig, isValidThemeId } from './themes';
import { formatKnightSeq, formatTaipeiTimeShort, getTaipeiDateKey } from './time';
import { getAppBuildVersion } from './version';
import type {
  Campaign,
  CampaignStatus,
  CampaignUpsertInput,
  KioskHistorySyncState,
  LobbyThemeSetting,
  Prize,
  PrizeIconKey,
  PublicCampaignItem,
  PublicCampaignPayload,
  SheetSyncStatus,
  SpinLog,
  ThemeId,
} from './types';

function getDatabaseUrl(): string | undefined {
  const direct =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL_POOLED ||
    process.env.NEON_DATABASE_URL ||
    process.env.STORAGE_DATABASE_URL ||
    process.env.STORAGE_POSTGRES_URL;
  if (direct) return direct;

  for (const [key, val] of Object.entries(process.env)) {
    if (
      val &&
      (key.endsWith('_DATABASE_URL') || key.endsWith('_POSTGRES_URL')) &&
      (val.startsWith('postgres://') || val.startsWith('postgresql://'))
    ) {
      return val;
    }
  }
  return undefined;
}

export function getStorageMode(): 'postgres' | 'local-file' | 'unconfigured-vercel' {
  if (getDatabaseUrl()) return 'postgres';
  if (process.env.VERCEL) return 'unconfigured-vercel';
  return 'local-file';
}

let _sql: NeonQueryFunction<false, false> | null = null;
function getSql(): NeonQueryFunction<false, false> {
  if (!_sql) {
    const url = getDatabaseUrl();
    if (!url) {
      throw new Error('尚未設定 DATABASE_URL，請於 Vercel Storage 掛載 Neon Postgres 資料庫');
    }
    _sql = neon(url);
  }
  return _sql;
}

function slugify(input: string): string {
  const ascii = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const suffix = crypto.randomBytes(3).toString('hex');
  return ascii ? `${ascii}-${suffix}` : `campaign-${suffix}`;
}

// ============================================================================
// Local JSON Store (for zero-config local development before Vercel deployment)
// ============================================================================

interface LocalStoreData {
  campaigns: Campaign[];
  spinLogs: Array<SpinLog & { taipeiDate: string }>;
  settings?: {
    requireDeviceAuth?: boolean;
    autoReturnToLobby?: boolean;
    adminPasswordHash?: string | null;
    lobbyThemeId?: ThemeId;
    lobbyThemeSetting?: LobbyThemeSetting;
    historySync?: KioskHistorySyncState;
  };
}

const LOCAL_STORE_PATH = path.join(process.cwd(), '.data', 'local-store.json');

let localWriteQueue: Promise<void> = Promise.resolve();

async function readLocalStoreInner(): Promise<LocalStoreData> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as LocalStoreData;
    if (!Array.isArray(parsed.campaigns) || parsed.campaigns.length === 0) {
      throw new Error('empty');
    }
    return {
      campaigns: parsed.campaigns.map((c, idx) => ({
        ...c,
        tierLabel: c.tierLabel ?? '',
        sortOrder: typeof c.sortOrder === 'number' ? c.sortOrder : idx,
        themeId: isValidThemeId(c.themeId) ? c.themeId : 'classic',
        prizes: (c.prizes ?? []).map((p) => ({
          ...p,
          isJackpot:
            typeof p.isJackpot === 'boolean'
              ? p.isJackpot
              : !p.isUnlimited && Number(p.weight) <= 10,
          isFallback: Boolean(p.isFallback),
        })),
      })),
      spinLogs: Array.isArray(parsed.spinLogs) ? parsed.spinLogs : [],
      settings: {
        requireDeviceAuth: parsed.settings?.requireDeviceAuth ?? true,
        autoReturnToLobby: parsed.settings?.autoReturnToLobby ?? true,
        adminPasswordHash: parsed.settings?.adminPasswordHash ?? null,
        lobbyThemeId: isValidThemeId(parsed.settings?.lobbyThemeId)
          ? parsed.settings.lobbyThemeId
          : 'classic',
        lobbyThemeSetting:
          parsed.settings?.lobbyThemeSetting === 'auto' ||
          isValidThemeId(parsed.settings?.lobbyThemeSetting)
            ? parsed.settings.lobbyThemeSetting
            : 'auto',
        historySync: parsed.settings?.historySync ?? {
          clearedAt: null,
          clearedCampaigns: {},
          voidedIds: [],
        },
      },
    };
  } catch {
    const seeds = buildDefaultSeedCampaigns();
    const initial: LocalStoreData = {
      campaigns: seeds,
      spinLogs: [],
      settings: {
        requireDeviceAuth: true,
      },
    };
    await writeLocalStore(initial);
    return initial;
  }
}

let localInitPromise: Promise<LocalStoreData> | null = null;
async function readLocalStore(): Promise<LocalStoreData> {
  try {
    await fs.access(LOCAL_STORE_PATH);
    return await readLocalStoreInner();
  } catch {
    if (!localInitPromise) {
      localInitPromise = readLocalStoreInner().finally(() => {
        localInitPromise = null;
      });
    }
    return localInitPromise;
  }
}

async function writeLocalStore(data: LocalStoreData): Promise<void> {
  invalidatePublicSnapshotCache();
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  const tmpPath = `${LOCAL_STORE_PATH}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpPath, LOCAL_STORE_PATH);
}

function withLocalLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = localWriteQueue.then(fn, fn);
  localWriteQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

// ============================================================================
// Neon Postgres Schema Auto-Initialization & Helpers
// ============================================================================

let pgReadyPromise: Promise<void> | null = null;

async function ensurePostgresReady(): Promise<void> {
  if (pgReadyPromise) return pgReadyPromise;

  pgReadyPromise = (async () => {
    const sql = getSql();
    try {
      const fastCheck = await sql`
        SELECT value FROM app_settings WHERE key = 'schema_ready_v4' LIMIT 1
      `;
      if (fastCheck.length > 0 && String(fastCheck[0].value) === 'true') {
        return;
      }
    } catch {
      // Brand-new database; fall through to full idempotent schema setup
    }

    await sql`
      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )
    `;

    await sql`
      INSERT INTO app_settings (key, value)
      VALUES ('require_device_auth', 'true')
      ON CONFLICT (key) DO NOTHING
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS campaigns (
        id TEXT PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        tier_label TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        name TEXT NOT NULL,
        subtitle TEXT NOT NULL DEFAULT '',
        rules_text TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'active',
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        sheet_webhook_url TEXT NOT NULL DEFAULT '',
        theme_id TEXT NOT NULL DEFAULT 'classic',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS tier_label TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS theme_id TEXT NOT NULL DEFAULT 'classic'`;

    await sql`
      CREATE TABLE IF NOT EXISTS prizes (
        id TEXT PRIMARY KEY,
        campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        sort_order INTEGER NOT NULL DEFAULT 0,
        label TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        icon_key TEXT NOT NULL DEFAULT 'gift',
        color TEXT NOT NULL DEFAULT '#e60012',
        text_color TEXT NOT NULL DEFAULT '#ffffff',
        weight DOUBLE PRECISION NOT NULL DEFAULT 10,
        is_unlimited BOOLEAN NOT NULL DEFAULT FALSE,
        total_qty INTEGER NOT NULL DEFAULT 10,
        remaining_qty INTEGER NOT NULL DEFAULT 10,
        show_in_ticker BOOLEAN NOT NULL DEFAULT TRUE,
        is_jackpot BOOLEAN NOT NULL DEFAULT FALSE,
        is_fallback BOOLEAN NOT NULL DEFAULT FALSE
      )
    `;

    await sql`ALTER TABLE prizes ADD COLUMN IF NOT EXISTS is_jackpot BOOLEAN NOT NULL DEFAULT FALSE`;
    await sql`ALTER TABLE prizes ADD COLUMN IF NOT EXISTS is_fallback BOOLEAN NOT NULL DEFAULT FALSE`;

    // One-time non-destructive migration to set sensible initial is_jackpot flags on existing rows
    const migCheck = await sql`
      SELECT value FROM app_settings WHERE key = 'jackpot_flag_migrated_v1'
    `;
    if (migCheck.length === 0) {
      await sql`
        UPDATE prizes
        SET is_jackpot = TRUE
        WHERE is_unlimited = FALSE AND weight > 0 AND weight <= 10
      `;
      await sql`
        INSERT INTO app_settings (key, value)
        VALUES ('jackpot_flag_migrated_v1', 'true')
        ON CONFLICT (key) DO NOTHING
      `;
    }

    await sql`
      CREATE TABLE IF NOT EXISTS spin_logs (
        id TEXT PRIMARY KEY,
        campaign_id TEXT NOT NULL,
        campaign_name TEXT NOT NULL,
        prize_id TEXT NOT NULL,
        prize_label TEXT NOT NULL,
        prize_description TEXT NOT NULL DEFAULT '',
        prize_icon_key TEXT NOT NULL DEFAULT 'gift',
        prize_color TEXT NOT NULL DEFAULT '#e60012',
        taipei_date TEXT NOT NULL,
        daily_seq INTEGER NOT NULL,
        display_title TEXT NOT NULL,
        remaining_after_spin INTEGER,
        show_in_ticker BOOLEAN NOT NULL DEFAULT TRUE,
        sheet_sync_status TEXT NOT NULL DEFAULT 'skipped',
        sheet_sync_error TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`CREATE INDEX IF NOT EXISTS idx_prizes_campaign ON prizes(campaign_id, sort_order)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_spin_logs_campaign_created ON spin_logs(campaign_id, created_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_spin_logs_date ON spin_logs(taipei_date, daily_seq DESC)`;

    const existing = await sql`SELECT COUNT(*)::int AS cnt FROM campaigns`;
    const count = Number(existing[0]?.cnt ?? 0);
    if (count === 0) {
      const seeds = buildDefaultSeedCampaigns();
      for (const seed of seeds) {
        await sql`
          INSERT INTO campaigns (
            id, slug, tier_label, sort_order, name, subtitle, rules_text,
            status, is_active, sheet_webhook_url, created_at, updated_at
          ) VALUES (
            ${seed.id}, ${seed.slug}, ${seed.tierLabel}, ${seed.sortOrder},
            ${seed.name}, ${seed.subtitle}, ${seed.rulesText},
            ${seed.status}, ${seed.isActive}, ${seed.sheetWebhookUrl},
            ${seed.createdAt}, ${seed.updatedAt}
          )
          ON CONFLICT (id) DO NOTHING
        `;

        for (const p of seed.prizes) {
          await sql`
            INSERT INTO prizes (
              id, campaign_id, sort_order, label, description, icon_key, color, text_color,
              weight, is_unlimited, total_qty, remaining_qty, show_in_ticker, is_jackpot, is_fallback
            ) VALUES (
              ${p.id}, ${seed.id}, ${p.sortOrder}, ${p.label}, ${p.description}, ${p.iconKey},
              ${p.color}, ${p.textColor}, ${p.weight}, ${p.isUnlimited}, ${p.totalQty},
              ${p.remainingQty}, ${p.showInTicker}, ${p.isJackpot}, ${false}
            )
            ON CONFLICT (id) DO NOTHING
          `;
        }
      }
    }

    await sql`
      INSERT INTO app_settings (key, value)
      VALUES ('schema_ready_v4', 'true')
      ON CONFLICT (key) DO UPDATE SET value = 'true'
    `;
  })().catch((err) => {
    pgReadyPromise = null;
    throw err;
  });

  return pgReadyPromise;
}

function mapRowToPrize(row: Record<string, unknown>): Prize {
  return {
    id: String(row.id),
    campaignId: String(row.campaign_id),
    sortOrder: Number(row.sort_order ?? 0),
    label: String(row.label ?? ''),
    description: String(row.description ?? ''),
    iconKey: (row.icon_key as PrizeIconKey) || 'gift',
    color: String(row.color ?? '#e60012'),
    textColor: String(row.text_color ?? '#ffffff'),
    weight: Number(row.weight ?? 0),
    isUnlimited: Boolean(row.is_unlimited),
    totalQty: Number(row.total_qty ?? 0),
    remainingQty: Number(row.remaining_qty ?? 0),
    showInTicker: Boolean(row.show_in_ticker),
    isJackpot: Boolean(row.is_jackpot),
    isFallback: Boolean(row.is_fallback),
  };
}

function mapRowToCampaign(row: Record<string, unknown>, prizes: Prize[]): Campaign {
  const sorted = [...prizes].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)
  );
  return {
    id: String(row.id),
    slug: String(row.slug),
    tierLabel: String(row.tier_label ?? ''),
    sortOrder: Number(row.sort_order ?? 0),
    name: String(row.name),
    subtitle: String(row.subtitle ?? ''),
    rulesText: String(row.rules_text ?? ''),
    status: (row.status as CampaignStatus) || 'active',
    isActive: Boolean(row.is_active),
    sheetWebhookUrl: String(row.sheet_webhook_url ?? ''),
    themeId: isValidThemeId(row.theme_id) ? row.theme_id : 'classic',
    prizes: sorted,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at ?? new Date().toISOString()),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapRowToSpinLog(row: Record<string, unknown>): SpinLog {
  return {
    id: String(row.id),
    campaignId: String(row.campaign_id),
    campaignName: String(row.campaign_name),
    prizeId: String(row.prize_id),
    prizeLabel: String(row.prize_label),
    prizeDescription: String(row.prize_description ?? ''),
    prizeIconKey: (row.prize_icon_key as PrizeIconKey) || 'gift',
    prizeColor: String(row.prize_color ?? '#e60012'),
    dailySeq: Number(row.daily_seq ?? 1),
    displayTitle: String(row.display_title ?? '騎士 #001'),
    remainingAfterSpin:
      row.remaining_after_spin === null || row.remaining_after_spin === undefined
        ? null
        : Number(row.remaining_after_spin),
    showInTicker: Boolean(row.show_in_ticker),
    sheetSyncStatus: (row.sheet_sync_status as SheetSyncStatus) || 'skipped',
    sheetSyncError: row.sheet_sync_error ? String(row.sheet_sync_error) : null,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at ?? new Date().toISOString()),
  };
}

// ============================================================================
// App Settings (Kiosk Device Authorization Lock)
// ============================================================================

export async function getRequireDeviceAuth(): Promise<boolean> {
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return false;

  if (mode === 'local-file') {
    const store = await readLocalStore();
    return store.settings?.requireDeviceAuth ?? true;
  }

  await ensurePostgresReady();
  const sql = getSql();
  const rows = await sql`
    SELECT value FROM app_settings WHERE key = 'require_device_auth' LIMIT 1
  `;
  if (rows.length === 0) return true;
  return String(rows[0].value) !== 'false';
}

export async function setRequireDeviceAuth(enabled: boolean): Promise<void> {
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return;

  if (mode === 'local-file') {
    await withLocalLock(async () => {
      const store = await readLocalStore();
      store.settings = {
        ...store.settings,
        requireDeviceAuth: enabled,
      };
      await writeLocalStore(store);
    });
    return;
  }

  await ensurePostgresReady();
  const sql = getSql();
  await sql`
    INSERT INTO app_settings (key, value)
    VALUES ('require_device_auth', ${enabled ? 'true' : 'false'})
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
  `;
  invalidatePublicSnapshotCache();
}

export async function getAutoReturnToLobby(): Promise<boolean> {
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return true;

  if (mode === 'local-file') {
    const store = await readLocalStore();
    return store.settings?.autoReturnToLobby ?? true;
  }

  await ensurePostgresReady();
  const sql = getSql();
  const rows = await sql`
    SELECT value FROM app_settings WHERE key = 'kiosk_auto_return_lobby' LIMIT 1
  `;
  if (rows.length === 0) return true;
  return String(rows[0].value) !== 'false';
}

export async function setAutoReturnToLobby(enabled: boolean): Promise<void> {
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return;

  if (mode === 'local-file') {
    await withLocalLock(async () => {
      const store = await readLocalStore();
      store.settings = {
        ...store.settings,
        autoReturnToLobby: enabled,
      };
      await writeLocalStore(store);
    });
    return;
  }

  await ensurePostgresReady();
  const sql = getSql();
  await sql`
    INSERT INTO app_settings (key, value)
    VALUES ('kiosk_auto_return_lobby', ${enabled ? 'true' : 'false'})
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
  `;
  invalidatePublicSnapshotCache();
}

export async function getStoredAdminPasswordHash(): Promise<string | null> {
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return null;

  if (mode === 'local-file') {
    const store = await readLocalStore();
    return store.settings?.adminPasswordHash ?? null;
  }

  await ensurePostgresReady();
  const sql = getSql();
  const rows = await sql`
    SELECT value FROM app_settings WHERE key = 'admin_password_hash' LIMIT 1
  `;
  if (rows.length === 0 || !rows[0].value) return null;
  return String(rows[0].value);
}

export async function setStoredAdminPasswordHash(hash: string): Promise<void> {
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return;

  if (mode === 'local-file') {
    await withLocalLock(async () => {
      const store = await readLocalStore();
      store.settings = {
        ...store.settings,
        adminPasswordHash: hash,
      };
      await writeLocalStore(store);
    });
    return;
  }

  await ensurePostgresReady();
  const sql = getSql();
  await sql`
    INSERT INTO app_settings (key, value)
    VALUES ('admin_password_hash', ${hash})
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
  `;
  invalidatePublicSnapshotCache();
}

export async function setAllCampaignsWebhookUrl(
  webhookUrl: string
): Promise<number> {
  const trimmed = webhookUrl.trim();
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return 0;
  const now = new Date().toISOString();

  if (mode === 'local-file') {
    return withLocalLock(async () => {
      const store = await readLocalStore();
      store.campaigns = store.campaigns.map((c) => ({
        ...c,
        sheetWebhookUrl: trimmed,
        updatedAt: now,
      }));
      await writeLocalStore(store);
      return store.campaigns.length;
    });
  }

  await ensurePostgresReady();
  const sql = getSql();
  const updated = await sql`
    UPDATE campaigns
    SET sheet_webhook_url = ${trimmed}, updated_at = ${now}
    RETURNING id
  `;
  return updated.length;
}

export function isValidLobbyThemeSetting(
  val: unknown
): val is LobbyThemeSetting {
  return val === 'auto' || isValidThemeId(val);
}

export async function getLobbyThemeSetting(): Promise<LobbyThemeSetting> {
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return 'auto';

  if (mode === 'local-file') {
    const store = await readLocalStore();
    return isValidLobbyThemeSetting(store.settings?.lobbyThemeSetting)
      ? store.settings.lobbyThemeSetting
      : 'auto';
  }

  await ensurePostgresReady();
  const sql = getSql();
  const rows = await sql`
    SELECT value FROM app_settings WHERE key = 'kiosk_lobby_theme_mode' LIMIT 1
  `;
  const val = rows[0]?.value ? String(rows[0].value) : null;
  return isValidLobbyThemeSetting(val) ? val : 'auto';
}

export async function setLobbyThemeSetting(
  setting: LobbyThemeSetting
): Promise<LobbyThemeSetting> {
  const safe: LobbyThemeSetting = isValidLobbyThemeSetting(setting)
    ? setting
    : 'auto';
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return safe;

  if (mode === 'local-file') {
    await withLocalLock(async () => {
      const store = await readLocalStore();
      store.settings = {
        ...store.settings,
        lobbyThemeSetting: safe,
        ...(safe !== 'auto' ? { lobbyThemeId: safe } : {}),
      };
      await writeLocalStore(store);
    });
    return safe;
  }

  await ensurePostgresReady();
  const sql = getSql();
  await sql`
    INSERT INTO app_settings (key, value)
    VALUES ('kiosk_lobby_theme_mode', ${safe})
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
  `;
  if (safe !== 'auto') {
    await sql`
      INSERT INTO app_settings (key, value)
      VALUES ('kiosk_theme_id', ${safe})
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
    `;
  }
  invalidatePublicSnapshotCache();
  return safe;
}

export async function getLobbyThemeId(): Promise<ThemeId> {
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return 'classic';

  if (mode === 'local-file') {
    const store = await readLocalStore();
    return isValidThemeId(store.settings?.lobbyThemeId)
      ? store.settings.lobbyThemeId
      : 'classic';
  }

  await ensurePostgresReady();
  const sql = getSql();
  const rows = await sql`
    SELECT value FROM app_settings WHERE key = 'kiosk_theme_id' LIMIT 1
  `;
  const val = rows[0]?.value ? String(rows[0].value) : null;
  return isValidThemeId(val) ? val : 'classic';
}

export async function setAllCampaignsThemeId(
  themeId: ThemeId,
  syncSliceColors = false
): Promise<number> {
  const safeTheme: ThemeId = isValidThemeId(themeId) ? themeId : 'classic';
  const palette = getThemeConfig(safeTheme).recommendedSlices;
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return 0;
  const now = new Date().toISOString();

  if (mode === 'local-file') {
    return withLocalLock(async () => {
      const store = await readLocalStore();
      store.campaigns = store.campaigns.map((c) => ({
        ...c,
        themeId: safeTheme,
        prizes:
          syncSliceColors && palette.length > 0
            ? c.prizes.map((p, idx) => {
                const sw = palette[idx % palette.length];
                return { ...p, color: sw.bg, textColor: sw.text };
              })
            : c.prizes,
        updatedAt: now,
      }));
      const currentMode = store.settings?.lobbyThemeSetting;
      store.settings = {
        ...store.settings,
        lobbyThemeId: safeTheme,
        lobbyThemeSetting:
          currentMode && currentMode !== 'auto' ? safeTheme : 'auto',
      };
      await writeLocalStore(store);
      return store.campaigns.length;
    });
  }

  await ensurePostgresReady();
  const sql = getSql();
  await sql`
    INSERT INTO app_settings (key, value)
    VALUES ('kiosk_theme_id', ${safeTheme})
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
  `;
  await sql`
    UPDATE app_settings
    SET value = ${safeTheme}
    WHERE key = 'kiosk_lobby_theme_mode' AND value <> 'auto'
  `;
  const updated = await sql`
    UPDATE campaigns
    SET theme_id = ${safeTheme}, updated_at = ${now}
    RETURNING id
  `;

  if (syncSliceColors && palette.length > 0) {
    const prizeRows = await sql`
      SELECT id, campaign_id, sort_order
      FROM prizes
      ORDER BY campaign_id ASC, sort_order ASC
    `;
    const perCampIndex = new Map<string, number>();
    for (const row of prizeRows) {
      const campId = String(row.campaign_id);
      const idx = perCampIndex.get(campId) ?? 0;
      perCampIndex.set(campId, idx + 1);
      const sw = palette[idx % palette.length];
      await sql`
        UPDATE prizes
        SET color = ${sw.bg}, text_color = ${sw.text}
        WHERE id = ${String(row.id)}
      `;
    }
  }

  invalidatePublicSnapshotCache();
  return updated.length;
}

const DEFAULT_HISTORY_SYNC: KioskHistorySyncState = {
  clearedAt: null,
  clearedCampaigns: {},
  voidedIds: [],
};

function parseHistorySync(raw: unknown): KioskHistorySyncState {
  if (!raw || typeof raw !== 'string') return { ...DEFAULT_HISTORY_SYNC };
  try {
    const parsed = JSON.parse(raw) as Partial<KioskHistorySyncState>;
    return {
      clearedAt: typeof parsed.clearedAt === 'string' ? parsed.clearedAt : null,
      clearedCampaigns:
        parsed.clearedCampaigns && typeof parsed.clearedCampaigns === 'object'
          ? parsed.clearedCampaigns
          : {},
      voidedIds: Array.isArray(parsed.voidedIds)
        ? parsed.voidedIds.filter((x): x is string => typeof x === 'string').slice(0, 30)
        : [],
    };
  } catch {
    return { ...DEFAULT_HISTORY_SYNC };
  }
}

export async function getKioskHistorySync(): Promise<KioskHistorySyncState> {
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return { ...DEFAULT_HISTORY_SYNC };

  if (mode === 'local-file') {
    const store = await readLocalStore();
    return store.settings?.historySync ?? { ...DEFAULT_HISTORY_SYNC };
  }

  await ensurePostgresReady();
  const sql = getSql();
  const rows = await sql`
    SELECT value FROM app_settings WHERE key = 'kiosk_history_sync' LIMIT 1
  `;
  if (rows.length === 0) return { ...DEFAULT_HISTORY_SYNC };
  return parseHistorySync(rows[0].value);
}

async function updatePgHistorySync(
  updater: (prev: KioskHistorySyncState) => KioskHistorySyncState
): Promise<void> {
  const sql = getSql();
  const current = await getKioskHistorySync();
  const next = updater(current);
  await sql`
    INSERT INTO app_settings (key, value)
    VALUES ('kiosk_history_sync', ${JSON.stringify(next)})
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
  `;
}

// ============================================================================
// Unified Repository API
// ============================================================================

export async function listAllCampaigns(): Promise<Campaign[]> {
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return [];

  if (mode === 'local-file') {
    const store = await readLocalStore();
    return [...store.campaigns]
      .map((c, idx) => ({
        ...c,
        tierLabel: c.tierLabel ?? '',
        sortOrder: typeof c.sortOrder === 'number' ? c.sortOrder : idx,
        prizes: [...c.prizes].sort(
          (a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)
        ),
      }))
      .sort((a, b) => {
        if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
        return a.createdAt.localeCompare(b.createdAt);
      });
  }

  await ensurePostgresReady();
  const sql = getSql();
  const campRows = await sql`
    SELECT * FROM campaigns
    ORDER BY sort_order ASC, created_at ASC
  `;
  const prizeRows = await sql`
    SELECT * FROM prizes
    ORDER BY sort_order ASC, id ASC
  `;

  const prizesByCamp = new Map<string, Prize[]>();
  for (const row of prizeRows) {
    const p = mapRowToPrize(row);
    const list = prizesByCamp.get(p.campaignId) ?? [];
    list.push(p);
    prizesByCamp.set(p.campaignId, list);
  }

  return campRows.map((r) => mapRowToCampaign(r, prizesByCamp.get(String(r.id)) ?? []));
}

export async function getCampaignById(id: string): Promise<Campaign | null> {
  const all = await listAllCampaigns();
  return all.find((c) => c.id === id) ?? null;
}

function toPublicCampaignItem(camp: Campaign, logs: SpinLog[]): PublicCampaignItem {
  const prob = computePrizeProbabilities(camp.prizes);
  return {
    id: camp.id,
    slug: camp.slug,
    tierLabel: camp.tierLabel || camp.name,
    sortOrder: camp.sortOrder,
    name: camp.name,
    subtitle: camp.subtitle,
    rulesText: camp.rulesText,
    status: camp.status,
    themeId: isValidThemeId(camp.themeId) ? camp.themeId : 'classic',
    canDraw: prob.canDraw,
    haltReason: prob.haltReason,
    prizes: camp.prizes.map((p) => ({
      id: p.id,
      sortOrder: p.sortOrder,
      label: p.label,
      description: p.description,
      iconKey: p.iconKey,
      color: p.color,
      textColor: p.textColor,
      isAvailable: p.weight > 0 && (p.isUnlimited || p.remainingQty > 0),
      isJackpot: Boolean(p.isJackpot),
    })),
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
  };
}

interface PublicSnapshotData {
  all: Campaign[];
  requireDeviceAuth: boolean;
  autoReturnToLobby: boolean;
  adminPasswordHash: string | null;
  historySync: KioskHistorySyncState;
  lobbyThemeSetting: LobbyThemeSetting;
  recentWinsByCampaign: Map<string, SpinLog[]>;
}

const PUBLIC_SNAPSHOT_TTL_MS = 2500;
let cachedPublicSnapshot: { expiresAt: number; data: PublicSnapshotData } | null =
  null;
let inFlightPublicSnapshot: Promise<PublicSnapshotData> | null = null;

export function invalidatePublicSnapshotCache(): void {
  cachedPublicSnapshot = null;
  inFlightPublicSnapshot = null;
}

async function fetchPublicSnapshotUncached(): Promise<PublicSnapshotData> {
  const mode = getStorageMode();
  if (mode === 'local-file') {
    const store = await readLocalStore();
    const all = [...store.campaigns]
      .map((c, idx) => ({
        ...c,
        tierLabel: c.tierLabel ?? '',
        sortOrder: typeof c.sortOrder === 'number' ? c.sortOrder : idx,
        prizes: [...c.prizes].sort(
          (a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)
        ),
      }))
      .sort((a, b) =>
        a.sortOrder !== b.sortOrder
          ? a.sortOrder - b.sortOrder
          : a.createdAt.localeCompare(b.createdAt)
      );

    const recentWinsByCampaign = new Map<string, SpinLog[]>();
    for (const log of store.spinLogs) {
      if (!log.showInTicker) continue;
      const bucket = recentWinsByCampaign.get(log.campaignId) ?? [];
      if (bucket.length < 25) {
        bucket.push(log);
        recentWinsByCampaign.set(log.campaignId, bucket);
      }
    }

    return {
      all,
      requireDeviceAuth: store.settings?.requireDeviceAuth ?? true,
      autoReturnToLobby: store.settings?.autoReturnToLobby ?? true,
      adminPasswordHash: store.settings?.adminPasswordHash ?? null,
      historySync: store.settings?.historySync ?? { ...DEFAULT_HISTORY_SYNC },
      lobbyThemeSetting: isValidLobbyThemeSetting(
        store.settings?.lobbyThemeSetting
      )
        ? store.settings!.lobbyThemeSetting!
        : 'auto',
      recentWinsByCampaign,
    };
  }

  await ensurePostgresReady();
  const sql = getSql();

  // Single parallel batch (4 queries in 1 concurrent RTT instead of 9+ sequential queries)
  const [campRows, prizeRows, settingRows, winRows] = await Promise.all([
    sql`SELECT * FROM campaigns ORDER BY sort_order ASC, created_at ASC`,
    sql`SELECT * FROM prizes ORDER BY sort_order ASC, id ASC`,
    sql`
      SELECT key, value FROM app_settings
      WHERE key IN (
        'require_device_auth',
        'kiosk_auto_return_lobby',
        'admin_password_hash',
        'kiosk_history_sync',
        'kiosk_lobby_theme_mode'
      )
    `,
    sql`
      SELECT * FROM (
        SELECT *, ROW_NUMBER() OVER (PARTITION BY campaign_id ORDER BY created_at DESC) AS rn
        FROM spin_logs
        WHERE show_in_ticker = TRUE
      ) sub
      WHERE rn <= 25
      ORDER BY campaign_id ASC, created_at DESC
    `,
  ]);

  const prizesByCamp = new Map<string, Prize[]>();
  for (const row of prizeRows) {
    const p = mapRowToPrize(row);
    const list = prizesByCamp.get(p.campaignId) ?? [];
    list.push(p);
    prizesByCamp.set(p.campaignId, list);
  }
  const all = campRows.map((r) =>
    mapRowToCampaign(r, prizesByCamp.get(String(r.id)) ?? [])
  );

  const settingsMap = new Map<string, string>();
  for (const row of settingRows) {
    if (row.key) settingsMap.set(String(row.key), String(row.value ?? ''));
  }

  const requireDeviceAuth =
    settingsMap.get('require_device_auth') !== 'false';
  const autoReturnToLobby =
    settingsMap.get('kiosk_auto_return_lobby') !== 'false';
  const adminPasswordHash = settingsMap.get('admin_password_hash') || null;
  const historySync = settingsMap.has('kiosk_history_sync')
    ? parseHistorySync(settingsMap.get('kiosk_history_sync'))
    : { ...DEFAULT_HISTORY_SYNC };
  const rawLobbyMode = settingsMap.get('kiosk_lobby_theme_mode');
  const lobbyThemeSetting: LobbyThemeSetting = isValidLobbyThemeSetting(
    rawLobbyMode
  )
    ? rawLobbyMode
    : 'auto';

  const recentWinsByCampaign = new Map<string, SpinLog[]>();
  for (const row of winRows) {
    const log = mapRowToSpinLog(row);
    const bucket = recentWinsByCampaign.get(log.campaignId) ?? [];
    if (bucket.length < 25) {
      bucket.push(log);
      recentWinsByCampaign.set(log.campaignId, bucket);
    }
  }

  return {
    all,
    requireDeviceAuth,
    autoReturnToLobby,
    adminPasswordHash,
    historySync,
    lobbyThemeSetting,
    recentWinsByCampaign,
  };
}

async function getCoalescedPublicSnapshot(): Promise<PublicSnapshotData> {
  const now = Date.now();
  if (cachedPublicSnapshot && cachedPublicSnapshot.expiresAt > now) {
    return cachedPublicSnapshot.data;
  }
  if (inFlightPublicSnapshot) {
    return inFlightPublicSnapshot;
  }
  inFlightPublicSnapshot = fetchPublicSnapshotUncached()
    .then((data) => {
      cachedPublicSnapshot = {
        expiresAt: Date.now() + PUBLIC_SNAPSHOT_TTL_MS,
        data,
      };
      return data;
    })
    .finally(() => {
      inFlightPublicSnapshot = null;
    });
  return inFlightPublicSnapshot;
}

export async function getPublicKioskPayload(
  previewSlug?: string,
  headerDeviceToken?: string | null
): Promise<PublicCampaignPayload> {
  const storageMode = getStorageMode();
  const appVersion = getAppBuildVersion();
  if (storageMode === 'unconfigured-vercel') {
    return {
      campaign: null,
      kioskCampaigns: [],
      recentWins: [],
      storageMode,
      requireDeviceAuth: false,
      deviceAuthorized: false,
      appVersion,
    };
  }

  const snapshot = await getCoalescedPublicSnapshot();
  const {
    all,
    requireDeviceAuth,
    autoReturnToLobby,
    adminPasswordHash,
    historySync,
    lobbyThemeSetting,
    recentWinsByCampaign,
  } = snapshot;
  const deviceAuthorized = await isKioskDeviceAuthorized(
    headerDeviceToken,
    adminPasswordHash
  );

  const fallbackLobbyTheme: ThemeId =
    lobbyThemeSetting !== 'auto' ? lobbyThemeSetting : 'classic';

  if (all.length === 0) {
    return {
      campaign: null,
      kioskCampaigns: [],
      recentWins: [],
      storageMode,
      requireDeviceAuth,
      deviceAuthorized,
      autoReturnToLobby,
      lobbyThemeId: fallbackLobbyTheme,
      historySync,
      appVersion,
    };
  }

  if (previewSlug) {
    const target = all.find((c) => c.slug === previewSlug || c.id === previewSlug) ?? null;
    if (!target) {
      return {
        campaign: null,
        kioskCampaigns: [],
        recentWins: [],
        storageMode,
        requireDeviceAuth,
        deviceAuthorized,
        autoReturnToLobby,
        lobbyThemeId: fallbackLobbyTheme,
        historySync,
        appVersion,
      };
    }
    const logs = recentWinsByCampaign.get(target.id) ?? [];
    const item = toPublicCampaignItem(target, logs);
    return {
      campaign: item,
      kioskCampaigns: [item],
      recentWins: item.recentWins,
      storageMode,
      requireDeviceAuth,
      deviceAuthorized,
      autoReturnToLobby,
      lobbyThemeId: item.themeId,
      historySync,
      appVersion,
    };
  }

  const activeList = all.filter((c) => c.isActive);
  const kioskTargets = activeList.length > 0 ? activeList : [all[0]];

  const items = kioskTargets.map((camp) =>
    toPublicCampaignItem(camp, recentWinsByCampaign.get(camp.id) ?? [])
  );

  const primary = items[0] ?? null;
  const resolvedLobbyThemeId: ThemeId =
    lobbyThemeSetting !== 'auto'
      ? lobbyThemeSetting
      : primary?.themeId ?? 'classic';

  return {
    campaign: primary,
    kioskCampaigns: items,
    recentWins: primary?.recentWins ?? [],
    storageMode,
    requireDeviceAuth,
    deviceAuthorized,
    autoReturnToLobby,
    lobbyThemeId: resolvedLobbyThemeId,
    historySync,
    appVersion,
  };
}

export async function createCampaign(input: CampaignUpsertInput): Promise<Campaign> {
  if (!Array.isArray(input.prizes) || input.prizes.length < 2) {
    throw new Error('轉盤至少需保留 2 個獎項');
  }
  const mode = getStorageMode();
  const now = new Date().toISOString();
  const id = `camp_${crypto.randomUUID().slice(0, 12)}`;
  const slug = slugify(input.name);
  const all = await listAllCampaigns();
  const nextSortOrder =
    typeof input.sortOrder === 'number'
      ? input.sortOrder
      : all.reduce((max, c) => Math.max(max, c.sortOrder), -1) + 1;

  const prizes: Prize[] = input.prizes.map((p, index) => {
    const rawWeight = Number(p.weight);
    const weight = Number.isFinite(rawWeight) ? Math.max(0, rawWeight) : 0;
    const rawRem = Number(p.remainingQty);
    const remainingQty = Number.isFinite(rawRem)
      ? Math.max(0, Math.floor(rawRem))
      : 0;
    const rawTot = Number(p.totalQty);
    const totalQty = Number.isFinite(rawTot)
      ? Math.max(remainingQty, Math.floor(rawTot))
      : Math.max(1, remainingQty);

    return {
      id: `prize_${crypto.randomUUID().slice(0, 10)}`,
      campaignId: id,
      sortOrder: index,
      label: (p.label ?? '').trim() || `獎項 ${index + 1}`,
      description:
        (p.description ?? '').trim() || (p.label ?? '').trim() || `獎項 ${index + 1}`,
      iconKey: p.iconKey || 'gift',
      color: p.color || '#e60012',
      textColor: p.textColor || '#ffffff',
      weight,
      isUnlimited: Boolean(p.isUnlimited),
      totalQty,
      remainingQty,
      showInTicker: Boolean(p.showInTicker),
      isJackpot: Boolean(p.isJackpot),
      isFallback: Boolean(p.isFallback),
    };
  });

  const makeActive = input.isActive !== undefined ? Boolean(input.isActive) : true;
  const tierLabel = (input.tierLabel ?? '').trim();
  const safeThemeId: ThemeId = isValidThemeId(input.themeId)
    ? input.themeId
    : 'classic';

  if (mode === 'local-file') {
    return withLocalLock(async () => {
      const store = await readLocalStore();
      const created: Campaign = {
        id,
        slug,
        tierLabel,
        sortOrder: nextSortOrder,
        name: input.name.trim() || '未命名抽獎活動',
        subtitle: input.subtitle.trim(),
        rulesText: input.rulesText.trim(),
        status: input.status || 'active',
        isActive: makeActive,
        sheetWebhookUrl: input.sheetWebhookUrl.trim(),
        themeId: safeThemeId,
        prizes,
        createdAt: now,
        updatedAt: now,
      };
      store.campaigns.push(created);
      await writeLocalStore(store);
      return created;
    });
  }

  await ensurePostgresReady();
  const sql = getSql();

  await sql`
    INSERT INTO campaigns (
      id, slug, tier_label, sort_order, name, subtitle, rules_text,
      status, is_active, sheet_webhook_url, theme_id, created_at, updated_at
    ) VALUES (
      ${id}, ${slug}, ${tierLabel}, ${nextSortOrder},
      ${input.name.trim() || '未命名抽獎活動'}, ${input.subtitle.trim()},
      ${input.rulesText.trim()}, ${input.status || 'active'}, ${makeActive},
      ${input.sheetWebhookUrl.trim()}, ${safeThemeId}, ${now}, ${now}
    )
  `;

  for (const p of prizes) {
    await sql`
      INSERT INTO prizes (
        id, campaign_id, sort_order, label, description, icon_key, color, text_color,
        weight, is_unlimited, total_qty, remaining_qty, show_in_ticker, is_jackpot, is_fallback
      ) VALUES (
        ${p.id}, ${id}, ${p.sortOrder}, ${p.label}, ${p.description}, ${p.iconKey},
        ${p.color}, ${p.textColor}, ${p.weight}, ${p.isUnlimited}, ${p.totalQty},
        ${p.remainingQty}, ${p.showInTicker}, ${p.isJackpot}, ${Boolean(p.isFallback)}
      )
    `;
  }

  invalidatePublicSnapshotCache();
  const created = await getCampaignById(id);
  if (!created) throw new Error('建立活動失敗');
  return created;
}

export async function updateCampaign(
  id: string,
  input: CampaignUpsertInput
): Promise<Campaign> {
  if (!Array.isArray(input.prizes) || input.prizes.length < 2) {
    throw new Error('轉盤至少需保留 2 個獎項');
  }
  const mode = getStorageMode();
  const now = new Date().toISOString();

  const normalizedPrizes = input.prizes.map((p, index) => {
    const isNewPrize = !p.id || p.id.startsWith('temp_');
    const rawWeight = Number(p.weight);
    const weight = Number.isFinite(rawWeight) ? Math.max(0, rawWeight) : 0;
    const rawRem = Number(p.remainingQty);
    const remainingQty = Number.isFinite(rawRem)
      ? Math.max(0, Math.floor(rawRem))
      : 0;
    const rawTot = Number(p.totalQty);
    const totalQty = Number.isFinite(rawTot)
      ? Math.max(remainingQty, Math.floor(rawTot))
      : Math.max(1, remainingQty);

    return {
      id: isNewPrize ? `prize_${crypto.randomUUID().slice(0, 10)}` : p.id!,
      campaignId: id,
      sortOrder: index,
      label: (p.label ?? '').trim() || `獎項 ${index + 1}`,
      description:
        (p.description ?? '').trim() || (p.label ?? '').trim() || `獎項 ${index + 1}`,
      iconKey: p.iconKey || 'gift',
      color: p.color || '#e60012',
      textColor: p.textColor || '#ffffff',
      weight,
      isUnlimited: Boolean(p.isUnlimited),
      totalQty,
      remainingQty,
      showInTicker: Boolean(p.showInTicker),
      isJackpot: Boolean(p.isJackpot),
      isFallback: Boolean(p.isFallback),
      // Only overwrite stock in DB when this prize is brand new OR manager explicitly modified its stock fields
      applyStockChange: isNewPrize || Boolean(p.stockModified),
    };
  });

  if (mode === 'local-file') {
    return withLocalLock(async () => {
      const store = await readLocalStore();
      const idx = store.campaigns.findIndex((c) => c.id === id);
      if (idx === -1) throw new Error('找不到該活動');

      const existing = store.campaigns[idx];
      const existingPrizeMap = new Map(existing.prizes.map((p) => [p.id, p]));

      const mergedPrizes: Prize[] = normalizedPrizes.map(({ applyStockChange, ...p }) => {
        const prev = existingPrizeMap.get(p.id);
        if (!applyStockChange && prev) {
          return {
            ...p,
            isUnlimited: prev.isUnlimited,
            totalQty: prev.totalQty,
            remainingQty: prev.remainingQty,
          };
        }
        return p;
      });

      const nextThemeId: ThemeId = isValidThemeId(input.themeId)
        ? input.themeId
        : existing.themeId || 'classic';

      const updated: Campaign = {
        ...existing,
        tierLabel:
          input.tierLabel !== undefined ? input.tierLabel.trim() : existing.tierLabel,
        sortOrder:
          typeof input.sortOrder === 'number' ? input.sortOrder : existing.sortOrder,
        name: input.name.trim() || existing.name,
        subtitle: input.subtitle.trim(),
        rulesText: input.rulesText.trim(),
        status: input.status || existing.status,
        isActive: input.isActive !== undefined ? Boolean(input.isActive) : existing.isActive,
        sheetWebhookUrl: input.sheetWebhookUrl.trim(),
        themeId: nextThemeId,
        prizes: mergedPrizes,
        updatedAt: now,
      };
      store.campaigns[idx] = updated;
      await writeLocalStore(store);
      return updated;
    });
  }

  await ensurePostgresReady();
  const sql = getSql();

  const pgThemeId = isValidThemeId(input.themeId) ? input.themeId : null;

  await sql`
    UPDATE campaigns
    SET
      tier_label = COALESCE(${input.tierLabel !== undefined ? input.tierLabel.trim() : null}, tier_label),
      sort_order = COALESCE(${typeof input.sortOrder === 'number' ? input.sortOrder : null}, sort_order),
      name = ${input.name.trim() || '未命名抽獎活動'},
      subtitle = ${input.subtitle.trim()},
      rules_text = ${input.rulesText.trim()},
      status = ${input.status || 'active'},
      is_active = COALESCE(${input.isActive ?? null}, is_active),
      sheet_webhook_url = ${input.sheetWebhookUrl.trim()},
      theme_id = COALESCE(${pgThemeId}, theme_id),
      updated_at = ${now}
    WHERE id = ${id}
  `;

  const keepIds = normalizedPrizes.map((p) => p.id);
  if (keepIds.length > 0) {
    await sql`
      DELETE FROM prizes
      WHERE campaign_id = ${id} AND NOT (id = ANY(${keepIds}))
    `;
  } else {
    await sql`DELETE FROM prizes WHERE campaign_id = ${id}`;
  }

  for (const p of normalizedPrizes) {
    await sql`
      INSERT INTO prizes (
        id, campaign_id, sort_order, label, description, icon_key, color, text_color,
        weight, is_unlimited, total_qty, remaining_qty, show_in_ticker, is_jackpot, is_fallback
      ) VALUES (
        ${p.id}, ${id}, ${p.sortOrder}, ${p.label}, ${p.description}, ${p.iconKey},
        ${p.color}, ${p.textColor}, ${p.weight}, ${p.isUnlimited}, ${p.totalQty},
        ${p.remainingQty}, ${p.showInTicker}, ${p.isJackpot}, ${Boolean(p.isFallback)}
      )
      ON CONFLICT (id) DO UPDATE SET
        sort_order = EXCLUDED.sort_order,
        label = EXCLUDED.label,
        description = EXCLUDED.description,
        icon_key = EXCLUDED.icon_key,
        color = EXCLUDED.color,
        text_color = EXCLUDED.text_color,
        weight = EXCLUDED.weight,
        is_unlimited = CASE WHEN ${p.applyStockChange} THEN EXCLUDED.is_unlimited ELSE prizes.is_unlimited END,
        total_qty = CASE WHEN ${p.applyStockChange} THEN EXCLUDED.total_qty ELSE prizes.total_qty END,
        remaining_qty = CASE WHEN ${p.applyStockChange} THEN EXCLUDED.remaining_qty ELSE prizes.remaining_qty END,
        show_in_ticker = EXCLUDED.show_in_ticker,
        is_jackpot = EXCLUDED.is_jackpot,
        is_fallback = EXCLUDED.is_fallback
    `;
  }

  invalidatePublicSnapshotCache();
  const updated = await getCampaignById(id);
  if (!updated) throw new Error('更新活動失敗');
  return updated;
}

export async function duplicateCampaign(id: string): Promise<Campaign> {
  const source = await getCampaignById(id);
  if (!source) throw new Error('找不到欲複製的活動');

  return createCampaign({
    tierLabel: source.tierLabel ? `${source.tierLabel} (副本)` : '',
    name: `${source.name}（副本）`,
    subtitle: source.subtitle,
    rulesText: source.rulesText,
    status: 'active',
    isActive: true,
    sheetWebhookUrl: source.sheetWebhookUrl,
    themeId: source.themeId,
    prizes: source.prizes.map((p, idx) => ({
      sortOrder: idx,
      label: p.label,
      description: p.description,
      iconKey: p.iconKey,
      color: p.color,
      textColor: p.textColor,
      weight: p.weight,
      isUnlimited: p.isUnlimited,
      totalQty: p.totalQty,
      remainingQty: p.totalQty,
      showInTicker: p.showInTicker,
      isJackpot: p.isJackpot,
      isFallback: Boolean(p.isFallback),
    })),
  });
}

export async function setCampaignOperationalState(
  id: string,
  nextActive: boolean,
  nextStatus: CampaignStatus
): Promise<void> {
  const safeStatus: CampaignStatus =
    nextStatus === 'active' || nextStatus === 'paused' || nextStatus === 'ended'
      ? nextStatus
      : 'active';
  const all = await listAllCampaigns();
  const target = all.find((c) => c.id === id);
  if (!target) throw new Error('找不到該活動');

  if (!nextActive) {
    const otherActiveCount = all.filter((c) => c.id !== id && c.isActive).length;
    if (otherActiveCount === 0) {
      throw new Error('櫃檯平板至少需保留 1 檔上架中的活動（若需暫停可改選「上架但暫停抽獎」）');
    }
  }

  const now = new Date().toISOString();
  const mode = getStorageMode();
  if (mode === 'local-file') {
    await withLocalLock(async () => {
      const store = await readLocalStore();
      store.campaigns = store.campaigns.map((c) =>
        c.id === id
          ? { ...c, isActive: nextActive, status: safeStatus, updatedAt: now }
          : c
      );
      await writeLocalStore(store);
    });
    return;
  }

  await ensurePostgresReady();
  const sql = getSql();
  await sql`
    UPDATE campaigns
    SET is_active = ${nextActive}, status = ${safeStatus}, updated_at = ${now}
    WHERE id = ${id}
  `;
  invalidatePublicSnapshotCache();
}

export async function moveCampaignOrder(
  id: string,
  direction: -1 | 1
): Promise<void> {
  const all = await listAllCampaigns();
  const idx = all.findIndex((c) => c.id === id);
  const swapIdx = idx + direction;
  if (idx === -1 || swapIdx < 0 || swapIdx >= all.length) return;

  const reordered = [...all];
  const temp = reordered[idx];
  reordered[idx] = reordered[swapIdx];
  reordered[swapIdx] = temp;

  const mode = getStorageMode();
  if (mode === 'local-file') {
    await withLocalLock(async () => {
      const store = await readLocalStore();
      const orderMap = new Map(reordered.map((c, i) => [c.id, i]));
      store.campaigns = store.campaigns.map((c) => ({
        ...c,
        sortOrder: orderMap.get(c.id) ?? c.sortOrder,
      }));
      await writeLocalStore(store);
    });
    return;
  }

  await ensurePostgresReady();
  const sql = getSql();
  for (let i = 0; i < reordered.length; i++) {
    await sql`UPDATE campaigns SET sort_order = ${i} WHERE id = ${reordered[i].id}`;
  }
  invalidatePublicSnapshotCache();
}

export async function deleteCampaign(id: string): Promise<void> {
  const all = await listAllCampaigns();
  if (all.length <= 1) {
    throw new Error('系統至少需保留一檔活動，無法刪除最後一檔活動');
  }
  const target = all.find((c) => c.id === id);
  if (!target) throw new Error('找不到該活動');

  const mode = getStorageMode();
  if (mode === 'local-file') {
    await withLocalLock(async () => {
      const store = await readLocalStore();
      store.campaigns = store.campaigns.filter((c) => c.id !== id);
      if (!store.campaigns.some((c) => c.isActive) && store.campaigns.length > 0) {
        store.campaigns[0].isActive = true;
      }
      await writeLocalStore(store);
    });
    return;
  }

  await ensurePostgresReady();
  const sql = getSql();
  await sql`DELETE FROM campaigns WHERE id = ${id}`;
  const remaining = all.filter((c) => c.id !== id);
  if (!remaining.some((c) => c.isActive) && remaining[0]) {
    await sql`UPDATE campaigns SET is_active = TRUE WHERE id = ${remaining[0].id}`;
  }
  invalidatePublicSnapshotCache();
}

export async function simulatePreviewSpin(campaignId: string): Promise<{
  prize: Prize;
  prizeIndex: number;
  simulatedAt: string;
}> {
  const camp = await getCampaignById(campaignId);
  if (!camp) {
    throw new Error('找不到該抽獎活動');
  }
  const sortedPrizes = [...camp.prizes].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)
  );
  if (sortedPrizes.length < 2) {
    throw new Error('轉盤至少需要設定 2 個獎項才能試轉');
  }

  // Use live stock if drawable; if a draft/ended campaign has 0 stock, simulate with full totalQty
  const liveBreakdown = computePrizeProbabilities(sortedPrizes);
  const simPool = liveBreakdown.canDraw
    ? sortedPrizes
    : sortedPrizes.map((p) => ({
        ...p,
        remainingQty: Math.max(1, p.totalQty || 1),
      }));

  const fallbackBreakdown = computePrizeProbabilities(simPool);
  const finalPool = fallbackBreakdown.canDraw
    ? simPool
    : sortedPrizes.map((p) => ({
        ...p,
        weight: p.weight > 0 ? p.weight : 1,
        remainingQty: Math.max(1, p.totalQty || 1),
      }));

  const rand01 = crypto.randomBytes(6).readUIntBE(0, 6) / 281474976710656;
  const chosen = drawPrizeWithJackpotLock(finalPool, rand01);
  const prizeIndex = sortedPrizes.findIndex((p) => p.id === chosen.id);

  return {
    prize: sortedPrizes[prizeIndex] ?? chosen,
    prizeIndex: prizeIndex >= 0 ? prizeIndex : 0,
    simulatedAt: new Date().toISOString(),
  };
}

export async function executeSpin(campaignId: string): Promise<{
  prize: Prize;
  prizeIndex: number;
  isRetrySpin: boolean;
  spinAt: string;
  log: SpinLog | null;
  webhookUrl: string;
}> {
  const mode = getStorageMode();
  const now = new Date();
  const nowIso = now.toISOString();
  const taipeiDate = getTaipeiDateKey(now);

  if (mode === 'local-file') {
    return withLocalLock(async () => {
      const store = await readLocalStore();
      const camp = store.campaigns.find((c) => c.id === campaignId);
      if (!camp) throw new Error('找不到該抽獎活動');
      if (!camp.isActive) {
        throw new Error('此活動目前未於櫃檯上架');
      }
      if (camp.status !== 'active') {
        throw new Error(camp.status === 'paused' ? '本活動目前暫停中' : '本活動已結束');
      }

      const sortedPrizes = [...camp.prizes].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)
      );
      if (sortedPrizes.length < 2) {
        throw new Error('轉盤至少需要設定 2 個獎項才能抽獎');
      }

      const rand01 = crypto.randomBytes(6).readUIntBE(0, 6) / 281474976710656;
      const chosen = drawPrizeWithJackpotLock(sortedPrizes, rand01);
      const prizeIndex = sortedPrizes.findIndex((p) => p.id === chosen.id);
      const isRetrySpin = isRetryPrizeLike(chosen);

      let remainingAfterSpin: number | null = null;
      if (!chosen.isUnlimited) {
        const targetInCamp = camp.prizes.find((p) => p.id === chosen.id);
        if (!targetInCamp || targetInCamp.remainingQty <= 0) {
          throw new Error('該獎項剛被抽完，請再試一次');
        }
        targetInCamp.remainingQty -= 1;
        remainingAfterSpin = targetInCamp.remainingQty;
      }

      // Bonus "再轉一次" spins do NOT consume a customer's daily Knight serial number
      // and do NOT write non-redeemable rows into spin_logs or Google Sheets
      if (isRetrySpin) {
        if (!chosen.isUnlimited) {
          await writeLocalStore(store);
        }
        return {
          prize: {
            ...chosen,
            remainingQty: remainingAfterSpin ?? chosen.remainingQty,
          },
          prizeIndex,
          isRetrySpin: true,
          spinAt: nowIso,
          log: null,
          webhookUrl: '',
        };
      }

      const todayLogs = store.spinLogs.filter((l) => l.taipeiDate === taipeiDate);
      const dailySeq =
        todayLogs.reduce((max, l) => Math.max(max, l.dailySeq), 0) + 1;
      const displayTitle = formatKnightSeq(dailySeq);
      const hasWebhook = Boolean(camp.sheetWebhookUrl.trim());

      const log: SpinLog & { taipeiDate: string } = {
        id: `spin_${crypto.randomUUID().slice(0, 12)}`,
        campaignId: camp.id,
        campaignName: camp.name,
        prizeId: chosen.id,
        prizeLabel: chosen.label,
        prizeDescription: chosen.description,
        prizeIconKey: chosen.iconKey,
        prizeColor: chosen.color,
        taipeiDate,
        dailySeq,
        displayTitle,
        remainingAfterSpin,
        showInTicker: chosen.showInTicker,
        sheetSyncStatus: hasWebhook ? 'pending' : 'skipped',
        sheetSyncError: null,
        createdAt: nowIso,
      };

      store.spinLogs.unshift(log);
      if (store.spinLogs.length > 1000) {
        store.spinLogs = store.spinLogs.slice(0, 1000);
      }
      await writeLocalStore(store);

      return {
        prize: {
          ...chosen,
          remainingQty: remainingAfterSpin ?? chosen.remainingQty,
        },
        prizeIndex,
        isRetrySpin: false,
        spinAt: nowIso,
        log,
        webhookUrl: camp.sheetWebhookUrl.trim(),
      };
    });
  }

  await ensurePostgresReady();
  const sql = getSql();

  const campRows = await sql`SELECT * FROM campaigns WHERE id = ${campaignId} LIMIT 1`;
  if (campRows.length === 0) throw new Error('找不到該抽獎活動');
  const campRow = campRows[0];
  if (!Boolean(campRow.is_active)) {
    throw new Error('此活動目前未於櫃檯上架');
  }
  const status = String(campRow.status ?? 'active');
  if (status !== 'active') {
    throw new Error(status === 'paused' ? '本活動目前暫停中' : '本活動已結束');
  }
  const webhookUrl = String(campRow.sheet_webhook_url ?? '').trim();
  const campaignName = String(campRow.name);

  for (let attempt = 0; attempt < 10; attempt++) {
    const prizeRows = await sql`
      SELECT * FROM prizes
      WHERE campaign_id = ${campaignId}
      ORDER BY sort_order ASC, id ASC
    `;
    const sortedPrizes = prizeRows.map(mapRowToPrize);
    if (sortedPrizes.length < 2) {
      throw new Error('轉盤至少需要設定 2 個獎項才能抽獎');
    }

    const rand01 = crypto.randomBytes(6).readUIntBE(0, 6) / 281474976710656;
    const chosen = drawPrizeWithJackpotLock(sortedPrizes, rand01);
    const prizeIndex = sortedPrizes.findIndex((p) => p.id === chosen.id);
    const isRetrySpin = isRetryPrizeLike(chosen);

    if (isRetrySpin && chosen.isUnlimited) {
      return {
        prize: chosen,
        prizeIndex,
        isRetrySpin: true,
        spinAt: nowIso,
        log: null,
        webhookUrl: '',
      };
    }

    const updatedRows = await sql`
      UPDATE prizes
      SET remaining_qty = CASE WHEN is_unlimited THEN remaining_qty ELSE remaining_qty - 1 END
      WHERE id = ${chosen.id} AND (is_unlimited = TRUE OR remaining_qty > 0)
      RETURNING *
    `;

    if (updatedRows.length === 0) {
      continue;
    }

    const updatedPrize = mapRowToPrize(updatedRows[0]);

    if (isRetrySpin) {
      invalidatePublicSnapshotCache();
      return {
        prize: updatedPrize,
        prizeIndex,
        isRetrySpin: true,
        spinAt: nowIso,
        log: null,
        webhookUrl: '',
      };
    }

    const remainingAfterSpin = updatedPrize.isUnlimited ? null : updatedPrize.remainingQty;
    const spinId = `spin_${crypto.randomUUID().slice(0, 12)}`;
    const initialSyncStatus: SheetSyncStatus = webhookUrl ? 'pending' : 'skipped';

    const insertedLogs = await sql`
      WITH next_no AS (
        SELECT COALESCE(MAX(daily_seq), 0) + 1 AS seq
        FROM spin_logs
        WHERE taipei_date = ${taipeiDate}
      )
      INSERT INTO spin_logs (
        id, campaign_id, campaign_name, prize_id, prize_label, prize_description,
        prize_icon_key, prize_color, taipei_date, daily_seq, display_title,
        remaining_after_spin, show_in_ticker, sheet_sync_status, sheet_sync_error, created_at
      )
      SELECT
        ${spinId},
        ${campaignId},
        ${campaignName},
        ${updatedPrize.id},
        ${updatedPrize.label},
        ${updatedPrize.description},
        ${updatedPrize.iconKey},
        ${updatedPrize.color},
        ${taipeiDate},
        next_no.seq,
        '騎士 #' || LPAD(next_no.seq::text, 3, '0'),
        ${remainingAfterSpin},
        ${updatedPrize.showInTicker},
        ${initialSyncStatus},
        NULL,
        ${nowIso}
      FROM next_no
      RETURNING *
    `;

    invalidatePublicSnapshotCache();
    return {
      prize: updatedPrize,
      prizeIndex,
      isRetrySpin: false,
      spinAt: nowIso,
      log: mapRowToSpinLog(insertedLogs[0]),
      webhookUrl,
    };
  }

  throw new Error('系統忙碌中，請再試一次');
}

export async function voidSpinLog(
  logId: string,
  restoreStock = true
): Promise<{
  stockRestored: boolean;
  webhookUrl?: string;
  campaignName?: string;
}> {
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return { stockRestored: false };

  if (mode === 'local-file') {
    return withLocalLock(async () => {
      const store = await readLocalStore();
      const idx = store.spinLogs.findIndex((l) => l.id === logId);
      if (idx === -1) throw new Error('找不到該筆抽獎紀錄');

      const target = store.spinLogs[idx];
      store.spinLogs.splice(idx, 1);

      const camp = store.campaigns.find((c) => c.id === target.campaignId);
      let stockRestored = false;
      if (restoreStock && target.remainingAfterSpin !== null) {
        const prize = camp?.prizes.find((p) => p.id === target.prizeId);
        if (prize && !prize.isUnlimited) {
          prize.remainingQty = Math.min(prize.totalQty, prize.remainingQty + 1);
          stockRestored = true;
        }
      }

      const prevSync = store.settings?.historySync ?? { ...DEFAULT_HISTORY_SYNC };
      store.settings = {
        ...store.settings,
        historySync: {
          ...prevSync,
          voidedIds: [logId, ...prevSync.voidedIds.filter((id) => id !== logId)].slice(
            0,
            30
          ),
        },
      };

      await writeLocalStore(store);
      return {
        stockRestored,
        webhookUrl: camp?.sheetWebhookUrl.trim() || undefined,
        campaignName: target.campaignName,
      };
    });
  }

  await ensurePostgresReady();
  const sql = getSql();
  const deleted = await sql`
    DELETE FROM spin_logs
    WHERE id = ${logId}
    RETURNING *
  `;
  if (deleted.length === 0) {
    throw new Error('找不到該筆抽獎紀錄');
  }

  const row = deleted[0];
  let stockRestored = false;
  if (restoreStock && row.remaining_after_spin !== null) {
    const updated = await sql`
      UPDATE prizes
      SET remaining_qty = LEAST(total_qty, GREATEST(0, remaining_qty + 1))
      WHERE id = ${String(row.prize_id)} AND is_unlimited = FALSE
      RETURNING id
    `;
    stockRestored = updated.length > 0;
  }

  const campRows = await sql`
    SELECT sheet_webhook_url FROM campaigns WHERE id = ${String(row.campaign_id)} LIMIT 1
  `;
  const webhookUrl = campRows[0]?.sheet_webhook_url
    ? String(campRows[0].sheet_webhook_url).trim()
    : '';

  await updatePgHistorySync((prev) => ({
    ...prev,
    voidedIds: [logId, ...prev.voidedIds.filter((id) => id !== logId)].slice(0, 30),
  }));
  invalidatePublicSnapshotCache();

  return {
    stockRestored,
    webhookUrl: webhookUrl || undefined,
    campaignName: String(row.campaign_name ?? ''),
  };
}

export async function voidMultipleSpinLogs(
  logIds: string[],
  restoreStock = true
): Promise<{
  deletedCount: number;
  restoredUnits: number;
  sheetTargets: Array<{ webhookUrl: string; campaignName: string; spinIds: string[] }>;
}> {
  const cleanIds = Array.from(
    new Set(logIds.map((id) => String(id).trim()).filter(Boolean))
  );
  if (cleanIds.length === 0) {
    return { deletedCount: 0, restoredUnits: 0, sheetTargets: [] };
  }

  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') {
    return { deletedCount: 0, restoredUnits: 0, sheetTargets: [] };
  }

  if (mode === 'local-file') {
    return withLocalLock(async () => {
      const store = await readLocalStore();
      const idSet = new Set(cleanIds);
      const removedLogs = store.spinLogs.filter((l) => idSet.has(l.id));
      if (removedLogs.length === 0) {
        return { deletedCount: 0, restoredUnits: 0, sheetTargets: [] };
      }

      store.spinLogs = store.spinLogs.filter((l) => !idSet.has(l.id));

      let restoredUnits = 0;
      const byCamp = new Map<
        string,
        { webhookUrl: string; campaignName: string; spinIds: string[] }
      >();

      for (const target of removedLogs) {
        const camp = store.campaigns.find((c) => c.id === target.campaignId);
        if (restoreStock && target.remainingAfterSpin !== null) {
          const prize = camp?.prizes.find((p) => p.id === target.prizeId);
          if (prize && !prize.isUnlimited) {
            const before = prize.remainingQty;
            prize.remainingQty = Math.min(prize.totalQty, prize.remainingQty + 1);
            if (prize.remainingQty > before) {
              restoredUnits += prize.remainingQty - before;
            }
          }
        }
        const wh = camp?.sheetWebhookUrl.trim();
        if (wh) {
          const key = `${wh}::${target.campaignName}`;
          const cur = byCamp.get(key) ?? {
            webhookUrl: wh,
            campaignName: target.campaignName,
            spinIds: [],
          };
          cur.spinIds.push(target.id);
          byCamp.set(key, cur);
        }
      }

      const deletedIds = removedLogs.map((l) => l.id);
      const prevSync = store.settings?.historySync ?? { ...DEFAULT_HISTORY_SYNC };
      store.settings = {
        ...store.settings,
        historySync: {
          ...prevSync,
          voidedIds: [
            ...deletedIds,
            ...prevSync.voidedIds.filter((id) => !idSet.has(id)),
          ].slice(0, 50),
        },
      };

      await writeLocalStore(store);
      return {
        deletedCount: removedLogs.length,
        restoredUnits,
        sheetTargets: Array.from(byCamp.values()),
      };
    });
  }

  await ensurePostgresReady();
  const sql = getSql();

  const deletedRows = await sql`
    DELETE FROM spin_logs
    WHERE id = ANY(${cleanIds})
    RETURNING *
  `;
  if (deletedRows.length === 0) {
    return { deletedCount: 0, restoredUnits: 0, sheetTargets: [] };
  }

  let restoredUnits = 0;
  if (restoreStock) {
    const countByPrizeId = new Map<string, number>();
    for (const row of deletedRows) {
      if (row.remaining_after_spin === null || row.remaining_after_spin === undefined) {
        continue;
      }
      const pid = String(row.prize_id);
      countByPrizeId.set(pid, (countByPrizeId.get(pid) ?? 0) + 1);
    }

    for (const [prizeId, delta] of countByPrizeId.entries()) {
      const updated = await sql`
        UPDATE prizes
        SET remaining_qty = LEAST(total_qty, GREATEST(0, remaining_qty + ${delta}))
        WHERE id = ${prizeId} AND is_unlimited = FALSE
        RETURNING id
      `;
      if (updated.length > 0) {
        restoredUnits += delta;
      }
    }
  }

  const campRows = await sql`SELECT id, sheet_webhook_url FROM campaigns`;
  const webhookByCampId = new Map<string, string>();
  for (const r of campRows) {
    const wh = String(r.sheet_webhook_url ?? '').trim();
    if (wh) webhookByCampId.set(String(r.id), wh);
  }

  const byCamp = new Map<
    string,
    { webhookUrl: string; campaignName: string; spinIds: string[] }
  >();
  for (const row of deletedRows) {
    const wh = webhookByCampId.get(String(row.campaign_id));
    if (!wh) continue;
    const cName = String(row.campaign_name ?? '');
    const key = `${wh}::${cName}`;
    const cur = byCamp.get(key) ?? {
      webhookUrl: wh,
      campaignName: cName,
      spinIds: [],
    };
    cur.spinIds.push(String(row.id));
    byCamp.set(key, cur);
  }

  const deletedIds = deletedRows.map((r) => String(r.id));
  const deletedSet = new Set(deletedIds);
  await updatePgHistorySync((prev) => ({
    ...prev,
    voidedIds: [
      ...deletedIds,
      ...prev.voidedIds.filter((id) => !deletedSet.has(id)),
    ].slice(0, 50),
  }));
  invalidatePublicSnapshotCache();

  return {
    deletedCount: deletedRows.length,
    restoredUnits,
    sheetTargets: Array.from(byCamp.values()),
  };
}

export async function clearCampaignSpinLogs(
  campaignId: string,
  refillStock = false
): Promise<{
  deletedCount: number;
  sheetTargets: Array<{ webhookUrl: string; campaignName: string; spinIds: string[] }>;
}> {
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return { deletedCount: 0, sheetTargets: [] };
  const nowIso = new Date().toISOString();

  if (mode === 'local-file') {
    return withLocalLock(async () => {
      const store = await readLocalStore();
      const removedLogs =
        campaignId === 'ALL'
          ? [...store.spinLogs]
          : store.spinLogs.filter((l) => l.campaignId === campaignId);
      const prevSync = store.settings?.historySync ?? { ...DEFAULT_HISTORY_SYNC };

      if (campaignId === 'ALL') {
        store.spinLogs = [];
        if (refillStock) {
          store.campaigns.forEach((c) =>
            c.prizes.forEach((p) => {
              if (!p.isUnlimited) p.remainingQty = p.totalQty;
            })
          );
        }
        store.settings = {
          ...store.settings,
          historySync: {
            clearedAt: nowIso,
            clearedCampaigns: {},
            voidedIds: [],
          },
        };
      } else {
        store.spinLogs = store.spinLogs.filter((l) => l.campaignId !== campaignId);
        if (refillStock) {
          const camp = store.campaigns.find((c) => c.id === campaignId);
          camp?.prizes.forEach((p) => {
            if (!p.isUnlimited) p.remainingQty = p.totalQty;
          });
        }
        store.settings = {
          ...store.settings,
          historySync: {
            ...prevSync,
            clearedCampaigns: {
              ...prevSync.clearedCampaigns,
              [campaignId]: nowIso,
            },
          },
        };
      }

      const byCamp = new Map<
        string,
        { webhookUrl: string; campaignName: string; spinIds: string[] }
      >();
      for (const l of removedLogs) {
        const camp = store.campaigns.find((c) => c.id === l.campaignId);
        const wh = camp?.sheetWebhookUrl.trim();
        if (!wh) continue;
        const key = `${wh}::${l.campaignName}`;
        const cur = byCamp.get(key) ?? {
          webhookUrl: wh,
          campaignName: l.campaignName,
          spinIds: [],
        };
        cur.spinIds.push(l.id);
        byCamp.set(key, cur);
      }

      await writeLocalStore(store);
      return {
        deletedCount: removedLogs.length,
        sheetTargets: Array.from(byCamp.values()),
      };
    });
  }

  await ensurePostgresReady();
  const sql = getSql();
  const deletedRows =
    campaignId === 'ALL'
      ? await sql`DELETE FROM spin_logs RETURNING id, campaign_id, campaign_name`
      : await sql`
          DELETE FROM spin_logs
          WHERE campaign_id = ${campaignId}
          RETURNING id, campaign_id, campaign_name
        `;

  if (campaignId === 'ALL') {
    if (refillStock) {
      await sql`UPDATE prizes SET remaining_qty = total_qty WHERE is_unlimited = FALSE`;
    }
    await updatePgHistorySync(() => ({
      clearedAt: nowIso,
      clearedCampaigns: {},
      voidedIds: [],
    }));
  } else {
    if (refillStock) {
      await sql`
        UPDATE prizes
        SET remaining_qty = total_qty
        WHERE campaign_id = ${campaignId} AND is_unlimited = FALSE
      `;
    }
    await updatePgHistorySync((prev) => ({
      ...prev,
      clearedCampaigns: {
        ...prev.clearedCampaigns,
        [campaignId]: nowIso,
      },
    }));
  }
  invalidatePublicSnapshotCache();

  const campRows = await sql`SELECT id, sheet_webhook_url FROM campaigns`;
  const webhookByCampId = new Map<string, string>();
  for (const r of campRows) {
    const wh = String(r.sheet_webhook_url ?? '').trim();
    if (wh) webhookByCampId.set(String(r.id), wh);
  }

  const byCamp = new Map<
    string,
    { webhookUrl: string; campaignName: string; spinIds: string[] }
  >();
  for (const row of deletedRows) {
    const wh = webhookByCampId.get(String(row.campaign_id));
    if (!wh) continue;
    const cName = String(row.campaign_name ?? '');
    const key = `${wh}::${cName}`;
    const cur = byCamp.get(key) ?? {
      webhookUrl: wh,
      campaignName: cName,
      spinIds: [],
    };
    cur.spinIds.push(String(row.id));
    byCamp.set(key, cur);
  }

  return {
    deletedCount: deletedRows.length,
    sheetTargets: Array.from(byCamp.values()),
  };
}

export async function updateSpinSheetStatus(
  logId: string,
  status: SheetSyncStatus,
  error: string | null = null
): Promise<void> {
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return;

  if (mode === 'local-file') {
    await withLocalLock(async () => {
      const store = await readLocalStore();
      const target = store.spinLogs.find((l) => l.id === logId);
      if (target) {
        target.sheetSyncStatus = status;
        target.sheetSyncError = error;
        await writeLocalStore(store);
      }
    });
    return;
  }

  await ensurePostgresReady();
  const sql = getSql();
  await sql`
    UPDATE spin_logs
    SET sheet_sync_status = ${status}, sheet_sync_error = ${error}
    WHERE id = ${logId}
  `;
}

export async function getSpinLogById(
  logId: string
): Promise<{ log: SpinLog; webhookUrl: string } | null> {
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return null;

  if (mode === 'local-file') {
    const store = await readLocalStore();
    const log = store.spinLogs.find((l) => l.id === logId);
    if (!log) return null;
    const camp = store.campaigns.find((c) => c.id === log.campaignId);
    return {
      log,
      webhookUrl: camp?.sheetWebhookUrl?.trim() ?? '',
    };
  }

  await ensurePostgresReady();
  const sql = getSql();
  const rows = await sql`
    SELECT l.*, COALESCE(c.sheet_webhook_url, '') AS webhook_url
    FROM spin_logs l
    LEFT JOIN campaigns c ON c.id = l.campaign_id
    WHERE l.id = ${logId}
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  return {
    log: mapRowToSpinLog(rows[0]),
    webhookUrl: String(rows[0].webhook_url ?? '').trim(),
  };
}

export async function listRecentPublicWins(
  campaignId: string,
  limit = 25
): Promise<SpinLog[]> {
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return [];

  if (mode === 'local-file') {
    const store = await readLocalStore();
    return store.spinLogs
      .filter((l) => l.campaignId === campaignId && l.showInTicker)
      .slice(0, limit);
  }

  await ensurePostgresReady();
  const sql = getSql();
  const rows = await sql`
    SELECT * FROM spin_logs
    WHERE campaign_id = ${campaignId} AND show_in_ticker = TRUE
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;
  return rows.map(mapRowToSpinLog);
}

export async function listAdminSpinLogs(
  campaignId?: string,
  limit = 200
): Promise<SpinLog[]> {
  const mode = getStorageMode();
  if (mode === 'unconfigured-vercel') return [];

  if (mode === 'local-file') {
    const store = await readLocalStore();
    const filtered = campaignId
      ? store.spinLogs.filter((l) => l.campaignId === campaignId)
      : store.spinLogs;
    return filtered.slice(0, limit);
  }

  await ensurePostgresReady();
  const sql = getSql();
  const rows = campaignId
    ? await sql`
        SELECT * FROM spin_logs
        WHERE campaign_id = ${campaignId}
        ORDER BY created_at DESC
        LIMIT ${limit}
      `
    : await sql`
        SELECT * FROM spin_logs
        ORDER BY created_at DESC
        LIMIT ${limit}
      `;
  return rows.map(mapRowToSpinLog);
}
