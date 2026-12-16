import { ArrowLeft, ShieldAlert } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { DEFAULT_LANDING_PATH } from '@seedgw/contracts/landing';
import { AppFooter } from '@seedgw/ui/app-footer';
import { SeedGwLogo } from '@seedgw/ui/logo';
import { MAIN_CONTENT_ID, SkipLink } from '@seedgw/ui/skip-link';

export const metadata: Metadata = { title: 'Không có quyền' };

export default function ForbiddenPage() {
  return (
    <div className="app-shell">
      <SkipLink />
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="tech-grid-canvas flex flex-1 flex-col items-center justify-center p-6 text-center outline-none"
      >
        <div className="tech-panel tech-reveal flex w-full max-w-md flex-col items-center gap-4 rounded-3xl p-8">
          <SeedGwLogo variant="color" size="l" />
          <span className="mt-2 flex size-14 items-center justify-center rounded-2xl bg-warning-soft text-text ring-1 ring-warning/45">
            <ShieldAlert size={28} aria-hidden />
          </span>
          <h1 className="tech-title-gradient text-2xl font-bold">
            Bạn không có quyền truy cập trang này
          </h1>
          <p className="text-sm text-text-muted">
            Nếu cần sử dụng chức năng này, vui lòng liên hệ quản trị hệ thống.
          </p>
          <Link
            href={DEFAULT_LANDING_PATH}
            className="tech-btn-primary mt-1 inline-flex h-10.5 items-center gap-2 rounded-xl px-5 font-bold"
          >
            <ArrowLeft size={16} aria-hidden />
            Về trang Check-in
          </Link>
        </div>
      </main>
      <AppFooter variant="full" />
    </div>
  );
}
