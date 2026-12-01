import type { ReactNode } from 'react';
import { APP_NAME } from '@seedgw/config/brand';
import { AppFooter } from '@seedgw/ui/app-footer';
import { Logo } from '@seedgw/ui/logo';
import { MAIN_CONTENT_ID, SkipLink } from '@seedgw/ui/skip-link';
import { RiceFieldBackdrop } from '@/features/auth/components/rice-field-backdrop';

type AuthPageLayoutProps = {
  title: string;
  children: ReactNode;
};

export function AuthPageLayout({ title, children }: AuthPageLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-10 outline-none sm:px-6 md:py-14"
      >
        <RiceFieldBackdrop />

        <div className="rice-login-card relative z-10 w-full max-w-105 rounded-2xl p-6 sm:p-8">
          <div className="flex justify-center pb-5">
            <Logo variant="color" size="l" />
          </div>

          <div className="border-t border-border pt-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand">
              <span className="tech-live-dot flex-none" aria-hidden />
              Cổng làm việc {APP_NAME}
            </span>
            <h1 className="mt-3 text-2xl font-bold text-brand">{title}</h1>
            <p className="mt-1 text-sm text-text-muted">
              Hệ thống làm việc nội bộ của Tập đoàn Giống cây trồng Việt Nam.
            </p>
            {children}
          </div>
        </div>
      </main>

      <div className="relative z-10 bg-surface">
        <AppFooter variant="full" />
      </div>
    </div>
  );
}
