import 'server-only';
import type { Prisma } from '@prisma/client';
import { escapeLikePattern, normalizeSearchText } from '@seedgw/contracts/text';

/**
 * Ô tìm kiếm của danh sách khớp tài khoản theo mã đăng nhập hoặc họ tên, gõ có dấu hay không dấu
 * đều được, qua cột `search_text` PostgreSQL tự tính.
 */
export function userSearchWhere(q: string): Prisma.UserWhereInput {
  return { searchText: { contains: escapeLikePattern(normalizeSearchText(q)) } };
}
