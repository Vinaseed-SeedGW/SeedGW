'use server';

import type { ActionResult } from '@seedgw/contracts/common';
import { markGuideSeenInput } from '@seedgw/contracts/guide';
import { toActionError, validationError } from '@/server/auth/action-error';
import { requireUser } from '@/server/auth/current-user';
import { markGuidesSeen } from '@/server/services/guide-views';

/** Ghi nhận hướng dẫn đã tự hiện cho chính mình. Đang xem dưới tên người khác thì không ghi. */
export async function markGuideSeenAction(raw: unknown): Promise<ActionResult<null>> {
  try {
    const user = await requireUser();
    const parsed = markGuideSeenInput.safeParse(raw);
    if (!parsed.success) return validationError(parsed.error);
    if (!user.impersonator) await markGuidesSeen(user.id, [parsed.data.guideId]);
    return { ok: true, data: null };
  } catch (error) {
    return toActionError(error);
  }
}
