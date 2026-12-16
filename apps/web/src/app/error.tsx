'use client';

import { AlertTriangle, RotateCw } from 'lucide-react';
import { AppFooter } from '@seedgw/ui/app-footer';
import { SeedGwLogo } from '@seedgw/ui/logo';
import { useReportError } from '@/features/shell/components/use-report-error';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useReportError(error);
  return (
    <div className="app-shell">
      <main className="tech-grid-canvas flex flex-1 flex-col items-center justify-center p-6 text-center">
        <div className="tech-panel tech-reveal flex w-full max-w-md flex-col items-center gap-4 rounded-3xl p-8">
          <SeedGwLogo variant="color" size="l" />
          <span className="mt-2 flex size-14 items-center justify-center rounded-2xl bg-danger-soft text-danger ring-1 ring-danger/25">
            <AlertTriangle size={28} aria-hidden />
          </span>
          <h1 className="tech-title-gradient text-2xl font-bold">Đã xảy ra lỗi</h1>
          <p className="text-sm text-text-muted">
            Hệ thống chưa xử lý được yêu cầu này. Vui lòng thử lại.
          </p>
          <button
            type="button"
            className="tech-btn-primary mt-1 inline-flex h-10.5 items-center gap-2 rounded-xl px-5 font-bold"
            onClick={reset}
          >
            <RotateCw size={16} aria-hidden />
            Thử lại
          </button>
        </div>
      </main>
      <AppFooter variant="full" />
    </div>
  );
}
