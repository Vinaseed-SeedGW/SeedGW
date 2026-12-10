'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { SUPPORT_PATH } from '@seedgw/contracts/landing';
import { LAST_PAGE_STORAGE_KEY } from '../last-page';

/** Ghi trang đang mở vào sessionStorage (chỉ tab này), bỏ qua chính trang Hỗ trợ. */
export function LastPageTracker() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  useEffect(() => {
    if (pathname.startsWith(SUPPORT_PATH)) return;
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
