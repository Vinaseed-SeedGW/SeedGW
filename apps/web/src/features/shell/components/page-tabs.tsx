import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatNumber } from '@seedgw/contracts/format';
import { ScrollActiveTab } from './scroll-active-tab';

// Hai cấp tab trong một trang: SectionTabs là các phần của một mục menu, FilterTabs là bộ lọc viên thuốc.

type RootProps = { label: string; children: ReactNode };
type ItemProps = { href: string; active: boolean; count?: number; children: ReactNode };

function SectionRoot({ label, children }: RootProps) {
  return (
    <nav aria-label={label} className="mt-4 border-b border-border">
      <ScrollActiveTab>
        {/* Dưới 768 px tab xuống dòng để thấy hết mà không phải vuốt ngang. */}
        <div className="flex gap-1.5 max-md:flex-wrap md:min-w-max">{children}</div>
      </ScrollActiveTab>
    </nav>
  );
}

function SectionItem({ href, active, count = 0, children }: ItemProps) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`-mb-px inline-flex items-center gap-1.5 rounded-t-xl border-b-2 px-3.5 py-2.5 font-bold whitespace-nowrap transition-colors ${
        active
          ? 'border-tech-emerald bg-tech-mint-soft/55 text-brand'
          : 'border-transparent text-text-muted hover:bg-tech-tint/70 hover:text-brand'
      }`}
    >
      {children}
      {count > 0 ? (
        <span className="min-w-5 rounded-full bg-gradient-to-r from-brand to-tech-emerald px-1.5 text-center text-xs leading-5 text-primary-foreground">
          {count > 99 ? '99+' : formatNumber(count)}
        </span>
      ) : null}
    </Link>
  );
}

function FilterRoot({ label, children }: RootProps) {
  return (
    <nav aria-label={label} className="mt-4 flex flex-wrap gap-2">
      {children}
    </nav>
  );
}

function FilterItem({ href, active, count, children }: ItemProps) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`inline-flex h-8.5 items-center rounded-full border px-3.5 text-sm font-bold transition-all ${
        active
          ? 'border-tech-emerald bg-gradient-to-r from-brand to-tech-emerald text-primary-foreground shadow-xs'
          : 'border-border bg-surface text-text-muted hover:border-tech-emerald hover:bg-tech-mint-soft/50 hover:text-brand'
      }`}
    >
      {children}
      {count === undefined ? null : ` (${formatNumber(count)})`}
    </Link>
  );
}

export const SectionTabs = { Root: SectionRoot, Item: SectionItem };
export const FilterTabs = { Root: FilterRoot, Item: FilterItem };
