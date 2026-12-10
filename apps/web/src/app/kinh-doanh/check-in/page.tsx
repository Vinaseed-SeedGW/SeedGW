import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import {
  checkInsUrlParams,
  checkInTabParam,
  type ListCheckInsInput,
} from '@seedgw/contracts/check-ins';
import { MAP_PATH, SUMMARY_PATH } from '@seedgw/contracts/landing';
import { DataTableSkeleton } from '@seedgw/ui/data-table-skeleton';
import { PageHeader } from '@seedgw/ui/page-header';
import { CheckInsTable } from '@/features/check-ins/components/check-ins-table';
import { requirePermission } from '@/server/auth/can';
import { listCheckIns } from '@/server/queries/check-ins';

export const metadata: Metadata = { title: 'Check-in' };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Link cũ ?tab=ban-do, ?tab=tong-hop (A12) chuyển sang trang riêng, giữ các bộ lọc còn lại. */
function oldTabTarget(params: Record<string, string | string[] | undefined>): string | null {
  const tab = checkInTabParam.parse(params).tab;
  if (tab === 'danh-sach') return null;
  const rest = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (key !== 'tab' && typeof value === 'string') rest.set(key, value);
  }
  const query = rest.toString();
  return `${tab === 'ban-do' ? MAP_PATH : SUMMARY_PATH}${query ? `?${query}` : ''}`;
}

export default async function CheckInListPage({ searchParams }: PageProps) {
  await requirePermission('sales.check-in.read');
  const params = await searchParams;
  const target = oldTabTarget(params);
  if (target) redirect(target);

  return (
    <>
      <PageHeader.Root>
        <PageHeader.Heading>
          <PageHeader.Title>Check-in</PageHeader.Title>
          <PageHeader.Description>
            Các lượt check-in nhân viên gửi từ app, kèm địa chỉ, ảnh, km theo đường đi và theo GPS
            từ lượt trước. Check-in chỉ làm trên app.
          </PageHeader.Description>
        </PageHeader.Heading>
      </PageHeader.Root>
      <Suspense fallback={<DataTableSkeleton columns={7} rows={8} />}>
        <CheckInResults input={checkInsUrlParams().parse(params)} />
      </Suspense>
    </>
  );
}

async function CheckInResults({ input }: { input: ListCheckInsInput }) {
  return <CheckInsTable data={await listCheckIns(input)} input={input} />;
}
