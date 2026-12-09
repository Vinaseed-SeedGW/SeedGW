import type { Metadata } from 'next';
import Link from 'next/link';
import { AppFooter } from '@seedgw/ui/app-footer';
import { Logo } from '@seedgw/ui/logo';
import { MAIN_CONTENT_ID, SkipLink } from '@seedgw/ui/skip-link';
import { DEFAULT_LANDING_PATH } from '@seedgw/contracts/landing';

export const metadata: Metadata = { title: 'Không có quyền' };

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center outline-none"
      >
        <Logo variant="color" size="l" />
        <h1 className="mt-4 text-2xl font-bold text-brand">
          Bạn không có quyền truy cập trang này
        </h1>
        <p className="text-text-muted">
          Nếu cần sử dụng chức năng này, vui lòng liên hệ quản trị hệ thống.
        </p>
        <Link href={DEFAULT_LANDING_PATH} className="font-bold text-brand">
          Về trang Check-in
        </Link>
      </main>
      <AppFooter variant="full" />
    </div>
  );
}
