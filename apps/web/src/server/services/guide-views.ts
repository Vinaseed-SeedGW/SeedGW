import 'server-only';
import { guideId, type GuideId } from '@seedgw/contracts/guide';
import { db } from '@seedgw/db/client';

// Hướng dẫn tương tác luôn theo đúng tài khoản đang đăng nhập, không theo phạm vi vai trò.
// Không ghi nhật ký vì không đổi dữ liệu nghiệp vụ.

export async function listSeenGuides(userId: string): Promise<GuideId[]> {
  const rows = await db.guideView.findMany({ where: { userId }, select: { guideId: true } });
  return rows.flatMap((row) => {
    const parsed = guideId.safeParse(row.guideId);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Ghi đã xem, gọi lại nhiều lần vẫn chỉ một dòng. */
export async function markGuidesSeen(userId: string, ids: readonly GuideId[]): Promise<void> {
  if (ids.length === 0) return;
  await db.guideView.createMany({
    data: ids.map((id) => ({ userId, guideId: id })),
    skipDuplicates: true,
  });
}

export async function hasSeenGuide(userId: string, id: GuideId): Promise<boolean> {
  const row = await db.guideView.findUnique({
    where: { userId_guideId: { userId, guideId: id } },
    select: { id: true },
  });
  return row !== null;
}
