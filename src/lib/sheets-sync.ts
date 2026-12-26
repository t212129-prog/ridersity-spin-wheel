import { metric } from '@vercel/functions';
import { formatTaipeiDateTime } from './time';
import type { SpinLog } from './types';

export interface SheetSyncResult {
  ok: boolean;
  error?: string;
  spreadsheetName?: string;
  tabName?: string;
  scriptVersion?: number;
}

const scriptVersionCache = new Map<string, number>();

export async function pushSpinToGoogleSheet(
  webhookUrl: string,
  log: SpinLog
): Promise<SheetSyncResult> {
  const trimmed = webhookUrl.trim();
  if (!trimmed) {
    return { ok: false, error: '未設定 Google 試算表同步網址' };
  }

  const startedAt = performance.now();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const payload = {
      action: 'append_spin',
      spinTime: formatTaipeiDateTime(log.createdAt),
      dailyTitle: log.displayTitle,
      campaignName: log.campaignName,
      prizeLabel: log.prizeLabel,
      prizeDescription: log.prizeDescription,
      remainingStock: log.remainingAfterSpin === null ? '無限量' : String(log.remainingAfterSpin),
      spinId: log.id,
    };

    const res = await fetch(trimmed, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      metric('sheets_sync.completed', 1, { outcome: 'http_error' });
      return { ok: false, error: `HTTP ${res.status}` };
    }

    const text = await res.text();
    try {
      const parsed = JSON.parse(text) as {
        ok?: boolean;
        error?: string;
        spreadsheetName?: string;
        tabName?: string;
      };
      if (parsed.ok === false) {
        metric('sheets_sync.completed', 1, { outcome: 'script_error' });
        return { ok: false, error: parsed.error || 'Apps Script 回報寫入失敗' };
      }
      metric('sheets_sync.completed', 1, { outcome: 'success' });
      return {
        ok: true,
        spreadsheetName: parsed.spreadsheetName,
        tabName: parsed.tabName,
      };
    } catch {
      // If GAS returns HTML (e.g. permission set to "Only myself" instead of "Anyone"), warn clearly!
      if (text.includes('<!DOCTYPE html>') || text.includes('accounts.google.com')) {
        metric('sheets_sync.completed', 1, { outcome: 'auth_html_error' });
        return {
          ok: false,
          error: '試算表腳本權限未開放：部署時「誰可以存取」請務必選擇「所有人 (Anyone)」',
        };
      }
      metric('sheets_sync.completed', 1, { outcome: 'success' });
      return { ok: true };
    }
  } catch (err) {
    metric('sheets_sync.completed', 1, { outcome: 'network_error' });
    const message = err instanceof Error ? err.message : '連線逾時或網路異常';
    return { ok: false, error: message };
  } finally {
    metric('sheets_sync.duration_ms', performance.now() - startedAt);
  }
}

export async function testGoogleSheetWebhook(
  webhookUrl: string,
  campaignName: string
): Promise<SheetSyncResult> {
  const trimmed = webhookUrl.trim();
  if (!trimmed) {
    return { ok: false, error: '請先輸入 Google Apps Script 網頁應用程式網址' };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const res = await fetch(trimmed, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'ping',
        campaignName: campaignName || 'RiderSity 騎域門市幸運轉盤',
        spinTime: formatTaipeiDateTime(new Date()),
      }),
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return { ok: false, error: `HTTP 狀態碼 ${res.status}` };
    }

    const text = await res.text();
    if (text.includes('<!DOCTYPE html>') || text.includes('accounts.google.com')) {
      return {
        ok: false,
        error: '偵測到登入畫面：部署 Apps Script 時，「誰可以存取」請選「所有人 (Anyone)」並重新部署',
      };
    }

    const parsed = JSON.parse(text) as {
      ok?: boolean;
      error?: string;
      spreadsheetName?: string;
      tabName?: string;
      scriptVersion?: number;
    };

    if (!parsed.ok) {
      return { ok: false, error: parsed.error || '腳本回傳失敗' };
    }

    if (typeof parsed.scriptVersion === 'number') {
      scriptVersionCache.set(trimmed, parsed.scriptVersion);
    }

    return {
      ok: true,
      spreadsheetName: parsed.spreadsheetName,
      tabName: parsed.tabName,
      scriptVersion: parsed.scriptVersion,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : '無法連線至該網址，請確認網址格式為 /exec 結尾',
    };
  }
}

