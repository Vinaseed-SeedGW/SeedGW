import Link from 'next/link';
import type { ReactNode } from 'react';
import type { SearchPage } from '@seedgw/contracts/search';
import { AppFooter } from '@seedgw/ui/app-footer';
import { Logo } from '@seedgw/ui/logo';
import { MAIN_CONTENT_ID, SkipLink } from '@seedgw/ui/skip-link';
import { DEFAULT_LANDING_PATH } from '@seedgw/contracts/landing';
import { LogoutButton } from '@/features/auth/components/logout-button';
import { NotificationBell } from '@/features/notifications/components/notification-bell';
import { BackArrowLink } from '@/features/shell/components/back-arrow';
import { GlobalSearch } from '@/features/shell/components/global-search';
import { ImpersonationBanner } from '@/features/shell/components/impersonation-banner';
import { SystemFeaturesButton } from '@/features/shell/components/system-features-button';
import { SupportLauncher } from '@/features/support/components/support-launcher';

type HubLayoutProps = {
  userName: string;
  searchPages: SearchPage[];
  /** Trang con của Hub (Thông báo) truyền đích để hiện mũi tên quay lại trước logo. */
  backHref?: string;
  children: ReactNode;
};

export function HubLayout({ userName, searchPages, backHref, children }: HubLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <ImpersonationBanner />
      <header className="tech-header sticky top-0 z-30 flex h-16 flex-none items-center justify-between gap-2 border-b border-border px-4 sm:gap-4 sm:px-6">
        <div className="flex flex-none items-center gap-2">
          {backHref ? (
            <BackArrowLink href={backHref} label="Về trang chính" className="-ml-2" />
          ) : null}
          <Link href={DEFAULT_LANDING_PATH} aria-label="Về trang chính" className="flex-none">
            {/* Có mũi tên quay lại thì dưới 640 px dùng logo cỡ s để thanh đầu trang không tràn ở 375 px. */}
            {backHref ? (
              <>
                <span className="sm:hidden">
                  <Logo variant="color" size="s" />
                </span>
                <span className="hidden sm:inline">
                  <Logo variant="color" size="m" />
                </span>
              </>
            ) : (
              <Logo variant="color" size="m" />
            )}
          </Link>
        </div>
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <GlobalSearch pages={searchPages} />
          <SystemFeaturesButton />
          <NotificationBell />
          <span className="hidden truncate font-bold text-text sm:inline">{userName}</span>
          <LogoutButton />
        </div>
      </header>
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="tech-grid-canvas flex-1 px-4 py-7 outline-none sm:px-6 sm:py-8"
      >
        <div className="mx-auto max-w-285">{children}</div>
      </main>
      <AppFooter variant="full" />
      <SupportLauncher />
    </div>
  );
}
