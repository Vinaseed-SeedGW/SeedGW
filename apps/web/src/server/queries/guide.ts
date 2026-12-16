import 'server-only';
import type { GuideId } from '@seedgw/contracts/guide';
import { requireUser } from '@/server/auth/current-user';
import { listSeenGuides } from '@/server/services/guide-views';

/**
 * Danh sách hướng dẫn đã tự hiện cho tài khoản đang đăng nhập. Lỗi thì trả null: giao diện coi như không biết
 * và không tự mở, để hướng dẫn không bao giờ hiện lại ngoài ý muốn (người dùng vẫn tự mở được bằng nút).
 */
export async function getSeenGuides(): Promise<GuideId[] | null> {
  const user = await requireUser();
  try {
    return await listSeenGuides(user.id);
  } catch {
    return null;
  }
}
