import { NextResponse } from 'next/server';
import { markGuideSeenInput } from '@seedgw/contracts/guide';
import { mobileRoute, requireMobileUser } from '@/server/auth/mobile';
import { readJson } from '@/server/auth/mobile-request';
import { markGuidesSeen } from '@/server/services/guide-views';

// App ghi nhận hướng dẫn đã tự hiện (16/12/2026), để cài lại app hay đổi máy cũng không tự hiện lại.
export const POST = mobileRoute(async (request: Request) => {
  const user = await requireMobileUser(request);
  const input = await readJson(request, markGuideSeenInput);
  await markGuidesSeen(user.id, [input.guideId]);
  return NextResponse.json({ ok: true });
});
