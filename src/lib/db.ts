import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { buildDefaultSeedCampaigns } from './default-data';
import { formatKnightSeq, formatTaipeiTimeShort, getTaipeiDateKey } from './time';
import type {
  Campaign,
  CampaignStatus,
  CampaignUpsertInput,
  Prize,
  PrizeIconKey,
  PublicCampaignItem,
  PublicCampaignPayload,
  SheetSyncStatus,
  SpinLog,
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

function drawWeightedPrize(eligible: Prize[]): Prize {
  const totalWeight = eligible.reduce((sum, p) => sum + Math.max(0, Number(p.weight) || 0), 0);
  if (eligible.length === 0 || totalWeight <= 0) {
    throw new Error('目前所有獎項皆已抽完或機率權重為 0，請通知門市人員補充庫存');
  }
  const rand = crypto.randomBytes(6).readUIntBE(0, 6) / 281474976710656;
  let cursor = rand * totalWeight;
  for (const prize of eligible) {
    cursor -= Math.max(0, Number(prize.weight) || 0);
    if (cursor < 0) {
      return prize;
    }
  }
  return eligible[eligible.length - 1];
}

// ============================================================================
// Local JSON Store (for zero-config local development before Vercel deployment)
// ============================================================================

interface LocalStoreData {
  campaigns: Campaign[];
  spinLogs: Array<SpinLog & { taipeiDate: string }>;
}

const LOCAL_STORE_PATH = path.join(process.cwd(), '.data', 'local-store.json');

let localWriteQueue: Promise<void> = Promise.resolve();

async function readLocalStore(): Promise<LocalStoreData> {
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
      })),
      spinLogs: Array.isArray(parsed.spinLogs) ? parsed.spinLogs : [],
    };
  } catch {
    const seeds = buildDefaultSeedCampaigns();
    const initial: LocalStoreData = {
      campaigns: seeds,
      spinLogs: [],
    };
    await writeLocalStore(initial);
    return initial;
  }
}

