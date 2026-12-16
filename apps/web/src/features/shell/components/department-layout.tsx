import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import {
  canAccessDepartment,
  canAccessPath,
  departmentLanding,
  FORBIDDEN_PATH,
} from '@seedgw/contracts/access';
import { DEPARTMENTS, type DepartmentSlug } from '@seedgw/contracts/departments';
import { FEATURES } from '@seedgw/contracts/features';
import { DEFAULT_LANDING_PATH, SUPPORT_PATH } from '@seedgw/contracts/landing';
import { AppFooter } from '@seedgw/ui/app-footer';
import { AppShell } from '@seedgw/ui/app-shell';
import { GuideProvider } from '@/features/guide/components/guide-provider';
import { GuideTrigger } from '@/features/guide/components/guide-trigger';
import { NotificationBell } from '@/features/notifications/components/notification-bell';
import { GlobalSearch } from '@/features/shell/components/global-search';
import { BackTargetProvider } from '@/features/shell/components/back-target';
import { HeaderBackButton } from '@/features/shell/components/header-back-button';
import { ImpersonationBanner } from '@/features/shell/components/impersonation-banner';
import { SystemFeaturesButton } from '@/features/shell/components/system-features-button';
import { UserMenu } from '@/features/shell/components/user-menu';
import { listSearchPages } from '@/features/shell/search-pages';
import { getNavCounts } from '@/features/shell/nav-counts';
import { ADMIN_NAV, MAIN_NAV, USER_MENU_PAGES } from '@/features/shell/navigation';
import { LastPageTracker } from '@/features/support/components/last-page-tracker';
import { can, requireDepartmentAccess } from '@/server/auth/can';
import { getSeenGuides } from '@/server/queries/guide';

type DepartmentLayoutProps = {
  slug: DepartmentSlug;
  children: ReactNode;
};

/**
 * Khung trang web (10/12/2026): menu chính Check-in, Bản đồ, Tổng hợp, Hỗ trợ trên thanh xanh; tên người dùng ở góc
 * phải mở menu Quản trị hệ thống, Hồ sơ của tôi, Đăng xuất. Trong khu /quan-tri có thêm thanh nhóm chức năng thả
 * xuống. Mục và nhóm hiện theo quyền của từng vai trò.
 */
export async function DepartmentLayout({ slug, children }: DepartmentLayoutProps) {
  const user = await requireDepartmentAccess(slug);
  const allowed = (href: string) => canAccessPath(user.permissions, href);
  const mainItems = MAIN_NAV.filter((item) => allowed(item.href));
  const userPages = USER_MENU_PAGES.filter((item) => allowed(item.href));
  const adminGroups = ADMIN_NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => allowed(item.href)),
  })).filter((group) => group.items.length > 0);
  const adminHrefs = adminGroups.flatMap((group) => group.items.map((item) => item.href));
  // Mở thẳng trang quản trị đầu tiên của vai trò (Quản trị đơn vị vào Hộp hỗ trợ), không qua trang chuyển tiếp.
  const adminLanding = departmentLanding('quan-tri', user.roleCodes, user.permissions);
  const adminHref =
    adminGroups.length === 0
      ? null
      : adminLanding === FORBIDDEN_PATH
        ? adminHrefs[0]
        : adminLanding;

  const [counts, seenGuides] = await Promise.all([
    getNavCounts([...mainItems.map((item) => item.href), ...adminHrefs]),
    getSeenGuides(),
  ]);
  const countOf = (href: string) => counts.get(href) ?? 0;
  const adminCount = adminHrefs.reduce((sum, href) => sum + countOf(href), 0);
  const pageHrefs = [
    ...mainItems.map((item) => item.href),
    ...userPages.map((item) => item.href),
    ...adminHrefs,
  ];

  const current = DEPARTMENTS.find((department) => department.slug === slug);
  const otherDepartments = DEPARTMENTS.filter(
    (department) =>
      department.slug !== slug && canAccessDepartment(user.permissions, department.slug),
  );

  return (
    <GuideProvider
      employeeCode={user.employeeCode}
      isTeamViewer={can(user, 'sales.dashboard.read')}
      hasAdminAccess={adminGroups.length > 0}
      seenOnServer={seenGuides}
      canAutoLaunch={user.impersonator === null}
    >
      <AppShell.Root navHrefs={mainItems.map((item) => item.href)}>
        <AppShell.Header>
          <ImpersonationBanner />
          <AppShell.TopBar homeHref={DEFAULT_LANDING_PATH}>
            <AppShell.TopNav>
              {mainItems.map((item) => (
                <AppShell.NavItem
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  count={countOf(item.href)}
                >
                  <item.icon aria-hidden />
                </AppShell.NavItem>
              ))}
            </AppShell.TopNav>
            <AppShell.TopBarEnd>
              {FEATURES.hub ? (
                <>
                  <AppShell.Dropdown label={current?.name ?? 'Bộ phận'} align="end" tone="bar">
                    <AppShell.DropdownLink href="/hub">Về Hub</AppShell.DropdownLink>
                    {otherDepartments.map((department) => (
                      <AppShell.DropdownLink key={department.slug} href={`/${department.slug}`}>
                        {department.name}
                      </AppShell.DropdownLink>
                    ))}
                  </AppShell.Dropdown>
                  <GlobalSearch pages={listSearchPages(user.permissions)} />
                </>
              ) : null}
              {FEATURES.advancedAdmin ? <SystemFeaturesButton /> : null}
              {FEATURES.notifications ? <NotificationBell /> : null}
              <GuideTrigger />
              <div data-guide="user-menu">
                <UserMenu
                  fullName={user.fullName}
                  employeeCode={user.employeeCode}
                  adminHref={adminHref ?? null}
                  adminHrefs={adminHrefs}
                  adminCount={adminCount}
                  pages={userPages.map(({ label, href }) => ({ label, href }))}
                />
              </div>
            </AppShell.TopBarEnd>
          </AppShell.TopBar>
        </AppShell.Header>
        {slug === 'quan-tri' && adminGroups.length > 0 ? (
          <AppShell.SubBar title="Quản trị hệ thống">
            {adminGroups.map((group) => {
              const hrefs = group.items.map((item) => item.href);
              return (
                <AppShell.Dropdown
                  key={group.label}
                  label={group.label}
                  hrefs={hrefs}
                  count={hrefs.reduce((sum, href) => sum + countOf(href), 0)}
                  align="start"
                  tone="subbar"
                >
                  {group.items.map((item) => (
                    <AppShell.DropdownLink
                      key={item.href}
                      href={item.href}
                      count={countOf(item.href)}
                    >
                      <item.icon aria-hidden />
                      {item.label}
                    </AppShell.DropdownLink>
                  ))}
                </AppShell.Dropdown>
              );
            })}
          </AppShell.SubBar>
        ) : null}

        <BackTargetProvider>
          <AppShell.Content>
            <div className="mb-3 empty:hidden">
              <HeaderBackButton homeHref={DEFAULT_LANDING_PATH} pageHrefs={pageHrefs} />
            </div>
            {children}
          </AppShell.Content>
          <AppFooter
            variant="compact"
            extra={
              allowed(SUPPORT_PATH) ? (
                <Link href={SUPPORT_PATH} className="font-bold text-brand hover:underline">
                  Hỗ trợ
                </Link>
              ) : undefined
            }
          />
          <Suspense fallback={null}>
            <LastPageTracker />
          </Suspense>
        </BackTargetProvider>
      </AppShell.Root>
    </GuideProvider>
  );
}
