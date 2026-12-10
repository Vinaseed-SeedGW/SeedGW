import { z } from 'zod';
import { earliestCheckInDate, type CheckInFlag } from './check-ins';
import { bucketLabel, bucketStart, chartBucket, shiftDays, type ChartBucket } from './dashboard';
import { parseDisplayDate, vietnamToday } from './format';

// Tab Tổng hợp của trang Check-in (A12, quyết định 37): thay Dashboard và Báo cáo cũ, chỉ số liệu check-in.

/** Kỳ dài nhất xem được một lần, để truy vấn gộp không quá nặng. */
export const SUMMARY_MAX_DAYS = 366;
/** Lưới nhiệt: thứ Hai tới thứ Bảy (isodow 1 tới 6), khung giờ 6 tới 20 giờ. */
export const HEATMAP_WEEKDAYS = [1, 2, 3, 4, 5, 6] as const;
export const HEATMAP_HOURS = Array.from({ length: 15 }, (_, index) => index + 6);
export const HEATMAP_WEEKDAY_LABEL: Record<number, string> = {
  1: 'Thứ 2',
  2: 'Thứ 3',
  3: 'Thứ 4',
  4: 'Thứ 5',
  5: 'Thứ 6',
  6: 'Thứ 7',
};
/** Lượt trong chừng này phút gần nhất có chấm nhấp nháy trên bản đồ. */
export const RECENT_MINUTES = 15;
/** Tự làm mới khi Đến ngày là hôm nay. */
export const LIVE_REFRESH_SECONDS = 60;
export const SUMMARY_RANKING_SIZE = 20;
export const SUMMARY_NOT_CHECKED_IN_SIZE = 50;
/** Ô lưới máy chủ gộp chấm trên bản đồ, khoảng 1 km. */
export const MAP_GRID_DEGREES = 0.01;
export const MAP_MAX_CELLS = 5_000;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Đầu vào gửi lên máy chủ (nút Xuất Excel); kiểm lại độ dài kỳ ở máy chủ. */
export const checkInSummaryInput = z
  .object({
    from: isoDate,
    to: isoDate,
    orgUnitId: z.uuid().nullable(),
    employeeCode: z.string().trim().min(1).max(50).nullable(),
  })
  .refine(
    (value) => value.from <= value.to && value.from >= shiftDays(value.to, -(SUMMARY_MAX_DAYS - 1)),
    { message: 'Khoảng ngày không hợp lệ.', path: ['from'] },
  );
export type CheckInSummaryInput = z.infer<typeof checkInSummaryInput>;

const dateParam = z
  .string()
  .transform((value) => parseDisplayDate(value) ?? undefined)
  .optional()
  .catch(undefined);

/**
 * Tham số URL của trang Tổng hợp; mặc định từ đầu tháng tới hôm nay theo giờ Việt Nam. Nhân viên mở lần đầu xem
 * hôm nay (`defaultPeriod` là `today`).
 */
export function checkInSummaryUrlParams(
  now: Date = new Date(),
  defaultPeriod: 'month' | 'today' = 'month',
) {
  return z
    .object({
      'tu-ngay': dateParam,
      'den-ngay': dateParam,
      'don-vi': z.uuid().optional().catch(undefined),
      'nhan-vien': z.string().trim().max(50).optional().catch(undefined),
    })
    .transform((url): CheckInSummaryInput => {
      const today = vietnamToday(now);
      const earliest = earliestCheckInDate(today);
      const clamp = (value: string) =>
        value < earliest ? earliest : value > today ? today : value;
      let from = clamp(
        url['tu-ngay'] ?? (defaultPeriod === 'today' ? today : `${today.slice(0, 7)}-01`),
      );
      let to = clamp(url['den-ngay'] ?? today);
      if (from > to) [from, to] = [to, from];
      const first = shiftDays(to, -(SUMMARY_MAX_DAYS - 1));
      return {
        from: from < first ? first : from,
        to,
        orgUnitId: url['don-vi'] ?? null,
        employeeCode: url['nhan-vien'] || null,
      };
    });
}

/** Khoảng liền trước cùng số ngày, để so sánh. */
export function previousSummaryRange(from: string, to: string): { from: string; to: string } {
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
  return { from: shiftDays(from, -days), to: shiftDays(from, -1) };
}

/** Phần trăm thay đổi so với kỳ trước, làm tròn số nguyên; kỳ trước bằng 0 thì không so được. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export type SummaryFigures = {
  visits: number;
  activeStaff: number;
  km: number;
  flagged: number;
};

export type SummaryPerson = { code: string; name: string; orgUnitName: string | null };

export type SummaryDailyRow = { day: string; dealer: number; other: number; km: number };

export type SummarySeriesRow = {
  start: string;
  label: string;
  dealer: number;
  other: number;
  km: number;
};

/** Gộp số theo ngày thành cột ngày, tuần hoặc tháng tuỳ độ dài kỳ; ngày không có lượt vẫn có cột bằng 0. */
export function summarySeries(
  from: string,
  to: string,
  daily: readonly SummaryDailyRow[],
): { bucket: ChartBucket; series: SummarySeriesRow[] } {
  const bucket = chartBucket(from, to);
  const rows = new Map<string, SummarySeriesRow>();
  for (let day = from; day <= to; day = shiftDays(day, 1)) {
    const start = bucketStart(day, bucket, from);
    if (!rows.has(start)) {
      rows.set(start, { start, label: bucketLabel(start, bucket), dealer: 0, other: 0, km: 0 });
    }
  }
  for (const row of daily) {
    if (row.day < from || row.day > to) continue;
    const entry = rows.get(bucketStart(row.day, bucket, from));
    if (!entry) continue;
    entry.dealer += row.dealer;
    entry.other += row.other;
    entry.km = Math.round((entry.km + row.km) * 10) / 10;
  }
  return { bucket, series: [...rows.values()] };
}

export type HeatmapCell = { weekday: number; hour: number; visits: number };

/** Đủ 6 nhân 15 ô theo thứ tự hàng, ô không có lượt bằng 0; bỏ Chủ nhật và giờ ngoài khung. */
export function heatmapGrid(rows: readonly HeatmapCell[]): HeatmapCell[] {
  const counts = new Map(rows.map((row) => [`${row.weekday}-${row.hour}`, row.visits]));
  return HEATMAP_WEEKDAYS.flatMap((weekday) =>
    HEATMAP_HOURS.map((hour) => ({
      weekday,
      hour,
      visits: counts.get(`${weekday}-${hour}`) ?? 0,
    })),
  );
}

export type SummaryMapPoint = { lat: number; lng: number; visits: number; recent: boolean };

export type SummaryRankingRow = SummaryPerson & {
  visits: number;
  days: number;
  km: number;
  flagged: number;
};

export type CheckInSummary = {
  updatedAt: string;
  /** Đến ngày là hôm nay: tab tự làm mới. */
  live: boolean;
  current: SummaryFigures;
  previous: SummaryFigures & { from: string; to: string };
  staffTotal: number;
  today: {
    checkedIn: number;
    staffTotal: number;
    notCheckedIn: SummaryPerson[];
    notCheckedInTotal: number;
  };
  daily: { bucket: ChartBucket; series: SummarySeriesRow[] };
  /** Chỉ có khi đang xem từ hai đơn vị trở lên. */
  units: { unitName: string; active: number; total: number }[] | null;
  heatmap: HeatmapCell[];
  flags: { flag: CheckInFlag; count: number }[];
  map: { points: SummaryMapPoint[]; truncated: boolean };
  ranking: SummaryRankingRow[];
  rankingTotal: number;
};
