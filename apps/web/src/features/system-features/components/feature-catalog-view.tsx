'use client';

import { ArrowUpRight, EyeOff, Search } from 'lucide-react';
import Link from 'next/link';
import { useId, useMemo, useState } from 'react';
import {
  FEATURE_AREA_LABEL,
  FEATURE_PLATFORM_LABEL,
  FEATURE_STATUS_LABEL,
  HIDDEN_SETTING_LABEL,
  type FeatureArea,
  type FeatureStatus,
  type FeatureSummaryCounts,
  type SystemFeatureItem,
} from '@seedgw/contracts/feature-catalog';
import { formatNumber } from '@seedgw/contracts/format';
import { normalizeSearchText } from '@seedgw/contracts/text';

type StatusFilter = 'ALL' | FeatureStatus;
type AreaFilter = 'ALL' | FeatureArea;

type Props = {
  items: readonly SystemFeatureItem[];
  counts: FeatureSummaryCounts;
};

const STATUS_BADGE_CLASS: Record<FeatureStatus, string> = {
  ACTIVE: 'bg-brand-soft text-brand',
  HIDDEN: 'bg-surface-subtle text-text-muted border border-border',
  IN_PROGRESS: 'bg-warning-soft text-text',
};

const AREAS: readonly FeatureArea[] = ['SALES', 'ADMIN', 'MOBILE', 'INTEGRATION', 'PLATFORM'];

export function FeatureCatalogView({ items, counts }: Props) {
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [area, setArea] = useState<AreaFilter>('ALL');
  const [query, setQuery] = useState('');
  const searchId = useId();
  const areaId = useId();

  const filtered = useMemo(() => {
    const needle = normalizeSearchText(query);
    return items.filter((item) => {
      if (status !== 'ALL' && item.status !== status) return false;
      if (area !== 'ALL' && item.area !== area) return false;
      if (!needle) return true;
      const haystack = normalizeSearchText(
        `${item.code} ${item.name} ${item.summary} ${item.note ?? ''}`,
      );
      return haystack.includes(needle);
    });
  }, [items, status, area, query]);

  const statusTabs: Array<{ value: StatusFilter; label: string; count: number }> = [
    { value: 'ALL', label: 'Tất cả', count: counts.total },
    { value: 'ACTIVE', label: FEATURE_STATUS_LABEL.ACTIVE, count: counts.active },
    { value: 'HIDDEN', label: FEATURE_STATUS_LABEL.HIDDEN, count: counts.hidden },
    { value: 'IN_PROGRESS', label: FEATURE_STATUS_LABEL.IN_PROGRESS, count: counts.inProgress },
  ];

  return (
    <section aria-labelledby="danh-sach-tinh-nang" className="grid gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="danh-sach-tinh-nang" className="text-lg font-bold text-brand">
          Chi tiết từng tính năng
        </h2>
        <span className="text-sm text-text-muted">
          Đang hiện {formatNumber(filtered.length)} trên {formatNumber(items.length)} mục
        </span>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc theo trạng thái">
        {statusTabs.map((tab) => {
          const selected = status === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setStatus(tab.value)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
                selected
                  ? 'border-brand bg-brand font-bold text-primary-foreground'
                  : 'border-border bg-surface text-text hover:border-brand hover:text-brand'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 text-xs font-bold tabular-nums ${
                  selected
                    ? 'bg-brand-hover text-primary-foreground'
                    : 'bg-surface-subtle text-text-muted'
                }`}
              >
                {formatNumber(tab.count)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_240px]">
        <div className="relative">
          <label htmlFor={searchId} className="sr-only">
            Tìm tính năng theo tên, mã task hoặc mô tả
          </label>
          <Search
            size={18}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-text-muted"
            aria-hidden
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm theo tên tính năng, mã (S1, K2, M12...) hoặc mô tả"
            className="h-10 w-full rounded-md border border-input bg-surface pr-3 pl-9 text-sm outline-none focus:border-brand"
          />
        </div>
        <div>
          <label htmlFor={areaId} className="sr-only">
            Lọc theo nhóm tính năng
          </label>
          <select
            id={areaId}
            value={area}
            onChange={(event) => setArea(event.target.value as AreaFilter)}
            className="h-10 w-full rounded-md border border-input bg-surface px-3 text-sm outline-none focus:border-brand"
          >
            <option value="ALL">Tất cả nhóm tính năng</option>
            {AREAS.map((value) => (
              <option key={value} value={value}>
                {FEATURE_AREA_LABEL[value]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface p-6 text-center text-text-muted">
          Không có tính năng nào khớp điều kiện lọc hiện tại.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {filtered.map((item) => (
            <li
              key={item.id}
              className="flex min-w-0 flex-col gap-2.5 rounded-lg border border-border bg-surface p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold ${STATUS_BADGE_CLASS[item.status]}`}
                    >
                      {FEATURE_STATUS_LABEL[item.status]}
                    </span>
                    <span className="rounded-md bg-surface-subtle px-2 py-0.5 text-xs text-text-muted">
                      {FEATURE_PLATFORM_LABEL[item.platform]}
                    </span>
                    <span className="text-xs text-text-muted">{item.code}</span>
                  </div>
                  <h3 className="mt-2 font-bold text-text">{item.name}</h3>
                </div>
                {item.href ? (
                  <Link
                    href={item.href}
                    className="inline-flex flex-none items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-bold text-brand hover:border-brand hover:bg-brand-soft hover:underline focus-visible:outline-2 focus-visible:outline-brand"
                  >
                    <span>Mở trang</span>
                    <ArrowUpRight size={14} aria-hidden />
                  </Link>
                ) : null}
              </div>

              <p className="text-sm text-text-muted">{item.summary}</p>

              {item.flagKey || (item.hiddenSettings && item.hiddenSettings.length > 0) ? (
                <div className="rounded-md border border-border bg-surface-subtle px-3 py-2 text-xs text-text-muted">
                  <div className="flex items-center gap-1.5 font-bold text-text">
                    <EyeOff size={14} aria-hidden />
                    <span>Cấu hình cờ tính năng</span>
                  </div>
                  {item.flagKey ? (
                    <p className="mt-1">
                      Cờ trong features.ts:{' '}
                      <code className="rounded-sm bg-surface px-1 py-0.5">
                        FEATURES.{item.flagKey}
                      </code>
                    </p>
                  ) : null}
                  {item.hiddenSettings && item.hiddenSettings.length > 0 ? (
                    <p className="mt-1">
                      Tham số ẩn:{' '}
                      {item.hiddenSettings
                        .map((key) => HIDDEN_SETTING_LABEL[key] ?? key)
                        .join(', ')}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs text-text-muted">
                <span>{FEATURE_AREA_LABEL[item.area]}</span>
                {item.note ? <span className="text-text">{item.note}</span> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