export async function pushVoidToGoogleSheet(
  webhookUrl: string,
  campaignName: string,
  spinIds: string[]
): Promise<void> {
  const trimmed = webhookUrl.trim();
  if (!trimmed || spinIds.length === 0) return;

  try {
    let version = scriptVersionCache.get(trimmed);
    if (version === undefined) {
      const ping = await testGoogleSheetWebhook(trimmed, campaignName);
      version = ping.scriptVersion ?? 1;
      scriptVersionCache.set(trimmed, version);
    }
    // Guard: v1 scripts lacked `void_spins` branching and would append an empty row
    if (version < 2) return;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    await fetch(trimmed, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'void_spins',
        campaignName,
        spinIds,
      }),
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timeout);
  } catch {
    // Best-effort background annotation
  }
}

export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * RiderSity 騎域幸運轉盤 — Google 雲端試算表即時自動同步腳本 (v2 支援防重複寫入與作廢標註)
 * 使用方式：
 * 1. 開啟一份 Google 試算表 → 點選上方選單「擴充功能」>「Apps Script」
 * 2. 清空原本程式碼，完整貼上本段程式碼並按 Ctrl+S / Cmd+S 儲存
 * 3. 點選右上角「部署」>「新增部署作業」
 * 4. 選取類型：「網頁應用程式」
 *    - 執行身分：「我」
 *    - 誰可以存取：「所有人」(重要！否則伺服器無法自動寫入)
 * 5. 點擊「部署」並授權後，複製產生的「網頁應用程式網址 (.../exec)」貼回轉盤管理後台即可！
 */

function sanitizeSheetName(name) {
  var cleaned = String(name || '預設抽獎活動').replace(/[:\\\\/?*\\[\\]]/g, '_').trim();
  return cleaned.substring(0, 80) || '預設抽獎活動';
}

function ensureCampaignSheet(ss, campaignName) {
  var tabName = sanitizeSheetName(campaignName);
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
  }
  if (sheet.getLastRow() === 0) {
    var headers = ['抽獎時間', '當日編號', '活動名稱', '中獎簡稱', '獎項完整內容', '抽後剩餘庫存', '系統紀錄ID'];
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setBackground('#000000');
    headerRange.setFontColor('#ffffff');
    headerRange.setFontWeight('bold');
  }
  return { sheet: sheet, tabName: tabName };
}

function findRowBySpinId(sheet, spinId) {
  if (!spinId) return -1;
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  var ids = sheet.getRange(2, 7, lastRow - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === String(spinId)) {
      return i + 2;
    }
  }
  return -1;
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var payload = JSON.parse(e.postData.contents || '{}');
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var target = ensureCampaignSheet(ss, payload.campaignName);

    if (payload.action === 'ping') {
      return ContentService
        .createTextOutput(JSON.stringify({
          ok: true,
          scriptVersion: 2,
          spreadsheetName: ss.getName(),
          tabName: target.tabName
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    if (payload.action === 'void_spins' && Array.isArray(payload.spinIds)) {
      var lastRow = target.sheet.getLastRow();
      var marked = 0;
      if (lastRow >= 2) {
        var idSet = {};
        for (var k = 0; k < payload.spinIds.length; k++) {
          idSet[String(payload.spinIds[k])] = true;
        }
        var dataRange = target.sheet.getRange(2, 1, lastRow - 1, 7);
        var rows = dataRange.getValues();
        for (var r = 0; r < rows.length; r++) {
          var rowSpinId = String(rows[r][6] || '');
          if (idSet[rowSpinId]) {
            var rowNum = r + 2;
            var curLabel = String(rows[r][3] || '');
            if (curLabel.indexOf('[已作廢]') !== 0) {
              target.sheet.getRange(rowNum, 4).setValue('[已作廢] ' + curLabel);
            }
            var rowRange = target.sheet.getRange(rowNum, 1, 1, 7);
            rowRange.setFontColor('#888888');
            rowRange.setFontLine('line-through');
            marked++;
          }
        }
      }
      return ContentService
        .createTextOutput(JSON.stringify({
          ok: true,
          scriptVersion: 2,
          markedCount: marked
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Prevent duplicate rows on network retry
    if (payload.spinId && findRowBySpinId(target.sheet, payload.spinId) !== -1) {
      return ContentService
        .createTextOutput(JSON.stringify({
          ok: true,
          scriptVersion: 2,
          deduplicated: true,
          spreadsheetName: ss.getName(),
          tabName: target.tabName
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    target.sheet.appendRow([
      payload.spinTime || '',
      payload.dailyTitle || '',
      payload.campaignName || '',
      payload.prizeLabel || '',
      payload.prizeDescription || '',
      payload.remainingStock || '',
      payload.spinId || ''
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({
        ok: true,
        scriptVersion: 2,
        spreadsheetName: ss.getName(),
        tabName: target.tabName
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({
        ok: false,
        error: String(err)
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
`;
