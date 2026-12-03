import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { usersUrlParams, type ListUsersInput } from '@seedgw/contracts/users';
import { DataTableSkeleton } from '@seedgw/ui/data-table-skeleton';
import { PageHeader } from '@seedgw/ui/page-header';
import { Can } from '@/features/auth/components/can';
import { ManagedUsersTable } from '@/features/users/components/managed-users-table';
import { UsersExportButton } from '@/features/users/components/users-export-button';
import { UsersTable } from '@/features/users/components/users-table';
import { can, requirePermission } from '@/server/auth/can';
import { requireUser } from '@/server/auth/current-user';
import { listUserOrgUnitFilter, listUsers } from '@/server/queries/users';

export const metadata: Metadata = { title: 'Tài khoản' };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AccountsPage({ searchParams }: PageProps) {
  await requirePermission('admin.user.read');
  const input = usersUrlParams.parse(await searchParams);

  return (
    <>
      <PageHeader.Root>
        <PageHeader.Heading>
          <PageHeader.Title>Tài khoản</PageHeader.Title>
        </PageHeader.Heading>
        <Can permission="admin.user.manage">
          <PageHeader.Actions>
            <Link
              href="/quan-tri/tai-khoan/nhap-excel"
              className="inline-flex h-9.5 items-center rounded-md border border-brand bg-surface px-4 font-bold text-brand hover:bg-brand-soft"
            >
              Nhập từ Excel
            </Link>
            <Link
              href="/quan-tri/tai-khoan/tao-moi"
              className="inline-flex h-9.5 items-center rounded-md bg-brand px-4 font-bold text-primary-foreground hover:bg-brand-hover"
            >
              Tạo tài khoản
            </Link>
          </PageHeader.Actions>
        </Can>
      </PageHeader.Root>
      {/* Khong dat key theo bo loc de thanh cong cu khong mat focus khi dang go tim kiem. */}
      <Suspense fallback={<DataTableSkeleton columns={7} rows={10} />}>
        <AccountsResults input={input} />
      </Suspense>
    </>
  );
}

async function AccountsResults({ input }: { input: ListUsersInput }) {
  const [user, data, orgUnitOptions] = await Promise.all([
    requireUser(),
    listUsers(input),
    listUserOrgUnitFilter(),
  ]);
  const exportButton = (
    <Can permission="admin.user.export">
      <UsersExportButton
        filter={{ q: input.q, status: input.status, orgUnitId: input.orgUnitId, sort: input.sort }}
      />
    </Can>
  );

  return can(user, 'admin.user.manage') ? (
    <ManagedUsersTable data={data} orgUnitOptions={orgUnitOptions}>
      {exportButton}
    </ManagedUsersTable>
  ) : (
    <UsersTable data={data} orgUnitOptions={orgUnitOptions}>
      {exportButton}
    </UsersTable>
  );
}
