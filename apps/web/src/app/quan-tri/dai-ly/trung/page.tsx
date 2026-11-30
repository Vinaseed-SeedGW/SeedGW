import type { Metadata } from 'next';
import { Suspense } from 'react';
import {
  DUPLICATE_TAB_LABEL,
  DUPLICATE_TABS,
  duplicatesUrlParams,
  type ListDuplicatesInput,
} from '@seedgw/contracts/dealer-cleanup';
import { DataTableSkeleton } from '@seedgw/ui/data-table-skeleton';
import { DealerAdminHeader } from '@/features/dealers/components/dealer-admin-tabs';
import { DuplicateGroups } from '@/features/dealers/components/duplicate-groups';
import { FilterTabs } from '@/features/shell/components/page-tabs';
import { requirePermission } from '@/server/auth/can';
import { getDuplicateGroups } from '@/server/queries/dealer-cleanup';

export const metadata: Metadata = { title: 'Đại lý trùng' };

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function DuplicateDealersPage({ searchParams }: PageProps) {
  await requirePermission('admin.dealer.cleanup');
  const input = duplicatesUrlParams.parse(await searchParams);
  return (
    <>
      <DealerAdminHeader current="/quan-tri/dai-ly/trung">
        Các đại lý đang hoạt động cùng số điện thoại hoặc mã số thuế. Xem từng nhóm, chọn bản giữ
        lại rồi gộp; nhóm là các đại lý khác nhau thì bấm Không phải trùng. Hai đại lý cùng có mã
        FAST cần gộp trên FAST trước. Chỉ thấy đại lý trong phạm vi của bạn.
      </DealerAdminHeader>
      <Suspense key={JSON.stringify(input)} fallback={<DataTableSkeleton columns={5} rows={6} />}>
        <Results input={input} />
      </Suspense>
    </>
  );
}

async function Results({ input }: { input: ListDuplicatesInput }) {
  const data = await getDuplicateGroups(input);
  return (
    <>
      <FilterTabs.Root label="Loại trùng">
        {DUPLICATE_TABS.map((tab) => (
          <FilterTabs.Item
            key={tab}
            href={`/quan-tri/dai-ly/trung?tab=${tab}`}
            active={tab === input.tab}
            count={data.counts[tab] ?? 0}
          >
            {DUPLICATE_TAB_LABEL[tab]}
          </FilterTabs.Item>
        ))}
      </FilterTabs.Root>
      <form method="get" className="mt-3 flex flex-wrap items-end gap-2">
        <input type="hidden" name="tab" value={input.tab} />
        <label className="grid gap-1 text-sm">
          Tìm theo số hoặc mã số thuế
          <input
            name="q"
            defaultValue={input.q ?? ''}
            inputMode="numeric"
            className="h-9.5 rounded-md border border-input bg-surface px-2.5"
          />
        </label>
        <button
          type="submit"
          className="h-9.5 rounded-md border border-brand bg-surface px-4 font-bold text-brand hover:bg-brand-soft"
        >
          Tìm
        </button>
      </form>
      <DuplicateGroups data={data} tab={input.tab} />
    </>
  );
}
