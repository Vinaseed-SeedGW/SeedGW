import { MapPin, Navigation, ShieldCheck, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { APP_NAME } from '@seedgw/config/brand';
import { AppFooter } from '@seedgw/ui/app-footer';
import { SeedGwLogo } from '@seedgw/ui/logo';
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
        className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-10 outline-none sm:px-6 lg:px-10"
      >
        <RiceFieldBackdrop />

        <div className="relative z-10 grid w-full max-w-5xl items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,27rem)]">
          {/* Cột giới thiệu công nghệ sinh học trên màn hình lớn */}
          <section className="tech-reveal hidden flex-col gap-6 text-primary-foreground lg:flex">
            <div className="w-fit">
              <SeedGwLogo variant="white" size="xl" />
            </div>

            <div className="space-y-3">
              <span className="tech-glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold tracking-wide uppercase">
                <span className="tech-live-dot flex-none" aria-hidden />
                Nền tảng Agri-Tech nội bộ Vinaseed
              </span>
              <h2 className="text-3xl leading-tight font-bold">
                Kết nối hành trình thị trường thời gian thực trên mọi vùng miền
              </h2>
              <p className="max-w-lg text-base text-primary-foreground/85">
                {APP_NAME} đồng bộ check-in thực địa, bản đồ hành trình GPS và tổng hợp dữ liệu trực
                quan giúp đội ngũ kinh doanh vận hành nhanh, minh bạch và chính xác.
              </p>
            </div>

            {/* Khối thẻ tín hiệu sống động mô phỏng kết nối thực địa */}
            <div className="grid max-w-lg grid-cols-2 gap-3.5 pt-1">
              <div className="tech-glass-pill tech-float rounded-2xl p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-tech-mint-bright uppercase">
                  <MapPin size={15} aria-hidden />
                  <span>Check-in thông minh</span>
                </div>
                <p className="mt-1.5 text-sm text-primary-foreground/90">
                  Xác thực vị trí GPS, ảnh thực tế và khoảng cách di chuyển tự động.
                </p>
              </div>
              <div className="tech-glass-pill tech-float-slow rounded-2xl p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-warning uppercase">
                  <Navigation size={15} aria-hidden />
                  <span>Bản đồ hành trình</span>
                </div>
                <p className="mt-1.5 text-sm text-primary-foreground/90">
                  Theo dõi tuyến đi theo ngày và biểu đồ tổng hợp cập nhật trực tiếp.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-primary-foreground/80">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-tech-mint-bright" aria-hidden />
                Phân quyền theo đơn vị bảo mật
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles size={15} className="text-warning" aria-hidden />
                Đồng bộ mượt giữa Web và App
              </span>
            </div>
          </section>

          {/* Thẻ đăng nhập kính mờ */}
          <div className="rice-login-card tech-reveal tech-delay-1 relative mx-auto w-full max-w-108 rounded-3xl p-6 sm:p-8">
            <div className="flex justify-center pb-5">
              <SeedGwLogo variant="color" size="l" />
            </div>

            <div className="border-t border-border pt-5">
              <span className="inline-flex items-center gap-2 rounded-full bg-tech-mint-soft px-3 py-1 text-xs font-bold text-brand ring-1 ring-tech-emerald/25">
                <span className="tech-live-dot flex-none" aria-hidden />
                Cổng làm việc {APP_NAME}
              </span>
              <h1 className="tech-title-gradient mt-3 text-2xl font-bold">{title}</h1>
              <p className="mt-1 text-sm text-text-muted">
                Hệ thống làm việc nội bộ của Tập đoàn Giống cây trồng Việt Nam.
              </p>
              {children}
            </div>
          </div>
        </div>
      </main>

      <div className="relative z-10 bg-surface">
        <AppFooter variant="full" />
      </div>
    </div>
  );
}
