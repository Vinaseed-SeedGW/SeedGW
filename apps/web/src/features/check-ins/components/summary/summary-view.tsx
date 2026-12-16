import { AlertTriangle, MapPin, Minus, Route, TrendingDown, TrendingUp, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  percentChange,
  type CheckInSummary,
  type CheckInSummaryInput,
} from '@seedgw/contracts/check-in-summary';
import type { DayMapFilterOptions } from '@seedgw/contracts/check-ins';
import { formatNumber, isoDateToDisplay } from '@seedgw/contracts/format';
import type { MapTiles } from '../day-map-canvas';
import { CountUp } from './count-up';
import { LiveRefresh } from './live-refresh';
import { SummaryFilters } from './summary-filters';
import { SummaryHeatmap } from './summary-heatmap';
import {
  DailyChartLazy,
  FlagsDonutLazy,
  SummaryMapLazy,
  TodayDonutLazy,
  UnitBarsLazy,
} from './summary-lazy';
import { SummaryRanking } from './summary-ranking';

export function Block({
  title,
  question,
  guideId,
  className = '',
  children,
}: {
  title: string;
  question: string;
  guideId?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      data-guide={guideId}
      className={`tech-panel tech-reveal grid min-w-0 content-start gap-4 rounded-2xl p-5 ${className}`}
    >
      <div className="border-b border-border/70 pb-3">
        <h2 className="text-lg font-bold text-brand">{title}</h2>
        <p className="mt-0.5 text-sm text-text-muted">{question}</p>
      </div>
      {children}
    </section>
  );
}

/** So kỳ trước bằng biểu tượng tăng giảm và phần trăm, không dùng ký tự mũi tên (BRAND.md §2). */
export function Change({
  current,
  previous,
  higherIsBetter = true,
}: {
  current: number;
  previous: number;
  higherIsBetter?: boolean;
}) {
  const change = percentChange(current, previous);
  if (change === null) {
    return <span className="text-xs text-text-muted">Kỳ trước chưa có số</span>;
  }
  const Icon = change > 0 ? TrendingUp : change < 0 ? TrendingDown : Minus;
  const good = change === 0 ? null : change > 0 === higherIsBetter;
  const tone =
    good === null
      ? 'bg-surface-subtle text-text-muted'
      : good
        ? 'bg-tech-mint-soft text-brand'
        : 'bg-danger-soft text-danger';
  const word = change > 0 ? 'Tăng' : change < 0 ? 'Giảm' : 'Bằng';
  return (
    <span
      className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${tone}`}
    >
      <Icon size={14} aria-hidden />
      {change === 0 ? 'Bằng kỳ trước' : `${word} ${Math.abs(change)}% so kỳ trước`}
    </span>
  );
}

export function Kpi({
  label,
  children,
  change,
  icon,
  accent,
  delayClass = '',
}: {
  label: string;
  children: ReactNode;
  change: ReactNode;
  icon?: ReactNode;
  accent?: 'emerald' | 'olive' | 'warning' | 'danger';
  delayClass?: string;
}) {
  return (
    <div
      data-accent={accent}
      className={`tech-kpi-card tech-reveal grid min-w-0 content-start gap-2.5 rounded-2xl p-5 ${delayClass}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-bold tracking-wide text-text-muted uppercase">{label}</span>
        {icon ? (
          <span className="flex size-9 flex-none items-center justify-center rounded-xl bg-tech-mint-soft text-brand">
            {icon}
          </span>
        ) : null}
      </div>
      <span className="text-2xl font-bold text-brand sm:text-3xl">{children}</span>
      {change}
    </div>
  );
}

