import { metric } from '@vercel/functions';
import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import {
  deleteCampaign,
  moveCampaignOrder,
  toggleCampaignKioskActive,
  updateCampaign,
} from '@/lib/db';
import type { CampaignUpsertInput } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '未授權存取' }, { status: 401 });
  }
  try {
    const { id } = await params;
    const input = (await request.json()) as CampaignUpsertInput;
    if (!Array.isArray(input.prizes) || input.prizes.length < 2) {
      return NextResponse.json({ error: '轉盤至少需保留 2 個獎項' }, { status: 400 });
    }
    const updated = await updateCampaign(id, input);
    metric('admin.campaign_saved', 1, {
      theme: updated.themeId,
      outcome: 'success',
    });
    return NextResponse.json({ campaign: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '儲存活動失敗' },
      { status: 400 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '未授權存取' }, { status: 401 });
  }
  try {
    const { id } = await params;
    const body = (await request.json()) as {
      action?: 'toggle_kiosk' | 'move_order';
      isActive?: boolean;
      direction?: -1 | 1;
    };

    if (body.action === 'toggle_kiosk') {
      await toggleCampaignKioskActive(id, Boolean(body.isActive));
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'move_order' && (body.direction === -1 || body.direction === 1)) {
      await moveCampaignOrder(id, body.direction);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: '未知的操作指令' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '更新活動狀態失敗' },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '未授權存取' }, { status: 401 });
  }
  try {
    const { id } = await params;
    await deleteCampaign(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '刪除活動失敗' },
      { status: 400 }
    );
  }
}
