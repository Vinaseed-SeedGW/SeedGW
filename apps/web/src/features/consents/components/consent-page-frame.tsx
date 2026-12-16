import { ArrowLeft, LogOut } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AppFooter } from '@seedgw/ui/app-footer';
import { SeedGwLogo } from '@seedgw/ui/logo';
import { MAIN_CONTENT_ID, SkipLink } from '@seedgw/ui/skip-link';
import { DEFAULT_LANDING_PATH, PROFILE_PATH } from '@seedgw/contracts/landing';
import { logoutAction } from '@/server/actions/auth';

/**
 * Khung trang đồng ý đồng bộ Agri-Tech 2.0 với thanh trên cùng xanh ngọc lục bảo và logo SeedGW D.
 * Không có chuông thông báo hay tìm nhanh vì người đã rút lại vẫn phải xem được sổ đồng ý và giấy xác nhận.
 */
export function ConsentPageFrame({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <SkipLink />
      <header className="app-header">
        <div className="app-topbar">
          <Link
            href={DEFAULT_LANDING_PATH}
            className="app-topbar-brand"
            aria-label="Về trang chính SeedGW"
          >
            <SeedGwLogo variant="white" size="s" />
          </Link>
          <nav className="flex min-w-0 flex-1 items-center gap-2" aria-label="Điều hướng nhanh">
            <Link href={PROFILE_PATH} className="app-nav-item">
              <ArrowLeft aria-hidden />
              <span>Hồ sơ của tôi</span>
            </Link>
          </nav>
          <div className="app-topbar-end">
            <form action={logoutAction} className="flex-none">
              <button
                type="submit"
                aria-label="Đăng xuất"
                className="tech-glass-pill inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-white/20"
              >
                <LogOut size={16} aria-hidden />
                <span className="max-sm:sr-only">Đăng xuất</span>
              </button>
            </form>
          </div>
        </div>
      </header>
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="tech-grid-canvas min-w-0 flex-1 px-4 pt-6 pb-10 outline-none sm:px-6 lg:px-8"
      >
        <div className="mx-auto w-full max-w-5xl">{children}</div>
      </main>
      <AppFooter variant="full" />
    </div>
  );
}
