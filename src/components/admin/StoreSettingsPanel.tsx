'use client';

import React, { useState } from 'react';
import {
  Check,
  Layers,
  Loader2,
  Lock,
  Palette,
  ShieldCheck,
  Tablet,
} from 'lucide-react';
import { AdminSheetsSection } from '@/components/AdminSheetsAndLogs';
import { CustomSelect } from '@/components/CustomSelect';
import { KIOSK_THEME_LIST, getThemeConfig } from '@/lib/themes';
import type { Campaign, LobbyThemeSetting, ThemeId } from '@/lib/types';

interface StoreSettingsPanelProps {
  campaigns: Campaign[];
  requireDeviceAuth: boolean;
  autoReturnToLobby: boolean;
  deviceAuthorized: boolean;
  deviceSettingBusy: boolean;
  onToggleRequireDeviceAuth: () => void;
  onToggleAutoReturnToLobby: () => void;
  onToggleThisDeviceAuth: () => void;
  lobbyThemeSetting: LobbyThemeSetting;
  lobbyThemeBusy: boolean;
  onUpdateLobbyThemeSetting: (next: LobbyThemeSetting) => void;
  applyingThemeAll: boolean;
  syncThemeSlices: boolean;
  onToggleSyncThemeSlices: () => void;
  onApplyThemeToAll: (themeId: ThemeId) => Promise<void>;
  onSheetsAppliedToAll: () => Promise<void>;
  onSheetsUnsavedChange?: (unsaved: boolean) => void;
  onNotify: (msg: string) => void;
  currentPwdInput: string;
  newPwdInput: string;
  confirmPwdInput: string;
  pwdSaving: boolean;
  pwdError: string | null;
  onCurrentPwdChange: (v: string) => void;
  onNewPwdChange: (v: string) => void;
  onConfirmPwdChange: (v: string) => void;
  onChangePassword: (e: React.FormEvent) => void;
}

function InstantBadge() {
  return (
    <span className="inline-flex items-center rounded-full border border-adm-ok/35 bg-adm-ok/12 px-2 py-0.5 text-xs font-medium text-adm-ok whitespace-nowrap shrink-0">
      即時生效
    </span>
  );
}

