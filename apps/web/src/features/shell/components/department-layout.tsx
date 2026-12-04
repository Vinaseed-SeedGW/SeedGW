import Link from 'next/link';
import type { ReactNode } from 'react';
import { canAccessDepartment, canAccessPath } from '@seedgw/contracts/access';
import { DEPARTMENTS, type DepartmentSlug } from '@seedgw/contracts/departments';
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
import { DEPARTMENT_NAV, navItemPages } from '@/features/shell/navigation';
import { SupportLauncher } from '@/features/support/components/support-launcher';
import { requireDepartmentAccess } from '@/server/auth/can';

type DepartmentLayoutProps = {
  slug: DepartmentSlug;
  children: ReactNode;
};

const SWITCHER_LINK_CLASS = 'hover:bg-brand-soft block rounded-sm px-2.5 py-1.5 whitespace-nowrap';

export async function DepartmentLayout({ slug, children }: DepartmentLayoutProps) {
  const user = await requireDepartmentAccess(slug);
  const current = DEPARTMENTS.find((department) => department.slug === slug);
  // Mục có tab hiện khi mở được ít nhất một tab, bấm vào mở tab đầu tiên được phép; số chờ cộng của các tab.
  const groups = DEPARTMENT_NAV[slug]
    .map((group) => ({
      ...group,
      items: group.items.flatMap((item) => {
        const allowed = navItemPages(item).filter((page) =>
          canAccessPath(user.permissions, page.href),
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
      <AppShell.Sidebar homeHref="/hub">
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
              homeHref={`/${slug}`}
              pageHrefs={groups.flatMap((group) => group.items.flatMap((item) => item.allowed))}
            />
            <AppShell.Breadcrumb>
              <DepartmentBreadcrumb departmentName={current?.name ?? ''} pages={pages} />
            </AppShell.Breadcrumb>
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
            <SystemFeaturesButton />
            <NotificationBell />
            <span className="hidden flex-none sm:inline">{user.fullName}</span>
            <LogoutButton />
          </AppShell.Header>
          <AppShell.Content>{children}</AppShell.Content>
          <AppFooter variant="compact" />
          <SupportLauncher />
        </BackTargetProvider>
      </AppShell.Main>
    </AppShell.Root>
  );
}
