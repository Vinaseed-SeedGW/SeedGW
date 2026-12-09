'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { BUG_REPORT_PATH } from '@/features/shell/navigation';
import { LAST_PAGE_STORAGE_KEY } from '../last-page';

/** Ghi trang đang mở vào sessionStorage (chỉ tab này), bỏ qua chính trang Báo lỗi. */
export function LastPageTracker() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  useEffect(() => {
    if (pathname.startsWith(BUG_REPORT_PATH)) return;
    try {
      sessionStorage.setItem(
        LAST_PAGE_STORAGE_KEY,
        `${pathname}${search ? `?${search}` : ''}`.slice(0, 300),
      );
    } catch {
      // Trình duyệt chặn bộ nhớ thì bỏ qua, phiếu chỉ thiếu trang đang mở.
    }
  }, [pathname, search]);
  return null;
}
