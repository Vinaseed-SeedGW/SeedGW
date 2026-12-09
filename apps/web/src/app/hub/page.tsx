import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Settings,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { APP_NAME } from '@seedgw/config/brand';
import type { DepartmentSlug } from '@seedgw/contracts/departments';
import { formatDate, formatNumber } from '@seedgw/contracts/format';
import { FEATURES } from '@seedgw/contracts/features';
import { DEFAULT_LANDING_PATH } from '@seedgw/contracts/landing';
import { Can } from '@/features/auth/components/can';
import { HubLayout } from '@/features/shell/components/hub-layout';
import { TechVisualHub } from '@/features/shell/components/tech-visual-showcase';
import { listSearchPages } from '@/features/shell/search-pages';
import { requireUser } from '@/server/auth/current-user';
import { getHubSummary } from '@/server/queries/hub';
import { getRecentNotifications } from '@/server/queries/notifications';

export const metadata: Metadata = { title: 'Hub' };

const DEPARTMENT_ICON: Record<DepartmentSlug, LucideIcon> = {
  'kinh-doanh': Briefcase,
  'quan-tri': Settings,
};

const TILE_CLASS =
  'tech-card tech-reveal group flex flex-col rounded-xl p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

export default async function HubPage() {
  if (!FEATURES.hub) redirect(DEFAULT_LANDING_PATH);
  const [user, summary, notifications] = await Promise.all([
    requireUser(),
    getHubSummary(),
    getRecentNotifications(5),
  ]);
  const waiting = summary.todos.filter((todo) => todo.count > 0);
  const totalWaiting = waiting.reduce((sum, todo) => sum + todo.count, 0);
  const todayText = formatDate(new Date().toISOString());

  return (
    <HubLayout userName={user.fullName} searchPages={listSearchPages(user.permissions)}>
      <section className="tech-hero-surface tech-reveal rounded-2xl p-6 text-primary-foreground sm:p-7">
        <div className="tech-hero-grid pointer-events-none absolute inset-0" aria-hidden />
        <div
          className="tech-orb-1 pointer-events-none absolute -top-20 -right-16 size-64 rounded-full"
          aria-hidden
        />
        <div
          className="tech-orb-2 pointer-events-none absolute -bottom-24 left-1/3 size-56 rounded-full"
          aria-hidden
        />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="tech-glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1 font-bold">
                <span className="tech-live-dot-gold flex-none" aria-hidden />
                <span>Không gian số {APP_NAME}</span>
              </span>
              <span className="tech-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1">
                <Sparkles size={13} aria-hidden />
                <span>Hôm nay, {todayText}</span>
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-bold sm:text-3xl">Xin chào, {user.fullName}</h1>
            <p className="mt-1.5 max-w-xl text-sm text-primary-foreground/85">
              Trung tâm điều hành thị trường và check-in của Phòng ĐMST&CĐS. Chọn Dashboard để xem
              nhanh số liệu hoặc vào bộ phận làm việc của bạn.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <Can permission="sales.dashboard.read">
                <Link
                  href="/dashboard"
                  className="inline-flex h-9.5 items-center gap-2 rounded-lg bg-surface px-4 text-sm font-bold text-brand shadow-sm transition-colors hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"
                >
                  <BarChart3 size={16} aria-hidden />
                  <span>Mở Dashboard</span>
                  <ArrowRight size={15} aria-hidden />
                </Link>
              </Can>
              <span className="tech-glass-pill inline-flex h-9.5 items-center gap-2 rounded-lg px-3.5 text-sm">
                <span className="font-bold tabular-nums">{formatNumber(totalWaiting)}</span>
                <span className="text-primary-foreground/85">việc đang chờ bạn</span>
              </span>
            </div>
          </div>

          <TechVisualHub />
        </div>
      </section>

      <div className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-4">
        <Can permission="sales.dashboard.read">
          <Link
            href="/dashboard"
            className="tech-card-featured tech-reveal tech-delay-1 group flex flex-col rounded-xl p-5 text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <div
              className="tech-hero-grid pointer-events-none absolute inset-0 opacity-60"
              aria-hidden
            />
            <span className="relative z-10 flex items-start justify-between gap-3">
              <span className="tech-glass-pill inline-flex size-12 items-center justify-center rounded-xl">
                <BarChart3 size={24} aria-hidden />
              </span>
              <ChevronRight
                size={20}
                className="mt-1 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden
              />
            </span>
            <span className="relative z-10 mt-4 flex items-center gap-2 text-lg font-bold">
              <span>Dashboard</span>
              <span className="tech-live-dot-gold flex-none" aria-hidden />
            </span>
            <span className="relative z-10 mt-1 text-sm text-primary-foreground/85">
              Lượt ghé thăm, kỷ luật check-in, điểm được ghé và xếp hạng trong phạm vi của bạn.
            </span>
            <span className="relative z-10 mt-auto flex items-center justify-between border-t border-primary-foreground/20 pt-3.5 text-sm font-bold">
              <span>Xem số liệu trực quan</span>
              <ArrowRight
                size={16}
                className="transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden
              />
            </span>
          </Link>
        </Can>

        {summary.departments.map((department, index) => {
          const Icon = DEPARTMENT_ICON[department.slug];
          const delayClass = index === 0 ? 'tech-delay-2' : 'tech-delay-3';
          return (
            <Link
              key={department.slug}
              href={`/${department.slug}`}
              className={`${TILE_CLASS} ${delayClass}`}
            >
              <span className="flex items-start justify-between gap-3">
                <span className="inline-flex size-12 items-center justify-center rounded-xl bg-brand-soft text-brand transition-colors group-hover:bg-brand group-hover:text-primary-foreground">
                  <Icon size={24} aria-hidden />
                </span>
                <ChevronRight
                  size={20}
                  className="mt-1 text-text-muted transition-transform duration-200 group-hover:translate-x-1 group-hover:text-brand"
                  aria-hidden
                />
              </span>
              <span className="mt-4 text-lg font-bold text-brand">{department.name}</span>
              <span className="mt-1 text-sm text-text-muted">{department.description}</span>
              <span className="mt-auto flex items-baseline gap-2 border-t border-border pt-3.5">
                <span className="text-3xl font-bold text-text tabular-nums">
                  {formatNumber(department.pendingCount)}
                </span>
                <span className="text-sm text-text-muted">việc chờ xử lý</span>
              </span>
            </Link>
          );
        })}
      </div>

      {summary.departments.length === 0 ? (
        <p className="tech-panel mt-5 rounded-xl p-4 text-text-muted">
          Tài khoản của bạn chưa được cấp quyền vào bộ phận nào. Vui lòng liên hệ quản trị hệ thống.
        </p>
      ) : null}

      {summary.supportOverdue !== null && summary.supportOverdue > 0 ? (
        <Link
          href="/quan-tri/ho-tro?xem=dang-mo&han=qua-han"
          className="tech-reveal mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-danger bg-danger-soft p-4 shadow-sm transition-colors hover:border-brand focus-visible:outline-2 focus-visible:outline-brand"
        >
          <span className="inline-flex size-10 flex-none items-center justify-center rounded-lg bg-surface text-danger">
            <AlertTriangle size={20} aria-hidden />
          </span>
          <span className="flex flex-wrap items-baseline gap-2">
            <span className="text-2xl font-bold text-danger tabular-nums">
              {formatNumber(summary.supportOverdue)}
            </span>
            <span className="font-bold text-text">yêu cầu hỗ trợ quá hạn</span>
            <span className="text-sm text-text-muted">
              Quá hạn phản hồi đầu hoặc hạn xử lý theo Tham số. Bấm để xem.
            </span>
          </span>
        </Link>
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {summary.todos.length > 0 ? (
          <section className="tech-panel tech-reveal tech-delay-3 rounded-xl p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex size-9 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <ClipboardList size={18} aria-hidden />
                </span>
                <h2 className="text-lg font-bold">Việc cần làm của tôi</h2>
              </div>
              {waiting.length > 0 ? (
                <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-bold tabular-nums">
                  {formatNumber(totalWaiting)} việc
                </span>
              ) : null}
            </div>
            {waiting.length === 0 ? (
              <p className="mt-4 flex items-center gap-2 rounded-lg bg-brand-soft/60 px-3.5 py-3 text-sm text-brand">
                <CheckCircle2 size={18} aria-hidden />
                <span>Không có việc nào đang chờ bạn. Mọi hạng mục đều gọn gàng.</span>
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {waiting.map((todo) => (
                  <li key={todo.key}>
                    <Link
                      href={todo.href}
                      className="flex min-h-12 items-center justify-between gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-brand-soft/60 hover:text-brand focus-visible:outline-2 focus-visible:outline-brand"
                    >
                      <span>{todo.label}</span>
                      <span className="inline-flex min-w-8 items-center justify-center rounded-full bg-warning-soft px-2.5 py-0.5 text-sm font-bold tabular-nums">
                        {formatNumber(todo.count)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}

        <section className="tech-panel tech-reveal tech-delay-4 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex size-9 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Bell size={18} aria-hidden />
              </span>
              <h2 className="text-lg font-bold">Thông báo gần đây</h2>
            </div>
            <span className="flex flex-wrap gap-x-4 text-sm">
              <Link href="/dong-y-cua-toi" className="font-bold text-brand hover:underline">
                Đồng ý của tôi
              </Link>
              <Link href="/thong-bao" className="font-bold text-brand hover:underline">
                Xem tất cả
              </Link>
            </span>
          </div>
          {notifications.length === 0 ? (
            <p className="mt-4 rounded-lg bg-surface-subtle px-3.5 py-3 text-sm text-text-muted">
              Chưa có thông báo nào.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {notifications.map((notification) => (
                <li key={notification.id} className="py-1.5">
                  <Link
                    href={notification.href ?? '/thong-bao'}
                    className="flex items-start gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-brand-soft/60 hover:text-brand focus-visible:outline-2 focus-visible:outline-brand"
                  >
                    <span
                      className={`mt-1.5 size-2 flex-none rounded-full ${
                        notification.read ? 'bg-border' : 'bg-brand'
                      }`}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1">
                      <span className={`block ${notification.read ? '' : 'font-bold'}`}>
                        {notification.title}
                      </span>
                      <span className="block text-sm text-text-muted">{notification.body}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </HubLayout>
  );
}
