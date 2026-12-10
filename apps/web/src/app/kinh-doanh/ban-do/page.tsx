import type { Metadata } from 'next';
import { Suspense } from 'react';
import { dayMapUrlParams, type DayMapInput } from '@seedgw/contracts/check-ins';
import { PageHeader } from '@seedgw/ui/page-header';
import { DayMapView } from '@/features/check-ins/components/day-map-view';
import { requirePermission } from '@/server/auth/can';
import { mapTileConfig } from '@/server/integrations/map-tiles';
import { getDayMap, getDayMapFilterOptions } from '@/server/queries/day-map';

export const metadata: Metadata = { title: 'Bản đồ' };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// 10/12/2026: tách khỏi tab của Check-in thành mục riêng trên menu trên cùng. Nhân viên thấy hành trình của mình,
// Quản lý trở lên chọn người trong phạm vi.
export default async function DayMapPage({ searchParams }: PageProps) {
  const user = await requirePermission('sales.check-in.read');
  const parsed = dayMapUrlParams().parse(await searchParams);
  // Nhân viên chỉ xem được của mình nên mở là thấy hành trình hôm nay, không phải chọn người.
  const input: DayMapInput =
    parsed.employeeCode || user.dataScope !== 'OWN'
      ? parsed
      : { ...parsed, employeeCode: user.employeeCode };

  return (
    <>
      <PageHeader.Root>
        <PageHeader.Heading>
          <PageHeader.Title>Bản đồ</PageHeader.Title>
          <PageHeader.Description>
            Hành trình trong ngày: các lượt check-in theo thứ tự, đường đi giữa các lượt và km.
          </PageHeader.Description>
        </PageHeader.Heading>
      </PageHeader.Root>
      <Suspense
        fallback={
          <div className="mt-4 h-[60vh] min-h-80 animate-pulse rounded-md bg-surface-subtle" />
        }
      >
        <DayMapSection input={input} />
      </Suspense>
    </>
  );
}

async function DayMapSection({ input }: { input: DayMapInput }) {
  const [options, data] = await Promise.all([
    getDayMapFilterOptions(input.orgUnitId),
    getDayMap(input),
  ]);
  return <DayMapView input={input} options={options} data={data} tiles={mapTileConfig()} />;
}
