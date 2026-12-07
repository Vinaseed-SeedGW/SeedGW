import type { Metadata } from 'next';
import Link from 'next/link';
import { DealerAdminTabs } from '@/features/dealers/components/dealer-admin-tabs';
import { DealerListPage } from '@/features/dealers/components/dealer-pages';
import { can } from '@/server/auth/can';
import { requireUser } from '@/server/auth/current-user';

export const metadata: Metadata = { title: 'Điểm check-in' };

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function QuanTriDealersPage({ searchParams }: PageProps) {
  const user = await requireUser();
  const canAdd = can(user, 'admin.dealer-proposal.approve');
  const canImport = can(user, 'admin.dealer.manage');
  return (
    <DealerListPage
      basePath="/quan-tri/diem-check-in"
      searchParams={searchParams}
      description="Các điểm nhân viên check-in. Mỗi điểm chỉ gồm tên, địa chỉ, toạ độ; không chia theo người hay đơn vị phụ trách. Nhân viên chỉ thấy điểm gần mình trên app."
      tabs={<DealerAdminTabs current="/quan-tri/diem-check-in" />}
      actions={
        canAdd || canImport ? (
          <div className="flex flex-wrap items-center gap-2">
            {canImport ? (
              <Link
                href="/quan-tri/diem-check-in/nhap-excel"
                className="inline-flex h-9.5 items-center rounded-md border border-brand bg-surface px-4 font-bold text-brand hover:bg-brand-soft"
              >
                Nhập Excel
              </Link>
            ) : null}
            {canAdd ? (
              <Link
                href="/quan-tri/diem-check-in/tao-moi"
                className="inline-flex h-9.5 items-center rounded-md bg-brand px-4 font-bold text-primary-foreground hover:bg-brand-hover"
              >
                Thêm điểm
              </Link>
            ) : null}
          </div>
        ) : null
      }
    />
  );
}
