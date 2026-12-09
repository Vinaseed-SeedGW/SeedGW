import 'server-only';
import { getPendingApprovalCount } from '@/server/queries/approvals';
import { getLocationProposalPendingCount } from '@/server/queries/dealer-locations';
import { getDealerProposalPendingCount } from '@/server/queries/dealer-proposals';
import { getMyBugReportUnreadCount, getSupportPendingCount } from '@/server/queries/support';
import { getPendingDeviceUserCount } from '@/server/queries/users';

// Trang có số việc đang chờ cạnh tên trên menu và trên tab (A10b).
const NAV_COUNTS: Partial<Record<string, () => Promise<number>>> = {
  '/kinh-doanh/can-duyet': getPendingApprovalCount,
  '/quan-tri/ho-tro': getSupportPendingCount,
  '/kinh-doanh/bao-loi': getMyBugReportUnreadCount,
  '/quan-tri/diem-check-in/diem-moi': getDealerProposalPendingCount,
  '/quan-tri/diem-check-in/duyet-toa-do': getLocationProposalPendingCount,
  '/quan-tri/tai-khoan': getPendingDeviceUserCount,
};

/** Số việc chờ của từng trang trong danh sách, trang không có số thì bỏ qua. */
export async function getNavCounts(hrefs: readonly string[]): Promise<Map<string, number>> {
  const entries = await Promise.all(
    hrefs
      .filter((href) => NAV_COUNTS[href])
      .map(async (href) => [href, (await NAV_COUNTS[href]?.()) ?? 0] as const),
  );
  return new Map(entries);
}
