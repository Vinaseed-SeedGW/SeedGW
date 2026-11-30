import { canAccessPath } from '@seedgw/contracts/access';
import { DEPARTMENTS } from '@seedgw/contracts/departments';
import type { SearchPage } from '@seedgw/contracts/search';
import { DEPARTMENT_NAV, navItemPages } from './navigation';

const PROPOSALS_PAGE: SearchPage = {
  href: '/kinh-doanh/dai-ly/de-xuat',
  label: 'Đại lý đề xuất',
  section: 'Kinh doanh',
};

/** Các trang người dùng mở được, để ô tìm nhanh gợi ý cả trang lẫn dữ liệu (D3). */
export function listSearchPages(permissions: ReadonlySet<string>): SearchPage[] {
  const pages: SearchPage[] = [
    { href: '/hub', label: 'Hub', section: 'Chung' },
    // Trang cá nhân, ai đăng nhập cũng mở được.
    { href: '/dong-y-cua-toi', label: 'Đồng ý của tôi', section: 'Chung' },
    { href: '/kiem-chung-dong-y', label: 'Kiểm chứng đồng ý', section: 'Chung' },
  ];
  if (canAccessPath(permissions, '/tong-quan')) {
    pages.push({ href: '/tong-quan', label: 'Tổng quan điều hành', section: 'Chung' });
  }
  for (const department of DEPARTMENTS) {
    for (const group of DEPARTMENT_NAV[department.slug]) {
      // Gồm cả tab trong trang (ví dụ Đại lý trùng ở Quản trị, Đại lý) để vẫn tìm nhanh được.
      for (const page of group.items.flatMap(navItemPages)) {
        if (canAccessPath(permissions, page.href)) {
          pages.push({ href: page.href, label: page.label, section: department.name });
        }
      }
    }
  }
  // Trang con không có trên menu nhưng hay cần mở nhanh.
  if (canAccessPath(permissions, PROPOSALS_PAGE.href)) pages.push(PROPOSALS_PAGE);
  return pages;
}
