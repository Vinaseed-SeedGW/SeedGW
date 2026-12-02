import 'server-only';
import type { DashboardInput } from '@seedgw/contracts/dashboard';
import type { UnitReportRow } from '@seedgw/contracts/reports';
import { assertCan } from '@/server/auth/can';
import { requireUser } from '@/server/auth/current-user';
import { getScopedDb } from '@/server/auth/scoped-db';
import { readReport } from '@/server/services/reports';
import { overdueWhere } from '@/server/services/support';

// Khối điều hành trên Dashboard (K6, IA §3.3) cho Quản trị hệ thống và Lãnh đạo đơn vị, trong phạm vi dữ liệu
// của người xem. 30/11/2026 Tổng quan điều hành gộp vào Dashboard; 02/12/2026 đưa lại so sánh đơn vị và Cần chú ý.
// Chỉ lấy phần Dashboard chưa có, số còn lại dùng chung kết quả Dashboard để không tính hai lần.

export type ExecutiveExtras = {
  units: UnitReportRow[];
  supportOverdue: number;
};

export async function getExecutiveExtras(input: DashboardInput): Promise<ExecutiveExtras> {
  const user = await requireUser();
  assertCan(user, 'executive.overview.read');
  const scoped = await getScopedDb();
  const [report, supportOverdue] = await Promise.all([
    readReport({ ...input, group: 'don-vi', page: 1, pageSize: 100 }),
    scoped.supportRequest.count({ where: overdueWhere(new Date()) }),
  ]);
  return {
    units: report.group === 'don-vi' ? report.rows : [],
    supportOverdue,
  };
}