async function writeLocalStore(data: LocalStoreData): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  const tmpPath = `${LOCAL_STORE_PATH}.tmp`;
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
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS tier_label TEXT NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0`;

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
        show_in_ticker BOOLEAN NOT NULL DEFAULT TRUE
      )
    `;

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
              weight, is_unlimited, total_qty, remaining_qty, show_in_ticker
            ) VALUES (
              ${p.id}, ${seed.id}, ${p.sortOrder}, ${p.label}, ${p.description}, ${p.iconKey},
              ${p.color}, ${p.textColor}, ${p.weight}, ${p.isUnlimited}, ${p.totalQty},
              ${p.remainingQty}, ${p.showInTicker}
            )
            ON CONFLICT (id) DO NOTHING
          `;
        }
      }
    }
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
  return {
    id: camp.id,
    slug: camp.slug,
    tierLabel: camp.tierLabel || camp.name,
    sortOrder: camp.sortOrder,
    name: camp.name,
    subtitle: camp.subtitle,
    rulesText: camp.rulesText,
    status: camp.status,
    prizes: camp.prizes.map((p) => ({
      id: p.id,
      sortOrder: p.sortOrder,
      label: p.label,
      description: p.description,
      iconKey: p.iconKey,
      color: p.color,
      textColor: p.textColor,
      isAvailable: p.weight > 0 && (p.isUnlimited || p.remainingQty > 0),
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

export async function getPublicKioskPayload(
  previewSlug?: string
): Promise<PublicCampaignPayload> {
  const storageMode = getStorageMode();
  if (storageMode === 'unconfigured-vercel') {
    return {
      campaign: null,
      kioskCampaigns: [],
      recentWins: [],
      storageMode,
    };
  }

  const all = await listAllCampaigns();
  if (all.length === 0) {
    return {
      campaign: null,
      kioskCampaigns: [],
      recentWins: [],
      storageMode,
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
      };
    }
    const logs = await listRecentPublicWins(target.id, 25);
    const item = toPublicCampaignItem(target, logs);
    return {
      campaign: item,
      kioskCampaigns: [item],
      recentWins: item.recentWins,
      storageMode,
    };
  }

  const activeList = all.filter((c) => c.isActive);
  const kioskTargets = activeList.length > 0 ? activeList : [all[0]];

  const items = await Promise.all(
    kioskTargets.map(async (camp) => {
      const logs = await listRecentPublicWins(camp.id, 25);
      return toPublicCampaignItem(camp, logs);
    })
  );

  const primary = items[0] ?? null;
  return {
    campaign: primary,
    kioskCampaigns: items,
    recentWins: primary?.recentWins ?? [],
    storageMode,
  };
}

export async function createCampaign(input: CampaignUpsertInput): Promise<Campaign> {
  const mode = getStorageMode();
  const now = new Date().toISOString();
  const id = `camp_${crypto.randomUUID().slice(0, 12)}`;
  const slug = slugify(input.name);
  const all = await listAllCampaigns();
  const nextSortOrder =
    typeof input.sortOrder === 'number'
      ? input.sortOrder
      : all.reduce((max, c) => Math.max(max, c.sortOrder), -1) + 1;

  const prizes: Prize[] = input.prizes.map((p, index) => ({
    id: `prize_${crypto.randomUUID().slice(0, 10)}`,
    campaignId: id,
    sortOrder: index,
    label: p.label.trim() || `獎項 ${index + 1}`,
    description: p.description.trim() || p.label.trim() || `獎項 ${index + 1}`,
    iconKey: p.iconKey || 'gift',
    color: p.color || '#e60012',
    textColor: p.textColor || '#ffffff',
    weight: Math.max(0, Number(p.weight) || 0),
    isUnlimited: Boolean(p.isUnlimited),
    totalQty: Math.max(0, Math.floor(Number(p.totalQty) || 0)),
    remainingQty: Math.max(0, Math.floor(Number(p.remainingQty) || 0)),
    showInTicker: Boolean(p.showInTicker),
  }));

  const makeActive = input.isActive !== undefined ? Boolean(input.isActive) : true;
  const tierLabel = (input.tierLabel ?? '').trim();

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
      status, is_active, sheet_webhook_url, created_at, updated_at
    ) VALUES (
      ${id}, ${slug}, ${tierLabel}, ${nextSortOrder},
      ${input.name.trim() || '未命名抽獎活動'}, ${input.subtitle.trim()},
      ${input.rulesText.trim()}, ${input.status || 'active'}, ${makeActive},
      ${input.sheetWebhookUrl.trim()}, ${now}, ${now}
    )
  `;

  for (const p of prizes) {
    await sql`
      INSERT INTO prizes (
        id, campaign_id, sort_order, label, description, icon_key, color, text_color,
        weight, is_unlimited, total_qty, remaining_qty, show_in_ticker
      ) VALUES (
        ${p.id}, ${id}, ${p.sortOrder}, ${p.label}, ${p.description}, ${p.iconKey},
        ${p.color}, ${p.textColor}, ${p.weight}, ${p.isUnlimited}, ${p.totalQty},
        ${p.remainingQty}, ${p.showInTicker}
      )
    `;
  }

  const created = await getCampaignById(id);
  if (!created) throw new Error('建立活動失敗');
  return created;
}

