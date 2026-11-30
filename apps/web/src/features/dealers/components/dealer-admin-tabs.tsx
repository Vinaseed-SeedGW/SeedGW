import type { ReactNode } from 'react';
import { canAccessPath } from '@seedgw/contracts/access';
import { SectionTabs } from '@/features/shell/components/page-tabs';
import { getNavCounts } from '@/features/shell/nav-counts';
import { DEALER_ADMIN_TABS } from '@/features/shell/navigation';
import { requireUser } from '@/server/auth/current-user';

/** Tab các phần của Quản trị, Đại lý; chỉ hiện tab người dùng mở được, kèm số việc đang chờ. */
export async function DealerAdminTabs({ current }: { current: string }) {
  const user = await requireUser();
  const tabs = DEALER_ADMIN_TABS.filter((tab) => canAccessPath(user.permissions, tab.href));
  if (tabs.length < 2) return null;
  const counts = await getNavCounts(tabs.map((tab) => tab.href));
  return (
    <SectionTabs.Root label="Các phần của Đại lý">
      {tabs.map((tab) => (
        <SectionTabs.Item
          key={tab.href}
          href={tab.href}
          active={tab.href === current}
          count={counts.get(tab.href)}
        >
          {tab.label}
        </SectionTabs.Item>
      ))}
    </SectionTabs.Root>
  );
}

/** Đầu trang chung cho các tab của Quản trị, Đại lý: tiêu đề Đại lý, tab, mô tả của phần đang mở. */
export function DealerAdminHeader({ current, children }: { current: string; children: ReactNode }) {
  return (
    <>
      <h1 className="text-2xl font-bold text-brand">Đại lý</h1>
      <DealerAdminTabs current={current} />
      <p className="mt-3 max-w-3xl text-text-muted">{children}</p>
    </>
  );
}
