export type PrizeIconKey =
  | 'helmet'
  | 'gloves'
  | 'intercom'
  | 'jacket'
  | 'coupon'
  | 'cash'
  | 'gift'
  | 'trophy'
  | 'star'
  | 'sparkles'
  | 'retry'
  | 'shield';

export type CampaignStatus = 'active' | 'paused' | 'ended';

export type SheetSyncStatus = 'synced' | 'pending' | 'failed' | 'skipped';

export type DrawHaltReason = 'NONE' | 'ALL_DEPLETED' | 'NORMAL_DEPLETED';

export type ThemeId =
  | 'classic'
  | 'lunar-gold'
  | 'cyber-neon'
  | 'summer-apex'
  | 'winter-alpine'
  | 'phantom-halloween'
  | 'mid-autumn'
  | 'valentine-rose';

export type LobbyThemeSetting = 'auto' | ThemeId;

export interface Prize {
  id: string;
  campaignId: string;
  sortOrder: number;
  label: string;
  description: string;
  iconKey: PrizeIconKey;
  color: string;
  textColor: string;
  weight: number;
  isUnlimited: boolean;
  totalQty: number;
  remainingQty: number;
  showInTicker: boolean;
  isJackpot: boolean;
  isFallback?: boolean;
}

export interface Campaign {
  id: string;
  slug: string;
  tierLabel: string;
  sortOrder: number;
  name: string;
  subtitle: string;
  rulesText: string;
  status: CampaignStatus;
  isActive: boolean;
  sheetWebhookUrl: string;
  themeId: ThemeId;
  prizes: Prize[];
  createdAt: string;
  updatedAt: string;
}

export interface SpinLog {
  id: string;
  campaignId: string;
  campaignName: string;
  prizeId: string;
  prizeLabel: string;
  prizeDescription: string;
  prizeIconKey: PrizeIconKey;
  prizeColor: string;
  dailySeq: number;
  displayTitle: string;
  remainingAfterSpin: number | null;
  showInTicker: boolean;
  sheetSyncStatus: SheetSyncStatus;
  sheetSyncError: string | null;
  createdAt: string;
}

export interface PublicTickerItem {
  id: string;
  displayTitle: string;
  prizeLabel: string;
  prizeDescription: string;
  prizeIconKey: PrizeIconKey;
  prizeColor: string;
  timeAgoLabel: string;
  createdAt: string;
}

export interface PublicCampaignItem {
  id: string;
  slug: string;
  tierLabel: string;
  sortOrder: number;
  name: string;
  subtitle: string;
  rulesText: string;
  status: CampaignStatus;
  themeId: ThemeId;
  canDraw: boolean;
  haltReason: DrawHaltReason;
  prizes: Array<{
    id: string;
    sortOrder: number;
    label: string;
    description: string;
    iconKey: PrizeIconKey;
    color: string;
    textColor: string;
    isAvailable: boolean;
    isJackpot: boolean;
  }>;
  recentWins: PublicTickerItem[];
}

export interface KioskHistorySyncState {
  clearedAt: string | null;
  clearedCampaigns: Record<string, string>;
  voidedIds: string[];
}

export interface PublicCampaignPayload {
  campaign: PublicCampaignItem | null;
  kioskCampaigns: PublicCampaignItem[];
  recentWins: PublicTickerItem[];
  storageMode: 'postgres' | 'local-file' | 'unconfigured-vercel';
  requireDeviceAuth: boolean;
  deviceAuthorized: boolean;
  autoReturnToLobby?: boolean;
  lobbyThemeId?: ThemeId;
  historySync?: KioskHistorySyncState;
  appVersion?: string;
}

export interface PrizeInput {
  id?: string;
  sortOrder: number;
  label: string;
  description: string;
  iconKey: PrizeIconKey;
  color: string;
  textColor: string;
  weight: number;
  isUnlimited: boolean;
  totalQty: number;
  remainingQty: number;
  showInTicker: boolean;
  isJackpot?: boolean;
  isFallback?: boolean;
  stockModified?: boolean;
}

export interface CampaignUpsertInput {
  tierLabel?: string;
  sortOrder?: number;
  name: string;
  subtitle: string;
  rulesText: string;
  status: CampaignStatus;
  isActive?: boolean;
  sheetWebhookUrl: string;
  themeId?: ThemeId;
  prizes: PrizeInput[];
}
