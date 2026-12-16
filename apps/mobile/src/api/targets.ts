import type {
  ApprovalDetail,
  ApprovalTab,
  ListApprovalsResult,
  MobileApprovalDecisionInput,
} from '@seedgw/contracts/approvals';
import type { RouteApprovalView } from '@seedgw/contracts/route-plans';
import type {
  MyTargetsResult,
  SalesTargetApprovalView,
  UpsertSalesTargetInput,
} from '@seedgw/contracts/sales-targets';
import { apiCall, type ApiResult } from './client';

export type Loaded<T> = { ok: true; data: T } | { ok: false; message: string };

function toLoaded<T>(result: ApiResult<T>): Loaded<T> {
  return result.ok ? { ok: true, data: result.data } : { ok: false, message: result.message };
}

/** Quyền và số phiếu chờ của tài khoản, đọc lại mỗi lần mở tab (K3a, A10b). */
export type Capabilities = {
  canRegisterTarget: boolean;
  canReviewApprovals: boolean;
  pendingApprovalCount: number;
  /** M10: nút Thêm đại lý ở tab Tuyến. */
  canProposeDealer: boolean;
  /** A12: Quản trị đơn vị, dòng Điểm mới chờ duyệt dẫn lên web. */
  canApproveDealerProposal: boolean;
  /** 16/12/2026: tài khoản đã từng được tự hiện hướng dẫn app chưa; null khi máy chủ cũ chưa trả. */
  guideSeen: boolean | null;
};

export async function loadCapabilities(): Promise<Capabilities | null> {
  const result = await apiCall<Partial<Capabilities>>('/api/mobile/me', { method: 'GET' });
  if (!result.ok) return null;
  return {
    canRegisterTarget: result.data.canRegisterTarget === true,
    canReviewApprovals: result.data.canReviewApprovals === true,
    pendingApprovalCount: result.data.pendingApprovalCount ?? 0,
    canProposeDealer: result.data.canProposeDealer === true,
    canApproveDealerProposal: result.data.canApproveDealerProposal === true,
    guideSeen: typeof result.data.guideSeen === 'boolean' ? result.data.guideSeen : null,
  };
}

// ---------- Chỉ tiêu của tôi ----------

export async function loadMyTargets(): Promise<Loaded<MyTargetsResult>> {
  return toLoaded(await apiCall<MyTargetsResult>('/api/mobile/targets', { method: 'GET' }));
}

export async function submitMyTarget(
  input: UpsertSalesTargetInput,
): Promise<Loaded<MyTargetsResult>> {
  return toLoaded(
    await apiCall<MyTargetsResult>('/api/mobile/targets', { method: 'POST', json: input }),
  );
}

export async function withdrawMyApproval(code: string): Promise<Loaded<MyTargetsResult>> {
  return toLoaded(
    await apiCall<MyTargetsResult>(`/api/mobile/approvals/${encodeURIComponent(code)}/withdraw`, {
      method: 'POST',
      json: {},
    }),
  );
}

// ---------- Cần duyệt ----------

export type MobileApprovalTab = Extract<ApprovalTab, 'cho-toi-duyet' | 'da-xu-ly'>;
export type ApprovalPage = {
  approval: ApprovalDetail;
  target: SalesTargetApprovalView | null;
  /** Máy chủ trước S8 không trả trường này. */
  route?: RouteApprovalView | null;
};

export async function listMyApprovals(
  tab: MobileApprovalTab,
): Promise<Loaded<ListApprovalsResult>> {
  return toLoaded(
    await apiCall<ListApprovalsResult>(`/api/mobile/approvals?tab=${tab}`, { method: 'GET' }),
  );
}

export async function readApprovalPage(code: string): Promise<Loaded<ApprovalPage>> {
  return toLoaded(
    await apiCall<ApprovalPage>(`/api/mobile/approvals/${encodeURIComponent(code)}`, {
      method: 'GET',
    }),
  );
}

export async function decideApproval(
  code: string,
  input: MobileApprovalDecisionInput,
): Promise<Loaded<ApprovalPage>> {
  return toLoaded(
    await apiCall<ApprovalPage>(`/api/mobile/approvals/${encodeURIComponent(code)}`, {
      method: 'POST',
      json: input,
    }),
  );
}
