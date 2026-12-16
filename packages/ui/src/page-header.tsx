import type { ReactNode } from 'react';
import { cn } from './cn';

/**
 * Mẫu đầu trang Agri-Tech thống nhất: thanh điểm nhấn ngọc lục bảo, tiêu đề chuyển sắc rõ nét,
 * mô tả ngắn và cụm nút thao tác tự xuống dòng gọn ở 375 px.
 */
function Root({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <header
      className={cn('tech-reveal flex flex-wrap items-start justify-between gap-4 pb-1', className)}
    >
      {children}
    </header>
  );
}

function Heading({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('relative min-w-0 flex-1 pl-3.5', className)}>
      <span
        aria-hidden
        className="absolute top-1 bottom-1 left-0 w-1 rounded-full bg-gradient-to-b from-brand via-tech-emerald to-tech-mint"
      />
      {children}
    </div>
  );
}

function Title({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <h1
      className={cn('tech-title-gradient text-2xl font-bold tracking-tight sm:text-3xl', className)}
    >
      {children}
    </h1>
  );
}

function Description({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <p className={cn('mt-1 max-w-3xl text-sm text-text-muted sm:text-base', className)}>
      {children}
    </p>
  );
}

function Actions({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('flex flex-wrap items-center gap-2.5', className)}>{children}</div>;
}

export const PageHeader = { Root, Heading, Title, Description, Actions };
