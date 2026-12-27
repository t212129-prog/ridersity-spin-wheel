'use client';

import React from 'react';
import {
  BarChart3,
  Layers,
  LogOut,
  Moon,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { RidersityLogo } from '@/components/RidersityLogo';

export type AdminSection = 'campaigns' | 'ops' | 'settings';
export type AdminSkin = 'dark' | 'light';

interface AdminShellProps {
  section: AdminSection;
  onSectionChange: (next: AdminSection) => void;
  campaignsDirty: boolean;
  settingsDirty?: boolean;
  skin: AdminSkin;
  onToggleSkin: () => void;
  kioskLink: React.ReactNode;
  mobileKioskLink: React.ReactNode;
  onLogout: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  key: AdminSection;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'campaigns', label: '活動檔期', Icon: Layers },
  { key: 'ops', label: '今日營運', Icon: BarChart3 },
  { key: 'settings', label: '門市設定', Icon: SlidersHorizontal },
];

export function AdminShell({
  section,
  onSectionChange,
  campaignsDirty,
  settingsDirty = false,
  skin,
  onToggleSkin,
  kioskLink,
  mobileKioskLink,
  onLogout,
  children,
}: AdminShellProps) {
  const isLight = skin === 'light';
  const SkinIcon = isLight ? Moon : Sun;
  const skinLabel = isLight ? '深色' : '淺色';

  return (
    <div
      className="RS-admin min-h-dvh bg-adm-bg text-adm-fg flex flex-col md:flex-row"
      data-skin={skin}
    >
      {/* Desktop / Tablet Left Sidebar (>= 768px) */}
      <aside className="hidden md:flex md:w-[220px] md:shrink-0 md:sticky md:top-0 md:h-dvh bg-adm-side border-r border-adm-line flex-col justify-between p-3.5 z-30">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-1.5 pt-1 min-w-0">
            <div className="min-w-0 flex flex-col">
              <RidersityLogo
                height={38}
                tone={isLight ? 'on-light' : 'on-dark'}
              />
              <span className="text-[11px] font-medium text-adm-muted mt-1.5 whitespace-nowrap">
                轉盤管理後台
              </span>
            </div>
          </div>

          <nav className="space-y-1" aria-label="後台主選單">
            {NAV_ITEMS.map(({ key, label, Icon }) => {
              const active = section === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSectionChange(key)}
                  className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap cursor-pointer transition-colors border ${
                    active
                      ? 'bg-adm-red/12 border-adm-red/35 text-adm-fg font-semibold'
                      : 'border-transparent text-adm-muted hover:bg-adm-hover hover:text-adm-fg'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-adm-danger' : 'text-adm-subtle'
                      }`}
                    />
                    <span className="whitespace-nowrap">{label}</span>
                  </span>
                  {((key === 'campaigns' && campaignsDirty) ||
                    (key === 'settings' && settingsDirty)) && (
                    <span
                      className="w-2 h-2 rounded-full bg-adm-red shrink-0"
                      title="尚有未儲存變更"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-1.5 border-t border-adm-line pt-3">
          {kioskLink}
          <button
            type="button"
            onClick={onToggleSkin}
            className="w-full flex items-center gap-2 rounded-xl border border-adm-line bg-adm-raised hover:bg-adm-hover px-3 py-2 text-xs font-medium text-adm-fg2 hover:text-adm-fg whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <SkinIcon className="w-4 h-4 shrink-0 text-adm-muted" />
            <span className="whitespace-nowrap">{skinLabel}</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-adm-muted hover:bg-adm-hover hover:text-adm-fg whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">登出</span>
          </button>
        </div>
      </aside>

      {/* Mobile Thin Top Bar (< 768px) */}
      <header className="md:hidden sticky top-0 z-30 h-12 bg-adm-side/95 backdrop-blur border-b border-adm-line px-3 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <RidersityLogo
            height={26}
            tone={isLight ? 'on-light' : 'on-dark'}
          />
          <span className="text-xs font-bold text-adm-muted truncate">轉盤後台</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleSkin}
            aria-label={`切換為${skinLabel}模式`}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-adm-line bg-adm-raised text-adm-fg2 cursor-pointer"
          >
            <SkinIcon className="w-4 h-4" />
          </button>
          {mobileKioskLink}
          <button
            type="button"
            onClick={onLogout}
            aria-label="登出後台"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-adm-line bg-adm-raised text-adm-muted cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">{children}</main>

      {/* Mobile Fixed 3-Tab Bottom Bar (< 768px) */}
      <nav
        aria-label="手機版後台導覽"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-adm-side/95 backdrop-blur border-t border-adm-line grid grid-cols-3 pb-[env(safe-area-inset-bottom)]"
      >
        {NAV_ITEMS.map(({ key, label, Icon }) => {
          const active = section === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSectionChange(key)}
              className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                active ? 'text-adm-red font-semibold' : 'text-adm-muted'
              }`}
            >
              <span className="relative inline-flex">
                <Icon className="w-4 h-4 shrink-0" />
                {((key === 'campaigns' && campaignsDirty) ||
                  (key === 'settings' && settingsDirty)) && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-adm-red" />
                )}
              </span>
              <span className="whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
