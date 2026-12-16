import { ArrowLeft, Compass } from 'lucide-react';
import Link from 'next/link';
import { DEFAULT_LANDING_PATH } from '@seedgw/contracts/landing';
import { AppFooter } from '@seedgw/ui/app-footer';
import { SeedGwLogo } from '@seedgw/ui/logo';

export default function NotFound() {
  return (
    <div className="app-shell">
      <main className="tech-grid-canvas flex flex-1 flex-col items-center justify-center p-6 text-center">
        <div className="tech-panel tech-reveal flex w-full max-w-md flex-col items-center gap-4 rounded-3xl p-8">
          <SeedGwLogo variant="color" size="l" />
          <span className="mt-2 flex size-14 items-center justify-center rounded-2xl bg-tech-mint-soft text-brand ring-1 ring-tech-emerald/25">
            <Compass size={28} aria-hidden />
          </span>
          <h1 className="tech-title-gradient text-2xl font-bold">Không tìm thấy trang</h1>
          <p className="text-sm text-text-muted">Trang này không tồn tại hoặc đã được chuyển đi.</p>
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
