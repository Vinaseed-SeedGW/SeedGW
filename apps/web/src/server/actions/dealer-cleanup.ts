'use server';

import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import type { ActionResult } from '@seedgw/contracts/common';
import {
  DUPLICATE_TAB_LABEL,
  dismissDuplicateInput,
  mergeDealersInput,
} from '@seedgw/contracts/dealer-cleanup';
import { toActionError, validationError } from '@/server/auth/action-error';
import { assertCan } from '@/server/auth/can';
import { requireUser, type CurrentUser } from '@/server/auth/current-user';
import { getClientIp, writeAuditMany } from '@/server/services/audit';
import { dismissDuplicate, mergeDealers } from '@/server/services/dealer-cleanup';

async function start(): Promise<CurrentUser> {
  const user = await requireUser();
  assertCan(user, 'admin.dealer.cleanup');
  return user;
}

export async function mergeDealersAction(raw: unknown): Promise<ActionResult<{ merged: number }>> {
  try {
    const user = await start();
    const parsed = mergeDealersInput.safeParse(raw);
    if (!parsed.success) return validationError(parsed.error);
    const [outcomes, ip] = await Promise.all([mergeDealers(user.id, parsed.data), getClientIp()]);
    after(() =>
      writeAuditMany(
        outcomes.map((outcome) => ({
          actor: user,
          action: 'dealer.merge' as const,
          entityType: 'Dealer' as const,
          entityId: outcome.id,
          entityLabel: outcome.label,
          changes: outcome.changes,
          ip,
        })),
      ),
    );
    revalidatePath('/quan-tri/diem-check-in', 'layout');
    return { ok: true, data: { merged: outcomes.length - 1 } };
  } catch (error) {
    return toActionError(error);
  }
}

export async function dismissDuplicateAction(raw: unknown): Promise<ActionResult<null>> {
  try {
    const user = await start();
    const parsed = dismissDuplicateInput.safeParse(raw);
    if (!parsed.success) return validationError(parsed.error);
    const [, ip] = await Promise.all([dismissDuplicate(user.id, parsed.data), getClientIp()]);
    const tabLabel =
      parsed.data.kind === 'NEARBY'
        ? DUPLICATE_TAB_LABEL['gan-nhau']
        : DUPLICATE_TAB_LABEL['cung-ten-dia-chi'];
    after(() =>
      writeAuditMany([
        {
          actor: user,
          action: 'dealer.duplicate-dismiss',
          entityType: 'Dealer',
          entityId: user.id,
          entityLabel: tabLabel,
          changes: {
            'Nhóm nghi trùng': { before: null, after: `${tabLabel}, không phải điểm trùng` },
          },
          ip,
        },
      ]),
    );
    revalidatePath('/quan-tri/diem-check-in/trung');
    return { ok: true, data: null };
  } catch (error) {
    return toActionError(error);
  }
}
