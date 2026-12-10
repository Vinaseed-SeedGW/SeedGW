import { canAccessPath } from '@seedgw/contracts/access';
import { DEPARTMENTS } from '@seedgw/contracts/departments';
import type { SearchPage } from '@seedgw/contracts/search';
import { allNavPages } from './navigation';

/** Các trang người dùng mở được, để ô tìm nhanh gợi ý cả trang lẫn dữ liệu (D3). */
export function listSearchPages(permissions: ReadonlySet<string>): SearchPage[] {
  const pages: SearchPage[] = [
    // Trang cá nhân, ai đăng nhập cũng mở được.
    { href: '/dong-y-cua-toi', label: 'Đồng ý của tôi', section: 'Chung' },
    { href: '/kiem-chung-dong-y', label: 'Kiểm chứng đồng ý', section: 'Chung' },
  ];
  if (canAccessPath(permissions, '/dashboard')) {
    pages.push({ href: '/dashboard', label: 'Dashboard', section: 'Chung' });
  }
  // Gồm cả trang trong menu thả xuống (ví dụ Điểm trùng ở Quản trị, Điểm check-in) để vẫn tìm nhanh được.
  for (const page of allNavPages()) {
    const department = DEPARTMENTS.find((item) => page.href.startsWith(`/${item.slug}/`));
    if (department && canAccessPath(permissions, page.href)) {
      pages.push({ href: page.href, label: page.label, section: department.name });
    }
  }
  return pages;
}
