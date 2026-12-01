import type { ReactNode } from 'react';
import { cn } from './cn';

/**
 * Mẫu đầu trang thống nhất (D7, RA_GIAO_DIEN Đợt 2): tiêu đề h1, mô tả ngắn và cụm nút thao tác
 * tự xuống dòng gọn ở 375 px.
 */
function Root({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <header className={cn('flex flex-wrap items-start justify-between gap-3', className)}>
      {children}
    </header>
  );
}

function Heading({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('min-w-0 flex-1', className)}>{children}</div>;
}

function Title({ className, children }: { className?: string; children: ReactNode }) {
  return <h1 className={cn('text-2xl font-bold text-brand', className)}>{children}</h1>;
}

function Description({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={cn('mt-1 max-w-3xl text-text-muted', className)}>{children}</p>;
}

function Actions({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('flex flex-wrap items-center gap-2', className)}>{children}</div>;
}

export const PageHeader = { Root, Heading, Title, Description, Actions };