export async function updateCampaign(
  id: string,
  input: CampaignUpsertInput
): Promise<Campaign> {
  const mode = getStorageMode();
  const now = new Date().toISOString();

  const normalizedPrizes: Prize[] = input.prizes.map((p, index) => ({
    id: p.id && !p.id.startsWith('temp_') ? p.id : `prize_${crypto.randomUUID().slice(0, 10)}`,
    campaignId: id,
    sortOrder: index,
    label: p.label.trim() || `獎項 ${index + 1}`,
    description: p.description.trim() || p.label.trim() || `獎項 ${index + 1}`,
    iconKey: p.iconKey || 'gift',
    color: p.color || '#e60012',
    textColor: p.textColor || '#ffffff',
    weight: Math.max(0, Number(p.weight) || 0),
    isUnlimited: Boolean(p.isUnlimited),
    totalQty: Math.max(0, Math.floor(Number(p.totalQty) || 0)),
    remainingQty: Math.max(0, Math.floor(Number(p.remainingQty) || 0)),
    showInTicker: Boolean(p.showInTicker),
  }));

  if (mode === 'local-file') {
    return withLocalLock(async () => {
      const store = await readLocalStore();
      const idx = store.campaigns.findIndex((c) => c.id === id);
      if (idx === -1) throw new Error('找不到該活動');

      const existing = store.campaigns[idx];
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
        prizes: normalizedPrizes,
        updatedAt: now,
      };
      store.campaigns[idx] = updated;
      await writeLocalStore(store);
      return updated;
    });
  }

  await ensurePostgresReady();
  const sql = getSql();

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
        weight, is_unlimited, total_qty, remaining_qty, show_in_ticker
      ) VALUES (
        ${p.id}, ${id}, ${p.sortOrder}, ${p.label}, ${p.description}, ${p.iconKey},
        ${p.color}, ${p.textColor}, ${p.weight}, ${p.isUnlimited}, ${p.totalQty},
        ${p.remainingQty}, ${p.showInTicker}
      )
      ON CONFLICT (id) DO UPDATE SET
        sort_order = EXCLUDED.sort_order,
        label = EXCLUDED.label,
        description = EXCLUDED.description,
        icon_key = EXCLUDED.icon_key,
        color = EXCLUDED.color,
        text_color = EXCLUDED.text_color,
        weight = EXCLUDED.weight,
        is_unlimited = EXCLUDED.is_unlimited,
        total_qty = EXCLUDED.total_qty,
        remaining_qty = EXCLUDED.remaining_qty,
        show_in_ticker = EXCLUDED.show_in_ticker
    `;
  }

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
    })),
  });
}

export async function toggleCampaignKioskActive(
  id: string,
  nextActive: boolean
): Promise<void> {
  const all = await listAllCampaigns();
  const target = all.find((c) => c.id === id);
  if (!target) throw new Error('找不到該活動');

  if (!nextActive) {
    const otherActiveCount = all.filter((c) => c.id !== id && c.isActive).length;
    if (otherActiveCount === 0) {
      throw new Error('櫃檯平板至少需保留 1 檔上架中的活動');
    }
  }

  const mode = getStorageMode();
  if (mode === 'local-file') {
    await withLocalLock(async () => {
      const store = await readLocalStore();
      store.campaigns = store.campaigns.map((c) =>
        c.id === id ? { ...c, isActive: nextActive } : c
      );
      await writeLocalStore(store);
    });
    return;
  }

  await ensurePostgresReady();
  const sql = getSql();
  await sql`UPDATE campaigns SET is_active = ${nextActive} WHERE id = ${id}`;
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
}

export async function executeSpin(campaignId: string): Promise<{
  prize: Prize;
  prizeIndex: number;
  log: SpinLog;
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
      if (camp.status !== 'active') {
        throw new Error(camp.status === 'paused' ? '本活動目前暫停中' : '本活動已結束');
      }

      const sortedPrizes = [...camp.prizes].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)
      );
      if (sortedPrizes.length < 2) {
        throw new Error('轉盤至少需要設定 2 個獎項才能抽獎');
      }

      const eligible = sortedPrizes.filter(
        (p) => p.weight > 0 && (p.isUnlimited || p.remainingQty > 0)
      );
      const chosen = drawWeightedPrize(eligible);
      const prizeIndex = sortedPrizes.findIndex((p) => p.id === chosen.id);

      let remainingAfterSpin: number | null = null;
      if (!chosen.isUnlimited) {
        const targetInCamp = camp.prizes.find((p) => p.id === chosen.id);
        if (!targetInCamp || targetInCamp.remainingQty <= 0) {
          throw new Error('該獎項剛被抽完，請再試一次');
        }
        targetInCamp.remainingQty -= 1;
        remainingAfterSpin = targetInCamp.remainingQty;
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
  const status = String(campRow.status ?? 'active');
  if (status !== 'active') {
    throw new Error(status === 'paused' ? '本活動目前暫停中' : '本活動已結束');
  }
  const webhookUrl = String(campRow.sheet_webhook_url ?? '').trim();
  const campaignName = String(campRow.name);

  for (let attempt = 0; attempt < 3; attempt++) {
    const prizeRows = await sql`
      SELECT * FROM prizes
      WHERE campaign_id = ${campaignId}
      ORDER BY sort_order ASC, id ASC
    `;
    const sortedPrizes = prizeRows.map(mapRowToPrize);
    if (sortedPrizes.length < 2) {
      throw new Error('轉盤至少需要設定 2 個獎項才能抽獎');
    }

    const eligible = sortedPrizes.filter(
      (p) => p.weight > 0 && (p.isUnlimited || p.remainingQty > 0)
    );
    const chosen = drawWeightedPrize(eligible);
    const prizeIndex = sortedPrizes.findIndex((p) => p.id === chosen.id);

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

    return {
      prize: updatedPrize,
      prizeIndex,
      log: mapRowToSpinLog(insertedLogs[0]),
      webhookUrl,
    };
  }

  throw new Error('系統忙碌中，請再試一次');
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
