import type { ReactNode } from 'react';
import { cn } from './cn';

export type StatusTone = 'neutral' | 'brand' | 'brand-solid' | 'warning' | 'danger';
export type StatusSize = 'sm' | 'md';

const TONE_CLASS: Record<StatusTone, string> = {
  neutral: 'bg-surface-subtle text-text-muted ring-1 ring-border',
  brand: 'bg-tech-mint-soft text-brand ring-1 ring-tech-emerald/25',
  'brand-solid': 'bg-gradient-to-r from-brand to-tech-emerald text-primary-foreground shadow-xs',
  warning: 'bg-warning-soft text-text ring-1 ring-warning/45',
  danger: 'bg-danger-soft text-danger ring-1 ring-danger/25',
};

const SIZE_CLASS: Record<StatusSize, string> = {
  sm: 'px-2.5 py-0.5 text-xs',
  md: 'px-3 py-1 text-sm',
};

type StatusBadgeProps = {
  tone: StatusTone;
  size?: StatusSize;
  /** Biểu tượng nhỏ kèm chữ để trạng thái không chỉ phân biệt bằng màu. */
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Nhãn trạng thái dùng chung toàn web theo phong cách viên thuốc Agri-Tech. */
export function StatusBadge({ tone, size = 'sm', icon, className, children }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full font-bold whitespace-nowrap',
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
