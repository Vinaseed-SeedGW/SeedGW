import { Building2, KeyRound, Mail, Phone, ShieldCheck, UserCheck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@seedgw/ui/page-header';
import { StatusBadge } from '@seedgw/ui/status-badge';
import { requirePermission } from '@/server/auth/can';
import { getMyProfile } from '@/server/queries/profile';

export const metadata: Metadata = { title: 'Hồ sơ của tôi' };

function initialOf(fullName: string): string {
  const words = fullName.trim().split(/\s+/);
  return (words[words.length - 1]?.charAt(0) ?? '').toLocaleUpperCase('vi');
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-tech-tint/65 p-3.5">
      <dt className="text-xs font-bold text-text-muted uppercase">{label}</dt>
      <dd className="mt-1 font-bold break-words text-text">{value}</dd>
    </div>
  );
}

// Mở từ menu tên người dùng ở góc phải. Thông tin do quản trị nhập ở trang Tài khoản, ở đây chỉ xem.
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

      <div className="mt-5 grid max-w-4xl gap-5">
        {/* Khối Hero hồ sơ cá nhân Agri-Tech */}
        <section
          data-guide="profile-hero"
          className="tech-hero-surface tech-reveal relative rounded-3xl p-6 text-primary-foreground sm:p-7"
        >
          <div
            className="tech-hero-grid pointer-events-none absolute inset-0 opacity-60"
            aria-hidden
          />
          <div
            className="tech-orb-1 pointer-events-none absolute -top-16 -right-16 size-56 rounded-full blur-2xl"
            aria-hidden
          />
          <div className="relative flex flex-wrap items-center gap-5">
            <div className="flex size-18 flex-none items-center justify-center rounded-2xl bg-surface text-2xl font-bold text-brand shadow-md ring-4 ring-primary-foreground/25">
              {initialOf(profile.fullName)}
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="tech-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold">
                  <span className="tech-live-dot flex-none" aria-hidden />
                  {profile.employeeCode}
                </span>
                {profile.roleNames.map((role) => (
                  <span
                    key={role}
                    className="tech-glass-pill rounded-full px-3 py-0.5 text-xs font-bold"
                  >
                    {role}
                  </span>
                ))}
              </div>
              <h2 className="text-2xl font-bold">{profile.fullName}</h2>
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-primary-foreground/85">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 size={15} aria-hidden />
                  {profile.orgUnitName ?? 'Chưa gán đơn vị'}
                </span>
                {profile.jobTitle ? (
                  <span className="inline-flex items-center gap-1.5">
                    <UserCheck size={15} aria-hidden />
                    {profile.jobTitle}
                  </span>
                ) : null}
              </p>
            </div>
          </div>
        </section>

        {/* Lưới thông tin Bento */}
        <section className="tech-panel tech-reveal tech-delay-1 rounded-2xl p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
            <h3 className="text-lg font-bold text-brand">Chi tiết tài khoản</h3>
            <StatusBadge tone="brand">{profile.dataScopeLabel}</StatusBadge>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            <InfoTile label="Họ tên" value={profile.fullName} />
            <InfoTile label="Mã nhân viên" value={profile.employeeCode} />
            <InfoTile label="Chức danh" value={profile.jobTitle ?? 'Chưa có'} />
            <InfoTile label="Đơn vị" value={profile.orgUnitName ?? 'Chưa gán đơn vị'} />
            <InfoTile
              label="Vai trò"
              value={profile.roleNames.length > 0 ? profile.roleNames.join(', ') : 'Chưa có'}
            />
            <InfoTile label="Phạm vi dữ liệu" value={profile.dataScopeLabel} />
            <InfoTile
              label="Quản lý"
              value={
                profile.managers.length > 0
                  ? profile.managers
                      .map((manager) => `${manager.fullName} (${manager.employeeCode})`)
                      .join(', ')
                  : 'Chưa gán'
              }
            />
            <InfoTile label="Số điện thoại" value={profile.phone ?? 'Chưa có'} />
            <div className="sm:col-span-2">
              <InfoTile label="Email" value={profile.email ?? 'Chưa có'} />
            </div>
          </dl>

          <div
            data-guide="profile-actions"
            className="mt-6 flex flex-wrap items-center gap-3 border-t border-border/70 pt-5"
          >
            <Link
              href="/doi-mat-khau"
              className="tech-btn-primary inline-flex h-10 items-center gap-2 rounded-xl px-5 font-bold"
            >
              <KeyRound size={16} aria-hidden />
              Đổi mật khẩu
            </Link>
            <Link
              href="/dong-y-cua-toi"
              className="tech-btn-outline inline-flex h-10 items-center gap-2 rounded-xl px-4 font-bold"
            >
              <ShieldCheck size={16} aria-hidden />
              Đồng ý của tôi
            </Link>
            {profile.phone ? (
              <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-text-muted max-sm:ml-0">
                <Phone size={14} aria-hidden />
                {profile.phone}
                {profile.email ? (
                  <>
                    <Mail size={14} className="ml-2" aria-hidden />
                    {profile.email}
                  </>
                ) : null}
              </span>
            ) : null}
          </div>
        </section>
      </div>
    </>
  );
}
