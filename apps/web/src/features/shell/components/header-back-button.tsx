'use client';

import { usePathname } from 'next/navigation';
import { activeNavHref } from '@seedgw/contracts/access';
import { BackArrowLink } from './back-arrow';
import { useBackTargetOverride } from './back-target';

type HeaderBackButtonProps = {
  /** Trang gốc của bộ phận, dùng khi trang đang mở không thuộc mục menu nào. */
  homeHref: string;
  /** Mọi trang có trên menu và tab mà người dùng mở được. */
  pageHrefs: readonly string[];
};

/**
 * Nút quay lại giống app điện thoại: chỉ hiện ở trang con (chi tiết, sửa, thêm mới, nhập file), đưa về trang
 * menu chứa nó, hoặc về đích riêng trang con đặt bằng BackTarget.
 */
export function HeaderBackButton({ homeHref, pageHrefs }: HeaderBackButtonProps) {
  const pathname = usePathname();
  const override = useBackTargetOverride(pathname);
  if (pathname === homeHref || pageHrefs.includes(pathname)) return null;
  const parent = override ?? activeNavHref(pathname, pageHrefs) ?? homeHref;

  return <BackArrowLink href={parent} className="-mx-1" />;
}
