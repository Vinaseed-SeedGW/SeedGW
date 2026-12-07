import type { Metadata } from 'next';
import { Suspense } from 'react';
import {
  dealerLocationUrlParams,
  type DealerLocationTab,
  type ListDealerLocationProposalsInput,
} from '@seedgw/contracts/dealer-locations';
import { DataTableSkeleton } from '@seedgw/ui/data-table-skeleton';
import { DealerAdminHeader } from '@/features/dealers/components/dealer-admin-tabs';
import { DealerLocationsTable } from '@/features/dealers/components/dealer-locations-table';
import { FilterTabs } from '@/features/shell/components/page-tabs';
import { requirePermission } from '@/server/auth/can';
import { listDealerLocationProposals } from '@/server/queries/dealer-locations';

export const metadata: Metadata = { title: 'Duyệt toạ độ điểm check-in' };

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const TABS: { value: DealerLocationTab; label: string }[] = [
  { value: 'cho-duyet', label: 'Chờ duyệt' },
  { value: 'da-xu-ly', label: 'Đã xử lý' },
];

export default async function DealerLocationsPage({ searchParams }: PageProps) {
  await requirePermission('admin.dealer-location.approve');
  const input = dealerLocationUrlParams.parse(await searchParams);

  return (
    <>
      <DealerAdminHeader current="/quan-tri/diem-check-in/duyet-toa-do">
        Lần check-in đầu tại điểm chưa có toạ độ hoặc toạ độ ước lượng tạo một đề xuất. Xem ảnh và
        địa chỉ lúc chụp rồi duyệt; từ lượt check-in sau hệ thống so khoảng cách với toạ độ đã
        duyệt.
      </DealerAdminHeader>
      <FilterTabs.Root label="Trạng thái đề xuất toạ độ">
        {TABS.map((tab) => (
          <FilterTabs.Item
            key={tab.value}
            href={`/quan-tri/diem-check-in/duyet-toa-do?tab=${tab.value}`}
            active={tab.value === input.tab}
          >
            {tab.label}
          </FilterTabs.Item>
        ))}
      </FilterTabs.Root>
      <Suspense key={input.tab} fallback={<DataTableSkeleton columns={5} rows={6} />}>
        <ProposalResults input={input} />
      </Suspense>
    </>
  );
}

async function ProposalResults({ input }: { input: ListDealerLocationProposalsInput }) {
  return <DealerLocationsTable data={await listDealerLocationProposals(input)} tab={input.tab} />;
}
