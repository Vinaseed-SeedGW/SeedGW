import Link from 'next/link';
import type { ReactNode } from 'react';
import type { SearchPage } from '@seedgw/contracts/search';
import { AppFooter } from '@seedgw/ui/app-footer';
import { Logo } from '@seedgw/ui/logo';
import { MAIN_CONTENT_ID, SkipLink } from '@seedgw/ui/skip-link';
import { LogoutButton } from '@/features/auth/components/logout-button';
import { NotificationBell } from '@/features/notifications/components/notification-bell';
import { GlobalSearch } from '@/features/shell/components/global-search';
import { ImpersonationBanner } from '@/features/shell/components/impersonation-banner';
import { SystemFeaturesButton } from '@/features/shell/components/system-features-button';
import { SupportLauncher } from '@/features/support/components/support-launcher';

type HubLayoutProps = {
  userName: string;
  searchPages: SearchPage[];
  children: ReactNode;
};

export function HubLayout({ userName, searchPages, children }: HubLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <ImpersonationBanner />
      <header className="tech-header sticky top-0 z-30 flex h-16 flex-none items-center justify-between gap-4 border-b border-border px-4 sm:px-6">
        <Link href="/hub" aria-label="Về Hub" className="flex-none">
          <Logo variant="color" size="m" />
        </Link>
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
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
