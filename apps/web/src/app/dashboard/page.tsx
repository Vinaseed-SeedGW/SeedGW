import {
  Activity,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  FileChartColumn,
  LifeBuoy,
  MapPin,
  Navigation,
  Route,
  ShieldCheck,
  Store,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import {
  CHECK_IN_FLAG_LABEL,
  CHECK_IN_PLACE_KIND_LABEL,
  formatKm,
} from '@seedgw/contracts/check-ins';
import {
  CHART_BUCKET_TITLE,
  changePercent,
  periodTitle,
  dashboardUrlParams,
  kmSourceNote,
  ratioPercent,
  type Coverage,
  type DashboardInput,
  type DashboardResult,
  type PeriodFigures,
  type SeasonRange,
} from '@seedgw/contracts/dashboard';
import { DEALER_LEVEL_LABEL } from '@seedgw/contracts/dealers';
import {
  formatDate,
  formatDateTime,
  formatNumber,
  isoDateToDisplay,
  vietnamToday,
} from '@seedgw/contracts/format';
import { formatMonthLabel, targetPercent } from '@seedgw/contracts/sales-targets';
import { TARGET_SOURCE_LABEL } from '@seedgw/contracts/target-assignments';
import { AppFooter } from '@seedgw/ui/app-footer';
import { Delta } from '@seedgw/ui/delta';
import { Logo } from '@seedgw/ui/logo';
import { MAIN_CONTENT_ID, SkipLink } from '@seedgw/ui/skip-link';
import { LogoutButton } from '@/features/auth/components/logout-button';
import { DashboardFilters } from '@/features/dashboard/components/dashboard-filters';
import { RankingSort } from '@/features/dashboard/components/ranking-sort';
import { VisitsChartLazy } from '@/features/dashboard/components/visits-chart-lazy';
import { NotificationBell } from '@/features/notifications/components/notification-bell';
import { BackArrowLink } from '@/features/shell/components/back-arrow';
import { GlobalSearch } from '@/features/shell/components/global-search';
import { ImpersonationBanner } from '@/features/shell/components/impersonation-banner';
import { SystemFeaturesButton } from '@/features/shell/components/system-features-button';
import { listSearchPages } from '@/features/shell/search-pages';
import { SupportLauncher } from '@/features/support/components/support-launcher';
import { can, requirePermission } from '@/server/auth/can';
import { getDashboard, getDashboardFilterOptions } from '@/server/queries/dashboard';
import { getExecutiveExtras, type ExecutiveExtras } from '@/server/queries/executive';
import { getGeoFilterOptions, getProvinceRegions } from '@/server/queries/regions';
import { getSeasons } from '@/server/queries/seasons';

export const metadata: Metadata = { title: 'Dashboard' };

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function DashboardPage({ searchParams }: PageProps) {
  const user = await requirePermission('sales.dashboard.read');
  const [seasons, provinces, raw] = await Promise.all([
    getSeasons(),
    getProvinceRegions(),
    searchParams,
  ]);
  const input = dashboardUrlParams(new Date(), seasons, provinces).parse(raw);
  const access: ExecutiveAccess = {
    executive: can(user, 'executive.overview.read'),
    openSupport: can(user, 'support.request.manage'),
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <ImpersonationBanner />
      <header className="tech-header sticky top-0 z-30 flex h-16 flex-none items-center justify-between gap-4 border-b border-border px-4 sm:px-6">
        <div className="flex flex-none items-center gap-2">
          <BackArrowLink href="/hub" label="Về Hub" className="-ml-2" />
          <Link href="/hub" aria-label="Về Hub" className="flex-none">
            <Logo variant="color" size="m" />
          </Link>
        </div>
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <GlobalSearch pages={listSearchPages(user.permissions)} />
          <SystemFeaturesButton />
          <NotificationBell />
          <LogoutButton />
        </div>
      </header>
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="tech-grid-canvas flex-1 px-4 py-6 outline-none sm:px-6 sm:py-7"
      >
        <div className="mx-auto max-w-360">
          <section className="tech-panel tech-reveal rounded-xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-bold text-brand">
                  <span className="tech-live-dot flex-none" />
                  <span>Trung tâm số liệu thị trường</span>
                </span>
                <h1 className="mt-2 text-2xl font-bold text-brand">Dashboard</h1>
                <p className="mt-1 text-sm text-text-muted">
                  Số liệu check-in, kỷ luật thị trường, đại lý và chỉ tiêu trong phạm vi bạn được
                  xem.
                </p>
              </div>
              <Link
                href="/kinh-doanh/bao-cao"
                className="inline-flex h-9.5 items-center gap-2 rounded-lg border border-brand bg-brand-soft px-3.5 text-sm font-bold text-brand transition-colors hover:bg-brand hover:text-primary-foreground"
              >
                <FileChartColumn size={16} aria-hidden />
                <span>Mở Báo cáo chi tiết</span>
              </Link>
            </div>
            <Suspense
              fallback={<div className="mt-4 h-10 animate-pulse rounded-md bg-surface-subtle" />}
            >
              <Filters input={input} />
            </Suspense>
          </section>
          <Suspense key={JSON.stringify(input)} fallback={<DashboardSkeleton />}>
            <DashboardBody input={input} seasons={seasons} access={access} />
          </Suspense>
        </div>
      </main>
      <AppFooter variant="compact" />
      <SupportLauncher />
    </div>
  );
}

async function Filters({ input }: { input: DashboardInput }) {
  const options = await getDashboardFilterOptions(input.orgUnitId);
  const geo = await getGeoFilterOptions(options, 'sales.dashboard.read');
  return (
    <div className="mt-4">
      <DashboardFilters input={input} options={options} geo={geo} />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mt-6 grid gap-4" aria-label="Đang tải số liệu">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((key) => (
          <div key={key} className="h-28 animate-pulse rounded-md bg-surface-subtle" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-md bg-surface-subtle" />
    </div>
  );
}

function formatRate(value: number | null): string {
  if (value === null) return 'Chưa có';
  return `${String(value).replace('.', ',')}%`;
}

function formatDecimal(value: number | null): string {
  if (value === null) return 'Chưa có';
  return String(value).replace('.', ',');
}

function percent(value: Coverage): string {
  if (value.active === 0 || value.covered === 0) return '0%';
  const ratio = (value.covered / value.active) * 100;
  // Độ phủ rất nhỏ (ví dụ 5 trên 15.753 đại lý) giữ 2 số lẻ để không hiện thành 0%.
  const rounded = ratio < 1 ? Math.round(ratio * 100) / 100 : Math.round(ratio * 10) / 10;
  // formatNumber làm tròn số nguyên, phần trăm cần giữ số lẻ nên tự đổi dấu thập phân.
  return `${String(rounded).replace('.', ',')}%`;
}

/** Link sang danh sách đã lọc tương ứng với khối số (IA §3.1). */
function checkInHref(input: DashboardInput, extra: Record<string, string> = {}): string {
  const params = new URLSearchParams({
    'tu-ngay': isoDateToDisplay(input.from),
    'den-ngay': isoDateToDisplay(input.to),
    ...(input.employeeCode ? { q: input.employeeCode } : {}),
    ...extra,
  });
  return `/kinh-doanh/check-in?${params.toString()}`;
}

function dealerHref(input: DashboardInput, extra: Record<string, string>): string {
  const params = new URLSearchParams({
    'trang-thai': 'dang-hoat-dong',
    ...(input.orgUnitId ? { 'don-vi': input.orgUnitId } : {}),
    ...(input.level ? { cap: String(input.level) } : {}),
    ...extra,
  });
  return `/kinh-doanh/dai-ly?${params.toString()}`;
}

type ExecutiveAccess = { executive: boolean; openSupport: boolean };

/** Số yêu cầu hỗ trợ quá hạn mở thẳng hộp xử lý; người không xử lý hỗ trợ chỉ xem số. */
const SUPPORT_OVERDUE_HREF = '/quan-tri/ho-tro?xem=dang-mo&han=qua-han';
const LOW_COVERAGE_ROWS = 3;

async function DashboardBody({
  input,
  seasons,
  access,
}: {
  input: DashboardInput;
  seasons: SeasonRange[];
  access: ExecutiveAccess;
}) {
  const [data, extras] = await Promise.all([
    getDashboard(input),
    access.executive ? getExecutiveExtras(input) : Promise.resolve(null),
  ]);
  const updated = `Cập nhật lúc ${formatDateTime(data.updatedAt).slice(-5)}`;

  return (
    <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-8">
      <section aria-labelledby="so-chinh" className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="so-chinh" className="text-lg font-bold">
            {periodTitle(input, seasons)}
          </h2>
          <span className="text-sm text-text-muted">{updated}</span>
        </div>
        {input.regionId || input.provinceName ? <AreaNote /> : null}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi
            href={checkInHref(input)}
            icon={MapPin}
            label="Lượt ghé thăm"
            value={formatNumber(data.kpi.visits)}
            note={targetNote(data.kpi.visits, data.target?.visitCountTarget, 'lượt')}
            extra={
              <CompareLines
                data={data}
                pick={(figures) => figures.visits}
                current={data.kpi.visits}
              />
            }
          />
          <Kpi
            href={dealerHref(input, {})}
            icon={Store}
            label="Độ phủ đại lý"
            value={percent(data.kpi.coverage)}
            progress={ratioPercent(data.kpi.coverage.covered, data.kpi.coverage.active)}
            note={`${formatNumber(data.kpi.coverage.covered)} trên ${formatNumber(data.kpi.coverage.active)} đại lý`}
            extra={
              <>
                {data.target ? (
                  <span className="text-sm text-text-muted">
                    {targetNote(
                      data.kpi.coverage.covered,
                      data.target.dealerCoverageTarget,
                      'đại lý được ghé',
                    )}
                  </span>
                ) : null}
                <CompareLines
                  data={data}
                  pick={(figures) => figures.covered}
                  current={data.kpi.coverage.covered}
                />
              </>
            }
          />
          <Kpi
            href={checkInHref({ ...input, from: vietnamToday(), to: vietnamToday() })}
            icon={Users}
            label="Nhân viên đã check-in hôm nay"
            value={`${formatNumber(data.kpi.staffCheckedInToday)}/${formatNumber(data.kpi.staffTotal)}`}
            progress={ratioPercent(data.kpi.staffCheckedInToday, data.kpi.staffTotal)}
            note="Trên tổng số NVKD đang hoạt động"
          />
          <Kpi
            href={checkInHref(input)}
            icon={Navigation}
            label="Tổng km đi thị trường"
            value={formatKm(data.kpi.km)}
            note={kmSourceNote(data.kpi.kmSource)}
          />
          <Kpi
            href={`/kinh-doanh/tuyen-vieng-tham?tab=pham-vi`}
            icon={Route}
            label="Tỉ lệ hoàn thành tuyến"
            value={
              data.routes.planned > 0
                ? `${Math.round((data.routes.visited / data.routes.planned) * 100)}%`
                : 'Chưa có'
            }
            progress={ratioPercent(data.routes.visited, data.routes.planned)}
            note={
              data.routes.planned > 0
                ? `${formatNumber(data.routes.visited)} trên ${formatNumber(data.routes.planned)} điểm trong tuyến đã duyệt`
                : 'Không có tuyến đã duyệt trong kỳ'
            }
            extra={
              data.target && data.target.routeCompletionTarget > 0 ? (
                <span className="text-sm text-text-muted">
                  Chỉ tiêu {formatNumber(data.target.routeCompletionTarget)}%
                  {data.routes.planned > 0
                    ? Math.round((data.routes.visited / data.routes.planned) * 100) >=
                      data.target.routeCompletionTarget
                      ? ', đạt chỉ tiêu'
                      : ', chưa đạt'
                    : ''}
                </span>
              ) : null
            }
          />
          <Kpi
            href={dealerHref(input, {})}
            icon={BarChart3}
            label="Đại lý mới"
            value={formatNumber(data.newDealers)}
            note={`Được duyệt trên ${formatNumber(data.growth.proposedDealers)} đề xuất trong kỳ`}
          />
          {extras ? (
            <Kpi
              href={access.openSupport ? SUPPORT_OVERDUE_HREF : null}
              icon={LifeBuoy}
              label="Yêu cầu hỗ trợ quá hạn"
              value={formatNumber(extras.supportOverdue)}
              note="Chưa phản hồi hoặc chưa xử lý xong đúng hạn, tính tới bây giờ"
            />
          ) : null}
          <TargetSummary
            data={data}
            byArea={input.regionId !== null || input.provinceName !== null}
          />
        </div>
      </section>

      {extras ? (
        <ExecutiveSection input={input} data={data} extras={extras} access={access} />
      ) : null}

      <DisciplineSection input={input} data={data} />

      <section aria-labelledby="thi-truong" className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <h2 id="thi-truong" className="text-lg font-bold text-brand">
          Thị trường
        </h2>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Panel title={CHART_BUCKET_TITLE[data.market.bucket]}>
            {data.kpi.visits === 0 ? (
              <p className="text-text-muted">Không có lượt check-in nào trong kỳ này.</p>
            ) : (
              <VisitsChartLazy data={data.market.series} bucket={data.market.bucket} />
            )}
          </Panel>
          <Panel title="Theo loại điểm và chất lượng">
            <dl className="grid gap-2">
              {(['DEALER', 'CUSTOMER', 'OTHER'] as const).map((kind) => (
                <Row key={kind} label={CHECK_IN_PLACE_KIND_LABEL[kind]}>
                  <Link
                    href={checkInHref(input, { 'loai-diem': kind })}
                    className="font-bold text-brand"
                  >
                    {formatNumber(data.market.byKind[kind])}
                  </Link>
                </Row>
              ))}
              <Row label="Khách hàng mới trong kỳ">
                <Link href="/kinh-doanh/khach-hang" className="font-bold text-brand">
                  {formatNumber(data.growth.newCustomers)}
                </Link>
              </Row>
              <Row label="Km bình quân mỗi lượt">
                {data.market.kmPerVisit === null ? 'Chưa có' : formatKm(data.market.kmPerVisit)}
              </Row>
              <Row label="Lượt có ghi chú thị trường">
                {data.kpi.visits > 0
                  ? `${formatRate(ratioPercent(data.quality.withNoteVisits, data.kpi.visits))} (${formatNumber(data.quality.withNoteVisits)})`
                  : 'Chưa có'}
              </Row>
              <Row label="Ra thị trường trước 10:00 hôm nay">
                {`${formatNumber(data.discipline.staffEarlyToday)}/${formatNumber(data.kpi.staffCheckedInToday)} người`}
              </Row>
              <Row label="Check-in có cờ nghi vấn">
                <Link href={checkInHref(input, { 'co-co': '1' })} className="font-bold text-brand">
                  {formatNumber(data.market.flagged)}
                </Link>
              </Row>
            </dl>
            {data.quality.byFlag.length > 0 ? (
              <div className="mt-2 border-t border-border pt-3">
                <p className="text-xs font-bold text-text-muted uppercase">Chi tiết cờ nghi vấn</p>
                <dl className="mt-2 grid gap-1.5 text-sm">
                  {data.quality.byFlag.map((row) => (
                    <Row key={row.flag} label={CHECK_IN_FLAG_LABEL[row.flag]}>
                      <span className="font-bold tabular-nums">{formatNumber(row.count)}</span>
                    </Row>
                  ))}
                </dl>
              </div>
            ) : null}
          </Panel>
        </div>
      </section>

      <DealerSection input={input} data={data} />
      {data.staff ? <StaffSection data={data.staff} input={input} /> : null}
    </div>
  );
}

/** Đường dẫn Báo cáo theo đơn vị, giữ kỳ và bộ lọc đang xem. */
function unitReportHref(input: DashboardInput): string {
  const params = new URLSearchParams({
    theo: 'don-vi',
    'tu-ngay': isoDateToDisplay(input.from),
    'den-ngay': isoDateToDisplay(input.to),
    ...(input.orgUnitId ? { 'don-vi': input.orgUnitId } : {}),
    ...(input.regionId ? { vung: input.regionId } : {}),
  });
  return `/kinh-doanh/bao-cao?${params.toString()}`;
}

function coverageRatio(row: Coverage): number {
  return row.active > 0 ? row.covered / row.active : 0;
}

/** Độ phủ thấp lên trước; bằng nhau thì nơi nhiều đại lý hơn lên trước vì bỏ sót nhiều hơn. */
function byLowCoverage(a: Coverage, b: Coverage): number {
  return coverageRatio(a) - coverageRatio(b) || b.active - a.active;
}

/**
 * Khối điều hành (K6, IA §3.3) cho Quản trị hệ thống và Lãnh đạo đơn vị: Cần chú ý là chỗ có thể hành động,
 * So sánh các đơn vị xếp theo lượt ghé thăm. Thực bán, công nợ, lỗi đồng bộ FAST thêm khi nối FAST.
 */
function ExecutiveSection({
  input,
  data,
  extras,
  access,
}: {
  input: DashboardInput;
  data: DashboardResult;
  extras: ExecutiveExtras;
  access: ExecutiveAccess;
}) {
  const units = extras.units.map((unit) => ({
    ...unit,
    coverage: { covered: unit.dealersVisited, active: unit.activeDealers },
  }));
  const lowUnits = units
    .filter((unit) => unit.activeDealers > 0)
    .sort((a, b) => byLowCoverage(a.coverage, b.coverage))
    .slice(0, LOW_COVERAGE_ROWS);
  const lowRegions = data.dealers.coverageByRegion
    .filter((row) => row.regionName !== 'Chưa có vùng')
    .sort(byLowCoverage)
    .slice(0, LOW_COVERAGE_ROWS);
  const ranked = [...units].sort((a, b) => b.visits - a.visits);
  const { dealers, kpi } = data;
  const overdueDealers =
    dealers.overdueByLevel[1] + dealers.overdueByLevel[2] + dealers.overdueByLevel[3];
  const notCheckedIn = Math.max(kpi.staffTotal - kpi.staffCheckedInToday, 0);
  const reportHref = unitReportHref(input);

  return (
    <section aria-labelledby="dieu-hanh" className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <h2 id="dieu-hanh" className="text-lg font-bold text-brand">
        Điều hành
      </h2>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel title="Cần chú ý">
          <ul className="grid gap-3">
            {units.length > 1 ? (
              <Attention href={reportHref} title="Đơn vị độ phủ thấp nhất">
                {lowUnits.length === 0
                  ? 'Chưa có đơn vị nào có đại lý đang hoạt động.'
                  : lowUnits.map((unit) => `${unit.name} ${percent(unit.coverage)}`).join('; ')}
              </Attention>
            ) : null}
            {lowRegions.length > 1 ? (
              <Attention href="#dai-ly" title="Vùng độ phủ thấp nhất">
                {lowRegions.map((row) => `${row.regionName} ${percent(row)}`).join('; ')}
              </Attention>
            ) : null}
            <Attention
              href={dealerHref(input, { 'ghe-tham': 'qua-moc' })}
              title={`${formatNumber(overdueDealers)} đại lý quá mốc chưa ghé lại`}
            >
              Thêm {formatNumber(dealers.neverVisited)} đại lý chưa ghé lần nào,{' '}
              {formatNumber(dealers.unassigned)} đại lý chưa gán nhân viên.
            </Attention>
            <Attention
              href={data.staff ? '#nhan-vien' : null}
              title={`${formatNumber(notCheckedIn)} nhân viên chưa check-in hôm nay`}
            >
              {data.staff
                ? 'Danh sách ở phần Nhân viên bên dưới.'
                : 'Trên tổng số NVKD đang hoạt động trong phạm vi.'}
            </Attention>
            <Attention
              href={access.openSupport ? SUPPORT_OVERDUE_HREF : null}
              title={`${formatNumber(extras.supportOverdue)} yêu cầu hỗ trợ quá hạn`}
            >
              Gồm cả báo lỗi mức chặn công việc.
            </Attention>
          </ul>
        </Panel>
        <Panel title="So sánh các đơn vị">
          {ranked.length === 0 ? (
            <p className="text-text-muted">Chưa có đơn vị nào trong phạm vi đang xem.</p>
          ) : (
            <div className="max-h-96 overflow-y-auto">
              <Table
                head={[
                  'Đơn vị',
                  'Lượt ghé thăm',
                  'Đại lý được ghé',
                  'Độ phủ',
                  'Km',
                  '% chỉ tiêu lượt',
                ]}
                rows={ranked.map((unit) => [
                  unit.name,
                  formatNumber(unit.visits),
                  formatNumber(unit.dealersVisited),
                  percent(unit.coverage),
                  formatKm(unit.km),
                  unit.target
                    ? formatRate(targetPercent(unit.visits, unit.target.visitCountTarget))
                    : 'Chưa có',
                ])}
              />
            </div>
          )}
          <Link href={reportHref} className="text-sm font-bold text-brand">
            Xem đầy đủ ở Báo cáo theo đơn vị
          </Link>
        </Panel>
      </div>
    </section>
  );
}

function Attention({
  href,
  title,
  children,
}: {
  href: string | null;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="grid gap-0.5">
      {href ? (
        <Link href={href} className="font-bold text-brand">
          {title}
        </Link>
      ) : (
        <span className="font-bold text-text">{title}</span>
      )}
      <span className="text-sm text-text-muted">{children}</span>
    </li>
  );
}

function DisciplineSection({ input, data }: { input: DashboardInput; data: DashboardResult }) {
  const { discipline, quality, growth } = data;
  const validRate = ratioPercent(quality.validVisits, data.kpi.visits);
  const onTimeRate = ratioPercent(discipline.routesOnTime, discipline.routesTotal);
  const level1Rate = ratioPercent(growth.level1Healthy, growth.level1Active);

  return (
    <section aria-labelledby="ky-luat-check-in" className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <h2 id="ky-luat-check-in" className="text-lg font-bold text-brand">
        Kỷ luật và chất lượng check-in
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          href={checkInHref(input)}
          icon={Activity}
          label="Cường độ đi thị trường"
          value={
            discipline.visitsPerFieldDay === null
              ? 'Chưa có'
              : `${formatDecimal(discipline.visitsPerFieldDay)} lượt/ngày`
          }
          progress={
            data.target && data.target.fieldDaysTarget > 0 && discipline.avgDaysPerStaff !== null
              ? ratioPercent(discipline.avgDaysPerStaff, data.target.fieldDaysTarget)
              : null
          }
          note={
            discipline.avgDaysPerStaff === null
              ? `Kỳ có ${formatNumber(discipline.workdaysInPeriod)} ngày làm việc`
              : `TB ${formatDecimal(discipline.avgDaysPerStaff)} trên ${formatNumber(discipline.workdaysInPeriod)} ngày làm việc (${formatNumber(discipline.activeStaff)} nhân viên)`
          }
          extra={
            data.target && data.target.fieldDaysTarget > 0 ? (
              <span className="text-sm text-text-muted">
                Chỉ tiêu {formatNumber(data.target.fieldDaysTarget)} ngày đi thị trường
              </span>
            ) : null
          }
        />
        <Kpi
          href={checkInHref(input, { 'co-co': '1' })}
          icon={ShieldCheck}
          label="Tỉ lệ check-in chuẩn"
          value={formatRate(validRate)}
          progress={validRate}
          note={
            data.kpi.visits > 0
              ? `${formatNumber(quality.validVisits)} trên ${formatNumber(data.kpi.visits)} lượt không có cờ nghi vấn`
              : 'Chưa có lượt check-in trong kỳ'
          }
        />
        <Kpi
          href="/kinh-doanh/tuyen-vieng-tham?tab=pham-vi"
          icon={Clock}
          label="Nộp tuyến đúng hạn"
          value={formatRate(onTimeRate)}
          progress={onTimeRate}
          note={
            discipline.routesTotal > 0
              ? `${formatNumber(discipline.routesOnTime)} trên ${formatNumber(discipline.routesTotal)} tuyến đã duyệt`
              : 'Chưa có tuyến đã duyệt trong kỳ'
          }
        />
        <Kpi
          href={dealerHref({ ...input, level: 1 }, {})}
          icon={Award}
          label="Đại lý Cấp 1 đúng chu kỳ"
          value={formatRate(level1Rate)}
          progress={level1Rate}
          note={`${formatNumber(growth.level1Healthy)} trên ${formatNumber(growth.level1Active)} đại lý cấp 1 chưa quá mốc`}
        />
      </div>
    </section>
  );
}

function DealerSection({ input, data }: { input: DashboardInput; data: DashboardResult }) {
  const { dealers } = data;
  const overdueTotal =
    dealers.overdueByLevel[1] + dealers.overdueByLevel[2] + dealers.overdueByLevel[3];
  return (
    <section aria-labelledby="dai-ly" className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <h2 id="dai-ly" className="text-lg font-bold text-brand">
        Đại lý
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          href={dealerHref(input, { 'ghe-tham': 'qua-moc' })}
          label="Quá mốc chưa ghé lại"
          value={formatNumber(overdueTotal)}
          note={([1, 2, 3] as const)
            .map(
              (level) =>
                `${DEALER_LEVEL_LABEL[level]} ${formatNumber(dealers.overdueByLevel[level])}`,
            )
            .join(', ')}
        />
        <Kpi
          href={dealerHref(input, { 'ghe-tham': 'chua-ghe' })}
          label="Chưa ghé lần nào"
          value={formatNumber(dealers.neverVisited)}
        />
        <Kpi
          href={dealerHref(input, { 'toa-do': 'chua-co' })}
          label="Chưa có toạ độ"
          value={formatNumber(dealers.missingLocation)}
        />
        <Kpi
          href={dealerHref(input, { 'nhan-vien': 'chua-gan' })}
          label="Chưa gán nhân viên"
          value={formatNumber(dealers.unassigned)}
        />
      </div>
      <p className="text-sm text-text-muted">
        Mốc quá hạn theo Tham số:{' '}
        {([1, 2, 3] as const)
          .map((level) => `${DEALER_LEVEL_LABEL[level]} ${dealers.overdueDays[level]} ngày`)
          .join(', ')}
        . Đại lý chưa ghé lần nào tính riêng.
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        <Panel title="Quá mốc lâu nhất">
          {dealers.overdueList.length === 0 ? (
            <p className="text-text-muted">Chưa có đại lý nào quá mốc chưa ghé lại.</p>
          ) : (
            <Table
              head={['Đại lý', 'Cấp', 'Phụ trách', 'Lần ghé gần nhất']}
              rows={dealers.overdueList.map((row) => [
                <Link key="name" href={`/kinh-doanh/dai-ly/${row.id}`} className="text-brand">
                  {row.name}
                </Link>,
                DEALER_LEVEL_LABEL[row.level],
                row.assignedUserName ?? 'Chưa gán',
                `${formatDate(row.lastVisitedAt)}, ${row.days} ngày`,
              ])}
            />
          )}
        </Panel>
        <Panel title="Độ phủ theo cấp, vùng và đơn vị">
          <Table
            head={['Cấp', 'Được ghé', 'Đang hoạt động', 'Độ phủ']}
            rows={dealers.coverageByLevel.map((row) => [
              DEALER_LEVEL_LABEL[row.level],
              formatNumber(row.covered),
              formatNumber(row.active),
              percent(row),
            ])}
          />
          {dealers.coverageByRegion.length > 1 ? (
            <div className="mt-4">
              <Table
                head={['Vùng', 'Được ghé', 'Đang hoạt động', 'Độ phủ']}
                rows={dealers.coverageByRegion.map((row) => [
                  row.regionName,
                  formatNumber(row.covered),
                  formatNumber(row.active),
                  percent(row),
                ])}
              />
            </div>
          ) : null}
          {dealers.coverageByUnit.length > 1 ? (
            <div className="mt-4">
              <Table
                head={['Đơn vị', 'Được ghé', 'Đang hoạt động', 'Độ phủ']}
                rows={dealers.coverageByUnit.map((row) => [
                  row.unitName,
                  formatNumber(row.covered),
                  formatNumber(row.active),
                  percent(row),
                ])}
              />
            </div>
          ) : null}
        </Panel>
      </div>
    </section>
  );
}

function StaffSection({
  data,
  input,
}: {
  data: NonNullable<DashboardResult['staff']>;
  input: DashboardInput;
}) {
  return (
    <section aria-labelledby="nhan-vien" className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <h2 id="nhan-vien" className="text-lg font-bold text-brand">
        Nhân viên
      </h2>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        <Panel title="Xếp hạng nhân viên">
          <RankingSort value={input.rankBy} />
          {data.ranking.length === 0 ? (
            <p className="text-text-muted">Chưa có nhân viên nào check-in trong kỳ này.</p>
          ) : (
            <Table
              head={['Nhân viên', 'Lượt', 'Đại lý được ghé', 'Độ phủ phụ trách', 'Km']}
              rows={data.ranking.map((row) => [
                <Link
                  key="name"
                  href={checkInHref({ ...input, employeeCode: row.code })}
                  className="text-brand"
                >
                  {row.code}, {row.name}
                </Link>,
                formatNumber(row.visits),
                formatNumber(row.coveredDealers),
                row.assignedDealers > 0
                  ? `${percent({ covered: row.assignedVisited, active: row.assignedDealers })} (${formatNumber(row.assignedVisited)}/${formatNumber(row.assignedDealers)})`
                  : 'Chưa giao',
                formatKm(row.km),
              ])}
            />
          )}
        </Panel>
        <Panel title={`Chưa check-in hôm nay (${formatNumber(data.notCheckedInTotal)} người)`}>
          {data.notCheckedInToday.length === 0 ? (
            <p className="text-text-muted">Mọi nhân viên đã check-in hôm nay.</p>
          ) : (
            <ul className="grid max-h-80 gap-1 overflow-y-auto">
              {data.notCheckedInToday.map((row) => (
                <li key={row.code}>
                  {row.code}, {row.name}
                  {row.orgUnitName ? (
                    <span className="text-sm text-text-muted">, {row.orgUnitName}</span>
                  ) : null}
                </li>
              ))}
              {data.notCheckedInTotal > data.notCheckedInToday.length ? (
                <li className="text-sm text-text-muted">
                  Và {formatNumber(data.notCheckedInTotal - data.notCheckedInToday.length)} người
                  khác. Chọn đơn vị để xem gọn hơn.
                </li>
              ) : null}
            </ul>
          )}
        </Panel>
      </div>
    </section>
  );
}

function Kpi({
  href,
  icon: Icon,
  label,
  value,
  progress,
  note,
  extra,
}: {
  // null: người xem không mở được danh sách tương ứng, ô chỉ hiện số.
  href: string | null;
  icon?: LucideIcon;
  label: string;
  value: string;
  progress?: number | null;
  note?: string | null;
  extra?: ReactNode;
}) {
  const clamped =
    progress !== null && progress !== undefined ? Math.max(0, Math.min(100, progress)) : null;

  const className =
    'tech-card group grid min-w-0 content-start gap-1.5 rounded-xl p-4.5 break-words';
  const body = (
    <>
      <span className="flex items-start justify-between gap-2">
        <span className="text-sm text-text-muted">{label}</span>
        {Icon ? (
          <span className="inline-flex size-8 flex-none items-center justify-center rounded-lg bg-brand-soft text-brand transition-colors group-hover:bg-brand group-hover:text-primary-foreground">
            <Icon size={16} aria-hidden />
          </span>
        ) : null}
      </span>
      <span className="text-2xl font-bold text-brand tabular-nums">{value}</span>
      {clamped !== null ? (
        <span className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle" aria-hidden>
          <span
            className="block h-full rounded-full bg-brand transition-all duration-300"
            style={{ width: `${clamped}%` }}
          />
        </span>
      ) : null}
      {note ? <span className="text-sm text-text-muted">{note}</span> : null}
      {extra}
    </>
  );
  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="tech-panel grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-3 rounded-xl p-5">
      <h3 className="font-bold text-text">{title}</h3>
      {children}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2 last:border-b-0">
      <dt className="text-text-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Dưới 768 px mỗi dòng thành một thẻ: ô đầu là tiêu đề thẻ, các ô sau kèm tên cột. */
function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="table-stack w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-text-muted">
            {head.map((cell) => (
              <th key={cell} scope="col" className="py-2 pr-3 font-normal">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={index}
              className="border-b border-border transition-colors last:border-b-0 hover:bg-brand-soft/40 max-md:grid max-md:grid-cols-2 max-md:gap-x-3"
            >
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className={
                    cellIndex === 0 ? 'py-2 pr-3 max-md:col-span-2 max-md:font-bold' : 'py-2 pr-3'
                  }
                  data-label={cellIndex === 0 ? undefined : head[cellIndex]}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function targetNote(
  actual: number,
  target: number | null | undefined,
  unit: string,
): string | null {
  if (!target) return null;
  const done = targetPercent(actual, target);
  return `Chỉ tiêu ${formatNumber(target)} ${unit}${done !== null ? `, đạt ${done}%` : ''}`;
}

function CompareLine({
  label,
  current,
  base,
  pick,
}: {
  label: string;
  current: number;
  base: PeriodFigures;
  pick: (figures: PeriodFigures) => number;
}) {
  const value = pick(base);
  const change = changePercent(current, value);
  const range = `${isoDateToDisplay(base.from)} tới ${isoDateToDisplay(base.to)}`;
  if (change === null) {
    return <Delta change={null}>{`${label}: ${formatNumber(value)} (${range})`}</Delta>;
  }
  const sign = change > 0 ? 'tăng' : change < 0 ? 'giảm' : 'bằng';
  return (
    <Delta change={change}>
      {`${label}: ${formatNumber(value)}, ${sign}${change === 0 ? '' : ` ${Math.abs(change)}%`}`}
    </Delta>
  );
}

/** So với kỳ trước và cùng kỳ năm trước (K4). */
function CompareLines({
  data,
  current,
  pick,
}: {
  data: DashboardResult;
  current: number;
  pick: (figures: PeriodFigures) => number;
}) {
  return (
    <span className="grid text-sm text-text-muted">
      <CompareLine label="Kỳ trước" current={current} base={data.compare.previous} pick={pick} />
      <CompareLine
        label="Cùng kỳ năm trước"
        current={current}
        base={data.compare.lastYear}
        pick={pick}
      />
    </span>
  );
}

/** K7: lọc vùng, tỉnh tính theo tỉnh của đại lý. */
function AreaNote() {
  return (
    <p className="text-sm text-text-muted">
      Đang lọc theo tỉnh của đại lý: chỉ tính lượt ghé đại lý (không tính Khách hàng, Điểm khác) và
      nhân viên thuộc đơn vị phụ trách tỉnh đó.
    </p>
  );
}

/** Chỉ tiêu đang so: tháng nào, từ đâu. Kỳ không tính theo tháng thì nhắc chọn kỳ khác. */
function TargetSummary({ data, byArea }: { data: DashboardResult; byArea: boolean }) {
  return (
    <div className="tech-panel grid content-start gap-1.5 rounded-xl p-4.5">
      <span className="flex items-start justify-between gap-2">
        <span className="text-sm text-text-muted">Chỉ tiêu</span>
        <span className="inline-flex size-8 flex-none items-center justify-center rounded-lg bg-brand-soft text-brand">
          <CheckCircle2 size={16} aria-hidden />
        </span>
      </span>
      {data.target ? (
        <>
          <span className="text-lg font-bold text-brand">
            {formatNumber(data.target.visitCountTarget)} lượt,{' '}
            {formatNumber(data.target.dealerCoverageTarget)} đại lý
          </span>
          {data.target.fieldDaysTarget > 0 || data.target.routeCompletionTarget > 0 ? (
            <span className="text-sm font-bold text-text">
              {[
                data.target.fieldDaysTarget > 0
                  ? `${formatNumber(data.target.fieldDaysTarget)} ngày đi thị trường`
                  : null,
                data.target.routeCompletionTarget > 0
                  ? `${formatNumber(data.target.routeCompletionTarget)}% hoàn thành tuyến`
                  : null,
              ]
                .filter(Boolean)
                .join(', ')}
            </span>
          ) : null}
          <span className="text-sm text-text-muted">
            {TARGET_SOURCE_LABEL[data.target.source]},{' '}
            {data.target.months.map((month) => formatMonthLabel(month)).join(', ')}
          </span>
        </>
      ) : byArea ? (
        <span className="text-sm text-text-muted">
          Chỉ tiêu giao theo đơn vị và nhân viên, không chia theo vùng, tỉnh. Bỏ lọc Vùng, Tỉnh để
          so với chỉ tiêu.
        </span>
      ) : (
        <span className="text-sm text-text-muted">
          Chưa có chỉ tiêu trong kỳ, hoặc kỳ không tính theo tháng. Chỉ tiêu so được với kỳ Tháng,
          Quý, Vụ, Năm.
        </span>
      )}
    </div>
  );
}
