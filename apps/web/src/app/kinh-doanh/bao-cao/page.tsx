import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { periodTitle } from '@seedgw/contracts/dashboard';
import {
  REPORT_GROUP_LABEL,
  REPORT_GROUPS,
  reportUrlParams,
  type ReportInput,
} from '@seedgw/contracts/reports';
import { formatMonthLabel } from '@seedgw/contracts/sales-targets';
import { DataTableSkeleton } from '@seedgw/ui/data-table-skeleton';
import { PageHeader } from '@seedgw/ui/page-header';
import { FEATURES } from '@seedgw/contracts/features';
import { SUMMARY_PATH } from '@seedgw/contracts/landing';
import { DashboardFilters } from '@/features/dashboard/components/dashboard-filters';
import { ExportReportButton, ReportTable } from '@/features/reports/components/report-tables';
import { requirePermission } from '@/server/auth/can';
import { getDashboardFilterOptions } from '@/server/queries/dashboard';
import { getReport } from '@/server/queries/reports';
import { getGeoFilterOptions, getProvinceRegions } from '@/server/queries/regions';
import { getSeasons } from '@/server/queries/seasons';

export const metadata: Metadata = { title: 'Báo cáo' };

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function groupHref(params: Record<string, string | string[] | undefined>, group: string): string {
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string' && key !== 'theo' && key !== 'trang') next.set(key, value);
  }
  next.set('theo', group);
  return `/kinh-doanh/bao-cao?${next.toString()}`;
}

export default async function ReportPage({ searchParams }: PageProps) {
  // A12: Dashboard, Báo cáo gộp vào tab Tổng hợp của Check-in.
  if (!FEATURES.hub) redirect(SUMMARY_PATH);
  await requirePermission('sales.report.read');
  const [raw, seasons, provinces] = await Promise.all([
    searchParams,
    getSeasons(),
    getProvinceRegions(),
  ]);
  const input = reportUrlParams(new Date(), seasons, provinces).parse(raw);

  return (
    <>
      <PageHeader.Root>
        <PageHeader.Heading>
          <PageHeader.Title>Báo cáo Kinh doanh</PageHeader.Title>
          <PageHeader.Description>
            Lượt ghé thăm, điểm được ghé, km và chỉ tiêu theo nhân viên, đơn vị hoặc điểm check-in
            trong phạm vi bạn được xem. Thực bán có khi nối FAST.
          </PageHeader.Description>
        </PageHeader.Heading>
        <PageHeader.Actions>
          <ExportReportButton />
        </PageHeader.Actions>
      </PageHeader.Root>
      <Suspense fallback={<div className="mt-4 h-10 animate-pulse rounded-md bg-surface-subtle" />}>
        <Filters input={input} />
      </Suspense>
      <nav aria-label="Xem theo" className="mt-4 flex flex-wrap gap-2 border-b border-border">
        {REPORT_GROUPS.map((group) => {
          const active = group === input.group;
          return (
            <Link
              key={group}
              href={groupHref(raw, group)}
              aria-current={active ? 'page' : undefined}
              className={`-mb-px border-b-2 px-3 py-2 font-bold ${active ? 'border-brand text-brand' : 'border-transparent text-text-muted hover:text-brand'}`}
            >
              {REPORT_GROUP_LABEL[group]}
            </Link>
          );
        })}
      </nav>
      <p className="mt-3 font-bold">{periodTitle(input, seasons)}</p>
      <Suspense key={JSON.stringify(input)} fallback={<DataTableSkeleton columns={5} rows={8} />}>
        <ReportResults input={input} />
      </Suspense>
    </>
  );
}

async function Filters({ input }: { input: ReportInput }) {
  const options = await getDashboardFilterOptions(input.orgUnitId);
  const geo = await getGeoFilterOptions(options, 'sales.report.read');
  return (
    <div className="mt-4">
      <DashboardFilters input={input} options={options} geo={geo} />
    </div>
  );
}

async function ReportResults({ input }: { input: ReportInput }) {
  const result = await getReport(input);
  return (
    <>
      {input.regionId || input.provinceName ? (
        <p className="mt-1 text-sm text-text-muted">
          Đang lọc theo tỉnh của điểm check-in: chỉ tính lượt ghé tại điểm; chỉ tiêu giao theo đơn
          vị và nhân viên nên không so khi lọc Vùng, Tỉnh.
        </p>
      ) : result.group !== 'diem' ? (
        <p className="mt-1 text-sm text-text-muted">
          {result.targetMonths
            ? `Chỉ tiêu cộng các tháng: ${result.targetMonths.map(formatMonthLabel).join(', ')}.`
            : 'Chỉ tiêu tính theo tháng, chọn kỳ Tháng, Quý, Vụ hoặc Năm để so với chỉ tiêu.'}
        </p>
      ) : null}
      <ReportTable result={result} />
    </>
  );
}
