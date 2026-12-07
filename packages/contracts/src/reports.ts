import { z } from 'zod';
import { dashboardUrlParams, type DashboardInput, type SeasonRange } from './dashboard';
import type { ProvinceName } from './provinces';

// Báo cáo Kinh doanh (K5, 23/11/2026): bảng số theo nhân viên, đơn vị hoặc điểm check-in trong kỳ, xuất Excel theo
// phạm vi. Chưa có Thực bán (làm khi nối FAST). Kỳ và bộ lọc dùng chung với Dashboard.
// A11 (07/12/2026): điểm không chia theo người, đơn vị phụ trách nên bỏ độ phủ phụ trách, độ phủ theo đơn vị; bảng
// theo điểm chỉ gồm các điểm có lượt ghé trong phạm vi, không liệt kê cả danh sách điểm.

export const REPORT_GROUPS = ['nhan-vien', 'don-vi', 'diem'] as const;
export type ReportGroup = (typeof REPORT_GROUPS)[number];

export const REPORT_GROUP_LABEL: Record<ReportGroup, string> = {
  'nhan-vien': 'Theo nhân viên',
  'don-vi': 'Theo đơn vị',
  diem: 'Theo điểm check-in',
};

export const REPORT_PAGE_SIZE = 50;
/** Xuất Excel theo điểm tối đa bằng số điểm trong danh mục hiện nay, có dư. */
export const MAX_REPORT_EXPORT_ROWS = 30_000;

export type ReportInput = DashboardInput & { group: ReportGroup; page: number; pageSize: number };

export function reportUrlParams(
  now: Date = new Date(),
  seasons: readonly SeasonRange[] = [],
  provinces: ReadonlyArray<{ name: ProvinceName; regionId: string | null }> = [],
) {
  const extra = z.object({
    theo: z.enum(REPORT_GROUPS).catch('nhan-vien'),
    trang: z.coerce.number().int().positive().max(1_000_000).catch(1),
  });
  return z.record(z.string(), z.unknown()).transform((raw): ReportInput => {
    const base = dashboardUrlParams(now, seasons, provinces).parse(raw);
    const { theo, trang } = extra.parse(raw);
    return { ...base, group: theo, page: trang, pageSize: REPORT_PAGE_SIZE };
  });
}

export type ReportTarget = { visitCountTarget: number; dealerCoverageTarget: number };

export type StaffReportRow = {
  code: string;
  name: string;
  orgUnitName: string | null;
  visits: number;
  // Số điểm check-in khác nhau đã ghé trong kỳ (độ phủ).
  dealersVisited: number;
  km: number;
  target: ReportTarget | null;
};

export type UnitReportRow = {
  id: string;
  code: string;
  name: string;
  visits: number;
  dealersVisited: number;
  km: number;
  target: ReportTarget | null;
};

export type DealerReportRow = {
  id: string;
  name: string;
  address: string;
  visits: number;
  lastVisitedAt: string | null;
};

export type ReportResult =
  | { group: 'nhan-vien'; rows: StaffReportRow[]; targetMonths: string[] | null }
  | { group: 'don-vi'; rows: UnitReportRow[]; targetMonths: string[] | null }
  | { group: 'diem'; rows: DealerReportRow[]; total: number; page: number; pageSize: number };

/** % làm tròn một số lẻ, null khi mẫu bằng 0. */
export function ratioPercent(part: number, whole: number): number | null {
  if (whole <= 0) return null;
  return Math.round((part / whole) * 1000) / 10;
}
