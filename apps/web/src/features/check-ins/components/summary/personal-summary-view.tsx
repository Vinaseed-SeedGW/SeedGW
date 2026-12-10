import Link from 'next/link';
import type { CheckInSummary, CheckInSummaryInput } from '@seedgw/contracts/check-in-summary';
import { shiftDays } from '@seedgw/contracts/dashboard';
import { isoDateToDisplay } from '@seedgw/contracts/format';
import { SUMMARY_PATH } from '@seedgw/contracts/landing';
import { DateRangeFilter } from '@/features/shell/components/date-range-filter';
import type { MapTiles } from '../day-map-canvas';
import { CountUp } from './count-up';
import { LiveRefresh } from './live-refresh';
import { SummaryHeatmap } from './summary-heatmap';
import { DailyChartLazy, FlagsDonutLazy, SummaryMapLazy } from './summary-lazy';
import { Block, Change, Kpi } from './summary-view';

type Preset = { label: string; from: string; to: string };

function presets(today: string): Preset[] {
  return [
    { label: 'Hôm nay', from: today, to: today },
    { label: '7 ngày qua', from: shiftDays(today, -6), to: today },
    { label: 'Tháng này', from: `${today.slice(0, 7)}-01`, to: today },
  ];
}

function presetHref({ from, to }: Preset): string {
  const params = new URLSearchParams({
    'tu-ngay': isoDateToDisplay(from),
    'den-ngay': isoDateToDisplay(to),
  });
  return `${SUMMARY_PATH}?${params.toString()}`;
}

/**
 * Tổng hợp của Nhân viên kinh doanh (10/12/2026): chỉ số liệu của bản thân trong kỳ đang chọn, mở lần đầu là hôm
 * nay. Bỏ các khối so sánh giữa người với người (hôm nay ai chưa đi, theo đơn vị, xếp hạng).
 */
export function PersonalSummaryView({
  data,
  input,
  today,
  tiles,
}: {
  data: CheckInSummary;
  input: CheckInSummaryInput;
  today: string;
  tiles: MapTiles;
}) {
  const { current, previous } = data;
  const days = data.ranking[0]?.days ?? 0;
  const singleDay = input.from === input.to;
  const period = singleDay
    ? isoDateToDisplay(input.from)
    : `${isoDateToDisplay(input.from)} tới ${isoDateToDisplay(input.to)}`;
  return (
    <div className="mt-4 grid gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <DateRangeFilter from={input.from} to={input.to} hint="Xem tối đa 366 ngày một lần." />
        <nav aria-label="Chọn nhanh kỳ" className="flex flex-wrap gap-2 pb-0.5">
          {presets(today).map((preset) => {
            const active = preset.from === input.from && preset.to === input.to;
            return (
              <Link
                key={preset.label}
                href={presetHref(preset)}
                aria-current={active ? 'true' : undefined}
                className={`flex h-9.5 items-center rounded-md border px-3 font-bold ${
                  active
                    ? 'border-brand bg-brand text-primary-foreground'
                    : 'border-border bg-surface text-brand hover:bg-brand-soft'
                }`}
              >
                {preset.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-text-muted">
          Số liệu của bạn, kỳ {period}, so với {isoDateToDisplay(previous.from)} tới{' '}
          {isoDateToDisplay(previous.to)}.
        </p>
        <LiveRefresh live={data.live} updatedAt={data.updatedAt} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Lượt check-in"
          change={<Change current={current.visits} previous={previous.visits} />}
        >
          <CountUp value={current.visits} />
        </Kpi>
        <Kpi
          label="Số ngày đi thị trường"
          change={<span className="text-sm text-text-muted">Ngày có ít nhất một lượt</span>}
        >
          <CountUp value={days} />
        </Kpi>
        <Kpi label="Km theo đường" change={<Change current={current.km} previous={previous.km} />}>
          <CountUp value={current.km} decimals={1} />
        </Kpi>
        <Kpi
          label="Lượt có cờ nghi vấn"
          change={
            <Change current={current.flagged} previous={previous.flagged} higherIsBetter={false} />
          }
        >
          <CountUp value={current.flagged} />
        </Kpi>
      </div>

      {current.visits === 0 ? (
        <p className="tech-panel rounded-lg p-4 text-text-muted">
          Bạn chưa có lượt check-in nào trong kỳ này. Chọn kỳ khác ở trên để xem.
        </p>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            {singleDay ? null : (
              <Block
                title="Lượt check-in theo thời gian"
                question="Ngày nào bạn đi nhiều, ngày nào đi ít?"
                className="lg:col-span-2"
              >
                <DailyChartLazy
                  series={data.daily.series}
                  bucket={data.daily.bucket}
                  to={input.to}
                />
              </Block>
            )}
            <Block
              title="Cờ nghi vấn"
              question="Lượt bị gắn cờ thuộc loại gì?"
              className={singleDay ? 'lg:col-span-3' : ''}
            >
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
          <Block title="Giờ check-in" question="Bạn thường check-in vào giờ nào?">
            <SummaryHeatmap cells={data.heatmap} />
          </Block>
          <Block
            title="Bản đồ check-in"
            question="Bạn đã đi tới đâu? Chấm càng to càng nhiều lượt."
          >
            <SummaryMapLazy points={data.map.points} tiles={tiles} />
            {data.map.truncated ? (
              <p className="text-sm text-text-muted">
                Chỉ hiện các khu vực nhiều lượt nhất. Thu hẹp khoảng ngày để xem đủ.
              </p>
            ) : null}
          </Block>
        </>
      )}
    </div>
  );
}
