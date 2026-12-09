'use client';

import dynamic from 'next/dynamic';

// Recharts và Leaflet chỉ tải khi mở tab Tổng hợp (AGENTS.md §9).
const chartLoading = (height: string) =>
  function ChartSkeleton() {
    return <div className={`${height} w-full animate-pulse rounded-md bg-surface-subtle`} />;
  };

export const TodayDonutLazy = dynamic(
  () => import('./summary-charts').then((mod) => mod.TodayDonut),
  { ssr: false, loading: chartLoading('h-56') },
);
export const DailyChartLazy = dynamic(
  () => import('./summary-charts').then((mod) => mod.DailyChart),
  { ssr: false, loading: chartLoading('h-64') },
);
export const UnitBarsLazy = dynamic(() => import('./summary-charts').then((mod) => mod.UnitBars), {
  ssr: false,
  loading: chartLoading('h-48'),
});
export const FlagsDonutLazy = dynamic(
  () => import('./summary-charts').then((mod) => mod.FlagsDonut),
  { ssr: false, loading: chartLoading('h-56') },
);
export const SummaryMapLazy = dynamic(
  () => import('./summary-map-canvas').then((mod) => mod.SummaryMapCanvas),
  { ssr: false, loading: chartLoading('h-80 lg:h-[420px]') },
);
