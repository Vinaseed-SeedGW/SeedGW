'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { activeNavHref } from '@seedgw/contracts/access';

type HeaderBackButtonProps = {
  /** Trang gốc của bộ phận, dùng khi trang đang mở không thuộc mục menu nào. */
  homeHref: string;
  /** Mọi trang có trên menu và tab mà người dùng mở được. */
  pageHrefs: readonly string[];
};

/**
 * Nút quay lại giống app điện thoại: chỉ hiện ở trang con (chi tiết, sửa, thêm mới), đưa về trang menu chứa
 * nó. Mũi tên vẽ bằng nét viền xoay 45 độ vì font thương hiệu không có ký tự mũi tên (BRAND.md §2).
 */
export function HeaderBackButton({ homeHref, pageHrefs }: HeaderBackButtonProps) {
  const pathname = usePathname();
  if (pathname === homeHref || pageHrefs.includes(pathname)) return null;
  const parent = activeNavHref(pathname, pageHrefs) ?? homeHref;

  return (
    <Link
      href={parent}
      aria-label="Quay lại"
      title="Quay lại"
      className="-mx-1 inline-flex size-9 flex-none items-center justify-center rounded-full hover:bg-brand-soft"
    >
      <span
        aria-hidden
        className="ml-1 size-3 rotate-45 border-b-[2.5px] border-l-[2.5px] border-brand"
      />
    </Link>
  );
}
