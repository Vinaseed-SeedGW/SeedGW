import 'server-only';
import type { CheckInSummary, CheckInSummaryInput } from '@seedgw/contracts/check-in-summary';
import type { DayMapFilterOptions } from '@seedgw/contracts/check-ins';
import { assertCan } from '@/server/auth/can';
import { requireUser } from '@/server/auth/current-user';
import { getPeopleFilterOptions } from '@/server/queries/people-filters';
import { readCheckInSummary } from '@/server/services/check-in-summary';

// Trang Tổng hợp (A12): Quản lý thấy nhóm của mình nhiều tầng, Quản trị đơn vị thấy đơn vị và đơn vị con,
// Quản trị hệ thống thấy tất cả. Nhân viên không có quyền sales.dashboard.read.
export async function getCheckInSummary(input: CheckInSummaryInput): Promise<CheckInSummary> {
  const user = await requireUser();
  assertCan(user, 'sales.dashboard.read');
  return readCheckInSummary(input);
}

export function getCheckInSummaryFilterOptions(
  orgUnitId: string | null,
): Promise<DayMapFilterOptions> {
  return getPeopleFilterOptions(orgUnitId, 'sales.dashboard.read');
}

/**
 * Tổng hợp của chính mình (10/12/2026): Nhân viên không có sales.dashboard.read vẫn xem được số của bản thân. Luôn
 * lọc theo mã của người đang đăng nhập, bỏ qua đơn vị và nhân viên trên URL.
 */
export async function getMyCheckInSummary(input: CheckInSummaryInput): Promise<CheckInSummary> {
  const user = await requireUser();
  assertCan(user, 'sales.check-in.read');
  return readCheckInSummary({ ...input, orgUnitId: null, employeeCode: user.employeeCode });
}
