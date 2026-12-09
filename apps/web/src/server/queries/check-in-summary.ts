import 'server-only';
import type { CheckInSummary, CheckInSummaryInput } from '@seedgw/contracts/check-in-summary';
import type { DayMapFilterOptions } from '@seedgw/contracts/check-ins';
import { assertCan } from '@/server/auth/can';
import { requireUser } from '@/server/auth/current-user';
import { getPeopleFilterOptions } from '@/server/queries/people-filters';
import { readCheckInSummary } from '@/server/services/check-in-summary';

// Tab Tổng hợp (A12): Quản lý thấy nhóm của mình nhiều tầng, Quản trị đơn vị thấy đơn vị và đơn vị con,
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
