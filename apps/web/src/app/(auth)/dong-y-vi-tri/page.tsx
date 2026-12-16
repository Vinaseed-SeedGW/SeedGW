import { LogOut, ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOCATION_CONSENT } from '@seedgw/contracts/consents';
import { DEFAULT_LANDING_PATH } from '@seedgw/contracts/landing';
import { AppFooter } from '@seedgw/ui/app-footer';
import { SeedGwLogo } from '@seedgw/ui/logo';
import { MAIN_CONTENT_ID, SkipLink } from '@seedgw/ui/skip-link';
import { logoutAction } from '@/server/actions/auth';
import {
  acceptLocationConsentAction,
  declineLocationConsentAction,
} from '@/server/actions/consents';
import { getCurrentUser } from '@/server/auth/current-user';

export const metadata: Metadata = { title: 'Đồng ý chia sẻ vị trí' };

export default async function LocationConsentPage() {
  // Không dùng requireUser vì hàm đó chuyển người chưa đồng ý về chính trang này.
  const user = await getCurrentUser();
  if (!user) redirect('/api/session/expired');
  if (user.mustChangePassword) redirect('/doi-mat-khau');
  if (!user.needsLocationConsent) redirect(DEFAULT_LANDING_PATH);

  return (
    <div className="app-shell">
      <SkipLink />
      <header className="app-header">
        <div className="app-topbar">
          <div className="app-topbar-brand">
            <SeedGwLogo variant="white" size="s" />
          </div>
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
        className="tech-grid-canvas flex-1 px-4 py-8 outline-none sm:px-6"
      >
        <article className="tech-panel tech-reveal mx-auto grid max-w-2xl gap-5 rounded-3xl p-6 sm:p-8">
          <div className="flex items-start gap-3.5">
            <span className="flex size-12 flex-none items-center justify-center rounded-2xl bg-tech-mint-soft text-brand ring-1 ring-tech-emerald/25">
              <ShieldCheck size={24} aria-hidden />
            </span>
            <div>
              <h1 className="tech-title-gradient text-2xl font-bold">{LOCATION_CONSENT.title}</h1>
              <p className="mt-1 text-sm text-text-muted">{LOCATION_CONSENT.intro}</p>
            </div>
          </div>

          <div className="grid gap-3">
            {LOCATION_CONSENT.sections.map((section) => (
              <section key={section.heading} className="rounded-2xl bg-tech-tint/65 p-4">
                <h2 className="font-bold text-brand">{section.heading}</h2>
                <ul className="mt-1.5 grid list-disc gap-1 pl-5 text-sm text-text">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
            <form action={acceptLocationConsentAction}>
              <button
                type="submit"
                className="tech-btn-primary inline-flex h-11 items-center rounded-xl px-6 font-bold"
              >
                {LOCATION_CONSENT.acceptLabel}
              </button>
            </form>
            <form action={declineLocationConsentAction}>
              <button
                type="submit"
                className="tech-btn-outline inline-flex h-11 items-center rounded-xl px-5 font-bold"
              >
                {LOCATION_CONSENT.declineLabel}
              </button>
            </form>
          </div>
          <p className="text-sm text-text-muted">
            Không đồng ý thì bạn vẫn dùng được trang web, nhưng không check-in được trên app. Lần
            đăng nhập sau hệ thống sẽ hỏi lại.
          </p>
        </article>
      </main>
      <AppFooter variant="full" />
    </div>
  );
}
