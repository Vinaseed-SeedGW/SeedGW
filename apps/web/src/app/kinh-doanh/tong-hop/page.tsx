import type { Metadata } from 'next';
import { Suspense } from 'react';
import {
  checkInSummaryUrlParams,
  type CheckInSummaryInput,
} from '@seedgw/contracts/check-in-summary';
import { vietnamToday } from '@seedgw/contracts/format';
import { PageHeader } from '@seedgw/ui/page-header';
import { PersonalSummaryView } from '@/features/check-ins/components/summary/personal-summary-view';
import { CheckInSummaryView } from '@/features/check-ins/components/summary/summary-view';
import { can, requirePermission } from '@/server/auth/can';
import { mapTileConfig } from '@/server/integrations/map-tiles';
import {
  getCheckInSummary,
  getCheckInSummaryFilterOptions,
  getMyCheckInSummary,
} from '@/server/queries/check-in-summary';

export const metadata: Metadata = { title: 'Tổng hợp' };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// 10/12/2026: tách khỏi tab của Check-in, mọi vai trò đều có. Quản lý trở lên xem phạm vi của mình như trước;
// Nhân viên xem số của bản thân, mở lần đầu là hôm nay.
export default async function SummaryPage({ searchParams }: PageProps) {
  const user = await requirePermission('sales.check-in.read');
  const params = await searchParams;
  const team = can(user, 'sales.dashboard.read');
  const input = checkInSummaryUrlParams(new Date(), team ? 'month' : 'today').parse(params);

  return (
    <>
      <PageHeader.Root>
        <PageHeader.Heading>
          <PageHeader.Title>Tổng hợp</PageHeader.Title>
          <PageHeader.Description>
            {team
              ? 'Số liệu check-in trong phạm vi bạn được xem: ai đi, đi bao nhiêu, đi tới đâu.'
              : 'Số liệu check-in của bạn theo khoảng ngày chọn ở dưới.'}
          </PageHeader.Description>
        </PageHeader.Heading>
      </PageHeader.Root>
      <Suspense fallback={<SummarySkeleton />}>
        {team ? <TeamSummary input={input} /> : <MySummary input={input} />}
      </Suspense>
    </>
  );
}

async function TeamSummary({ input }: { input: CheckInSummaryInput }) {
  const [options, data] = await Promise.all([
    getCheckInSummaryFilterOptions(input.orgUnitId),
    getCheckInSummary(input),
  ]);
  return <CheckInSummaryView data={data} input={input} options={options} tiles={mapTileConfig()} />;
}

async function MySummary({ input }: { input: CheckInSummaryInput }) {
  const data = await getMyCheckInSummary(input);
  return (
    <PersonalSummaryView data={data} input={input} today={vietnamToday()} tiles={mapTileConfig()} />
  );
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
