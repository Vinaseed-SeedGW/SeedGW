'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { activeNavHref } from '@seedgw/contracts/access';

type DepartmentBreadcrumbProps = {
  /** null: A12 bỏ Hub, chỉ hiện tên trang. */
  departmentName: string | null;
  pages: ReadonlyArray<{ href: string; label: string }>;
};

export function DepartmentBreadcrumb({ departmentName, pages }: DepartmentBreadcrumbProps) {
  const pathname = usePathname();
  const active = activeNavHref(
    pathname,
    pages.map((item) => item.href),
  );
  const page = pages.find((item) => item.href === active);

  if (departmentName === null) return <>{page?.label ?? null}</>;

  return (
    <>
      <Link href="/hub" className="text-brand">
        Hub
      </Link>
      {' / '}
      {departmentName}
      {page ? ` / ${page.label}` : null}
    </>
  );
}
