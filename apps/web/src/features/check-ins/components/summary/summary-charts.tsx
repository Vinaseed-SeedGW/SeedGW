'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { SummaryPerson, SummarySeriesRow } from '@seedgw/contracts/check-in-summary';
import { CHECK_IN_FLAG_LABEL, type CheckInFlag } from '@seedgw/contracts/check-ins';
import { shiftDays, type ChartBucket } from '@seedgw/contracts/dashboard';
import { formatNumber, isoDateToDisplay } from '@seedgw/contracts/format';
import { useIntroAnimation } from './use-intro-animation';

// Màu chỉ lấy từ token biểu đồ và bậc xanh (BRAND.md), không viết mã màu trong component.
const TOOLTIP_STYLE = {
  borderRadius: 6,
  borderColor: 'var(--border)',
  background: 'var(--surface)',
  color: 'var(--text)',
};
const AXIS_TICK = { fontSize: 12, fill: 'var(--text-muted)' };
const FLAG_COLORS = ['var(--chart-4)', 'var(--chart-2)', 'var(--chart-3)', 'var(--vs-green-80)'];
const ANIMATION_MS = 800;

function listHref(from: string, to: string, extra: Record<string, string> = {}): string {
  const params = new URLSearchParams({
    'tu-ngay': isoDateToDisplay(from),
    'den-ngay': isoDateToDisplay(to),
    ...extra,
  });
  return `/kinh-doanh/check-in?${params.toString()}`;
}

