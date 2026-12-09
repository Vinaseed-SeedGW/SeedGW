import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import {
  checkInSummaryUrlParams,
  type CheckInSummaryInput,
} from '@seedgw/contracts/check-in-summary';
import {
  checkInsUrlParams,
  checkInTabParam,
  dayMapUrlParams,
  type CheckInTab,
  type DayMapInput,
  type ListCheckInsInput,
} from '@seedgw/contracts/check-ins';
import { DataTableSkeleton } from '@seedgw/ui/data-table-skeleton';
import { PageHeader } from '@seedgw/ui/page-header';
import { CheckInsTable } from '@/features/check-ins/components/check-ins-table';
import { DayMapView } from '@/features/check-ins/components/day-map-view';
import { CheckInSummaryView } from '@/features/check-ins/components/summary/summary-view';
import { can, requirePermission } from '@/server/auth/can';
import { mapTileConfig } from '@/server/integrations/map-tiles';
import {
  getCheckInSummary,
  getCheckInSummaryFilterOptions,
} from '@/server/queries/check-in-summary';
import { listCheckIns } from '@/server/queries/check-ins';
import { getDayMap, getDayMapFilterOptions } from '@/server/queries/day-map';

export const metadata: Metadata = { title: 'Check-in' };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const TABS: { value: CheckInTab; label: string; href: string }[] = [
  { value: 'danh-sach', label: 'Danh sách', href: '/kinh-doanh/check-in' },
  { value: 'ban-do', label: 'Bản đồ', href: '/kinh-doanh/check-in?tab=ban-do' },
  { value: 'tong-hop', label: 'Tổng hợp', href: '/kinh-doanh/check-in?tab=tong-hop' },
];

export default async function CheckInReportPage({ searchParams }: PageProps) {
  const user = await requirePermission('sales.check-in.read');
  const params = await searchParams;
  // A12: tab Tổng hợp cho Quản lý trở lên; Nhân viên mở link tab này thì về Danh sách.
  const canSummary = can(user, 'sales.dashboard.read');
  const parsedTab = checkInTabParam.parse(params).tab;
  const tab = parsedTab === 'tong-hop' && !canSummary ? 'danh-sach' : parsedTab;
  const tabs = TABS.filter((item) => item.value !== 'tong-hop' || canSummary);

  return (
    <>
      <PageHeader.Root>
        <PageHeader.Heading>
          <PageHeader.Title>Check-in</PageHeader.Title>
          <PageHeader.Description>
            Các lượt check-in nhân viên gửi từ app, kèm địa chỉ, ảnh, km theo đường đi và theo GPS
            từ lượt trước, bản đồ hành trình trong ngày. Check-in chỉ làm trên app.
          </PageHeader.Description>
        </PageHeader.Heading>
      </PageHeader.Root>
      <nav aria-label="Cách xem" className="mt-4 flex gap-2 border-b border-border">
        {tabs.map((item) => (
          <Link
            key={item.value}
            href={item.href}
            aria-current={item.value === tab ? 'page' : undefined}
            className={`-mb-px border-b-2 px-3 py-2 font-bold ${
              item.value === tab
                ? 'border-brand text-brand'
                : 'border-transparent text-text-muted hover:text-brand'
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      {tab === 'tong-hop' ? (
        <Suspense fallback={<SummarySkeleton />}>
          <SummarySection input={checkInSummaryUrlParams().parse(params)} />
        </Suspense>
      ) : tab === 'ban-do' ? (
        <Suspense
          fallback={
            <div className="mt-4 h-[60vh] min-h-80 animate-pulse rounded-md bg-surface-subtle" />
          }
        >
          <DayMapSection input={dayMapUrlParams().parse(params)} />
        </Suspense>
      ) : (
        <Suspense fallback={<DataTableSkeleton columns={7} rows={8} />}>
          <CheckInResults input={checkInsUrlParams().parse(params)} />
        </Suspense>
      )}
    </>
  );
}

async function CheckInResults({ input }: { input: ListCheckInsInput }) {
  return <CheckInsTable data={await listCheckIns(input)} input={input} />;
}

async function DayMapSection({ input }: { input: DayMapInput }) {
  const [options, data] = await Promise.all([
    getDayMapFilterOptions(input.orgUnitId),
    getDayMap(input),
  ]);
  return <DayMapView input={input} options={options} data={data} tiles={mapTileConfig()} />;
}

async function SummarySection({ input }: { input: CheckInSummaryInput }) {
  const [options, data] = await Promise.all([
    getCheckInSummaryFilterOptions(input.orgUnitId),
    getCheckInSummary(input),
  ]);
  return <CheckInSummaryView data={data} input={input} options={options} tiles={mapTileConfig()} />;
}

function SummarySkeleton() {
  return (
    <div className="mt-4 grid gap-4" aria-busy>
      <div className="h-16 animate-pulse rounded-md bg-surface-subtle" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="h-28 animate-pulse rounded-lg bg-surface-subtle" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-72 animate-pulse rounded-lg bg-surface-subtle" />
        <div className="h-72 animate-pulse rounded-lg bg-surface-subtle lg:col-span-2" />
      </div>
      <div className="h-64 animate-pulse rounded-lg bg-surface-subtle" />
    </div>
  );
}
