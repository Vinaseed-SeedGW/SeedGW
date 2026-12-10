import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@seedgw/ui/page-header';
import { requirePermission } from '@/server/auth/can';
import { getMyProfile } from '@/server/queries/profile';

export const metadata: Metadata = { title: 'Hồ sơ của tôi' };

const ACTION_LINK =
  'flex h-9.5 items-center rounded-md border border-brand bg-surface px-4 font-bold text-brand hover:bg-brand-soft';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-3">
      <dt className="text-text-muted">{label}</dt>
      <dd className="font-bold break-words">{value}</dd>
    </div>
  );
}

// 10/12/2026: mở từ menu tên người dùng ở góc phải. Thông tin do quản trị nhập ở trang Tài khoản, ở đây chỉ xem.
export default async function MyProfilePage() {
  await requirePermission('sales.check-in.read');
  const profile = await getMyProfile();

  return (
    <>
      <PageHeader.Root>
        <PageHeader.Heading>
          <PageHeader.Title>Hồ sơ của tôi</PageHeader.Title>
          <PageHeader.Description>
            Thông tin sai thì gửi yêu cầu ở trang Hỗ trợ để quản trị sửa.
          </PageHeader.Description>
        </PageHeader.Heading>
      </PageHeader.Root>
      <section className="mt-4 max-w-3xl rounded-md border border-border bg-surface p-4">
        <dl className="grid gap-3">
          <Row label="Họ tên" value={profile.fullName} />
          <Row label="Mã nhân viên" value={profile.employeeCode} />
          <Row label="Chức danh" value={profile.jobTitle ?? 'Chưa có'} />
          <Row label="Đơn vị" value={profile.orgUnitName ?? 'Chưa gán đơn vị'} />
          <Row
            label="Vai trò"
            value={profile.roleNames.length > 0 ? profile.roleNames.join(', ') : 'Chưa có'}
          />
          <Row label="Phạm vi dữ liệu" value={profile.dataScopeLabel} />
          <Row
            label="Quản lý"
            value={
              profile.managers.length > 0
                ? profile.managers
                    .map((manager) => `${manager.fullName} (${manager.employeeCode})`)
                    .join(', ')
                : 'Chưa gán'
            }
          />
          <Row label="Số điện thoại" value={profile.phone ?? 'Chưa có'} />
          <Row label="Email" value={profile.email ?? 'Chưa có'} />
        </dl>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/doi-mat-khau" className={ACTION_LINK}>
            Đổi mật khẩu
          </Link>
          <Link href="/dong-y-cua-toi" className={ACTION_LINK}>
            Đồng ý của tôi
          </Link>
        </div>
      </section>
    </>
  );
}
