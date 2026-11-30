import type { Metadata } from 'next';
import { Suspense } from 'react';
import {
  badPhonesUrlParams,
  PHONE_ISSUE_LABEL,
  phoneIssueKind,
  type ListBadPhonesInput,
} from '@seedgw/contracts/dealer-cleanup';
import { DataTableSkeleton } from '@seedgw/ui/data-table-skeleton';
import { BadPhonesTable } from '@/features/dealers/components/bad-phones-table';
import { DealerAdminHeader } from '@/features/dealers/components/dealer-admin-tabs';
import { FilterTabs } from '@/features/shell/components/page-tabs';
import { requirePermission } from '@/server/auth/can';
import { getBadPhones } from '@/server/queries/dealer-cleanup';

export const metadata: Metadata = { title: 'Số điện thoại sai dạng' };

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function BadPhonesPage({ searchParams }: PageProps) {
  await requirePermission('admin.dealer.cleanup');
  const input = badPhonesUrlParams.parse(await searchParams);
  return (
    <>
      <DealerAdminHeader current="/quan-tri/dai-ly/so-dien-thoai">
        Số điện thoại đại lý nhập từ hệ thống cũ không đúng dạng 10 số. Sửa lại số đúng, hoặc bỏ số
        để trống chờ người phụ trách cập nhật. Mọi lần sửa đều ghi nhật ký. Khi nối FAST, số đã sửa
        sẽ đồng bộ sang FAST.
      </DealerAdminHeader>
      <Suspense key={JSON.stringify(input)} fallback={<DataTableSkeleton columns={4} rows={8} />}>
        <Results input={input} />
      </Suspense>
    </>
  );
}

async function Results({ input }: { input: ListBadPhonesInput }) {
  const data = await getBadPhones(input);
  const all = Object.values(data.counts).reduce((sum, value) => sum + value, 0);
  const tabs = [
    { value: undefined, label: 'Tất cả', count: all },
    ...phoneIssueKind.options.map((kind) => ({
      value: kind,
      label: PHONE_ISSUE_LABEL[kind],
      count: data.counts[kind] ?? 0,
    })),
  ];
  return (
    <>
      <FilterTabs.Root label="Nhóm số sai">
        {tabs.map((tab) => (
          <FilterTabs.Item
            key={tab.label}
            href={
              tab.value
                ? `/quan-tri/dai-ly/so-dien-thoai?loai=${tab.value}`
                : '/quan-tri/dai-ly/so-dien-thoai'
            }
            active={tab.value === input.kind}
            count={tab.count}
          >
            {tab.label}
          </FilterTabs.Item>
        ))}
      </FilterTabs.Root>
      <BadPhonesTable data={data} kind={input.kind} />
    </>
  );
}
