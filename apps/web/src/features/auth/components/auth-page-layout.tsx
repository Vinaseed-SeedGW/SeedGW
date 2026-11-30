import type { ReactNode } from 'react';
import { APP_NAME } from '@seedgw/config/brand';
import { AppFooter } from '@seedgw/ui/app-footer';
import { Logo } from '@seedgw/ui/logo';
import { TechVisualLogin } from '@/features/shell/components/tech-visual-showcase';

type AuthPageLayoutProps = {
  title: string;
  children: ReactNode;
};

export function AuthPageLayout({ title, children }: AuthPageLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="grid flex-1 grid-cols-[minmax(0,1fr)] md:grid-cols-[11fr_10fr]">
        <section className="tech-hero-surface flex flex-col justify-between gap-6 p-6 text-primary-foreground md:p-10 lg:p-12">
          <div className="tech-hero-grid pointer-events-none absolute inset-0" aria-hidden />
          <div
            className="tech-orb-1 pointer-events-none absolute -top-24 -right-24 size-72 rounded-full"
            aria-hidden
          />
          <div
            className="tech-orb-2 pointer-events-none absolute -bottom-24 -left-16 size-64 rounded-full"
            aria-hidden
          />

          <div className="relative z-10 flex items-center justify-between gap-4">
            <Logo variant="white" size="xl" />
          </div>

          <div className="relative z-10 my-auto max-w-lg">
            <span className="tech-glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold">
              <span className="tech-live-dot-gold flex-none" />
              Phòng ĐMST&CĐS, {APP_NAME}
            </span>
            <h2 className="mt-3 text-2xl font-bold lg:text-3xl">
              Nền tảng số hoá thị trường và check-in thông minh
            </h2>
            <p className="mt-2 text-sm text-primary-foreground/85">
              Kết nối nhân viên thị trường, tuyến viếng thăm, bản đồ hành trình và hệ thống đại lý
              Vinaseed trên một nền tảng thống nhất.
            </p>
            <TechVisualLogin />
          </div>

          <p className="relative z-10 hidden text-xs text-primary-foreground/75 md:block">
            Sáng tạo công nghệ, đồng hành cùng đội ngũ kinh doanh Vinaseed mỗi ngày.
          </p>
        </section>

        <main className="tech-grid-canvas flex items-center justify-center px-5 py-10 sm:px-8">
          <div className="tech-panel tech-reveal w-full max-w-100 rounded-xl p-6 sm:p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand">
              <span className="tech-live-dot flex-none" />
              Cổng làm việc {APP_NAME}
            </span>
            <h1 className="mt-3 text-2xl font-bold text-brand">{title}</h1>
            <p className="mt-1 text-sm text-text-muted">
              Đăng nhập bằng mã nhân viên để truy cập Hub làm việc.
            </p>
            {children}
          </div>
        </main>
      </div>
      <AppFooter variant="full" />
    </div>
  );
}