/** Vòng tròn hôm nay: đã check-in, chưa check-in, % ở giữa. Bấm phần Chưa check-in mở danh sách người chưa. */
export function TodayDonut({
  checkedIn,
  total,
  notCheckedIn,
  notCheckedInTotal,
}: {
  checkedIn: number;
  total: number;
  notCheckedIn: SummaryPerson[];
  notCheckedInTotal: number;
}) {
  const animate = useIntroAnimation();
  const [open, setOpen] = useState(false);
  if (total === 0) {
    return <p className="text-text-muted">Chưa có nhân viên nào trong phạm vi đang xem.</p>;
  }
  const missing = total - checkedIn;
  const percent = Math.round((checkedIn / total) * 100);
  const data = [
    { name: 'Đã check-in', value: checkedIn, fill: 'var(--chart-1)' },
    { name: 'Chưa check-in', value: missing, fill: 'var(--vs-green-20)' },
  ];
  return (
    <div className="grid gap-3">
      <div
        className="relative mx-auto h-48 w-48"
        role="img"
        aria-label={`Hôm nay ${checkedIn} trên ${total} nhân viên đã check-in, ${percent}%`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="70%"
              outerRadius="96%"
              startAngle={90}
              endAngle={-270}
              stroke="var(--surface)"
              strokeWidth={2}
              isAnimationActive={animate}
              animationDuration={ANIMATION_MS}
              onClick={(entry: { name?: string }) => {
                if (entry.name === 'Chưa check-in') setOpen(true);
              }}
            >
              {data.map((row) => (
                <Cell key={row.name} fill={row.fill} className="cursor-pointer outline-none" />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <span className="text-3xl font-bold text-brand">{percent}%</span>
          <span className="text-sm text-text-muted">
            {checkedIn}/{total} người
          </span>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
        <span className="flex items-center gap-1.5">
          <span
            className="size-3 rounded-sm"
            style={{ background: 'var(--chart-1)' }}
            aria-hidden
          />
          Đã check-in {checkedIn}
        </span>
        <button
          type="button"
          className="flex items-center gap-1.5 font-bold text-brand hover:underline focus-visible:underline"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          disabled={missing === 0}
        >
          <span
            className="size-3 rounded-sm"
            style={{ background: 'var(--vs-green-20)' }}
            aria-hidden
          />
          Chưa check-in {missing}
        </button>
      </div>
      {open && missing > 0 ? (
        <div className="max-h-56 overflow-y-auto rounded-md border border-border">
          <ul className="divide-y divide-border text-sm">
            {notCheckedIn.map((person) => (
              <li key={person.code} className="px-3 py-1.5">
                <span className="font-bold">{person.code}</span>, {person.name}
                {person.orgUnitName ? (
                  <span className="text-text-muted">, {person.orgUnitName}</span>
                ) : null}
              </li>
            ))}
          </ul>
          {notCheckedInTotal > notCheckedIn.length ? (
            <p className="px-3 py-1.5 text-sm text-text-muted">
              và {formatNumber(notCheckedInTotal - notCheckedIn.length)} người khác
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

const BUCKET_UNIT: Record<ChartBucket, string> = { day: 'ngày', week: 'tuần', month: 'tháng' };
const BUCKET_PREFIX: Record<ChartBucket, string> = { day: 'Ngày', week: 'Tuần từ', month: 'Tháng' };

/** Cột theo ngày xếp chồng Điểm check-in và Điểm khác, kèm đường km; bấm cột mở danh sách các lượt. */
export function DailyChart({
  series,
  bucket,
  to,
}: {
  series: SummarySeriesRow[];
  bucket: ChartBucket;
  to: string;
}) {
  const router = useRouter();
  const animate = useIntroAnimation(1_600);
  // Ngày cuối của mỗi cột: ngày trước cột sau, cột cuối là Đến ngày.
  const endOf = (index: number) => {
    const next = series[index + 1];
    return next ? shiftDays(next.start, -1) : to;
  };
  function open(index: number) {
    const row = series[index];
    if (row) router.push(listHref(row.start, endOf(index)));
  }
  return (
    <div className="grid gap-2">
      <div
        className="h-64 w-full"
        role="img"
        aria-label={`Biểu đồ lượt check-in theo ${BUCKET_UNIT[bucket]}, ${series.length} ${BUCKET_UNIT[bucket]}`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={series} margin={{ top: 8, right: 0, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="label"
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={{ stroke: 'var(--border)' }}
              interval="preserveStartEnd"
              minTickGap={12}
            />
            <YAxis
              yAxisId="visits"
              allowDecimals={false}
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              yAxisId="km"
              orientation="right"
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              width={44}
            />
            <Tooltip
              cursor={{ fill: 'var(--brand-soft)' }}
              contentStyle={TOOLTIP_STYLE}
              labelFormatter={(label) => `${BUCKET_PREFIX[bucket]} ${String(label)}`}
              formatter={(value, name) => [formatNumber(Number(value)), String(name)]}
            />
            <Bar
              yAxisId="visits"
              dataKey="dealer"
              name="Điểm check-in"
              stackId="visits"
              fill="var(--chart-1)"
              maxBarSize={32}
              isAnimationActive={animate}
              animationDuration={ANIMATION_MS}
              className="cursor-pointer"
              onClick={(_, index) => open(index)}
            />
            <Bar
              yAxisId="visits"
              dataKey="other"
              name="Điểm khác"
              stackId="visits"
              fill="var(--chart-3)"
              radius={[3, 3, 0, 0]}
              maxBarSize={32}
              isAnimationActive={animate}
              animationDuration={ANIMATION_MS}
              animationBegin={200}
              className="cursor-pointer"
              onClick={(_, index) => open(index)}
            />
            <Line
              yAxisId="km"
              dataKey="km"
              name="Km"
              type="monotone"
              stroke="var(--chart-2)"
              strokeWidth={2}
              dot={false}
              isAnimationActive={animate}
              animationDuration={ANIMATION_MS}
              animationBegin={400}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <span className="flex items-center gap-1.5">
          <span
            className="size-3 rounded-sm"
            style={{ background: 'var(--chart-1)' }}
            aria-hidden
          />
          Điểm check-in
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="size-3 rounded-sm"
            style={{ background: 'var(--chart-3)' }}
            aria-hidden
          />
          Điểm khác
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4" style={{ background: 'var(--chart-2)' }} aria-hidden />
          Km (trục phải)
        </span>
        <span className="text-text-muted">Bấm vào cột để xem các lượt.</span>
      </div>
    </div>
  );
}

/** Cột ngang theo đơn vị: phần trăm nhân viên có ít nhất một lượt check-in trong kỳ. */
export function UnitBars({
  rows,
}: {
  rows: { unitName: string; active: number; total: number }[];
}) {
  const animate = useIntroAnimation();
  const data = rows.map((row) => ({
    ...row,
    percent: row.total > 0 ? Math.round((row.active / row.total) * 100) : 0,
    shortName: row.unitName.length > 18 ? `${row.unitName.slice(0, 17)}...` : row.unitName,
  }));
  return (
    <div
      className="w-full"
      style={{ height: data.length * 32 + 32 }}
      role="img"
      aria-label={`Phần trăm nhân viên có check-in của ${data.length} đơn vị`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }}>
          <CartesianGrid horizontal={false} stroke="var(--border)" />
          <XAxis
            type="number"
            domain={[0, 100]}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => `${String(value)}%`}
          />
          <YAxis
            type="category"
            dataKey="shortName"
            width={140}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: 'var(--brand-soft)' }}
            contentStyle={TOOLTIP_STYLE}
            labelFormatter={(_, payload) => String(payload[0]?.payload?.unitName ?? '')}
            formatter={(_, __, item) => {
              const row = item.payload as (typeof data)[number];
              return [`${row.percent}%, ${row.active}/${row.total} người`, 'Có check-in'];
            }}
          />
          <Bar
            dataKey="percent"
            fill="var(--chart-1)"
            radius={[0, 3, 3, 0]}
            maxBarSize={20}
            background={{ fill: 'var(--vs-green-10)' }}
            isAnimationActive={animate}
            animationDuration={ANIMATION_MS}
            label={{
              position: 'right',
              fontSize: 12,
              fill: 'var(--text)',
              formatter: (value: unknown) => `${String(value)}%`,
            }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Vòng tròn cờ nghi vấn theo loại cờ; bấm mở các lượt có cờ ở tab Danh sách. */
export function FlagsDonut({
  rows,
  flagged,
  from,
  to,
}: {
  rows: { flag: CheckInFlag; count: number }[];
  flagged: number;
  from: string;
  to: string;
}) {
  const router = useRouter();
  const animate = useIntroAnimation();
  const href = listHref(from, to, { 'co-co': '1' });
  const data = rows.map((row, index) => ({
    name: CHECK_IN_FLAG_LABEL[row.flag],
    value: row.count,
    fill: FLAG_COLORS[index % FLAG_COLORS.length] ?? 'var(--chart-4)',
  }));
  return (
    <div className="grid gap-3">
      <div
        className="relative mx-auto h-48 w-48"
        role="img"
        aria-label={`${flagged} lượt có cờ nghi vấn, ${data.length} loại cờ`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="96%"
              paddingAngle={data.length > 1 ? 2 : 0}
              stroke="var(--surface)"
              isAnimationActive={animate}
              animationDuration={ANIMATION_MS}
              onClick={() => router.push(href)}
            >
              {data.map((row) => (
                <Cell key={row.name} fill={row.fill} className="cursor-pointer outline-none" />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => [String(value), 'Lượt']} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <span className="text-3xl font-bold text-text">{formatNumber(flagged)}</span>
          <span className="text-sm text-text-muted">lượt có cờ</span>
        </div>
      </div>
      <ul className="grid gap-1 text-sm">
        {data.map((row) => (
          <li key={row.name} className="flex items-center gap-2">
            <span
              className="size-3 flex-none rounded-sm"
              style={{ background: row.fill }}
              aria-hidden
            />
            <span className="min-w-0 flex-1">{row.name}</span>
            <span className="font-bold">{formatNumber(row.value)}</span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-text-muted">
        Một lượt có thể mang nhiều cờ.{' '}
        <a href={href} className="font-bold text-brand hover:underline focus-visible:underline">
          Xem các lượt có cờ
        </a>
      </p>
    </div>
  );
}
