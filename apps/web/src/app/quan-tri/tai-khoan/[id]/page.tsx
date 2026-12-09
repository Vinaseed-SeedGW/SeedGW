import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FormPage } from '@seedgw/ui/form-page';
import { DirectReportsPanel } from '@/features/users/components/direct-reports-panel';
import { UserDevicesPanel } from '@/features/users/components/user-devices-panel';
import { UserEditForm } from '@/features/users/components/user-edit-form';
import { UserSecurityPanel } from '@/features/users/components/user-security-panel';
import { requirePermission } from '@/server/auth/can';
import { getDirectReportsPanel, getUserDetail, getUserFormOptions } from '@/server/queries/users';

export const metadata: Metadata = { title: 'Chi tiết tài khoản' };

type PageProps = { params: Promise<{ id: string }> };

export default async function AccountDetailPage({ params }: PageProps) {
  await requirePermission('admin.user.manage');
  const { id } = await params;
  const user = await getUserDetail(id);
  if (!user) notFound();

  const [options, team] = user.allowed.edit
    ? await Promise.all([
        getUserFormOptions({ editingUserId: user.id, currentManagerIds: user.managerIds }),
        getDirectReportsPanel(user.id),
      ])
    : [null, null];

  return (
    <FormPage title={user.fullName}>
      <p className="mb-3.5 text-sm text-text-muted">
        Mã nhân viên: <b className="text-text">{user.employeeCode}</b>
      </p>
      {options ? (
        // Các khung bên dưới nằm trong UserEditForm để nút Lưu đứng cuối trang.
        <UserEditForm user={user} options={options}>
          {team ? (
            <DirectReportsPanel managerId={user.id} managerName={user.fullName} data={team} />
          ) : null}
          <UserSecurityPanel user={user} />
          <UserDevicesPanel devices={user.devices} />
        </UserEditForm>
      ) : (
        <>
          <p className="rounded-md bg-surface-subtle px-3 py-2">
            Tài khoản này có quyền cao hơn quyền của bạn nên không thể sửa. Vai trò hiện tại:{' '}
            {user.roleNames.join(', ')}.
          </p>
          <UserSecurityPanel user={user} />
          <UserDevicesPanel devices={user.devices} />
        </>
      )}
    </FormPage>
  );
}