function SettingSwitch({
  checked,
  disabled,
  onClick,
  ariaLabel,
}: {
  checked: boolean;
  disabled?: boolean;
  onClick: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onClick}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
        checked
          ? 'bg-adm-red border-adm-red'
          : 'bg-adm-raised border-adm-line-strong'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export function StoreSettingsPanel({
  campaigns,
  requireDeviceAuth,
  autoReturnToLobby,
  deviceAuthorized,
  deviceSettingBusy,
  onToggleRequireDeviceAuth,
  onToggleAutoReturnToLobby,
  onToggleThisDeviceAuth,
  lobbyThemeSetting,
  lobbyThemeBusy,
  onUpdateLobbyThemeSetting,
  applyingThemeAll,
  syncThemeSlices,
  onToggleSyncThemeSlices,
  onApplyThemeToAll,
  onSheetsAppliedToAll,
  onSheetsUnsavedChange,
  onNotify,
  currentPwdInput,
  newPwdInput,
  confirmPwdInput,
  pwdSaving,
  pwdError,
  onCurrentPwdChange,
  onNewPwdChange,
  onConfirmPwdChange,
  onChangePassword,
}: StoreSettingsPanelProps) {
  const [bulkThemeId, setBulkThemeId] = useState<ThemeId>(
    campaigns[0]?.themeId ?? 'classic'
  );
  const lobbyMode: 'auto' | 'manual' =
    lobbyThemeSetting === 'auto' ? 'auto' : 'manual';
  const activeManualLobbyTheme: ThemeId =
    lobbyThemeSetting === 'auto'
      ? campaigns[0]?.themeId ?? 'classic'
      : lobbyThemeSetting;

  const handleConfirmBulkApply = async () => {
    const themeName = getThemeConfig(bulkThemeId).name;
    if (
      !confirm(
        `將覆蓋全部 ${campaigns.length} 檔活動的主題為「${themeName}」${
          syncThemeSlices ? '（含扇形配色）' : ''
        }，確定嗎？`
      )
    ) {
      return;
    }
    await onApplyThemeToAll(bulkThemeId);
  };

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-adm-fg">門市設定</h2>
        <span className="text-xs text-adm-muted">所有設定適用全店活動檔期</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 1. 櫃檯平板 */}
        <section className="rounded-2xl border border-adm-line bg-adm-card p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-adm-fg whitespace-nowrap">
              <Tablet className="w-4 h-4 text-adm-muted shrink-0" />
              <span>櫃檯平板</span>
            </h3>
            <InstantBadge />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-adm-fg">設備鎖</div>
              <div className="text-xs text-adm-muted mt-0.5">
                開啟後僅允許已授權的裝置啟動轉盤
              </div>
            </div>
            <SettingSwitch
              checked={requireDeviceAuth}
              disabled={deviceSettingBusy}
              onClick={onToggleRequireDeviceAuth}
              ariaLabel="設備鎖開關"
            />
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-adm-line pt-3.5">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-adm-fg">
                核銷後自動回滿額選單
              </div>
              <div className="text-xs text-adm-muted mt-0.5">
                避免下一位客人誤抽錯滿額級距
              </div>
            </div>
            <SettingSwitch
              checked={autoReturnToLobby}
              disabled={deviceSettingBusy}
              onClick={onToggleAutoReturnToLobby}
              ariaLabel="核銷後自動回滿額選單"
            />
          </div>

          <div className="border-t border-adm-line pt-3.5 space-y-2">
            <button
              type="button"
              disabled={deviceSettingBusy}
              onClick={onToggleThisDeviceAuth}
              className={`w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition disabled:opacity-50 ${
                deviceAuthorized
                  ? 'border-adm-ok/40 bg-adm-ok/12 text-adm-ok hover:bg-adm-ok/20'
                  : 'border-adm-line-strong bg-adm-raised text-adm-fg hover:bg-adm-hover'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{deviceAuthorized ? '取消本機授權' : '授權本機為櫃檯機'}</span>
            </button>
            {requireDeviceAuth && !deviceAuthorized && (
              <p className="text-xs text-adm-warn">
                目前已開啟設備鎖，但這台裝置尚未授權為櫃檯機。
              </p>
            )}
          </div>
        </section>

        {/* 2. 滿額選單大廳主題 */}
        <section className="rounded-2xl border border-adm-line bg-adm-card p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-adm-fg whitespace-nowrap">
              <Palette className="w-4 h-4 text-adm-muted shrink-0" />
              <span>滿額選單大廳主題</span>
            </h3>
            <InstantBadge />
          </div>

          <div className="inline-flex w-full rounded-lg border border-adm-line-strong bg-adm-sunken p-0.5">
            <button
              type="button"
              disabled={lobbyThemeBusy}
              onClick={() => onUpdateLobbyThemeSetting('auto')}
              className={`flex-1 rounded-md py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                lobbyMode === 'auto'
                  ? 'bg-adm-red text-white'
                  : 'text-adm-muted hover:text-adm-fg'
              }`}
            >
              自動跟隨首檔
            </button>
            <button
              type="button"
              disabled={lobbyThemeBusy}
              onClick={() => onUpdateLobbyThemeSetting(activeManualLobbyTheme)}
              className={`flex-1 rounded-md py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                lobbyMode === 'manual'
                  ? 'bg-adm-red text-white'
                  : 'text-adm-muted hover:text-adm-fg'
              }`}
            >
              手動指定
            </button>
          </div>

          <div
            className={`grid grid-cols-2 sm:grid-cols-4 gap-2 ${
              lobbyMode === 'auto' ? 'opacity-45 pointer-events-none' : ''
            }`}
          >
            {KIOSK_THEME_LIST.map((t) => {
              const selected =
                lobbyMode === 'manual' && lobbyThemeSetting === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={lobbyThemeBusy}
                  onClick={() => onUpdateLobbyThemeSetting(t.id)}
                  className="rounded-lg border px-2 py-2 text-left transition cursor-pointer bg-[#141413] text-[#f2efe9] hover:border-[#55524c]"
                  style={{
                    borderColor: selected ? t.accent.hi : '#2a2926',
                    boxShadow: selected ? `0 0 12px ${t.accent.glow}` : undefined,
                  }}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: t.accent.hi }}
                      />
                      <span className="text-xs font-bold truncate">{t.name}</span>
                    </span>
                    {selected && (
                      <Check
                        className="w-3 h-3 shrink-0"
                        style={{ color: t.accent.hi }}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. 全館一鍵換膚 */}
        <section className="rounded-2xl border border-adm-line bg-adm-card p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-adm-fg whitespace-nowrap">
              <Layers className="w-4 h-4 text-adm-muted shrink-0" />
              <span>全館一鍵換膚</span>
            </h3>
            <InstantBadge />
          </div>

          <p className="text-xs text-adm-muted leading-relaxed">
            一次將全部 {campaigns.length} 檔活動切換為指定主題。
          </p>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-adm-line bg-adm-sunken px-3 py-2.5">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-adm-fg">
                連同扇形配色一併換膚
              </div>
              <div className="text-xs text-adm-muted mt-0.5">
                {syncThemeSlices
                  ? '一併套用該主題推薦扇形底色與字色'
                  : '僅更換舞台外觀，保留各檔現有扇形色'}
              </div>
            </div>
            <SettingSwitch
              checked={syncThemeSlices}
              disabled={applyingThemeAll}
              onClick={onToggleSyncThemeSlices}
              ariaLabel="連同扇形配色一併換膚"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <CustomSelect
              value={bulkThemeId}
              onChange={(val) => setBulkThemeId(val as ThemeId)}
              className="flex-1 min-w-0"
              size="sm"
              options={KIOSK_THEME_LIST.map((t) => ({
                value: t.id,
                label: `${t.name}（${t.occasion}）`,
                icon: (
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: t.accent.hi }}
                  />
                ),
              }))}
            />
            <button
              type="button"
              disabled={applyingThemeAll || campaigns.length === 0}
              onClick={handleConfirmBulkApply}
              className="h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-adm-red hover:bg-adm-red-hover disabled:opacity-50 px-3.5 text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer transition"
            >
              {applyingThemeAll && (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              )}
              <span>套用到所有檔期</span>
            </button>
          </div>
        </section>

        {/* 4. 管理員密碼 */}
        <section className="rounded-2xl border border-adm-line bg-adm-card p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-adm-fg whitespace-nowrap">
              <Lock className="w-4 h-4 text-adm-muted shrink-0" />
              <span>管理員密碼</span>
            </h3>
            <InstantBadge />
          </div>

          <form onSubmit={onChangePassword} className="space-y-2.5">
            <input
              type="password"
              value={currentPwdInput}
              onChange={(e) => onCurrentPwdChange(e.target.value)}
              placeholder="目前管理員密碼"
              className="h-9 w-full rounded-lg border border-adm-line-strong bg-adm-sunken px-3 text-xs text-adm-fg placeholder:text-adm-subtle focus:border-adm-red focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="password"
                value={newPwdInput}
                onChange={(e) => onNewPwdChange(e.target.value)}
                placeholder="新密碼（至少 4 碼）"
                className="h-9 w-full rounded-lg border border-adm-line-strong bg-adm-sunken px-3 text-xs text-adm-fg placeholder:text-adm-subtle focus:border-adm-red focus:outline-none"
              />
              <input
                type="password"
                value={confirmPwdInput}
                onChange={(e) => onConfirmPwdChange(e.target.value)}
                placeholder="再次確認新密碼"
                className="h-9 w-full rounded-lg border border-adm-line-strong bg-adm-sunken px-3 text-xs text-adm-fg placeholder:text-adm-subtle focus:border-adm-red focus:outline-none"
              />
            </div>

            {pwdError && (
              <p className="text-xs font-medium text-adm-danger">{pwdError}</p>
            )}

            <button
              type="submit"
              disabled={pwdSaving}
              className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-adm-line-strong bg-adm-raised hover:bg-adm-hover disabled:opacity-50 px-3 text-xs font-semibold text-adm-fg whitespace-nowrap cursor-pointer transition"
            >
              {pwdSaving && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
              <span>修改密碼</span>
            </button>
          </form>
        </section>

        {/* 5. Google 試算表同步 (full width) */}
        <div className="md:col-span-2">
          <AdminSheetsSection
            campaigns={campaigns}
            onAppliedToAll={onSheetsAppliedToAll}
            onUnsavedChange={onSheetsUnsavedChange}
            onNotify={onNotify}
          />
        </div>
      </div>
    </div>
  );
}
