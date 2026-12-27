import type React from 'react';

export const KIOSK_SYNC_CHANNEL = 'ridersity_kiosk_sync';
export const KIOSK_SYNC_STORAGE_KEY = 'rs_admin_sync_ping';

export const KIOSK_MAIN_WINDOW_NAME = 'ridersity_kiosk_main';
export const ADMIN_MAIN_WINDOW_NAME = 'ridersity_admin_main';
export const KIOSK_PREVIEW_WINDOW_NAME = 'ridersity_kiosk_preview';

export function getAppBuildVersion(): string {
  return (
    process.env.VERCEL_DEPLOYMENT_ID ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.NEXT_PUBLIC_APP_BUILD_ID ||
    'dev'
  );
}

export function broadcastAdminFocusCampaign(campaignId: string): void {
  if (typeof window === 'undefined' || !campaignId) return;
  try {
    window.localStorage.setItem(
      'rs_admin_focus_campaign',
      JSON.stringify({ campaignId, ts: Date.now() })
    );
  } catch {
    // Ignore storage errors
  }
  try {
    if ('BroadcastChannel' in window) {
      const bc = new BroadcastChannel(KIOSK_SYNC_CHANNEL);
      bc.postMessage({ type: 'FOCUS_CAMPAIGN', campaignId, ts: Date.now() });
      bc.close();
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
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

function activateExistingSameOriginTab(
  targetWin: Window,
  url: string,
  windowName: string,
  matchPathname?: (pathname: string) => boolean
): boolean {
  try {
    if (targetWin.closed) return false;
    if (targetWin.location.origin !== window.location.origin) return false;

    if (!targetWin.name) {
      targetWin.name = windowName;
    }
    const activeName = targetWin.name;
    const currentPath = targetWin.location.pathname;
    const isOnTargetPath = !matchPathname || matchPathname(currentPath);

    if (!isOnTargetPath) {
      if (activeName) {
        window.open(url, activeName);
      } else {
        targetWin.location.href = url;
      }
    } else if (activeName) {
      // HTML Standard + Safari WebKit tab-focus activation:
      // Calling window.open('', existingName) on a confirmed-open window in the
      // same browsing context group switches active tab focus in Safari & Chrome
      // without reloading or navigating the existing tab.
      window.open('', activeName);
    }

    targetWin.focus();
    return true;
  } catch {
    return false;
  }
}

/**
 * Reuses and focuses an already-open sibling tab (`window.opener`, cached `winRef`,
 * or named browsing context `windowName`) instead of spawning duplicate tabs.
 * Returns `true` if handled via tab focus/open, or `false` if blocked so caller can fall back.
 */
export function focusOrOpenSiblingTab(options: {
  url: string;
  windowName: string;
  winRef?: React.MutableRefObject<Window | null>;
  matchPathname?: (pathname: string) => boolean;
}): boolean {
  if (typeof window === 'undefined') return false;
  const { url, windowName, winRef, matchPathname } = options;

  // 1. If this tab was opened from the target tab (e.g. Kiosk -> Admin via gear icon),
  //    jump straight back to `window.opener` without reloading or spawning a tab.
  try {
    const openerWin = window.opener as Window | null;
    if (openerWin && !openerWin.closed) {
      if (
        openerWin.location.origin === window.location.origin &&
        (!matchPathname || matchPathname(openerWin.location.pathname))
      ) {
        if (activateExistingSameOriginTab(openerWin, url, windowName, matchPathname)) {
          return true;
        }
      }
    }
  } catch {
    // Ignore cross-origin opener access errors
  }

  // 2. If this tab previously opened the sibling tab, jump straight back to it
  //    without reloading (unless the requested path changed, e.g. a different preview slug).
  if (winRef?.current && !winRef.current.closed) {
    if (activateExistingSameOriginTab(winRef.current, url, windowName, matchPathname)) {
      return true;
    }
  }

  // 3. Otherwise reuse a named window in the browsing context group or open a single named tab.
  const opened = window.open(url, windowName);
  if (opened) {
    if (winRef) {
      winRef.current = opened;
    }
    opened.focus();
    return true;
  }

  return false;
}

/**
 * Synchronously reserves or focuses a named sibling tab inside a click handler
 * (avoiding Safari/iPadOS popup blockers) before awaiting an async save.
 */
export function reserveOrFocusSiblingTab(options: {
  windowName: string;
  winRef?: React.MutableRefObject<Window | null>;
  matchPathname?: (pathname: string) => boolean;
  loadingText?: string;
}): { win: Window | null; isBlankNewTab: boolean } {
  if (typeof window === 'undefined') {
    return { win: null, isBlankNewTab: false };
  }
  const { windowName, winRef, matchPathname, loadingText } = options;

  try {
    const openerWin = window.opener as Window | null;
    if (
      openerWin &&
      !openerWin.closed &&
      openerWin.location.origin === window.location.origin &&
      (!matchPathname || matchPathname(openerWin.location.pathname))
    ) {
      if (!openerWin.name) openerWin.name = windowName;
      window.open('', openerWin.name);
      openerWin.focus();
      return { win: openerWin, isBlankNewTab: false };
    }
  } catch {
    // Ignore cross-origin opener errors
  }

  if (winRef?.current && !winRef.current.closed) {
    try {
      if (winRef.current.location.origin === window.location.origin) {
        if (!winRef.current.name) winRef.current.name = windowName;
        window.open('', winRef.current.name);
        winRef.current.focus();
        const isBlank = winRef.current.location.href === 'about:blank';
        return { win: winRef.current, isBlankNewTab: isBlank };
      }
    } catch {
      // Fall through to named window.open
    }
  }

  const opened = window.open('', windowName);
  if (opened) {
    if (winRef) {
      winRef.current = opened;
    }
    opened.focus();
    let isBlank = false;
    try {
      isBlank = opened.location.href === 'about:blank';
      if (isBlank && loadingText && opened.document?.body) {
        opened.document.title = loadingText;
        opened.document.body.style.cssText =
          'margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#141413;color:#d4d0c8;font:600 14px/1.5 system-ui,-apple-system,sans-serif;';
        opened.document.body.textContent = loadingText;
      }
    } catch {
      // Ignore document access issues
    }
    return { win: opened, isBlankNewTab: isBlank };
  }

  return { win: null, isBlankNewTab: false };
}