/** Trang Tổng hợp cho Quản lý trở lên (A12, IA mục Check-in): 8 khối, mỗi khối trả lời một câu hỏi. */
export function CheckInSummaryView({
  data,
  input,
  options,
  tiles,
}: {
  data: CheckInSummary;
  input: CheckInSummaryInput;
  options: DayMapFilterOptions;
  tiles: MapTiles;
}) {
  const { current, previous } = data;
  const period =
    input.from === input.to
      ? isoDateToDisplay(input.from)
      : `${isoDateToDisplay(input.from)} tới ${isoDateToDisplay(input.to)}`;
  return (
    <div className="mt-4 grid gap-5">
      <div data-guide="summary-filters">
        <SummaryFilters input={input} options={options} />
      </div>
      <div
        data-guide="summary-live"
        className="flex flex-wrap items-center justify-between gap-2 px-1"
      >
        <p className="text-sm text-text-muted">
          Kỳ <strong className="text-text">{period}</strong>, so với{' '}
          {isoDateToDisplay(previous.from)} tới {isoDateToDisplay(previous.to)}.
        </p>
        <LiveRefresh live={data.live} updatedAt={data.updatedAt} />
      </div>

      <div
        data-guide="summary-kpis"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <Kpi
          label="Lượt check-in"
          icon={<MapPin size={18} aria-hidden />}
          change={<Change current={current.visits} previous={previous.visits} />}
        >
          <CountUp value={current.visits} />
        </Kpi>
        <Kpi
          label="Nhân viên đã check-in"
          icon={<Users size={18} aria-hidden />}
          accent="emerald"
          delayClass="tech-delay-1"
          change={<Change current={current.activeStaff} previous={previous.activeStaff} />}
        >
          <CountUp value={current.activeStaff} />
          <span className="text-lg text-text-muted">/{formatNumber(data.staffTotal)}</span>
        </Kpi>
        <Kpi
          label="Km theo đường"
          icon={<Route size={18} aria-hidden />}
          accent="olive"
          delayClass="tech-delay-2"
          change={<Change current={current.km} previous={previous.km} />}
        >
          <CountUp value={current.km} decimals={1} />
        </Kpi>
        <Kpi
          label="Lượt có cờ nghi vấn"
          icon={<AlertTriangle size={18} aria-hidden />}
          accent={current.flagged > 0 ? 'danger' : 'warning'}
          delayClass="tech-delay-3"
          change={
            <Change current={current.flagged} previous={previous.flagged} higherIsBetter={false} />
          }
        >
          <CountUp value={current.flagged} />
        </Kpi>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Block title="Hôm nay" question="Hôm nay ai đã đi thị trường?" guideId="summary-today">
          <TodayDonutLazy
            checkedIn={data.today.checkedIn}
            total={data.today.staffTotal}
            notCheckedIn={data.today.notCheckedIn}
            notCheckedInTotal={data.today.notCheckedInTotal}
          />
        </Block>
        <Block
          title="Lượt check-in theo thời gian"
          question="Ngày nào đi nhiều, ngày nào đi ít?"
          guideId="summary-trend"
          className="lg:col-span-2"
        >
          {current.visits > 0 ? (
            <DailyChartLazy series={data.daily.series} bucket={data.daily.bucket} to={input.to} />
          ) : (
            <p className="text-text-muted">Chưa có lượt check-in nào trong kỳ.</p>
          )}
        </Block>
      </div>

      {data.units ? (
        <Block
          title="Theo đơn vị"
          question="Đơn vị nào đi đều? Phần trăm nhân viên có check-in trong kỳ."
          guideId="summary-units"
        >
          <UnitBarsLazy rows={data.units} />
        </Block>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-3">
        <Block
          title="Giờ check-in"
          question="Nhân viên thường check-in giờ nào?"
          guideId="summary-heatmap"
          className="lg:col-span-2"
        >
          <SummaryHeatmap cells={data.heatmap} />
        </Block>
        <Block title="Cờ nghi vấn" question="Lượt đáng ngờ thuộc loại gì?" guideId="summary-flags">
          {data.flags.length > 0 ? (
            <FlagsDonutLazy
              rows={data.flags}
              flagged={current.flagged}
              from={input.from}
              to={input.to}
            />
          ) : (
            <p className="text-text-muted">Không có lượt nào bị gắn cờ trong kỳ.</p>
          )}
        </Block>
      </div>

      <Block
        title="Bản đồ check-in"
        question="Nhân viên phủ tới đâu? Chấm càng to càng nhiều lượt."
        guideId="summary-map"
      >
        {data.map.points.length > 0 ? (
          <>
            <SummaryMapLazy points={data.map.points} tiles={tiles} />
            {data.map.truncated ? (
              <p className="text-sm text-text-muted">
                Chỉ hiện các khu vực nhiều lượt nhất. Thu hẹp khoảng ngày để xem đủ.
              </p>
            ) : null}
          </>
        ) : (
          <p className="text-text-muted">Chưa có lượt check-in nào trong kỳ.</p>
        )}
      </Block>

      <Block
        title="Xếp hạng nhân viên"
        question="Ai đi nhiều, ai cần nhắc?"
        guideId="summary-ranking"
      >
        <SummaryRanking rows={data.ranking} total={data.rankingTotal} input={input} />
      </Block>
    </div>
  );
}
