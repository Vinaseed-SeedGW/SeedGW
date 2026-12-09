import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { canAccessDepartment, canAccessPath, supportButtonMode } from '@seedgw/contracts/access';
import { DEPARTMENTS, type DepartmentSlug } from '@seedgw/contracts/departments';
import { FEATURES } from '@seedgw/contracts/features';
import { DEFAULT_LANDING_PATH } from '@seedgw/contracts/landing';
import { AppFooter } from '@seedgw/ui/app-footer';
import { AppShell } from '@seedgw/ui/app-shell';
import { LogoutButton } from '@/features/auth/components/logout-button';
import { DepartmentBreadcrumb } from '@/features/shell/components/department-breadcrumb';
import { NotificationBell } from '@/features/notifications/components/notification-bell';
import { GlobalSearch } from '@/features/shell/components/global-search';
import { BackTargetProvider } from '@/features/shell/components/back-target';
import { HeaderBackButton } from '@/features/shell/components/header-back-button';
import { ImpersonationBanner } from '@/features/shell/components/impersonation-banner';
import { SystemFeaturesButton } from '@/features/shell/components/system-features-button';
import { listSearchPages } from '@/features/shell/search-pages';
import { getNavCounts } from '@/features/shell/nav-counts';
import { BUG_REPORT_PATH, navItemPages, sidebarNav } from '@/features/shell/navigation';
import { LastPageTracker } from '@/features/support/components/last-page-tracker';
import { requireDepartmentAccess } from '@/server/auth/can';

type DepartmentLayoutProps = {
  slug: DepartmentSlug;
  children: ReactNode;
};

const SWITCHER_LINK_CLASS = 'hover:bg-brand-soft block rounded-sm px-2.5 py-1.5 whitespace-nowrap';

export async function DepartmentLayout({ slug, children }: DepartmentLayoutProps) {
  const user = await requireDepartmentAccess(slug);
  const current = DEPARTMENTS.find((department) => department.slug === slug);
  // Quản trị hệ thống nhận báo lỗi, không tự gửi cho mình.
  const hideBugReport = supportButtonMode(user.permissions, user.dataScope) === 'SYSTEM_HANDLER';
  // Mục có tab hiện khi mở được ít nhất một tab, bấm vào mở tab đầu tiên được phép; số chờ cộng của các tab.
  const groups = sidebarNav(slug)
    .map((group) => ({
      ...group,
      items: group.items.flatMap((item) => {
        const allowed = navItemPages(item).filter(
          (page) =>
            canAccessPath(user.permissions, page.href) &&
            !(hideBugReport && page.href === BUG_REPORT_PATH),
        );
        const first = allowed[0];
        return first
          ? [{ ...item, href: first.href, allowed: allowed.map((page) => page.href) }]
          : [];
      }),
    }))
    .filter((group) => group.items.length > 0);
  const pages = groups.flatMap((group) => group.items.map(({ href, label }) => ({ href, label })));
  const navCounts = await getNavCounts(
    groups.flatMap((group) => group.items.flatMap((item) => item.allowed)),
  );
  const counts = new Map(
    groups.flatMap((group) =>
      group.items.map(
        (item) =>
          [
            item.href,
            item.allowed.reduce((sum, href) => sum + (navCounts.get(href) ?? 0), 0),
          ] as const,
      ),
    ),
  );
  const otherDepartments = DEPARTMENTS.filter(
    (department) =>
      department.slug !== slug && canAccessDepartment(user.permissions, department.slug),
  );

  return (
    <AppShell.Root navHrefs={pages.map((page) => page.href)}>
      <AppShell.Sidebar homeHref={DEFAULT_LANDING_PATH}>
        {groups.map((group, index) => (
          <AppShell.NavGroup key={group.label ?? index} label={group.label}>
            {group.items.map((item) => (
              <AppShell.NavItem
                key={item.href}
                href={item.href}
                label={item.label}
                count={counts.get(item.href)}
              >
                <item.icon aria-hidden />
              </AppShell.NavItem>
            ))}
          </AppShell.NavGroup>
        ))}
      </AppShell.Sidebar>
      <AppShell.Main>
        <BackTargetProvider>
          <ImpersonationBanner />
          <AppShell.Header>
            <HeaderBackButton
              homeHref={FEATURES.hub ? `/${slug}` : DEFAULT_LANDING_PATH}
              pageHrefs={groups.flatMap((group) => group.items.flatMap((item) => item.allowed))}
            />
            <AppShell.Breadcrumb>
              <DepartmentBreadcrumb
                departmentName={FEATURES.hub ? (current?.name ?? '') : null}
                pages={pages}
              />
            </AppShell.Breadcrumb>
            {FEATURES.hub ? (
              <>
                <AppShell.DeptSwitcher label={current?.name ?? 'Bộ phận'}>
                  <Link href="/hub" className={SWITCHER_LINK_CLASS}>
                    Về Hub
                  </Link>
                  {otherDepartments.map((department) => (
                    <Link
                      key={department.slug}
                      href={`/${department.slug}`}
                      className={SWITCHER_LINK_CLASS}
                    >
                      {department.name}
                    </Link>
                  ))}
                </AppShell.DeptSwitcher>
                <GlobalSearch pages={listSearchPages(user.permissions)} />
              </>
            ) : null}
            {FEATURES.advancedAdmin ? <SystemFeaturesButton /> : null}
            {FEATURES.notifications ? <NotificationBell /> : null}
            <span className="hidden flex-none sm:inline">{user.fullName}</span>
            <LogoutButton />
          </AppShell.Header>
          <AppShell.Content>{children}</AppShell.Content>
          <AppFooter
            variant="compact"
            extra={
              hideBugReport ? undefined : (
                <Link href={BUG_REPORT_PATH} className="font-bold text-brand hover:underline">
                  Báo lỗi
                </Link>
              )
            }
          />
          <Suspense fallback={null}>
            <LastPageTracker />
          </Suspense>
        </BackTargetProvider>
      </AppShell.Main>
    </AppShell.Root>
  );
}
