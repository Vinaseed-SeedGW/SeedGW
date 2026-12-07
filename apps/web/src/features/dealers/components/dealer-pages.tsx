import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { z } from 'zod';
import {
  dealerFilter,
  dealerProvinceParam,
  dealersUrlParams,
  DEALER_PROVINCE_NONE,
  type ListDealersInput,
} from '@seedgw/contracts/dealers';
import { shortProvinceName } from '@seedgw/contracts/regions';
import { DataTableSkeleton } from '@seedgw/ui/data-table-skeleton';
import { PageHeader } from '@seedgw/ui/page-header';
import { requirePermission } from '@/server/auth/can';
import {
  getDealer,
  getDealerFormOptions,
  listDealers,
  listDealerVisits,
} from '@/server/queries/dealers';
import { getProvinceRegions, getRegions } from '@/server/queries/regions';
import { DealerProfile } from './dealer-profile';
import { DealersTable } from './dealers-table';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type ListProps = {
  basePath: string;
  searchParams: SearchParams;
  description: string;
  actions?: ReactNode;
  /** Tab các phần của mục Điểm check-in, đặt dưới tiêu đề. */
  tabs?: ReactNode;
};

/** A11: danh sách Điểm check-in, chỉ ở Quản trị. */
export async function DealerListPage({
  basePath,
  searchParams,
  description,
  actions,
  tabs,
}: ListProps) {
  await requirePermission('admin.dealer.read');
  const input = dealersUrlParams.parse(await searchParams);

  return (
    <>
      <PageHeader.Root>
        <PageHeader.Heading>
          <PageHeader.Title>Điểm check-in</PageHeader.Title>
          {!tabs ? <PageHeader.Description>{description}</PageHeader.Description> : null}
        </PageHeader.Heading>
        {actions ? <PageHeader.Actions>{actions}</PageHeader.Actions> : null}
      </PageHeader.Root>
      {tabs}
      {tabs ? <p className="mt-3 text-text-muted">{description}</p> : null}
      <Suspense fallback={<DataTableSkeleton columns={6} rows={8} />}>
        <DealerResults input={input} basePath={basePath} />
      </Suspense>
    </>
  );
}

async function DealerResults({ input, basePath }: { input: ListDealersInput; basePath: string }) {
  const [data, regions, provinceRegions] = await Promise.all([
    listDealers(input),
    getRegions(),
    getProvinceRegions(),
  ]);
  const filter = dealerFilter.parse(input);
  // Đang lọc vùng thì ô Tỉnh chỉ hiện tỉnh của vùng đó; thêm dòng Chưa có tỉnh để bổ sung tỉnh còn thiếu.
  const areaFilter = {
    regions: regions.map((region) => ({ value: region.id, label: region.name })),
    provinces: [
      ...provinceRegions
        .filter((row) => !input.regionId || row.regionId === input.regionId)
        .map((row) => ({
          value: dealerProvinceParam(row.name),
          label: shortProvinceName(row.name),
        })),
      // Điểm chưa có tỉnh không thuộc vùng nào, nên chỉ hiện khi không lọc vùng.
      ...(input.regionId
        ? []
        : [{ value: dealerProvinceParam(DEALER_PROVINCE_NONE), label: 'Chưa có tỉnh' }]),
    ],
  };
  return <DealersTable data={data} filter={filter} basePath={basePath} areaFilter={areaFilter} />;
}

type DetailProps = { basePath: string; params: Promise<{ id: string }> };

export async function DealerDetailPage({ basePath, params }: DetailProps) {
  await requirePermission('admin.dealer.read');
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();

  const [dealer, editOptions, visits] = await Promise.all([
    getDealer(id.data),
    getDealerFormOptions(),
    listDealerVisits(id.data),
  ]);
  if (!dealer) notFound();
  return (
    <DealerProfile
      dealer={dealer}
      basePath={basePath}
      editOptions={editOptions.canEdit ? editOptions : null}
      visits={visits}
    />
  );
}
