import type { ReactNode } from 'react';
import { cn } from './cn';

export type StatusTone = 'neutral' | 'brand' | 'brand-solid' | 'warning' | 'danger';
export type StatusSize = 'sm' | 'md';

const TONE_CLASS: Record<StatusTone, string> = {
  neutral: 'bg-surface-subtle text-text-muted',
  brand: 'bg-brand-soft text-brand',
  'brand-solid': 'bg-brand text-primary-foreground',
  warning: 'bg-warning-soft text-text',
  danger: 'bg-danger-soft text-danger',
};

const SIZE_CLASS: Record<StatusSize, string> = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-0.5 text-sm',
};

type StatusBadgeProps = {
  tone: StatusTone;
  size?: StatusSize;
  /** Biểu tượng nhỏ kèm chữ để trạng thái không chỉ phân biệt bằng màu. */
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Nhãn trạng thái dùng chung toàn web (D7), chỉ dùng token thương hiệu từ BRAND.md. */
export function StatusBadge({ tone, size = 'sm', icon, className, children }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-sm font-bold whitespace-nowrap',
        TONE_CLASS[tone],
        SIZE_CLASS[size],
        className,
      )}
    >
      {icon}
      <span>{children}</span>
    </span>
  );
}
