import 'server-only';
import type {
  DealerCreateMode,
  ListDealerProposalsInput,
  ListDealerProposalsResult,
  ScopedProposalsInput,
} from '@seedgw/contracts/dealer-proposals';
import type { DealerFormOptions } from '@seedgw/contracts/dealers';
import { db } from '@seedgw/db/client';
import { mapTileConfig } from '@/server/integrations/map-tiles';
import { assertCan, can } from '@/server/auth/can';
import { requireUser } from '@/server/auth/current-user';
import {
  countPendingProposals,
  listProposals,
  countProposalsForApprover,
  listProposalsForApprover,
  listScopedProposals,
  resolveDealerCreateMode,
} from '@/server/services/dealer-proposals';

// Điểm mới (M10, A11). Quản lý, Lãnh đạo đơn vị duyệt ở Cần duyệt; Quản trị xem ở Quản trị, Điểm check-in, tab
// Điểm mới, Quản trị hệ thống duyệt thay ở đó.

export async function listDealerProposals(
  input: ListDealerProposalsInput,
): Promise<ListDealerProposalsResult> {
  const user = await requireUser();
  assertCan(user, 'admin.dealer-proposal.approve');
  return listProposals(input);
}

/** Số đề xuất chờ duyệt cạnh tab Điểm mới, chỉ cho người duyệt thay được. */
export async function getDealerProposalPendingCount(): Promise<number> {
  const user = await requireUser();
  if (!can(user, 'admin.dealer-proposal.approve') || !can(user, 'sales.approval.override')) {
    return 0;
  }
  return countPendingProposals();
}

export type DealerCreateFormData = {
  mode: DealerCreateMode;
  /** Người sẽ duyệt khi nhân viên thêm, để form báo trước. */
  approverName: string | null;
  mapTiles: DealerFormOptions['mapTiles'];
};

/** Form Thêm điểm trên web: cách xử lý khi lưu (tạo luôn hay chờ duyệt). */
export async function getDealerCreateFormData(): Promise<DealerCreateFormData> {
  const user = await requireUser();
  if (!can(user, 'admin.dealer-proposal.approve')) assertCan(user, 'sales.dealer.propose');
  const { mode, approverId } = await resolveDealerCreateMode(user);
  const approver =
    mode === 'APPROVAL' && approverId
      ? // pham-vi-toan-bo: chỉ đọc tên người duyệt trong chuỗi, người duyệt có thể ở ngoài phạm vi nhân viên.
        await db.user.findUnique({ where: { id: approverId }, select: { fullName: true } })
      : null;
  return { mode, approverName: approver?.fullName ?? null, mapTiles: mapTileConfig() };
}

/** Tab Điểm mới ở Cần duyệt: đề xuất đang chờ chính người đăng nhập duyệt. */
export async function listProposalsWaitingForMe(
  page: number,
  pageSize: number,
): Promise<ListDealerProposalsResult> {
  const user = await requireUser();
  assertCan(user, 'sales.approval.review');
  return listProposalsForApprover(user.id, page, pageSize);
}

/** Đề xuất điểm mới theo phạm vi dữ liệu, nhân viên chỉ thấy đề xuất của mình. */
export async function listProposalsInScope(
  input: ScopedProposalsInput,
): Promise<ListDealerProposalsResult> {
  const user = await requireUser();
  assertCan(user, 'sales.dealer.read');
  return listScopedProposals(input);
}

/** Số đề xuất chờ người đăng nhập duyệt, hiện trên tab Điểm mới ở Cần duyệt. */
export async function countProposalsWaitingForMe(): Promise<number> {
  const user = await requireUser();
  if (!can(user, 'sales.approval.review')) return 0;
  return countProposalsForApprover(user.id);
}
