import { Layers } from 'lucide-react';
import Link from 'next/link';
import { isSystemAdmin } from '@seedgw/contracts/access';
import { getCurrentUser } from '@/server/auth/current-user';

/** Nút mở danh mục tính năng đã làm và đang ẩn; chỉ hiển thị cho vai trò Quản trị hệ thống. */
export async function SystemFeaturesButton() {
  const user = await getCurrentUser();
  if (!user || !isSystemAdmin(user.roleCodes, user.permissions)) return null;

  return (
    <Link
      href="/quan-tri/tinh-nang"
      aria-label="Tính năng hệ thống"
      title="Xem tính năng đã làm và tính năng bị ẩn"
      className="inline-flex h-9 flex-none items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-sm font-bold text-text-muted hover:border-brand hover:bg-brand-soft hover:text-brand focus-visible:outline-2 focus-visible:outline-brand"
    >
      <Layers size={18} aria-hidden />
      <span className="hidden lg:inline">Tính năng</span>
    </Link>
  );
}
